import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Compass,
  DoorOpen,
  Eye,
  EyeOff,
  Footprints,
  MapPin,
  Moon,
  RotateCcw,
  Sun,
  Sunset,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Navigation,
  X,
  ArrowRight,
  ArrowLeft,
  Play,
  Pause,
  Route,
  Settings,
  SkipForward,
  Home,
  Gauge,
  Check,
} from 'lucide-react';
import { registerBackInterceptor } from '../../hooks/useBackButton';
import {
  buildExteriorLandmarkToGateWaypoints,
  HARAM_DIMENSIONS,
  HARAM_GATES,
  HARAM_LANDMARKS,
  HaramGateDirection,
  HaramGateInfo,
  HaramLandmarkInfo,
  TOUR_EXTERIOR_ORIGINS,
  TourExteriorLandmarkOrigin,
  UMRAH_3D_TOUR_STOPS,
} from '../../data/worshipAndHistory/masjidHaram3DData';
import {
  buildMasjidHaramScene,
  FootwearStyle,
  getMasaGroundHeightAt,
  HaramSceneHandles,
  HeroCharacterType,
  LightingPreset,
  MaleHeadgearStyle,
  MaleOutfitStyle,
  MASA_RAMP_END_Z,
  MASA_ROCK_SUMMIT_Y,
  MASA_SUMMIT_STAND_Z,
  sampleSaiPoint,
  sampleTawafPoint,
  TourHeroState,
} from '../../utils/worship/masjidHaram3DScene';
import {
  clearTextureCanvasCache,
  prewarmHaramTextureCanvases,
  setTextureResolutionScale,
} from '../../utils/worship/masjidHaram3DTextures';
import {
  AdaptiveQualityController,
  applyDirectionalShadowQuality,
  detectLowEndDevice,
  disposeSceneResources,
  getAdaptiveTextureScale,
  getCappedPixelRatio,
  getStoredQualityPreset,
  setStoredQualityPreset,
  type GraphicsQualityPreset,
} from '../../utils/worship/threePerformanceOptimizer';
import { Calculator3DStyles } from '../../utils/styles/calculator3DStyles';
import { useLanguage } from '../../context/LanguageContext';

export interface MasjidHaram3DViewerProps {
  s3d: Calculator3DStyles;
  onClose?: () => void;
  initialFocus?: 'exterior' | 'kaaba' | 'gates' | 'masa' | 'walk' | 'tour';
  tourOnly?: boolean;
}

type ViewerMode = 'orbit' | 'walk';
type DockTab = 'landmarks' | 'gates' | 'tour' | 'settings';
type TourViewMode = 'overhead' | 'closeup';

interface ProjectedPin {
  id: string;
  label: string;
  subLabel?: string;
  x: number;
  y: number;
  visible: boolean;
  kind: 'gate' | 'landmark';
  isMajor?: boolean;
  distance: number;
}

interface TourRitualBanner {
  key: string;
  badgeAr: string;
  badgeEn: string;
  textAr: string;
  textEn?: string;
  repeatCount?: { current: number; total: number };
  tone: 'gold' | 'emerald';
}

const _projVec = new THREE.Vector3();
const _walkForward = new THREE.Vector3();
const _walkRight = new THREE.Vector3();
const _heroPos = new THREE.Vector3();
const _heroNext = new THREE.Vector3();
const _tourCamPos = new THREE.Vector3();
const _tourCamTarget = new THREE.Vector3();
const _camOffsetVec = new THREE.Vector3();
const _visTestVec = new THREE.Vector3();
const _heroFocusVec = new THREE.Vector3();

const EXTERIOR_TOUR_LANDMARK_SET = new Set(TOUR_EXTERIOR_ORIGINS.map((o) => o.landmarkId));
const EXPLORE_LANDMARK_SET = new Set([
  'kaaba',
  'black-stone',
  'hijr-ismail',
  'maqam-ibrahim',
  'zamzam',
  'safa-marwah',
  'safa-mount',
  'marwah-mount',
  'clock-tower',
  'jabal-omar',
  'al-safwah',
  'shamiyah-towers',
  'makkah-hilton',
  'ghazzah-towers',
  'dar-al-tawhid',
  'ibrahim-khalil-hotels',
  'safa-palace',
  'eastern-tunnels-plazas',
]);
const TOUR_RITUAL_LANDMARK_SETS: Record<string, Set<string>> = {
  'gate-entry': new Set(['kaaba']),
  'black-stone': new Set(['black-stone']),
  'tawaf-7': new Set(['kaaba', 'hijr-ismail', 'black-stone', 'yemeni-corner']),
  'maqam-prayer': new Set(['maqam-ibrahim']),
  zamzam: new Set(['safa-mount']),
  'safa-dua': new Set(['safa-mount']),
  'sai-7': new Set(['safa-mount', 'marwah-mount']),
  'marwah-tahallul': new Set(),
};

const getLandmarkPinYOffset = (lm: HaramLandmarkInfo): number => {
  if (EXTERIOR_TOUR_LANDMARK_SET.has(lm.id)) return 18;
  if (lm.id === 'kaaba') return 3.65;
  if (lm.id === 'hijr-ismail') return 0.9;
  if (lm.id === 'black-stone' || lm.id === 'yemeni-corner') return 0.85;
  if (lm.id === 'safa-mount' || lm.id === 'marwah-mount') return 2.6;
  return 2.2;
};

const sampleWaypoints = (
  waypoints: ReadonlyArray<[number, number, number]>,
  t: number,
  out: THREE.Vector3
) => {
  if (waypoints.length === 0) {
    out.set(0, 0, 0);
    return out;
  }
  if (waypoints.length === 1) {
    out.set(waypoints[0][0], waypoints[0][1], waypoints[0][2]);
    return out;
  }
  const clamped = THREE.MathUtils.clamp(t, 0, 1);
  let totalLen = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    totalLen += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  if (totalLen < 1e-4) {
    const last = waypoints[waypoints.length - 1];
    out.set(last[0], last[1], last[2]);
    return out;
  }
  let targetDist = clamped * totalLen;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const segLen = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (targetDist <= segLen || i === waypoints.length - 2) {
      const u = segLen > 1e-4 ? THREE.MathUtils.clamp(targetDist / segLen, 0, 1) : 1;
      out.set(
        THREE.MathUtils.lerp(a[0], b[0], u),
        THREE.MathUtils.lerp(a[1], b[1], u),
        THREE.MathUtils.lerp(a[2], b[2], u)
      );
      return out;
    }
    targetDist -= segLen;
  }
  const last = waypoints[waypoints.length - 1];
  out.set(last[0], last[1], last[2]);
  return out;
};

const ZAMZAM_TO_SAFA_WAYPOINTS: ReadonlyArray<[number, number, number]> = [
  [33.70, 0.22, 19.86],
  [31.6, 0.22, 21.8],
  [29.0, 0.22, 25.4],
  [26.8, 0.22, 30.2],
  [27.4, 0.22, 33.8],
  [31.8, 0.22, 39.2],
  [37.4, 0.22, 44.6],
  [42.6, 0.22, 49.6],
  [49.0, 0.22, 52.8],
  [54.2, 0.15, 53.25],
  [59.4, 0.79, 53.28],
  [64.0, 1.05, 53.8],
  [68.4, 1.62, 58.2],
  [71.6, 2.08, 63.2],
  [HARAM_DIMENSIONS.masaX, MASA_ROCK_SUMMIT_Y, MASA_SUMMIT_STAND_Z],
];
const ZAMZAM_TO_SAFA_CURVE = new THREE.CatmullRomCurve3(
  ZAMZAM_TO_SAFA_WAYPOINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z))
);
const _zamzamCurveTan = new THREE.Vector3();

const TAWAF_TO_MAQAM_WAYPOINTS: ReadonlyArray<[number, number, number]> = [
  [15.77, 0.20, 15.77],
  [23.2, 0.22, 13.5],
  [27.2, 0.22, 6.2],
  [28.0, 0.22, -1.46],
];

const lerpAngle = (a: number, b: number, t: number): number => {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * THREE.MathUtils.clamp(t, 0, 1);
};

// Maps uniform lap time [0..1] to Sa'i corridor position [0..1] (131m total [+65.5..-65.5]; fixed green Harwalah zone at z in [+12.5, +37.5])
const SAI_CORRIDOR_LEN = MASA_RAMP_END_Z * 2;
const SAI_FAST_SPEED_MULT = 1.7;
const SAI_FAST_WEIGHT = 25 / SAI_FAST_SPEED_MULT;
const SAI_EVEN_U_START = (MASA_RAMP_END_Z - 37.5) / SAI_CORRIDOR_LEN;
const SAI_EVEN_U_END = (MASA_RAMP_END_Z - 12.5) / SAI_CORRIDOR_LEN;
const SAI_ODD_U_START = (12.5 + MASA_RAMP_END_Z) / SAI_CORRIDOR_LEN;
const SAI_ODD_U_END = (37.5 + MASA_RAMP_END_Z) / SAI_CORRIDOR_LEN;
const SAI_TOTAL_TIME_WEIGHT =
  (MASA_RAMP_END_Z - 37.5) + SAI_FAST_WEIGHT + (12.5 + MASA_RAMP_END_Z);
const SAI_EVEN_T_START = (MASA_RAMP_END_Z - 37.5) / SAI_TOTAL_TIME_WEIGHT;
const SAI_EVEN_T_END = ((MASA_RAMP_END_Z - 37.5) + SAI_FAST_WEIGHT) / SAI_TOTAL_TIME_WEIGHT;
const SAI_ODD_T_START = (12.5 + MASA_RAMP_END_Z) / SAI_TOTAL_TIME_WEIGHT;
const SAI_ODD_T_END = ((12.5 + MASA_RAMP_END_Z) + SAI_FAST_WEIGHT) / SAI_TOTAL_TIME_WEIGHT;

const mapSaiSpeedProgress = (t: number, lapIdx: number): number => {
  const clamped = THREE.MathUtils.clamp(t, 0, 1);
  const isEven = lapIdx % 2 === 0;
  const tStart = isEven ? SAI_EVEN_T_START : SAI_ODD_T_START;
  const tEnd = isEven ? SAI_EVEN_T_END : SAI_ODD_T_END;
  const uStart = isEven ? SAI_EVEN_U_START : SAI_ODD_U_START;
  const uEnd = isEven ? SAI_EVEN_U_END : SAI_ODD_U_END;
  if (clamped < tStart) {
    return (clamped / tStart) * uStart;
  }
  if (clamped <= tEnd) {
    return uStart + ((clamped - tStart) / (tEnd - tStart)) * (uEnd - uStart);
  }
  return uEnd + ((clamped - tEnd) / (1 - tEnd)) * (1 - uEnd);
};

const invertSaiSpeedProgress = (u: number, lapIdx: number): number => {
  const clamped = THREE.MathUtils.clamp(u, 0, 1);
  const isEven = lapIdx % 2 === 0;
  const tStart = isEven ? SAI_EVEN_T_START : SAI_ODD_T_START;
  const tEnd = isEven ? SAI_EVEN_T_END : SAI_ODD_T_END;
  const uStart = isEven ? SAI_EVEN_U_START : SAI_ODD_U_START;
  const uEnd = isEven ? SAI_EVEN_U_END : SAI_ODD_U_END;
  if (clamped < uStart) {
    return uStart > 0 ? (clamped / uStart) * tStart : 0;
  }
  if (clamped <= uEnd) {
    return tStart + ((clamped - uStart) / Math.max(1e-6, uEnd - uStart)) * (tEnd - tStart);
  }
  return tEnd + ((clamped - uEnd) / Math.max(1e-6, 1 - uEnd)) * (1 - tEnd);
};

const SAI_DESCENT_FRAC = 0.125;
const SAI_DESCENT_END_Z = 58.0;
const SAI_DESCENT_U_JOIN = (MASA_RAMP_END_Z - SAI_DESCENT_END_Z) / SAI_CORRIDOR_LEN;
const SAI_DESCENT_T_JOIN = (MASA_RAMP_END_Z - SAI_DESCENT_END_Z) / SAI_TOTAL_TIME_WEIGHT;
const _saiJoinVec = new THREE.Vector3();
const _saiCamJoinHero = new THREE.Vector3();
const _saiCamJoinPos = new THREE.Vector3();

const evalSaiWalkPoint = (
  lapIdx: number,
  walkFracVal: number,
  out: THREE.Vector3,
  allowHarwalah = true
): THREE.Vector3 => {
  const wf = THREE.MathUtils.clamp(walkFracVal, 0, 1);
  if (wf < SAI_DESCENT_FRAC) {
    const s = wf / SAI_DESCENT_FRAC;
    // Calm initial step off Mount Safa/Marwah rock smoothly matching corridor walking speed at s = 1
    const u = 0.30 * s + 0.66 * s * s + 0.04 * s * s * s;
    const isGoingNorth = lapIdx % 2 === 0;
    const startZ = isGoingNorth ? MASA_SUMMIT_STAND_Z : -MASA_SUMMIT_STAND_Z;
    const endZ = isGoingNorth ? SAI_DESCENT_END_Z : -SAI_DESCENT_END_Z;
    sampleSaiPoint(lapIdx, SAI_DESCENT_U_JOIN, _saiJoinVec);
    // Step straight down the granite rock slope first (67.2 -> 65.5), then curve smoothly onto the walkway lane
    const lateralBlend = THREE.MathUtils.smoothstep(u, 0.14, 0.96);
    const x = THREE.MathUtils.lerp(HARAM_DIMENSIONS.masaX, _saiJoinVec.x, lateralBlend);
    const z = THREE.MathUtils.lerp(startZ, endZ, u);
    return out.set(x, getMasaGroundHeightAt(x, z), z);
  }
  const laneWalkU = THREE.MathUtils.clamp(
    (wf - SAI_DESCENT_FRAC) / (1 - SAI_DESCENT_FRAC),
    0,
    1
  );
  if (!allowHarwalah) {
    const lapSpatialFrac = THREE.MathUtils.lerp(SAI_DESCENT_U_JOIN, 1, laneWalkU);
    return sampleSaiPoint(lapIdx, lapSpatialFrac, out);
  }
  const remappedT = THREE.MathUtils.lerp(SAI_DESCENT_T_JOIN, 1, laneWalkU);
  const lapSpatialFrac = mapSaiSpeedProgress(remappedT, lapIdx);
  return sampleSaiPoint(lapIdx, lapSpatialFrac, out);
};

const detectSoftwareWebGL = (): boolean => {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
};

const getDeviceLightingPreset = (now = new Date()): LightingPreset => {
  const hm = now.getHours() + now.getMinutes() / 60;
  // Sunrise twilight (05:00-06:15) & Sunset golden hour (16:45-18:45)
  if ((hm >= 5 && hm < 6.25) || (hm >= 16.75 && hm < 18.75)) {
    return 'sunset';
  }
  // Daytime (06:15-16:45)
  if (hm >= 6.25 && hm < 16.75) {
    return 'day';
  }
  // Nighttime (18:45-05:00)
  return 'night';
};

const QUALITY_PRESET_ORDER: GraphicsQualityPreset[] = ['auto', 'high', 'balanced', 'eco'];

const getQualityPresetLabel = (preset: GraphicsQualityPreset, isEn: boolean): string => {
  switch (preset) {
    case 'auto':
      return isEn ? 'Auto' : 'تلقائي';
    case 'high':
      return isEn ? 'High' : 'عالية';
    case 'balanced':
      return isEn ? 'Balanced' : 'متوسطة';
    case 'eco':
      return isEn ? 'Eco' : 'موفر';
  }
};

export const MasjidHaram3DViewer: React.FC<MasjidHaram3DViewerProps> = ({
  s3d,
  onClose,
  initialFocus = 'exterior',
  tourOnly = false,
}) => {
  const { language, isRTL } = useLanguage();
  const isEn = language === 'en';
  const startsInTour = tourOnly || initialFocus === 'tour';

  const mountRef = useRef<HTMLDivElement | null>(null);
  const joystickBaseRef = useRef<HTMLDivElement | null>(null);

  const [mode, setMode] = useState<ViewerMode>(initialFocus === 'walk' ? 'walk' : 'orbit');
  const [dockTab, setDockTab] = useState<DockTab>(
    startsInTour ? 'tour' : initialFocus === 'gates' ? 'gates' : 'landmarks'
  );
  const [dockExpanded, setDockExpanded] = useState<boolean>(true);
  const [lighting, setLighting] = useState<LightingPreset>(() => getDeviceLightingPreset());
  const [roofCutaway, setRoofCutaway] = useState<number>(0);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [gateFilter, setGateFilter] = useState<'all' | HaramGateDirection>('all');
  const [selectedGate, setSelectedGate] = useState<HaramGateInfo | null>(null);
  const [selectedLandmark, setSelectedLandmark] = useState<HaramLandmarkInfo | null>(() => {
    if (startsInTour || initialFocus === 'gates') return null;
    return (
      HARAM_LANDMARKS.find((l) =>
        initialFocus === 'kaaba'
          ? l.id === 'kaaba'
          : initialFocus === 'masa'
            ? l.id === 'safa-marwah'
            : l.id === 'exterior-overview'
      ) || HARAM_LANDMARKS[0]
    );
  });
  const [activeTourIdx, setActiveTourIdx] = useState<number>(0);
  const [tourPhase, setTourPhase] = useState<'choose-landmark' | 'active'>('choose-landmark');
  const [tourViewMode, setTourViewMode] = useState<TourViewMode>('closeup');
  const [heroCharacter, setHeroCharacter] = useState<HeroCharacterType>('man');
  const [selectedTourOrigin, setSelectedTourOrigin] = useState<TourExteriorLandmarkOrigin | null>(null);
  const [tourDockVisible, setTourDockVisible] = useState<boolean>(true);
  const [tourPlaying, setTourPlaying] = useState<boolean>(false);
  const [tourSpeed, setTourSpeed] = useState<1 | 2 | 4>(1);
  const [tourProgress, setTourProgress] = useState<number>(0);
  const [tahallulStage, setTahallulStage] = useState<0 | 1 | 2>(0);
  const [liveLapBadge, setLiveLapBadge] = useState<{ kind: 'tawaf' | 'sai'; lap: number } | null>(null);
  const [tourRitualBanner, setTourRitualBanner] = useState<TourRitualBanner | null>(null);
  const [showTahallulCard, setShowTahallulCard] = useState<boolean>(false);
  const [gateRouteOrigin, setGateRouteOrigin] = useState<TourExteriorLandmarkOrigin | null>(null);
  const [gateRoutePlaying, setGateRoutePlaying] = useState<boolean>(false);
  const [gateRouteFinished, setGateRouteFinished] = useState<boolean>(false);
  const [gateRouteProgress, setGateRouteProgress] = useState<number>(0);
  const [webglError, setWebglError] = useState<boolean>(false);
  const [sceneReady, setSceneReady] = useState<boolean>(false);
  const [pins, setPins] = useState<ProjectedPin[]>([]);
  const [joystickKnob, setJoystickKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [qualityPreset, setQualityPreset] = useState<GraphicsQualityPreset>(() =>
    getStoredQualityPreset()
  );
  const [qualityMenuOpen, setQualityMenuOpen] = useState<boolean>(false);
  const qualityMenuRef = useRef<HTMLDivElement | null>(null);

  // Mutable refs for 60fps Three.js loop without tearing down WebGL
  const modeRef = useRef<ViewerMode>(mode);
  const lightingRef = useRef<LightingPreset>(lighting);
  const dockTabRef = useRef<DockTab>(dockTab);
  const showLabelsRef = useRef<boolean>(showLabels);
  const roofCutawayRef = useRef<number>(roofCutaway);
  const selectedGateRef = useRef<HaramGateInfo | null>(selectedGate);
  const selectedLandmarkRef = useRef<HaramLandmarkInfo | null>(selectedLandmark);
  const activeTourIdxRef = useRef<number>(activeTourIdx);
  const tourPhaseRef = useRef<'choose-landmark' | 'active'>(tourPhase);
  const tourViewModeRef = useRef<TourViewMode>(tourViewMode);
  const heroCharacterRef = useRef<HeroCharacterType>(heroCharacter);
  const selectedTourOriginRef = useRef<TourExteriorLandmarkOrigin | null>(selectedTourOrigin);
  const tourDockVisibleRef = useRef<boolean>(tourDockVisible);
  const tourPlayingRef = useRef<boolean>(tourPlaying);
  const tourSpeedRef = useRef<1 | 2 | 4>(tourSpeed);
  const tourProgressRef = useRef<number>(0);
  const tourFollowCamRef = useRef<boolean>(true);
  const tourCamDetachedRef = useRef<boolean>(false);
  const gateRouteOriginRef = useRef<TourExteriorLandmarkOrigin | null>(gateRouteOrigin);
  const gateRoutePlayingRef = useRef<boolean>(gateRoutePlaying);
  const gateRouteFinishedRef = useRef<boolean>(gateRouteFinished);
  const gateRouteProgressRef = useRef<number>(0);
  const gateRouteDurationRef = useRef<number>(12);
  const sceneHandlesRef = useRef<HaramSceneHandles | null>(null);
  const threeSceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const takbirBadgeRef = useRef<HTMLDivElement | null>(null);
  const heroBannerRef = useRef<HTMLDivElement | null>(null);
  const fadeOverlayRef = useRef<HTMLDivElement | null>(null);
  const progressBarFillRef = useRef<HTMLDivElement | null>(null);
  const pinElsRef = useRef<Record<string, HTMLButtonElement | null>>({});
  const lastPinsKeyRef = useRef<string>('');
  const tourBannerActiveRef = useRef<boolean>(false);
  const tourBannerKeyRef = useRef<string>('');
  const showTahallulCardRef = useRef<boolean>(false);
  const qualityPresetRef = useRef<GraphicsQualityPreset>(qualityPreset);
  const applyQualityPresetRef = useRef<((preset: GraphicsQualityPreset) => void) | null>(null);
  const bumpActivityRef = useRef<(() => void) | null>(null);
  const onCloseRef = useRef<(() => void) | undefined>(onClose);
  const triggerSafeCloseRef = useRef<(fromPointerUp?: boolean) => void>(() => {});
  const closingGuardTimerRef = useRef<number | null>(null);

  // Camera smooth transition state (exponentially damped, cancelled on user touch)
  const camAnimRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(-152, 108, 174),
    target: new THREE.Vector3(0, 8, 8),
  });

  // Zero-lag velocity feed-forward tracker for moving tour subjects
  const tourFollowTrackRef = useRef<{
    active: boolean;
    key: string;
    camPos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    key: '',
    camPos: new THREE.Vector3(),
    target: new THREE.Vector3(),
  });

  // First-person walkthrough state
  const walkStateRef = useRef<{
    yaw: number;
    pitch: number;
    joyX: number; // -1..1
    joyY: number; // -1..1 (positive = forward)
    keys: Record<string, boolean>;
    looking: boolean;
    lastPointerX: number;
    lastPointerY: number;
    lookPointerId: number | null;
  }>({
    yaw: 0,
    pitch: -0.05,
    joyX: 0,
    joyY: 0,
    keys: {},
    looking: false,
    lastPointerX: 0,
    lastPointerY: 0,
    lookPointerId: null,
  });

  // Phone hardware back button, WebView back gesture & Escape key handler
  const triggerSafeClose = useCallback((fromPointerUp = false) => {
    const closeFn = onCloseRef.current;
    if (!closeFn) return;

    const swallowGhostEvent = (ev: Event) => {
      ev.preventDefault();
      ev.stopPropagation();
      if ('stopImmediatePropagation' in ev && typeof ev.stopImmediatePropagation === 'function') {
        ev.stopImmediatePropagation();
      }
    };
    const eventTypes: Array<keyof WindowEventMap> = [
      'click',
      'dblclick',
      'mousedown',
      'mouseup',
      'contextmenu',
    ];
    eventTypes.forEach((type) => window.addEventListener(type, swallowGhostEvent, true));

    if (closingGuardTimerRef.current !== null) {
      window.clearTimeout(closingGuardTimerRef.current);
    }
    closingGuardTimerRef.current = window.setTimeout(() => {
      eventTypes.forEach((type) => window.removeEventListener(type, swallowGhostEvent, true));
      closingGuardTimerRef.current = null;
    }, 480);

    if (fromPointerUp) {
      // Defer past the current pointerup -> mouseup -> click sequence so trailing
      // synthetic events cannot land on newly mounted cards underneath.
      window.setTimeout(() => {
        closeFn();
      }, 50);
    } else {
      closeFn();
    }
  }, []);

  useEffect(() => {
    onCloseRef.current = onClose;
    triggerSafeCloseRef.current = triggerSafeClose;
    const unregisterBack = onClose
      ? registerBackInterceptor(() => {
          triggerSafeClose(false);
          return true;
        })
      : undefined;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose) {
        triggerSafeClose(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      unregisterBack?.();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose, triggerSafeClose]);

  useEffect(() => {
    modeRef.current = mode;
    if (controlsRef.current) {
      controlsRef.current.enabled = mode === 'orbit';
    }
    if (mode === 'walk' && cameraRef.current) {
      const cam = cameraRef.current;
      // If camera is high up in aerial mode, gently drop down to eye level in southern courtyard or near selected gate
      if (cam.position.y > 14) {
        const startPos = selectedGateRef.current
          ? new THREE.Vector3(
              selectedGateRef.current.exteriorCamera[0] * 0.45 + selectedGateRef.current.position[0] * 0.55,
              2.45,
              selectedGateRef.current.exteriorCamera[2] * 0.45 + selectedGateRef.current.position[2] * 0.55
            )
          : new THREE.Vector3(0, 2.45, 76);
        camAnimRef.current.pos.copy(startPos);
        camAnimRef.current.target.set(0, 2.45, 0);
        camAnimRef.current.active = true;
      }
      // Compute current yaw/pitch looking toward Kaaba & ensure starting position is outside walls/columns
      if (!camAnimRef.current.active && sceneHandlesRef.current) {
        const safeStart = sceneHandlesRef.current.resolveWalkCollision(cam.position.x, cam.position.z, 0.72);
        cam.position.x = safeStart.x;
        cam.position.z = safeStart.z;
      }
      const dir = new THREE.Vector3(0, 2.45, 0).sub(cam.position).normalize();
      walkStateRef.current.yaw = Math.atan2(-dir.x, -dir.z);
      walkStateRef.current.pitch = 0;
    }
  }, [mode]);

  useEffect(() => {
    showLabelsRef.current = showLabels;
  }, [showLabels]);

  useEffect(() => {
    dockTabRef.current = dockTab;
  }, [dockTab]);

  useEffect(() => {
    activeTourIdxRef.current = activeTourIdx;
  }, [activeTourIdx]);

  useEffect(() => {
    tourPhaseRef.current = tourPhase;
  }, [tourPhase]);

  useEffect(() => {
    tourViewModeRef.current = tourViewMode;
  }, [tourViewMode]);

  useEffect(() => {
    heroCharacterRef.current = heroCharacter;
  }, [heroCharacter]);

  useEffect(() => {
    selectedTourOriginRef.current = selectedTourOrigin;
  }, [selectedTourOrigin]);

  useEffect(() => {
    tourDockVisibleRef.current = tourDockVisible;
  }, [tourDockVisible]);

  useEffect(() => {
    tourPlayingRef.current = tourPlaying;
  }, [tourPlaying]);

  useEffect(() => {
    tourSpeedRef.current = tourSpeed;
  }, [tourSpeed]);

  useEffect(() => {
    selectedLandmarkRef.current = selectedLandmark;
  }, [selectedLandmark]);

  useEffect(() => {
    selectedGateRef.current = selectedGate;
    if (!gateRouteOriginRef.current) {
      if (dockTab === 'tour') {
        sceneHandlesRef.current?.showPathForGate(null);
      } else {
        sceneHandlesRef.current?.showPathForGate(selectedGate);
      }
    }
  }, [selectedGate, dockTab, tourPhase, activeTourIdx, selectedTourOrigin]);

  useEffect(() => {
    sceneHandlesRef.current?.setTourCrowdFilter?.(dockTab === 'tour' || tourOnly);
  }, [dockTab, tourOnly]);

  useEffect(() => {
    lightingRef.current = lighting;
    if (sceneHandlesRef.current && threeSceneRef.current) {
      sceneHandlesRef.current.applyLighting(lighting, threeSceneRef.current);
    }
  }, [lighting]);

  useEffect(() => {
    roofCutawayRef.current = roofCutaway;
    sceneHandlesRef.current?.setRoofCutaway(roofCutaway);
  }, [roofCutaway]);

  useEffect(() => {
    qualityPresetRef.current = qualityPreset;
    setStoredQualityPreset(qualityPreset);
    setTextureResolutionScale(getAdaptiveTextureScale(qualityPreset));
    applyQualityPresetRef.current?.(qualityPreset);
  }, [qualityPreset]);

  useEffect(() => {
    bumpActivityRef.current?.();
  }, [
    mode,
    lighting,
    roofCutaway,
    showLabels,
    selectedGate,
    selectedLandmark,
    dockTab,
    tourPhase,
    activeTourIdx,
    tourPlaying,
    tourViewMode,
    heroCharacter,
    gateRoutePlaying,
    qualityPreset,
  ]);

  useEffect(() => {
    if (!tourDockVisible || !dockExpanded || dockTab !== 'tour') {
      setQualityMenuOpen(false);
    }
  }, [tourDockVisible, dockExpanded, dockTab]);

  useEffect(() => {
    if (!qualityMenuOpen) return;
    const handleOutsidePointerDown = (e: PointerEvent) => {
      if (qualityMenuRef.current && !qualityMenuRef.current.contains(e.target as Node)) {
        setQualityMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, [qualityMenuOpen]);

  const handleSelectHeroCharacter = useCallback((next: HeroCharacterType) => {
    const prev = heroCharacterRef.current;
    const wasFemale = prev === 'woman' || prev === 'child_f';
    const willBeFemale = next === 'woman' || next === 'child_f';

    if (
      wasFemale !== willBeFemale &&
      dockTabRef.current === 'tour' &&
      tourPhaseRef.current === 'active'
    ) {
      const activeStop = UMRAH_3D_TOUR_STOPS[activeTourIdxRef.current];
      if (activeStop?.ritualMode === 'sai-7') {
        const SAI_WALK_END = 0.78;
        const SAI_TOTAL_UNITS = 6 + SAI_WALK_END;
        const unitPos = tourProgressRef.current * SAI_TOTAL_UNITS;
        const lapIdx = Math.min(6, Math.floor(unitPos));
        const lapTimeFrac =
          lapIdx < 6
            ? unitPos - lapIdx
            : Math.min(1, (unitPos - 6) / SAI_WALK_END) * SAI_WALK_END;
        if (lapTimeFrac < SAI_WALK_END) {
          const walkFrac = lapTimeFrac / SAI_WALK_END;
          if (walkFrac >= SAI_DESCENT_FRAC) {
            const laneWalkU = THREE.MathUtils.clamp(
              (walkFrac - SAI_DESCENT_FRAC) / (1 - SAI_DESCENT_FRAC),
              0,
              1
            );
            let nextLaneWalkU = laneWalkU;
            if (!wasFemale && willBeFemale) {
              const remappedT = THREE.MathUtils.lerp(SAI_DESCENT_T_JOIN, 1, laneWalkU);
              const curU = mapSaiSpeedProgress(remappedT, lapIdx);
              nextLaneWalkU = THREE.MathUtils.clamp(
                (curU - SAI_DESCENT_U_JOIN) / Math.max(1e-6, 1 - SAI_DESCENT_U_JOIN),
                0,
                1
              );
            } else if (wasFemale && !willBeFemale) {
              const curU = THREE.MathUtils.lerp(SAI_DESCENT_U_JOIN, 1, laneWalkU);
              const targetT = invertSaiSpeedProgress(curU, lapIdx);
              nextLaneWalkU = THREE.MathUtils.clamp(
                (targetT - SAI_DESCENT_T_JOIN) / Math.max(1e-6, 1 - SAI_DESCENT_T_JOIN),
                0,
                1
              );
            }
            const nextWalkFrac = SAI_DESCENT_FRAC + nextLaneWalkU * (1 - SAI_DESCENT_FRAC);
            const nextUnitPos = lapIdx + nextWalkFrac * SAI_WALK_END;
            const nextP = THREE.MathUtils.clamp(nextUnitPos / SAI_TOTAL_UNITS, 0, 1);
            tourProgressRef.current = nextP;
            setTourProgress(nextP);
          }
        }
      } else if (activeStop?.ritualMode === 'marwah-tahallul' && tourProgressRef.current >= 0.28) {
        // Snap camera cleanly between men's Barber Shop and woman's quiet plaza spot without restarting tour
        camAnimRef.current.active = false;
        tourCamDetachedRef.current = false;
        tourFollowCamRef.current = true;
      }
    }

    setHeroCharacter(next);
    heroCharacterRef.current = next;
  }, []);

  const handleToggleHeroCharacterInTour = useCallback(() => {
    const isCurrentlyFemale =
      heroCharacterRef.current === 'woman' || heroCharacterRef.current === 'child_f';
    handleSelectHeroCharacter(isCurrentlyFemale ? 'man' : 'woman');
  }, [handleSelectHeroCharacter]);

  const stopGateRouteTour = useCallback((restoreGatePath = true) => {
    gateRouteOriginRef.current = null;
    gateRoutePlayingRef.current = false;
    gateRouteFinishedRef.current = false;
    gateRouteProgressRef.current = 0;
    setGateRouteOrigin(null);
    setGateRoutePlaying(false);
    setGateRouteFinished(false);
    setGateRouteProgress(0);
    sceneHandlesRef.current?.setLandmarkToGatePath(null);
    if (restoreGatePath && selectedGateRef.current) {
      sceneHandlesRef.current?.showPathForGate(selectedGateRef.current);
    }
  }, []);

  const flyToView = useCallback(
    (camPos: [number, number, number], targetPos: [number, number, number], forceOrbit = false) => {
      if (forceOrbit && modeRef.current !== 'orbit') {
        setMode('orbit');
      }
      camAnimRef.current.pos.set(camPos[0], camPos[1], camPos[2]);
      camAnimRef.current.target.set(targetPos[0], targetPos[1], targetPos[2]);
      camAnimRef.current.active = true;

      // Also align walk yaw/pitch if currently in walk mode
      const dx = targetPos[0] - camPos[0];
      const dy = targetPos[1] - camPos[1];
      const dz = targetPos[2] - camPos[2];
      const horiz = Math.hypot(dx, dz) || 1;
      walkStateRef.current.yaw = Math.atan2(-dx, -dz);
      walkStateRef.current.pitch = THREE.MathUtils.clamp(Math.atan2(dy, horiz), -0.8, 0.8);
    },
    []
  );

  const handleSelectLandmark = useCallback(
    (lm: HaramLandmarkInfo) => {
      stopGateRouteTour(false);
      setSelectedLandmark(lm);
      setSelectedGate(null);
      flyToView(lm.cameraOffset, lm.targetOffset, true);
    },
    [flyToView, stopGateRouteTour]
  );

  const handleSelectGate = useCallback(
    (gate: HaramGateInfo, enterInside = false) => {
      stopGateRouteTour(false);
      setSelectedGate(gate);
      setSelectedLandmark(null);
      if (enterInside) {
        setMode('walk');
        const startX = gate.exteriorCamera[0] * 0.4 + gate.position[0] * 0.6;
        const startZ = gate.exteriorCamera[2] * 0.4 + gate.position[2] * 0.6;
        flyToView([startX, 2.5, startZ], gate.interiorWalkPoint, false);
      } else {
        flyToView(gate.exteriorCamera, [gate.position[0], 5, gate.position[2]], true);
      }
    },
    [flyToView, stopGateRouteTour]
  );

  const handleStartGateRouteFromLandmark = useCallback(
    (gate: HaramGateInfo, origin: TourExteriorLandmarkOrigin) => {
      const handles = sceneHandlesRef.current;
      const waypoints = buildExteriorLandmarkToGateWaypoints(origin.landmarkId, gate);
      gateRouteOriginRef.current = origin;
      gateRoutePlayingRef.current = true;
      gateRouteFinishedRef.current = false;
      gateRouteProgressRef.current = 0;

      setGateRouteOrigin(origin);
      setGateRoutePlaying(true);
      setGateRouteFinished(false);
      setGateRouteProgress(0);
      setSelectedGate(gate);
      selectedGateRef.current = gate;
      setSelectedLandmark(null);
      setRoofCutaway(0);
      setShowLabels(true);
      showLabelsRef.current = true;
      setDockExpanded(false);
      if (modeRef.current !== 'orbit') {
        setMode('orbit');
      }
      camAnimRef.current.active = false;
      tourCamDetachedRef.current = false;
      tourFollowCamRef.current = true;

      if (handles) {
        handles.showPathForGate(null);
        handles.setLandmarkToGatePath(waypoints, gate);
        const len = handles.getLandmarkToGateLength();
        gateRouteDurationRef.current = Math.max(8, Math.min(22, len / 12));
      }
    },
    []
  );

  const handleEnterFromSelectedGate = useCallback(() => {
    if (!selectedGate) return;
    stopGateRouteTour(true);
    setMode('walk');
    const startX = selectedGate.position[0];
    const startZ = selectedGate.position[2];
    const target: [number, number, number] =
      selectedGate.leadsTo === 'masa'
        ? [HARAM_DIMENSIONS.masaX, 2.6, selectedGate.position[2] >= 0 ? 34 : -34]
        : [0, 3.2, 0];
    flyToView([startX, 2.5, startZ], target, false);
  }, [selectedGate, flyToView, stopGateRouteTour]);

  const handleEnterSafaMarwahWalk = useCallback(() => {
    setRoofCutaway(0);
    setMode('walk');
    const lmId = selectedLandmark?.id;
    const mx = HARAM_DIMENSIONS.masaX;
    if (lmId === 'marwah-mount') {
      flyToView([mx, 3.2, -52], [mx, 3.6, -70], false);
    } else if (lmId === 'safa-mount') {
      flyToView([mx, 3.2, 52], [mx, 3.6, 70], false);
    } else {
      flyToView([mx, 2.45, 56], [mx, 2.45, -56], false);
    }
  }, [selectedLandmark, flyToView]);

  const handleTourStop = useCallback(
    (idx: number, autoPlay = true) => {
      const clamped = Math.max(0, Math.min(UMRAH_3D_TOUR_STOPS.length - 1, idx));
      setActiveTourIdx(clamped);
      activeTourIdxRef.current = clamped;
      tourProgressRef.current = 0;
      setTourProgress(0);
      setTahallulStage(0);
      setLiveLapBadge(null);
      showTahallulCardRef.current = false;
      setShowTahallulCard(false);
      tourBannerActiveRef.current = false;
      tourBannerKeyRef.current = '';
      if (fadeOverlayRef.current) {
        fadeOverlayRef.current.style.opacity = '0';
        fadeOverlayRef.current.style.display = 'none';
      }
      camAnimRef.current.active = false;
      tourCamDetachedRef.current = false;
      tourFollowCamRef.current = true;
      if (autoPlay) {
        setTourPlaying(true);
        tourPlayingRef.current = true;
        setTourDockVisible(false);
        tourDockVisibleRef.current = false;
      }
      if (modeRef.current !== 'orbit') {
        setMode('orbit');
      }
      const stop = UMRAH_3D_TOUR_STOPS[clamped];
      const origin = selectedTourOriginRef.current;
      if ((clamped === 0 || clamped === 1) && origin) {
        const g = HARAM_GATES.find((item) => item.id === origin.nearestGateId) || null;
        setSelectedGate(g);
        setSelectedLandmark(null);
      } else {
        setSelectedGate(null);
        if (stop.landmarkId && stop.ritualMode !== 'marwah-tahallul') {
          const lm = HARAM_LANDMARKS.find((item) => item.id === stop.landmarkId) || null;
          setSelectedLandmark(lm);
        } else {
          setSelectedLandmark(null);
          if (stop.ritualMode === 'marwah-tahallul') {
            lastPinsKeyRef.current = '';
            setPins([]);
          }
        }
      }
    },
    []
  );

  const handleSkipTourStage = useCallback(() => {
    if (activeTourIdxRef.current >= UMRAH_3D_TOUR_STOPS.length - 1) return;
    setTourDockVisible(false);
    tourDockVisibleRef.current = false;
    handleTourStop(activeTourIdxRef.current + 1, true);
  }, [handleTourStop]);

  const handleSelectTourExteriorLandmark = useCallback(
    (origin: TourExteriorLandmarkOrigin) => {
      setSelectedTourOrigin(origin);
      selectedTourOriginRef.current = origin;
      setTourPhase('active');
      tourPhaseRef.current = 'active';
      setTourDockVisible(false);
      tourDockVisibleRef.current = false;
      setRoofCutaway(0);
      setShowLabels(true);
      showLabelsRef.current = true;
      handleTourStop(0, true);
    },
    [handleTourStop]
  );


  // Initialize Three.js WebGL scene after letting React paint the loading frame
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let outerDisposed = false;
    let initRaf = 0;
    let cleanupScene: (() => void) | null = null;

    const initScene = () => {
      if (outerDisposed) return;

      const isSoftwareGl = detectSoftwareWebGL();
      const isHighDpi = (typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1) > 1.25;
      const initialPreset = qualityPresetRef.current;
      setTextureResolutionScale(getAdaptiveTextureScale(initialPreset));
      prewarmHaramTextureCanvases();
      const qualityCtrl = new AdaptiveQualityController(isSoftwareGl, initialPreset);
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl && !isHighDpi && !detectLowEndDevice(),
          powerPreference: 'high-performance',
        });
      } catch {
        setWebglError(true);
        return;
      }

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = qualityCtrl.getPreset() === 'eco' ? 1.14 : 1.08;
      renderer.setPixelRatio(getCappedPixelRatio(qualityCtrl.state.maxPixelRatio, isSoftwareGl));
      renderer.shadowMap.enabled = false;

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;
      renderer.setSize(width, height);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.touchAction = 'none';
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      threeSceneRef.current = scene;

      // Studio environment reflection for gold, marble & glass materials (skipped on eco/low tiers)
      let envRT: THREE.WebGLRenderTarget | null = null;
      const ensureEnvRT = (): THREE.WebGLRenderTarget => {
        if (!envRT) {
          const pmrem = new THREE.PMREMGenerator(renderer);
          envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
          pmrem.dispose();
        }
        return envRT;
      };
      scene.environment = qualityCtrl.state.enableEnvMap ? ensureEnvRT().texture : null;

      const camera = new THREE.PerspectiveCamera(54, width / height, 0.5, 1400);
      const startLm =
        HARAM_LANDMARKS.find((l) =>
          initialFocus === 'kaaba'
            ? l.id === 'kaaba'
            : initialFocus === 'masa'
              ? l.id === 'safa-marwah'
              : l.id === 'exterior-overview'
        ) || HARAM_LANDMARKS[0];
      if (tourOnly || initialFocus === 'tour') {
        const isPortrait = width < height;
        if (isPortrait) {
          camera.position.set(-200, 155, 230);
        } else {
          camera.position.set(-162, 128, 186);
        }
      } else {
        camera.position.set(...startLm.cameraOffset);
      }
      cameraRef.current = camera;

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.06;
      controls.screenSpacePanning = false;
      controls.minDistance = 4.5;
      controls.maxDistance = 380;
      controls.maxPolarAngle = Math.PI / 2 - 0.035;
      if (tourOnly || initialFocus === 'tour') {
        controls.target.set(0, 12, 0);
      } else {
        controls.target.set(...startLm.targetOffset);
      }
      controls.enabled = modeRef.current === 'orbit';
      controlsRef.current = controls;

      let lastInteractionMs = performance.now();
      const markActive = () => {
        lastInteractionMs = performance.now();
      };

      // Cancel automatic camera glide if user grabs screen or scrolls zoom
      const onControlStart = () => {
        markActive();
        camAnimRef.current.active = false;
        tourFollowCamRef.current = false;
        tourFollowTrackRef.current.active = false;
      };
      controls.addEventListener('start', onControlStart);
      controls.addEventListener('change', markActive);

      // Build complete Masjid al-Haram scene
      let handles: HaramSceneHandles;
      const shadowLights: THREE.DirectionalLight[] = [];
      const syncRendererQuality = () => {
        renderer.setPixelRatio(
          getCappedPixelRatio(qualityCtrl.state.maxPixelRatio, isSoftwareGl)
        );
        applyDirectionalShadowQuality(
          renderer,
          shadowLights,
          qualityCtrl.state.shadowMode,
          isSoftwareGl
        );
        renderer.toneMappingExposure =
          qualityCtrl.getPreset() === 'eco'
            ? qualityCtrl.state.enableEnvMap
              ? 1.14
              : 1.24
            : 1.08;
        scene.environment = qualityCtrl.state.enableEnvMap ? ensureEnvRT().texture : null;
      };
      try {
        handles = buildMasjidHaramScene(renderer, isSoftwareGl);
        handles.setTourCrowdFilter(dockTabRef.current === 'tour' || tourOnly);
        scene.add(handles.root);
        handles.applyLighting(lightingRef.current, scene);
        if (handles.sunLight) {
          shadowLights.push(handles.sunLight);
        }
        syncRendererQuality();
        if (roofCutawayRef.current > 0) {
          handles.setRoofCutaway(roofCutawayRef.current);
        }
        sceneHandlesRef.current = handles;
        applyQualityPresetRef.current = (nextPreset) => {
          qualityCtrl.setPreset(nextPreset);
          syncRendererQuality();
          markActive();
        };
        bumpActivityRef.current = markActive;
      } catch {
        controls.removeEventListener('start', onControlStart);
        controls.removeEventListener('change', markActive);
        controls.dispose();
        disposeSceneResources(scene, envRT ? [envRT] : [], renderer);
        clearTextureCanvasCache();
        renderer.dispose();
        setWebglError(true);
        return;
      }

      // Raycaster for tapping Gates directly on the 3D canvas
      const raycaster = new THREE.Raycaster();
      raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    const activePointers = new Set<number>();
    let pointerDownXY = {
      x: 0,
      y: 0,
      time: 0,
      onCanvas: false,
      pointerId: -1,
      hadMultiTouch: false,
      wasDetached: false,
    };

    const onPointerDown = (e: PointerEvent) => {
      markActive();
      activePointers.add(e.pointerId);
      if (activePointers.size > 1) {
        pointerDownXY.hadMultiTouch = true;
        tourCamDetachedRef.current = true;
        tourFollowCamRef.current = false;
        tourFollowTrackRef.current.active = false;
        return;
      }
      pointerDownXY = {
        x: e.clientX,
        y: e.clientY,
        time: performance.now(),
        onCanvas: true,
        pointerId: e.pointerId,
        hadMultiTouch: false,
        wasDetached: tourCamDetachedRef.current,
      };
      if (modeRef.current === 'walk') {
        camAnimRef.current.active = false;
        walkStateRef.current.looking = true;
        walkStateRef.current.lookPointerId = e.pointerId;
        walkStateRef.current.lastPointerX = e.clientX;
        walkStateRef.current.lastPointerY = e.clientY;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activePointers.size > 0 || walkStateRef.current.looking) {
        markActive();
      }
      if (pointerDownXY.onCanvas && e.pointerId === pointerDownXY.pointerId) {
        if (Math.hypot(e.clientX - pointerDownXY.x, e.clientY - pointerDownXY.y) >= 10) {
          tourCamDetachedRef.current = true;
          tourFollowTrackRef.current.active = false;
        }
      }
      if (
        modeRef.current === 'walk' &&
        walkStateRef.current.looking &&
        walkStateRef.current.lookPointerId === e.pointerId
      ) {
        const dx = e.clientX - walkStateRef.current.lastPointerX;
        const dy = e.clientY - walkStateRef.current.lastPointerY;
        walkStateRef.current.lastPointerX = e.clientX;
        walkStateRef.current.lastPointerY = e.clientY;
        walkStateRef.current.yaw -= dx * 0.0045;
        walkStateRef.current.pitch = THREE.MathUtils.clamp(
          walkStateRef.current.pitch - dy * 0.0038,
          -0.95,
          1.05
        );
      }
    };

    const onPointerCancel = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (walkStateRef.current.lookPointerId === e.pointerId) {
        walkStateRef.current.looking = false;
        walkStateRef.current.lookPointerId = null;
      }
      if (e.pointerId === pointerDownXY.pointerId) {
        pointerDownXY.onCanvas = false;
      }
    };

    const onWheel = () => {
      markActive();
      tourCamDetachedRef.current = true;
      tourFollowCamRef.current = false;
      tourFollowTrackRef.current.active = false;
    };

    const onPointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (walkStateRef.current.lookPointerId === e.pointerId) {
        walkStateRef.current.looking = false;
        walkStateRef.current.lookPointerId = null;
      }
      if (!pointerDownXY.onCanvas || e.pointerId !== pointerDownXY.pointerId) return;
      pointerDownXY.onCanvas = false;
      if (pointerDownXY.hadMultiTouch) return;

      const dist = Math.hypot(e.clientX - pointerDownXY.x, e.clientY - pointerDownXY.y);
      const dt = performance.now() - pointerDownXY.time;
      if (dist >= 10 || dt >= 350) {
        tourCamDetachedRef.current = true;
        return;
      }

      if (dockTabRef.current === 'tour') {
        if (tourPhaseRef.current === 'active') {
          const isTourCompleted =
            activeTourIdxRef.current >= UMRAH_3D_TOUR_STOPS.length - 1 &&
            tourProgressRef.current >= 0.99;

          if (isTourCompleted) {
            if (onCloseRef.current) {
              e.preventDefault();
              e.stopPropagation();
              triggerSafeCloseRef.current(true);
            } else if (pointerDownXY.wasDetached) {
              if (modeRef.current !== 'orbit') setMode('orbit');
              camAnimRef.current.active = false;
              tourCamDetachedRef.current = false;
              tourFollowCamRef.current = true;
            } else {
              handleTourStop(0, true);
            }
          } else if (tourPlayingRef.current && !pointerDownXY.wasDetached) {
            // Tap while playing -> pause temporarily so user can rotate/zoom/inspect freely
            tourPlayingRef.current = false;
            setTourPlaying(false);
            setTourProgress(THREE.MathUtils.clamp(tourProgressRef.current, 0, 1));
            tourFollowCamRef.current = false;
            tourDockVisibleRef.current = true;
            setTourDockVisible(true);
            setDockExpanded(true);
          } else {
            // Tap after pausing or after moving/zooming -> restore original tour view & continue
            if (modeRef.current !== 'orbit') setMode('orbit');
            camAnimRef.current.active = false;
            tourCamDetachedRef.current = false;
            tourFollowCamRef.current = true;
            tourDockVisibleRef.current = false;
            setTourDockVisible(false);
            tourPlayingRef.current = true;
            setTourPlaying(true);
          }
        }
        return;
      }

      if (
        dockTabRef.current === 'gates' &&
        gateRouteOriginRef.current &&
        selectedGateRef.current
      ) {
        if (gateRouteFinishedRef.current) {
          if (pointerDownXY.wasDetached) {
            if (modeRef.current !== 'orbit') setMode('orbit');
            camAnimRef.current.active = false;
            tourCamDetachedRef.current = false;
            tourFollowCamRef.current = true;
          }
          setDockExpanded(true);
        } else if (gateRoutePlayingRef.current && !pointerDownXY.wasDetached) {
          // Tap while gate-route tour is playing -> pause temporarily & show controls
          gateRoutePlayingRef.current = false;
          setGateRoutePlaying(false);
          tourFollowCamRef.current = false;
          setDockExpanded(true);
        } else {
          // Tap after pausing or after moving/zooming -> restore tour camera & resume gate tour
          if (modeRef.current !== 'orbit') setMode('orbit');
          camAnimRef.current.active = false;
          tourCamDetachedRef.current = false;
          tourFollowCamRef.current = true;
          gateRoutePlayingRef.current = true;
          setGateRoutePlaying(true);
          setDockExpanded(false);
        }
        return;
      }

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(handles.gateHitboxes, false);
      if (hits.length > 0) {
        const gateId = hits[0].object.userData?.gateId;
        const gate = HARAM_GATES.find((g) => g.id === gateId);
        if (gate) {
          handleSelectGate(gate, false);
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      markActive();
      walkStateRef.current.keys[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      walkStateRef.current.keys[e.code] = false;
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => {
      markActive();
      setWebglError(false);
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    domEl.addEventListener('webglcontextlost', onContextLost);
    domEl.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      if (!container) return;
      markActive();
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(getCappedPixelRatio(qualityCtrl.state.maxPixelRatio, isSoftwareGl));
      renderer.setSize(w, h);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize);

    // Animation loop with software WebGL pacing guard
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let markedReady = false;
    let lastPinUpdate = 0;
    let lastPinCamX = Number.NaN;
    let lastPinCamY = Number.NaN;
    let lastPinCamZ = Number.NaN;
    let lastPinQx = Number.NaN;
    let lastPinQy = Number.NaN;
    let lastPinQz = Number.NaN;
    let lastPinQw = Number.NaN;
    let lastPinContextKey = '';

    const commitPins = (nextPins: ProjectedPin[]) => {
      const nextKey = nextPins.map((p) => `${p.id}:${p.label}`).join('|');
      if (nextKey === lastPinsKeyRef.current) {
        for (let i = 0; i < nextPins.length; i++) {
          const p = nextPins[i];
          const el = pinElsRef.current[p.id];
          if (el) {
            el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
          }
        }
      } else {
        lastPinsKeyRef.current = nextKey;
        setPins(nextPins);
      }
    };

    const projectLabels = (nowMs: number) => {
      if (nowMs - lastPinUpdate < 75) return; // ~13Hz DOM projection keeps mobile silky smooth
      lastPinUpdate = nowMs;

      const isTourTab = dockTabRef.current === 'tour';

      if (!showLabelsRef.current && !isTourTab) {
        if (lastPinsKeyRef.current !== '') {
          lastPinsKeyRef.current = '';
          setPins([]);
        }
        lastPinContextKey = 'hidden';
        return;
      }

      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const pinContextKey = `${dockTabRef.current}|${tourPhaseRef.current}|${activeTourIdxRef.current}|${selectedTourOriginRef.current?.landmarkId || ''}|${selectedGateRef.current?.id || ''}|${gateRouteOriginRef.current?.landmarkId || ''}|${showLabelsRef.current ? 1 : 0}|${w}x${h}`;
      const camStatic =
        pinContextKey === lastPinContextKey &&
        Math.abs(camera.position.x - lastPinCamX) < 0.06 &&
        Math.abs(camera.position.y - lastPinCamY) < 0.06 &&
        Math.abs(camera.position.z - lastPinCamZ) < 0.06 &&
        Math.abs(camera.quaternion.x - lastPinQx) < 0.0015 &&
        Math.abs(camera.quaternion.y - lastPinQy) < 0.0015 &&
        Math.abs(camera.quaternion.z - lastPinQz) < 0.0015 &&
        Math.abs(camera.quaternion.w - lastPinQw) < 0.0015;
      if (camStatic) return;

      lastPinContextKey = pinContextKey;
      lastPinCamX = camera.position.x;
      lastPinCamY = camera.position.y;
      lastPinCamZ = camera.position.z;
      lastPinQx = camera.quaternion.x;
      lastPinQy = camera.quaternion.y;
      lastPinQz = camera.quaternion.z;
      lastPinQw = camera.quaternion.w;

      const nextPins: ProjectedPin[] = [];

      const isLandmarkActuallyVisible = (lm: HaramLandmarkInfo) => {
        if (EXTERIOR_TOUR_LANDMARK_SET.has(lm.id)) {
          _visTestVec.set(lm.position[0], lm.position[1] + 18, lm.position[2]);
          return handles.isWorldPointVisible(camera.position, _visTestVec, 14.0);
        }
        if (lm.id === 'kaaba') {
          const topVisible = handles.isWorldPointVisible(
            camera.position,
            _visTestVec.set(0, 8.2, 0),
            0.65
          );
          if (topVisible) return true;
          return handles.isWorldPointVisible(
            camera.position,
            _visTestVec.set(0, 5.2, 0),
            4.9
          );
        }
        if (lm.id === 'black-stone') {
          if (camera.position.y < 22) {
            const dx = camera.position.x - lm.position[0];
            const dz = camera.position.z - lm.position[2];
            const len = Math.hypot(dx, dz) || 1;
            if ((dx / len) * 0.653 + (dz / len) * 0.757 <= 0.14) return false;
          }
          _visTestVec.set(3.6, 1.65, 4.1);
          return handles.isWorldPointVisible(camera.position, _visTestVec, 0.35);
        }
        if (lm.id === 'yemeni-corner') {
          if (camera.position.y < 22) {
            const dx = camera.position.x - lm.position[0];
            const dz = camera.position.z - lm.position[2];
            const len = Math.hypot(dx, dz) || 1;
            if ((dx / len) * -0.653 + (dz / len) * 0.757 <= 0.14) return false;
          }
          _visTestVec.set(-3.6, 1.65, 4.1);
          return handles.isWorldPointVisible(camera.position, _visTestVec, 0.35);
        }
        if (lm.id === 'multazam-door') {
          if (camera.position.y < 22) {
            const dx = camera.position.x - lm.position[0];
            const dz = camera.position.z - lm.position[2];
            const len = Math.hypot(dx, dz) || 1;
            if (dx / len <= 0.15) return false;
          }
          _visTestVec.set(3.65, 2.8, 1.3);
          return handles.isWorldPointVisible(camera.position, _visTestVec, 0.35);
        }
        if (lm.id === 'hijr-ismail') {
          _visTestVec.set(0, 1.75, -7.2);
          return handles.isWorldPointVisible(camera.position, _visTestVec, 0.45);
        }
        if (lm.id === 'maqam-ibrahim') {
          _visTestVec.set(HARAM_DIMENSIONS.maqamX, 2.25, HARAM_DIMENSIONS.maqamZ);
          return handles.isWorldPointVisible(camera.position, _visTestVec, 0.9);
        }
        if (lm.id === 'zamzam') {
          _visTestVec.set(15.5, 1.5, 7.5);
          return handles.isWorldPointVisible(camera.position, _visTestVec, 0.6);
        }
        if (lm.id === 'safa-mount') {
          _visTestVec.set(HARAM_DIMENSIONS.masaX, 4.2, MASA_SUMMIT_STAND_Z);
          return handles.isWorldPointVisible(camera.position, _visTestVec, 0.6);
        }
        if (lm.id === 'marwah-mount') {
          _visTestVec.set(HARAM_DIMENSIONS.masaX, 4.2, -MASA_SUMMIT_STAND_Z);
          return handles.isWorldPointVisible(camera.position, _visTestVec, 0.6);
        }
        _visTestVec.set(lm.position[0], lm.position[1] + 2.2, lm.position[2]);
        return handles.isWorldPointVisible(camera.position, _visTestVec, 0.8);
      };

      // Strict label filtering during Umrah Tour: hide all unrelated & occluded landmarks & gates
      if (isTourTab) {
        if (tourPhaseRef.current === 'choose-landmark') {
          for (let i = 0; i < HARAM_LANDMARKS.length; i++) {
            const lm = HARAM_LANDMARKS[i];
            if (!EXTERIOR_TOUR_LANDMARK_SET.has(lm.id)) continue;
            _projVec.set(lm.position[0], lm.position[1] + getLandmarkPinYOffset(lm), lm.position[2]);
            const dist = camera.position.distanceTo(_projVec);
            if (dist > 650) continue;
            if (!isLandmarkActuallyVisible(lm)) continue;
            _projVec.project(camera);
            if (_projVec.z > 1 || _projVec.z < -1) continue;
            const sx = ((_projVec.x + 1) / 2) * w;
            const sy = ((-_projVec.y + 1) / 2) * h;
            if (sx < 20 || sx > w - 20 || sy < 48 || sy > h - 135) continue;
            nextPins.push({
              id: lm.id,
              label: isEn ? lm.nameEn : lm.nameAr,
              x: sx,
              y: sy,
              visible: true,
              kind: 'landmark',
              distance: dist,
            });
          }
          commitPins(nextPins);
          return;
        }

        const origin = selectedTourOriginRef.current || TOUR_EXTERIOR_ORIGINS[0];
        const activeStop = UMRAH_3D_TOUR_STOPS[activeTourIdxRef.current] || UMRAH_3D_TOUR_STOPS[0];
        const isArrival = activeStop.ritualMode === 'arrival';
        const allowedSet = !isArrival ? TOUR_RITUAL_LANDMARK_SETS[activeStop.ritualMode] : undefined;

        for (let i = 0; i < HARAM_LANDMARKS.length; i++) {
          const lm = HARAM_LANDMARKS[i];
          if (isArrival ? lm.id !== origin.landmarkId : !allowedSet || !allowedSet.has(lm.id)) continue;
          const isExteriorTower = EXTERIOR_TOUR_LANDMARK_SET.has(lm.id);
          _projVec.set(lm.position[0], lm.position[1] + getLandmarkPinYOffset(lm), lm.position[2]);
          const dist = camera.position.distanceTo(_projVec);
          if (dist > (isExteriorTower ? 600 : 320)) continue;
          if (!isLandmarkActuallyVisible(lm)) continue;
          _projVec.project(camera);
          if (_projVec.z > 1 || _projVec.z < -1) continue;
          const sx = ((_projVec.x + 1) / 2) * w;
          const sy = ((-_projVec.y + 1) / 2) * h;
          if (sx < 24 || sx > w - 24 || sy < 58 || sy > h - 140) continue;
          nextPins.push({
            id: lm.id,
            label: isEn ? lm.nameEn : lm.nameAr,
            x: sx,
            y: sy,
            visible: true,
            kind: 'landmark',
            distance: dist,
          });
        }

        commitPins(nextPins);
        return;
      }

      // Active Gate-Route Tour (Gates tab): show only the starting exterior landmark pin when visible
      if (dockTabRef.current === 'gates' && gateRouteOriginRef.current && selectedGateRef.current) {
        const startLm = HARAM_LANDMARKS.find(
          (lm) => lm.id === gateRouteOriginRef.current?.landmarkId
        );
        if (startLm && isLandmarkActuallyVisible(startLm)) {
          _projVec.set(startLm.position[0], startLm.position[1] + 18, startLm.position[2]);
          const dist = camera.position.distanceTo(_projVec);
          _projVec.project(camera);
          if (_projVec.z <= 1 && _projVec.z >= -1) {
            const sx = ((_projVec.x + 1) / 2) * w;
            const sy = ((-_projVec.y + 1) / 2) * h;
            if (sx >= 20 && sx <= w - 20 && sy >= 14 && sy <= h - 90) {
              nextPins.push({
                id: startLm.id,
                label: isEn ? startLm.nameEn : startLm.nameAr,
                x: sx,
                y: sy,
                visible: true,
                kind: 'landmark',
                distance: dist,
              });
            }
          }
        }
        commitPins(nextPins);
        return;
      }

      // Gates Tab with a Selected Gate: gate name & number are already shown on the 3D gate plaque
      if (dockTabRef.current === 'gates' && selectedGateRef.current) {
        commitPins(nextPins);
        return;
      }

      // Standard Landmarks & Gates Mode: Key interior & exterior orientation landmarks (occlusion-checked)
      for (let i = 0; i < HARAM_LANDMARKS.length; i++) {
        const lm = HARAM_LANDMARKS[i];
        if (!EXPLORE_LANDMARK_SET.has(lm.id)) continue;
        const isExteriorTower = EXTERIOR_TOUR_LANDMARK_SET.has(lm.id);
        _projVec.set(lm.position[0], lm.position[1] + getLandmarkPinYOffset(lm), lm.position[2]);
        const dist = camera.position.distanceTo(_projVec);
        if (dist > (isExteriorTower ? 650 : 230)) continue;
        if (!isLandmarkActuallyVisible(lm)) continue;
        _projVec.project(camera);
        if (_projVec.z > 1 || _projVec.z < -1) continue;
        const sx = ((_projVec.x + 1) / 2) * w;
        const sy = ((-_projVec.y + 1) / 2) * h;
        if (sx < 24 || sx > w - 24 || sy < 58 || sy > h - 140) continue;
        nextPins.push({
          id: lm.id,
          label: isEn ? lm.nameEn : lm.nameAr,
          x: sx,
          y: sy,
          visible: true,
          kind: 'landmark',
          distance: dist,
        });
      }

      commitPins(nextPins);
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    let lastTourUiSync = 0;
    let lastLapShownKey = '';
    let lastBannerKey = '';
    let lastTahallulCard = false;
    let lastTahallulStage: 0 | 1 | 2 = 0;
    let activeLapTimeFrac = 0;
    const lockedHeroPivot = new THREE.Vector3();
    let hasLockedHeroPivot = false;
    let pendingDelta = 0;
    let lastDrawMs = 0;
    const _projScreenMatrix = new THREE.Matrix4();
    const _frustum = new THREE.Frustum();
    const _tourHeroState: TourHeroState = {
      visible: false,
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      walking: false,
      praying: false,
      prayPhase: 0,
      raisingHands: false,
      pointingRightHand: false,
      harwalah: false,
      idtiba: false,
      hairShort: false,
      trimmingHair: false,
      wearingRegularClothes: false,
      barefoot: undefined,
      maleOutfit: undefined,
      maleHeadgear: undefined,
      footwear: undefined,
      characterType: heroCharacterRef.current as HeroCharacterType,
      walkSpeedScale: 1,
    };

    const tick = () => {
      if (disposed) return;
      const frameDt = Math.min(clock.getDelta(), 0.08);
      pendingDelta += frameDt;
      const nowMs = performance.now();

      const isTourTabNow = dockTabRef.current === 'tour';
      const isTourPlayingNow = isTourTabNow && tourPhaseRef.current === 'active' && tourPlayingRef.current;
      const isGatePlayingNow = dockTabRef.current === 'gates' && gateRoutePlayingRef.current;
      const wsCheck = walkStateRef.current;
      const isWalkingNow =
        modeRef.current === 'walk' &&
        (Math.abs(wsCheck.joyX) > 0.03 ||
          Math.abs(wsCheck.joyY) > 0.03 ||
          wsCheck.looking ||
          Boolean(
            wsCheck.keys['KeyW'] ||
              wsCheck.keys['KeyS'] ||
              wsCheck.keys['KeyA'] ||
              wsCheck.keys['KeyD'] ||
              wsCheck.keys['ArrowUp'] ||
              wsCheck.keys['ArrowDown'] ||
              wsCheck.keys['ArrowLeft'] ||
              wsCheck.keys['ArrowRight']
          ));
      const isIdlePaused =
        !isSoftwareGl &&
        !isTourPlayingNow &&
        !isGatePlayingNow &&
        !camAnimRef.current.active &&
        !isWalkingNow &&
        activePointers.size === 0 &&
        nowMs - lastInteractionMs > 650;

      const fpsCap = qualityCtrl.state.targetFpsCap;
      const minIntervalMs = isIdlePaused
        ? 95
        : fpsCap < 58
          ? Math.max(0, Math.floor(1000 / fpsCap) - 2)
          : 0;

      if (minIntervalMs > 0 && lastDrawMs > 0 && nowMs - lastDrawMs < minIntervalMs) {
        if (isSoftwareGl) frameId = window.setTimeout(tick, 16);
        else frameId = requestAnimationFrame(tick);
        return;
      }

      const delta = Math.min(pendingDelta, 0.12);
      pendingDelta = 0;
      lastDrawMs = nowMs;

      if (!isIdlePaused && qualityCtrl.recordFrame(delta)) {
        syncRendererQuality();
      }
      const elapsed = clock.getElapsedTime();
      let activeStop = UMRAH_3D_TOUR_STOPS[activeTourIdxRef.current] || UMRAH_3D_TOUR_STOPS[0];
      activeLapTimeFrac = 0;

      // Living Animated Umrah Tour Choreography (like a real 3D video walkthrough)
      const isTourTab = dockTabRef.current === 'tour';
      let heroTakbirThisFrame = false;

      if (isTourTab && tourPhaseRef.current === 'choose-landmark') {
        _tourHeroState.visible = false;
        _tourHeroState.x = 0;
        _tourHeroState.y = 0;
        _tourHeroState.z = 0;
        _tourHeroState.yaw = 0;
        _tourHeroState.walking = false;
        _tourHeroState.praying = false;
        _tourHeroState.prayPhase = 0;
        _tourHeroState.raisingHands = false;
        _tourHeroState.pointingRightHand = false;
        _tourHeroState.harwalah = false;
        _tourHeroState.idtiba = false;
        _tourHeroState.hairShort = false;
        _tourHeroState.trimmingHair = false;
        _tourHeroState.wearingRegularClothes = false;
        _tourHeroState.barefoot = undefined;
        _tourHeroState.maleOutfit = undefined;
        _tourHeroState.maleHeadgear = undefined;
        _tourHeroState.footwear = undefined;
        _tourHeroState.characterType = heroCharacterRef.current;
        _tourHeroState.walkSpeedScale = 1;
        handles.setTourHeroState(_tourHeroState);
        if (lastLapShownKey !== '') {
          lastLapShownKey = '';
          setLiveLapBadge(null);
        }
        if (lastBannerKey !== '') {
          lastBannerKey = '';
          setTourRitualBanner(null);
        }
        if (lastTahallulCard) {
          lastTahallulCard = false;
          showTahallulCardRef.current = false;
          setShowTahallulCard(false);
        }
        if (fadeOverlayRef.current) {
          fadeOverlayRef.current.style.opacity = '0';
          fadeOverlayRef.current.style.display = 'none';
        }
        tourBannerActiveRef.current = false;
        tourBannerKeyRef.current = '';
        tourFollowTrackRef.current.active = false;
        hasLockedHeroPivot = false;
        handles.setRitualOverlay('none', 0, 0);
        handles.setZamzamToSafaPath(false);
        handles.setRoofCutaway(roofCutawayRef.current);
      } else if (isTourTab) {
        const stop = UMRAH_3D_TOUR_STOPS[activeTourIdxRef.current] || UMRAH_3D_TOUR_STOPS[0];
        if (tourPlayingRef.current) {
          const isFemaleActive =
            heroCharacterRef.current === 'woman' || heroCharacterRef.current === 'child_f';
          let ritualSpeedFactor = 1;
          if (isFemaleActive && stop.ritualMode === 'tawaf-7') {
            // Women walk at a calm steady pace without Ramal in Tawaf circuits 1-3
            const curLapTotal = tourProgressRef.current * 7;
            const curLapIdx = Math.min(6, Math.floor(curLapTotal));
            const curLapFrac = curLapTotal - Math.floor(curLapTotal);
            if (curLapIdx < 3 && curLapFrac < 0.76) {
              ritualSpeedFactor = 0.82;
            }
          } else if (isFemaleActive && stop.ritualMode === 'sai-7') {
            // Steady uniform pace across Sa'i corridor (no 1.7x Harwalah sprint between green lights)
            const SAI_WALK_END = 0.78;
            const SAI_TOTAL_UNITS = 6 + SAI_WALK_END;
            const unitPos = tourProgressRef.current * SAI_TOTAL_UNITS;
            const lapIdx = Math.min(6, Math.floor(unitPos));
            const lapFrac = lapIdx < 6 ? unitPos - lapIdx : 0;
            if (lapFrac < SAI_WALK_END) {
              ritualSpeedFactor = SAI_TOTAL_TIME_WEIGHT / SAI_CORRIDOR_LEN;
            }
          }
          tourProgressRef.current +=
            (delta * tourSpeedRef.current * ritualSpeedFactor) / Math.max(2, stop.durationSec);
          if (tourProgressRef.current >= 1) {
            if (activeTourIdxRef.current >= UMRAH_3D_TOUR_STOPS.length - 1) {
              // Tour finished completely: stop at end of Step 9 and reveal bottom card
              tourProgressRef.current = 1;
              setTourProgress(1);
              tourPlayingRef.current = false;
              setTourPlaying(false);
              tourCamDetachedRef.current = false;
              tourDockVisibleRef.current = true;
              setTourDockVisible(true);
              setDockExpanded(true);
            } else {
              const nextIdx = activeTourIdxRef.current + 1;
              activeTourIdxRef.current = nextIdx;
              tourProgressRef.current = 0;
              tourCamDetachedRef.current = false;
              tourFollowCamRef.current = true;
              setActiveTourIdx(nextIdx);
              const nextStop = UMRAH_3D_TOUR_STOPS[nextIdx];
              const origin = selectedTourOriginRef.current;
              if ((nextIdx === 0 || nextIdx === 1) && origin) {
                const g = HARAM_GATES.find((item) => item.id === origin.nearestGateId) || null;
                setSelectedGate(g);
                setSelectedLandmark(null);
              } else {
                setSelectedGate(null);
                if (nextStop.landmarkId && nextStop.ritualMode !== 'marwah-tahallul') {
                  const lm = HARAM_LANDMARKS.find((item) => item.id === nextStop.landmarkId) || null;
                  setSelectedLandmark(lm);
                } else {
                  setSelectedLandmark(null);
                  if (nextStop.ritualMode === 'marwah-tahallul') {
                    lastPinsKeyRef.current = '';
                    setPins([]);
                  }
                }
              }
            }
          }
        }

        activeStop = UMRAH_3D_TOUR_STOPS[activeTourIdxRef.current] || UMRAH_3D_TOUR_STOPS[0];
        const origin = selectedTourOriginRef.current || TOUR_EXTERIOR_ORIGINS[0];
        const p = THREE.MathUtils.clamp(tourProgressRef.current, 0, 1);

        let heroWalking = false;
        let heroPraying = false;
        let heroPrayPhase = 0;
        let heroHands = false;
        let heroPointingRight = false;
        let heroHarwalah = false;
        let heroIdtiba = false;
        let heroHairShort = false;
        let heroTrimmingHair = false;
        let heroRegularClothes = false;
        let heroBarefoot: boolean | undefined = undefined;
        let heroMaleOutfit: MaleOutfitStyle | undefined = undefined;
        let heroMaleHeadgear: MaleHeadgearStyle | undefined = undefined;
        let heroFootwear: FootwearStyle | undefined = undefined;
        let heroYaw = 0;
        let activeTawafLap = 0;
        let activeSaiLap = 0;

        const isOverheadTour = tourViewModeRef.current === 'overhead';
        const wCurr = container.clientWidth || window.innerWidth;
        const hCurr = container.clientHeight || window.innerHeight;
        const isPortraitTour = wCurr < hCurr;
        const masaX = HARAM_DIMENSIONS.masaX;

        if (activeStop.ritualMode === 'arrival') {
          const gateEntryPt = origin.step1End;
          const nextPt = origin.step2Waypoints[Math.min(1, origin.step2Waypoints.length - 1)];
          const dx = nextPt[0] - gateEntryPt[0];
          const dz = nextPt[2] - gateEntryPt[2];
          const len = Math.hypot(dx, dz) || 1;
          const fx = dx / len;
          const fz = dz / len;
          const px = -fz;
          const pz = fx;
          _heroPos.set(gateEntryPt[0], 0.22, gateEntryPt[2]);
          heroYaw = Math.atan2(fx, fz);
          heroWalking = false;
          heroHands = true;
          if (isOverheadTour) {
            _tourCamPos.set(
              gateEntryPt[0] - fx * 26 - fz * 10,
              34,
              gateEntryPt[2] - fz * 26 + fx * 10
            );
            _tourCamTarget.set(
              (gateEntryPt[0] + origin.gateOverviewTarget[0]) * 0.5,
              4,
              (gateEntryPt[2] + origin.gateOverviewTarget[2]) * 0.5
            );
          } else {
            const camBlend = THREE.MathUtils.smoothstep(p, 0.55, 1.0);
            _tourCamPos.set(
              _heroPos.x - fx * THREE.MathUtils.lerp(9.5, 8.5, camBlend) + px * THREE.MathUtils.lerp(3.8, 0, camBlend),
              THREE.MathUtils.lerp(4.3, 3.85, camBlend),
              _heroPos.z - fz * THREE.MathUtils.lerp(9.5, 8.5, camBlend) + pz * THREE.MathUtils.lerp(3.8, 0, camBlend)
            );
            _tourCamTarget.set(_heroPos.x, _heroPos.y + 1.45, _heroPos.z);
          }
        } else if (activeStop.ritualMode === 'gate-entry') {
          sampleWaypoints(origin.step2Waypoints, p, _heroPos);
          handles.resolveWalkCollision(_heroPos.x, _heroPos.z, 0.72, _heroPos);
          sampleWaypoints(origin.step2Waypoints, Math.min(1, p + 0.03), _heroNext);
          const walkYaw = Math.atan2(_heroNext.x - _heroPos.x, _heroNext.z - _heroPos.z);
          const blackStoneYaw = Math.atan2(-1, -1);
          heroYaw =
            p > 0.86
              ? lerpAngle(walkYaw, blackStoneYaw, THREE.MathUtils.smoothstep(p, 0.86, 1.0))
              : walkYaw;
          heroWalking = tourPlayingRef.current;

          if (isOverheadTour) {
            _tourCamPos.set(_heroPos.x * 0.65, 68, _heroPos.z * 0.65 + 14);
            _tourCamTarget.set(_heroPos.x * 0.55, 1.5, _heroPos.z * 0.55);
          } else {
            // Trail closely behind the pilgrim along the gate corridor so corners & arches stay unobstructed
            if (p < 0.12) {
              const p1 = origin.step2Waypoints[Math.min(1, origin.step2Waypoints.length - 1)];
              const dx = p1[0] - origin.step2Waypoints[0][0];
              const dz = p1[2] - origin.step2Waypoints[0][2];
              const len = Math.hypot(dx, dz) || 1;
              const fx = dx / len;
              const fz = dz / len;
              const preBlend = p / 0.12;
              sampleWaypoints(origin.step2Waypoints, 0.015, _heroNext);
              _tourCamPos.set(
                THREE.MathUtils.lerp(origin.step2Waypoints[0][0] - fx * 8.5, _heroNext.x, preBlend),
                3.85,
                THREE.MathUtils.lerp(origin.step2Waypoints[0][2] - fz * 8.5, _heroNext.z, preBlend)
              );
            } else {
              const camProgress = Math.max(0.015, p - 0.075);
              sampleWaypoints(origin.step2Waypoints, camProgress, _tourCamPos);
              const rCam = Math.hypot(_tourCamPos.x, _tourCamPos.z);
              const insideMatafT = THREE.MathUtils.clamp((40 - rCam) / 14, 0, 1);
              _tourCamPos.y = THREE.MathUtils.lerp(3.85, 5.2, insideMatafT);
            }

            // Smoothly orbit around the open side away from the Kaaba so Stage 2 hands off seamlessly to Stage 3
            const bsCamBlend = THREE.MathUtils.smoothstep(p, 0.76, 1.0);
            if (bsCamBlend > 0) {
              const relX = _tourCamPos.x - _heroPos.x;
              const relZ = _tourCamPos.z - _heroPos.z;
              const a0 = Math.atan2(relZ, relX);
              const r0 = Math.max(5.5, Math.hypot(relX, relZ));
              const a1 = 0.45;
              const r1 = 8.5;
              let dShort = a1 - a0;
              while (dShort > Math.PI) dShort -= Math.PI * 2;
              while (dShort < -Math.PI) dShort += Math.PI * 2;
              let deltaAng = dShort;
              if (Math.abs(dShort) > 2.1) {
                const dLong = dShort > 0 ? dShort - Math.PI * 2 : dShort + Math.PI * 2;
                const midShortX = _heroPos.x + Math.cos(a0 + dShort * 0.5) * r1;
                const midShortZ = _heroPos.z + Math.sin(a0 + dShort * 0.5) * r1;
                const midLongX = _heroPos.x + Math.cos(a0 + dLong * 0.5) * r1;
                const midLongZ = _heroPos.z + Math.sin(a0 + dLong * 0.5) * r1;
                if (Math.hypot(midLongX, midLongZ) > Math.hypot(midShortX, midShortZ)) {
                  deltaAng = dLong;
                }
              }
              const camAng = a0 + deltaAng * bsCamBlend;
              const camRad = THREE.MathUtils.lerp(r0, r1, bsCamBlend);
              _tourCamPos.set(
                _heroPos.x + Math.cos(camAng) * camRad,
                THREE.MathUtils.lerp(_tourCamPos.y, 4.0, bsCamBlend),
                _heroPos.z + Math.sin(camAng) * camRad
              );
            }
            _tourCamTarget.set(_heroPos.x, _heroPos.y + THREE.MathUtils.lerp(1.45, 1.35, bsCamBlend), _heroPos.z);
          }
        } else if (activeStop.ritualMode === 'black-stone') {
          sampleTawafPoint(0, 0, _heroPos);
          const wps = origin.step2Waypoints;
          const lastWp = wps[wps.length - 1];
          const blackStoneYaw = Math.atan2(-1, -1);
          sampleTawafPoint(0, 0.018, _heroNext);
          const tawafStartYaw = Math.atan2(_heroNext.x - _heroPos.x, _heroNext.z - _heroPos.z);

          if (p < 0.22) {
            _camOffsetVec.copy(_heroPos);
            const blendIn = THREE.MathUtils.smoothstep(p, 0, 0.22);
            _heroPos.set(
              THREE.MathUtils.lerp(lastWp[0], _camOffsetVec.x, blendIn),
              THREE.MathUtils.lerp(lastWp[1], _camOffsetVec.y, blendIn),
              THREE.MathUtils.lerp(lastWp[2], _camOffsetVec.z, blendIn)
            );
          }

          if (p > 0.86) {
            heroYaw = lerpAngle(blackStoneYaw, tawafStartYaw, THREE.MathUtils.smoothstep(p, 0.86, 1.0));
          } else {
            heroYaw = blackStoneYaw;
          }
          heroHands = p >= 0.14 && p <= 0.88;
          heroIdtiba = true; // Uncover right shoulder preparing for Tawaf
          if (isOverheadTour) {
            const orbit = p * 0.35;
            _tourCamPos.set(10 + 6 * Math.cos(0.6 + orbit), 36, 10 + 6 * Math.sin(0.6 + orbit));
            _tourCamTarget.set(5.5, 1.5, 5.5);
          } else {
            const orbit = p * 0.35;
            _tourCamPos.set(
              _heroPos.x + 8.5 * Math.cos(0.45 + orbit),
              4.0,
              _heroPos.z + 8.5 * Math.sin(0.45 + orbit)
            );
            _tourCamTarget.set(_heroPos.x, _heroPos.y + 1.35, _heroPos.z);
          }
        } else if (activeStop.ritualMode === 'tawaf-7') {
          // First 3 circuits (Ramal) are brisker than circuits 4-7; after each lap, stop at Black Stone line, face Qiblah, raise right hand & show "الله أكبر"
          const tawafSplit = 3 / (3 + 4 * 1.0);
          const totalLap =
            p < tawafSplit
              ? (p / tawafSplit) * 3
              : 3 + ((p - tawafSplit) / (1 - tawafSplit)) * 4;
          const lapIdx = Math.min(6, Math.floor(totalLap));
          const lapTimeFrac = totalLap - Math.floor(totalLap);
          const TAWAF_WALK_END = 0.76;
          activeLapTimeFrac = lapTimeFrac;
          activeTawafLap = lapIdx + 1;
          heroIdtiba = true; // Right shoulder uncovered during Tawaf

          if (lapTimeFrac < TAWAF_WALK_END) {
            const walkFrac = lapTimeFrac / TAWAF_WALK_END;
            sampleTawafPoint(lapIdx, walkFrac, _heroPos);
            sampleTawafPoint(lapIdx, (walkFrac + 0.018) % 1, _heroNext);
            if (lapIdx > 0 && walkFrac < 0.06) {
              const prevPt = sampleTawafPoint(lapIdx - 1, 0, _camOffsetVec);
              const laneBlend = THREE.MathUtils.smoothstep(walkFrac, 0, 0.06);
              _heroPos.lerpVectors(prevPt, _heroPos, laneBlend);
            }
            heroYaw = Math.atan2(_heroNext.x - _heroPos.x, _heroNext.z - _heroPos.z);
            heroWalking = tourPlayingRef.current;
            heroHarwalah = lapIdx < 3 && heroCharacterRef.current !== 'woman' && heroCharacterRef.current !== 'child_f'; // Brisk Ramal stride in circuits 1-3 for men/boys only
          } else {
            const istilamT = (lapTimeFrac - TAWAF_WALK_END) / (1 - TAWAF_WALK_END);
            sampleTawafPoint(lapIdx, 0, _heroPos);
            sampleTawafPoint(lapIdx, 0.018, _heroNext);
            const walkYaw = Math.atan2(_heroNext.x - _heroPos.x, _heroNext.z - _heroPos.z);
            const qiblahYaw = Math.atan2(3.25 - _heroPos.x, 3.7 - _heroPos.z);
            const turnIn = THREE.MathUtils.smoothstep(istilamT, 0, 0.24);
            const turnOut = lapIdx < 6 ? THREE.MathUtils.smoothstep(istilamT, 0.82, 1.0) : 0;
            const faceQiblah = turnIn * (1 - turnOut);
            heroYaw = lerpAngle(walkYaw, qiblahYaw, faceQiblah);
            heroPointingRight = istilamT >= 0.12 && istilamT <= 0.90;
            heroTakbirThisFrame = istilamT >= 0.10 && istilamT <= 0.92;
          }

          if (isOverheadTour) {
            const wCurrTawaf = container.clientWidth || window.innerWidth;
            const hCurrTawaf = container.clientHeight || window.innerHeight;
            const aspectTawaf = wCurrTawaf / Math.max(1, hCurrTawaf);
            const halfTanVTawaf = Math.tan(THREE.MathUtils.degToRad(27));
            const minSpanTawaf = Math.min(halfTanVTawaf, halfTanVTawaf * aspectTawaf);
            // Fit all 7 Tawaf rings (outer radius ~24.4m) horizontally even on narrow portrait phones
            const requiredHalfSpan = isPortraitTour ? 27.5 : 22.0;
            const tawafOverheadY = Math.min(
              138,
              Math.max(46, requiredHalfSpan / Math.max(0.19, minSpanTawaf))
            );
            _tourCamPos.set(0, tawafOverheadY, 1.8);
            _tourCamTarget.set(0, 0, 0);
          } else {
            // Close-up 3rd-person follow camera keeping the pilgrim dead-center with Kaaba behind/left
            const radLen = Math.hypot(_heroPos.x, _heroPos.z) || 1;
            const rx = _heroPos.x / radLen;
            const rz = _heroPos.z / radLen;
            const fwdX = rz;
            const fwdZ = -rx;
            _tourCamPos.set(
              _heroPos.x + rx * 9.8 - fwdX * 3.4,
              4.3,
              _heroPos.z + rz * 9.8 - fwdZ * 3.4
            );
            _tourCamTarget.set(_heroPos.x, _heroPos.y + 1.35, _heroPos.z);
          }
        } else if (activeStop.ritualMode === 'maqam-prayer') {
          // Walk smoothly out from 7th Tawaf circuit beyond all 7 rings, then pray 2 Rak'ahs behind Maqam Ibrahim
          const MAQAM_WALK_END = 0.22;
          const prayYaw = Math.atan2(-28.0, 1.46);
          if (p < MAQAM_WALK_END) {
            const walkU = p / MAQAM_WALK_END;
            sampleWaypoints(TAWAF_TO_MAQAM_WAYPOINTS, walkU, _heroPos);
            sampleWaypoints(TAWAF_TO_MAQAM_WAYPOINTS, Math.min(1, walkU + 0.04), _heroNext);
            const walkYaw = Math.atan2(_heroNext.x - _heroPos.x, _heroNext.z - _heroPos.z);
            const startQiblahYaw = Math.atan2(3.25 - 15.77, 3.7 - 15.77);
            if (walkU < 0.14) {
              heroYaw = lerpAngle(startQiblahYaw, walkYaw, THREE.MathUtils.smoothstep(walkU, 0, 0.14));
            } else if (walkU > 0.84) {
              heroYaw = lerpAngle(walkYaw, prayYaw, THREE.MathUtils.smoothstep(walkU, 0.84, 1.0));
            } else {
              heroYaw = walkYaw;
            }
            heroWalking = tourPlayingRef.current;
            heroIdtiba = p < 0.17;
            if (isOverheadTour) {
              const ovBlend = THREE.MathUtils.smoothstep(walkU, 0, 1);
              _tourCamPos.set(
                THREE.MathUtils.lerp(8.0, 22.0, ovBlend),
                THREE.MathUtils.lerp(48.0, 38.0, ovBlend),
                THREE.MathUtils.lerp(8.0, 12.0, ovBlend)
              );
              _tourCamTarget.set(
                THREE.MathUtils.lerp(6.0, 16.5, ovBlend),
                1.2,
                THREE.MathUtils.lerp(6.0, -1.1, ovBlend)
              );
            } else {
              const rLen = Math.hypot(_heroPos.x, _heroPos.z) || 1;
              const rx = _heroPos.x / rLen;
              const rz = _heroPos.z / rLen;
              const followX = _heroPos.x + rx * 8.4;
              const followZ = _heroPos.z + rz * 8.4;
              const endBlend = THREE.MathUtils.smoothstep(walkU, 0.68, 1.0);
              _tourCamPos.set(
                THREE.MathUtils.lerp(followX, 35.2, endBlend),
                THREE.MathUtils.lerp(4.2, 4.1, endBlend),
                THREE.MathUtils.lerp(followZ, 2.4, endBlend)
              );
              _tourCamTarget.set(_heroPos.x, _heroPos.y + 1.25, _heroPos.z);
            }
          } else {
            const prayFrac = THREE.MathUtils.clamp((p - MAQAM_WALK_END) / (1 - MAQAM_WALK_END), 0, 1);
            _heroPos.set(28.0, 0.22, -1.46);
            heroYaw = prayYaw; // Facing Maqam Ibrahim & Kaaba
            heroPraying = true;
            heroPrayPhase = prayFrac;
            heroIdtiba = false; // Both shoulders covered for prayer
            if (isOverheadTour) {
              _tourCamPos.set(22.0, 38, 12.0 - prayFrac * 4.0);
              _tourCamTarget.set(16.5, 1.2, -1.1);
            } else {
              _tourCamPos.set(35.2, 4.1, 2.4 - prayFrac * 4.2);
              _tourCamTarget.set(_heroPos.x, _heroPos.y + 1.2, _heroPos.z);
            }
          }
        } else if (activeStop.ritualMode === 'zamzam') {
          heroIdtiba = false;
          // Nearby East-Southeast Mataf drinking fountain station at (34.72, 20.47)
          const stationStandX = 33.70;
          const stationStandZ = 19.86;
          const stationTargetX = 34.72;
          const stationTargetZ = 20.47;
          const prayYaw = Math.atan2(-28.0, 1.46);
          const walkToFountainYaw = Math.atan2(stationStandX - 28.0, stationStandZ + 1.46);
          const fountainYaw = Math.atan2(stationTargetX - stationStandX, stationTargetZ - stationStandZ);
          ZAMZAM_TO_SAFA_CURVE.getTangentAt(0, _zamzamCurveTan);
          const departYaw = Math.atan2(_zamzamCurveTan.x, _zamzamCurveTan.z);
          if (p < 0.22) {
            const tWalk = p / 0.22;
            _heroPos.set(
              THREE.MathUtils.lerp(28.0, stationStandX, tWalk),
              0.22,
              THREE.MathUtils.lerp(-1.46, stationStandZ, tWalk)
            );
            if (tWalk < 0.16) {
              heroYaw = lerpAngle(prayYaw, walkToFountainYaw, THREE.MathUtils.smoothstep(tWalk, 0, 0.16));
            } else if (tWalk > 0.85) {
              heroYaw = lerpAngle(walkToFountainYaw, fountainYaw, THREE.MathUtils.smoothstep(tWalk, 0.85, 1.0));
            } else {
              heroYaw = walkToFountainYaw;
            }
            heroWalking = tourPlayingRef.current;
            if (isOverheadTour) {
              _tourCamPos.set(
                THREE.MathUtils.lerp(22.0, 27.5, tWalk),
                THREE.MathUtils.lerp(38.0, 36.0, tWalk),
                THREE.MathUtils.lerp(8.0, 25.5, tWalk)
              );
              _tourCamTarget.set(_heroPos.x + 0.5, 1.2, _heroPos.z + 0.5);
            } else {
              const startCamAngle = Math.atan2(7.2, -0.34);
              const endCamAngle = Math.atan2(-6.4, -2.49);
              const camAngle = lerpAngle(startCamAngle, endCamAngle, tWalk);
              const camDist = THREE.MathUtils.lerp(7.21, 6.87, tWalk);
              _tourCamPos.set(
                _heroPos.x + Math.sin(camAngle) * camDist,
                THREE.MathUtils.lerp(4.1, 3.8, tWalk),
                _heroPos.z + Math.cos(camAngle) * camDist
              );
              _tourCamTarget.set(_heroPos.x, _heroPos.y + 1.35, _heroPos.z);
            }
          } else if (p < 0.40) {
            _heroPos.set(stationStandX, 0.22, stationStandZ);
            heroYaw =
              p > 0.36
                ? lerpAngle(fountainYaw, departYaw, THREE.MathUtils.smoothstep(p, 0.36, 0.40))
                : fountainYaw;
            heroHands = p < 0.36;
            if (isOverheadTour) {
              _tourCamPos.set(27.5, 36, 25.5);
              _tourCamTarget.set(34.3, 1.2, 20.2);
            } else {
              _tourCamPos.set(27.5, 3.8, 17.5);
              _tourCamTarget.set(34.3, 1.15, 20.2);
            }
          } else {
            const safaT = (p - 0.40) / 0.60;
            ZAMZAM_TO_SAFA_CURVE.getPointAt(safaT, _heroPos);
            if (_heroPos.x >= HARAM_DIMENSIONS.masaX - 14.2) {
              _heroPos.y = getMasaGroundHeightAt(_heroPos.x, _heroPos.z);
            } else {
              _heroPos.y = 0.22;
            }
            ZAMZAM_TO_SAFA_CURVE.getTangentAt(safaT, _zamzamCurveTan);
            heroYaw = Math.atan2(_zamzamCurveTan.x, _zamzamCurveTan.z);
            heroWalking = tourPlayingRef.current;

            if (isOverheadTour) {
              _tourCamPos.set(_heroPos.x * 0.78 + 6, 48, _heroPos.z * 0.78 + 12);
              _tourCamTarget.set(_heroPos.x, _heroPos.y + 1.0, _heroPos.z);
            } else {
              if (safaT < 0.16) {
                const blendCam = THREE.MathUtils.smoothstep(safaT, 0, 0.16);
                ZAMZAM_TO_SAFA_CURVE.getPointAt(0.105, _heroNext);
                _tourCamPos.set(
                  THREE.MathUtils.lerp(27.5, _heroNext.x, blendCam),
                  THREE.MathUtils.lerp(3.8, 3.65, blendCam),
                  THREE.MathUtils.lerp(17.5, _heroNext.z, blendCam)
                );
              } else {
                const camU = Math.max(0.105, safaT - 0.055);
                ZAMZAM_TO_SAFA_CURVE.getPointAt(camU, _tourCamPos);
                const camGroundY =
                  _tourCamPos.x >= HARAM_DIMENSIONS.masaX - 14.2
                    ? getMasaGroundHeightAt(_tourCamPos.x, _tourCamPos.z)
                    : 0.20;
                const portalLowT = THREE.MathUtils.smoothstep(_tourCamPos.x, 42, 56);
                const masaRampT = THREE.MathUtils.smoothstep(_tourCamPos.x, 59, 68);
                const eyeClearance = THREE.MathUtils.lerp(
                  THREE.MathUtils.lerp(3.45, 2.35, portalLowT),
                  2.25,
                  masaRampT
                );
                _tourCamPos.y = Math.min(4.35, camGroundY + eyeClearance);
              }
              _tourCamTarget.set(_heroPos.x, _heroPos.y + 1.35, _heroPos.z);
            }
          }
        } else if (activeStop.ritualMode === 'safa-dua') {
          _heroPos.set(masaX, MASA_ROCK_SUMMIT_Y, MASA_SUMMIT_STAND_Z);
          ZAMZAM_TO_SAFA_CURVE.getTangentAt(1, _zamzamCurveTan);
          const arrivalYaw = Math.atan2(_zamzamCurveTan.x, _zamzamCurveTan.z);
          const kaabaYaw = Math.atan2(-masaX, -MASA_SUMMIT_STAND_Z);
          if (p < 0.14) {
            heroYaw = lerpAngle(arrivalYaw, kaabaYaw, THREE.MathUtils.smoothstep(p, 0, 0.14));
          } else if (p > 0.86) {
            heroYaw = lerpAngle(kaabaYaw, Math.PI, THREE.MathUtils.smoothstep(p, 0.86, 1.0));
          } else {
            heroYaw = kaabaYaw;
          }
          heroHands = p >= 0.12 && p <= 0.88;
          heroIdtiba = false; // Both shoulders covered in Sa'i
          if (isOverheadTour) {
            _tourCamPos.set(masaX + Math.sin(p * 1.4) * 3, 40, 56);
            _tourCamTarget.set(masaX, 2.8, MASA_SUMMIT_STAND_Z);
          } else {
            // Seamlessly continue from the Zamzam arrival camera on the Safa terrace apron (clear of central columns z = 56.25)
            ZAMZAM_TO_SAFA_CURVE.getPointAt(0.945, _heroNext);
            let safaStartCamX = _heroNext.x;
            let safaStartCamY = Math.min(4.35, getMasaGroundHeightAt(_heroNext.x, _heroNext.z) + 2.25);
            let safaStartCamZ = _heroNext.z;
            if (isPortraitTour) {
              const portraitZoomOut = Math.min(1.2, Math.max(1.14, (hCurr / wCurr) * 0.65));
              const targetY = MASA_ROCK_SUMMIT_Y + 1.35;
              safaStartCamX = masaX + (safaStartCamX - masaX) * portraitZoomOut;
              safaStartCamY = Math.min(4.35, targetY + (safaStartCamY - targetY) * portraitZoomOut);
              safaStartCamZ = MASA_SUMMIT_STAND_Z + (safaStartCamZ - MASA_SUMMIT_STAND_Z) * portraitZoomOut;
            }
            const safaSettleT = THREE.MathUtils.smoothstep(p, 0, 0.45);
            const safaOrbitT = THREE.MathUtils.smoothstep(p, 0.15, 1.0);
            const safaEndCamX = (isPortraitTour ? masaX - 2.6 : masaX - 2.0) + Math.sin(safaOrbitT * 1.1) * 1.2;
            const safaEndCamY = isPortraitTour ? 4.30 : 4.25;
            const safaEndCamZ = isPortraitTour ? 60.4 : 60.8;
            _tourCamPos.set(
              THREE.MathUtils.lerp(safaStartCamX, safaEndCamX, safaSettleT),
              THREE.MathUtils.lerp(safaStartCamY, safaEndCamY, safaSettleT),
              THREE.MathUtils.lerp(safaStartCamZ, safaEndCamZ, safaSettleT)
            );
            _tourCamTarget.set(_heroPos.x, _heroPos.y + 1.35, _heroPos.z);
          }
        } else if (activeStop.ritualMode === 'sai-7') {
          const SAI_WALK_END = 0.78;
          const SAI_TOTAL_UNITS = 6 + SAI_WALK_END;
          const unitPos = p * SAI_TOTAL_UNITS;
          const lapIdx = Math.min(6, Math.floor(unitPos));
          const lapTimeFrac =
            lapIdx < 6
              ? unitPos - lapIdx
              : Math.min(1, (unitPos - 6) / SAI_WALK_END) * SAI_WALK_END;
          activeSaiLap = lapIdx + 1;
          heroIdtiba = false; // Both shoulders covered during Sa'i

          if (lapTimeFrac < SAI_WALK_END) {
            const walkFrac = lapTimeFrac / SAI_WALK_END;
            const isGoingNorth = lapIdx % 2 === 0;
            const allowSaiHarwalah =
              heroCharacterRef.current !== 'woman' && heroCharacterRef.current !== 'child_f';
            evalSaiWalkPoint(lapIdx, walkFrac, _heroPos, allowSaiHarwalah);
            evalSaiWalkPoint(lapIdx, Math.min(1, walkFrac + 0.008), _heroNext, allowSaiHarwalah);
            const laneYaw = Math.atan2(_heroNext.x - _heroPos.x, _heroNext.z - _heroPos.z);
            if (walkFrac < SAI_DESCENT_FRAC * 0.25) {
              const turnBlend = THREE.MathUtils.smoothstep(walkFrac, 0, SAI_DESCENT_FRAC * 0.25);
              heroYaw = lerpAngle(isGoingNorth ? Math.PI : 0, laneYaw, turnBlend);
            } else {
              heroYaw = laneYaw;
            }
            heroWalking = tourPlayingRef.current;
            heroHarwalah = (_heroPos.z >= 12.5 && _heroPos.z <= 37.5) && heroCharacterRef.current !== 'woman' && heroCharacterRef.current !== 'child_f';
          } else {
            // Ascend onto Mount Marwah (end of laps 1, 3, 5) or Mount Safa (end of laps 2, 4, 6) rocks,
            // face Kaaba, raise hands, and recite dhikr 3x
            const stopT = THREE.MathUtils.clamp((lapTimeFrac - SAI_WALK_END) / (1 - SAI_WALK_END), 0, 1);
            const isAtMarwah = lapIdx % 2 === 0;
            const stepBlend = THREE.MathUtils.smoothstep(stopT, 0, 0.14);
            sampleSaiPoint(lapIdx, 1, _heroPos);
            _heroPos.x = THREE.MathUtils.lerp(_heroPos.x, masaX, stepBlend);
            _heroPos.z = THREE.MathUtils.lerp(
              _heroPos.z,
              isAtMarwah ? -MASA_SUMMIT_STAND_Z : MASA_SUMMIT_STAND_Z,
              stepBlend
            );
            _heroPos.y = getMasaGroundHeightAt(_heroPos.x, _heroPos.z);

            const arriveYaw = isAtMarwah ? Math.PI : 0;
            const summitZ = isAtMarwah ? -MASA_SUMMIT_STAND_Z : MASA_SUMMIT_STAND_Z;
            const kaabaYaw = Math.atan2(-masaX, -summitZ);
            const turnIn = THREE.MathUtils.smoothstep(stopT, 0.05, 0.22);
            const turnOut = THREE.MathUtils.smoothstep(stopT, 0.90, 1.0);
            const nextDepartYaw = isAtMarwah ? 0 : Math.PI;
            heroYaw =
              turnOut > 0
                ? lerpAngle(kaabaYaw, nextDepartYaw, turnOut)
                : lerpAngle(arriveYaw, kaabaYaw, turnIn);

            heroWalking = tourPlayingRef.current && stopT < 0.13;
            heroHands = stopT >= 0.12 && stopT < 0.92;
            heroHarwalah = false;
          }

          if (isOverheadTour) {
            // True top-down overhead camera for Sa'i, brought 30% closer downward with gentle Z tracking
            const wCurrSai = container.clientWidth || window.innerWidth;
            const hCurrSai = container.clientHeight || window.innerHeight;
            const aspectSai = wCurrSai / Math.max(1, hCurrSai);
            const halfTanVSai = Math.tan(THREE.MathUtils.degToRad(27));
            const saiTargetZ = THREE.MathUtils.clamp(_heroPos.z * 0.35, -22, 22);
            if (wCurrSai < hCurrSai) {
              const saiOverheadY = Math.min(130, Math.max(108, (80 / halfTanVSai) * 0.70));
              _tourCamPos.set(masaX, saiOverheadY, saiTargetZ + 2.2);
            } else {
              const saiOverheadY = Math.min(116, Math.max(68, (80 / (halfTanVSai * aspectSai)) * 0.70));
              _tourCamPos.set(masaX + 2.2, saiOverheadY, saiTargetZ);
            }
            _tourCamTarget.set(masaX, 0, saiTargetZ);
          } else {
            // Close-up camera inside Al-Mas'a gallery smoothly rising with the ramp & summit elevation
            if (lapTimeFrac < SAI_WALK_END) {
              const walkFrac = lapTimeFrac / SAI_WALK_END;
              const isGoingNorth = lapIdx % 2 === 0;
              const computeWalkCam = (px: number, pz: number, out: THREE.Vector3) => {
                const rawCamZ = THREE.MathUtils.clamp(pz + (isGoingNorth ? 9.0 : -9.0), -68, 68);
                const nearStart = isGoingNorth
                  ? THREE.MathUtils.clamp((pz - 56) / 10, 0, 1)
                  : THREE.MathUtils.clamp((-pz - 56) / 10, 0, 1);
                const nearDest = isGoingNorth
                  ? THREE.MathUtils.clamp((-pz - 54) / 11.5, 0, 1)
                  : THREE.MathUtils.clamp((pz - 54) / 11.5, 0, 1);
                const naveCamX = isGoingNorth
                  ? THREE.MathUtils.clamp(px + 2.1, masaX + 4.5, masaX + 10.6)
                  : THREE.MathUtils.clamp(px - 2.1, masaX - 10.6, masaX - 4.5);
                const destApronX = isPortraitTour ? masaX - 2.1 : masaX - 1.5;
                const startApronX = isGoingNorth ? masaX + 5.0 : masaX - 5.0;
                const camX =
                  nearDest > 0
                    ? THREE.MathUtils.lerp(naveCamX, destApronX, nearDest)
                    : THREE.MathUtils.lerp(naveCamX, startApronX, nearStart);
                const destApronZ = isGoingNorth
                  ? (isPortraitTour ? -57.95 : -58.5)
                  : (isPortraitTour ? 57.95 : 58.5);
                const camZ =
                  nearDest > 0 ? THREE.MathUtils.lerp(rawCamZ, destApronZ, nearDest) : rawCamZ;
                const groundHere = getMasaGroundHeightAt(px, pz);
                const camY = Math.min(
                  6.35,
                  THREE.MathUtils.lerp(groundHere + 3.45, groundHere + 2.15, nearDest)
                );
                out.set(camX, camY, camZ);
              };

              if (walkFrac < SAI_DESCENT_FRAC) {
                const camT = THREE.MathUtils.smoothstep(walkFrac, 0, SAI_DESCENT_FRAC);
                const inv = 1 - camT;
                const startCamX =
                  lapIdx === 0
                    ? (isPortraitTour ? masaX - 2.6 : masaX - 2.0) + Math.sin(1.1) * 1.2
                    : isPortraitTour
                      ? masaX - 2.1
                      : masaX - 1.5;
                const startCamY =
                  lapIdx === 0
                    ? (isPortraitTour ? 4.30 : 4.25)
                    : isPortraitTour
                      ? 4.35
                      : 4.25;
                const startCamZ =
                  lapIdx === 0
                    ? (isPortraitTour ? 60.4 : 60.8)
                    : isGoingNorth
                      ? (isPortraitTour ? 57.95 : 58.5)
                      : isPortraitTour
                        ? -57.95
                        : -58.5;
                evalSaiWalkPoint(lapIdx, SAI_DESCENT_FRAC, _saiCamJoinHero);
                computeWalkCam(_saiCamJoinHero.x, _saiCamJoinHero.z, _saiCamJoinPos);
                const ctrlCamX = isGoingNorth ? masaX + 7.5 : masaX - 7.5;
                const ctrlCamY = 5.10;
                const ctrlCamZ = isGoingNorth ? 60.2 : -60.2;
                _tourCamPos.set(
                  inv * inv * startCamX + 2 * inv * camT * ctrlCamX + camT * camT * _saiCamJoinPos.x,
                  inv * inv * startCamY + 2 * inv * camT * ctrlCamY + camT * camT * _saiCamJoinPos.y,
                  inv * inv * startCamZ + 2 * inv * camT * ctrlCamZ + camT * camT * _saiCamJoinPos.z
                );
              } else {
                computeWalkCam(_heroPos.x, _heroPos.z, _tourCamPos);
              }
              _tourCamTarget.set(_heroPos.x, _heroPos.y + 1.35, _heroPos.z);
            } else {
              const isAtMarwah = lapIdx % 2 === 0;
              const stopCamX = isPortraitTour ? masaX - 2.1 : masaX - 1.5;
              const stopCamY = isPortraitTour ? 4.35 : 4.25;
              const stopCamZ = isAtMarwah
                ? (isPortraitTour ? -57.95 : -58.5)
                : (isPortraitTour ? 57.95 : 58.5);
              _tourCamPos.set(stopCamX, stopCamY, stopCamZ);
              _tourCamTarget.set(_heroPos.x, _heroPos.y + 1.32, _heroPos.z);
            }
          }
        } else {
          // marwah-tahallul (durationSec = 32s):
          // 0.000..0.220 (7.04s): Mount Marwah summit & dua
          // 0.220..0.340 (3.84s): Clean Fade-to-Black transition (cut at 0.28) with zero HUD cards/badges
          // Male (!isFemaleHero): Barber Shop sequence at BARBER_CENTER_X = 70
          // Female (isFemaleHero): Quiet calm plaza area completely away from Barber Shop; raises hands gently to trim ~1-2 cm from hair ends
          const BARBER_CENTER_X = 70;
          const isFemaleHero =
            heroCharacterRef.current === 'woman' || heroCharacterRef.current === 'child_f';
          const isBarberScene = p >= 0.28;
          if (!isBarberScene) {
            const marwahKaabaYaw = Math.atan2(-masaX, MASA_SUMMIT_STAND_Z);
            if (p < 0.07) {
              sampleSaiPoint(6, 1, _heroNext);
              const stepUp = THREE.MathUtils.smoothstep(p, 0, 0.07);
              const hx = THREE.MathUtils.lerp(_heroNext.x, masaX, stepUp);
              const hz = THREE.MathUtils.lerp(_heroNext.z, -MASA_SUMMIT_STAND_Z, stepUp);
              _heroPos.set(hx, getMasaGroundHeightAt(hx, hz), hz);
              heroWalking = tourPlayingRef.current;
              heroYaw = lerpAngle(Math.PI, marwahKaabaYaw, THREE.MathUtils.smoothstep(p, 0.02, 0.08));
              heroHands = false;
            } else {
              _heroPos.set(masaX, MASA_ROCK_SUMMIT_Y, -MASA_SUMMIT_STAND_Z);
              heroYaw =
                p < 0.09
                  ? lerpAngle(Math.PI, marwahKaabaYaw, THREE.MathUtils.smoothstep(p, 0.02, 0.08))
                  : marwahKaabaYaw;
              heroHands = p < 0.22;
            }
            heroIdtiba = false;
            heroHairShort = false;
            heroTrimmingHair = false;
            heroRegularClothes = false;
            heroBarefoot = true;
            if (isOverheadTour) {
              _tourCamPos.set(masaX + Math.sin(p * 1.4) * 3, 40, -56);
              _tourCamTarget.set(masaX, 2.8, -MASA_SUMMIT_STAND_Z);
            } else {
              const marwahCamX = (isPortraitTour ? masaX - 2.1 : masaX - 1.5) + Math.sin(p * 1.3) * 1.5;
              const marwahCamY = isPortraitTour ? 4.35 : 4.25;
              const marwahCamZ = isPortraitTour ? -57.95 : -58.6;
              _tourCamPos.set(marwahCamX, marwahCamY, marwahCamZ);
              _tourCamTarget.set(_heroPos.x, _heroPos.y + 1.32, _heroPos.z);
            }
          } else if (isFemaleHero) {
            // Quiet private exterior plaza area well clear of men's barber shop
            const femalePlazaX = -25.5;
            let hz = -119.5;
            if (p < 0.365) {
              hz = -119.5;
              heroYaw = Math.PI;
              heroWalking = false;
            } else if (p <= 0.52) {
              const stepU = THREE.MathUtils.smoothstep(p, 0.365, 0.52);
              hz = THREE.MathUtils.lerp(-119.5, -122.0, stepU);
              heroYaw = Math.PI;
              heroWalking = tourPlayingRef.current;
            } else {
              hz = -122.0;
              heroYaw = lerpAngle(Math.PI, Math.PI * 0.9, THREE.MathUtils.smoothstep(p, 0.52, 0.56));
              heroWalking = false;
            }

            _heroPos.set(femalePlazaX, 0, hz);
            heroHands = false;
            heroIdtiba = false;
            heroHairShort = false;
            heroTrimmingHair = p >= 0.54 && p < 0.84;
            heroRegularClothes = p >= 0.84;
            heroBarefoot = false;

            if (isOverheadTour) {
              _tourCamPos.set(femalePlazaX, 26, -112);
              _tourCamTarget.set(femalePlazaX, 1.0, -122.0);
            } else {
              const camEase = THREE.MathUtils.smoothstep(p, 0.365, 0.62);
              _tourCamPos.set(
                THREE.MathUtils.lerp(
                  femalePlazaX + (isPortraitTour ? 1.7 : 1.5),
                  femalePlazaX + (isPortraitTour ? 1.4 : 1.25),
                  camEase
                ),
                THREE.MathUtils.lerp(isPortraitTour ? 2.65 : 2.5, isPortraitTour ? 2.45 : 2.32, camEase),
                THREE.MathUtils.lerp(
                  isPortraitTour ? -124.2 : -124.5,
                  isPortraitTour ? -125.8 : -125.6,
                  camEase
                )
              );
              _tourCamTarget.set(_heroPos.x, _heroPos.y + 1.42, _heroPos.z);
            }
          } else {
            let hz = -116.5;
            if (p < 0.365) {
              hz = -116.5;
              heroYaw = Math.PI;
              heroWalking = false;
            } else if (p <= 0.555) {
              const enterT = THREE.MathUtils.smoothstep(p, 0.365, 0.555);
              hz = THREE.MathUtils.lerp(-116.5, -129.8, enterT);
              heroYaw = Math.PI;
              heroWalking = tourPlayingRef.current;
            } else if (p < 0.650) {
              hz = -129.8;
              heroYaw =
                p < 0.615
                  ? Math.PI
                  : lerpAngle(Math.PI, 0, THREE.MathUtils.smoothstep(p, 0.615, 0.650));
              heroWalking = false;
            } else if (p <= 0.875) {
              const exitT = THREE.MathUtils.smoothstep(p, 0.650, 0.875);
              hz = THREE.MathUtils.lerp(-129.8, -121.2, exitT);
              heroYaw = 0;
              heroWalking = tourPlayingRef.current;
            } else {
              hz = -121.2;
              heroYaw = lerpAngle(0, 0.14, THREE.MathUtils.smoothstep(p, 0.875, 0.905));
              heroWalking = false;
            }

            const hy =
              hz <= -126.1
                ? 0.06
                : THREE.MathUtils.lerp(0.06, 0, THREE.MathUtils.clamp((hz + 126.1) / 0.6, 0, 1));
            _heroPos.set(BARBER_CENTER_X, hy, hz);
            heroHands = false;
            heroIdtiba = false;
            heroTrimmingHair = false;
            heroBarefoot = false;
            const completedTahallul = p >= 0.60;
            heroHairShort = completedTahallul;
            heroRegularClothes = completedTahallul;
            if (completedTahallul) {
              heroMaleOutfit = 'thobe';
              heroMaleHeadgear = 'none';
              heroFootwear = 'dress_shoe';
            }

            if (isOverheadTour) {
              _tourCamPos.set(BARBER_CENTER_X, 26, -115);
              _tourCamTarget.set(
                BARBER_CENTER_X,
                1.0,
                THREE.MathUtils.clamp(hz + 1.2, -128.5, -119.5)
              );
            } else if (p < 0.650) {
              const camWalkT = THREE.MathUtils.clamp((p - 0.365) / 0.19, 0, 1);
              const startCamZ = isPortraitTour ? -109.2 : -110.5;
              const endCamZ = isPortraitTour ? -116.4 : -117.6;
              _tourCamPos.set(
                THREE.MathUtils.lerp(
                  BARBER_CENTER_X + (isPortraitTour ? 1.5 : 1.35),
                  BARBER_CENTER_X + (isPortraitTour ? 1.05 : 0.95),
                  camWalkT
                ),
                THREE.MathUtils.lerp(isPortraitTour ? 2.85 : 2.65, isPortraitTour ? 2.55 : 2.45, camWalkT),
                THREE.MathUtils.lerp(startCamZ, endCamZ, camWalkT)
              );
              _tourCamTarget.set(_heroPos.x, _heroPos.y + 1.40, _heroPos.z);
            } else {
              const camExitT = THREE.MathUtils.smoothstep(p, 0.650, 0.885);
              const fromX = BARBER_CENTER_X + (isPortraitTour ? 1.05 : 0.95);
              const toX = BARBER_CENTER_X + (isPortraitTour ? 1.25 : 1.10);
              const fromY = isPortraitTour ? 2.55 : 2.45;
              const toY = isPortraitTour ? 2.40 : 2.28;
              const fromZ = isPortraitTour ? -116.4 : -117.6;
              const toZ = isPortraitTour ? -115.2 : -116.3;
              _tourCamPos.set(
                THREE.MathUtils.lerp(fromX, toX, camExitT),
                THREE.MathUtils.lerp(fromY, toY, camExitT),
                THREE.MathUtils.lerp(fromZ, toZ, camExitT)
              );
              _tourCamTarget.set(_heroPos.x, _heroPos.y + 1.48, _heroPos.z);
            }
          }
        }

        // If on mobile portrait screen, pull camera back safely for non-Mas'a-terrace close-up stops
        if (
          isPortraitTour &&
          !isOverheadTour &&
          activeStop.ritualMode !== 'sai-7' &&
          activeStop.ritualMode !== 'safa-dua' &&
          activeStop.ritualMode !== 'marwah-tahallul'
        ) {
          const maxZoomOut =
            activeStop.ritualMode === 'zamzam'
              ? 1.2
              : activeStop.ritualMode === 'gate-entry'
                ? THREE.MathUtils.lerp(1.2, 1.4, THREE.MathUtils.smoothstep(p, 0.76, 1.0))
                : 1.4;
          const portraitZoomOut = Math.min(maxZoomOut, Math.max(1.14, (hCurr / wCurr) * 0.65));
          _camOffsetVec.subVectors(_tourCamPos, _tourCamTarget);
          _tourCamPos.copy(_tourCamTarget).addScaledVector(_camOffsetVec, portraitZoomOut);
          if (activeStop.ritualMode === 'zamzam') {
            _tourCamPos.y = Math.min(_tourCamPos.y, 4.35);
          }
        }

        _tourHeroState.visible = true;
        _tourHeroState.x = _heroPos.x;
        _tourHeroState.y = _heroPos.y;
        _tourHeroState.z = _heroPos.z;
        _tourHeroState.yaw = heroYaw;
        _tourHeroState.walking = heroWalking;
        _tourHeroState.praying = heroPraying;
        _tourHeroState.prayPhase = heroPrayPhase;
        _tourHeroState.raisingHands = heroHands;
        _tourHeroState.pointingRightHand = heroPointingRight;
        _tourHeroState.harwalah = heroHarwalah;
        _tourHeroState.idtiba = heroIdtiba;
        _tourHeroState.hairShort = heroHairShort;
        _tourHeroState.trimmingHair = heroTrimmingHair;
        _tourHeroState.wearingRegularClothes = heroRegularClothes;
        _tourHeroState.barefoot = heroBarefoot;
        _tourHeroState.maleOutfit = heroMaleOutfit;
        _tourHeroState.maleHeadgear = heroMaleHeadgear;
        _tourHeroState.footwear = heroFootwear;
        _tourHeroState.characterType = heroCharacterRef.current;
        const isFemaleWalk =
          heroCharacterRef.current === 'woman' || heroCharacterRef.current === 'child_f';
        _tourHeroState.walkSpeedScale =
          activeStop.ritualMode === 'sai-7'
            ? isFemaleWalk
              ? 0.68
              : 0.7
            : activeStop.ritualMode === 'tawaf-7' && isFemaleWalk && activeTawafLap <= 3
              ? 0.84
              : 1;
        handles.setTourHeroState(_tourHeroState);

        handles.setRitualOverlay(activeStop.overlay, activeTawafLap, activeSaiLap);
        handles.setZamzamToSafaPath(false);
        handles.setRoofCutaway(
          isOverheadTour &&
            (activeStop.ritualMode === 'gate-entry' || activeStop.ritualMode === 'zamzam')
            ? 2
            : roofCutawayRef.current
        );

        camera.updateMatrixWorld();
        _projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        _frustum.setFromProjectionMatrix(_projScreenMatrix);

        // Advance hero & crowd avoidance before camera tracking so close-up views stay dead-center with zero 1-frame lag
        handles.update(
          elapsed,
          tourPlayingRef.current,
          tourSpeedRef.current,
          activeStop?.ritualMode || '',
          activeLapTimeFrac,
          isOverheadTour,
          p,
          camera.position,
          qualityCtrl.state,
          _frustum
        );

        handles.getTourHeroPosition(_heroFocusVec);
        _heroFocusVec.y += 1.35;
        if (!isOverheadTour && activeStop.ritualMode === 'tawaf-7') {
          _tourCamPos.x += _heroFocusVec.x - _heroPos.x;
          _tourCamPos.z += _heroFocusVec.z - _heroPos.z;
        }
        // Always lock the camera focus target onto the moving pilgrim coordinates
        _tourCamTarget.copy(_heroFocusVec);

        const dHeroX = hasLockedHeroPivot ? _heroFocusVec.x - lockedHeroPivot.x : 0;
        const dHeroY = hasLockedHeroPivot ? _heroFocusVec.y - lockedHeroPivot.y : 0;
        const dHeroZ = hasLockedHeroPivot ? _heroFocusVec.z - lockedHeroPivot.z : 0;
        const heroJumpDist = Math.hypot(dHeroX, dHeroY, dHeroZ);

        if (tourFollowCamRef.current && modeRef.current === 'orbit') {
          const track = tourFollowTrackRef.current;
          const isBarberCut = activeStop.ritualMode === 'marwah-tahallul' && p >= 0.28;
          const wasBarberCut = track.key.startsWith('marwah-tahallul-barber');
          const isFemaleKey =
            heroCharacterRef.current === 'woman' || heroCharacterRef.current === 'child_f';
          const followKey = `${activeStop.ritualMode}-${isBarberCut ? (isFemaleKey ? 'barber-f' : 'barber-m') : 'std'}-${isOverheadTour ? 'ov' : 'cu'}`;
          if (
            !hasLockedHeroPivot ||
            heroJumpDist > 12.0 ||
            (track.active && track.key !== followKey && (isBarberCut || wasBarberCut))
          ) {
            if (!isOverheadTour) {
              handles.resolveTourCameraOcclusion(
                _heroFocusVec,
                _tourCamPos,
                _tourCamPos,
                3.5,
                camera.position
              );
            }
            camera.position.copy(_tourCamPos);
            controls.target.copy(_heroFocusVec);
          } else {
            if (track.active && track.key === followKey) {
              const dCamX = _tourCamPos.x - track.camPos.x;
              const dCamY = _tourCamPos.y - track.camPos.y;
              const dCamZ = _tourCamPos.z - track.camPos.z;
              if (Math.hypot(dCamX, dCamY, dCamZ) < 12.0) {
                camera.position.x += dCamX;
                camera.position.y += dCamY;
                camera.position.z += dCamZ;
              }
            }

            const isTightCorridorWalk =
              (activeStop.ritualMode === 'zamzam' && p >= 0.40) ||
              activeStop.ritualMode === 'safa-dua' ||
              activeStop.ritualMode === 'gate-entry';
            const posLambda = isTightCorridorWalk ? 7.5 : !isOverheadTour ? 9.0 : 4.2;
            camera.position.x = THREE.MathUtils.damp(camera.position.x, _tourCamPos.x, posLambda, delta);
            camera.position.y = THREE.MathUtils.damp(camera.position.y, _tourCamPos.y, posLambda, delta);
            camera.position.z = THREE.MathUtils.damp(camera.position.z, _tourCamPos.z, posLambda, delta);

            if (!isOverheadTour) {
              handles.resolveTourCameraOcclusion(
                _heroFocusVec,
                camera.position,
                camera.position,
                3.4,
                _tourCamPos,
                true
              );
            }
            controls.target.copy(_heroFocusVec);
          }

          track.active = true;
          track.key = followKey;
          track.camPos.copy(_tourCamPos);
          track.target.copy(_heroFocusVec);
        } else {
          tourFollowTrackRef.current.active = false;
          if (modeRef.current === 'orbit') {
            // Preserve user's touch orbit angle & pinch zoom while staying locked on the moving pilgrim
            if (!hasLockedHeroPivot || heroJumpDist > 12.0) {
              camera.position.copy(_tourCamPos);
              controls.target.copy(_heroFocusVec);
            } else {
              camera.position.x += dHeroX;
              camera.position.y += dHeroY;
              camera.position.z += dHeroZ;
              controls.target.copy(_heroFocusVec);
            }
          }
        }
        lockedHeroPivot.copy(_heroFocusVec);
        hasLockedHeroPivot = true;

        let nextBanner: TourRitualBanner | null = null;
        if (activeStop.ritualMode === 'arrival') {
          nextBanner = {
            key: 'arrival-ihram-talbiyah',
            badgeAr: 'عقد نية الإحرام والتلبية',
            badgeEn: 'Ihram Intention & Talbiyah',
            textAr:
              'لَبَّيْكَ اللَّهُمَّ عُمْرَةً - لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْك، لَا شَرِيكَ لَك',
            textEn:
              'Labbayka Allahumma ‘Umrah - Labbayka Allahumma Labbayk, Labbayka la sharika laka Labbayk, innal-hamda wan-ni‘mata laka wal-mulk, la sharika lak',
            tone: 'gold',
          };
        } else if (activeStop.ritualMode === 'black-stone') {
          nextBanner = {
            key: 'black-stone-dua',
            badgeAr: 'عند الوصول للكعبة ورفع اليدين · بداية الطواف',
            badgeEn: 'At the Kaaba · Raising Hands',
            textAr:
              'بِسْمِ اللهِ، وَاللهُ أَكْبَرُ، اللَّهُمَّ إِيمَانًا بِكَ، وَتَصْدِيقًا بِكِتَابِكَ، وَوَفَاءً بِعَهْدِكَ، وَاتِّبَاعًا لِسُنَّةِ نَبِيِّكَ مُحَمَّدٍ صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ.',
            tone: 'gold',
          };
        } else if (activeStop.ritualMode === 'maqam-prayer') {
          const prayP = p < 0.22 ? -1 : THREE.MathUtils.clamp((p - 0.22) / 0.78, 0, 1);
          if (prayP < 0) {
            nextBanner = {
              key: 'maqam-prayer-walk',
              badgeAr: 'التوجه خلف مقام إبراهيم',
              badgeEn: 'Proceeding Behind Maqam Ibrahim',
              textAr: '﴿وَاتَّخِذُوا مِن مَّقَامِ إِبْرَاهِيمَ مُصَلًّى﴾',
              textEn: 'Take the Maqam of Ibrahim as a place of prayer.',
              tone: 'gold',
            };
          } else if (prayP < 0.088) {
            nextBanner = {
              key: 'maqam-prayer-opening',
              badgeAr: 'الركعة الأولى · تكبيرة الإحرام ودعاء الاستفتاح',
              badgeEn: '1st Rak‘ah · Takbir, Opening Dua & Al-Fatihah',
              textAr: 'تكبيرة الإحرام · دعاء الاستفتاح وقراءة الفاتحة',
              textEn: 'Takbiratul Ihram · Opening Dua & Al-Fatihah',
              tone: 'gold',
            };
          } else if (prayP < 0.185) {
            nextBanner = {
              key: 'maqam-prayer-kafirun',
              badgeAr: 'الركعة الأولى · بعد الفاتحة والدعاء',
              badgeEn: '1st Rak‘ah · After Al-Fatihah',
              textAr: 'سورة الكافرون',
              textEn: 'Surah Al-Kafirun',
              tone: 'gold',
            };
          } else if (prayP < 0.275) {
            nextBanner = {
              key: 'maqam-prayer-ruku1',
              badgeAr: 'الركعة الأولى · الركوع',
              badgeEn: '1st Rak‘ah · Ruku',
              textAr: 'الركوع · سُبْحَانَ رَبِّيَ الْعَظِيمِ',
              textEn: 'Ruku · Subhana Rabbiyal-Azim',
              tone: 'emerald',
            };
          } else if (prayP < 0.51) {
            nextBanner = {
              key: 'maqam-prayer-sujood1',
              badgeAr: 'الركعة الأولى · السجود',
              badgeEn: '1st Rak‘ah · Sujood & Jalsa',
              textAr: 'السجود والجلسة بين السجدتين · سُبْحَانَ رَبِّيَ الْأَعْلَى',
              textEn: 'Sujood & Jalsa · Subhana Rabbiyal-A‘la',
              tone: 'emerald',
            };
          } else if (prayP < 0.542) {
            nextBanner = {
              key: 'maqam-prayer-fatihah2',
              badgeAr: 'الركعة الثانية · القيام',
              badgeEn: '2nd Rak‘ah · Al-Fatihah',
              textAr: 'الركعة الثانية · قراءة الفاتحة',
              textEn: '2nd Rak‘ah · Reciting Al-Fatihah',
              tone: 'gold',
            };
          } else if (prayP < 0.635) {
            nextBanner = {
              key: 'maqam-prayer-ikhlas',
              badgeAr: 'الركعة الثانية · بعد الفاتحة',
              badgeEn: '2nd Rak‘ah · After Al-Fatihah',
              textAr: 'سورة الإخلاص',
              textEn: 'Surah Al-Ikhlas',
              tone: 'gold',
            };
          } else if (prayP < 0.715) {
            nextBanner = {
              key: 'maqam-prayer-ruku2',
              badgeAr: 'الركعة الثانية · الركوع',
              badgeEn: '2nd Rak‘ah · Ruku',
              textAr: 'الركوع · سُبْحَانَ رَبِّيَ الْعَظِيمِ',
              textEn: 'Ruku · Subhana Rabbiyal-Azim',
              tone: 'emerald',
            };
          } else if (prayP < 0.915) {
            nextBanner = {
              key: 'maqam-prayer-sujood2',
              badgeAr: 'الركعة الثانية · السجود',
              badgeEn: '2nd Rak‘ah · Sujood & Jalsa',
              textAr: 'السجود والجلسة بين السجدتين · سُبْحَانَ رَبِّيَ الْأَعْلَى',
              textEn: 'Sujood & Jalsa · Subhana Rabbiyal-A‘la',
              tone: 'emerald',
            };
          } else {
            nextBanner = {
              key: 'maqam-prayer-tasleem',
              badgeAr: 'التشهد والتسليم',
              badgeEn: 'Tashahhud & Tasleem',
              textAr: 'التشهد والتسليم · السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللهِ',
              textEn: 'Tashahhud & Tasleem · As-Salamu Alaykum wa Rahmatullah',
              tone: 'gold',
            };
          }
        } else if (activeStop.ritualMode === 'zamzam') {
          if (p < 0.54) {
            nextBanner = {
              key: 'zamzam-drink-dua',
              badgeAr: 'عند الشرب من مشارب ماء زمزم والدعاء',
              badgeEn: 'Drinking Zamzam Water & Supplicating',
              textAr:
                'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا وَاسِعًا، وَشِفَاءً مِنْ كُلِّ دَاءٍ · يُستحب التضلع من ماء زمزم والدعاء بما شاء',
              textEn:
                'O Allah, I ask You for beneficial knowledge, abundant provision, and healing from every ailment.',
              tone: 'emerald',
            };
          } else {
            nextBanner = {
              key: 'safa-approach-ayah',
              badgeAr: 'عند الاقتراب من جبل الصفا لأول مرة',
              badgeEn: 'Approaching Mount Safa for the First Time',
              textAr:
                '﴿إِنَّ الصَّفَا وَالْمَرْوَةَ مِن شَعَائِرِ اللَّهِ فَمَنْ حَجَّ الْبَيْتَ أَوِ اعْتَمَرَ فَلَا جُنَاحَ عَلَيْهِ أَن يَطَّوَّفَ بِهِمَا وَمَن تَطَوَّعَ خَيْرًا فَإِنَّ اللَّهَ شَاكِرٌ عَلِيمٌ﴾',
              tone: 'emerald',
            };
          }
        } else if (activeStop.ritualMode === 'safa-dua') {
          nextBanner = {
            key: 'safa-dua-once',
            badgeAr: 'على جبل الصفا · يُقال ثلاث مرات',
            badgeEn: 'At Mount Safa · Recited 3 Times',
            textAr:
              'اللهُ أَكْبَرُ، اللهُ أَكْبَرُ، اللهُ أَكْبَرُ، لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ، أَنْجَزَ وَعْدَهُ، وَنَصَرَ عَبْدَهُ، وَهَزَمَ الْأَحْزَابَ وَحْدَهُ. (تُقرأ ٣ مرات)',
            tone: 'gold',
          };
        } else if (activeStop.ritualMode === 'sai-7') {
          const SAI_WALK_END = 0.78;
          const SAI_TOTAL_UNITS = 6 + SAI_WALK_END;
          const unitPos = p * SAI_TOTAL_UNITS;
          const lapIdx = Math.min(6, Math.floor(unitPos));
          const lapTimeFrac =
            lapIdx < 6
              ? unitPos - lapIdx
              : Math.min(1, (unitPos - 6) / SAI_WALK_END) * SAI_WALK_END;

          if (lapIdx < 6 && lapTimeFrac >= SAI_WALK_END) {
            const isAtMarwah = lapIdx % 2 === 0;
            nextBanner = {
              key: `sai-stop-${lapIdx}`,
              badgeAr: isAtMarwah
                ? `على جبل المروة · الشوط ${activeSaiLap} · يُقال ثلاث مرات`
                : `على جبل الصفا · الشوط ${activeSaiLap} · يُقال ثلاث مرات`,
              badgeEn: isAtMarwah
                ? `At Mount Marwah · Lap ${activeSaiLap} · Recited 3 Times`
                : `At Mount Safa · Lap ${activeSaiLap} · Recited 3 Times`,
              textAr:
                'اللهُ أَكْبَرُ، اللهُ أَكْبَرُ، اللهُ أَكْبَرُ، لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ، أَنْجَزَ وَعْدَهُ، وَنَصَرَ عَبْدَهُ، وَهَزَمَ الْأَحْزَابَ وَحْدَهُ. (تُقرأ ٣ مرات)',
              tone: 'gold',
            };
          } else {
            nextBanner = {
              key: `sai-adhkar-${activeSaiLap}`,
              badgeAr:
                activeSaiLap > 0
                  ? `أثناء السعي بين الصفا والمروة · الشوط ${activeSaiLap} من 7`
                  : 'أثناء السعي بين الصفا والمروة',
              badgeEn:
                activeSaiLap > 0
                  ? `During Sa'i between Safa & Marwah · Lap ${activeSaiLap} / 7`
                  : "During Sa'i between Safa & Marwah",
              textAr: 'أدعية وأذكار مستحبة',
              textEn: 'Recommended Supplications & Remembrance',
              tone: 'emerald',
            };
          }
        } else if (activeStop.ritualMode === 'marwah-tahallul') {
          const isFemaleTahallul =
            heroCharacterRef.current === 'woman' || heroCharacterRef.current === 'child_f';
          if (p < 0.22) {
            nextBanner = {
              key: 'marwah-dua-once',
              badgeAr: 'على جبل المروة · يُقال ثلاث مرات',
              badgeEn: 'At Mount Marwah · Recited 3 Times',
              textAr:
                'اللهُ أَكْبَرُ، اللهُ أَكْبَرُ، اللهُ أَكْبَرُ، لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ، أَنْجَزَ وَعْدَهُ، وَنَصَرَ عَبْدَهُ، وَهَزَمَ الْأَحْزَابَ وَحْدَهُ. (تُقرأ ٣ مرات)',
              tone: 'gold',
            };
          } else if (p >= (isFemaleTahallul ? 0.84 : 0.875)) {
            nextBanner = {
              key: 'marwah-tahallul-completion',
              badgeAr: 'التحلل وختام العمرة',
              badgeEn: 'Tahallul · Completion of Umrah',
              textAr:
                'الْحَمْدُ لِلَّهِ الَّذِي بِنِعْمَتِهِ تَتِمُّ الصَّالِحَاتُ — اللَّهُمَّ تَقَبَّلْ مِنَّا عُمْرَتَنَا وَاغْفِرْ لَنَا ذُنُوبَنَا',
              textEn:
                'Praise be to Allah by Whose favor good deeds are completed — O Allah, accept our Umrah and forgive our sins.',
              tone: 'emerald',
            };
          }
        }

        if (fadeOverlayRef.current) {
          if (activeStop.ritualMode === 'marwah-tahallul' && p >= 0.22 && p <= 0.34) {
            const fadeOpacity =
              p < 0.27
                ? THREE.MathUtils.smoothstep(p, 0.22, 0.27)
                : p <= 0.29
                  ? 1
                  : 1 - THREE.MathUtils.smoothstep(p, 0.29, 0.34);
            fadeOverlayRef.current.style.opacity = fadeOpacity.toFixed(3);
            fadeOverlayRef.current.style.display = fadeOpacity > 0.005 ? 'block' : 'none';
          } else {
            fadeOverlayRef.current.style.opacity = '0';
            fadeOverlayRef.current.style.display = 'none';
          }
        }

        const isFemaleCardEnd =
          heroCharacterRef.current === 'woman' || heroCharacterRef.current === 'child_f';
        const shouldShowTahallulCard =
          activeStop.ritualMode === 'marwah-tahallul' &&
          p >= 0.345 &&
          p < (isFemaleCardEnd ? 0.84 : 0.875);
        if (shouldShowTahallulCard !== lastTahallulCard) {
          lastTahallulCard = shouldShowTahallulCard;
          showTahallulCardRef.current = shouldShowTahallulCard;
          setShowTahallulCard(shouldShowTahallulCard);
        }

        tourBannerActiveRef.current = Boolean(nextBanner);
        const nextBannerKey = nextBanner ? nextBanner.key : '';
        tourBannerKeyRef.current = nextBannerKey;
        if (nextBannerKey !== lastBannerKey) {
          lastBannerKey = nextBannerKey;
          setTourRitualBanner(nextBanner);
        }

        const nextTahallulStage: 0 | 1 | 2 =
          activeStop.ritualMode === 'marwah-tahallul'
            ? p >= 0.34
              ? 2
              : p >= 0.22
                ? 1
                : 0
            : 0;
        if (nextTahallulStage !== lastTahallulStage) {
          lastTahallulStage = nextTahallulStage;
          setTahallulStage(nextTahallulStage);
        }

        if (nowMs - lastTourUiSync > 90) {
          lastTourUiSync = nowMs;
          if (progressBarFillRef.current) {
            const pct = ((activeTourIdxRef.current + p) / UMRAH_3D_TOUR_STOPS.length) * 100;
            progressBarFillRef.current.style.width = `${Math.min(100, Math.max(1, pct))}%`;
          }
          const lapKey =
            activeTawafLap > 0
              ? `tawaf-${activeTawafLap}`
              : activeSaiLap > 0
                ? `sai-${activeSaiLap}`
                : '';
          if (lapKey !== lastLapShownKey) {
            lastLapShownKey = lapKey;
            if (activeTawafLap > 0) setLiveLapBadge({ kind: 'tawaf', lap: activeTawafLap });
            else if (activeSaiLap > 0) setLiveLapBadge({ kind: 'sai', lap: activeSaiLap });
            else setLiveLapBadge(null);
          }
        }
      } else if (
        dockTabRef.current === 'gates' &&
        gateRouteOriginRef.current &&
        selectedGateRef.current
      ) {
        handles.setZamzamToSafaPath(false);
        handles.setRitualOverlay('none', 0, 0);

        const destGate = selectedGateRef.current;
        if (gateRoutePlayingRef.current && !gateRouteFinishedRef.current) {
          gateRouteProgressRef.current += delta / Math.max(4, gateRouteDurationRef.current);
          if (gateRouteProgressRef.current >= 1) {
            gateRouteProgressRef.current = 1;
            gateRoutePlayingRef.current = false;
            gateRouteFinishedRef.current = true;
            setGateRouteProgress(1);
            setGateRoutePlaying(false);
            setGateRouteFinished(true);
            setDockExpanded(true);
          }
        }

        const gp = THREE.MathUtils.clamp(gateRouteProgressRef.current, 0, 1);
        const hasCurve = handles.sampleLandmarkToGatePoint(gp, _heroPos);
        if (hasCurve) {
          handles.resolveWalkCollision(_heroPos.x, _heroPos.z, 0.72, _heroPos);
          if (gp >= 0.98) {
            _heroNext.set(destGate.position[0], _heroPos.y, destGate.position[2]);
          } else {
            handles.sampleLandmarkToGatePoint(Math.min(1, gp + 0.025), _heroNext);
          }
          const dirX = _heroNext.x - _heroPos.x;
          const dirZ = _heroNext.z - _heroPos.z;
          const dirLen = Math.hypot(dirX, dirZ) || 1;
          const heroYaw = Math.atan2(dirX, dirZ);

          _tourHeroState.visible = true;
          _tourHeroState.x = _heroPos.x;
          _tourHeroState.y = 0.22;
          _tourHeroState.z = _heroPos.z;
          _tourHeroState.yaw = heroYaw;
          _tourHeroState.walking = gateRoutePlayingRef.current && !gateRouteFinishedRef.current;
          _tourHeroState.praying = false;
          _tourHeroState.prayPhase = 0;
          _tourHeroState.raisingHands = false;
          _tourHeroState.pointingRightHand = false;
          _tourHeroState.harwalah = false;
          _tourHeroState.idtiba = false;
          _tourHeroState.hairShort = false;
          _tourHeroState.trimmingHair = false;
          _tourHeroState.wearingRegularClothes = false;
          _tourHeroState.barefoot = undefined;
          _tourHeroState.maleOutfit = undefined;
          _tourHeroState.maleHeadgear = undefined;
          _tourHeroState.footwear = undefined;
          _tourHeroState.characterType = heroCharacterRef.current;
          _tourHeroState.walkSpeedScale = 1;
          handles.setTourHeroState(_tourHeroState);

          if (tourFollowCamRef.current && modeRef.current === 'orbit') {
            const insideExp =
              Math.abs(_heroPos.x) < 56 && _heroPos.z < -60 && _heroPos.z > -115;
            const camDist = insideExp ? 14 : 24;
            const camH = insideExp ? 7.2 : 14.5;
            const ux = dirX / dirLen;
            const uz = dirZ / dirLen;

            _tourCamPos.set(_heroPos.x - ux * camDist, camH, _heroPos.z - uz * camDist);
            const gateFocus = THREE.MathUtils.smoothstep(gp, 0.82, 1.0);
            _tourCamTarget.set(
              THREE.MathUtils.lerp(_heroPos.x + ux * 10, destGate.position[0], gateFocus),
              THREE.MathUtils.lerp(2.6, 5.2, gateFocus),
              THREE.MathUtils.lerp(_heroPos.z + uz * 10, destGate.position[2], gateFocus)
            );

            _heroFocusVec.set(_heroPos.x, 1.55, _heroPos.z);

            const followLambda = 4.6;
            camera.position.x = THREE.MathUtils.damp(
              camera.position.x,
              _tourCamPos.x,
              followLambda,
              delta
            );
            camera.position.y = THREE.MathUtils.damp(
              camera.position.y,
              _tourCamPos.y,
              followLambda,
              delta
            );
            camera.position.z = THREE.MathUtils.damp(
              camera.position.z,
              _tourCamPos.z,
              followLambda,
              delta
            );
            handles.resolveTourCameraOcclusion(
              _heroFocusVec,
              camera.position,
              camera.position,
              3.8,
              _tourCamPos
            );

            controls.target.x = THREE.MathUtils.damp(
              controls.target.x,
              _tourCamTarget.x,
              followLambda,
              delta
            );
            controls.target.y = THREE.MathUtils.damp(
              controls.target.y,
              _tourCamTarget.y,
              followLambda,
              delta
            );
            controls.target.z = THREE.MathUtils.damp(
              controls.target.z,
              _tourCamTarget.z,
              followLambda,
              delta
            );
          }
        }

        if (nowMs - lastTourUiSync > 90) {
          lastTourUiSync = nowMs;
          setGateRouteProgress(gp);
        }
      } else {
        handles.setZamzamToSafaPath(false);
        handles.setRoofCutaway(roofCutawayRef.current);
        _tourHeroState.visible = false;
        _tourHeroState.x = 0;
        _tourHeroState.y = 0;
        _tourHeroState.z = 0;
        _tourHeroState.yaw = 0;
        _tourHeroState.walking = false;
        _tourHeroState.praying = false;
        _tourHeroState.prayPhase = 0;
        _tourHeroState.raisingHands = false;
        _tourHeroState.pointingRightHand = false;
        _tourHeroState.harwalah = false;
        _tourHeroState.idtiba = false;
        _tourHeroState.hairShort = false;
        _tourHeroState.trimmingHair = false;
        _tourHeroState.wearingRegularClothes = false;
        _tourHeroState.barefoot = undefined;
        _tourHeroState.maleOutfit = undefined;
        _tourHeroState.maleHeadgear = undefined;
        _tourHeroState.footwear = undefined;
        _tourHeroState.characterType = heroCharacterRef.current;
        _tourHeroState.walkSpeedScale = 1;
        handles.setTourHeroState(_tourHeroState);
        if (lastLapShownKey !== '') {
          lastLapShownKey = '';
          setLiveLapBadge(null);
        }
        if (lastBannerKey !== '') {
          lastBannerKey = '';
          setTourRitualBanner(null);
        }
        if (lastTahallulCard) {
          lastTahallulCard = false;
          showTahallulCardRef.current = false;
          setShowTahallulCard(false);
        }
        if (fadeOverlayRef.current) {
          fadeOverlayRef.current.style.opacity = '0';
          fadeOverlayRef.current.style.display = 'none';
        }
        tourBannerActiveRef.current = false;
        tourBannerKeyRef.current = '';
        tourFollowTrackRef.current.active = false;
        hasLockedHeroPivot = false;
        handles.setRitualOverlay('none', 0, 0);
      }

      // Smooth damped camera preset transitions
      if (camAnimRef.current.active) {
        const lambda = 6.5;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, camAnimRef.current.pos.x, lambda, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camAnimRef.current.pos.y, lambda, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camAnimRef.current.pos.z, lambda, delta);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, camAnimRef.current.target.x, lambda, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, camAnimRef.current.target.y, lambda, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, camAnimRef.current.target.z, lambda, delta);

        if (
          camera.position.distanceTo(camAnimRef.current.pos) < 0.25 &&
          controls.target.distanceTo(camAnimRef.current.target) < 0.25
        ) {
          camAnimRef.current.active = false;
        }
      }

      if (modeRef.current === 'orbit') {
        const isActiveUmrahTour = isTourTab && tourPhaseRef.current === 'active';
        const isAutoTourFollow =
          isActiveUmrahTour &&
          tourFollowCamRef.current &&
          !camAnimRef.current.active;
        controls.enablePan = !isActiveUmrahTour;
        controls.minDistance = isActiveUmrahTour ? 2.6 : 4.5;
        controls.touches = {
          ONE: THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_PAN,
        };
        controls.enableDamping = !isSoftwareGl && !isAutoTourFollow;
        controls.update();
      } else {
        // First-Person Walkthrough movement (Joystick + WASD/Arrows)
        const ws = walkStateRef.current;
        const keyFwd = (ws.keys['KeyW'] || ws.keys['ArrowUp'] ? 1 : 0) - (ws.keys['KeyS'] || ws.keys['ArrowDown'] ? 1 : 0);
        const keySide = (ws.keys['KeyD'] || ws.keys['ArrowRight'] ? 1 : 0) - (ws.keys['KeyA'] || ws.keys['ArrowLeft'] ? 1 : 0);

        const moveFwd = THREE.MathUtils.clamp(ws.joyY + keyFwd, -1, 1);
        const moveSide = THREE.MathUtils.clamp(ws.joyX + keySide, -1, 1);

        if (!camAnimRef.current.active) {
          if (Math.abs(moveFwd) > 0.04 || Math.abs(moveSide) > 0.04) {
            const speed = 18 * delta;
            _walkForward.set(-Math.sin(ws.yaw), 0, -Math.cos(ws.yaw)).normalize();
            _walkRight.set(Math.cos(ws.yaw), 0, -Math.sin(ws.yaw)).normalize();

            const stepDx = (_walkForward.x * moveFwd + _walkRight.x * moveSide) * speed;
            const stepDz = (_walkForward.z * moveFwd + _walkRight.z * moveSide) * speed;
            const stepDist = Math.hypot(stepDx, stepDz);
            const subSteps = Math.max(1, Math.min(6, Math.ceil(stepDist / 0.35)));
            let curX = camera.position.x;
            let curZ = camera.position.z;
            for (let s = 0; s < subSteps; s++) {
              const resolved = handles.resolveWalkCollision(
                curX + stepDx / subSteps,
                curZ + stepDz / subSteps,
                0.72,
                _camOffsetVec
              );
              curX = resolved.x;
              curZ = resolved.z;
            }
            camera.position.x = curX;
            camera.position.z = curZ;
          }
          const inMasaWalk =
            camera.position.x >= HARAM_DIMENSIONS.masaX - 14.2 &&
            camera.position.x <= HARAM_DIMENSIONS.masaX + 14.2 &&
            Math.abs(camera.position.z) <= 82.0;
          const walkGroundY = inMasaWalk
            ? getMasaGroundHeightAt(camera.position.x, camera.position.z)
            : 0.15;
          camera.position.y = THREE.MathUtils.damp(camera.position.y, walkGroundY + 2.30, 8, delta);

          // Apply smooth look direction
          const lookDist = 12;
          const cosP = Math.cos(ws.pitch);
          const tx = camera.position.x - Math.sin(ws.yaw) * cosP * lookDist;
          const ty = camera.position.y + Math.sin(ws.pitch) * lookDist;
          const tz = camera.position.z - Math.cos(ws.yaw) * cosP * lookDist;
          camera.lookAt(tx, ty, tz);
        }
      }

      const isActiveTourStep = isTourTab && tourPhaseRef.current === 'active';
      const isCrowdMoving = isActiveTourStep ? tourPlayingRef.current : true;
      if (!isActiveTourStep) {
        camera.updateMatrixWorld();
        _projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        _frustum.setFromProjectionMatrix(_projScreenMatrix);
        handles.update(
          elapsed,
          isCrowdMoving,
          tourSpeedRef.current,
          '',
          activeLapTimeFrac,
          tourViewModeRef.current === 'overhead',
          undefined,
          camera.position,
          qualityCtrl.state,
          _frustum
        );
      }
      renderer.render(scene, camera);

      const isOverheadStep =
        isTourTab &&
        tourPhaseRef.current === 'active' &&
        tourViewModeRef.current === 'overhead';
      const heroWorldPos = isActiveTourStep
        ? handles.getTourHeroPosition(_heroNext)
        : _heroPos;
      const badgeHeadY = heroWorldPos.y + (isOverheadStep ? 4.4 : 2.9);

      if (takbirBadgeRef.current) {
        if (heroTakbirThisFrame) {
          const w = container.clientWidth || window.innerWidth;
          const h = container.clientHeight || window.innerHeight;
          _projVec.set(heroWorldPos.x, badgeHeadY, heroWorldPos.z);
          _projVec.project(camera);
          if (_projVec.z <= 1 && _projVec.z >= -1) {
            const sx = ((_projVec.x + 1) / 2) * w;
            const sy = ((-_projVec.y + 1) / 2) * h;
            takbirBadgeRef.current.style.display = 'block';
            takbirBadgeRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          } else {
            takbirBadgeRef.current.style.display = 'none';
          }
        } else {
          takbirBadgeRef.current.style.display = 'none';
        }
      }

      if (heroBannerRef.current) {
        const el = heroBannerRef.current;
        const isTopTourCardVisible = !(
          tourOnly &&
          tourPhaseRef.current === 'active' &&
          !tourDockVisibleRef.current
        );
        const isCompletionFloating =
          tourBannerKeyRef.current === 'marwah-tahallul-completion' &&
          !(tourProgressRef.current >= 0.99 && !tourPlayingRef.current);
        if (
          isTourTab &&
          tourPhaseRef.current === 'active' &&
          tourBannerActiveRef.current &&
          !heroTakbirThisFrame &&
          (!isTopTourCardVisible || isCompletionFloating) &&
          !showTahallulCardRef.current
        ) {
          const w = container.clientWidth || window.innerWidth;
          const h = container.clientHeight || window.innerHeight;
          _projVec.set(heroWorldPos.x, badgeHeadY, heroWorldPos.z);
          _projVec.project(camera);
          if (_projVec.z <= 1 && _projVec.z >= -1) {
            const rawX = ((_projVec.x + 1) / 2) * w;
            const rawY = ((-_projVec.y + 1) / 2) * h;
            const elW = el.offsetWidth || 260;
            const elH = el.offsetHeight || 80;
            const halfW = elW / 2;
            const sx = THREE.MathUtils.clamp(rawX, halfW + 10, Math.max(halfW + 10, w - halfW - 10));
            const topMin = (tourDockVisibleRef.current || !tourOnly ? 148 : 16) + elH;
            const sy = THREE.MathUtils.clamp(rawY, Math.min(topMin, h - 24), h - 24);
            el.style.visibility = 'visible';
            el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          } else {
            el.style.visibility = 'hidden';
          }
        } else {
          el.style.visibility = 'hidden';
        }
      }

      projectLabels(nowMs);

      if (!markedReady) {
        markedReady = true;
        setSceneReady(true);
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    cleanupScene = () => {
      disposed = true;
      applyQualityPresetRef.current = null;
      bumpActivityRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', markActive);
      controls.dispose();
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      domEl.removeEventListener('webglcontextlost', onContextLost);
      domEl.removeEventListener('webglcontextrestored', onContextRestored);
      handles.dispose();
      disposeSceneResources(scene, envRT ? [envRT] : [], renderer);
      clearTextureCanvasCache();
      renderer.dispose();
      container.innerHTML = '';
    };

    // Precompile visible shaders before hiding the loading overlay so initial motion stays smooth
    const startLoopAfterCompile = () => {
      if (outerDisposed || disposed) return;
      if (isSoftwareGl) {
        frameId = window.setTimeout(tick, 16);
      } else {
        tick();
      }
    };

    if (!isSoftwareGl) {
      controls.update();
      const compileAsync = (renderer as unknown as { compileAsync?: (s: THREE.Scene, c: THREE.Camera) => Promise<void> }).compileAsync;
      if (typeof compileAsync === 'function') {
        compileAsync
          .call(renderer, scene, camera)
          .catch(() => {
            try {
              renderer.compile(scene, camera);
            } catch {}
          })
          .finally(startLoopAfterCompile);
      } else {
        try {
          renderer.compile(scene, camera);
        } catch {}
        startLoopAfterCompile();
      }
    } else {
      startLoopAfterCompile();
    }
    }; // end initScene

    initRaf = requestAnimationFrame(initScene);

    return () => {
      outerDisposed = true;
      cancelAnimationFrame(initRaf);
      cleanupScene?.();
    };
  }, [initialFocus, tourOnly, isEn]);

  // Virtual Joystick Touch Handlers
  const updateJoystickFromEvent = (clientX: number, clientY: number) => {
    const base = joystickBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoystickKnob({ x: dx, y: dy });
    walkStateRef.current.joyX = dx / maxR;
    walkStateRef.current.joyY = -dy / maxR; // up = forward (+1)
  };

  const resetJoystick = () => {
    setJoystickKnob({ x: 0, y: 0 });
    walkStateRef.current.joyX = 0;
    walkStateRef.current.joyY = 0;
  };

  const filteredGates = useMemo(() => {
    return HARAM_GATES.filter((g) => {
      if (gateFilter !== 'all' && g.direction !== gateFilter) return false;
      return true;
    });
  }, [gateFilter]);

  const directionLabels: Array<{ id: 'all' | HaramGateDirection; ar: string; en: string }> = [
    { id: 'all', ar: 'الكل', en: 'All' },
    { id: 'south', ar: 'الجنوب', en: 'South' },
    { id: 'west', ar: 'الغرب', en: 'West' },
    { id: 'north', ar: 'الشمال', en: 'North' },
    { id: 'east', ar: 'الشرق والمسعى', en: 'East & Mas\'a' },
    { id: 'expansion', ar: 'التوسعة الثالثة', en: '3rd Expansion' },
  ];

  const heroCharacterOptions: Array<{ id: HeroCharacterType; ar: string; en: string }> = [
    { id: 'man', ar: 'رجل', en: 'Man' },
    { id: 'woman', ar: 'امرأة', en: 'Woman' },
  ];

  const surfaceHudBg = s3d.isBlackTheme
    ? 'rgba(12, 14, 18, 0.90)'
    : 'rgba(15, 23, 42, 0.86)';

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none bg-[#0b1220]"
      dir={isRTL ? 'rtl' : 'ltr'}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Dedicated Isolated 3D WebGL Canvas Mount */}
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full"
        style={{ touchAction: 'none' }}
      />

      {/* Smooth Fade-to-Black Transition Curtain (Marwah Summit -> Exterior Barber Shop; higher z-index keeps black screen completely clean) */}
      <div
        ref={fadeOverlayRef}
        style={{ display: 'none', opacity: 0 }}
        className="absolute inset-0 z-[28] bg-black pointer-events-none"
      />

      {/* Tahallul (Shaving / Trimming) Guidance Card anchored cleanly at the bottom so barber shop facade remains unobstructed */}
      {sceneReady &&
        dockTab === 'tour' &&
        tourPhase === 'active' &&
        showTahallulCard && (
          <div
            className="absolute bottom-0 inset-x-0 z-20 px-3 pt-2 flex justify-center pointer-events-none"
            style={{
              paddingBottom: 'max(12px, calc(var(--app-safe-bottom, env(safe-area-inset-bottom, 0px)) + 10px))',
            }}
          >
            <div
              className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-emerald-400/45 px-3.5 py-2.5 text-white shadow-2xl space-y-1.5"
              style={{ backgroundColor: surfaceHudBg }}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500 text-slate-950 font-extrabold text-[11px]">
                  {heroCharacter === 'woman' || heroCharacter === 'child_f'
                    ? isEn
                      ? 'Female Tahallul — Trimming a Fingertip Length'
                      : 'تحلل المرأة — التقصير قدر أنملة'
                    : isEn
                      ? 'Tahallul — Shaving or Trimming'
                      : 'التحلل من العمرة — الحلق أو التقصير'}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-extrabold text-amber-300">
                    {heroCharacter === 'woman' || heroCharacter === 'child_f'
                      ? isEn
                        ? '9. Modest Trimming for Tahallul'
                        : '9. التقصير والتحلل للمرأة'
                      : isEn
                        ? '9. Tahallul (Shaving or Trimming)'
                        : '9. الحلق أو التقصير والتحلل'}
                  </span>
                  {onClose && (
                    <button
                      type="button"
                      onClick={onClose}
                      className="w-8 h-8 rounded-full bg-white/15 hover:bg-amber-400 hover:text-slate-950 border border-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                      title={isEn ? 'Return to Hajj & Umrah' : 'العودة إلى صفحة الحج والعمرة'}
                      aria-label={isEn ? 'Return to Hajj & Umrah' : 'العودة إلى صفحة الحج والعمرة'}
                    >
                      <Home className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              {heroCharacter === 'woman' || heroCharacter === 'child_f' ? (
                <>
                  <p className="text-[11px] sm:text-xs text-slate-100 leading-relaxed font-medium">
                    {isEn
                      ? 'After completing the 7th lap of Sa’i at Marwah, a woman remains in a calm, modest private spot away from men’s barber shops to complete her Umrah:'
                      : 'بعد إتمام الشوط السابع عند المروة، تبقى المرأة في مكان هادئ ساتر بعيداً عن محال الحلاقة الرجالية، وتقصّر من أطراف شعرها بنفسها للتحلل وإتمام عمرتها:'}
                  </p>
                  <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-3 py-2 text-[11px] sm:text-xs text-emerald-100 leading-snug">
                    <span className="font-extrabold text-emerald-300">
                      {isEn ? 'Female Ruling: ' : 'حكم التحلل للمرأة: '}
                    </span>
                    {isEn
                      ? 'Trim only a fingertip’s length (~1–2 cm) from the ends of her hair. Shaving is forbidden for women, and she does not enter men’s barber shops.'
                      : 'تقصّر قدر أنملة (نحو ١–٢ سم) فقط من أطراف شعرها بنفسها أو بمساعدة محرم/امرأة في مكان مستور، ولا يجوز لها الحلق ولا تدخل محال حلاقة الرجال.'}
                  </div>
                </>
              ) : (
                <>
                  <p className="text-[11px] sm:text-xs text-slate-100 leading-relaxed font-medium">
                    {isEn
                      ? 'After completing the 7th lap of Sa’i at Marwah, the male pilgrim heads to the barber shops in the outer plaza to conclude Umrah with Tahallul:'
                      : 'بعد إتمام الشوط السابع عند المروة، يتجه المعتمر إلى محال الحلاقة في الساحة الخارجية للتحلل من إحرامه وإتمام عمرته:'}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10.5px] sm:text-[11px] leading-snug">
                    <div className="rounded-xl bg-amber-400/15 border border-amber-300/30 px-2.5 py-1.5 text-amber-100">
                      <span className="font-extrabold text-amber-300">
                        {isEn ? 'For Men: ' : 'للرجل: '}
                      </span>
                      {isEn
                        ? 'Shaving the entire head (Al-Halq) is preferable and carries greater reward; trimming all hair evenly also suffices.'
                        : 'الحلق بالموسى لجميع الرأس أفضل وأعظم أجراً، ويجزئ التقصير من جميع الرأس.'}
                    </div>
                    <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1.5 text-emerald-100">
                      <span className="font-extrabold text-emerald-300">
                        {isEn ? 'For Women: ' : 'للمرأة: '}
                      </span>
                      {isEn
                        ? 'Remain away from men’s barber shops and trim only a fingertip’s length (~1–2 cm) from hair ends; shaving is prohibited.'
                        : 'تتحلل في مكان ساتر بعيداً عن محال الحلاقة بتقصير قدر أنملة (١–٢ سم) من أطراف الشعر فقط.'}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

      {/* Loading / WebGL Error Fallback */}
      {!sceneReady && !webglError && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0f172a] text-white px-6 text-center">
          <p className="text-sm font-extrabold">
            {tourOnly
              ? isEn
                ? 'Preparing Umrah Tour…'
                : 'جارٍ تجهيز جولة العمرة…'
              : isEn
                ? 'Preparing Masjid al-Haram…'
                : 'جارٍ تجهيز مجسم المسجد الحرام…'}
          </p>
        </div>
      )}

      {webglError && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#0f172a] text-white px-6 text-center gap-3">
          <p className="text-base font-extrabold text-amber-300">
            {isEn ? '3D Graphics Context Unavailable' : 'تعذر تشغيل محرك الرسوميات ثلاثي الأبعاد'}
          </p>
          <p className="text-xs text-slate-300 max-w-sm leading-relaxed">
            {isEn
              ? 'Please ensure hardware acceleration / WebGL is supported on this device.'
              : 'يرجى التأكد من دعم WebGL على هذا الجهاز وإعادة المحاولة.'}
          </p>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs cursor-pointer"
            >
              {isEn ? 'Back' : 'رجوع'}
            </button>
          )}
        </div>
      )}

      {sceneReady && (
      <>
      {/* Projected Semantic DOM Pins (Always sharp RTL/LTR text, clickable) */}
      {(showLabels || dockTab === 'tour' || (dockTab === 'gates' && selectedGate)) &&
        pins.map((pin) => {
          const isActive =
            dockTab === 'tour'
              ? tourPhase === 'active' &&
                ((pin.kind === 'gate' && selectedTourOrigin?.nearestGateId === pin.id) ||
                  (pin.kind === 'landmark' &&
                    (selectedLandmark?.id === pin.id ||
                      (activeTourIdx === 0 && selectedTourOrigin?.landmarkId === pin.id))))
              : (pin.kind === 'gate' && selectedGate?.id === pin.id) ||
                (pin.kind === 'landmark' && selectedLandmark?.id === pin.id);
          return (
            <button
              key={pin.id}
              ref={(el) => {
                if (el) pinElsRef.current[pin.id] = el;
                else delete pinElsRef.current[pin.id];
              }}
              type="button"
              onClick={() => {
                if (dockTab === 'tour') {
                  if (tourPhase === 'choose-landmark') {
                    const origin = TOUR_EXTERIOR_ORIGINS.find((o) => o.landmarkId === pin.id);
                    if (origin) handleSelectTourExteriorLandmark(origin);
                  }
                  return;
                }
                if (pin.kind === 'gate') {
                  const g = HARAM_GATES.find((item) => item.id === pin.id);
                  if (g) handleSelectGate(g, false);
                } else {
                  const lm = HARAM_LANDMARKS.find((item) => item.id === pin.id);
                  if (lm) handleSelectLandmark(lm);
                }
              }}
              style={{
                transform: `translate3d(${pin.x}px, ${pin.y}px, 0) translate(-50%, -100%)`,
                backgroundColor: isActive
                  ? '#f59e0b'
                  : pin.kind === 'gate'
                    ? 'rgba(15, 23, 42, 0.86)'
                    : 'rgba(6, 78, 59, 0.88)',
                color: isActive ? '#0f172a' : '#ffffff',
                borderColor: isActive ? '#fde68a' : 'rgba(255,255,255,0.22)',
              }}
              className="absolute top-0 left-0 z-10 px-2 py-0.5 rounded-lg border text-[10.5px] font-extrabold whitespace-nowrap shadow-md cursor-pointer transition-colors"
            >
              {pin.label}
            </button>
          );
        })}

      {/* Floating "الله أكبر" badge above pilgrim head upon completing each Tawaf circuit */}
      <div
        ref={takbirBadgeRef}
        style={{
          display: 'none',
          transform: 'translate3d(0px, 0px, 0) translate(-50%, -100%)',
        }}
        className="absolute top-0 left-0 z-20 pointer-events-none px-3 py-1 rounded-xl bg-[#0f172a]/92 border-2 border-amber-300/85 text-amber-200 font-extrabold text-sm sm:text-base shadow-xl whitespace-nowrap"
      >
        الله أكبر
      </div>

      {/* Floating Ritual Dhikr Badge anchored directly above the 3D pilgrim character */}
      <div
        ref={heroBannerRef}
        style={{
          visibility: 'hidden',
          transform: 'translate3d(0px, 0px, 0) translate(-50%, -100%)',
        }}
        className="absolute top-0 left-0 z-20 pointer-events-none w-max max-w-[min(86vw,345px)] px-3.5 py-2 rounded-2xl border-2 text-center shadow-2xl bg-[#0f172a]/92 border-amber-300/85 text-amber-100"
      >
        {dockTab === 'tour' && tourPhase === 'active' && tourRitualBanner && (
          <div className="space-y-1">
            <div className="text-[10px] font-extrabold text-amber-300">
              {isEn ? tourRitualBanner.badgeEn : tourRitualBanner.badgeAr}
            </div>
            <p
              dir={isEn && tourRitualBanner.textEn ? 'ltr' : 'rtl'}
              className="text-xs sm:text-sm font-extrabold leading-relaxed"
            >
              {isEn && tourRitualBanner.textEn
                ? tourRitualBanner.textEn
                : tourRitualBanner.textAr}
              {tourRitualBanner.repeatCount && (
                <span className="ms-1.5 text-[11px] text-amber-300">
                  ({tourRitualBanner.repeatCount.current}/{tourRitualBanner.repeatCount.total})
                </span>
              )}
            </p>
          </div>
        )}
      </div>

      {/* Live Detailed Umrah Tour Plan Card when in Tour Tab (hidden during active tour in tourOnly mode until completion or screen tap) */}
      {dockTab === 'tour' && !(tourOnly && tourPhase === 'active' && !tourDockVisible) && (
        <div
          className="absolute left-3 right-3 z-20 flex justify-center pointer-events-none"
          style={{
            top: 'max(12px, var(--app-safe-top, env(safe-area-inset-top, 0px)))',
          }}
        >
          {tourPhase === 'choose-landmark' ? (
            <div
              className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-amber-400/35 px-3.5 py-2.5 text-white shadow-2xl space-y-2"
              style={{ backgroundColor: surfaceHudBg }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 font-extrabold text-[10.5px]">
                  {isEn ? 'Choose Your Exterior Starting Landmark' : 'اختر معلماً خارج الحرم لبدء جولة العمرة'}
                </span>
                <span className="text-[10px] font-bold text-emerald-300">
                  {isEn ? 'Nearest Gate View' : 'الانطلاق من أقرب باب'}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-100 leading-relaxed">
                {isEn
                  ? 'Choose your preferred view mode below, then tap any famous landmark surrounding Masjid al-Haram to begin the Umrah tour.'
                  : 'اختر أولاً طريقة الرؤية المناسبة لك بالأسفل، ثم اضغط على أي معلم مشهور خارج الحرم من الشاشة أو القائمة لبدء جولة العمرة.'}
              </p>
              <div className="pt-1.5 border-t border-white/10 flex items-center justify-between gap-1.5 sm:gap-2 flex-nowrap">
                <span className="text-[10.5px] sm:text-[11px] font-extrabold text-amber-200 whitespace-nowrap shrink-0">
                  {isEn ? 'Haram View Angle:' : 'زاوية الرؤية في الحرم:'}
                </span>
                <div className="flex items-center gap-1 bg-white/10 p-1 rounded-xl shrink-0">
                  <button
                    type="button"
                    onClick={() => setTourViewMode('closeup')}
                    className={`px-2 sm:px-2.5 py-1 rounded-lg text-[10.5px] sm:text-[11px] font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                      tourViewMode === 'closeup'
                        ? 'bg-emerald-400 text-slate-950'
                        : 'text-white/85 hover:bg-white/10'
                    }`}
                  >
                    {isEn ? 'Close-up View' : 'الرؤية من قرب'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTourViewMode('overhead')}
                    className={`px-2 sm:px-2.5 py-1 rounded-lg text-[10.5px] sm:text-[11px] font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                      tourViewMode === 'overhead'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-white/85 hover:bg-white/10'
                    }`}
                  >
                    {isEn ? 'Overhead View' : 'الرؤية من الأعلى'}
                  </button>
                </div>
              </div>
              <div className="pt-1.5 border-t border-white/10 flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-extrabold text-emerald-300">
                  {isEn ? 'Pilgrim Character:' : 'شخصية المعتمر:'}
                </span>
                <div className="flex items-center gap-1 bg-white/10 p-1 rounded-xl">
                  {heroCharacterOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectHeroCharacter(opt.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition-colors ${
                        heroCharacter === opt.id
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-white/85 hover:bg-white/10'
                      }`}
                    >
                      {isEn ? opt.en : opt.ar}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            (() => {
              const activeStop = UMRAH_3D_TOUR_STOPS[activeTourIdx];
              const origin = selectedTourOrigin || TOUR_EXTERIOR_ORIGINS[0];
              const nearestGate = HARAM_GATES.find((g) => g.id === origin.nearestGateId);
              const gateName = nearestGate
                ? isEn
                  ? `${nearestGate.nameEn} (${nearestGate.number})`
                  : `${nearestGate.nameAr} (${nearestGate.number})`
                : '';

              const dynamicPhase =
                activeTourIdx === 0
                  ? isEn
                    ? `1. Ready at ${gateName} (${origin.nameEn})`
                    : `١. الإحرام أمام ${gateName} (${origin.nameAr})`
                  : activeTourIdx === 1
                    ? isEn
                      ? `2. Entering ${gateName} → Kaaba`
                      : `٢. الدخول من ${gateName} نحو الكعبة`
                    : activeStop.ritualMode === 'marwah-tahallul' && tahallulStage >= 2
                      ? heroCharacter === 'woman' || heroCharacter === 'child_f'
                        ? isEn
                          ? '9. Modest Trimming & Completion of Umrah'
                          : '٩. التقصير والتحلل للمرأة'
                        : isEn
                          ? '9. Tahallul & Completion of Umrah'
                          : '٩. الحلق أو التقصير والتحلل'
                      : isEn
                        ? activeStop.phaseEn
                        : activeStop.phaseAr;

              return (
                <div className="w-full max-w-3xl flex flex-col gap-1.5">
                  <div
                    className="pointer-events-auto w-full rounded-2xl border border-white/15 px-3 py-2 text-white shadow-lg flex items-center justify-between gap-2"
                    style={{ backgroundColor: surfaceHudBg }}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-extrabold text-amber-300 leading-snug">
                          {dynamicPhase}
                        </span>
                        {liveLapBadge && (
                          <span className="px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 font-extrabold text-[10px] shrink-0">
                            {liveLapBadge.kind === 'tawaf'
                              ? isEn
                                ? `Tawaf ${liveLapBadge.lap}/7`
                                : `الطواف: الشوط ${liveLapBadge.lap}/7`
                              : isEn
                                ? `Sa'i ${liveLapBadge.lap}/7`
                                : `السعي: الشوط ${liveLapBadge.lap}/7`}
                          </span>
                        )}
                      </div>

                      {tourRitualBanner && tourRitualBanner.key !== 'marwah-tahallul-completion' ? (
                        <p
                          dir={isEn && tourRitualBanner.textEn ? 'ltr' : 'rtl'}
                          className={`text-[11px] font-bold leading-snug line-clamp-2 ${
                            tourRitualBanner.tone === 'gold' ? 'text-amber-100' : 'text-emerald-200'
                          }`}
                        >
                          <span className="opacity-85 me-1">
                            {isEn ? tourRitualBanner.badgeEn : tourRitualBanner.badgeAr}:
                          </span>
                          {isEn && tourRitualBanner.textEn
                            ? tourRitualBanner.textEn
                            : tourRitualBanner.textAr}
                          {tourRitualBanner.repeatCount && (
                            <span className="ms-1.5 text-amber-300 font-extrabold">
                              ({tourRitualBanner.repeatCount.current}/{tourRitualBanner.repeatCount.total})
                            </span>
                          )}
                        </p>
                      ) : (
                        !(activeStop.ritualMode === 'marwah-tahallul' && tahallulStage >= 1) &&
                        activeStop.duaAr && (
                          <p className="text-[11px] font-bold text-emerald-300 leading-snug line-clamp-2">
                            {isEn ? activeStop.duaEn : activeStop.duaAr}
                          </p>
                        )
                      )}
                    </div>

                    <span className="px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-400/30 text-amber-300 text-[11px] font-extrabold shrink-0">
                      {activeTourIdx + 1} / {UMRAH_3D_TOUR_STOPS.length}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-0.5 pointer-events-auto">
                    <button
                      type="button"
                      onClick={() => {
                        const next: TourViewMode = tourViewMode === 'overhead' ? 'closeup' : 'overhead';
                        setTourViewMode(next);
                        tourViewModeRef.current = next;
                        if (modeRef.current !== 'orbit') setMode('orbit');
                        camAnimRef.current.active = false;
                        tourCamDetachedRef.current = false;
                        tourFollowCamRef.current = true;
                      }}
                      className="px-2.5 py-1 rounded-xl text-[11px] font-extrabold whitespace-nowrap bg-[#0f172a]/85 text-amber-200 border border-white/15 hover:bg-white/15 flex items-center gap-1 cursor-pointer"
                      title={isEn ? 'Toggle Camera View' : 'تبديل زاوية الكاميرا'}
                    >
                      {tourViewMode === 'overhead' ? (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>{isEn ? 'Overhead' : 'من الأعلى'}</span>
                        </>
                      ) : (
                        <>
                          <Footprints className="w-3.5 h-3.5" />
                          <span>{isEn ? 'Close-up' : 'من قرب'}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleHeroCharacterInTour}
                      className="px-2.5 py-1 rounded-xl text-[11px] font-extrabold whitespace-nowrap bg-[#0f172a]/85 text-white/90 border border-white/15 hover:bg-white/15 cursor-pointer"
                      title={
                        isEn
                          ? 'Switch between Man & Woman without restarting the tour'
                          : 'التبديل بين الرجل والمرأة مع استكمال الجولة'
                      }
                    >
                      {isEn ? 'Change Character' : 'تغيير الشخصية'}
                    </button>
                  </div>
                </div>
              );
            })()
          )}
        </div>
      )}

      {/* Selected Landmark Info Banner (never shown in Tour tab, Gates tab, or during landmark-to-gate walk) */}
      {dockTab !== 'tour' &&
        dockTab !== 'gates' &&
        !gateRouteOrigin &&
        (selectedGate || (selectedLandmark && selectedLandmark.id !== 'exterior-overview')) && (
        <div
          className="absolute left-3 right-3 z-20 flex justify-center pointer-events-none"
          style={{
            top: 'max(12px, var(--app-safe-top, env(safe-area-inset-top, 0px)))',
          }}
        >
          <div
            className="pointer-events-auto w-full max-w-xl max-h-[46vh] overflow-y-auto rounded-2xl border border-white/15 px-3.5 py-2.5 text-white flex items-start justify-between gap-2.5 shadow-2xl"
            style={{ backgroundColor: surfaceHudBg }}
          >
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs sm:text-sm font-extrabold text-amber-300">
                  {selectedGate
                    ? isEn
                      ? `${selectedGate.nameEn} · Gate ${selectedGate.number}`
                      : `${selectedGate.nameAr} · باب رقم ${selectedGate.number}`
                    : isEn
                      ? selectedLandmark!.nameEn
                      : selectedLandmark!.nameAr}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-200 leading-relaxed font-semibold">
                {selectedGate
                  ? isEn
                    ? selectedGate.descriptionEn
                    : selectedGate.descriptionAr
                  : isEn
                    ? selectedLandmark!.descriptionEn
                    : selectedLandmark!.descriptionAr}
              </p>
              {!selectedGate &&
                selectedLandmark &&
                ((isEn ? selectedLandmark.infoSectionsEn : selectedLandmark.infoSectionsAr)?.length ?? 0) > 0 && (
                  <div className="space-y-1 rounded-xl bg-white/6 border border-white/10 px-2.5 py-2">
                    {(isEn ? selectedLandmark.infoSectionsEn! : selectedLandmark.infoSectionsAr!).map((item) => (
                      <div key={item.label} className="text-[11px] sm:text-xs leading-snug text-slate-100">
                        <span className="font-extrabold text-amber-200 me-1">{item.label}</span>
                        <span>{item.text}</span>
                      </div>
                    ))}
                  </div>
                )}
              {selectedLandmark?.ritualNoteAr && (
                <p className="text-[11px] font-bold text-emerald-300 leading-snug">
                  {isEn ? selectedLandmark.ritualNoteEn : selectedLandmark.ritualNoteAr}
                </p>
              )}
              {selectedGate && (
                <div className="pt-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleEnterFromSelectedGate}
                    className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-[11px] flex items-center gap-1.5 cursor-pointer hover:bg-amber-300 transition-colors"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>
                      {isEn
                        ? 'Enter through this gate'
                        : selectedGate.leadsTo === 'masa'
                          ? 'ادخل من الباب إلى المسعى'
                          : 'ادخل من الباب إلى الكعبة'}
                    </span>
                  </button>
                </div>
              )}
              {!selectedGate &&
                selectedLandmark &&
                (selectedLandmark.id === 'safa-marwah' ||
                  selectedLandmark.id === 'safa-mount' ||
                  selectedLandmark.id === 'marwah-mount') && (
                  <div className="pt-1 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleEnterSafaMarwahWalk}
                      className="px-3 py-1.5 rounded-xl bg-emerald-400 text-slate-950 font-extrabold text-[11px] flex items-center gap-1.5 cursor-pointer hover:bg-emerald-300 transition-colors"
                    >
                      <Footprints className="w-3.5 h-3.5" />
                      <span>
                        {isEn ? 'Walk Inside Al-Mas\'a (Safa & Marwah)' : 'تجول مشياً داخل الصفا والمروة'}
                      </span>
                    </button>
                  </div>
                )}
            </div>
            <button
              type="button"
              onClick={() => {
                stopGateRouteTour(false);
                setSelectedGate(null);
                setSelectedLandmark(null);
              }}
              className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              title={isEn ? 'Close' : 'إغلاق'}
              aria-label={isEn ? 'Close info' : 'إغلاق'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Virtual Touch Joystick in First-Person Walk Mode */}
      {mode === 'walk' && (
        <div
          className={`absolute z-20 flex flex-col items-center gap-1.5 ${
            isRTL ? 'right-4' : 'left-4'
          }`}
          style={{
            bottom: dockExpanded ? '210px' : '64px',
            transition: 'bottom 200ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <div
            ref={joystickBaseRef}
            onPointerDown={(e) => {
              e.stopPropagation();
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              updateJoystickFromEvent(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (e.buttons === 0 && e.pointerType === 'mouse') return;
              if (walkStateRef.current.lookPointerId === e.pointerId) return;
              if (Math.abs(walkStateRef.current.joyX) > 0 || Math.abs(walkStateRef.current.joyY) > 0 || e.pressure > 0) {
                updateJoystickFromEvent(e.clientX, e.clientY);
              }
            }}
            onPointerUp={resetJoystick}
            onPointerCancel={resetJoystick}
            className="w-24 h-24 rounded-full border-2 border-white/25 flex items-center justify-center relative touch-none cursor-grab active:cursor-grabbing"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.65)' }}
          >
            <div
              className="w-10 h-10 rounded-full bg-amber-400 shadow-md border-2 border-white pointer-events-none"
              style={{
                transform: `translate3d(${joystickKnob.x}px, ${joystickKnob.y}px, 0)`,
              }}
            />
          </div>
          <span className="text-[10px] font-bold text-white/90 bg-black/55 px-2 py-0.5 rounded-md">
            {isEn ? 'Move · Drag screen to look' : 'تحرك بالدائرة · اسحب الشاشة للنظر'}
          </span>
        </div>
      )}

      {/* Bottom Card: Hajj-Style Control Card during active Umrah Tour, or Explorer Dock otherwise */}
      {dockTab === 'tour' && tourPhase === 'active' ? (
        tourDockVisible &&
        !showTahallulCard &&
        (() => {
          const origin = selectedTourOrigin || TOUR_EXTERIOR_ORIGINS[0];
          const nearestGate = HARAM_GATES.find((g) => g.id === origin.nearestGateId);
          const gateLabel = nearestGate
            ? isEn
              ? `${nearestGate.nameEn} (${nearestGate.number})`
              : `${nearestGate.nameAr} (${nearestGate.number})`
            : '';
          const currentStop = UMRAH_3D_TOUR_STOPS[activeTourIdx] || UMRAH_3D_TOUR_STOPS[0];
          const currentTitle =
            activeTourIdx === 0
              ? isEn
                ? `Stage 1: Ihram at ${gateLabel}`
                : `المرحلة 1: الإحرام أمام ${gateLabel}`
              : activeTourIdx === 1
                ? isEn
                  ? `Stage 2: Enter ${gateLabel}`
                  : `المرحلة 2: الدخول من ${gateLabel}`
                : currentStop.ritualMode === 'marwah-tahallul' && tahallulStage >= 2
                  ? heroCharacter === 'woman' || heroCharacter === 'child_f'
                    ? isEn
                      ? '9. Modest Trimming for Tahallul'
                      : '9. التقصير والتحلل للمرأة'
                    : isEn
                      ? '9. Tahallul (Shaving or Trimming)'
                      : '9. الحلق أو التقصير والتحلل'
                  : isEn
                    ? currentStop.titleEn
                    : currentStop.titleAr;
          const currentInstruction =
            activeTourIdx === 0
              ? isEn
                ? `Starting directly in front of ${gateLabel} (nearest gate to ${origin.nameEn}), reciting Talbiyah before stepping inside Masjid al-Haram.`
                : `الانطلاق مباشرة من أمام ${gateLabel} (الباب المقابل لـ ${origin.nameAr}) مع النية والتلبية استعداداً لدخول المسجد الحرام.`
              : activeTourIdx === 1
                ? isEn
                  ? `Entering through ${gateLabel} with the right foot and walking directly inside toward the Holy Kaaba in the Mataf.`
                  : `الدخول بالقدم اليمنى عبر ${gateLabel} والسير في أروقة المسجد الحرام وصولاً إلى الكعبة المشرفة في صحن المطاف.`
                : isEn
                  ? currentStop.detailEn
                  : currentStop.detailAr;
          const overallProgress =
            ((activeTourIdx + tourProgress) / UMRAH_3D_TOUR_STOPS.length) * 100;
          const umrahCompleted =
            activeTourIdx >= UMRAH_3D_TOUR_STOPS.length - 1 &&
            tourProgress >= 0.99 &&
            !tourPlaying;

          return (
            <div
              className="absolute bottom-0 inset-x-0 z-20 p-2.5 sm:p-3 pointer-events-none"
              style={{
                paddingBottom: 'max(12px, calc(var(--app-safe-bottom, env(safe-area-inset-bottom, 0px)) + 10px))',
              }}
            >
              <div
                ref={qualityMenuRef}
                className="max-w-3xl mx-auto relative pointer-events-auto"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!umrahCompleted || !onCloseRef.current) return;
                  const target = e.target as HTMLElement | null;
                  if (
                    target?.closest(
                      'button, a, input, select, [role="button"], [role="menu"], [role="menuitemradio"]'
                    )
                  ) {
                    return;
                  }
                  e.preventDefault();
                  triggerSafeClose(false);
                }}
              >
                <div className="bg-[#0f172a]/92 border border-white/15 rounded-2xl text-white shadow-2xl">
                {/* Continuous Smooth Progress Bar */}
                <div className="h-1.5 w-full bg-white/10 rounded-t-2xl overflow-hidden">
                  <div
                    ref={progressBarFillRef}
                    className="h-full bg-amber-400 transition-[width] duration-150 ease-linear"
                    style={{ width: `${Math.min(100, Math.max(1, overallProgress))}%` }}
                  />
                </div>

                <div className="px-3.5 py-2 flex items-center justify-between gap-2 border-b border-white/10">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-extrabold text-amber-300 leading-snug">
                      {currentTitle}
                    </span>
                    {liveLapBadge && (
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-[11px] font-extrabold shrink-0">
                        {liveLapBadge.kind === 'tawaf'
                          ? isEn
                            ? `Circuit ${liveLapBadge.lap}/7`
                            : `الشوط ${liveLapBadge.lap}/7`
                          : isEn
                            ? `Lap ${liveLapBadge.lap}/7`
                            : `الشوط ${liveLapBadge.lap}/7`}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setDockExpanded((v) => !v)}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                    aria-label={dockExpanded ? (isEn ? 'Collapse Panel' : 'تصغير البطاقة') : isEn ? 'Expand Panel' : 'توسيع البطاقة'}
                  >
                    {dockExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                  </button>
                </div>

                {dockExpanded && (
                  <div className="p-3 space-y-2.5">
                    {umrahCompleted && (
                      <div className="rounded-xl bg-emerald-600/25 border border-emerald-400/40 px-3 py-2 flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-emerald-200">
                          {isEn
                            ? 'Umrah Tour Completed — May Allah accept your Umrah!'
                            : 'اكتملت جولة العمرة — عمرةٌ مقبولة وسعياً مشكوراً!'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleTourStop(0, true)}
                          className="px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 font-extrabold text-[11px] cursor-pointer shrink-0"
                        >
                          {isEn ? 'Replay' : 'إعادة الجولة'}
                        </button>
                      </div>
                    )}

                    <p className="text-xs leading-relaxed text-slate-200 font-medium">
                      {currentInstruction}
                    </p>

                    {/* Playback & Controls Bar (Single row: Next on right-start in RTL, Prev on left of Play, icon-only controls) */}
                    <div className="flex flex-nowrap items-center justify-between gap-[3px] sm:gap-1.5 pt-0.5">
                      <div className="flex flex-nowrap items-center gap-1 sm:gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={activeTourIdx === 0}
                          onClick={() => handleTourStop(Math.max(0, activeTourIdx - 1), false)}
                          className={`${isRTL ? 'order-3' : 'order-1'} p-1.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 cursor-pointer shrink-0`}
                          title={isEn ? 'Previous Stage' : 'السابق'}
                          aria-label={isEn ? 'Previous Stage' : 'السابق'}
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (umrahCompleted) {
                              handleTourStop(0, true);
                              return;
                            }
                            const next = !tourPlaying;
                            if (next) {
                              if (modeRef.current !== 'orbit') setMode('orbit');
                              camAnimRef.current.active = false;
                              tourCamDetachedRef.current = false;
                              tourFollowCamRef.current = true;
                              setTourDockVisible(false);
                              tourDockVisibleRef.current = false;
                            } else {
                              tourFollowCamRef.current = false;
                              setTourProgress(THREE.MathUtils.clamp(tourProgressRef.current, 0, 1));
                            }
                            setTourPlaying(next);
                            tourPlayingRef.current = next;
                          }}
                          className={`order-2 p-1.5 rounded-xl text-slate-950 cursor-pointer shrink-0 ${
                            tourPlaying ? 'bg-amber-400 hover:bg-amber-300' : 'bg-amber-500 hover:bg-amber-400'
                          }`}
                          title={tourPlaying ? (isEn ? 'Pause' : 'إيقاف') : isEn ? 'Play' : 'تشغيل'}
                          aria-label={tourPlaying ? (isEn ? 'Pause' : 'إيقاف') : isEn ? 'Play' : 'تشغيل'}
                        >
                          {tourPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        </button>

                        <button
                          type="button"
                          disabled={activeTourIdx >= UMRAH_3D_TOUR_STOPS.length - 1}
                          onClick={() =>
                            handleTourStop(Math.min(UMRAH_3D_TOUR_STOPS.length - 1, activeTourIdx + 1), false)
                          }
                          className={`${isRTL ? 'order-1' : 'order-3'} p-1.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 cursor-pointer shrink-0`}
                          title={isEn ? 'Next Stage' : 'التالي'}
                          aria-label={isEn ? 'Next Stage' : 'التالي'}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-nowrap items-center gap-1 sm:gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={activeTourIdx >= UMRAH_3D_TOUR_STOPS.length - 1}
                          onClick={handleSkipTourStage}
                          className="p-1.5 rounded-xl bg-emerald-500/30 hover:bg-emerald-500/50 border border-emerald-400/40 text-emerald-200 disabled:opacity-35 cursor-pointer shrink-0"
                          title={isEn ? 'Skip Stage' : 'تخطي المرحلة'}
                          aria-label={isEn ? 'Skip Stage' : 'تخطي المرحلة'}
                        >
                          <SkipForward className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setTourSpeed((s) => (s === 1 ? 2 : s === 2 ? 4 : 1))}
                          className="px-2 sm:px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-extrabold cursor-pointer shrink-0"
                          title={isEn ? 'Speed: 1x -> 2x -> 4x' : 'السرعة: 1x -> 2x -> 4x'}
                        >
                          {tourSpeed}x
                        </button>

                        <div className="relative shrink-0">
                          {dockExpanded && qualityMenuOpen && (
                            <div
                              role="menu"
                              aria-label={isEn ? 'Performance Mode' : 'وضع الأداء'}
                              className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-30 min-w-[112px] rounded-xl bg-[#0f172a]/96 backdrop-blur-md border border-white/15 p-1 shadow-2xl space-y-0.5"
                            >
                              {QUALITY_PRESET_ORDER.map((preset) => {
                                const active = qualityPreset === preset;
                                const dotClass =
                                  preset === 'auto'
                                    ? 'bg-sky-400'
                                    : preset === 'high'
                                      ? 'bg-amber-400'
                                      : preset === 'balanced'
                                        ? 'bg-slate-200'
                                        : 'bg-emerald-400';
                                return (
                                  <button
                                    key={preset}
                                    type="button"
                                    role="menuitemradio"
                                    aria-checked={active}
                                    onClick={() => {
                                      setQualityPreset(preset);
                                      setQualityMenuOpen(false);
                                    }}
                                    className={`w-full flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg text-[10.5px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                                      active
                                        ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                                        : 'text-slate-200 hover:bg-white/10 border border-transparent'
                                    }`}
                                  >
                                    <span className="flex items-center gap-1.5">
                                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotClass}`} />
                                      <span>{getQualityPresetLabel(preset, isEn)}</span>
                                    </span>
                                    {active && <Check className="w-3 h-3 text-emerald-300 shrink-0" />}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => setQualityMenuOpen((v) => !v)}
                            aria-expanded={qualityMenuOpen}
                            aria-haspopup="menu"
                            className={`p-1.5 rounded-xl cursor-pointer transition-colors shrink-0 ${
                              qualityMenuOpen
                                ? 'bg-white/20 ring-1 ring-white/30 text-white'
                                : qualityPreset === 'eco'
                                  ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                                  : qualityPreset === 'high'
                                    ? 'bg-white/10 hover:bg-white/20 text-amber-300'
                                    : qualityPreset === 'auto'
                                      ? 'bg-white/10 hover:bg-white/20 text-sky-300'
                                      : 'bg-white/10 hover:bg-white/20 text-white'
                            }`}
                            title={`${isEn ? 'Performance' : 'وضع الأداء'}: ${getQualityPresetLabel(qualityPreset, isEn)}`}
                            aria-label={`${isEn ? 'Performance' : 'وضع الأداء'}: ${getQualityPresetLabel(qualityPreset, isEn)}`}
                          >
                            <Gauge className="w-4 h-4" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setLighting((p) => (p === 'day' ? 'sunset' : p === 'sunset' ? 'night' : 'day'))
                          }
                          className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer shrink-0"
                          title={isEn ? 'Toggle Time of Day' : 'تبديل الإضاءة'}
                        >
                          {lighting === 'day' ? (
                            <Sun className="w-4 h-4 text-amber-300" />
                          ) : lighting === 'sunset' ? (
                            <Sunset className="w-4 h-4 text-orange-300" />
                          ) : (
                            <Moon className="w-4 h-4 text-sky-300" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (modeRef.current !== 'orbit') setMode('orbit');
                            camAnimRef.current.active = false;
                            tourCamDetachedRef.current = false;
                            tourFollowCamRef.current = true;
                          }}
                          className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer shrink-0"
                          title={isEn ? 'Refocus Camera' : 'إعادة متابعة الكاميرا'}
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>

                        {onClose && (
                          <button
                            type="button"
                            onClick={onClose}
                            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/15 hover:bg-amber-400 hover:text-slate-950 border border-white/20 text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
                            title={isEn ? 'Return to Hajj & Umrah' : 'العودة إلى صفحة الحج والعمرة'}
                            aria-label={isEn ? 'Return to Hajj & Umrah' : 'العودة إلى صفحة الحج والعمرة'}
                          >
                            <Home className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
                </div>
              </div>
            </div>
          );
        })()
      ) : (
      <div
        className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 w-[96%] max-w-2xl flex flex-col items-center"
        style={{ paddingBottom: 'var(--app-safe-bottom, env(safe-area-inset-bottom, 0px))' }}
      >
        {/* Collapse / Expand Handle */}
        <button
          type="button"
          onClick={() => setDockExpanded((v) => !v)}
          className="px-3.5 py-1 rounded-t-xl border border-b-0 border-white/15 text-[11px] font-extrabold text-white flex items-center gap-1.5 cursor-pointer"
          style={{ backgroundColor: surfaceHudBg }}
        >
          {dockExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          <span>
            {dockExpanded
              ? isEn
                ? 'Hide Controls'
                : 'إخفاء القائمة'
              : tourOnly || dockTab === 'tour'
                ? isEn
                  ? 'Show Tour Controls'
                  : 'إظهار عناصر الجولة'
                : isEn
                  ? 'Show Gates & Landmarks'
                  : 'إظهار الأبواب والمعالم'}
          </span>
        </button>

        {dockExpanded && (
          <div
            className="w-full rounded-2xl border border-white/15 text-white p-2.5 space-y-2 shadow-2xl"
            style={{ backgroundColor: surfaceHudBg }}
          >
            {/* Dock Tabs + Home Return Button (hidden tabs in standalone extracted Umrah Tour view) */}
            {!tourOnly && (
            <div className="flex items-center gap-1.5 bg-white/10 p-1 rounded-xl">
              <div className="grid grid-cols-3 gap-1 flex-1 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    stopGateRouteTour(true);
                    setTourPlaying(false);
                    setTourDockVisible(true);
                    tourDockVisibleRef.current = true;
                    setDockTab('landmarks');
                  }}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                    dockTab === 'landmarks' ? 'bg-amber-400 text-slate-950' : 'text-white/85 hover:bg-white/10'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Landmarks' : 'المعالم'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTourPlaying(false);
                    setTourDockVisible(true);
                    tourDockVisibleRef.current = true;
                    setDockTab('gates');
                  }}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                    dockTab === 'gates' ? 'bg-amber-400 text-slate-950' : 'text-white/85 hover:bg-white/10'
                  }`}
                >
                  <DoorOpen className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Gates' : 'الأبواب'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    stopGateRouteTour(true);
                    setTourPlaying(false);
                    setTourDockVisible(true);
                    tourDockVisibleRef.current = true;
                    setDockTab('settings');
                  }}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                    dockTab === 'settings' ? 'bg-amber-400 text-slate-950' : 'text-white/85 hover:bg-white/10'
                  }`}
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Settings' : 'الإعدادات'}</span>
                </button>
              </div>

              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-8 h-8 rounded-full bg-white/15 hover:bg-amber-400 hover:text-slate-950 border border-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  title={isEn ? 'Return to Hajj & Umrah' : 'العودة إلى صفحة الحج والعمرة'}
                  aria-label={isEn ? 'Return to Hajj & Umrah' : 'العودة إلى صفحة الحج والعمرة'}
                >
                  <Home className="w-4 h-4" />
                </button>
              )}
            </div>
            )}

            {/* Tab 4: Settings & Visual Controls */}
            {dockTab === 'settings' && (
              <div className="space-y-2 py-1">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setMode((m) => (m === 'orbit' ? 'walk' : 'orbit'))}
                    className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      mode === 'walk' ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 hover:bg-white/20 text-white'
                    }`}
                  >
                    <Footprints className="w-4 h-4" />
                    <span>{mode === 'walk' ? (isEn ? 'Walking Mode' : 'وضع المشي') : (isEn ? 'Walk Mode' : 'تجول مشياً')}</span>
                  </button>



                  <button
                    type="button"
                    onClick={() =>
                      setLighting((p) => (p === 'day' ? 'sunset' : p === 'sunset' ? 'night' : 'day'))
                    }
                    className="py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {lighting === 'day' ? (
                      <Sun className="w-4 h-4 text-amber-300" />
                    ) : lighting === 'sunset' ? (
                      <Sunset className="w-4 h-4 text-orange-300" />
                    ) : (
                      <Moon className="w-4 h-4 text-sky-300" />
                    )}
                    <span>
                      {lighting === 'day' ? (isEn ? 'Day Light' : 'إضاءة نهارية') : lighting === 'sunset' ? (isEn ? 'Sunset' : 'غروب') : (isEn ? 'Night' : 'ليلي')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowLabels((v) => !v)}
                    className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
                      showLabels ? 'bg-white/20 text-amber-300' : 'bg-white/10 text-white/60'
                    }`}
                  >
                    <MapPin className="w-4 h-4" />
                    <span>{showLabels ? (isEn ? 'Labels ON' : 'المسميات ظاهرة') : (isEn ? 'Labels OFF' : 'المسميات مخفية')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGate(null);
                      setRoofCutaway(0);
                      setTourPlaying(false);
                      setMode('orbit');
                      handleSelectLandmark(HARAM_LANDMARKS[0]);
                    }}
                    className="col-span-2 sm:col-span-3 py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{isEn ? 'Reset View' : 'إعادة ضبط العرض'}</span>
                  </button>
                </div>

                {/* Graphics Quality & Battery / Thermal Mode */}
                <div className="pt-1 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-200">
                    <Gauge className="w-3.5 h-3.5 text-emerald-300" />
                    <span>{isEn ? '3D Performance' : 'أداء المجسم والحرارة'}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {QUALITY_PRESET_ORDER.map((preset) => {
                      const active = qualityPreset === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setQualityPreset(preset)}
                          className={`px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold cursor-pointer transition-colors ${
                            active
                              ? 'bg-emerald-400 text-slate-950'
                              : 'bg-white/10 hover:bg-white/20 text-white/85'
                          }`}
                        >
                          {getQualityPresetLabel(preset, isEn)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Tab 1: Landmarks Quick Strip */}
            {dockTab === 'landmarks' && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-0.5">
                  {HARAM_LANDMARKS.map((lm) => {
                    const isSel = selectedLandmark?.id === lm.id;
                    return (
                      <button
                        key={lm.id}
                        type="button"
                        onClick={() => handleSelectLandmark(lm)}
                        className={`px-3 py-1.5 rounded-xl text-[11.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
                          isSel
                            ? 'bg-amber-400 text-slate-950 border-amber-300 font-extrabold'
                            : 'bg-white/10 text-white border-white/10 hover:bg-white/20'
                        }`}
                      >
                        {isEn ? lm.nameEn : lm.nameAr}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10.5px] text-slate-300 text-center">
                  {mode === 'orbit'
                    ? isEn
                      ? '1 finger: Rotate 360° · 2 fingers: Pinch zoom & pan · Tap any gate'
                      : 'إصبع واحد: تدوير 360° · إصبعان: تقريب وتبعيد وتحريك · اضغط على أي باب للدخول'
                    : isEn
                      ? 'Joystick: Walk inside/outside · Drag screen: Look around'
                      : 'الدائرة: مشي داخل وخارج الحرم · اسحب الشاشة للالتفات حولك'}
                </p>
              </div>
            )}

            {/* Tab 2: Categorized All Haram Gates */}
            {dockTab === 'gates' && (
              <div className="space-y-2">
                {/* Direction Filter */}
                <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
                  {directionLabels.map((d) => {
                    const active = gateFilter === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setGateFilter(d.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                          active ? 'bg-emerald-500 text-slate-950 font-extrabold' : 'bg-white/10 text-slate-200 hover:bg-white/20'
                        }`}
                      >
                        {isEn ? d.en : d.ar}
                      </button>
                    );
                  })}
                </div>

                {/* Matching Gates Horizontal Scroll */}
                <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-0.5">
                  {filteredGates.length === 0 ? (
                    <span className="text-xs text-slate-300 px-2 py-1">
                      {isEn ? 'No gates match your search' : 'لا توجد أبواب مطابقة للبحث'}
                    </span>
                  ) : (
                    filteredGates.map((gate) => {
                      const isSel = selectedGate?.id === gate.id;
                      return (
                        <button
                          key={gate.id}
                          type="button"
                          onClick={() => handleSelectGate(gate, false)}
                          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer border flex items-center gap-1.5 ${
                            isSel
                              ? 'bg-amber-400 text-slate-950 border-amber-300 font-extrabold'
                              : gate.isMajor
                                ? 'bg-amber-500/20 text-amber-200 border-amber-400/35 hover:bg-amber-500/30'
                                : 'bg-white/10 text-white border-white/10 hover:bg-white/20'
                          }`}
                        >
                          <span className="font-mono text-[10px] opacity-85">#{gate.number}</span>
                          <span>{isEn ? gate.nameEn : gate.nameAr}</span>
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Surrounding Exterior Landmarks — appears below selected gate to walk from landmark to gate */}
                {selectedGate && (
                  <div className="pt-1.5 border-t border-white/10 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[10.5px]">
                      <span className="font-extrabold text-emerald-300">
                        {isEn
                          ? `Walk to ${selectedGate.nameEn} from a surrounding landmark:`
                          : `اختر معلماً محيطاً للانطلاق منه إلى ${selectedGate.nameAr}:`}
                      </span>
                      {gateRouteOrigin && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (gateRouteFinished) {
                                handleStartGateRouteFromLandmark(selectedGate, gateRouteOrigin);
                                return;
                              }
                              const next = !gateRoutePlaying;
                              if (next) {
                                if (modeRef.current !== 'orbit') setMode('orbit');
                                camAnimRef.current.active = false;
                                tourCamDetachedRef.current = false;
                                tourFollowCamRef.current = true;
                                setDockExpanded(false);
                              } else {
                                tourFollowCamRef.current = false;
                              }
                              gateRoutePlayingRef.current = next;
                              setGateRoutePlaying(next);
                            }}
                            className={`px-2 py-0.5 rounded-md font-extrabold text-[10px] flex items-center gap-1 cursor-pointer ${
                              gateRoutePlaying
                                ? 'bg-emerald-400 text-slate-950'
                                : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                            }`}
                          >
                            {gateRouteFinished ? (
                              <RotateCcw className="w-3 h-3" />
                            ) : gateRoutePlaying ? (
                              <Pause className="w-3 h-3" />
                            ) : (
                              <Play className="w-3 h-3" />
                            )}
                            <span>
                              {gateRouteFinished
                                ? isEn
                                  ? 'Replay'
                                  : 'إعادة'
                                : gateRoutePlaying
                                  ? isEn
                                    ? 'Pause'
                                    : 'إيقاف'
                                  : isEn
                                    ? 'Resume'
                                    : 'متابعة'}
                            </span>
                          </button>
                          <span className="px-2 py-0.5 rounded-md bg-emerald-400/20 text-emerald-200 font-bold text-[10px]">
                            {gateRouteFinished
                              ? isEn
                                ? 'Arrived'
                                : 'تم الوصول للباب'
                              : `${Math.round(gateRouteProgress * 100)}%`}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-0.5">
                      {TOUR_EXTERIOR_ORIGINS.map((origin) => {
                        const isSelOrigin = gateRouteOrigin?.landmarkId === origin.landmarkId;
                        return (
                          <button
                            key={origin.landmarkId}
                            type="button"
                            onClick={() => handleStartGateRouteFromLandmark(selectedGate, origin)}
                            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-colors flex items-center gap-1.5 ${
                              isSelOrigin
                                ? 'bg-emerald-400 text-slate-950 border-emerald-300 font-extrabold'
                                : 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30 hover:bg-emerald-500/30'
                            }`}
                          >
                            <Route className="w-3 h-3 shrink-0" />
                            <span>{isEn ? origin.nameEn : origin.nameAr}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Choose Exterior Landmark before active Umrah 3D Tour */}
            {dockTab === 'tour' && tourPhase === 'choose-landmark' && (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-0.5 flex-1 min-w-0">
                  {TOUR_EXTERIOR_ORIGINS.map((origin) => {
                    const gate = HARAM_GATES.find((g) => g.id === origin.nearestGateId);
                    return (
                      <button
                        key={origin.landmarkId}
                        type="button"
                        onClick={() => handleSelectTourExteriorLandmark(origin)}
                        className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-amber-400 hover:text-slate-950 border border-white/15 hover:border-amber-300 text-start transition-colors shrink-0 cursor-pointer group"
                      >
                        <div className="text-[11.5px] font-extrabold whitespace-nowrap">
                          {isEn ? origin.nameEn : origin.nameAr}
                        </div>
                        {gate && (
                          <div className="text-[10px] text-amber-300 group-hover:text-slate-900 font-bold whitespace-nowrap">
                            {isEn
                              ? `Nearest: ${gate.nameEn} (${gate.number})`
                              : `أقرب باب: ${gate.nameAr} (${gate.number})`}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
                {tourOnly && onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-8 h-8 rounded-full bg-white/15 hover:bg-amber-400 hover:text-slate-950 border border-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                    title={isEn ? 'Return to Hajj & Umrah' : 'العودة إلى صفحة الحج والعمرة'}
                    aria-label={isEn ? 'Return to Hajj & Umrah' : 'العودة إلى صفحة الحج والعمرة'}
                  >
                    <Home className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
      )}
      </>
      )}
    </div>
  );
};

export default MasjidHaram3DViewer;
