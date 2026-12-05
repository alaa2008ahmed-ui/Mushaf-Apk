import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  Home,
  Moon,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sun,
  Sunset,
  User,
  X,
  Gauge,
  Check,
} from 'lucide-react';
import { registerBackInterceptor } from '../../hooks/useBackButton';
import { Calculator3DStyles } from '../../utils/styles/calculator3DStyles';
import { useLanguage } from '../../context/LanguageContext';
import {
  getHajjTourSteps,
  HAJJ_TYPE_OPTIONS,
  HajjTourStep,
  HajjType,
  JamaratPillarId,
  MASHAIR_SITES,
  MasharSiteId,
  MASHAR_SUPPLICATIONS,
} from '../../data/worshipAndHistory/hajj3DTourData';
import {
  BARBER_CENTER_X,
  buildMasjidHaramScene,
  FootwearStyle,
  getMasaGroundHeightAt,
  HaramSceneHandles,
  HeroCharacterType,
  HeroHairStyle,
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
import { HARAM_DIMENSIONS } from '../../data/worshipAndHistory/masjidHaram3DData';
import {
  buildHajjMashairScenes,
  MASHAIR_SITE_COORDS,
  MashairOutsideId,
  MashairSceneHandles,
} from '../../utils/worship/hajjMashair3DScenes';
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

export interface Hajj3DTourViewerProps {
  s3d: Calculator3DStyles;
  onClose?: () => void;
}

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

// Sa'i speed curve identical to Umrah Tour (brisk Harwalah in flat green zone z in [12.5, 37.5])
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
  if (clamped < tStart) return (clamped / tStart) * uStart;
  if (clamped <= tEnd) return uStart + ((clamped - tStart) / (tEnd - tStart)) * (uEnd - uStart);
  return uEnd + ((clamped - tEnd) / (1 - tEnd)) * (1 - uEnd);
};

const lerpAngle = (a: number, b: number, t: number): number => {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * THREE.MathUtils.clamp(t, 0, 1);
};

const PILLAR_Z: Record<JamaratPillarId, number> = {
  sughra: 48,
  wusta: 0,
  aqabah: -48,
};

const sampleWaypoints = (
  waypoints: ReadonlyArray<[number, number, number]>,
  t: number,
  out: THREE.Vector3
): THREE.Vector3 => {
  if (waypoints.length === 0) return out.set(0, 0, 0);
  if (waypoints.length === 1) return out.set(waypoints[0][0], waypoints[0][1], waypoints[0][2]);
  const clamped = THREE.MathUtils.clamp(t, 0, 1);
  let totalLen = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    totalLen += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  if (totalLen < 1e-4) {
    const last = waypoints[waypoints.length - 1];
    return out.set(last[0], last[1], last[2]);
  }
  let targetDist = clamped * totalLen;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const segLen = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (targetDist <= segLen || i === waypoints.length - 2) {
      const u = segLen > 1e-4 ? THREE.MathUtils.clamp(targetDist / segLen, 0, 1) : 1;
      return out.set(
        THREE.MathUtils.lerp(a[0], b[0], u),
        THREE.MathUtils.lerp(a[1], b[1], u),
        THREE.MathUtils.lerp(a[2], b[2], u)
      );
    }
    targetDist -= segLen;
  }
  const last = waypoints[waypoints.length - 1];
  return out.set(last[0], last[1], last[2]);
};

// Collision-free path from outside King Abdulaziz Gate (#1 at x=-10, z=63) directly to Black Stone (9.62, 0.22, 9.62)
const GATE1_TO_BLACK_STONE_WAYPOINTS: ReadonlyArray<[number, number, number]> = [
  [-10, 0.22, 70],
  [-9.5, 0.22, 58],
  [-6.0, 0.22, 38],
  [2.0, 0.22, 22.5],
  [7.4, 0.22, 13.8],
  [9.62, 0.22, 9.62],
];

// Smooth exit from 7th Tawaf circuit behind Maqam Ibrahim
const TAWAF_TO_MAQAM_WAYPOINTS: ReadonlyArray<[number, number, number]> = [
  [15.77, 0.20, 15.77],
  [23.2, 0.22, 13.5],
  [27.2, 0.22, 6.2],
  [28.0, 0.22, -1.46],
];

// Smooth path from SE Mataf / Zamzam station up onto Mount Safa summit
const ZAMZAM_TO_SAFA_CURVE = new THREE.CatmullRomCurve3(
  [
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
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z))
);
const _safaCurveTan = new THREE.Vector3();

const _heroPos = new THREE.Vector3();
const _heroNext = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();
const _camSafeGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _camOffsetVec = new THREE.Vector3();
const _heroFocusVec = new THREE.Vector3();
const _projVec = new THREE.Vector3();

interface OverheadDuaState {
  key: string;
  badgeAr: string;
  badgeEn: string;
  textAr: string;
  textEn?: string;
  tone: 'gold' | 'emerald';
}

const CHARACTER_CHOICES: Array<{
  id: HeroCharacterType;
  labelAr: string;
  labelEn: string;
}> = [
  { id: 'man', labelAr: 'رجل', labelEn: 'Man' },
  { id: 'woman', labelAr: 'امرأة', labelEn: 'Woman' },
];

const PILLAR_LABELS: Record<JamaratPillarId, { ar: string; en: string }> = {
  sughra: { ar: 'الجمرة الصغرى', en: 'Small Jamrah (Sughra)' },
  wusta: { ar: 'الجمرة الوسطى', en: 'Middle Jamrah (Wusta)' },
  aqabah: { ar: 'جمرة العقبة الكبرى', en: 'Grand Jamrah (Aqabah)' },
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

export const Hajj3DTourViewer: React.FC<Hajj3DTourViewerProps> = ({ s3d, onClose }) => {
  const { language, isRTL } = useLanguage();
  const isEn = language === 'en';

  // Direct 3D Tour View: opens straight onto the 3D scene with Hajj type choice overlay
  const [tourPhase, setTourPhase] = useState<'choose-type' | 'active'>('choose-type');
  const [hajjType, setHajjType] = useState<HajjType>('tamattu');
  const [advancedSai, setAdvancedSai] = useState<boolean>(true);
  const [heroChar, setHeroChar] = useState<HeroCharacterType>('man');

  const steps = useMemo(
    () => getHajjTourSteps(hajjType, advancedSai),
    [hajjType, advancedSai]
  );

  const [stepIdx, setStepIdx] = useState<number>(0);
  const currentStep: HajjTourStep = steps[Math.min(stepIdx, Math.max(0, steps.length - 1))];

  const [playing, setPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<1 | 2 | 4>(1);
  const [viewMode, setViewMode] = useState<'closeup' | 'overhead'>('closeup');
  const [lighting, setLighting] = useState<LightingPreset>('day');
  const [qualityPreset, setQualityPreset] = useState<GraphicsQualityPreset>(() =>
    getStoredQualityPreset()
  );
  const [qualityMenuOpen, setQualityMenuOpen] = useState<boolean>(false);
  const qualityMenuRef = useRef<HTMLDivElement | null>(null);
  const [hudVisible, setHudVisible] = useState<boolean>(false);
  const [dockExpanded, setDockExpanded] = useState<boolean>(true);
  const [showDuaModal, setShowDuaModal] = useState<boolean>(false);
  const [sceneReady, setSceneReady] = useState<boolean>(false);
  const [webglError, setWebglError] = useState<boolean>(false);
  const [stepProgress, setStepProgress] = useState<number>(0);
  const [tourCompleted, setTourCompleted] = useState<boolean>(false);
  const [showCompletionCard, setShowCompletionCard] = useState<boolean>(false);
  const [showHalqTahallulCard, setShowHalqTahallulCard] = useState<boolean>(false);

  // Interactive & live ritual HUD state
  const [pebblesCollected, setPebblesCollected] = useState<number>(0);
  const [jamaratCounts, setJamaratCounts] = useState<Record<JamaratPillarId, number>>({
    sughra: 0,
    wusta: 0,
    aqabah: 0,
  });
  const [activePillarIdx, setActivePillarIdx] = useState<number>(0);
  const [standingDuaAfterStoning, setStandingDuaAfterStoning] = useState<boolean>(false);
  const [hadyCompleted, setHadyCompleted] = useState<boolean>(false);
  const [takbeerFlash, setTakbeerFlash] = useState<string | null>(null);
  const [liveHaramLap, setLiveHaramLap] = useState<number>(1);
  const [showTakbirPill, setShowTakbirPill] = useState<boolean>(false);
  const [overheadDua, setOverheadDua] = useState<OverheadDuaState | null>(null);

  // Refs for 60fps WebGL loop (zero jitter, velocity feed-forward camera tracking)
  const mountRef = useRef<HTMLDivElement | null>(null);
  const haramRef = useRef<HaramSceneHandles | null>(null);
  const mashairRef = useRef<MashairSceneHandles | null>(null);
  const ensureMashairRef = useRef<(() => MashairSceneHandles | null) | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const takbirBadgeRef = useRef<HTMLDivElement | null>(null);
  const heroDuaRef = useRef<HTMLDivElement | null>(null);
  const blackFadeOverlayRef = useRef<HTMLDivElement | null>(null);
  const progressBarFillRef = useRef<HTMLDivElement | null>(null);
  const prewarmShadersRef = useRef<(() => void) | null>(null);

  const stepRef = useRef<HajjTourStep>(currentStep);
  const stepIdxRef = useRef<number>(stepIdx);
  const stepsLenRef = useRef<number>(steps.length);
  const hajjTypeRef = useRef<HajjType>(hajjType);
  const tourPhaseRef = useRef<'choose-type' | 'active'>(tourPhase);
  const playingRef = useRef<boolean>(playing);
  const hudVisibleRef = useRef<boolean>(hudVisible);
  const tourCompletedRef = useRef<boolean>(tourCompleted);
  const showCompletionCardRef = useRef<boolean>(showCompletionCard);
  const showDuaModalRef = useRef<boolean>(showDuaModal);
  const speedRef = useRef<1 | 2 | 4>(speed);
  const viewModeRef = useRef<'closeup' | 'overhead'>(viewMode);
  const lightingRef = useRef<LightingPreset>(lighting);
  const heroCharRef = useRef<HeroCharacterType>(heroChar);
  const activePillarIdxRef = useRef<number>(activePillarIdx);
  const activePillarRef = useRef<JamaratPillarId>('aqabah');
  const standingDuaRef = useRef<boolean>(false);
  const camDetachedRef = useRef<boolean>(false);
  const stepElapsedRef = useRef<number>(0);
  const takbeerTimerRef = useRef<number | null>(null);
  const lastHaramLapRef = useRef<number>(1);
  const prevSiteRef = useRef<MasharSiteId | null>(null);
  const snapCamNextFrameRef = useRef<boolean>(true);
  const isEnRef = useRef<boolean>(isEn);
  const handlePickPebblesRef = useRef<() => void>(() => {});
  const handleThrowPebbleRef = useRef<() => void>(() => {});
  const showTakbeerBannerRef = useRef<(msg: string) => void>(() => {});
  const lastOverheadDuaKeyRef = useRef<string>('');
  const activeOverheadDuaRef = useRef<boolean>(false);
  const qualityPresetRef = useRef<GraphicsQualityPreset>(qualityPreset);
  const applyQualityPresetRef = useRef<((preset: GraphicsQualityPreset) => void) | null>(null);
  const bumpActivityRef = useRef<(() => void) | null>(null);

  // Zero-lag velocity feed-forward tracker matching MasjidHaram3DViewer
  const followTrackRef = useRef<{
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

  // Auto-playback ritual event guards per step (avoid duplicate triggers across frames)
  const autoPebbleStateRef = useRef<{ stepId: string; lastCountByPillar: Record<string, number> }>({
    stepId: '',
    lastCountByPillar: {},
  });
  const autoMuzdalifahPickedRef = useRef<string>('');
  const autoHadyConfirmedRef = useRef<string>('');
  const autoMaqamToastRef = useRef<string>('');
  const autoZamzamToastRef = useRef<string>('');
  const autoJamaratDuaToastRef = useRef<string>('');
  const autoJamaratMoveToastRef = useRef<string>('');
  const cameFromBlackFadeRef = useRef<boolean>(false);
  const smoothGoToStepRef = useRef<(targetIdx: number) => void>(() => {});
  const stepsArrayRef = useRef<HajjTourStep[]>(steps);
  const lastUiSyncRef = useRef<number>(0);
  const lastTakbirShownRef = useRef<boolean>(false);
  const lastHalqCardRef = useRef<boolean>(false);

  const activePillar: JamaratPillarId = useMemo(() => {
    const list = currentStep.jamaratPillars;
    if (!list || list.length === 0) return 'aqabah';
    return list[Math.min(activePillarIdx, list.length - 1)];
  }, [currentStep, activePillarIdx]);

  useEffect(() => {
    stepRef.current = currentStep;
    stepIdxRef.current = stepIdx;
    stepsLenRef.current = steps.length;
    stepsArrayRef.current = steps;
    hajjTypeRef.current = hajjType;
    activePillarIdxRef.current = activePillarIdx;
    activePillarRef.current = activePillar;
  }, [currentStep, stepIdx, steps, hajjType, activePillarIdx, activePillar]);

  useEffect(() => {
    tourPhaseRef.current = tourPhase;
  }, [tourPhase]);

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  useEffect(() => {
    hudVisibleRef.current = hudVisible;
  }, [hudVisible]);

  useEffect(() => {
    tourCompletedRef.current = tourCompleted;
  }, [tourCompleted]);

  useEffect(() => {
    showCompletionCardRef.current = showCompletionCard;
  }, [showCompletionCard]);

  useEffect(() => {
    showDuaModalRef.current = showDuaModal;
  }, [showDuaModal]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    viewModeRef.current = viewMode;
    followTrackRef.current.active = false;
    const haram = haramRef.current;
    if (haram && stepRef.current.site === 'haram') {
      if (
        stepRef.current.ritualKind === 'haram_sai' ||
        stepRef.current.ritualKind === 'haram_safa_approach'
      ) {
        haram.setRoofCutaway(viewMode === 'overhead' ? 2 : 0);
      } else if (!stepRef.current.ritualKind.includes('tawaf')) {
        haram.setRoofCutaway(viewMode === 'overhead' ? 1 : 0);
      }
    }
  }, [viewMode]);

  useEffect(() => {
    lightingRef.current = lighting;
  }, [lighting]);

  useEffect(() => {
    heroCharRef.current = heroChar;
  }, [heroChar]);

  useEffect(() => {
    standingDuaRef.current = standingDuaAfterStoning;
  }, [standingDuaAfterStoning]);

  useEffect(() => {
    qualityPresetRef.current = qualityPreset;
    setStoredQualityPreset(qualityPreset);
    setTextureResolutionScale(getAdaptiveTextureScale(qualityPreset));
    applyQualityPresetRef.current?.(qualityPreset);
  }, [qualityPreset]);

  useEffect(() => {
    bumpActivityRef.current?.();
  }, [
    tourPhase,
    playing,
    stepIdx,
    lighting,
    viewMode,
    hudVisible,
    activePillarIdx,
    pebblesCollected,
    hadyCompleted,
    showDuaModal,
    qualityPreset,
  ]);

  useEffect(() => {
    if (!hudVisible || !dockExpanded) {
      setQualityMenuOpen(false);
    }
  }, [hudVisible, dockExpanded]);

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

  // Back button / Escape handling
  useEffect(() => {
    const unregister = registerBackInterceptor(() => {
      if (showDuaModal) {
        setShowDuaModal(false);
        return true;
      }
      if (tourPhase === 'active') {
        cameFromBlackFadeRef.current = false;
        if (blackFadeOverlayRef.current) {
          blackFadeOverlayRef.current.style.opacity = '0';
          blackFadeOverlayRef.current.style.display = 'none';
        }
        playingRef.current = false;
        setPlaying(false);
        setHudVisible(false);
        hudVisibleRef.current = false;
        setStepIdx(0);
        stepElapsedRef.current = 0;
        setStepProgress(0);
        tourPhaseRef.current = 'choose-type';
        setTourPhase('choose-type');
        return true;
      }
      onClose?.();
      return Boolean(onClose);
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showDuaModal) setShowDuaModal(false);
        else if (tourPhase === 'active') {
          cameFromBlackFadeRef.current = false;
          if (blackFadeOverlayRef.current) {
            blackFadeOverlayRef.current.style.opacity = '0';
            blackFadeOverlayRef.current.style.display = 'none';
          }
          playingRef.current = false;
          setPlaying(false);
          setHudVisible(false);
          hudVisibleRef.current = false;
          setStepIdx(0);
          stepElapsedRef.current = 0;
          setStepProgress(0);
          tourPhaseRef.current = 'choose-type';
          setTourPhase('choose-type');
        } else onClose?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      unregister?.();
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, tourPhase, showDuaModal]);

  const showTakbeerBanner = useCallback((msg: string) => {
    setTakbeerFlash(msg);
    if (takbeerTimerRef.current) window.clearTimeout(takbeerTimerRef.current);
    takbeerTimerRef.current = window.setTimeout(() => {
      setTakbeerFlash(null);
    }, 1500);
  }, []);

  const syncSceneVisibilityAndLighting = useCallback(
    (step: HajjTourStep, lightPreset: LightingPreset, siteChanged: boolean) => {
      const haram = haramRef.current;
      const scene = sceneRef.current;
      if (!haram || !scene) return;
      let mashair = mashairRef.current;

      if (siteChanged) {
        camDetachedRef.current = false;
        followTrackRef.current.active = false;
        snapCamNextFrameRef.current = true;
      }

      if (step.site === 'haram') {
        haram.root.visible = true;
        mashair?.setActiveSite(null);
        haram.applyLighting(lightPreset, scene);
        haram.showPathForGate(null);
        haram.setLandmarkToGatePath(null);
        haram.setZamzamToSafaPath(false);
        if (step.ritualKind === 'haram_sai' || step.ritualKind === 'haram_safa_approach') {
          haram.setRoofCutaway(viewModeRef.current === 'overhead' ? 2 : 0);
          haram.setRitualOverlay('none');
        } else if (
          step.ritualKind === 'haram_tawaf_umrah' ||
          step.ritualKind === 'haram_tawaf_qudum' ||
          step.ritualKind === 'haram_tawaf_ifadah' ||
          step.ritualKind === 'haram_tawaf_wada'
        ) {
          haram.setRoofCutaway(0);
          haram.setRitualOverlay('none');
        } else {
          haram.setRoofCutaway(viewModeRef.current === 'overhead' ? 1 : 0);
          haram.setRitualOverlay('none');
        }
      } else {
        haram.root.visible = false;
        if (!mashair) {
          mashair = ensureMashairRef.current?.() ?? null;
        }
        if (!mashair) return;
        const outsideSite = step.site as MashairOutsideId;
        mashair.setActiveSite(outsideSite);
        mashair.applyLighting(lightPreset, scene, outsideSite);
        if (siteChanged) {
          prewarmShadersRef.current?.();
        }
      }
    },
    []
  );

  // Sync step transitions -> lighting, counters, scene visibility
  useEffect(() => {
    stepElapsedRef.current = 0;
    setStepProgress(0);
    setTourCompleted(false);
    setShowCompletionCard(false);
    setActivePillarIdx(0);
    activePillarIdxRef.current = 0;
    setStandingDuaAfterStoning(false);
    setJamaratCounts({ sughra: 0, wusta: 0, aqabah: 0 });
    mashairRef.current?.resetJamaratPebbles();
    setHadyCompleted(false);
    lastHaramLapRef.current = 1;
    setLiveHaramLap(1);
    lastOverheadDuaKeyRef.current = '';
    activeOverheadDuaRef.current = false;
    setOverheadDua(null);
    autoPebbleStateRef.current = { stepId: currentStep.id, lastCountByPillar: {} };
    autoMuzdalifahPickedRef.current = '';
    autoHadyConfirmedRef.current = '';
    autoMaqamToastRef.current = '';
    autoZamzamToastRef.current = '';
    autoJamaratDuaToastRef.current = '';
    autoJamaratMoveToastRef.current = '';

    const siteChanged = prevSiteRef.current !== null && prevSiteRef.current !== currentStep.site;
    prevSiteRef.current = currentStep.site;

    setLighting(currentStep.recommendedLighting);
    lightingRef.current = currentStep.recommendedLighting;
    syncSceneVisibilityAndLighting(currentStep, currentStep.recommendedLighting, siteChanged);
  }, [tourPhase, stepIdx, hajjType, currentStep, syncSceneVisibilityAndLighting]);

  const smoothGoToStep = useCallback(
    (rawTargetIdx: number, resumePlay?: boolean) => {
      const targetIdx = Math.max(0, Math.min(stepsArrayRef.current.length - 1, rawTargetIdx));
      const cur = stepRef.current;
      const next = stepsArrayRef.current[targetIdx];
      if (!next) return;

      const curFrac = stepElapsedRef.current / Math.max(1, cur.durationSec);
      const isNearMaqamExit =
        cameraRef.current !== null &&
        cameraRef.current.position.x > 0 &&
        cameraRef.current.position.z > -8;
      const isBlackFadeToTarwiyah =
        cur.ritualKind === 'haram_tahallul_umrah' &&
        next.ritualKind === 'makkah_reihram' &&
        curFrac >= 0.88;
      const isSeamlessAdjacent =
        targetIdx === stepIdxRef.current + 1 &&
        ((cur.ritualKind === 'miqat' &&
          (next.ritualKind === 'haram_tawaf_umrah' || next.ritualKind === 'haram_tawaf_qudum')) ||
          (cur.ritualKind.includes('tawaf') &&
            next.ritualKind === 'haram_maqam' &&
            (curFrac >= 0.94 || isNearMaqamExit)) ||
          (cur.ritualKind === 'haram_maqam' &&
            next.ritualKind === 'haram_zamzam' &&
            curFrac >= 0.92) ||
          (cur.ritualKind === 'haram_zamzam' &&
            next.ritualKind === 'haram_safa_approach' &&
            curFrac >= 0.42) ||
          (cur.ritualKind === 'haram_safa_approach' &&
            next.ritualKind === 'haram_sai' &&
            curFrac >= 0.90) ||
          isBlackFadeToTarwiyah);

      if (isSeamlessAdjacent) {
        cameFromBlackFadeRef.current = isBlackFadeToTarwiyah;
        camDetachedRef.current = false;
        followTrackRef.current.active = false;
        if (isBlackFadeToTarwiyah) {
          snapCamNextFrameRef.current = true;
        } else if (blackFadeOverlayRef.current) {
          blackFadeOverlayRef.current.style.opacity = '0';
          blackFadeOverlayRef.current.style.display = 'none';
        }
        stepElapsedRef.current = 0;
        setStepProgress(0);
        stepIdxRef.current = targetIdx;
        stepRef.current = next;
        setStepIdx(targetIdx);
        if (resumePlay !== undefined) {
          setPlaying(resumePlay);
          playingRef.current = resumePlay;
        }
        return;
      }

      cameFromBlackFadeRef.current = false;
      if (blackFadeOverlayRef.current) {
        blackFadeOverlayRef.current.style.opacity = '0';
        blackFadeOverlayRef.current.style.display = 'none';
      }
      camDetachedRef.current = false;
      followTrackRef.current.active = false;
      snapCamNextFrameRef.current = true;
      stepElapsedRef.current = 0;
      setStepProgress(0);
      stepIdxRef.current = targetIdx;
      stepRef.current = next;
      const siteChanged = prevSiteRef.current !== null && prevSiteRef.current !== next.site;
      if (siteChanged) {
        prevSiteRef.current = next.site;
        setLighting(next.recommendedLighting);
        lightingRef.current = next.recommendedLighting;
        syncSceneVisibilityAndLighting(next, next.recommendedLighting, true);
      }
      setStepIdx(targetIdx);
      if (resumePlay !== undefined) {
        setPlaying(resumePlay);
        playingRef.current = resumePlay;
      }
    },
    [syncSceneVisibilityAndLighting]
  );

  useEffect(() => {
    smoothGoToStepRef.current = (idx: number) => smoothGoToStep(idx);
  }, [smoothGoToStep]);

  // Sync manual lighting changes
  useEffect(() => {
    const scene = sceneRef.current;
    const haram = haramRef.current;
    if (!scene || !haram) return;
    if (currentStep.site === 'haram') {
      haram.applyLighting(lighting, scene);
    } else {
      const mashair = mashairRef.current;
      mashair?.applyLighting(lighting, scene, currentStep.site as MashairOutsideId);
    }
  }, [lighting, currentStep.site]);

  const handlePickPebbles = useCallback(() => {
    mashairRef.current?.triggerPickPebbles();
    setPebblesCollected((prev) => Math.min(70, prev + 7));
    showTakbeerBanner(
      isEn ? 'Picked 7 clean pebbles from Muzdalifah' : 'تم التقاط 7 حصيات من مزدلفة'
    );
  }, [isEn, showTakbeerBanner]);

  const handleThrowPebble = useCallback(() => {
    if (currentStep.site !== 'jamarat') return;
    const pillars = currentStep.jamaratPillars || ['aqabah'];
    const targetPillar = pillars[Math.min(activePillarIdxRef.current, pillars.length - 1)];
    const curCount = jamaratCounts[targetPillar] || 0;

    if (curCount >= 7) {
      if (activePillarIdxRef.current < pillars.length - 1) {
        setStandingDuaAfterStoning(false);
        setActivePillarIdx((i) => i + 1);
      }
      return;
    }

    mashairRef.current?.triggerPebbleThrow(targetPillar);
    const nextCount = curCount + 1;
    autoPebbleStateRef.current.lastCountByPillar[targetPillar] = Math.max(
      autoPebbleStateRef.current.lastCountByPillar[targetPillar] || 0,
      nextCount
    );
    setJamaratCounts((prev) => ({ ...prev, [targetPillar]: nextCount }));
    showTakbeerBanner(
      isEn
        ? `Allahu Akbar! Pebble ${nextCount} / 7 (${PILLAR_LABELS[targetPillar].en})`
        : `الله أكبر! رمي الحصاة ${nextCount} / 7 (${PILLAR_LABELS[targetPillar].ar})`
    );

    if (nextCount === 7) {
      if (targetPillar === 'sughra' || targetPillar === 'wusta') {
        setStandingDuaAfterStoning(true);
      } else {
        setStandingDuaAfterStoning(false);
      }
    }
  }, [currentStep, isEn, jamaratCounts, showTakbeerBanner]);

  useEffect(() => {
    isEnRef.current = isEn;
    handlePickPebblesRef.current = handlePickPebbles;
    handleThrowPebbleRef.current = handleThrowPebble;
    showTakbeerBannerRef.current = showTakbeerBanner;
  }, [isEn, handlePickPebbles, handleThrowPebble, showTakbeerBanner]);

  const jamaratStepIndices = useMemo(
    () =>
      steps
        .map((s, idx) => (s.site === 'jamarat' ? idx : -1))
        .filter((idx) => idx >= 0),
    [steps]
  );

  const handleQuickJumpSite = useCallback(
    (siteId: MasharSiteId) => {
      if (siteId === 'jamarat' && stepRef.current.site === 'jamarat' && jamaratStepIndices.length > 1) {
        const curPos = jamaratStepIndices.indexOf(stepIdxRef.current);
        const nextIdx = jamaratStepIndices[(curPos + 1) % jamaratStepIndices.length];
        smoothGoToStep(nextIdx, true);
        return;
      }
      const targetIndex = steps.findIndex((s) => s.site === siteId);
      if (targetIndex >= 0) {
        smoothGoToStep(targetIndex, true);
      }
    },
    [steps, jamaratStepIndices, smoothGoToStep]
  );

  const handleSkipCurrentStage = useCallback(() => {
    if (stepIdxRef.current >= steps.length - 1) return;
    setHudVisible(false);
    hudVisibleRef.current = false;
    smoothGoToStep(stepIdxRef.current + 1, true);
  }, [steps.length, smoothGoToStep]);

  const handleStartHajjType = useCallback(
    (selectedType: HajjType) => {
      const chosenSteps = getHajjTourSteps(selectedType, advancedSai);
      stepsArrayRef.current = chosenSteps;
      const firstStep = chosenSteps[0];
      cameFromBlackFadeRef.current = false;
      if (blackFadeOverlayRef.current) {
        blackFadeOverlayRef.current.style.opacity = '0';
        blackFadeOverlayRef.current.style.display = 'none';
      }
      setHajjType(selectedType);
      setStepIdx(0);
      stepElapsedRef.current = 0;
      setStepProgress(0);
      setTourCompleted(false);
      setShowCompletionCard(false);
      camDetachedRef.current = false;
      followTrackRef.current.active = false;
      snapCamNextFrameRef.current = true;
      if (firstStep) {
        stepIdxRef.current = 0;
        stepRef.current = firstStep;
        const siteChanged = prevSiteRef.current !== null && prevSiteRef.current !== firstStep.site;
        if (siteChanged) {
          prevSiteRef.current = firstStep.site;
          setLighting(firstStep.recommendedLighting);
          lightingRef.current = firstStep.recommendedLighting;
          syncSceneVisibilityAndLighting(firstStep, firstStep.recommendedLighting, true);
        }
      }
      setHudVisible(false);
      hudVisibleRef.current = false;
      setTourPhase('active');
      tourPhaseRef.current = 'active';
      setPlaying(true);
      playingRef.current = true;
    },
    [advancedSai, syncSceneVisibilityAndLighting]
  );

  // Initialize Single WebGL Renderer + Haram Scene + Mashair Scenes in staged RAF for zero mount jank
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let outerDisposed = false;
    let initRaf = 0;
    let compileTimer = 0;
    let cleanupScene: (() => void) | null = null;

    const initScene = () => {
      if (outerDisposed) return;

      const isSoftwareGl = detectSoftwareWebGL();
      const isHighDpi = (typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1) > 1.25;
      const initialPreset = qualityPresetRef.current;
      setTextureResolutionScale(getAdaptiveTextureScale(initialPreset));
      const qualityCtrl = new AdaptiveQualityController(isSoftwareGl, initialPreset);
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl && !isHighDpi && !detectLowEndDevice(),
          powerPreference: isSoftwareGl ? 'low-power' : 'high-performance',
        });
      } catch {
        setWebglError(true);
        return;
      }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(getCappedPixelRatio(qualityCtrl.state.maxPixelRatio, isSoftwareGl));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = qualityCtrl.getPreset() === 'eco' ? 1.12 : 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = false;
    prewarmHaramTextureCanvases();
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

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

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.4, 1200);
    camera.position.set(0, 14, 108);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.minDistance = 2.6;
    controls.maxDistance = 320;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controlsRef.current = controls;

    let lastInteractionMs = performance.now();
    const markActive = () => {
      lastInteractionMs = performance.now();
    };
    controls.addEventListener('start', markActive);
    controls.addEventListener('change', markActive);

    let haram: HaramSceneHandles;
    let mashair: MashairSceneHandles | null = null;
    const shadowLights: Array<THREE.DirectionalLight | undefined> = [];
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
            ? 1.12
            : 1.24
          : 1.06;
      scene.environment = qualityCtrl.state.enableEnvMap ? ensureEnvRT().texture : null;
    };
    const ensureMashair = (): MashairSceneHandles | null => {
      if (outerDisposed) return null;
      if (!mashair) {
        mashair = buildHajjMashairScenes(renderer, isSoftwareGl);
        scene.add(mashair.root);
        shadowLights.push(mashair.sunLight);
        applyDirectionalShadowQuality(
          renderer,
          shadowLights,
          qualityCtrl.state.shadowMode,
          isSoftwareGl
        );
        mashairRef.current = mashair;
      }
      return mashair;
    };
    ensureMashairRef.current = ensureMashair;
    try {
      haram = buildMasjidHaramScene(renderer, isSoftwareGl);
      haram.setTourCrowdFilter(true);
      scene.add(haram.root);
      shadowLights.push(haram.sunLight);
      syncRendererQuality();
      haramRef.current = haram;
      applyQualityPresetRef.current = (nextPreset) => {
        qualityCtrl.setPreset(nextPreset);
        syncRendererQuality();
        markActive();
      };
      bumpActivityRef.current = markActive;
    } catch {
      ensureMashairRef.current = null;
      controls.removeEventListener('start', markActive);
      controls.removeEventListener('change', markActive);
      controls.dispose();
      disposeSceneResources(scene, envRT ? [envRT] : [], renderer);
      clearTextureCanvasCache();
      renderer.dispose();
      setWebglError(true);
      return;
    }

    // Raycaster for canvas taps + tap-to-pause/show-cards, drag-to-orbit & auto-return on resume
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    const activePointers = new Set<number>();
    let downX = 0;
    let downY = 0;
    let downTime = 0;
    let downPointerId: number | null = null;
    let downOnCanvas = false;
    let hadMultiTouch = false;

    const onPointerDown = (e: PointerEvent) => {
      markActive();
      activePointers.add(e.pointerId);
      if (activePointers.size > 1) {
        hadMultiTouch = true;
        camDetachedRef.current = true;
        followTrackRef.current.active = false;
        return;
      }
      downX = e.clientX;
      downY = e.clientY;
      downTime = performance.now();
      downPointerId = e.pointerId;
      downOnCanvas = true;
      hadMultiTouch = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!downOnCanvas || e.pointerId !== downPointerId) return;
      markActive();
      if (Math.hypot(e.clientX - downX, e.clientY - downY) >= 3) {
        camDetachedRef.current = true;
        followTrackRef.current.active = false;
      }
    };

    const onPointerCancel = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (e.pointerId === downPointerId) {
        downOnCanvas = false;
        downPointerId = null;
      }
    };

    const onWheel = () => {
      markActive();
      camDetachedRef.current = true;
      followTrackRef.current.active = false;
    };

    const onPointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (!downOnCanvas || e.pointerId !== downPointerId) return;
      downOnCanvas = false;
      downPointerId = null;
      if (hadMultiTouch) return;

      if (Math.hypot(e.clientX - downX, e.clientY - downY) >= 10 || performance.now() - downTime >= 380) {
        camDetachedRef.current = true;
        followTrackRef.current.active = false;
        return;
      }

      if (mashair && playingRef.current && !hudVisibleRef.current && stepRef.current.site !== 'haram') {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const targets = [
          ...mashair.interactiveMeshes,
          ...mashair.siteGroups.jamarat.children.flatMap((c) => c.children),
        ];
        const hits = raycaster.intersectObjects(targets, false);
        if (hits.length > 0) {
          const ud = hits[0].object.userData;
          if (ud?.action === 'pick-pebbles' && stepRef.current.site === 'muzdalifah') {
            handlePickPebblesRef.current();
            return;
          }
          if (ud?.action === 'throw-jamarat' && stepRef.current.site === 'jamarat') {
            handleThrowPebbleRef.current();
            return;
          }
        }
      }

      if (tourPhaseRef.current !== 'active') {
        return;
      }

      if (tourCompletedRef.current) {
        camDetachedRef.current = false;
        followTrackRef.current.active = false;
        hudVisibleRef.current = true;
        setHudVisible(true);
        setDockExpanded(true);
        return;
      }

      if (playingRef.current) {
        // First tap anywhere on the 3D scene while playing -> pause tour & show all instructional cards
        playingRef.current = false;
        setPlaying(false);
        setStepProgress(
          THREE.MathUtils.clamp(stepElapsedRef.current / Math.max(1, stepRef.current.durationSec), 0, 1)
        );
        hudVisibleRef.current = true;
        setHudVisible(true);
        setDockExpanded(true);
      } else {
        // Second tap -> hide cards, re-attach camera if detached, and resume playback from same spot
        camDetachedRef.current = false;
        followTrackRef.current.active = false;
        hudVisibleRef.current = false;
        setHudVisible(false);
        playingRef.current = true;
        setPlaying(true);
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);

    // Initial site & camera setup
    prevSiteRef.current = stepRef.current.site;
    syncSceneVisibilityAndLighting(stepRef.current, lightingRef.current, true);

    const onResize = () => {
      markActive();
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(getCappedPixelRatio(qualityCtrl.state.maxPixelRatio, isSoftwareGl));
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Animation loop matching Umrah Tour smoothness (clamped delta + velocity feed-forward + thermal pacing)
    const clock = new THREE.Clock();
    const lockedHeroPivot = new THREE.Vector3();
    let hasLockedHeroPivot = false;
    let rafId = 0;
    let timerId = 0;
    let disposed = false;
    let markedReady = false;
    let pendingDelta = 0;
    let lastDrawMs = 0;
    const _projScreenMatrix = new THREE.Matrix4();
    const _frustum = new THREE.Frustum();
    const _haramHeroState: TourHeroState = {
      visible: true,
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      walking: false,
      praying: false,
      prayPhase: 0,
      raisingHands: false,
      pointingRightHand: false,
      drinking: false,
      harwalah: false,
      idtiba: false,
      hairShort: false,
      hairStyle: undefined as HeroHairStyle | undefined,
      trimmingHair: false,
      wearingRegularClothes: false,
      barefoot: undefined,
      maleOutfit: undefined,
      maleHeadgear: undefined,
      femaleStyle: undefined,
      footwear: undefined,
      characterType: heroCharRef.current as HeroCharacterType,
      walkSpeedScale: 1,
    };
    const _mashairHeroPos: [number, number, number] = [0, 0, 0];
    const _mashairHeroCfg = {
      site: 'mina' as MashairOutsideId,
      characterType: heroCharRef.current as HeroCharacterType,
      hairShort: false,
      hairStyle: undefined as HeroHairStyle | undefined,
      trimmingHair: false,
      wearingRegularClothes: false,
      barefoot: false,
      maleOutfit: undefined as MaleOutfitStyle | undefined,
      maleHeadgear: 'none' as MaleHeadgearStyle,
      footwear: undefined as FootwearStyle | undefined,
      praying: false,
      prayPhase: 0,
      raisingHands: false,
      crouching: false,
      walking: false,
      activePillar: 'aqabah' as JamaratPillarId,
      pos: _mashairHeroPos,
      yaw: 0,
    };

    const tick = () => {
      if (disposed) return;
      const frameDt = Math.min(clock.getDelta(), 0.06);
      pendingDelta += frameDt;
      const nowMs = performance.now();
      const step = stepRef.current;
      const isPlaying = tourPhaseRef.current === 'active' && playingRef.current;

      const isIdlePaused =
        !isSoftwareGl &&
        !isPlaying &&
        activePointers.size === 0 &&
        nowMs - lastInteractionMs > 650;

      const fpsCap = qualityCtrl.state.targetFpsCap;
      const minIntervalMs = isIdlePaused
        ? 95
        : fpsCap < 58
          ? Math.max(0, Math.floor(1000 / fpsCap) - 2)
          : 0;

      if (minIntervalMs > 0 && lastDrawMs > 0 && nowMs - lastDrawMs < minIntervalMs) {
        if (isSoftwareGl) {
          timerId = window.setTimeout(() => {
            rafId = requestAnimationFrame(tick);
          }, 24);
        } else {
          rafId = requestAnimationFrame(tick);
        }
        return;
      }

      const rawDt = Math.min(pendingDelta, 0.10);
      pendingDelta = 0;
      lastDrawMs = nowMs;

      if (!isIdlePaused && qualityCtrl.recordFrame(rawDt)) {
        syncRendererQuality();
      }
      const elapsed = clock.getElapsedTime();
      const spd = speedRef.current;
      const isOverhead = viewModeRef.current === 'overhead';
      const wCurr = container.clientWidth || window.innerWidth;
      const hCurr = container.clientHeight || window.innerHeight;
      const isPortrait = wCurr < hCurr;

      // ---------------------------------------------------------------------
      // 100% AUTOMATIC STEP ADVANCE WITH VELVET CROSS-STEP TRANSITION
      // ---------------------------------------------------------------------
      if (isPlaying) {
        stepElapsedRef.current += rawDt * spd;
        if (stepElapsedRef.current >= step.durationSec) {
          if (stepIdxRef.current < stepsLenRef.current - 1) {
            stepElapsedRef.current = step.durationSec;
            smoothGoToStepRef.current(stepIdxRef.current + 1);
          } else {
            stepElapsedRef.current = step.durationSec;
            playingRef.current = false;
            setPlaying(false);
            setStepProgress(1);
            setTourCompleted(true);
            setShowCompletionCard(true);
            hudVisibleRef.current = true;
            setHudVisible(true);
            setDockExpanded(true);
          }
        }
      }

      const frac = THREE.MathUtils.clamp(stepElapsedRef.current / Math.max(1, step.durationSec), 0, 1);

      if (prevSiteRef.current !== step.site) {
        const siteChanged = prevSiteRef.current !== null;
        prevSiteRef.current = step.site;
        lightingRef.current = step.recommendedLighting;
        syncSceneVisibilityAndLighting(step, step.recommendedLighting, siteChanged);
      }

      if (nowMs - lastUiSyncRef.current > 85) {
        lastUiSyncRef.current = nowMs;
        if (progressBarFillRef.current) {
          const pct = ((stepIdxRef.current + frac) / Math.max(1, stepsLenRef.current)) * 100;
          progressBarFillRef.current.style.width = `${Math.min(100, Math.max(1, pct))}%`;
        }
      }

      // ---------------------------------------------------------------------
      // CHOREOGRAPHY & CAMERA TARGETS (HARAM VS MASHAIR)
      // ---------------------------------------------------------------------
      let heroTakbirNow = false;
      let blackFadeOpacity = 0;

      if (step.site === 'haram') {
        const charType = heroCharRef.current;
        const masaX = HARAM_DIMENSIONS.masaX;
        let heroWalking = false;
        let heroPraying = false;
        let heroPrayPhase = 0;
        let heroHands = false;
        let heroPointingRight = false;
        let heroDrinking = false;
        let heroHarwalah = false;
        let heroYaw = 0;
        let activeTawafLap = 0;
        let activeSaiLap = 0;
        let activeLapTimeFrac = 0;
        let activeTawafEnd = 0.91;
        let curIdtiba = step.idtiba;
        let curHairShort = step.hairShort;
        let curHairStyle: HeroHairStyle | undefined =
          charType !== 'woman' && charType !== 'child_f'
            ? step.hairShort
              ? 'shaved'
              : 'long'
            : 'long';
        let curTrimming = false;
        let curRegularClothes = step.wearingRegularClothes;
        let curBarefoot: boolean | undefined = undefined;
        let curMaleOutfit: MaleOutfitStyle | undefined = undefined;
        let curMaleHeadgear: MaleHeadgearStyle | undefined = undefined;
        let curFootwear: FootwearStyle | undefined = undefined;
        let walkScale = 1.0;

        if (
          step.ritualKind === 'haram_tawaf_umrah' ||
          step.ritualKind === 'haram_tawaf_qudum' ||
          step.ritualKind === 'haram_tawaf_ifadah' ||
          step.ritualKind === 'haram_tawaf_wada'
        ) {
          // 0..0.10: Enter cleanly from outside King Abdulaziz Gate (#1) straight to Black Stone (9.62, 9.62)
          // 0.10..0.145: Align with Black Stone, raise hands / Istilam, turn left onto Circuit 1
          // 0.145..1.00: 7 calm Tawaf circuits around Kaaba (outside Hijr Ismail); Maqam & Zamzam follow as separate steps
          const GATE_END = 0.10;
          const BS_END = 0.145;
          const isIfadahQudumOrWada =
            step.ritualKind === 'haram_tawaf_ifadah' ||
            step.ritualKind === 'haram_tawaf_qudum' ||
            step.ritualKind === 'haram_tawaf_wada';
          const isWada = step.ritualKind === 'haram_tawaf_wada';
          const TAWAF_END = 1.0;
          activeTawafEnd = TAWAF_END;
          const blackStoneYaw = Math.atan2(-1, -1);

          if (frac < GATE_END) {
            const gateP = frac / GATE_END;
            sampleWaypoints(GATE1_TO_BLACK_STONE_WAYPOINTS, gateP, _heroPos);
            haram.resolveWalkCollision(_heroPos.x, _heroPos.z, 0.72, _heroPos);
            sampleWaypoints(GATE1_TO_BLACK_STONE_WAYPOINTS, Math.min(1, gateP + 0.03), _heroNext);
            const pathYaw = Math.atan2(_heroNext.x - _heroPos.x, _heroNext.z - _heroPos.z);
            heroYaw =
              gateP > 0.86
                ? lerpAngle(pathYaw, blackStoneYaw, THREE.MathUtils.smoothstep(gateP, 0.86, 1.0))
                : pathYaw;
            heroWalking = isPlaying;
            walkScale = 0.88;
            curIdtiba = step.idtiba && gateP > 0.65;

            if (isOverhead) {
              _camGoalPos.set(_heroPos.x * 0.65, 68, _heroPos.z * 0.65 + 14);
              _camGoalTarget.set(_heroPos.x * 0.55, 1.5, _heroPos.z * 0.55);
            } else {
              const camProgress = Math.max(0.002, gateP - 0.085);
              sampleWaypoints(GATE1_TO_BLACK_STONE_WAYPOINTS, camProgress, _camGoalPos);
              const rCam = Math.hypot(_camGoalPos.x, _camGoalPos.z);
              const insideMatafT = THREE.MathUtils.clamp((40 - rCam) / 14, 0, 1);
              if (isIfadahQudumOrWada && insideMatafT > 0.25) {
                const radOut = Math.hypot(_heroPos.x, _heroPos.z) || 1;
                _camGoalPos.x += (_heroPos.x / radOut) * 3.6 * insideMatafT;
                _camGoalPos.z += (_heroPos.z / radOut) * 3.6 * insideMatafT;
              }
              _camGoalPos.y = THREE.MathUtils.lerp(
                3.9,
                isIfadahQudumOrWada ? 4.5 : 4.9,
                insideMatafT
              );

              // Seamless entry blend from Miqat plaza camera into Gate 1 corridor
              const enterBlend = THREE.MathUtils.smoothstep(gateP, 0, 0.28);
              if (enterBlend < 1) {
                _camOffsetVec.set(_heroPos.x + 5.2, 4.3, _heroPos.z + 11.2);
                _camGoalPos.lerpVectors(_camOffsetVec, _camGoalPos, enterBlend);
              }

              // Seamless arrival blend toward the Black Stone orbit angle
              const arriveBlend = THREE.MathUtils.smoothstep(gateP, 0.72, 1.0);
              if (arriveBlend > 0) {
                const bsCamDist = isIfadahQudumOrWada ? 10.6 : 8.4;
                _camOffsetVec.set(
                  _heroPos.x + bsCamDist * Math.cos(0.55),
                  isIfadahQudumOrWada ? 4.5 : 4.0,
                  _heroPos.z + bsCamDist * Math.sin(0.55)
                );
                _camGoalPos.lerp(_camOffsetVec, arriveBlend);
              }
              _camGoalTarget.set(_heroPos.x, _heroPos.y + 1.4, _heroPos.z);
            }
          } else if (frac < BS_END) {
            const bsT = (frac - GATE_END) / (BS_END - GATE_END);
            const startRing = isWada ? 1 : 0;
            sampleTawafPoint(startRing, 0, _heroPos);
            sampleTawafPoint(startRing, 0.018, _heroNext);
            const tawafStartYaw = Math.atan2(_heroNext.x - _heroPos.x, _heroNext.z - _heroPos.z);
            heroYaw =
              bsT > 0.82
                ? lerpAngle(blackStoneYaw, tawafStartYaw, THREE.MathUtils.smoothstep(bsT, 0.82, 1.0))
                : blackStoneYaw;
            heroHands = bsT >= 0.12 && bsT <= 0.84;
            heroTakbirNow = bsT >= 0.14 && bsT <= 0.86;
            curIdtiba = step.idtiba;

            if (isOverhead) {
              _camGoalPos.set(12 + Math.cos(bsT * 0.4) * 5, 38, 12 + Math.sin(bsT * 0.4) * 5);
              _camGoalTarget.set(5.5, 1.5, 5.5);
            } else {
              const bsCamDist = isIfadahQudumOrWada ? 10.6 : 8.4;
              _camGoalPos.set(
                _heroPos.x + bsCamDist * Math.cos(0.55 + bsT * 0.30),
                isIfadahQudumOrWada ? 4.5 : 4.0,
                _heroPos.z + bsCamDist * Math.sin(0.55 + bsT * 0.30)
              );
              const tawafOutBlend = THREE.MathUtils.smoothstep(bsT, 0.72, 1.0);
              if (tawafOutBlend > 0) {
                const radLen = Math.hypot(_heroPos.x, _heroPos.z) || 1;
                const rx = _heroPos.x / radLen;
                const rz = _heroPos.z / radLen;
                const fwdX = rz;
                const fwdZ = -rx;
                const radialDist = isIfadahQudumOrWada ? 10.6 : 9.8;
                const trailDist = isIfadahQudumOrWada ? 3.8 : 3.4;
                _camOffsetVec.set(
                  _heroPos.x + rx * radialDist - fwdX * trailDist,
                  isIfadahQudumOrWada ? 4.5 : 4.3,
                  _heroPos.z + rz * radialDist - fwdZ * trailDist
                );
                _camGoalPos.lerp(_camOffsetVec, tawafOutBlend);
              }
              _camGoalTarget.set(_heroPos.x, _heroPos.y + 1.35, _heroPos.z);
            }
          } else {
            const tawafFrac = THREE.MathUtils.clamp((frac - BS_END) / (TAWAF_END - BS_END), 0, 1);
            const lapTotal = 7;
            const lapF = Math.min(6.9999, tawafFrac * lapTotal);
            const lapIdx = Math.min(6, Math.floor(lapF));
            const ringIdx = isWada ? Math.min(6, lapIdx + 1) : lapIdx;
            const prevRingIdx = isWada ? Math.min(6, lapIdx) : Math.max(0, lapIdx - 1);
            const lapTimeFrac = lapF - lapIdx;
            const TAWAF_WALK_END = 0.78;
            activeLapTimeFrac = lapTimeFrac;
            activeTawafLap = lapIdx + 1;
            curIdtiba = step.idtiba;

            if (lapNumNeedsUpdate(lapIdx + 1)) {
              setLiveHaramLap(lapIdx + 1);
            }

            if (lapTimeFrac < TAWAF_WALK_END) {
              const walkFrac = lapTimeFrac / TAWAF_WALK_END;
              sampleTawafPoint(ringIdx, walkFrac, _heroPos);
              sampleTawafPoint(ringIdx, (walkFrac + 0.018) % 1, _heroNext);
              if (lapIdx > 0 && walkFrac < 0.06) {
                const prevPt = sampleTawafPoint(prevRingIdx, 0, _camOffsetVec);
                _heroPos.lerpVectors(prevPt, _heroPos, THREE.MathUtils.smoothstep(walkFrac, 0, 0.06));
              }
              heroYaw = Math.atan2(_heroNext.x - _heroPos.x, _heroNext.z - _heroPos.z);
              heroWalking = isPlaying;
              heroHarwalah =
                (step.ritualKind === 'haram_tawaf_umrah' || step.ritualKind === 'haram_tawaf_qudum') &&
                lapIdx < 3 &&
                charType !== 'woman' &&
                charType !== 'child_f';
              walkScale = heroHarwalah ? 1.18 : 0.85;
            } else {
              const istilamT = (lapTimeFrac - TAWAF_WALK_END) / (1 - TAWAF_WALK_END);
              sampleTawafPoint(ringIdx, 0, _heroPos);
              sampleTawafPoint(ringIdx, 0.018, _heroNext);
              const walkYaw = Math.atan2(_heroNext.x - _heroPos.x, _heroNext.z - _heroPos.z);
              const qiblahYaw = Math.atan2(3.25 - _heroPos.x, 3.7 - _heroPos.z);
              const turnIn = THREE.MathUtils.smoothstep(istilamT, 0, 0.24);
              const turnOut = lapIdx < 6 ? THREE.MathUtils.smoothstep(istilamT, 0.82, 1.0) : 0;
              heroYaw = lerpAngle(walkYaw, qiblahYaw, turnIn * (1 - turnOut));
              heroPointingRight = istilamT >= 0.12 && istilamT <= 0.9;
              heroTakbirNow = istilamT >= 0.1 && istilamT <= 0.92;
            }

            if (isOverhead) {
              const aspect = wCurr / Math.max(1, hCurr);
              const halfTanV = Math.tan(THREE.MathUtils.degToRad(24));
              const minSpan = Math.min(halfTanV, halfTanV * aspect);
              const yOv = Math.min(132, Math.max(46, (isPortrait ? 27.5 : 22.0) / Math.max(0.19, minSpan)));
              _camGoalPos.set(0, yOv, 2.0);
              _camGoalTarget.set(0, 0, 0);
            } else {
              const radLen = Math.hypot(_heroPos.x, _heroPos.z) || 1;
              const rx = _heroPos.x / radLen;
              const rz = _heroPos.z / radLen;
              const fwdX = rz;
              const fwdZ = -rx;
              const radialDist = isIfadahQudumOrWada ? 10.6 : 9.8;
              const trailDist = isIfadahQudumOrWada ? 3.8 : 3.4;
              _camGoalPos.set(
                _heroPos.x + rx * radialDist - fwdX * trailDist,
                isIfadahQudumOrWada ? 4.5 : 4.3,
                _heroPos.z + rz * radialDist - fwdZ * trailDist
              );
              _camGoalTarget.set(_heroPos.x, _heroPos.y + 1.35, _heroPos.z);
            }
          }
          const isBarefootTawaf =
            step.ritualKind === 'haram_tawaf_ifadah' || step.ritualKind === 'haram_tawaf_wada';
          curBarefoot = isBarefootTawaf ? true : _heroPos.z <= 62.5;
          curFootwear = curBarefoot ? 'barefoot' : 'sandal';
        } else if (step.ritualKind === 'haram_maqam') {
          const MAQAM_WALK_END = 0.22;
          const prayYaw = Math.atan2(-28.0, 1.46);
          const usesOuterRingCam =
            step.id === 'p1-maqam-qudum' ||
            step.id === 'p5-maqam-ifadah' ||
            step.id === 'p7-maqam-wada';
          const walkU = frac < MAQAM_WALK_END ? frac / MAQAM_WALK_END : 1;
          curIdtiba = false;
          curBarefoot = true;
          curFootwear = 'barefoot';

          if (frac < MAQAM_WALK_END) {
            sampleWaypoints(TAWAF_TO_MAQAM_WAYPOINTS, walkU, _heroPos);
            sampleWaypoints(TAWAF_TO_MAQAM_WAYPOINTS, Math.min(1, walkU + 0.04), _heroNext);
            const walkYaw = Math.atan2(_heroNext.x - _heroPos.x, _heroNext.z - _heroPos.z);
            const startQiblahYaw = Math.atan2(3.25 - 15.77, 3.7 - 15.77);
            if (walkU < 0.14) heroYaw = lerpAngle(startQiblahYaw, walkYaw, walkU / 0.14);
            else if (walkU > 0.84) heroYaw = lerpAngle(walkYaw, prayYaw, (walkU - 0.84) / 0.16);
            else heroYaw = walkYaw;
            heroWalking = isPlaying;
            walkScale = 0.88;
          } else {
            _heroPos.set(28.0, 0.22, -1.46);
            heroYaw = prayYaw;
            heroPraying = true;
            heroPrayPhase = THREE.MathUtils.clamp((frac - MAQAM_WALK_END) / (1 - MAQAM_WALK_END), 0, 1);
            if (isPlaying && autoMaqamToastRef.current !== step.id) {
              autoMaqamToastRef.current = step.id;
              showTakbeerBannerRef.current(
                isEnRef.current
                  ? 'Praying 2 Rak‘ahs behind Maqam Ibrahim'
                  : 'صلاة ركعتي الطواف خلف مقام إبراهيم'
              );
            }
          }

          if (isOverhead) {
            _camGoalPos.set(22, 38, 10);
            _camGoalTarget.set(16.5, 1.2, -1.1);
          } else if (frac < MAQAM_WALK_END) {
            const exRx = Math.SQRT1_2;
            const exRz = Math.SQRT1_2;
            const exFwdX = exRz;
            const exFwdZ = -exRx;
            const exRadial = usesOuterRingCam ? 10.6 : 9.8;
            const exTrail = usesOuterRingCam ? 3.8 : 3.4;
            const exOffX = exRx * exRadial - exFwdX * exTrail;
            const exOffZ = exRz * exRadial - exFwdZ * exTrail;
            const exCamY = usesOuterRingCam ? 4.5 : 4.3;
            const maqamCamBlend = THREE.MathUtils.smoothstep(walkU, 0, 0.55);
            _camGoalPos.set(
              _heroPos.x + THREE.MathUtils.lerp(exOffX, 7.2, maqamCamBlend),
              THREE.MathUtils.lerp(exCamY, 4.1, maqamCamBlend),
              _heroPos.z + THREE.MathUtils.lerp(exOffZ, 3.6, maqamCamBlend)
            );
            _camGoalTarget.set(_heroPos.x, _heroPos.y + 1.3, _heroPos.z);
          } else {
            const settleU = THREE.MathUtils.smoothstep(frac, MAQAM_WALK_END, MAQAM_WALK_END + 0.14);
            _camGoalPos.set(
              _heroPos.x + 7.2,
              THREE.MathUtils.lerp(4.1, 4.0, settleU),
              _heroPos.z + THREE.MathUtils.lerp(3.6, 3.8, settleU)
            );
            _camGoalTarget.set(_heroPos.x, _heroPos.y + 1.25, _heroPos.z);
          }
        } else if (step.ritualKind === 'haram_zamzam') {
          const ZAMZAM_WALK_END = 0.42;
          const prayYaw = Math.atan2(-28.0, 1.46);
          const toZamYaw = Math.atan2(33.7 - 28.0, 19.86 + 1.46);
          const fountainYaw = Math.atan2(34.72 - 33.7, 20.47 - 19.86);
          curIdtiba = false;
          curBarefoot = true;
          curFootwear = 'barefoot';

          if (frac < ZAMZAM_WALK_END) {
            const zamU = frac / ZAMZAM_WALK_END;
            _heroPos.set(
              THREE.MathUtils.lerp(28.0, 33.7, zamU),
              0.22,
              THREE.MathUtils.lerp(-1.46, 19.86, zamU)
            );
            heroYaw =
              zamU < 0.14
                ? lerpAngle(prayYaw, toZamYaw, zamU / 0.14)
                : zamU > 0.86
                ? lerpAngle(toZamYaw, fountainYaw, (zamU - 0.86) / 0.14)
                : toZamYaw;
            heroWalking = isPlaying;
            walkScale = 0.85;

            if (isOverhead) {
              _camGoalPos.set(
                THREE.MathUtils.lerp(22, 27.5, zamU),
                THREE.MathUtils.lerp(38, 36, zamU),
                THREE.MathUtils.lerp(10, 25.5, zamU)
              );
              _camGoalTarget.set(
                THREE.MathUtils.lerp(17.5, 33.7, zamU),
                1.2,
                THREE.MathUtils.lerp(-0.9, 19.86, zamU)
              );
            } else {
              const camU = THREE.MathUtils.smoothstep(zamU, 0.0, 1.0);
              const startAng = Math.atan2(7.2, 3.8);
              const endAng = Math.atan2(-5.6, -4.8);
              const camAng = lerpAngle(startAng, endAng, camU);
              const camDist = THREE.MathUtils.lerp(
                Math.hypot(7.2, 3.8),
                Math.hypot(-5.6, -4.8),
                camU
              );
              _camGoalPos.set(
                _heroPos.x + Math.sin(camAng) * camDist,
                THREE.MathUtils.lerp(4.0, 3.8, camU),
                _heroPos.z + Math.cos(camAng) * camDist
              );
              _camGoalTarget.set(_heroPos.x, _heroPos.y + 1.35, _heroPos.z);
            }
          } else {
            const drinkU = (frac - ZAMZAM_WALK_END) / (1 - ZAMZAM_WALK_END);
            _heroPos.set(33.7, 0.22, 19.86);
            heroYaw = fountainYaw;
            heroDrinking = drinkU < 0.84;
            heroHands = drinkU >= 0.84;
            if (isPlaying && autoZamzamToastRef.current !== step.id) {
              autoZamzamToastRef.current = step.id;
              showTakbeerBannerRef.current(
                isEnRef.current
                  ? 'Drinking blessed Zamzam water & making Dua'
                  : 'الشرب من ماء زمزم والدعاء'
              );
            }
            if (isOverhead) {
              _camGoalPos.set(27.5, 36, 25.5);
              _camGoalTarget.set(_heroPos.x, 1.2, _heroPos.z);
            } else {
              _camGoalPos.set(_heroPos.x - 5.6, 3.8, _heroPos.z - 4.8);
              _camGoalTarget.set(_heroPos.x, _heroPos.y + 1.35, _heroPos.z);
            }
          }
        } else if (step.ritualKind === 'haram_safa_approach') {
          // Walk from Zamzam station (33.7, 19.86) and ascend onto Mount Safa summit facing Kaaba
          const TO_ENTRY_END = 0.08;
          const TO_SAFA_END = 0.90;
          curBarefoot = true;
          curFootwear = 'barefoot';

          if (frac < TO_ENTRY_END) {
            const u = frac / TO_ENTRY_END;
            _heroPos.set(33.7, 0.22, 19.86);
            ZAMZAM_TO_SAFA_CURVE.getTangentAt(0, _safaCurveTan);
            const startYaw = Math.atan2(_safaCurveTan.x, _safaCurveTan.z);
            const fountainYaw = Math.atan2(34.72 - 33.7, 20.47 - 19.86);
            heroYaw = lerpAngle(fountainYaw, startYaw, u);
            heroWalking = false;
            walkScale = 0.85;
            if (isOverhead) {
              _camGoalPos.set(27.5, 36, 25.5);
              _camGoalTarget.set(_heroPos.x, 1.2, _heroPos.z);
            } else {
              _camGoalPos.set(
                _heroPos.x + THREE.MathUtils.lerp(-5.6, -5.8, u),
                3.8,
                _heroPos.z + THREE.MathUtils.lerp(-4.8, -4.6, u)
              );
              _camGoalTarget.set(_heroPos.x, _heroPos.y + 1.35, _heroPos.z);
            }
          } else if (frac < TO_SAFA_END) {
            const safaT = (frac - TO_ENTRY_END) / (TO_SAFA_END - TO_ENTRY_END);
            ZAMZAM_TO_SAFA_CURVE.getPointAt(safaT, _heroPos);
            _heroPos.y =
              _heroPos.x >= masaX - 14.2 ? getMasaGroundHeightAt(_heroPos.x, _heroPos.z) : 0.22;
            ZAMZAM_TO_SAFA_CURVE.getTangentAt(safaT, _safaCurveTan);
            heroYaw = Math.atan2(_safaCurveTan.x, _safaCurveTan.z);
            heroWalking = isPlaying;
            walkScale = 0.85;

            if (isOverhead) {
              _camGoalPos.set(_heroPos.x * 0.78 + 6, 48, _heroPos.z * 0.78 + 12);
              _camGoalTarget.set(_heroPos.x, _heroPos.y + 1.0, _heroPos.z);
            } else {
              const camU = Math.max(0.05, safaT - 0.055);
              ZAMZAM_TO_SAFA_CURVE.getPointAt(camU, _camGoalPos);
              const camGroundY =
                _camGoalPos.x >= masaX - 14.2
                  ? getMasaGroundHeightAt(_camGoalPos.x, _camGoalPos.z)
                  : 0.2;
              _camGoalPos.y = Math.min(4.35, camGroundY + 2.6);
              if (safaT < 0.24) {
                const entryBlend = THREE.MathUtils.smoothstep(safaT, 0, 0.24);
                _camOffsetVec.set(_heroPos.x - 5.8, 3.8, _heroPos.z - 4.6);
                _camGoalPos.lerpVectors(_camOffsetVec, _camGoalPos, entryBlend);
              }
              if (safaT > 0.72) {
                const arriveBlend = THREE.MathUtils.smoothstep(safaT, 0.72, 1.0);
                _camOffsetVec.set(masaX - 2.0, 4.25, 60.8);
                _camGoalPos.lerp(_camOffsetVec, arriveBlend);
              }
              _camGoalTarget.set(_heroPos.x, _heroPos.y + 1.35, _heroPos.z);
            }
          } else {
            const standT = (frac - TO_SAFA_END) / (1 - TO_SAFA_END);
            _heroPos.set(masaX, MASA_ROCK_SUMMIT_Y, MASA_SUMMIT_STAND_Z);
            ZAMZAM_TO_SAFA_CURVE.getTangentAt(1, _safaCurveTan);
            const arrivalYaw = Math.atan2(_safaCurveTan.x, _safaCurveTan.z);
            const kaabaYaw = Math.atan2(-masaX, -MASA_SUMMIT_STAND_Z);
            heroYaw = lerpAngle(arrivalYaw, kaabaYaw, THREE.MathUtils.smoothstep(standT, 0, 0.75));
            heroHands = standT >= 0.78;
            if (isOverhead) {
              _camGoalPos.set(masaX, 40, 56);
              _camGoalTarget.set(masaX, 2.8, MASA_SUMMIT_STAND_Z);
            } else {
              _camGoalPos.set(masaX - 2.0, 4.25, 60.8);
              _camGoalTarget.set(_heroPos.x, _heroPos.y + 1.35, _heroPos.z);
            }
          }
        } else if (step.ritualKind === 'haram_sai') {
          // Independent Sa'i stage: Starts atop Mount Safa raising hands & reciting Safa Dua, then 7 laps (Safa -> Marwah)
          const SAFA_DUA_END = 0.042;
          const SAI_WALK_END = 0.78;
          curBarefoot = true;
          curFootwear = 'barefoot';

          if (frac < SAFA_DUA_END) {
            const duaT = frac / SAFA_DUA_END;
            activeSaiLap = 1;
            if (lapNumNeedsUpdate(1)) {
              setLiveHaramLap(1);
            }
            _heroPos.set(masaX, MASA_ROCK_SUMMIT_Y, MASA_SUMMIT_STAND_Z);
            const kaabaYaw = Math.atan2(-masaX, -MASA_SUMMIT_STAND_Z);
            heroYaw =
              duaT > 0.86
                ? lerpAngle(kaabaYaw, Math.PI, THREE.MathUtils.smoothstep(duaT, 0.86, 1.0))
                : kaabaYaw;
            heroWalking = false;
            heroHarwalah = false;
            heroHands = duaT < 0.88;

            if (isOverhead) {
              _camGoalPos.set(masaX + Math.sin(duaT * 1.2) * 2.5, 40, 56);
              _camGoalTarget.set(masaX, 2.8, MASA_SUMMIT_STAND_Z);
              if (duaT > 0.62) {
                const ovBlend = THREE.MathUtils.smoothstep(duaT, 0.62, 1.0);
                _camOffsetVec.set(masaX + 2.2, isPortrait ? 115 : 85, 24.0);
                _camGoalPos.lerp(_camOffsetVec, ovBlend);
                _camOffsetVec.set(masaX, 0, 22.0);
                _camGoalTarget.lerp(_camOffsetVec, ovBlend);
              }
            } else {
              _camGoalPos.set(masaX - 2.0 + Math.sin(duaT * 0.9) * 0.6, 4.25, 60.8);
              if (duaT > 0.65) {
                const departBlend = THREE.MathUtils.smoothstep(duaT, 0.65, 1.0);
                _camOffsetVec.set(masaX + 4.2, 4.4, 68.0);
                _camGoalPos.lerp(_camOffsetVec, departBlend);
              }
              _camGoalTarget.set(_heroPos.x, _heroPos.y + 1.35, _heroPos.z);
            }
          } else {
            const saiFrac = (frac - SAFA_DUA_END) / (1 - SAFA_DUA_END);
            const SAI_TOTAL_UNITS = 6 + SAI_WALK_END;
            const unitPos = saiFrac * SAI_TOTAL_UNITS;
            const lapIdx = Math.min(6, Math.floor(unitPos));
            const lapTimeFrac =
              lapIdx < 6
                ? unitPos - lapIdx
                : Math.min(1, (unitPos - 6) / SAI_WALK_END) * SAI_WALK_END;
            activeSaiLap = lapIdx + 1;
            if (lapNumNeedsUpdate(lapIdx + 1)) {
              setLiveHaramLap(lapIdx + 1);
            }

            if (lapTimeFrac < SAI_WALK_END) {
              const walkFrac = lapTimeFrac / SAI_WALK_END;
              const uSpatial = mapSaiSpeedProgress(walkFrac, lapIdx);
              const nextSpatial = mapSaiSpeedProgress(Math.min(1, walkFrac + 0.015), lapIdx);
              sampleSaiPoint(lapIdx, uSpatial, _heroPos);
              sampleSaiPoint(lapIdx, nextSpatial, _heroNext);
              const laneYaw = Math.atan2(_heroNext.x - _heroPos.x, _heroNext.z - _heroPos.z);
              const isGoingNorth = lapIdx % 2 === 0;
              if (walkFrac < 0.06) {
                const stepDown = THREE.MathUtils.smoothstep(walkFrac, 0, 0.06);
                _heroPos.x = THREE.MathUtils.lerp(masaX, _heroPos.x, stepDown);
                _heroPos.z = THREE.MathUtils.lerp(
                  isGoingNorth ? MASA_SUMMIT_STAND_Z : -MASA_SUMMIT_STAND_Z,
                  _heroPos.z,
                  stepDown
                );
                _heroPos.y = getMasaGroundHeightAt(_heroPos.x, _heroPos.z);
                heroYaw = lerpAngle(isGoingNorth ? Math.PI : 0, laneYaw, stepDown);
              } else {
                _heroPos.y = getMasaGroundHeightAt(_heroPos.x, _heroPos.z);
                heroYaw = laneYaw;
              }
              heroWalking = isPlaying;
              heroHarwalah =
                _heroPos.z >= 12.5 &&
                _heroPos.z <= 37.5 &&
                charType !== 'woman' &&
                charType !== 'child_f';
              walkScale = heroHarwalah ? 1.15 : 0.78;
            } else {
              const stopT = THREE.MathUtils.clamp(
                (lapTimeFrac - SAI_WALK_END) / (1 - SAI_WALK_END),
                0,
                1
              );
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
              const turnOut = THREE.MathUtils.smoothstep(stopT, 0.9, 1.0);
              const nextDepartYaw = isAtMarwah ? 0 : Math.PI;
              heroYaw =
                turnOut > 0
                  ? lerpAngle(kaabaYaw, nextDepartYaw, turnOut)
                  : lerpAngle(arriveYaw, kaabaYaw, turnIn);
              heroWalking = isPlaying && stopT < 0.13;
              heroHands = stopT >= 0.12 && stopT < 0.92;
            }

            if (isOverhead) {
              const saiTargetZ = THREE.MathUtils.clamp(_heroPos.z * 0.35, -22, 22);
              _camGoalPos.set(masaX + 2.2, isPortrait ? 115 : 85, saiTargetZ + 2.0);
              _camGoalTarget.set(masaX, 0, saiTargetZ);
            } else {
              const isGoingNorth = lapIdx % 2 === 0;
              const rawCamZ = THREE.MathUtils.clamp(
                _heroPos.z + (isGoingNorth ? 9.0 : -9.0),
                -68,
                68
              );
              const camX = isGoingNorth
                ? THREE.MathUtils.clamp(_heroPos.x + 2.1, masaX + 4.2, masaX + 9.5)
                : THREE.MathUtils.clamp(_heroPos.x - 2.1, masaX - 9.5, masaX - 4.2);
              _camGoalPos.set(camX, Math.min(4.4, _heroPos.y + 2.4), rawCamZ);
              if (lapTimeFrac >= SAI_WALK_END) {
                const stopT = THREE.MathUtils.clamp(
                  (lapTimeFrac - SAI_WALK_END) / (1 - SAI_WALK_END),
                  0,
                  1
                );
                const isAtMarwah = lapIdx % 2 === 0;
                const duaPoseT = THREE.MathUtils.smoothstep(stopT, 0, 0.32);
                _camOffsetVec.set(masaX - 2.0, 4.4, isAtMarwah ? -59.5 : 59.5);
                _camGoalPos.lerp(_camOffsetVec, duaPoseT);
                if (lapIdx < 6) {
                  const nextLapT = THREE.MathUtils.smoothstep(stopT, 0.65, 1.0);
                  _camOffsetVec.set(
                    isAtMarwah ? masaX - 4.2 : masaX + 4.2,
                    4.4,
                    isAtMarwah ? -68.0 : 68.0
                  );
                  _camGoalPos.lerp(_camOffsetVec, nextLapT);
                }
              }
              _camGoalTarget.set(_heroPos.x, _heroPos.y + 1.35, _heroPos.z);
            }
          }
        } else if (step.ritualKind === 'miqat') {
          // Start directly in front of King Abdulaziz Gate (#1 at x = -10, z = 70) in exterior plaza:
          _heroPos.set(-10, 0.22, 70);
          heroYaw = Math.PI;
          heroWalking = false;
          heroHands = true;
          curBarefoot = false;

          if (isOverhead) {
            _camGoalPos.set(-22, 28, 92);
            _camGoalTarget.set(-10, 4, 65);
          } else {
            _camGoalPos.set(_heroPos.x + 5.2, 4.3, _heroPos.z + 11.2);
            _camGoalTarget.set(_heroPos.x, _heroPos.y + 1.4, _heroPos.z);
          }
        } else if (step.ritualKind === 'makkah_reihram') {
          // Step 5 (Tamattu'): Morning of 8 Dhul-Hijjah — white Ihram garments & Talbiyah departing toward Mina
          const isFemaleHero = charType === 'woman' || charType === 'child_f';
          curRegularClothes = false;
          curHairShort = !isFemaleHero;
          curHairStyle = isFemaleHero ? 'long' : 'shaved';
          curMaleHeadgear = 'none';
          curIdtiba = false;
          curBarefoot = false;

          if (cameFromBlackFadeRef.current) {
            if (frac < 0.14) {
              blackFadeOpacity = 1 - THREE.MathUtils.smoothstep(frac, 0.0, 0.14);
            } else {
              cameFromBlackFadeRef.current = false;
            }
          }

          const prepEnd = 0.56;
          if (frac < prepEnd) {
            _heroPos.set(-10, 0.22, 70);
            heroYaw = 0.26;
            heroWalking = false;
            heroHands = frac >= 0.08;
          } else {
            const walkU = THREE.MathUtils.smoothstep(frac, prepEnd, 1.0);
            _heroPos.set(
              THREE.MathUtils.lerp(-10, -6.2, walkU),
              0.22,
              THREE.MathUtils.lerp(70, 82.8, walkU)
            );
            heroYaw = lerpAngle(
              0.26,
              Math.atan2(3.8, 12.8),
              THREE.MathUtils.smoothstep(frac, prepEnd, prepEnd + 0.12)
            );
            heroWalking = isPlaying;
            heroHands = false;
            walkScale = 0.88;
          }

          if (isOverhead) {
            _camGoalPos.set(-22, 28, 96);
            _camGoalTarget.set(_heroPos.x, 3.2, _heroPos.z - 2);
          } else {
            _camGoalPos.set(_heroPos.x + 4.4, 3.85, _heroPos.z + 8.6);
            _camGoalTarget.set(_heroPos.x, _heroPos.y + 1.38, _heroPos.z);
          }
        } else {
          // haram_tahallul_umrah:
          // 0.00..0.24: Mount Marwah summit inside Haram (barefoot, Ihram, Marwah Dua)
          // 0.185..0.295: Black Fade Cut #1 to exterior plaza
          // 0.24..0.885: Exterior Barber Plaza (footwear visible); enter Barber Shop in Ihram, exit in Thobe + Shemagh + Shoes + trimmed hair
          // 0.885..1.00: Black Fade Transition #2 into Morning of 8 Dhul-Hijjah (Day of Tarwiyah)
          const isFemaleHero = charType === 'woman' || charType === 'child_f';
          const isBarberScene = frac >= 0.24;

          if (frac >= 0.185 && frac <= 0.295) {
            blackFadeOpacity =
              frac < 0.228
                ? THREE.MathUtils.smoothstep(frac, 0.185, 0.228)
                : frac <= 0.252
                  ? 1
                  : 1 - THREE.MathUtils.smoothstep(frac, 0.252, 0.295);
          } else if (frac >= 0.885) {
            blackFadeOpacity = THREE.MathUtils.smoothstep(frac, 0.885, 0.985);
          }

          if (!isBarberScene) {
            const marwahKaabaYaw = Math.atan2(-masaX, MASA_SUMMIT_STAND_Z);
            if (frac < 0.065) {
              sampleSaiPoint(6, 1, _heroNext);
              const stepUp = THREE.MathUtils.smoothstep(frac, 0, 0.065);
              const hx = THREE.MathUtils.lerp(_heroNext.x, masaX, stepUp);
              const hz = THREE.MathUtils.lerp(_heroNext.z, -MASA_SUMMIT_STAND_Z, stepUp);
              _heroPos.set(hx, getMasaGroundHeightAt(hx, hz), hz);
              heroWalking = isPlaying;
              heroYaw = lerpAngle(Math.PI, marwahKaabaYaw, THREE.MathUtils.smoothstep(frac, 0.015, 0.075));
              heroHands = false;
            } else {
              _heroPos.set(masaX, MASA_ROCK_SUMMIT_Y, -MASA_SUMMIT_STAND_Z);
              heroYaw =
                frac < 0.085
                  ? lerpAngle(Math.PI, marwahKaabaYaw, THREE.MathUtils.smoothstep(frac, 0.015, 0.075))
                  : marwahKaabaYaw;
              heroHands = frac < 0.195;
            }
            curIdtiba = false;
            curHairShort = false;
            curHairStyle = 'long';
            curTrimming = false;
            curRegularClothes = false;
            curBarefoot = true; // Strictly barefoot inside Masjid al-Haram
            curFootwear = 'barefoot';
            if (isOverhead) {
              _camGoalPos.set(masaX + Math.sin(frac * 1.4) * 3, 40, -56);
              _camGoalTarget.set(masaX, 2.8, -MASA_SUMMIT_STAND_Z);
            } else {
              const marwahCamX = (isPortrait ? masaX - 2.1 : masaX - 1.5) + Math.sin(frac * 1.3) * 1.5;
              const marwahCamY = isPortrait ? 4.35 : 4.25;
              const marwahCamZ = isPortrait ? -57.95 : -58.6;
              _camGoalPos.set(marwahCamX, marwahCamY, marwahCamZ);
              _camGoalTarget.set(_heroPos.x, _heroPos.y + 1.32, _heroPos.z);
            }
          } else if (isFemaleHero) {
            const femalePlazaX = -25.5;
            let hz = -118.5;
            if (frac < 0.305) {
              hz = -118.5;
              heroYaw = Math.PI;
              heroWalking = false;
            } else if (frac <= 0.44) {
              const stepU = THREE.MathUtils.smoothstep(frac, 0.305, 0.44);
              hz = THREE.MathUtils.lerp(-118.5, -122.0, stepU);
              heroYaw = Math.PI;
              heroWalking = isPlaying;
            } else {
              hz = -122.0;
              heroYaw = lerpAngle(Math.PI, Math.PI * 0.9, THREE.MathUtils.smoothstep(frac, 0.44, 0.48));
              heroWalking = false;
            }

            _heroPos.set(femalePlazaX, 0, hz);
            curIdtiba = false;
            curHairShort = false;
            curTrimming = frac >= 0.46 && frac < 0.72;
            curRegularClothes = frac >= 0.72;
            curBarefoot = false; // Footwear shown outdoors
            heroHands = frac >= 0.74 && frac < 0.88;

            if (isOverhead) {
              _camGoalPos.set(femalePlazaX, 26, -112);
              _camGoalTarget.set(femalePlazaX, 1.0, -122.0);
            } else {
              const camEase = THREE.MathUtils.smoothstep(frac, 0.305, 0.56);
              _camGoalPos.set(
                THREE.MathUtils.lerp(
                  femalePlazaX + (isPortrait ? 1.7 : 1.5),
                  femalePlazaX + (isPortrait ? 1.4 : 1.25),
                  camEase
                ),
                THREE.MathUtils.lerp(isPortrait ? 2.65 : 2.5, isPortrait ? 2.45 : 2.32, camEase),
                THREE.MathUtils.lerp(
                  isPortrait ? -124.2 : -124.5,
                  isPortrait ? -125.8 : -125.6,
                  camEase
                )
              );
              _camGoalTarget.set(_heroPos.x, _heroPos.y + 1.42, _heroPos.z);
            }
          } else {
            let hz = -115.8;
            if (frac < 0.31) {
              hz = -115.8;
              heroYaw = Math.PI;
              heroWalking = false;
            } else if (frac <= 0.50) {
              const enterT = THREE.MathUtils.smoothstep(frac, 0.31, 0.50);
              hz = THREE.MathUtils.lerp(-115.8, -129.8, enterT);
              heroYaw = Math.PI;
              heroWalking = isPlaying;
            } else if (frac < 0.60) {
              hz = -129.8;
              heroYaw =
                frac < 0.555
                  ? Math.PI
                  : lerpAngle(Math.PI, 0, THREE.MathUtils.smoothstep(frac, 0.555, 0.60));
              heroWalking = false;
            } else if (frac <= 0.82) {
              const exitT = THREE.MathUtils.smoothstep(frac, 0.60, 0.82);
              hz = THREE.MathUtils.lerp(-129.8, -120.2, exitT);
              heroYaw = 0;
              heroWalking = isPlaying;
            } else {
              hz = -120.2;
              heroYaw = lerpAngle(0, 0.14, THREE.MathUtils.smoothstep(frac, 0.82, 0.86));
              heroWalking = false;
            }

            const hy =
              hz <= -126.1
                ? 0.06
                : THREE.MathUtils.lerp(0.06, 0, THREE.MathUtils.clamp((hz + 126.1) / 0.6, 0, 1));
            _heroPos.set(BARBER_CENTER_X, hy, hz);
            heroHands = false;
            curIdtiba = false;
            curTrimming = false;
            curBarefoot = false; // Exterior plaza: sandals in Ihram entering, shoes exiting in regular attire
            const completedTahallul = frac >= 0.54;
            curHairShort = completedTahallul;
            curHairStyle = completedTahallul ? 'shaved' : 'long';
            curRegularClothes = completedTahallul;
            if (completedTahallul) {
              curMaleOutfit = 'thobe';
              curMaleHeadgear = 'none';
              curFootwear = 'dress_shoe';
            }

            if (isOverhead) {
              _camGoalPos.set(BARBER_CENTER_X, 26, -115);
              _camGoalTarget.set(
                BARBER_CENTER_X,
                1.0,
                THREE.MathUtils.clamp(hz + 1.2, -128.5, -119.5)
              );
            } else if (frac < 0.60) {
              const camWalkT = THREE.MathUtils.clamp((frac - 0.31) / 0.19, 0, 1);
              const startCamZ = isPortrait ? -108.8 : -110.2;
              const endCamZ = isPortrait ? -116.4 : -117.6;
              _camGoalPos.set(
                THREE.MathUtils.lerp(
                  BARBER_CENTER_X + (isPortrait ? 1.5 : 1.35),
                  BARBER_CENTER_X + (isPortrait ? 1.05 : 0.95),
                  camWalkT
                ),
                THREE.MathUtils.lerp(isPortrait ? 2.85 : 2.65, isPortrait ? 2.55 : 2.45, camWalkT),
                THREE.MathUtils.lerp(startCamZ, endCamZ, camWalkT)
              );
              _camGoalTarget.set(_heroPos.x, _heroPos.y + 1.40, _heroPos.z);
            } else {
              const camExitT = THREE.MathUtils.smoothstep(frac, 0.60, 0.84);
              const fromX = BARBER_CENTER_X + (isPortrait ? 1.05 : 0.95);
              const toX = BARBER_CENTER_X + (isPortrait ? 1.25 : 1.12);
              const fromY = isPortrait ? 2.55 : 2.45;
              const toY = isPortrait ? 2.38 : 2.26;
              const fromZ = isPortrait ? -116.4 : -117.6;
              const toZ = isPortrait ? -114.6 : -115.6;
              _camGoalPos.set(
                THREE.MathUtils.lerp(fromX, toX, camExitT),
                THREE.MathUtils.lerp(fromY, toY, camExitT),
                THREE.MathUtils.lerp(fromZ, toZ, camExitT)
              );
              _camGoalTarget.set(_heroPos.x, _heroPos.y + 1.46, _heroPos.z);
            }
          }
        }

        haram.setZamzamToSafaPath(false);
        haram.setRitualOverlay(
          activeTawafLap > 0 ? 'tawaf' : activeSaiLap > 0 ? 'sai' : 'none',
          activeTawafLap,
          activeSaiLap
        );
        _haramHeroState.visible = true;
        _haramHeroState.x = _heroPos.x;
        _haramHeroState.y = _heroPos.y;
        _haramHeroState.z = _heroPos.z;
        _haramHeroState.yaw = heroYaw;
        _haramHeroState.walking = heroWalking;
        _haramHeroState.praying = heroPraying;
        _haramHeroState.prayPhase = heroPrayPhase;
        _haramHeroState.raisingHands = heroHands;
        _haramHeroState.pointingRightHand = heroPointingRight;
        _haramHeroState.drinking = heroDrinking;
        _haramHeroState.harwalah = heroHarwalah;
        _haramHeroState.idtiba = curIdtiba;
        _haramHeroState.hairShort = curHairShort;
        _haramHeroState.hairStyle = curHairStyle;
        _haramHeroState.trimmingHair = curTrimming;
        _haramHeroState.wearingRegularClothes = curRegularClothes;
        _haramHeroState.barefoot = curBarefoot;
        _haramHeroState.maleOutfit = curMaleOutfit;
        _haramHeroState.maleHeadgear = curRegularClothes ? curMaleHeadgear : 'none';
        _haramHeroState.footwear = curBarefoot ? 'barefoot' : curFootwear;
        _haramHeroState.characterType = charType;
        _haramHeroState.walkSpeedScale = walkScale;
        haram.setTourHeroState(_haramHeroState);

        camera.updateMatrixWorld();
        _projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        _frustum.setFromProjectionMatrix(_projScreenMatrix);

        haram.update(
          elapsed,
          isPlaying,
          spd,
          step.ritualKind,
          activeLapTimeFrac,
          isOverhead,
          frac,
          camera.position,
          qualityCtrl.state,
          _frustum
        );
        haram.getTourHeroPosition(_heroFocusVec);
        _heroFocusVec.y += 1.35;

        if (!isOverhead) {
          if (step.ritualKind.includes('tawaf') && frac < activeTawafEnd) {
            _camGoalPos.x += _heroFocusVec.x - _heroPos.x;
            _camGoalPos.z += _heroFocusVec.z - _heroPos.z;
          }
        }
        _camGoalTarget.copy(_heroFocusVec);
      } else {
        // -------------------------------------------------------------------
        // MASHAIR OUTSIDE HARAM — SMOOTH WALKING, CHOREOGRAPHY & AUTO-ACTIONS
        // -------------------------------------------------------------------
        const activeMashair = ensureMashair();
        if (!activeMashair) {
          if (isSoftwareGl) {
            timerId = window.setTimeout(() => {
              rafId = requestAnimationFrame(tick);
            }, 24);
          } else {
            rafId = requestAnimationFrame(tick);
          }
          return;
        }
        const outsideSite = step.site as MashairOutsideId;
        let hx = 0;
        let hy = 0.06;
        let hz = 12;
        let hYaw = Math.PI;
        let hWalking = false;
        let hPraying = false;
        let hPrayPhase = 0;
        let hHands = false;
        let hCrouch = false;
        let hTrimming = false;
        const isFemaleMashair = heroCharRef.current === 'woman' || heroCharRef.current === 'child_f';
        let hHairShort = !isFemaleMashair && step.hairShort;
        let hHairStyle: HeroHairStyle = isFemaleMashair
          ? 'long'
          : step.hairShort
            ? 'shaved'
            : 'long';
        let hRegular = step.wearingRegularClothes;
        let hMaleOutfit: MaleOutfitStyle = 'thobe';
        let hMaleHeadgear: MaleHeadgearStyle = hRegular ? 'taqiyah' : 'none';
        let hBarefoot = false;
        let hFootwear: FootwearStyle | undefined = undefined;
        let curPillar: JamaratPillarId = activePillarRef.current;

        if (step.ritualKind === 'mina_tarwiyah') {
          // Walk along central Mina avenue onto Masjid Al-Khayf courtyard prayer carpet (x = 0, z = -57.5)
          const walkEnd = 0.28;
          const u = THREE.MathUtils.clamp(frac / walkEnd, 0, 1);
          hx = 0;
          hz = THREE.MathUtils.lerp(24, MASHAIR_SITE_COORDS.khayfCarpetTargetZ, u);
          const stepUpPlinth = THREE.MathUtils.smoothstep(-hz, 53.4, 54.4);
          const stepOnCarpet = THREE.MathUtils.smoothstep(-hz, 55.1, 55.7);
          hy = 0.08 + stepUpPlinth * 0.62 + stepOnCarpet * 0.05;
          hYaw = Math.PI;
          hWalking = isPlaying && frac < walkEnd;
          hPraying = frac >= walkEnd;
          hBarefoot = (Math.abs(hx) <= 19.0 && hz <= -55.45) || hPraying;
          if (hPraying) {
            hPrayPhase = THREE.MathUtils.clamp((frac - walkEnd) / (1 - walkEnd), 0, 1);
          }

          if (isOverhead) {
            _camGoalPos.set(22, 42, hz + 28);
            _camGoalTarget.set(0, 3, hz - 6);
          } else {
            _camGoalPos.set(4.8, hy + 3.9, hz + 9.2);
            _camGoalTarget.set(hx, hy + 1.35, hz);
          }
        } else if (step.ritualKind === 'hady_sacrifice') {
          // Walk straight north along dedicated Eastern Hady Road and stop cleanly >2m in front of entrance portico pillars
          const walkEnd = 0.42;
          const u = THREE.MathUtils.clamp(frac / walkEnd, 0, 1);
          hx = MASHAIR_SITE_COORDS.hadyX;
          hz = THREE.MathUtils.lerp(38, MASHAIR_SITE_COORDS.hadyZ + 5.6, u);
          const onHadyFloor = THREE.MathUtils.smoothstep(
            MASHAIR_SITE_COORDS.hadyZ + 8.5 - hz,
            -0.2,
            0.8
          );
          hy = 0.08 + onHadyFloor * 0.28;
          hYaw = Math.PI;
          hWalking = isPlaying && frac < walkEnd;
          hHands = frac >= walkEnd;

          if (isPlaying && frac >= 0.6 && autoHadyConfirmedRef.current !== step.id) {
            autoHadyConfirmedRef.current = step.id;
            setHadyCompleted(true);
            showTakbeerBannerRef.current(
              isEnRef.current
                ? 'Hady Confirmed via Saudi Adahi Project ✓'
                : 'تم تأكيد نسك الهدي عبر مشروع المملكة للإفادة من الهدي والأضاحي ✓'
            );
          }

          if (isOverhead) {
            _camGoalPos.set(MASHAIR_SITE_COORDS.hadyX + 16, 24, MASHAIR_SITE_COORDS.hadyZ + 26);
            _camGoalTarget.set(MASHAIR_SITE_COORDS.hadyX, 2.5, MASHAIR_SITE_COORDS.hadyZ - 1);
          } else {
            _camGoalPos.set(hx + 6.0, hy + 4.0, hz + 10.4);
            _camGoalTarget.set(hx, hy + 1.45, hz - 2.0);
          }
        } else if (step.ritualKind === 'halq_tahallul_asghar') {
          if (isFemaleMashair) {
            // Women remain in a quiet, private Mina tent-courtyard spot well away from men's barber shops and trim ~1–2 cm
            const walkEnd = 0.34;
            if (frac < 0.08) {
              hx = 4;
              hz = 24;
              hYaw = Math.PI;
              hWalking = false;
            } else if (frac <= walkEnd) {
              const stepU = THREE.MathUtils.smoothstep(frac, 0.08, walkEnd);
              hx = THREE.MathUtils.lerp(4, 2, stepU);
              hz = THREE.MathUtils.lerp(24, 16, stepU);
              hYaw = Math.atan2(-2, -8);
              hWalking = isPlaying;
            } else {
              hx = 2;
              hz = 16;
              hYaw = lerpAngle(
                Math.atan2(-2, -8),
                Math.PI * 0.9,
                THREE.MathUtils.smoothstep(frac, walkEnd, walkEnd + 0.06)
              );
              hWalking = false;
            }
            hy = 0.08;
            hTrimming = frac >= 0.36 && frac < 0.72;
            hHands = frac >= 0.72 && frac < 0.92;
            hHairShort = false;
            hHairStyle = 'long';
            hRegular = frac >= 0.72;
            hMaleHeadgear = 'none';
            hBarefoot = false;

            if (isOverhead) {
              _camGoalPos.set(16, 22, 28);
              _camGoalTarget.set(2, 1.4, 16);
            } else {
              const camEase = THREE.MathUtils.smoothstep(frac, 0.08, 0.44);
              _camGoalPos.set(
                hx + THREE.MathUtils.lerp(isPortrait ? 1.7 : 1.5, isPortrait ? 1.4 : 1.25, camEase),
                THREE.MathUtils.lerp(isPortrait ? 2.65 : 2.5, isPortrait ? 2.45 : 2.32, camEase),
                hz + THREE.MathUtils.lerp(isPortrait ? -2.4 : -2.6, isPortrait ? -3.6 : -3.4, camEase)
              );
              _camGoalTarget.set(hx, hy + 1.42, hz);
            }
          } else {
            // Men walk straight along West Halq Avenue into the illuminated Barber Shop, shave/trim, and exit in crisp Thobe
            const barberX = MASHAIR_SITE_COORDS.halqX;
            const barberZ = MASHAIR_SITE_COORDS.halqZ;
            let relZ = 13.5;
            if (frac < 0.08) {
              relZ = 13.5;
              hYaw = Math.PI;
              hWalking = false;
            } else if (frac <= 0.36) {
              const enterT = THREE.MathUtils.smoothstep(frac, 0.08, 0.36);
              relZ = THREE.MathUtils.lerp(13.5, 0.2, enterT);
              hYaw = Math.PI;
              hWalking = isPlaying;
            } else if (frac < 0.54) {
              relZ = 0.2;
              hYaw =
                frac < 0.48
                  ? Math.PI
                  : lerpAngle(Math.PI, 0, THREE.MathUtils.smoothstep(frac, 0.48, 0.54));
              hWalking = false;
            } else if (frac <= 0.86) {
              const exitT = THREE.MathUtils.smoothstep(frac, 0.54, 0.86);
              relZ = THREE.MathUtils.lerp(0.2, 8.8, exitT);
              hYaw = 0;
              hWalking = isPlaying;
            } else {
              relZ = 8.8;
              hYaw = lerpAngle(0, 0.14, THREE.MathUtils.smoothstep(frac, 0.86, 0.91));
              hWalking = false;
            }

            hx = barberX;
            hz = barberZ + relZ;
            hy =
              relZ <= 3.9
                ? 0.14
                : THREE.MathUtils.lerp(0.14, 0.08, THREE.MathUtils.clamp((relZ - 3.9) / 0.6, 0, 1));
            hHands = false;
            hTrimming = false;
            hBarefoot = false;
            const isTamattuPreHalq = hajjTypeRef.current === 'tamattu';
            const completedTahallul = frac >= 0.45;
            hHairShort = completedTahallul;
            hHairStyle = completedTahallul
              ? 'shaved'
              : isTamattuPreHalq
                ? 'short_stubble'
                : 'long';
            hRegular = completedTahallul;
            if (completedTahallul) {
              hMaleOutfit = 'thobe';
              hMaleHeadgear = 'none';
              hFootwear = 'dress_shoe';
            } else {
              hMaleHeadgear = 'none';
              hFootwear = 'sandal';
            }

            if (isOverhead) {
              _camGoalPos.set(barberX, 26, barberZ + 15);
              _camGoalTarget.set(
                barberX,
                1.0,
                THREE.MathUtils.clamp(hz + 1.2, barberZ + 1.5, barberZ + 10.5)
              );
            } else if (frac < 0.54) {
              const camWalkT = THREE.MathUtils.clamp((frac - 0.08) / 0.28, 0, 1);
              const startCamZ = barberZ + (isPortrait ? 20.8 : 19.5);
              const endCamZ = barberZ + (isPortrait ? 13.6 : 12.4);
              _camGoalPos.set(
                THREE.MathUtils.lerp(
                  barberX + (isPortrait ? 1.5 : 1.35),
                  barberX + (isPortrait ? 1.05 : 0.95),
                  camWalkT
                ),
                THREE.MathUtils.lerp(isPortrait ? 2.85 : 2.65, isPortrait ? 2.55 : 2.45, camWalkT),
                THREE.MathUtils.lerp(startCamZ, endCamZ, camWalkT)
              );
              _camGoalTarget.set(hx, hy + 1.40, hz);
            } else {
              const camExitT = THREE.MathUtils.smoothstep(frac, 0.54, 0.87);
              const fromX = barberX + (isPortrait ? 1.05 : 0.95);
              const toX = barberX + (isPortrait ? 1.25 : 1.12);
              const fromY = isPortrait ? 2.55 : 2.45;
              const toY = isPortrait ? 2.40 : 2.28;
              const fromZ = barberZ + (isPortrait ? 13.6 : 12.4);
              const toZ = barberZ + (isPortrait ? 14.8 : 13.7);
              _camGoalPos.set(
                THREE.MathUtils.lerp(fromX, toX, camExitT),
                THREE.MathUtils.lerp(fromY, toY, camExitT),
                THREE.MathUtils.lerp(fromZ, toZ, camExitT)
              );
              _camGoalTarget.set(hx, hy + 1.48, hz);
            }
          }
        } else if (step.ritualKind === 'arafat_wuquf') {
          // Stand in the open Arafat plain (well clear of rocky boulders) facing Qiblah toward Masjid Namirah / Makkah
          const walkEnd = 0.34;
          const u = THREE.MathUtils.clamp(frac / walkEnd, 0, 1);
          hx = THREE.MathUtils.lerp(-14, -5, u);
          hy = 0.005;
          hz = THREE.MathUtils.lerp(36, 30, u);
          const qiblahYaw = Math.atan2(-76 - hx, 6 - hz);
          const walkYaw = Math.atan2(9, -6);
          hYaw = u < 0.85 ? walkYaw : lerpAngle(walkYaw, qiblahYaw, (u - 0.85) / 0.15);
          hWalking = isPlaying && frac < walkEnd;
          hHands = frac >= walkEnd;

          if (isOverhead) {
            _camGoalPos.set(-20, 34, 62);
            _camGoalTarget.set(-6, 4, 18);
          } else {
            _camGoalPos.set(hx + (isPortrait ? 6.8 : 7.2), 4.1, hz + (isPortrait ? 9.8 : 8.6));
            _camGoalTarget.set(hx, hy + 1.35, hz);
          }
        } else if (step.ritualKind === 'muzdalifah_night') {
          // 0..0.16 arrive at prayer mat -> 0.16..0.78 pray complete 2-Rak'ah prayer -> 0.78..0.83 walk to pebbles -> 0.83..0.95 crouch & collect pebbles -> 0.95..1.0 Mash'ar Dua
          if (frac < 0.16) {
            const u = frac / 0.16;
            hx = THREE.MathUtils.lerp(-6, 0, u);
            hz = THREE.MathUtils.lerp(22, 6, u);
            hYaw = Math.atan2(6, -16);
            hWalking = isPlaying;
          } else if (frac < 0.78) {
            hx = 0;
            hz = 6;
            hYaw = Math.PI;
            hPraying = true;
            hPrayPhase = THREE.MathUtils.clamp((frac - 0.16) / 0.62, 0, 1);
          } else if (frac < 0.83) {
            const u = (frac - 0.78) / 0.05;
            hx = THREE.MathUtils.lerp(0, 1.4, u);
            hz = THREE.MathUtils.lerp(6, 14.0, u);
            hYaw = Math.atan2(1.4, 8.0);
            hWalking = isPlaying;
          } else if (frac < 0.95) {
            hx = 1.4;
            hz = 14.0;
            hYaw = Math.PI * 0.45;
            hCrouch = true;
            if (isPlaying && autoMuzdalifahPickedRef.current !== step.id) {
              autoMuzdalifahPickedRef.current = step.id;
              activeMashair.triggerPickPebbles();
              setPebblesCollected((prev) => Math.min(70, prev + 7));
              showTakbeerBannerRef.current(
                isEnRef.current ? 'Picked 7 pebbles at Muzdalifah' : 'تم التقاط 7 حصيات من مزدلفة'
              );
            }
          } else {
            hx = 1.4;
            hz = 14.0;
            hYaw = Math.PI;
            hHands = true;
          }
          const muzCarpetT =
            THREE.MathUtils.smoothstep(2.95 - Math.abs(hx), 0, 0.45) *
            THREE.MathUtils.smoothstep(hz, 3.85, 4.35) *
            THREE.MathUtils.smoothstep(8.15, 7.65, hz);
          hy = 0.005 + muzCarpetT * 0.05;
          hBarefoot = (Math.abs(hx) <= 2.9 && hz >= 3.95 && hz <= 8.05) || hPraying;

          if (isOverhead) {
            _camGoalPos.set(16, 26, 34);
            _camGoalTarget.set(1, 2, 0);
          } else {
            _camGoalPos.set(hx + 6.5, 4.2, hz + 9.2);
            _camGoalTarget.set(hx, hy + 1.25, hz);
          }
        } else {
          // JAMARAT (THIRD-PERSON CHARACTER VISIBILITY GUARANTEED ACROSS ALL PILLARS & ALL DAYS)
          const pillars = step.jamaratPillars || ['aqabah'];
          const segTotal = pillars.length;
          const segF = frac * segTotal;
          const pIdx = isPlaying
            ? Math.min(segTotal - 1, Math.floor(segF))
            : Math.min(segTotal - 1, activePillarIdxRef.current);
          const segU = isPlaying ? segF - pIdx : 0.45;
          curPillar = pillars[pIdx];

          if (isPlaying && pIdx !== activePillarIdxRef.current) {
            activePillarIdxRef.current = pIdx;
            setActivePillarIdx(pIdx);
          }

          const targetZ = PILLAR_Z[curPillar] + 11.8;
          const prevZ =
            pIdx === 0
              ? curPillar === 'aqabah'
                ? -26
                : 68
              : PILLAR_Z[pillars[pIdx - 1]] + 11.8;
          const walkPhaseEnd = 0.22;
          const throwPhaseEnd = segTotal > 1 ? 0.72 : 0.80;
          const hasPostDua = curPillar === 'sughra' || curPillar === 'wusta';
          let duaCamBlend = 0;

          if (isPlaying) {
            if (segU < walkPhaseEnd) {
              const wu = segU / walkPhaseEnd;
              // Advance forward along clear East (+X) corridor past the previous Jamrah onto the next throwing line
              const startX = pIdx > 0 ? (pillars[pIdx - 1] === 'aqabah' ? 0 : 15.8) : 0;
              const startZ = pIdx > 0 ? PILLAR_Z[pillars[pIdx - 1]] - 3.5 : prevZ;
              if (pIdx > 0) {
                hx = THREE.MathUtils.lerp(startX, 0, wu) + Math.sin(wu * Math.PI) * 4.0;
                hz = THREE.MathUtils.lerp(startZ, targetZ, wu);
                const nextWu = Math.min(1, wu + 0.03);
                const nextX =
                  THREE.MathUtils.lerp(startX, 0, nextWu) + Math.sin(nextWu * Math.PI) * 4.0;
                const nextZ = THREE.MathUtils.lerp(startZ, targetZ, nextWu);
                hYaw =
                  wu > 0.82
                    ? lerpAngle(Math.atan2(nextX - hx, nextZ - hz), Math.PI, (wu - 0.82) / 0.18)
                    : Math.atan2(nextX - hx, nextZ - hz);
                // Smoothly glide camera from previous Dua front-3/4 angle back to Third-Person throwing angle
                duaCamBlend = 1 - THREE.MathUtils.smoothstep(wu, 0.0, 0.55);
              } else {
                hx = 0;
                hz = THREE.MathUtils.lerp(prevZ, targetZ, wu);
                hYaw = Math.PI;
              }
              hWalking = true;
              if (standingDuaRef.current) setStandingDuaAfterStoning(false);
              const moveToastKey = `${step.id}-${curPillar}`;
              if (autoJamaratMoveToastRef.current !== moveToastKey) {
                autoJamaratMoveToastRef.current = moveToastKey;
                const pNum = curPillar === 'sughra' ? 1 : curPillar === 'wusta' ? 2 : 3;
                showTakbeerBannerRef.current(
                  isEnRef.current
                    ? `${pNum}. Heading to ${PILLAR_LABELS[curPillar].en}`
                    : `${pNum}. التوجه إلى ${PILLAR_LABELS[curPillar].ar}`
                );
              }
            } else if (segU < throwPhaseEnd) {
              hx = 0;
              hz = targetZ;
              hYaw = Math.PI;
              if (standingDuaRef.current) setStandingDuaAfterStoning(false);
            } else if (hasPostDua) {
              // After Sughra / Wusta: advance slightly past the Jamrah onto clear ground (+X corridor, -Z ahead),
              // turn body & face toward Qiblah (-Z, Makkah) with the Jamrah on his LEFT (-X), and raise hands in Dua
              const duaU = (segU - throwPhaseEnd) / (1 - throwPhaseEnd);
              const walkEndU = 0.34;
              const stepT = THREE.MathUtils.smoothstep(duaU, 0, walkEndU);
              const p0x = 0;
              const p0z = targetZ;
              const p1x = 17.6;
              const p1z = PILLAR_Z[curPillar] + 6.5;
              const p2x = 15.8;
              const p2z = PILLAR_Z[curPillar] - 3.5;
              const invT = 1 - stepT;
              hx = invT * invT * p0x + 2 * invT * stepT * p1x + stepT * stepT * p2x;
              hz = invT * invT * p0z + 2 * invT * stepT * p1z + stepT * stepT * p2z;
              const dBx = 2 * invT * (p1x - p0x) + 2 * stepT * (p2x - p1x);
              const dBz = 2 * invT * (p1z - p0z) + 2 * stepT * (p2z - p1z);
              const pathYaw = Math.hypot(dBx, dBz) > 1e-3 ? Math.atan2(dBx, dBz) : Math.PI;
              const arriveYaw = Math.atan2(p2x - p1x, p2z - p1z);
              const qiblahYaw = Math.PI;
              hYaw =
                duaU < walkEndU
                  ? lerpAngle(Math.PI, pathYaw, THREE.MathUtils.smoothstep(duaU, 0, 0.08))
                  : lerpAngle(
                      arriveYaw,
                      qiblahYaw,
                      THREE.MathUtils.smoothstep(duaU, walkEndU - 0.04, 0.46)
                    );
              hWalking = duaU < walkEndU;
              hHands = duaU >= 0.40;
              duaCamBlend = THREE.MathUtils.smoothstep(duaU, 0.0, 0.50);
              if (!standingDuaRef.current) setStandingDuaAfterStoning(true);
              const duaToastKey = `${step.id}-${curPillar}`;
              if (duaU >= 0.40 && autoJamaratDuaToastRef.current !== duaToastKey) {
                autoJamaratDuaToastRef.current = duaToastKey;
                showTakbeerBannerRef.current(
                  isEnRef.current
                    ? 'Standing facing Qiblah raising hands in Dua'
                    : 'الوقوف للدعاء مستقبل القبلة بعد الرمي'
                );
              }
            } else {
              // After Grand Jamrah (Aqabah): curve smoothly around the OUTSIDE of the elliptical concrete basin wall
              const depU = (segU - throwPhaseEnd) / (1 - throwPhaseEnd);
              const invD = 1 - depU;
              const a0x = 0;
              const a0z = targetZ;
              const a1x = -17.2;
              const a1z = targetZ - 1.4;
              const a2x = -16.8;
              const a2z = -50.0;
              hx = invD * invD * a0x + 2 * invD * depU * a1x + depU * depU * a2x;
              hz = invD * invD * a0z + 2 * invD * depU * a1z + depU * depU * a2z;
              const dAx = 2 * invD * (a1x - a0x) + 2 * depU * (a2x - a1x);
              const dAz = 2 * invD * (a1z - a0z) + 2 * depU * (a2z - a1z);
              const arcYaw = Math.hypot(dAx, dAz) > 1e-3 ? Math.atan2(dAx, dAz) : Math.PI;
              hYaw = lerpAngle(Math.PI, arcYaw, THREE.MathUtils.smoothstep(depU, 0, 0.14));
              hWalking = true;
              hHands = false;
              if (standingDuaRef.current) setStandingDuaAfterStoning(false);
            }
          } else {
            // Paused / manual interactive inspection mode
            curPillar = activePillarRef.current;
            hx = standingDuaRef.current ? 15.8 : 0;
            hz = standingDuaRef.current ? PILLAR_Z[curPillar] - 3.5 : PILLAR_Z[curPillar] + 11.8;
            hYaw = Math.PI;
            hHands = standingDuaRef.current;
            duaCamBlend = standingDuaRef.current ? 1 : 0;
          }
          hy = 0.005;

          if (isOverhead) {
            _camGoalPos.set(17, 21.0, PILLAR_Z[curPillar] + 24);
            _camGoalTarget.set(hx * 0.5, 2.0, PILLAR_Z[curPillar] + 5.0);
          } else {
            const throwCamOffX = isPortrait ? 5.6 : 4.8;
            const throwCamOffY = isPortrait ? 3.8 : 3.4;
            const throwCamOffZ = isPortrait ? 8.2 : 6.8;
            const duaCamOffX = isPortrait ? 6.4 : 6.2;
            const duaCamOffY = isPortrait ? 3.35 : 3.0;
            const duaCamOffZ = isPortrait ? -4.8 : -4.4;
            const camAng = lerpAngle(
              Math.atan2(throwCamOffX, throwCamOffZ),
              Math.atan2(duaCamOffX, duaCamOffZ),
              duaCamBlend
            );
            const camDistXZ = THREE.MathUtils.lerp(
              Math.hypot(throwCamOffX, throwCamOffZ),
              Math.hypot(duaCamOffX, duaCamOffZ),
              duaCamBlend
            );
            _camGoalPos.set(
              hx + Math.sin(camAng) * camDistXZ,
              hy + THREE.MathUtils.lerp(throwCamOffY, duaCamOffY, duaCamBlend),
              hz + Math.cos(camAng) * camDistXZ
            );
            _camGoalTarget.set(
              THREE.MathUtils.lerp(hx * 0.85, hx, duaCamBlend),
              hy + THREE.MathUtils.lerp(1.45, 1.4, duaCamBlend),
              hz + THREE.MathUtils.lerp(-2.2, -0.8, duaCamBlend)
            );
          }
        }

        _mashairHeroPos[0] = hx;
        _mashairHeroPos[1] = hy;
        _mashairHeroPos[2] = hz;
        _mashairHeroCfg.site = outsideSite;
        _mashairHeroCfg.characterType = heroCharRef.current;
        _mashairHeroCfg.hairShort = hHairShort;
        _mashairHeroCfg.hairStyle = hHairStyle;
        _mashairHeroCfg.trimmingHair = hTrimming;
        _mashairHeroCfg.wearingRegularClothes = hRegular;
        _mashairHeroCfg.barefoot = hBarefoot;
        _mashairHeroCfg.maleOutfit = hMaleOutfit;
        _mashairHeroCfg.maleHeadgear = hRegular ? hMaleHeadgear : 'none';
        _mashairHeroCfg.footwear = hBarefoot ? 'barefoot' : hFootwear;
        _mashairHeroCfg.praying = hPraying;
        _mashairHeroCfg.prayPhase = hPrayPhase;
        _mashairHeroCfg.raisingHands = hHands;
        _mashairHeroCfg.crouching = hCrouch;
        _mashairHeroCfg.walking = hWalking;
        _mashairHeroCfg.activePillar = curPillar;
        _mashairHeroCfg.yaw = hYaw;
        activeMashair.setHeroConfig(_mashairHeroCfg);

        // Trigger Jamarat pebble throws right after hero position is synced for the active Jamrah
        if (outsideSite === 'jamarat' && isPlaying) {
          const pillars = step.jamaratPillars || ['aqabah'];
          const segTotal = pillars.length;
          const segF = frac * segTotal;
          const pIdx = Math.min(segTotal - 1, Math.floor(segF));
          const segU = segF - pIdx;
          const walkPhaseEnd = 0.22;
          const throwPhaseEnd = segTotal > 1 ? 0.72 : 0.80;
          if (segU >= walkPhaseEnd && segU < throwPhaseEnd) {
            const throwU = (segU - walkPhaseEnd) / (throwPhaseEnd - walkPhaseEnd);
            const targetCount = Math.min(7, Math.floor(throwU * 7) + 1);
            const prevSent = autoPebbleStateRef.current.lastCountByPillar[curPillar] || 0;
            if (targetCount > prevSent) {
              for (let c = prevSent + 1; c <= targetCount; c++) {
                activeMashair.triggerPebbleThrow(curPillar);
              }
              autoPebbleStateRef.current.lastCountByPillar[curPillar] = targetCount;
              setJamaratCounts((prev) => ({ ...prev, [curPillar]: targetCount }));
              heroTakbirNow = true;
              showTakbeerBannerRef.current(
                isEnRef.current
                  ? `Allahu Akbar! Pebble ${targetCount} / 7`
                  : `الله أكبر! رمي الحصاة ${targetCount} / 7`
              );
            }
          }
        }

        camera.updateMatrixWorld();
        _projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        _frustum.setFromProjectionMatrix(_projScreenMatrix);

        activeMashair.update(
          isPlaying ? rawDt * spd : rawDt * 0.25,
          elapsed,
          isPlaying,
          spd,
          camera.position,
          qualityCtrl.state,
          _frustum,
          step.ritualKind,
          isOverhead
        );
        _heroFocusVec.set(hx, hy + 1.35, hz);
        _camGoalTarget.copy(_heroFocusVec);
      }

      // ---------------------------------------------------------------------
      // CONTEXT-AWARE FLOATING OVERHEAD DUAS ABOVE THE PILGRIM (ALL 17 STEPS)
      // ---------------------------------------------------------------------
      let nextDua: OverheadDuaState | null = null;
      if (tourPhaseRef.current === 'active') {
        const rk = step.ritualKind;
        if (rk === 'miqat') {
          const ht = hajjTypeRef.current;
          const niyyahAr =
            ht === 'qiran'
              ? 'لَبَّيْكَ اللَّهُمَّ عُمْرَةً وَحَجًّا'
              : ht === 'ifrad'
                ? 'لَبَّيْكَ اللَّهُمَّ حَجًّا'
                : 'لَبَّيْكَ اللَّهُمَّ عُمْرَةً';
          const niyyahEn =
            ht === 'qiran'
              ? 'Labbayka Allahumma ‘Umratan wa Hajjan'
              : ht === 'ifrad'
                ? 'Labbayka Allahumma Hajjan'
                : 'Labbayka Allahumma ‘Umrah';
          nextDua =
            frac < 0.72
              ? {
                  key: `miqat-niyyah-${ht}`,
                  badgeAr: 'عقد نية الإحرام والتلبية',
                  badgeEn: 'Ihram Intention & Talbiyah',
                  textAr: `${niyyahAr} · لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ`,
                  textEn: `${niyyahEn} · Here I am, O Allah, here I am!`,
                  tone: 'gold',
                }
              : {
                  key: 'miqat-talbiyah-walk',
                  badgeAr: 'التلبية أثناء التوجه لمكة',
                  badgeEn: 'Reciting Talbiyah Toward Makkah',
                  textAr:
                    'لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ',
                  textEn: 'Labbayka Allahumma Labbayk, Labbayka la sharika laka Labbayk.',
                  tone: 'emerald',
                };
        } else if (rk === 'makkah_reihram') {
          nextDua =
            frac < 0.56
              ? {
                  key: 'makkah-reihram-talbiyah',
                  badgeAr: 'صباح 8 ذو الحجة · الإحرام بالحج والتلبية',
                  badgeEn: '8 Dhul-Hijjah · Hajj Ihram & Talbiyah',
                  textAr:
                    'لَبَّيْكَ اللَّهُمَّ حَجًّا · لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ',
                  textEn: 'Labbayka Allahumma Hajjan · Here I am, O Allah, here I am.',
                  tone: 'gold',
                }
              : {
                  key: 'makkah-reihram-to-mina',
                  badgeAr: 'يوم التروية · التوجه إلى مشعر منى',
                  badgeEn: 'Day of Tarwiyah · Departing Toward Mina',
                  textAr:
                    'لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ · الانطلاق إلى مِنى مُحْرِماً ملبّياً',
                  textEn: 'Departing in white Ihram toward Mina while reciting Talbiyah.',
                  tone: 'emerald',
                };
        } else if (
          rk === 'haram_tawaf_umrah' ||
          rk === 'haram_tawaf_qudum' ||
          rk === 'haram_tawaf_ifadah' ||
          rk === 'haram_tawaf_wada'
        ) {
          if (frac < 0.10) {
            const gateU = frac / 0.10;
            nextDua =
              (rk === 'haram_tawaf_umrah' || rk === 'haram_tawaf_qudum') && gateU < 0.55
                ? {
                    key: `${step.id}-gate-talbiyah`,
                    badgeAr: 'التلبية قبل دخول المسجد الحرام',
                    badgeEn: 'Talbiyah Entering Masjid al-Haram',
                    textAr:
                      'لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ',
                    textEn: 'Labbayka Allahumma Labbayk, Labbayka la sharika laka Labbayk.',
                    tone: 'emerald',
                  }
                : {
                    key: `${step.id}-gate-dua`,
                    badgeAr: 'دعاء دخول المسجد الحرام',
                    badgeEn: 'Entering Masjid al-Haram',
                    textAr:
                      'بِسْمِ اللهِ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى رَسُولِ اللهِ، اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ',
                    textEn: 'O Allah, open for me the gates of Your mercy.',
                    tone: 'emerald',
                  };
          } else if (frac < 0.145) {
            nextDua = {
              key: `${step.id}-bs-start`,
              badgeAr: 'عند الحجر الأسود · بداية الطواف',
              badgeEn: 'At the Black Stone · Start of Tawaf',
              textAr:
                'بِسْمِ اللهِ، وَاللهُ أَكْبَرُ، اللَّهُمَّ إِيمَانًا بِكَ، وَتَصْدِيقًا بِكِتَابِكَ، وَوَفَاءً بِعَهْدِكَ، وَاتِّبَاعًا لِسُنَّةِ نَبِيِّكَ مُحَمَّدٍ ﷺ',
              textEn: 'Bismillahi Allahu Akbar — following the Sunnah of Prophet Muhammad ﷺ.',
              tone: 'gold',
            };
          } else {
            const tawafF = THREE.MathUtils.clamp((frac - 0.145) / (1 - 0.145), 0, 1);
            const lapF = Math.min(6.9999, tawafF * 7);
            const lapN = Math.min(7, Math.floor(lapF) + 1);
            const lapT = lapF - Math.floor(lapF);
            const walkT = lapT / 0.78;
            if (lapT < 0.78 && walkT >= 0.72) {
              nextDua = {
                key: `${step.id}-yemeni-${lapN}`,
                badgeAr: `ما بين الركن اليماني والحجر الأسود · الشوط ${lapN}/7`,
                badgeEn: `Yemeni Corner to Black Stone · Circuit ${lapN}/7`,
                textAr: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
                textEn: 'Our Lord, grant us good in this world and good in the Hereafter, and protect us from the Fire.',
                tone: 'gold',
              };
            } else {
              nextDua = {
                key: `${step.id}-tawaf-dhikr-${lapN}`,
                badgeAr: `الطواف حول الكعبة · الشوط ${lapN}/7`,
                badgeEn: `Tawaf Around Kaaba · Circuit ${lapN}/7`,
                textAr:
                  'سُبْحَانَ اللهِ وَالْحَمْدُ لِلَّهِ وَلَا إِلَهَ إِلَّا اللهُ وَاللهُ أَكْبَرُ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللهِ',
                textEn: 'Glory be to Allah, praise be to Allah, there is no deity worthy of worship except Allah, and Allah is the Greatest.',
                tone: 'emerald',
              };
            }
          }
        } else if (rk === 'haram_maqam') {
          const prayP = frac < 0.22 ? -1 : THREE.MathUtils.clamp((frac - 0.22) / 0.78, 0, 1);
          if (prayP < 0) {
            nextDua = {
              key: `${step.id}-maqam-walk`,
              badgeAr: 'التوجه لخلف مقام إبراهيم',
              badgeEn: 'Proceeding Behind Maqam Ibrahim',
              textAr: '﴿وَاتَّخِذُوا مِن مَّقَامِ إِبْرَاهِيمَ مُصَلًّى﴾',
              textEn: 'Take the Maqam of Ibrahim as a place of prayer.',
              tone: 'gold',
            };
          } else if (prayP < 0.088) {
            nextDua = {
              key: `${step.id}-maqam-opening`,
              badgeAr: 'الركعة الأولى · تكبيرة الإحرام والدعاء',
              badgeEn: '1st Rak‘ah · Opening Dua & Al-Fatihah',
              textAr: 'تكبيرة الإحرام · دعاء الاستفتاح وقراءة الفاتحة',
              textEn: 'Takbiratul Ihram · Opening Dua & Al-Fatihah',
              tone: 'gold',
            };
          } else if (prayP < 0.185) {
            nextDua = {
              key: `${step.id}-maqam-kafirun`,
              badgeAr: 'الركعة الأولى · بعد الفاتحة والدعاء',
              badgeEn: '1st Rak‘ah · After Al-Fatihah',
              textAr: 'سورة الكافرون',
              textEn: 'Surah Al-Kafirun',
              tone: 'gold',
            };
          } else if (prayP < 0.275) {
            nextDua = {
              key: `${step.id}-maqam-ruku1`,
              badgeAr: 'الركعة الأولى · الركوع',
              badgeEn: '1st Rak‘ah · Ruku',
              textAr: 'سُبْحَانَ رَبِّيَ الْعَظِيمِ',
              textEn: 'Subhana Rabbiyal-Azim',
              tone: 'emerald',
            };
          } else if (prayP < 0.51) {
            nextDua = {
              key: `${step.id}-maqam-sujood1`,
              badgeAr: 'الركعة الأولى · السجود والجلوس',
              badgeEn: '1st Rak‘ah · Sujood & Jalsa',
              textAr: 'سُبْحَانَ رَبِّيَ الْأَعْلَى',
              textEn: 'Subhana Rabbiyal-A‘la',
              tone: 'emerald',
            };
          } else if (prayP < 0.542) {
            nextDua = {
              key: `${step.id}-maqam-fatihah2`,
              badgeAr: 'الركعة الثانية · القيام',
              badgeEn: '2nd Rak‘ah · Al-Fatihah',
              textAr: 'قراءة الفاتحة',
              textEn: 'Reciting Al-Fatihah',
              tone: 'gold',
            };
          } else if (prayP < 0.635) {
            nextDua = {
              key: `${step.id}-maqam-ikhlas`,
              badgeAr: 'الركعة الثانية · بعد الفاتحة',
              badgeEn: '2nd Rak‘ah · After Al-Fatihah',
              textAr: 'سورة الإخلاص',
              textEn: 'Surah Al-Ikhlas',
              tone: 'gold',
            };
          } else if (prayP < 0.715) {
            nextDua = {
              key: `${step.id}-maqam-ruku2`,
              badgeAr: 'الركعة الثانية · الركوع',
              badgeEn: '2nd Rak‘ah · Ruku',
              textAr: 'سُبْحَانَ رَبِّيَ الْعَظِيمِ',
              textEn: 'Subhana Rabbiyal-Azim',
              tone: 'emerald',
            };
          } else if (prayP < 0.915) {
            nextDua = {
              key: `${step.id}-maqam-sujood2`,
              badgeAr: 'الركعة الثانية · السجود والجلوس',
              badgeEn: '2nd Rak‘ah · Sujood & Jalsa',
              textAr: 'سُبْحَانَ رَبِّيَ الْأَعْلَى',
              textEn: 'Subhana Rabbiyal-A‘la',
              tone: 'emerald',
            };
          } else {
            nextDua = {
              key: `${step.id}-maqam-tasleem`,
              badgeAr: 'التشهد والتسليم',
              badgeEn: 'Tashahhud & Tasleem',
              textAr: 'التشهد الأخير · السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللهِ',
              textEn: 'Tashahhud & Tasleem · As-Salamu Alaykum wa Rahmatullah',
              tone: 'gold',
            };
          }
        } else if (rk === 'haram_zamzam') {
          nextDua = {
            key: `${step.id}-zamzam`,
            badgeAr: 'الشرب من ماء زمزم والدعاء',
            badgeEn: 'Drinking Zamzam & Supplicating',
            textAr: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا وَاسِعًا، وَشِفَاءً مِنْ كُلِّ دَاءٍ',
            textEn: 'O Allah, I ask You for beneficial knowledge, abundant provision, and healing from every ailment.',
            tone: 'emerald',
          };
        } else if (rk === 'haram_safa_approach') {
          nextDua = {
            key: `${step.id}-safa-approach`,
            badgeAr: frac < 0.90 ? 'التوجه إلى الصفا' : 'الصعود على جبل الصفا واستقبال الكعبة',
            badgeEn: frac < 0.90 ? 'Approaching Mount Safa' : 'Ascending Mount Safa · Facing Qiblah',
            textAr:
              '﴿إِنَّ الصَّفَا وَالْمَرْوَةَ مِن شَعَائِرِ اللَّهِ فَمَنْ حَجَّ الْبَيْتَ أَوِ اعْتَمَرَ فَلَا جُنَاحَ عَلَيْهِ أَن يَطَّوَّفَ بِهِمَا﴾',
            textEn: 'Indeed, Al-Safa and Al-Marwah are among the symbols of Allah.',
            tone: 'emerald',
          };
        } else if (rk === 'haram_sai') {
          const SAFA_DUA_END = 0.042;
          if (frac < SAFA_DUA_END) {
            nextDua = {
              key: `${step.id}-safa-stand`,
              badgeAr: 'الوقوف على الصفا · بداية السعي (تُقرأ ٣ مرات)',
              badgeEn: 'At Mount Safa · Start of Sa‘i (Recited 3x)',
              textAr:
                'اللهُ أَكْبَرُ، اللهُ أَكْبَرُ، اللهُ أَكْبَرُ، لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ، أَنْجَزَ وَعْدَهُ، وَنَصَرَ عَبْدَهُ، وَهَزَمَ الْأَحْزَابَ وَحْدَهُ',
              textEn: 'Allahu Akbar (3x). There is no deity worthy of worship except Allah alone…',
              tone: 'gold',
            };
          } else {
            const saiFracD = (frac - SAFA_DUA_END) / (1 - SAFA_DUA_END);
            const unitPos = saiFracD * 6.78;
            const lapIdxD = Math.min(6, Math.floor(unitPos));
            const lapTD = lapIdxD < 6 ? unitPos - lapIdxD : 0;
            const lapNumD = lapIdxD + 1;
            if (lapIdxD < 6 && lapTD >= 0.78) {
              const atMarwah = lapIdxD % 2 === 0;
              nextDua = {
                key: `${step.id}-hill-${lapNumD}`,
                badgeAr: atMarwah ? `على المروة · الشوط ${lapNumD}/7` : `على الصفا · الشوط ${lapNumD}/7`,
                badgeEn: atMarwah ? `At Marwah · Lap ${lapNumD}/7` : `At Safa · Lap ${lapNumD}/7`,
                textAr:
                  'لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ، أَنْجَزَ وَعْدَهُ، وَنَصَرَ عَبْدَهُ، وَهَزَمَ الْأَحْزَابَ وَحْدَهُ',
                textEn: 'There is no deity except Allah alone; He fulfilled His promise and supported His servant.',
                tone: 'gold',
              };
            } else {
              nextDua = {
                key: `${step.id}-sai-walk-${lapNumD}`,
                badgeAr: `السعي بين الصفا والمروة · الشوط ${lapNumD}/7`,
                badgeEn: `Sa‘i Between Safa & Marwah · Lap ${lapNumD}/7`,
                textAr: 'رَبِّ اغْفِرْ وَارْحَمْ إِنَّكَ أَنْتَ الْأَعَزُّ الْأَكْرَمُ',
                textEn: 'My Lord, forgive and have mercy, for You are the Most Mighty, the Most Generous.',
                tone: 'emerald',
              };
            }
          }
        } else if (rk === 'haram_tahallul_umrah') {
          const isFemaleTahallul =
            heroCharRef.current === 'woman' || heroCharRef.current === 'child_f';
          if (frac < 0.195) {
            nextDua = {
              key: 'umrah-marwah-end',
              badgeAr: 'على المروة · ختام السعي',
              badgeEn: 'At Mount Marwah · End of Sa‘i',
              textAr:
                'اللهُ أَكْبَرُ، لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
              textEn: 'Allahu Akbar; there is no deity except Allah alone.',
              tone: 'gold',
            };
          } else if (frac < (isFemaleTahallul ? 0.72 : 0.58)) {
            nextDua = {
              key: 'umrah-tahallul-barber',
              badgeAr: isFemaleTahallul ? 'التقصير في مكان ساتر' : 'التوجه إلى منطقة الحلاقة للحلق أو التقصير',
              badgeEn: isFemaleTahallul ? 'Modest Trimming Outside' : 'Entering Barber Salon for Halq/Taqsir',
              textAr: isFemaleTahallul
                ? 'التقصير قدر أنملة من أطراف الشعر لإتمام التحلل من العمرة'
                : 'اللَّهُمَّ اغْفِرْ لِلْمُحَلِّقِينَ وَلِلْمُقَصِّرِينَ · إتمام التحلل من العمرة',
              textEn: isFemaleTahallul
                ? 'Trimming a fingertip length (~1–2 cm) modestly to complete Umrah.'
                : 'O Allah, forgive those who shave and those who trim.',
              tone: 'gold',
            };
          } else {
            nextDua = {
              key: 'umrah-tahallul-done',
              badgeAr: 'التحلل الكامل من العمرة',
              badgeEn: 'Full Tahallul Complete',
              textAr: 'الْحَمْدُ لِلَّهِ الَّذِي بِنِعْمَتِهِ تَتِمُّ الصَّالِحَاتُ · تَقَبَّلَ اللهُ طَاعَتَكُمْ',
              textEn: 'All praise is due to Allah by whose favor good deeds are completed.',
              tone: 'emerald',
            };
          }
        } else if (rk === 'mina_tarwiyah') {
          nextDua =
            frac < 0.28
              ? {
                  key: 'mina-tarwiyah-talbiyah',
                  badgeAr: 'يوم التروية · التلبية إلى منى',
                  badgeEn: 'Day of Tarwiyah · Talbiyah to Mina',
                  textAr:
                    'لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ',
                  textEn: 'Labbayka Allahumma Labbayk, Labbayka la sharika laka Labbayk.',
                  tone: 'gold',
                }
              : {
                  key: 'mina-tarwiyah-qasr',
                  badgeAr: 'الصلاة قصراً بمنى والدعاء',
                  badgeEn: 'Shortened Prayers & Dua at Mina',
                  textAr: 'صلاة الظهر والعصر والمغرب والعشاء قصراً بمنى · اللَّهُمَّ اجْعَلْهُ حَجًّا مَبْرُورًا وَذَنْبًا مَغْفُورًا',
                  textEn: 'Praying shortened 2-Rak‘ah prayers at Mina; O Allah, grant an accepted Hajj.',
                  tone: 'emerald',
                };
        } else if (rk === 'arafat_wuquf') {
          nextDua =
            frac < 0.34
              ? {
                  key: 'arafat-talbiyah',
                  badgeAr: 'الوقوف بعرفات · التلبية',
                  badgeEn: 'Arriving at Arafat · Talbiyah',
                  textAr:
                    'لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ',
                  textEn: 'Labbayka Allahumma Labbayk…',
                  tone: 'emerald',
                }
              : frac < 0.68
                ? {
                    key: 'arafat-best-dua',
                    badgeAr: 'خير الدعاء يوم عرفة',
                    badgeEn: 'Best Supplication on the Day of Arafah',
                    textAr:
                      'لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
                    textEn: 'There is no deity except Allah alone; to Him belongs dominion and praise, and He is over all things omnipotent.',
                    tone: 'gold',
                  }
                : {
                    key: 'arafat-dua-2',
                    badgeAr: 'الدعاء والابتهال بعرفات',
                    badgeEn: 'Heartfelt Dua at Arafat',
                    textAr:
                      'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ، اللَّهُمَّ اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ',
                    textEn: 'Our Lord, grant us good in this world and the Hereafter, and forgive us.',
                    tone: 'gold',
                  };
        } else if (rk === 'muzdalifah_night') {
          nextDua =
            frac < 0.16
              ? {
                  key: 'muz-talbiyah',
                  badgeAr: 'الإفاضة إلى مزدلفة · التلبية',
                  badgeEn: 'Moving to Muzdalifah · Talbiyah',
                  textAr:
                    'لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ',
                  textEn: 'Labbayka Allahumma Labbayk…',
                  tone: 'emerald',
                }
              : frac < 0.78
                ? {
                    key: 'muz-prayer',
                    badgeAr: 'جمع المغرب والعشاء بمزدلفة',
                    badgeEn: 'Combined Maghrib & Isha at Muzdalifah',
                    textAr: 'صلاة المغرب ثلاثاً والعشاء ركعتين جمعاً وقصراً · أَسْتَغْفِرُ اللهَ وَأَتُوبُ إِلَيْهِ',
                    textEn: 'Praying Maghrib (3) and Isha (2) combined & shortened at Muzdalifah.',
                    tone: 'emerald',
                  }
                : frac < 0.95
                  ? {
                      key: 'muz-pebbles',
                      badgeAr: 'التقاط الحصى بمزدلفة',
                      badgeEn: 'Picking Chickpea-Sized Pebbles',
                      textAr: 'بِسْمِ اللهِ · التقاط حصيات صغيرة بحجم حبة الحمص لرمي الجمرات',
                      textEn: 'Gathering small chickpea-sized pebbles for Jamarat.',
                      tone: 'gold',
                    }
                  : {
                      key: 'muz-mashar',
                      badgeAr: 'الذكر والدعاء عند المشعر الحرام',
                      badgeEn: 'Supplication at Al-Mash‘ar Al-Haram',
                      textAr:
                        '﴿فَاذْكُرُوا اللَّهَ عِندَ الْمَشْعَرِ الْحَرَامِ﴾ · رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
                      textEn: 'Remember Allah near Al-Mash‘ar Al-Haram; Our Lord, grant us good in both worlds.',
                      tone: 'gold',
                    };
        } else if (rk === 'hady_sacrifice') {
          nextDua =
            frac < 0.42
              ? {
                  key: 'hady-walk',
                  badgeAr: 'التوجه لأداء نسك الهدي',
                  badgeEn: 'Proceeding for Hady Sacrifice',
                  textAr: 'التوجه إلى مشروع المملكة للإفادة من الهدي والأضاحي',
                  textEn: 'Heading to the Saudi Adahi Project for Hady.',
                  tone: 'emerald',
                }
              : {
                  key: 'hady-dua',
                  badgeAr: 'الدعاء عند نحر الهدي',
                  badgeEn: 'Supplication at Hady Sacrifice',
                  textAr: 'بِسْمِ اللهِ وَاللهُ أَكْبَرُ، اللَّهُمَّ هَذَا مِنْكَ وَلَكَ، اللَّهُمَّ تَقَبَّلْ مِنِّي',
                  textEn: 'In the name of Allah, Allah is the Greatest; O Allah, this is from You and for You.',
                  tone: 'gold',
                };
        } else if (rk === 'halq_tahallul_asghar') {
          const isFemaleHalq = heroCharRef.current === 'woman' || heroCharRef.current === 'child_f';
          if (frac < 0.08) {
            nextDua = isFemaleHalq
              ? {
                  key: 'halq-f-approach',
                  badgeAr: 'التحلل الأصغر للمرأة في منى',
                  badgeEn: 'Female Minor Tahallul in Mina',
                  textAr: 'التوجه إلى مكان هادئ ساتر بعيداً عن محال الحلاقة للتقصير',
                  textEn: 'Stepping to a quiet, modest spot away from barber shops.',
                  tone: 'emerald',
                }
              : {
                  key: 'halq-m-approach',
                  badgeAr: 'التوجه إلى محل الحلاقة في منى',
                  badgeEn: 'Heading to Mina Barber Shop',
                  textAr: 'بِسْمِ اللهِ · التوجه للحلق أو التقصير ونيل التحلل الأصغر',
                  textEn: 'Heading into the Mina Barber Shop for shaving or trimming.',
                  tone: 'emerald',
                };
          } else if (frac < 0.86) {
            nextDua = isFemaleHalq
              ? {
                  key: 'halq-f-trim',
                  badgeAr: 'تقصير المرأة قدر أنملة',
                  badgeEn: 'Trimming a Fingertip Length',
                  textAr: 'اللَّهُمَّ تَقَبَّلْ مِنِّي · تقصير أطراف الشعر قدر أنملة (١–٢ سم)',
                  textEn: 'O Allah, accept from me · Trimming ~1–2 cm from hair ends.',
                  tone: 'gold',
                }
              : {
                  key: 'halq-m-shave',
                  badgeAr: 'الحلق أو التقصير',
                  badgeEn: 'Shaving or Trimming Hair',
                  textAr: 'اللَّهُمَّ اغْفِرْ لِلْمُحَلِّقِينَ وَلِلْمُقَصِّرِينَ · بِسْمِ اللهِ',
                  textEn: 'O Allah, forgive those who shave and those who trim.',
                  tone: 'gold',
                };
          } else {
            nextDua = {
              key: 'halq-done',
              badgeAr: 'التحلل الأصغر في منى',
              badgeEn: 'Minor Tahallul Achieved',
              textAr: 'الْحَمْدُ لِلَّهِ الَّذِي بِنِعْمَتِهِ تَتِمُّ الصَّالِحَاتُ · لبس الثياب المعتادة',
              textEn: 'Praise be to Allah! Entering regular modest attire (Thobe).',
              tone: 'emerald',
            };
          }
        } else if (rk === 'jamarat_aqabah' || rk === 'jamarat_three') {
          const pillarsD = step.jamaratPillars || ['aqabah'];
          const segTotD = pillarsD.length;
          const segFD = frac * segTotD;
          const pIdxD = isPlaying
            ? Math.min(segTotD - 1, Math.floor(segFD))
            : Math.min(segTotD - 1, activePillarIdxRef.current);
          const segUD = isPlaying ? segFD - pIdxD : standingDuaRef.current ? 0.85 : 0.45;
          const curPD = pillarsD[pIdxD];
          const walkEndD = 0.22;
          const throwEndD = segTotD > 1 ? 0.72 : 0.80;
          const postDuaPillar = curPD === 'sughra' || curPD === 'wusta';
          const thrownNow = autoPebbleStateRef.current.lastCountByPillar[curPD] || 0;

          if (segUD < walkEndD) {
            nextDua =
              rk === 'jamarat_aqabah'
                ? {
                    key: 'jam-aqabah-talbiyah',
                    badgeAr: 'التوجه إلى جمرة العقبة الكبرى',
                    badgeEn: 'Heading to Jamrat al-Aqabah',
                    textAr:
                      'لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ (وتنقطع التلبية بأول حصاة)',
                    textEn: 'Reciting Talbiyah until casting the first pebble.',
                    tone: 'emerald',
                  }
                : {
                    key: `${step.id}-walk-${curPD}`,
                    badgeAr: `التوجه إلى ${PILLAR_LABELS[curPD].ar}`,
                    badgeEn: `Heading to ${PILLAR_LABELS[curPD].en}`,
                    textAr: `التوجه لرمي ${PILLAR_LABELS[curPD].ar} بسبع حصيات متعاقبات`,
                    textEn: `Approaching ${PILLAR_LABELS[curPD].en} to cast 7 pebbles.`,
                    tone: 'emerald',
                  };
          } else if (segUD < throwEndD) {
            nextDua = {
              key: `${step.id}-throw-${curPD}-${thrownNow}`,
              badgeAr: `${PILLAR_LABELS[curPD].ar} · الحصاة ${Math.max(1, thrownNow)}/7`,
              badgeEn: `${PILLAR_LABELS[curPD].en} · Pebble ${Math.max(1, thrownNow)}/7`,
              textAr: `بِسْمِ اللهِ، اللهُ أَكْبَرُ (${Math.max(1, thrownNow)} / 7)`,
              textEn: `Allahu Akbar! (${Math.max(1, thrownNow)} / 7)`,
              tone: 'gold',
            };
          } else if (postDuaPillar) {
            nextDua =
              curPD === 'sughra'
                ? {
                    key: `${step.id}-dua-sughra`,
                    badgeAr: 'الدعاء الطويل مستقبل القبلة بعد الجمرة الصغرى',
                    badgeEn: 'Long Dua Facing Qiblah After Small Jamrah',
                    textAr:
                      'اللَّهُمَّ اجْعَلْهُ حَجًّا مَبْرُورًا وَذَنْبًا مَغْفُورًا وَسَعْيًا مَشْكُورًا، اللَّهُمَّ اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ وَالْمُؤْمِنَاتِ، وَتَقَبَّلْ مِنَّا إِنَّكَ أَنْتَ السَّمِيعُ الْعَلِيمُ',
                    textEn: 'O Allah, make it an accepted Hajj, forgiven sin, and appreciated effort, and forgive us and all believers.',
                    tone: 'gold',
                  }
                : {
                    key: `${step.id}-dua-wusta`,
                    badgeAr: 'الدعاء الطويل مستقبل القبلة بعد الجمرة الوسطى',
                    badgeEn: 'Long Dua Facing Qiblah After Middle Jamrah',
                    textAr:
                      'لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْجَنَّةَ وَأَعُوذُ بِكَ مِنَ النَّارِ، رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
                    textEn: 'There is no deity except Allah alone; O Allah, I ask You for Paradise and seek refuge from the Fire.',
                    tone: 'gold',
                  };
          } else {
            nextDua = {
              key: `${step.id}-aqabah-done`,
              badgeAr: 'بعد جمرة العقبة الكبرى',
              badgeEn: 'After Grand Jamrah',
              textAr: 'تَمَّ رمي الجمار · الانصراف بسكينة دون وقوف للدعاء بعد العقبة',
              textEn: 'Stoning complete — departing calmly without stopping for Dua at Aqabah.',
              tone: 'emerald',
            };
          }
        }
      }

      activeOverheadDuaRef.current = Boolean(nextDua);
      const nextDuaKey = nextDua ? nextDua.key : '';
      if (nextDuaKey !== lastOverheadDuaKeyRef.current) {
        lastOverheadDuaKeyRef.current = nextDuaKey;
        setOverheadDua(nextDua);
      }

      if (heroTakbirNow !== lastTakbirShownRef.current) {
        lastTakbirShownRef.current = heroTakbirNow;
        setShowTakbirPill(heroTakbirNow);
      }

      // ---------------------------------------------------------------------
      // LOCKED CENTER CHARACTER TARGET + SMOOTH CAMERA TRACKING (AUTO & TOUCH)
      // ---------------------------------------------------------------------
      const dHeroX = hasLockedHeroPivot ? _heroFocusVec.x - lockedHeroPivot.x : 0;
      const dHeroY = hasLockedHeroPivot ? _heroFocusVec.y - lockedHeroPivot.y : 0;
      const dHeroZ = hasLockedHeroPivot ? _heroFocusVec.z - lockedHeroPivot.z : 0;
      const heroJumpDist = Math.hypot(dHeroX, dHeroY, dHeroZ);

      const isBarberStage = step.ritualKind === 'haram_tahallul_umrah' && frac >= 0.24;
      const followStepKey = `${step.id}-${isBarberStage ? 'barber' : 'std'}-${viewModeRef.current}`;

      if (!camDetachedRef.current) {
        const track = followTrackRef.current;
        const dampDt = Math.min(rawDt, 0.05);
        const barberPhaseSwitched =
          step.ritualKind === 'haram_tahallul_umrah' &&
          track.active &&
          track.key !== followStepKey;

        // Pre-resolve occlusion into _camSafeGoalPos BEFORE damping so camera never fights post-damp ray snaps
        _camSafeGoalPos.copy(_camGoalPos);
        if (!isOverhead) {
          const prefCam =
            snapCamNextFrameRef.current || !hasLockedHeroPivot || heroJumpDist > 12.0 || barberPhaseSwitched
              ? undefined
              : camera.position;
          if (step.site === 'haram') {
            haram.resolveTourCameraOcclusion(_heroFocusVec, _camGoalPos, _camSafeGoalPos, 3.4, prefCam, true);
          } else {
            mashair?.resolveTourCameraOcclusion(_heroFocusVec, _camGoalPos, _camSafeGoalPos, 3.2, prefCam);
          }
        }

        if (snapCamNextFrameRef.current || !hasLockedHeroPivot || heroJumpDist > 12.0 || barberPhaseSwitched) {
          camera.position.copy(_camSafeGoalPos);
          controls.target.copy(_heroFocusVec);
          snapCamNextFrameRef.current = false;
          followTrackRef.current.active = true;
          followTrackRef.current.key = followStepKey;
          followTrackRef.current.camPos.copy(_camSafeGoalPos);
          followTrackRef.current.target.copy(_heroFocusVec);
        } else {
          if (track.active && track.key === followStepKey) {
            const dCamX = _camSafeGoalPos.x - track.camPos.x;
            const dCamY = _camSafeGoalPos.y - track.camPos.y;
            const dCamZ = _camSafeGoalPos.z - track.camPos.z;
            if (Math.hypot(dCamX, dCamY, dCamZ) < 0.75) {
              camera.position.x += dCamX;
              camera.position.y += dCamY;
              camera.position.z += dCamZ;
            }
          }

          const camErrDist = camera.position.distanceTo(_camSafeGoalPos);
          const glideBlend = THREE.MathUtils.clamp((camErrDist - 0.8) / 4.5, 0, 1);
          const posLambda = isOverhead
            ? THREE.MathUtils.lerp(4.2, 2.8, glideBlend)
            : step.site === 'haram'
              ? THREE.MathUtils.lerp(6.8, 3.0, glideBlend)
              : THREE.MathUtils.lerp(5.0, 2.6, glideBlend);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camSafeGoalPos.x, posLambda, dampDt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camSafeGoalPos.y, posLambda, dampDt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camSafeGoalPos.z, posLambda, dampDt);

          controls.target.copy(_heroFocusVec);

          track.active = true;
          track.key = followStepKey;
          track.camPos.copy(_camSafeGoalPos);
          track.target.copy(_heroFocusVec);
        }
      } else {
        followTrackRef.current.active = false;
        if (snapCamNextFrameRef.current || !hasLockedHeroPivot || heroJumpDist > 12.0) {
          camera.position.copy(_camGoalPos);
          controls.target.copy(_heroFocusVec);
          snapCamNextFrameRef.current = false;
        } else {
          // Translate camera alongside the moving pilgrim so touch orbit & pinch-to-zoom stay dead-center on character
          camera.position.x += dHeroX;
          camera.position.y += dHeroY;
          camera.position.z += dHeroZ;
          controls.target.copy(_heroFocusVec);
        }
      }
      lockedHeroPivot.copy(_heroFocusVec);
      hasLockedHeroPivot = true;

      if (
        !Number.isFinite(camera.position.x) ||
        !Number.isFinite(camera.position.y) ||
        !Number.isFinite(camera.position.z)
      ) {
        camera.position.copy(_camGoalPos);
      }
      if (
        !Number.isFinite(controls.target.x) ||
        !Number.isFinite(controls.target.y) ||
        !Number.isFinite(controls.target.z)
      ) {
        controls.target.copy(_heroFocusVec);
      }

      controls.enablePan = false;
      controls.enableDamping = !isSoftwareGl && camDetachedRef.current;
      controls.update();
      renderer.render(scene, camera);

      if (blackFadeOverlayRef.current) {
        if (blackFadeOpacity > 0.005) {
          blackFadeOverlayRef.current.style.opacity = blackFadeOpacity.toFixed(3);
          blackFadeOverlayRef.current.style.display = 'block';
        } else {
          blackFadeOverlayRef.current.style.opacity = '0';
          blackFadeOverlayRef.current.style.display = 'none';
        }
      }

      if (!markedReady) {
        markedReady = true;
        setSceneReady(true);
      }

      const shouldShowHalqCard =
        tourPhaseRef.current === 'active' &&
        step.ritualKind === 'halq_tahallul_asghar' &&
        frac >= 0.08 &&
        frac < 0.86;
      if (shouldShowHalqCard !== lastHalqCardRef.current) {
        lastHalqCardRef.current = shouldShowHalqCard;
        setShowHalqTahallulCard(shouldShowHalqCard);
      }

      const hideOverheadOverlays =
        tourPhaseRef.current !== 'active' ||
        blackFadeOpacity > 0.12 ||
        showCompletionCardRef.current ||
        showDuaModalRef.current;

      const overheadWorldY = _heroFocusVec.y + (isOverhead ? 3.45 : 1.48);

      if (takbirBadgeRef.current) {
        if (!hideOverheadOverlays && lastTakbirShownRef.current) {
          _projVec.set(_heroFocusVec.x, overheadWorldY, _heroFocusVec.z);
          _projVec.project(camera);
          if (_projVec.z <= 1 && _projVec.z >= -1) {
            const sx = ((_projVec.x + 1) / 2) * wCurr;
            const sy = ((-_projVec.y + 1) / 2) * hCurr;
            takbirBadgeRef.current.style.display = 'block';
            takbirBadgeRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          } else {
            takbirBadgeRef.current.style.display = 'none';
          }
        } else {
          takbirBadgeRef.current.style.display = 'none';
        }
      }

      if (heroDuaRef.current) {
        const el = heroDuaRef.current;
        const hideDuringCleanBarberCard = lastHalqCardRef.current && !hudVisibleRef.current;
        if (
          !hideOverheadOverlays &&
          !hideDuringCleanBarberCard &&
          activeOverheadDuaRef.current &&
          !lastTakbirShownRef.current
        ) {
          _projVec.set(_heroFocusVec.x, overheadWorldY, _heroFocusVec.z);
          _projVec.project(camera);
          if (_projVec.z <= 1 && _projVec.z >= -1) {
            const rawX = ((_projVec.x + 1) / 2) * wCurr;
            const rawY = ((-_projVec.y + 1) / 2) * hCurr;
            const elW = el.offsetWidth || 260;
            const elH = el.offsetHeight || 72;
            const halfW = elW / 2;
            const sx = THREE.MathUtils.clamp(rawX, halfW + 10, Math.max(halfW + 10, wCurr - halfW - 10));
            const topMin = (hudVisibleRef.current ? 168 : 68) + elH;
            const sy = THREE.MathUtils.clamp(rawY, Math.min(topMin, hCurr - 24), hCurr - 24);
            el.style.visibility = 'visible';
            el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          } else {
            el.style.visibility = 'hidden';
          }
        } else {
          el.style.visibility = 'hidden';
        }
      }

      if (isSoftwareGl) {
        timerId = window.setTimeout(() => {
          rafId = requestAnimationFrame(tick);
        }, 24);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    function lapNumNeedsUpdate(lapNum: number): boolean {
      if (lapNum !== lastHaramLapRef.current) {
        lastHaramLapRef.current = lapNum;
        return true;
      }
      return false;
    }

    const runCompileAsync = () => {
      if (outerDisposed || disposed || isSoftwareGl) return;
      clearTimeout(compileTimer);
      compileTimer = window.setTimeout(() => {
        if (outerDisposed || disposed) return;
        try {
          const compileAsync = (
            renderer as unknown as {
              compileAsync?: (s: THREE.Scene, c: THREE.Camera) => Promise<void>;
            }
          ).compileAsync;
          if (typeof compileAsync === 'function') {
            compileAsync.call(renderer, scene, camera).catch(() => {
              try {
                renderer.compile(scene, camera);
              } catch {}
            });
          } else {
            renderer.compile(scene, camera);
          }
        } catch {}
      }, 20);
    };

    prewarmShadersRef.current = runCompileAsync;

    cleanupScene = () => {
      disposed = true;
      applyQualityPresetRef.current = null;
      bumpActivityRef.current = null;
      prewarmShadersRef.current = null;
      ensureMashairRef.current = null;
      mashairRef.current = null;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      clearTimeout(compileTimer);
      if (takbeerTimerRef.current) window.clearTimeout(takbeerTimerRef.current);
      window.removeEventListener('resize', onResize);
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      controls.removeEventListener('start', markActive);
      controls.removeEventListener('change', markActive);
      controls.dispose();
      haram.dispose();
      mashair?.dispose();
      disposeSceneResources(scene, envRT ? [envRT] : [], renderer);
      clearTextureCanvasCache();
      renderer.dispose();
      container.innerHTML = '';
    };

    // Precompile Haram shaders before hiding the loading overlay so startup & gate entry run smoothly
    const startLoopAfterCompile = () => {
      if (outerDisposed || disposed) return;
      if (isSoftwareGl) {
        timerId = window.setTimeout(() => {
          rafId = requestAnimationFrame(tick);
        }, 16);
      } else {
        tick();
      }
    };

    if (!isSoftwareGl) {
      controls.update();
      const compileAsync = (
        renderer as unknown as {
          compileAsync?: (s: THREE.Scene, c: THREE.Camera) => Promise<void>;
        }
      ).compileAsync;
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
      clearTimeout(compileTimer);
      cleanupScene?.();
    };
  }, [syncSceneVisibilityAndLighting]);

  const currentSiteMeta = useMemo(
    () => MASHAIR_SITES.find((s) => s.id === currentStep.site) || MASHAIR_SITES[0],
    [currentStep.site]
  );

  const selectedTypeOption = useMemo(
    () => HAJJ_TYPE_OPTIONS.find((t) => t.id === hajjType) || HAJJ_TYPE_OPTIONS[0],
    [hajjType]
  );

  // =========================================================================
  // DIRECT 3D VIEWER + FLOATING HAJJ TYPE SELECTOR + TOUR HUD
  // =========================================================================
  const isMuzdalifah = currentStep.site === 'muzdalifah';
  const isJamarat = currentStep.site === 'jamarat';
  const isHady = currentStep.ritualKind === 'hady_sacrifice';
  const activeJamaratCount = jamaratCounts[activePillar] || 0;
  const siteDuas = MASHAR_SUPPLICATIONS[currentStep.site] || [];
  const overallProgress = ((stepIdx + stepProgress) / Math.max(1, steps.length)) * 100;

  return (
    <div
      className="fixed inset-0 z-[120] bg-[#0b1220] select-none overflow-hidden"
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      {/* 3D Canvas Container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Smooth Cinematic Black Fade Transition Curtain */}
      <div
        ref={blackFadeOverlayRef}
        style={{ display: 'none', opacity: 0 }}
        className="absolute inset-0 z-[28] bg-black pointer-events-none"
      />

      {/* Loading / Error Fallback */}
      {!sceneReady && !webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0b1220] text-white px-6 text-center pointer-events-none z-50">
          <p className="text-sm font-extrabold">
            {isEn ? 'Preparing Hajj Tour…' : 'جارٍ تجهيز جولة الحج…'}
          </p>
        </div>
      )}

      {webglError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0b1220] text-white p-6 text-center gap-3 z-50">
          <p className="text-sm font-bold">
            {isEn
              ? 'Unable to initialize 3D WebGL on this device.'
              : 'تعذر تشغيل العرض ثلاثي الأبعاد (WebGL) على هذا الجهاز.'}
          </p>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs cursor-pointer"
            >
              {isEn ? 'Back' : 'رجوع'}
            </button>
          )}
        </div>
      )}

      {sceneReady && (
      <>
      {/* HAJJ TYPE CHOOSER OVERLAY DIRECTLY ON 3D SCENE (Tap any Hajj type to start immediately) */}
      {tourPhase === 'choose-type' && (
        <>
          <div
            className="absolute top-0 inset-x-0 z-20 p-2.5 sm:p-3 pointer-events-none"
            style={{
              paddingTop: 'max(24px, calc(var(--app-safe-top, env(safe-area-inset-top, 0px)) + 20px))',
            }}
          >
            <div className="max-w-2xl mx-auto bg-[#0f172a]/90 border border-white/15 rounded-2xl px-3.5 py-2.5 text-white pointer-events-auto shadow-2xl space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {onClose && (
                    <button
                      type="button"
                      onClick={onClose}
                      className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 cursor-pointer"
                      aria-label={isEn ? 'Back' : 'رجوع'}
                    >
                      {isRTL ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
                    </button>
                  )}
                  <div className="min-w-0">
                    <h1 className="text-sm sm:text-base font-extrabold truncate text-amber-300">
                      {isEn ? '3D Hajj Tour' : 'جولة مجسمة للحج'}
                    </h1>
                    <p className="text-[11px] text-slate-200 font-semibold truncate">
                      {isEn
                        ? 'Choose a Hajj type below to begin the tour immediately'
                        : 'اختر نوع الحج من الأسفل لتبدأ الجولة فوراً'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setViewMode((v) => (v === 'closeup' ? 'overhead' : 'closeup'))}
                  className="px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold whitespace-nowrap bg-white/10 text-amber-200 border border-white/15 hover:bg-white/20 flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{viewMode === 'closeup' ? (isEn ? 'Close-up' : 'قريب') : isEn ? 'Overhead' : 'علوي'}</span>
                </button>
              </div>

              <div className="pt-1.5 border-t border-white/10 flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-extrabold text-emerald-300 flex items-center gap-1">
                  <User className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Pilgrim:' : 'الشخصية:'}</span>
                </span>
                <div className="flex items-center gap-1 bg-white/10 p-1 rounded-xl">
                  {CHARACTER_CHOICES.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setHeroChar(ch.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition-colors ${
                        heroChar === ch.id
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-white/85 hover:bg-white/15'
                      }`}
                    >
                      {isEn ? ch.labelEn : ch.labelAr}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div
            className="absolute bottom-0 inset-x-0 z-20 p-2.5 sm:p-3 pointer-events-none"
            style={{
              paddingBottom: 'max(12px, calc(var(--app-safe-bottom, env(safe-area-inset-bottom, 0px)) + 10px))',
            }}
          >
            <div className="max-w-3xl mx-auto bg-[#0f172a]/92 border border-white/15 rounded-2xl p-2.5 sm:p-3 text-white pointer-events-auto shadow-2xl space-y-2">
              <div className="flex items-center justify-between gap-2 px-1">
                <span className="text-xs font-extrabold text-amber-300">
                  {isEn ? 'Select Hajj Type to Start:' : 'اختر نوع الحج لبدء الجولة فوراً:'}
                </span>
                <button
                  type="button"
                  onClick={() => setAdvancedSai((v) => !v)}
                  className="text-[10.5px] font-bold text-slate-300 hover:text-white underline cursor-pointer"
                  title={isEn ? 'Sa‘i timing for Qiran & Ifrad' : 'توقيت السعي للقِران والإفراد'}
                >
                  {advancedSai
                    ? isEn
                      ? 'Qiran/Ifrad Sa‘i: After Qudum'
                      : 'سعي القِران والإفراد: بعد القدوم'
                    : isEn
                      ? 'Qiran/Ifrad Sa‘i: After Ifadah'
                      : 'سعي القِران والإفراد: بعد الإفاضة'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {HAJJ_TYPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleStartHajjType(opt.id)}
                    className="text-start rounded-xl bg-white/10 hover:bg-amber-500 hover:text-slate-950 border border-white/15 hover:border-amber-300 px-3 py-2.5 transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-extrabold">
                        {isEn ? opt.titleEn : opt.titleAr}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-amber-400/20 text-amber-300 group-hover:bg-slate-950/15 group-hover:text-slate-950">
                        {isEn ? opt.badgeEn : opt.badgeAr}
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-300 group-hover:text-slate-900 font-semibold mt-1 line-clamp-2">
                      {isEn ? opt.summaryEn : opt.summaryAr}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[10px] font-bold text-emerald-300 group-hover:text-slate-950">
                      <span>{isEn ? opt.ihramCountEn : opt.ihramCountAr}</span>
                      <span>•</span>
                      <span>{isEn ? opt.hadyEn : opt.hadyAr}</span>
                      <span>•</span>
                      <span>{isEn ? opt.saiCountEn : opt.saiCountAr}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* FLOATING OVERHEAD TAKBIR BADGE (during Tawaf Black Stone Istilam) */}
      <div
        ref={takbirBadgeRef}
        style={{
          display: 'none',
          transform: 'translate3d(0px, 0px, 0) translate(-50%, -100%)',
        }}
        className="absolute top-0 left-0 z-[18] pointer-events-none px-3.5 py-1.5 rounded-xl bg-[#0f172a]/92 border-2 border-amber-300/85 text-amber-200 font-extrabold text-sm sm:text-base shadow-xl whitespace-nowrap"
      >
        بِسْمِ اللهِ وَاللهُ أَكْبَرُ
      </div>

      {/* FLOATING OVERHEAD AUTHENTIC DUA BUBBLE ANCHORED ABOVE THE 3D PILGRIM */}
      <div
        ref={heroDuaRef}
        style={{
          visibility: 'hidden',
          transform: 'translate3d(0px, 0px, 0) translate(-50%, -100%)',
        }}
        className="absolute top-0 left-0 z-[18] pointer-events-none w-max max-w-[min(86vw,345px)] px-3.5 py-2 rounded-2xl border-2 text-center shadow-2xl bg-[#0f172a]/92 border-amber-300/85 text-amber-100"
      >
        {tourPhase === 'active' && overheadDua && (
          <div className="space-y-1">
            <div className="text-[10px] font-extrabold text-amber-300">
              {isEn ? overheadDua.badgeEn : overheadDua.badgeAr}
            </div>
            <p
              dir={isEn && overheadDua.textEn ? 'ltr' : 'rtl'}
              className="text-xs sm:text-sm font-extrabold leading-relaxed"
            >
              {isEn && overheadDua.textEn ? overheadDua.textEn : overheadDua.textAr}
            </p>
          </div>
        )}
      </div>

      {/* TOP INFO BAR + QUICK SITE PILLS (Hidden completely during active tour playback; tap screen to reveal) */}
      {tourPhase === 'active' && hudVisible && (
        <div
          className="absolute top-0 inset-x-0 z-20 p-2.5 sm:p-3 pointer-events-none"
          style={{
            paddingTop: 'max(24px, calc(var(--app-safe-top, env(safe-area-inset-top, 0px)) + 20px))',
          }}
        >
          <div className="max-w-4xl mx-auto flex flex-col gap-2">
            <div className="bg-[#0f172a]/90 border border-white/15 rounded-2xl px-3 py-2 text-white flex items-center justify-between gap-2 pointer-events-auto shadow-lg">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold text-amber-300">
                  <span>{isEn ? selectedTypeOption.titleEn : selectedTypeOption.titleAr}</span>
                  <span className="opacity-50">|</span>
                  <span className="text-emerald-300">
                    {isEn ? currentStep.hijriDateEn : currentStep.hijriDateAr}
                  </span>
                  <span className="opacity-50">|</span>
                  <span className="text-sky-300">
                    {isEn ? currentSiteMeta.nameEn : currentSiteMeta.nameAr}
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-extrabold truncate mt-0.5">
                  {isEn ? currentStep.titleEn : currentStep.titleAr}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span className="px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-400/30 text-amber-300 text-[11px] font-extrabold">
                  {stepIdx + 1} / {steps.length}
                </span>
              </div>
            </div>

            {/* QUICK MASHAIR NAVIGATION BAR + VIEW MODE + DUAS */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 pointer-events-auto">
              {MASHAIR_SITES.map((site) => {
                const active = currentStep.site === site.id;
                return (
                  <button
                    key={site.id}
                    type="button"
                    onClick={() => handleQuickJumpSite(site.id)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold whitespace-nowrap transition-all cursor-pointer border ${
                      active
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-[#0f172a]/85 text-white/90 border-white/15 hover:bg-white/15'
                    }`}
                  >
                    {isEn ? site.shortEn : site.shortAr}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setViewMode((v) => (v === 'closeup' ? 'overhead' : 'closeup'))}
                className="px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold whitespace-nowrap bg-[#0f172a]/85 text-amber-200 border border-white/15 hover:bg-white/15 flex items-center gap-1 cursor-pointer ms-auto"
                title={isEn ? 'Toggle Camera View' : 'تبديل زاوية الكاميرا'}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>
                  {viewMode === 'closeup'
                    ? isEn
                      ? 'Close-up'
                      : 'قريب'
                    : isEn
                      ? 'Overhead'
                      : 'علوي'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowDuaModal(true)}
                className="px-3 py-1.5 rounded-xl text-[11px] font-extrabold whitespace-nowrap bg-emerald-600 text-white border border-emerald-400/50 hover:bg-emerald-500 flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{isEn ? 'Duas & Adhkar' : 'الأدعية والأذكار'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LIVE JAMARAT SIGNBOARD BADGE (Always visible during Jamarat steps so Jamrah names & day stay clear) */}
      {tourPhase === 'active' && isJamarat && !hudVisible && (
        <div
          className="absolute inset-x-0 z-[19] flex justify-center px-3 pointer-events-none transition-all"
          style={{
            top: hudVisible
              ? 'calc(max(24px, calc(var(--app-safe-top, env(safe-area-inset-top, 0px)) + 20px)) + 6.9rem)'
              : 'max(24px, calc(var(--app-safe-top, env(safe-area-inset-top, 0px)) + 20px))',
          }}
        >
          <div
            className={`px-3.5 py-1.5 rounded-2xl border shadow-lg text-white flex flex-wrap items-center justify-center gap-2 text-xs font-extrabold ${
              activePillar === 'sughra'
                ? 'bg-sky-900/90 border-sky-400/60'
                : activePillar === 'wusta'
                  ? 'bg-emerald-900/90 border-emerald-400/60'
                  : 'bg-amber-900/90 border-amber-400/60'
            }`}
          >
            <span className="px-2 py-0.5 rounded-lg bg-black/30 text-emerald-300 text-[10.5px]">
              {currentStep.id === 'p5-jamarat-aqabah'
                ? isEn ? '10th Dhul-Hijjah' : '10 ذو الحجة'
                : currentStep.id === 'p6-day11-jamarat'
                  ? isEn ? '11th Dhul-Hijjah' : '11 ذو الحجة'
                  : currentStep.id === 'p6-day12-jamarat'
                    ? isEn ? '12th Dhul-Hijjah' : '12 ذو الحجة'
                    : isEn ? '13th Dhul-Hijjah' : '13 ذو الحجة'}
            </span>
            {(currentStep.jamaratPillars?.length || 1) > 1 && (
              <span className="px-2 py-0.5 rounded-lg bg-white/15 text-amber-300 text-[11px]">
                {activePillarIdx + 1} / {currentStep.jamaratPillars?.length || 3}
              </span>
            )}
            <span>
              {isEn
                ? PILLAR_LABELS[activePillar].en
                : PILLAR_LABELS[activePillar].ar}
            </span>
            <span className="text-amber-300">
              {standingDuaAfterStoning
                ? isEn
                  ? '• Dua (Qiblah)'
                  : '• الدعاء مستقبل القبلة'
                : `(${activeJamaratCount}/7)`}
            </span>
          </div>
        </div>
      )}

      {/* Takbeer / Ritual Floating Toast (shown only when HUD cards are revealed) */}
      {hudVisible && (takbeerFlash || showTakbirPill) && (
        <div className={`absolute inset-x-0 z-20 flex justify-center px-4 pointer-events-none ${isJamarat ? 'top-44' : 'top-32'}`}>
          <div className="bg-amber-500 text-slate-950 px-4 py-1.5 rounded-xl font-extrabold text-xs shadow-lg">
            {takbeerFlash || (isEn ? 'Allahu Akbar' : 'الله أكبر')}
          </div>
        </div>
      )}

      {/* TAHALLUL GUIDANCE CARD (Matching Umrah Barbershop Stage; yields cleanly when user opens HUD controls) */}
      {sceneReady &&
        tourPhase === 'active' &&
        !hudVisible &&
        currentStep.ritualKind === 'halq_tahallul_asghar' &&
        showHalqTahallulCard && (
          <div
            className="absolute bottom-0 inset-x-0 z-20 px-3 pt-2 flex justify-center pointer-events-none"
            style={{
              paddingBottom: 'max(12px, calc(var(--app-safe-bottom, env(safe-area-inset-bottom, 0px)) + 10px))',
            }}
          >
            <div className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-emerald-400/45 bg-[#0f172a]/92 px-3.5 py-2.5 text-white shadow-2xl space-y-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500 text-slate-950 font-extrabold text-[11px]">
                  {heroChar === 'woman' || heroChar === 'child_f'
                    ? isEn
                      ? 'Female Minor Tahallul — Trimming a Fingertip Length'
                      : 'تحلل المرأة — التقصير قدر أنملة'
                    : isEn
                      ? 'Minor Tahallul — Shaving or Trimming'
                      : 'التحلل الأصغر — الحلق أو التقصير'}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-extrabold text-amber-300">
                    {isEn
                      ? `${stepIdx + 1} / ${steps.length} · Day of Eid in Mina`
                      : `${stepIdx + 1} / ${steps.length} · يوم النحر في منى`}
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
              {heroChar === 'woman' || heroChar === 'child_f' ? (
                <>
                  <p className="text-[11px] sm:text-xs text-slate-100 leading-relaxed font-medium">
                    {isEn
                      ? 'On the Day of Eid (10 Dhul-Hijjah) in Mina, a woman remains in a calm, modest private spot away from men’s barber shops to attain Minor Tahallul:'
                      : 'يوم النحر (١٠ ذو الحجة) في مشعر منى، تبقى المرأة في مكان هادئ ساتر بعيداً عن محال الحلاقة الرجالية، وتقصّر من أطراف شعرها بنفسها للتحلل الأصغر:'}
                  </p>
                  <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-3 py-2 text-[11px] sm:text-xs text-emerald-100 leading-snug">
                    <span className="font-extrabold text-emerald-300">
                      {isEn ? 'Female Ruling: ' : 'حكم التحلل للمرأة: '}
                    </span>
                    {isEn
                      ? 'Trim only a fingertip’s length (~1–2 cm) from hair ends. Shaving is forbidden for women, and she does not enter men’s barber shops.'
                      : 'تقصّر قدر أنملة (نحو ١–٢ سم) فقط من أطراف شعرها بنفسها أو بمساعدة محرم/امرأة في مكان مستور، ولا يجوز لها الحلق ولا تدخل محال حلاقة الرجال.'}
                  </div>
                </>
              ) : (
                <>
                  <p className="text-[11px] sm:text-xs text-slate-100 leading-relaxed font-medium">
                    {isEn
                      ? 'On the Day of Eid (10 Dhul-Hijjah) in Mina, the male pilgrim enters the barber shop for Minor Tahallul and transitions to modest everyday clothes (Thobe):'
                      : 'يوم النحر (١٠ ذو الحجة) في مشعر منى، يتجه الحاج إلى محل الحلاقة للتحلل الأصغر والانتقال من الإحرام إلى الملابس العادية المحتشمة:'}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10.5px] sm:text-[11px] leading-snug">
                    <div className="rounded-xl bg-amber-400/15 border border-amber-300/30 px-2.5 py-1.5 text-amber-100">
                      <span className="font-extrabold text-amber-300">
                        {isEn ? 'For Men: ' : 'للرجل: '}
                      </span>
                      {isEn
                        ? 'Shaving the entire head (Al-Halq) is preferable; trimming all hair evenly also suffices. Ordinary clothes become lawful.'
                        : 'الحلق بالموسى لجميع الرأس أفضل وأعظم أجراً، ويجزئ التقصير من جميع الرأس، ثم يلبس الثوب المعتاد.'}
                    </div>
                    <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1.5 text-emerald-100">
                      <span className="font-extrabold text-emerald-300">
                        {isEn ? 'For Women: ' : 'للمرأة: '}
                      </span>
                      {isEn
                        ? 'Remain away from men’s barber shops and trim only a fingertip’s length (~1–2 cm) from hair ends.'
                        : 'تتحلل في مكان ساتر بعيداً عن محال الحلاقة بتقصير قدر أنملة (١–٢ سم) من أطراف الشعر فقط.'}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

      {/* BOTTOM COLLAPSIBLE CONTROL & RITUAL DOCK (Hidden completely during active tour playback) */}
      {hudVisible && (
      <div
        className="absolute bottom-0 inset-x-0 z-20 p-2.5 sm:p-3 pointer-events-none"
        style={{
          paddingBottom: 'max(12px, calc(var(--app-safe-bottom, env(safe-area-inset-bottom, 0px)) + 10px))',
        }}
      >
        <div ref={qualityMenuRef} className="max-w-3xl mx-auto relative pointer-events-auto">
          {dockExpanded && qualityMenuOpen && (
            <div
              role="menu"
              aria-label={isEn ? 'Performance Mode' : 'وضع الأداء'}
              className={`absolute bottom-full mb-2 z-30 min-w-[134px] rounded-xl bg-[#0f172a]/96 backdrop-blur-md border border-white/15 p-1.5 shadow-2xl space-y-1 ${
                isRTL ? 'left-8 sm:left-14' : 'right-8 sm:right-14'
              }`}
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
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                        : 'text-slate-200 hover:bg-white/10 border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} />
                      <span>{getQualityPresetLabel(preset, isEn)}</span>
                    </span>
                    {active && <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}

          <div className="bg-[#0f172a]/92 border border-white/15 rounded-2xl text-white shadow-2xl overflow-hidden">
          {/* Continuous Smooth Progress Bar */}
          <div className="h-1.5 w-full bg-white/10">
            <div
              ref={progressBarFillRef}
              className="h-full bg-amber-400 transition-[width] duration-150 ease-linear"
              style={{ width: `${Math.min(100, Math.max(1, overallProgress))}%` }}
            />
          </div>

          <div className="px-3.5 py-2 flex items-center justify-between gap-2 border-b border-white/10">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-extrabold text-amber-300 truncate">
                {isEn ? currentStep.subtitleEn : currentStep.subtitleAr}
              </span>
              {currentStep.site === 'haram' &&
                (currentStep.ritualKind.includes('tawaf') || currentStep.ritualKind === 'haram_sai') && (
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-[11px] font-extrabold shrink-0">
                    {isEn ? `Circuit ${liveHaramLap}/7` : `الشوط ${liveHaramLap}/7`}
                  </span>
                )}
              {currentStep.idtiba && heroChar !== 'woman' && heroChar !== 'child_f' && (
                <span className="px-2 py-0.5 rounded-lg bg-sky-500/20 text-sky-300 text-[10px] font-bold shrink-0">
                  {isEn ? 'Idtiba‘ Active' : 'الاضطباع مُفعّل'}
                </span>
              )}
              {currentStep.wearingRegularClothes && heroChar !== 'woman' && heroChar !== 'child_f' && (
                <span className="px-2 py-0.5 rounded-lg bg-white/15 text-slate-200 text-[10px] font-bold shrink-0">
                  {isEn ? 'Modest Thobe (Post-Tahallul)' : 'الملابس العادية المحتشمة'}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setDockExpanded((v) => !v)}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              aria-label="Toggle Panel"
            >
              {dockExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </button>
          </div>

          {dockExpanded && (
            <div className="p-3 space-y-2.5">
              {tourCompleted && (
                <div className="rounded-xl bg-emerald-600/25 border border-emerald-400/40 px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-emerald-200">
                    {isEn
                      ? 'Hajj Tour Completed — May Allah accept your Hajj!'
                      : 'اكتملت جولة الحج — حجّاً مبروراً وسعياً مشكوراً وذنباً مغفوراً!'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setStepIdx(0);
                      stepElapsedRef.current = 0;
                      setStepProgress(0);
                      setTourCompleted(false);
                      setShowCompletionCard(false);
                      setHudVisible(false);
                      hudVisibleRef.current = false;
                      setPlaying(true);
                    }}
                    className="px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 font-extrabold text-[11px] cursor-pointer shrink-0"
                  >
                    {isEn ? 'Replay' : 'إعادة الجولة'}
                  </button>
                </div>
              )}

              <p className="text-xs leading-relaxed text-slate-200 font-medium">
                {isEn ? currentStep.instructionEn : currentStep.instructionAr}
              </p>

              {/* INTERACTIVE MUZDALIFAH PEBBLE PICKING */}
              {isMuzdalifah && (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-800/80 rounded-xl px-3 py-2 border border-amber-400/25">
                  <div className="text-xs font-bold text-amber-200">
                    {isEn
                      ? `Pebbles Collected: ${pebblesCollected} / 70`
                      : `حصى الجمرات الملتقطة: ${pebblesCollected} / 70`}
                  </div>
                  <button
                    type="button"
                    onClick={handlePickPebbles}
                    className="px-3.5 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs cursor-pointer hover:bg-amber-400"
                  >
                    {isEn ? 'Collect 7 Pebbles' : 'التقاط 7 حصيات'}
                  </button>
                </div>
              )}

              {/* INTERACTIVE JAMARAT STONING */}
              {isJamarat && (
                <div className="space-y-2 bg-slate-800/80 rounded-xl p-2.5 border border-amber-400/25">
                  {jamaratStepIndices.length > 1 && (
                    <div className="grid grid-cols-4 gap-1">
                      {jamaratStepIndices.map((jStepIdx) => {
                        const jStep = steps[jStepIdx];
                        const isCurDay = jStepIdx === stepIdx;
                        const dayLabel =
                          jStep.id === 'p5-jamarat-aqabah'
                            ? isEn ? '10th (Aqabah)' : '10 (العقبة)'
                            : jStep.id === 'p6-day11-jamarat'
                              ? isEn ? '11th (All 3)' : '11 (الثلاث)'
                              : jStep.id === 'p6-day12-jamarat'
                                ? isEn ? '12th (All 3)' : '12 (الثلاث)'
                                : isEn ? '13th (All 3)' : '13 (الثلاث)';
                        return (
                          <button
                            key={jStep.id}
                            type="button"
                            onClick={() => smoothGoToStep(jStepIdx, true)}
                            className={`py-1 px-1.5 rounded-lg text-[10px] font-extrabold cursor-pointer border truncate ${
                              isCurDay
                                ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                                : 'bg-white/5 text-white/80 border-white/10 hover:bg-white/15'
                            }`}
                          >
                            {dayLabel}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {currentStep.jamaratPillars && currentStep.jamaratPillars.length > 1 && (
                    <div className="grid grid-cols-3 gap-1.5">
                      {currentStep.jamaratPillars.map((pid, idx) => {
                        const isCur = idx === activePillarIdx;
                        const cnt = jamaratCounts[pid] || 0;
                        return (
                          <button
                            key={pid}
                            type="button"
                            onClick={() => {
                              const total = currentStep.jamaratPillars?.length || 3;
                              const segDur = currentStep.durationSec / total;
                              stepElapsedRef.current = idx * segDur + 0.01;
                              setStepProgress(stepElapsedRef.current / currentStep.durationSec);
                              setStandingDuaAfterStoning(false);
                              setActivePillarIdx(idx);
                              activePillarIdxRef.current = idx;
                            }}
                            className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold cursor-pointer border ${
                              isCur
                                ? 'bg-amber-500 text-slate-950 border-amber-300'
                                : cnt >= 7
                                  ? 'bg-emerald-600/30 text-emerald-300 border-emerald-400/40'
                                  : 'bg-white/10 text-white/80 border-white/10'
                            }`}
                          >
                            {isEn ? PILLAR_LABELS[pid].en.split(' ')[0] : (pid === 'sughra' ? 'الصغرى' : pid === 'wusta' ? 'الوسطى' : 'العقبة')} ({cnt}/7)
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-amber-200">
                      {standingDuaAfterStoning
                        ? isEn
                          ? 'Standing facing Qiblah raising hands in Dua'
                          : 'الوقوف للدعاء مستقبل القبلة بعد الرمي'
                        : isEn
                          ? `${PILLAR_LABELS[activePillar].en}: ${activeJamaratCount} / 7 pebbles`
                          : `${PILLAR_LABELS[activePillar].ar}: ${activeJamaratCount} / 7 حصيات`}
                    </div>

                    {activeJamaratCount < 7 && (
                      <button
                        type="button"
                        onClick={handleThrowPebble}
                        className="px-3.5 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs cursor-pointer hover:bg-amber-400"
                      >
                        {isEn
                          ? `Throw (${activeJamaratCount + 1}/7)`
                          : `رمي حصاة (${activeJamaratCount + 1}/7)`}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* INTERACTIVE HADY STATUS */}
              {isHady && (
                <div className="flex items-center justify-between gap-2 bg-emerald-950/60 rounded-xl px-3 py-2 border border-emerald-400/30">
                  <span className="text-xs font-bold text-emerald-200">
                    {hadyCompleted
                      ? isEn
                        ? 'Hady sacrifice confirmed ✓'
                        : 'تم تأكيد نسك الهدي ✓'
                      : isEn
                        ? 'Offering obligatory Hady (Tamattu‘ / Qiran)…'
                        : 'جارٍ أداء نسك الهدي الواجب على المتمتع والقارن…'}
                  </span>
                  {!hadyCompleted && (
                    <button
                      type="button"
                      onClick={() => {
                        setHadyCompleted(true);
                        showTakbeerBanner(isEn ? 'Hady Confirmed ✓' : 'تم تأكيد الهدي ✓');
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs cursor-pointer"
                    >
                      {isEn ? 'Confirm Now' : 'تأكيد الآن'}
                    </button>
                  )}
                </div>
              )}

              {/* Playback & Controls Bar (Single row: Next on right-start in RTL, Prev on left of Play, icon-only controls) */}
              <div className="flex flex-nowrap items-center justify-between gap-1 sm:gap-1.5 pt-0.5 overflow-x-auto hide-scrollbar">
                <div className="flex flex-nowrap items-center gap-1 sm:gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={stepIdx === 0}
                    onClick={() => smoothGoToStep(Math.max(0, stepIdx - 1))}
                    className={`${isRTL ? 'order-3' : 'order-1'} p-1.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 cursor-pointer shrink-0`}
                    title={isEn ? 'Previous Stage' : 'السابق'}
                    aria-label={isEn ? 'Previous Stage' : 'السابق'}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      camDetachedRef.current = false;
                      followTrackRef.current.active = false;
                      if (tourCompleted) {
                        setStepIdx(0);
                        stepElapsedRef.current = 0;
                        setStepProgress(0);
                        setTourCompleted(false);
                        setShowCompletionCard(false);
                        setHudVisible(false);
                        hudVisibleRef.current = false;
                        setPlaying(true);
                      } else {
                        const next = !playing;
                        if (!next) {
                          setStepProgress(
                            THREE.MathUtils.clamp(
                              stepElapsedRef.current / Math.max(1, stepRef.current.durationSec),
                              0,
                              1
                            )
                          );
                        }
                        setPlaying(next);
                        if (next) {
                          setHudVisible(false);
                          hudVisibleRef.current = false;
                        }
                      }
                    }}
                    className={`order-2 p-1.5 rounded-xl text-slate-950 cursor-pointer shrink-0 ${
                      playing ? 'bg-amber-400 hover:bg-amber-300' : 'bg-amber-500 hover:bg-amber-400'
                    }`}
                    title={playing ? (isEn ? 'Pause' : 'إيقاف') : isEn ? 'Play' : 'تشغيل'}
                  >
                    {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    disabled={stepIdx >= steps.length - 1}
                    onClick={() => smoothGoToStep(Math.min(steps.length - 1, stepIdx + 1))}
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
                    disabled={stepIdx >= steps.length - 1}
                    onClick={handleSkipCurrentStage}
                    className="p-1.5 rounded-xl bg-emerald-500/30 hover:bg-emerald-500/50 border border-emerald-400/40 text-emerald-200 disabled:opacity-35 cursor-pointer shrink-0"
                    title={isEn ? 'Skip Stage' : 'تخطي المرحلة'}
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setSpeed((s) => (s === 1 ? 2 : s === 2 ? 4 : 1))}
                    className="px-2 sm:px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-extrabold cursor-pointer shrink-0"
                    title={isEn ? 'Speed: 1x -> 2x -> 4x' : 'السرعة: 1x -> 2x -> 4x'}
                  >
                    {speed}x
                  </button>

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

                  <button
                    type="button"
                    onClick={() =>
                      setLighting((l) => (l === 'day' ? 'sunset' : l === 'sunset' ? 'night' : 'day'))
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
                      camDetachedRef.current = false;
                      followTrackRef.current.active = false;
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
      )}

      {/* CELEBRATORY STEP-17 HAJJ COMPLETION MODAL */}
      {tourCompleted && showCompletionCard && (
        <div
          className="fixed inset-0 z-[128] bg-black/65 flex items-center justify-center p-4"
          onClick={() => setShowCompletionCard(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-[#0f172a] border border-amber-400/40 text-white p-6 shadow-2xl space-y-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center">
              <Award className="w-8 h-8 text-amber-300" />
            </div>

            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-extrabold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {isEn
                    ? `All ${steps.length} Hajj Rituals Completed`
                    : `اكتمال جميع مناسك الحج (${steps.length} / ${steps.length})`}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-amber-300">
                {isEn
                  ? 'Hajj Tour Completed Successfully!'
                  : 'تمت جولة مناسك الحج بنجاح!'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-200 font-semibold leading-relaxed">
                {isEn
                  ? 'May Allah accept your Hajj, forgive your sins, and reward your efforts. You have completed Tawaf al-Wada (Farewell Tawaf).'
                  : 'حجّاً مبروراً وسعياً مشكوراً وذنباً مغفوراً! لقد أتممت بحمد الله جميع مناسك الحج وصولاً إلى طواف الوداع.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowCompletionCard(false);
                  if (onClose) {
                    onClose();
                  } else {
                    setTourCompleted(false);
                    setStepIdx(0);
                    stepElapsedRef.current = 0;
                    setStepProgress(0);
                    tourPhaseRef.current = 'choose-type';
                    setTourPhase('choose-type');
                  }
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>{isEn ? 'Main Menu' : 'العودة للقائمة الرئيسية'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStepIdx(0);
                  stepElapsedRef.current = 0;
                  setStepProgress(0);
                  setTourCompleted(false);
                  setShowCompletionCard(false);
                  setHudVisible(false);
                  hudVisibleRef.current = false;
                  camDetachedRef.current = false;
                  followTrackRef.current.active = false;
                  snapCamNextFrameRef.current = true;
                  setPlaying(true);
                  playingRef.current = true;
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{isEn ? 'Replay Tour' : 'إعادة الجولة'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowCompletionCard(false)}
              className="text-[11px] font-bold text-slate-400 hover:text-white underline cursor-pointer"
            >
              {isEn ? 'Dismiss & Inspect 3D Scene' : 'إغلاق ومعاينة المشهد ثلاثي الأبعاد'}
            </button>
          </div>
        </div>
      )}

      {/* AUTHENTIC SUPPLICATIONS MODAL */}
      {showDuaModal && (
        <div
          className="fixed inset-0 z-[130] bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowDuaModal(false)}
        >
          <div
            className="w-full sm:max-w-xl max-h-[82dvh] rounded-t-3xl sm:rounded-3xl bg-[#0f172a] border border-white/15 text-white flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-amber-300">
                  {isEn
                    ? `Supplications — ${currentSiteMeta.nameEn}`
                    : `أدعية وأذكار — ${currentSiteMeta.nameAr}`}
                </h3>
                <p className="text-[11px] text-slate-400 font-semibold">
                  {isEn ? currentStep.titleEn : currentStep.titleAr}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDuaModal(false)}
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3">
              {(currentStep.duas.length > 0 ? currentStep.duas : siteDuas).map((d, i) => (
                <div
                  key={i}
                  className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2"
                >
                  <div className="text-xs font-extrabold text-emerald-300">
                    {isEn ? d.titleEn : d.titleAr}
                  </div>
                  {isEn ? (
                    <p className="text-sm sm:text-base leading-relaxed font-semibold text-white">
                      {d.en}
                    </p>
                  ) : (
                    <p className="text-base sm:text-lg leading-[2.1] font-bold text-white">
                      {d.arabic}
                    </p>
                  )}
                  {(d.noteAr || d.noteEn) && (
                    <p className="text-[11px] text-amber-200/90 font-semibold pt-1 border-t border-white/10">
                      {isEn ? d.noteEn : d.noteAr}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
};

export default Hajj3DTourViewer;
