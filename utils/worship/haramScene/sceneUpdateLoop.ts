import * as THREE from 'three';
import { HARAM_DIMENSIONS } from '../../../data/worshipAndHistory/masjidHaram3DData';
import type { HeroCharacterAnimationInput } from '../haramCharacters3D';
import {
  getMasaGroundHeightAt,
  getMasaTerrainSlopeZ,
  lerpCrowdYaw,
  mapSaiSpeedProgress,
  MASA_RAMP_END_Z,
  MASA_SUMMIT_STAND_Z,
  sampleInnerKaabaTawafPoint,
  sampleMasaMobilityLoop,
  sampleSaiPoint,
  sampleTawafPoint,
  sampleWaypointLoop,
  smoothstep01,
} from './typesAndPaths';
import type { HaramSceneContext } from './materialsAndContext';
import {
  DEFAULT_QUALITY_STATE,
  type AdaptiveQualityState,
} from '../threePerformanceOptimizer';

export function createSceneUpdateLoop(ctx: HaramSceneContext): {
  update: (
    elapsed: number,
    tourPlaying?: boolean,
    tourSpeed?: number,
    ritualMode?: string,
    lapTimeFrac?: number,
    isOverheadView?: boolean,
    ritualProgress?: number,
    cameraPos?: THREE.Vector3,
    qualityState?: AdaptiveQualityState,
    frustum?: THREE.Frustum
  ) => void;
  dispose: () => void;
} {
  const masaX = HARAM_DIMENSIONS.masaX;
  const MATAF_MARBLE_TOP_Y = 0.05;
  const CROWD_GRID_CELL = 1.6;
  const FACE_DETAIL_DIST_SQ = 16 * 16;

  const {
    disposables,
    roof: { roofMaterials },
    lighting: { nightGlowLights },
    objs: {
      gateHighlightRing,
      clockHandPivots,
      masaOverheadMeshes,
      barberOverheadGroup,
      barberShopGroup,
      barberInteriorLight,
      barberRigs,
    },
    nav: {
      pathOrbs,
      landmarkGateOrbs,
      showPathForGate,
      setLandmarkToGatePath,
    },
    terrain: {
      getHaramGroundHeightAt,
      resolveArchitectureCollision,
      resolveMatafCollisions,
      resolveMasaCollisions,
    },
    rituals: {
      tawaf7Group,
      sai7Group,
      tawafRingCurves,
      tawafOrbs,
      saiLapCurves,
      saiOrbs,
    },
    hero: {
      rig: heroRig,
      group: heroGroup,
      updateHeroGroundAndHalo,
      maqamWorshippers,
      sampleMaqamPath,
    },
    crowd: {
      walkingSeeds,
      totalWalkers,
      seatedSeeds,
      totalSeated,
      wheelchairAgents,
      electricCartAgents,
      maxTrackedAgents,
      agentX,
      agentZ,
      agentR,
      walkerOffX,
      walkerOffZ,
      walkerNomX,
      walkerNomY,
      walkerNomZ,
      walkerNomYaw,
      walkerSwing,
      walkerBob,
      walkerHarwalah,
      walkerMovable,
      walkerGoingNorth,
      walkerMaxExtentZ,
      walkerSummitSnap,
      walkerLodState,
      seatLodState,
      crowdGridHead,
      crowdGridNext,
      poseState: _pose,
      writeWalkerParts,
      writeSeatedWorshipper,
      flushWalkerUpdates,
      flushSeatedUpdates,
    },
  } = ctx;

  const _orbPos = new THREE.Vector3();
  const _crowdPos = new THREE.Vector3();
  const _crowdNext = new THREE.Vector3();
  const _wcPos = new THREE.Vector3();
  const _wcNext = new THREE.Vector3();
  const _masaTmpPos = new THREE.Vector3();
  const _sepPos = new THREE.Vector3();
  const _maqamPose = { x: 0, z: 0, yaw: 0 };
  const _maqamAnimInput: HeroCharacterAnimationInput = {
    visible: false,
    walking: false,
    praying: false,
    prayPhase: 0,
    idtiba: false,
    hairShort: false,
    wearingRegularClothes: false,
    barefoot: true,
    characterType: 'man',
    walkSpeedScale: 0.92,
  };
  const _barberAnimInput: HeroCharacterAnimationInput = {
    visible: true,
    walking: false,
    wearingRegularClothes: true,
    barefoot: false,
    maleOutfit: 'shirt_trousers',
    maleHeadgear: 'none',
    facialHair: 'light_beard',
    characterType: 'man',
  };
  const MASA_CROWD_DEPART_BLEND = 0.065;
  const MASA_CROWD_ARRIVE_BLEND = 0.075;
  const sampleMasaRoundTrip = (
    walkFracVal: number,
    lapVal: number,
    sx: number,
    sz: number,
    dx: number,
    dz: number,
    harwalahEligible: boolean,
    childOff: number,
    isUpper: boolean,
    out: THREE.Vector3
  ) => {
    const uVal = harwalahEligible ? mapSaiSpeedProgress(walkFracVal, lapVal) : walkFracVal;
    sampleSaiPoint(lapVal, uVal, out, isUpper ? 7.36 : undefined);
    if (childOff !== 0) out.x += childOff;
    if (walkFracVal < MASA_CROWD_DEPART_BLEND) {
      const b = smoothstep01(0, MASA_CROWD_DEPART_BLEND, walkFracVal);
      out.x = THREE.MathUtils.lerp(sx, out.x, b);
      out.z = THREE.MathUtils.lerp(sz, out.z, b);
      out.y = isUpper ? 7.36 : getMasaGroundHeightAt(out.x, out.z);
    } else if (walkFracVal > 1 - MASA_CROWD_ARRIVE_BLEND) {
      const b = smoothstep01(1 - MASA_CROWD_ARRIVE_BLEND, 1, walkFracVal);
      out.x = THREE.MathUtils.lerp(out.x, dx, b);
      out.z = THREE.MathUtils.lerp(out.z, dz, b);
      out.y = isUpper ? 7.36 : getMasaGroundHeightAt(out.x, out.z);
    }
  };

  let _lastUpdateElapsed = -1;
  let _crowdSimTime = 0;
  let _frameCount = 0;
  let _prevCamX = NaN;
  let _prevCamY = NaN;
  let _prevCamZ = NaN;
  let _prevP0nx = NaN;
  let _prevP0nz = NaN;
  let _prevP0c = NaN;
  let _prevCutaway = -1;
  let _prevTourCrowdOnly = false;
  let _prevMidDistSq = -1;
  let _prevDensityPct = -1;
  let _prevHeroX = NaN;
  let _prevHeroZ = NaN;
  let _prevHeroVisible = false;
  let _pausedSettledFrames = 0;
  let _lastSeatedSimTime = -1;
  let _lastShowMasaOverhead: boolean | null = null;
  const _frustumSphere = new THREE.Sphere(new THREE.Vector3(), 2.6);

  const update = (
    elapsed: number,
    tourPlaying: boolean = true,
    tourSpeed: number = 1,
    ritualMode: string = '',
    lapTimeFrac: number = 0,
    isOverheadView: boolean = true,
    ritualProgress: number = 0,
    cameraPos?: THREE.Vector3,
    qualityState?: AdaptiveQualityState,
    frustum?: THREE.Frustum
  ) => {
    void lapTimeFrac;
    _frameCount++;
    const q = qualityState ?? DEFAULT_QUALITY_STATE;
    const hasCam = cameraPos !== undefined;
    const hasFrustum = frustum !== undefined;
    const camX = hasCam ? cameraPos.x : 0;
    const camY = hasCam ? cameraPos.y : 0;
    const camZ = hasCam ? cameraPos.z : 0;
    const midDistSq = q.lodMidDist * q.lodMidDist;
    const gridCutoffSq = (q.lodMidDist + 12) * (q.lodMidDist + 12);
    const densityPct = Math.round(THREE.MathUtils.clamp(q.crowdDensityRatio ?? 1, 0.25, 1) * 100);
    const heroState = ctx.hero.state;
    const frameDt =
      _lastUpdateElapsed < 0 ? 0 : THREE.MathUtils.clamp(elapsed - _lastUpdateElapsed, 0, 0.1);
    _lastUpdateElapsed = elapsed;
    const crowdSpeedScale = tourPlaying ? tourSpeed : 0;
    _crowdSimTime += frameDt * crowdSpeedScale;
    const targetOp = ctx.roof.currentCutawayMode === 0 ? 1 : 0;
    for (let i = 0; i < roofMaterials.length; i++) {
      const mat = roofMaterials[i];
      if (Math.abs(targetOp - mat.opacity) > 0.005) {
        mat.opacity += (targetOp - mat.opacity) * 0.14;
        if (Math.abs(targetOp - mat.opacity) <= 0.005) {
          mat.opacity = targetOp;
        }
      } else if (mat.opacity !== targetOp) {
        mat.opacity = targetOp;
      }
      const nextTransparent = mat.opacity < 0.995;
      if (mat.transparent !== nextTransparent) {
        mat.transparent = nextTransparent;
        mat.needsUpdate = true;
      }
      mat.depthWrite = !nextTransparent;
      mat.visible = mat.opacity > 0.005;
    }

    if (gateHighlightRing.visible) {
      const scale = 1 + Math.sin(elapsed * 3.5) * 0.08;
      gateHighlightRing.scale.set(scale, scale, 1);
    }

    if (ctx.nav.currentCurve && pathOrbs.length > 0) {
      for (let i = 0; i < pathOrbs.length; i++) {
        const t = ((elapsed * 0.22) + i / pathOrbs.length) % 1;
        ctx.nav.currentCurve.getPointAt(t, _orbPos);
        const gy = getHaramGroundHeightAt(_orbPos.x, _orbPos.z) + 0.015;
        pathOrbs[i].position.set(_orbPos.x, gy, _orbPos.z);
      }
    }

    if (tawaf7Group.visible) {
      for (let i = 0; i < tawafOrbs.length; i++) {
        const item = tawafOrbs[i];
        const speed = item.lap < 3 ? 0.065 : 0.048;
        const u = (elapsed * speed + item.phase) % 1;
        tawafRingCurves[item.lap].getPointAt(u, _orbPos);
        const gy = MATAF_MARBLE_TOP_Y + 0.014;
        item.mesh.position.set(_orbPos.x, gy, _orbPos.z);
        const s =
          ctx.rituals.currentActiveTawafLap > 0 && item.lap + 1 === ctx.rituals.currentActiveTawafLap
            ? 1.35
            : 0.85;
        item.mesh.scale.setScalar(s);
      }
    }

    if (sai7Group.visible) {
      for (let i = 0; i < saiOrbs.length; i++) {
        const item = saiOrbs[i];
        const u = (elapsed * 0.045 + item.phase) % 1;
        saiLapCurves[item.lap].getPointAt(u, _orbPos);
        const gy = getMasaGroundHeightAt(_orbPos.x, _orbPos.z) + 0.015;
        item.mesh.position.set(_orbPos.x, gy, _orbPos.z);
        const s =
          ctx.rituals.currentActiveSaiLap > 0 && item.lap + 1 === ctx.rituals.currentActiveSaiLap
            ? 1.35
            : 0.85;
        item.mesh.scale.setScalar(s);
      }
    }

    if (ctx.nav.landmarkGateCurve && landmarkGateOrbs.length > 0) {
      for (let i = 0; i < landmarkGateOrbs.length; i++) {
        const u = (elapsed * 0.14 + i / landmarkGateOrbs.length) % 1;
        ctx.nav.landmarkGateCurve.getPointAt(u, _orbPos);
        landmarkGateOrbs[i].position.copy(_orbPos).setY(_orbPos.y + 0.2);
      }
    }

    const makkahSecTotal = ((Date.now() / 1000) + 3 * 3600) % 43200;
    const hourRotZ = -((makkahSecTotal / 43200) * Math.PI * 2);
    const minuteRotZ = -(((makkahSecTotal % 3600) / 3600) * Math.PI * 2);
    for (let i = 0; i < clockHandPivots.length; i++) {
      clockHandPivots[i].hourPivot.rotation.z = hourRotZ;
      clockHandPivots[i].minutePivot.rotation.z = minuteRotZ;
    }

    const isOverheadRitual =
      isOverheadView &&
      (ritualMode === 'arrival' ||
        ritualMode === 'gate-entry' ||
        ritualMode === 'black-stone' ||
        ritualMode === 'tawaf-7' ||
        ritualMode === 'maqam-prayer' ||
        ritualMode === 'zamzam' ||
        ritualMode === 'safa-dua' ||
        ritualMode === 'sai-7' ||
        ritualMode === 'marwah-tahallul' ||
        ritualMode === 'miqat' ||
        ritualMode === 'makkah_reihram' ||
        ritualMode === 'haram_tawaf_umrah' ||
        ritualMode === 'haram_tawaf_qudum' ||
        ritualMode === 'haram_tawaf_ifadah' ||
        ritualMode === 'haram_tawaf_wada' ||
        ritualMode === 'haram_maqam' ||
        ritualMode === 'haram_zamzam' ||
        ritualMode === 'haram_safa_approach' ||
        ritualMode === 'haram_sai' ||
        ritualMode === 'haram_tahallul_umrah');
    let showMasaOverhead = true;
    if (masaOverheadMeshes.length > 0) {
      const hideMasaOverhead =
        ctx.roof.currentCutawayMode >= 2 ||
        (isOverheadView &&
          (ritualMode === 'sai-7' ||
            ritualMode === 'safa-dua' ||
            ritualMode === 'marwah-tahallul' ||
            ritualMode === 'haram_tahallul_umrah' ||
            ritualMode === 'zamzam' ||
            ritualMode === 'gate-entry'));
      showMasaOverhead = !hideMasaOverhead;
      for (let i = 0; i < masaOverheadMeshes.length; i++) {
        masaOverheadMeshes[i].visible = showMasaOverhead;
      }
    }
    barberOverheadGroup.visible =
      ctx.roof.currentCutawayMode === 0 &&
      !(isOverheadView && (ritualMode === 'marwah-tahallul' || ritualMode === 'haram_tahallul_umrah'));

    // Keep secondary PointLights stable per preset/tier so Three.js never recompiles shaders mid-walk
    const enableInteriorPointLights = q.tier < 2 && ctx.lighting.currentPreset !== 'day';
    for (let i = 0; i < nightGlowLights.length; i++) {
      const light = nightGlowLights[i];
      light.visible = enableInteriorPointLights && light.intensity > 0.01;
    }
    barberInteriorLight.visible =
      q.tier < 2 &&
      barberInteriorLight.intensity > 0.01 &&
      barberShopGroup.visible &&
      (ctx.lighting.currentPreset !== 'day' ||
        ritualMode === 'marwah-tahallul' ||
        ritualMode === 'haram_tahallul_umrah');

    const isEnteringBlackStone =
      ritualMode === 'gate-entry' ||
      (ritualMode.startsWith('haram_tawaf_') && ritualProgress < 0.12);
    const distToBsEntry = Math.hypot(heroState.x - 9.62, heroState.z - 9.62);
    const isNearBsEntry = isEnteringBlackStone && distToBsEntry < 12.0;
    const avoidStationaryHero = heroState.visible && !heroState.walking;
    const crowdAvoidMatafHero =
      heroState.visible &&
      (!heroState.walking || ritualMode === 'zamzam' || isNearBsEntry);
    const walkerHeroClearance = !heroState.walking ? (isOverheadRitual ? 2.45 : 1.55) : 1.15;
    const wcHeroClearance = !heroState.walking ? (isOverheadRitual ? 3.25 : 2.15) : 1.45;
    const isMoving = crowdSpeedScale > 0;

    const p0 = hasFrustum ? frustum.planes[0] : null;
    const p0nx = p0 ? p0.normal.x : 0;
    const p0nz = p0 ? p0.normal.z : 0;
    const p0c = p0 ? p0.constant : 0;
    const cutawayNow = ctx.roof.currentCutawayMode;
    const tourCrowdOnly = Boolean(ctx.crowd.tourCrowdOnly);
    const camOrFrustumChanged =
      !hasCam ||
      Math.abs(camX - _prevCamX) > 0.02 ||
      Math.abs(camY - _prevCamY) > 0.02 ||
      Math.abs(camZ - _prevCamZ) > 0.02 ||
      Math.abs(p0nx - _prevP0nx) > 0.002 ||
      Math.abs(p0nz - _prevP0nz) > 0.002 ||
      Math.abs(p0c - _prevP0c) > 0.02;
    const viewChanged =
      camOrFrustumChanged ||
      cutawayNow !== _prevCutaway ||
      tourCrowdOnly !== _prevTourCrowdOnly ||
      midDistSq !== _prevMidDistSq ||
      densityPct !== _prevDensityPct ||
      showMasaOverhead !== _lastShowMasaOverhead;
    const heroMoved =
      heroState.visible !== _prevHeroVisible ||
      Math.abs(heroState.x - _prevHeroX) > 0.05 ||
      Math.abs(heroState.z - _prevHeroZ) > 0.05;

    if (isMoving || heroMoved) {
      _pausedSettledFrames = 0;
    } else {
      _pausedSettledFrames++;
    }
    const runWalkersAndGrid =
      isMoving ||
      _pausedSettledFrames <= 1 ||
      heroMoved ||
      viewChanged ||
      (heroGroup.visible && heroState.walking);

    let trackedCount = 0;
    let totalDynamicCount = 0;
    if (runWalkersAndGrid) {
    for (let i = 0; i < totalWalkers; i++) {
      const seed = walkingSeeds[i];
      const cullKey = seed.parentSeedIndex >= 0 ? seed.parentSeedIndex : i;
      const isTourExcludedWalker =
        tourCrowdOnly &&
        (seed.arena === 'plaza_walk' ||
          (seed.arena === 'zamzam_drinker' &&
            !(
              Math.hypot(seed.baseX, seed.baseZ) < 42.5 ||
              (seed.baseX > 58 && seed.baseX < 89 && Math.abs(seed.baseZ) < 82)
            )));
      if ((densityPct < 100 && ((cullKey * 37 + 13) % 100) >= densityPct) || isTourExcludedWalker) {
        walkerMovable[i] = 0;
        if (walkerLodState[i] !== 2) {
          writeWalkerParts(i, seed, -9999, -100, -9999, 0, 0, 0, false, 0, 2);
        }
        agentX[trackedCount] = -9999;
        agentZ[trackedCount] = -9999;
        agentR[trackedCount] = 0.01;
        trackedCount++;
        continue;
      }
      _pose.hasCustomPose = false;
      _pose.showCup = false;

      if (seed.arena === 'mataf_inner') {
        const t = (_crowdSimTime * seed.speed + seed.phase) % 1;
        sampleInnerKaabaTawafPoint(seed.lap, t, _crowdPos);
        sampleInnerKaabaTawafPoint(seed.lap, (t + 0.015) % 1, _crowdNext);
        const baseYaw = Math.atan2(_crowdNext.x - _crowdPos.x, _crowdNext.z - _crowdPos.z);
        resolveMatafCollisions(_crowdPos, walkerHeroClearance, crowdAvoidMatafHero);
        const ramalActive = seed.lap <= 1 && !seed.isFemale && !seed.isElderly && !seed.isChild;
        const freq = ramalActive ? 5.8 : 5.3;
        const swingAmp = ramalActive ? 0.30 : 0.30;
        walkerMovable[i] = 1;
        walkerNomX[i] = _crowdPos.x;
        walkerNomY[i] = 0.06;
        walkerNomZ[i] = _crowdPos.z;
        walkerNomYaw[i] = baseYaw;
        walkerSwing[i] = isMoving ? Math.sin(_crowdSimTime * freq + seed.strideOffset) * swingAmp : 0;
        walkerBob[i] = isMoving ? Math.abs(Math.cos(_crowdSimTime * freq + seed.strideOffset)) * 0.04 : 0;
        walkerHarwalah[i] = ramalActive ? 1 : 0;
      } else if (seed.arena === 'mataf') {
        const t = (_crowdSimTime * seed.speed + seed.phase) % 1;
        sampleTawafPoint(seed.lap, t, _crowdPos);
        sampleTawafPoint(seed.lap, (t + 0.012) % 1, _crowdNext);

        if (seed.isChild && seed.parentSeedIndex >= 0) {
          const rCur = Math.hypot(_crowdPos.x, _crowdPos.z) || 1;
          _crowdPos.x += (_crowdPos.x / rCur) * seed.childRadialOffset;
          _crowdPos.z += (_crowdPos.z / rCur) * seed.childRadialOffset;
          const rNext = Math.hypot(_crowdNext.x, _crowdNext.z) || 1;
          _crowdNext.x += (_crowdNext.x / rNext) * seed.childRadialOffset;
          _crowdNext.z += (_crowdNext.z / rNext) * seed.childRadialOffset;
        }

        const baseYaw = Math.atan2(_crowdNext.x - _crowdPos.x, _crowdNext.z - _crowdPos.z);
        resolveMatafCollisions(_crowdPos, walkerHeroClearance, crowdAvoidMatafHero);
        const ramalActive = seed.lap < 3 && !seed.isFemale && !seed.isElderly && !seed.isChild;
        const freq = ramalActive ? 5.8 : seed.isElderly ? 4.4 : seed.isChild ? 7.0 : 5.5;
        const swingAmp = ramalActive ? 0.30 : seed.isElderly ? 0.24 : 0.34;
        walkerMovable[i] = 1;
        walkerNomX[i] = _crowdPos.x;
        walkerNomY[i] = 0.06;
        walkerNomZ[i] = _crowdPos.z;
        walkerNomYaw[i] = baseYaw;
        walkerSwing[i] = isMoving ? Math.sin(_crowdSimTime * freq + seed.strideOffset) * swingAmp : 0;
        walkerBob[i] = isMoving ? Math.abs(Math.cos(_crowdSimTime * freq + seed.strideOffset)) * 0.045 : 0;
        walkerHarwalah[i] = ramalActive ? 1 : 0;
      } else if (seed.arena === 'masa' || seed.arena === 'masa_upper') {
        const isUpper = seed.arena === 'masa_upper';
        if (isUpper && !showMasaOverhead) {
          walkerMovable[i] = 0;
          _crowdPos.set(-9999, -100, -9999);
          if (walkerLodState[i] !== 2) {
            writeWalkerParts(i, seed, -9999, -100, -9999, 0, 0, 0, false, 0, 2);
          }
          agentX[trackedCount] = -9999;
          agentZ[trackedCount] = -9999;
          agentR[trackedCount] = 0.01;
          trackedCount++;
          continue;
        }
        const MASA_CROWD_WALK_END = 0.84;
        const MASA_CROWD_SPEED_MULT = 0.30;

        const cycle = (_crowdSimTime * seed.speed * MASA_CROWD_SPEED_MULT + seed.phase) % 1;
        const isEvenHalf = cycle < 0.5;
        const halfT = isEvenHalf ? cycle * 2 : (cycle - 0.5) * 2;
        const evenLap = seed.evenLap ?? (seed.lap % 2 === 0 ? seed.lap : (seed.lap + 1) % 7);
        const oddLap = seed.oddLap ?? (seed.lap % 2 === 1 ? seed.lap : Math.min(5, seed.lap + 1));
        const activeLap = isEvenHalf ? evenLap : oddLap;
        const nextLap = isEvenHalf ? oddLap : evenLap;

        const childOff = seed.isChild && seed.parentSeedIndex >= 0 ? seed.childRadialOffset : 0;
        const safaX = (seed.safaStandX ?? masaX - 2.4) + childOff;
        const safaZ = seed.safaStandZ ?? 66.85;
        const marwahX = (seed.marwahStandX ?? masaX + 2.4) + childOff;
        const marwahZ = seed.marwahStandZ ?? -66.85;

        const startStandX = isEvenHalf ? safaX : marwahX;
        const startStandZ = isEvenHalf ? safaZ : marwahZ;
        const destStandX = isEvenHalf ? marwahX : safaX;
        const destStandZ = isEvenHalf ? marwahZ : safaZ;
        const activeHarwalah = !seed.isFemale && !seed.isElderly && !seed.isChild && activeLap <= 1;
        const nextHarwalah = !seed.isFemale && !seed.isElderly && !seed.isChild && nextLap <= 1;

        walkerGoingNorth[i] = isEvenHalf ? 1 : 0;

        if (halfT < MASA_CROWD_WALK_END) {
          const walkFrac = halfT / MASA_CROWD_WALK_END;
          const w0 = Math.min(0.988, walkFrac);
          const w1 = Math.min(1, w0 + 0.012);
          sampleMasaRoundTrip(walkFrac, activeLap, startStandX, startStandZ, destStandX, destStandZ, activeHarwalah, childOff, isUpper, _crowdPos);
          sampleMasaRoundTrip(w0, activeLap, startStandX, startStandZ, destStandX, destStandZ, activeHarwalah, childOff, isUpper, _masaTmpPos);
          sampleMasaRoundTrip(w1, activeLap, startStandX, startStandZ, destStandX, destStandZ, activeHarwalah, childOff, isUpper, _crowdNext);

          const nearSummit =
            walkFrac < MASA_CROWD_DEPART_BLEND || walkFrac > 1 - MASA_CROWD_ARRIVE_BLEND;
          const maxExtentZ = nearSummit ? 67.85 : MASA_RAMP_END_Z;
          walkerMaxExtentZ[i] = maxExtentZ;
          walkerSummitSnap[i] =
            walkFrac < 0.05
              ? 1 - walkFrac / 0.05
              : walkFrac > 0.94
                ? (walkFrac - 0.94) / 0.06
                : 0;

          resolveMasaCollisions(_crowdPos, isEvenHalf, walkerHeroClearance, avoidStationaryHero, maxExtentZ);
          const yaw = Math.atan2(_crowdNext.x - _masaTmpPos.x, _crowdNext.z - _masaTmpPos.z);
          const maleHarwalahLane = !seed.isFemale && !seed.isElderly && !seed.isChild && activeLap <= 1;
          const inGreenZone = _crowdPos.z >= 12.5 && _crowdPos.z <= 37.5;
          const harwalahActive = inGreenZone && maleHarwalahLane && !isUpper;
          const freq = harwalahActive ? 7.2 : seed.isElderly ? 4.0 : seed.isChild ? 6.2 : 4.9;
          const swingAmp = harwalahActive ? 0.45 : seed.isElderly ? 0.22 : 0.31;
          walkerMovable[i] = 1;
          walkerNomX[i] = _crowdPos.x;
          walkerNomY[i] = isUpper ? 7.36 : getMasaGroundHeightAt(_crowdPos.x, _crowdPos.z) + 0.01;
          walkerNomZ[i] = _crowdPos.z;
          walkerNomYaw[i] = yaw;
          walkerSwing[i] = isMoving ? Math.sin(_crowdSimTime * freq + seed.strideOffset) * swingAmp : 0;
          walkerBob[i] = isMoving ? Math.abs(Math.cos(_crowdSimTime * freq + seed.strideOffset)) * 0.04 : 0;
          walkerHarwalah[i] = harwalahActive ? 1 : 0;
        } else {
          const stopT = THREE.MathUtils.clamp(
            (halfT - MASA_CROWD_WALK_END) / (1 - MASA_CROWD_WALK_END),
            0,
            1
          );
          sampleMasaRoundTrip(0.988, activeLap, startStandX, startStandZ, destStandX, destStandZ, activeHarwalah, childOff, isUpper, _masaTmpPos);
          const arriveYaw = Math.atan2(destStandX - _masaTmpPos.x, destStandZ - _masaTmpPos.z);
          sampleMasaRoundTrip(0.012, nextLap, destStandX, destStandZ, startStandX, startStandZ, nextHarwalah, childOff, isUpper, _crowdNext);
          const nextDepartYaw = Math.atan2(_crowdNext.x - destStandX, _crowdNext.z - destStandZ);
          const kaabaYaw = Math.atan2(-destStandX, -destStandZ);

          let standYaw = kaabaYaw;
          if (stopT < 0.18) {
            standYaw = lerpCrowdYaw(arriveYaw, kaabaYaw, smoothstep01(0, 0.18, stopT));
          } else if (stopT > 0.82) {
            standYaw = lerpCrowdYaw(kaabaYaw, nextDepartYaw, smoothstep01(0.82, 1.0, stopT));
          }

          const duaUp = smoothstep01(0.14, 0.26, stopT) * (1 - smoothstep01(0.76, 0.88, stopT));
          const duaWave = Math.sin(_crowdSimTime * 2.0 + seed.strideOffset) * 0.08 * duaUp;
          _pose.hasCustomPose = true;
          _pose.leanX = 0.03 * duaUp;
          _pose.headRx = -0.14 * duaUp + duaWave * 0.35;
          _pose.headRy = Math.sin(_crowdSimTime * 0.9 + seed.strideOffset) * 0.06 * duaUp;
          _pose.armLRx = -0.14 - 0.98 * duaUp + duaWave;
          _pose.armLRy = -0.20 * duaUp;
          _pose.armLRz = 0.06 + 0.08 * duaUp;
          _pose.armRRx = -0.14 - 0.98 * duaUp - duaWave * 0.6;
          _pose.armRRy = 0.20 * duaUp;
          _pose.armRRz = -0.06 - 0.08 * duaUp;

          const standY = isUpper ? 7.36 : getMasaGroundHeightAt(destStandX, destStandZ) + 0.01;
          const slopeZ = isUpper ? 0 : getMasaTerrainSlopeZ(destStandX, destStandZ);
          walkerMovable[i] = 0;
          walkerMaxExtentZ[i] = 67.85;
          walkerSummitSnap[i] = 1;
          _crowdPos.set(destStandX, standY, destStandZ);
          let standLod: 0 | 1 | 2 = 0;
          let standShowFace = true;
          if (hasFrustum) {
            _frustumSphere.center.set(destStandX, standY + 0.9, destStandZ);
            if (!frustum.intersectsSphere(_frustumSphere)) {
              standLod = 2;
            }
          }
          if (standLod !== 2 && hasCam) {
            const standDistSq =
              (destStandX - camX) * (destStandX - camX) +
              (standY - camY) * (standY - camY) +
              (destStandZ - camZ) * (destStandZ - camZ);
            if (standDistSq >= midDistSq) {
              standLod = 1;
              standShowFace = false;
            } else {
              standShowFace = standDistSq < FACE_DETAIL_DIST_SQ;
            }
          }
          if (
            standLod === 0 ||
            walkerLodState[i] !== standLod ||
            (standLod === 1 && (i + _frameCount) % q.remoteAnimStride === 0)
          ) {
            writeWalkerParts(
              i,
              seed,
              destStandX,
              standY,
              destStandZ,
              standYaw,
              0,
              0,
              false,
              slopeZ,
              standLod,
              standShowFace
            );
          }
        }
      } else if (seed.arena === 'kaaba_static') {
        walkerMovable[i] = 0;
        const sim = _crowdSimTime * 1.8 + seed.strideOffset;
        const sidestep = isMoving ? Math.sin(sim * 0.85) * 0.14 : 0;
        const perpX = Math.cos(seed.baseYaw);
        const perpZ = -Math.sin(seed.baseYaw);
        const px = seed.baseX + perpX * sidestep;
        const pz = seed.baseZ + perpZ * sidestep;
        _crowdPos.set(px, seed.baseY, pz);

        _pose.hasCustomPose = true;
        if (seed.actionRole === 'black_stone_inner') {
          const reachWave = 0.5 + 0.5 * Math.sin(sim * 1.35);
          _pose.leanX = 0.12 + reachWave * 0.22;
          _pose.headRx = -0.08 + reachWave * 0.14;
          _pose.headRy = Math.sin(sim * 0.7) * 0.12;
          _pose.armRRx = -1.15 - reachWave * 0.52;
          _pose.armRRy = 0.18;
          _pose.armRRz = -0.06;
          _pose.armLRx = -0.65 - Math.sin(sim * 1.1) * 0.22;
          _pose.armLRy = -0.15;
          _pose.armLRz = 0.12;
        } else if (seed.actionRole === 'black_stone_queue') {
          const istilamCycle = Math.sin(sim * 1.1);
          _pose.leanX = 0.04 + Math.sin(sim * 0.9) * 0.04;
          _pose.headRx = -0.14 + Math.sin(sim * 1.2) * 0.05;
          _pose.headRy = Math.sin(sim * 0.65) * 0.14;
          _pose.armRRx = -1.28 + istilamCycle * 0.24;
          _pose.armRRy = 0.12;
          _pose.armRRz = -0.05;
          _pose.armLRx = istilamCycle > 0 ? -0.95 : -0.35;
          _pose.armLRy = -0.14;
          _pose.armLRz = 0.12;
        } else {
          const duaWave = Math.sin(sim * 1.15) * 0.12;
          _pose.leanX = 0.03 + Math.sin(sim * 0.8) * 0.03;
          _pose.headRx = -0.16 + duaWave * 0.4;
          _pose.headRy = Math.sin(sim * 0.55) * 0.08;
          _pose.armLRx = -1.12 + duaWave;
          _pose.armLRy = -0.22;
          _pose.armLRz = 0.14;
          _pose.armRRx = -1.12 - duaWave * 0.6;
          _pose.armRRy = 0.22;
          _pose.armRRz = -0.14;
        }
        const footShuffle = isMoving ? Math.sin(sim * 1.6) * 0.11 : 0;
        const bob = isMoving ? Math.abs(Math.cos(sim * 1.6)) * 0.022 : 0;
        let kLod: 0 | 1 | 2 = 0;
        let kShowFace = true;
        if (hasFrustum) {
          _frustumSphere.center.set(px, seed.baseY + 0.9, pz);
          if (!frustum.intersectsSphere(_frustumSphere)) {
            kLod = 2;
          }
        }
        if (kLod !== 2 && hasCam) {
          const kDistSq =
            (px - camX) * (px - camX) +
            (seed.baseY - camY) * (seed.baseY - camY) +
            (pz - camZ) * (pz - camZ);
          if (kDistSq >= midDistSq) {
            kLod = 1;
            kShowFace = false;
          } else {
            kShowFace = kDistSq < FACE_DETAIL_DIST_SQ;
          }
        }
        if (
          kLod === 0 ||
          walkerLodState[i] !== kLod ||
          (kLod === 1 && (i + _frameCount) % q.remoteAnimStride === 0)
        ) {
          writeWalkerParts(
            i,
            seed,
            px,
            seed.baseY,
            pz,
            seed.baseYaw,
            footShuffle,
            bob,
            false,
            0,
            kLod,
            kShowFace
          );
        }
      } else if (seed.arena === 'zamzam_drinker') {
        walkerMovable[i] = 0;
        const cycle = ((_crowdSimTime * 0.24 + seed.phase) % 1);
        let px = seed.baseX;
        let pz = seed.baseZ;
        if (heroState.visible) {
          const hdx = px - heroState.x;
          const hdz = pz - heroState.z;
          const hd = Math.hypot(hdx, hdz);
          if (hd < 1.15 && hd > 0.01) {
            px += (hdx / hd) * (1.15 - hd);
            pz += (hdz / hd) * (1.15 - hd);
          }
        }
        _crowdPos.set(px, seed.baseY, pz);
        _pose.hasCustomPose = true;
        _pose.showCup = true;

        if (cycle < 0.28) {
          const u = Math.sin((cycle / 0.28) * Math.PI);
          _pose.leanX = 0.04 + u * 0.14;
          _pose.headRx = 0.18 * u;
          _pose.headRy = 0;
          _pose.armRRx = -0.78 - u * 0.34;
          _pose.armRRy = 0.06;
          _pose.armRRz = -0.06;
          _pose.armLRx = -0.22;
          _pose.armLRy = 0;
          _pose.armLRz = 0.08;
        } else if (cycle < 0.64) {
          const u = Math.sin(((cycle - 0.28) / 0.36) * Math.PI);
          _pose.leanX = -0.04 * u;
          _pose.headRx = -0.24 * u;
          _pose.headRy = 0;
          _pose.armRRx = -0.82 - u * 1.06;
          _pose.armRRy = 0.28 * u;
          _pose.armRRz = 0.06 * u;
          _pose.armLRx = -0.35 - u * 0.25;
          _pose.armLRy = -0.1;
          _pose.armLRz = 0.10;
        } else if (cycle < 0.86) {
          const u = Math.sin(((cycle - 0.64) / 0.22) * Math.PI);
          _pose.leanX = 0.02;
          _pose.headRx = -0.14 * u;
          _pose.headRy = Math.sin(_crowdSimTime * 1.4 + seed.strideOffset) * 0.1;
          _pose.armRRx = -0.72;
          _pose.armRRy = 0.08;
          _pose.armRRz = -0.05;
          _pose.armLRx = -0.35 - u * 0.78;
          _pose.armLRy = -0.18;
          _pose.armLRz = 0.12;
        } else {
          _pose.leanX = 0.02;
          _pose.headRx = 0;
          _pose.headRy = Math.sin(_crowdSimTime * 1.2 + seed.strideOffset) * 0.14;
          _pose.armRRx = -0.68;
          _pose.armRRy = 0.05;
          _pose.armRRz = -0.07;
          _pose.armLRx = -0.18;
          _pose.armLRy = 0;
          _pose.armLRz = 0.08;
        }
        const footShift = isMoving ? Math.sin(_crowdSimTime * 2.2 + seed.strideOffset) * 0.07 : 0;
        const bob = isMoving ? Math.abs(Math.cos(_crowdSimTime * 2.2 + seed.strideOffset)) * 0.016 : 0;
        let zLod: 0 | 1 | 2 = 0;
        let zShowFace = true;
        if (hasFrustum) {
          _frustumSphere.center.set(px, seed.baseY + 0.9, pz);
          if (!frustum.intersectsSphere(_frustumSphere)) {
            zLod = 2;
          }
        }
        if (zLod !== 2 && hasCam) {
          const zDistSq =
            (px - camX) * (px - camX) +
            (seed.baseY - camY) * (seed.baseY - camY) +
            (pz - camZ) * (pz - camZ);
          if (zDistSq >= midDistSq) {
            zLod = 1;
            zShowFace = false;
          } else {
            zShowFace = zDistSq < FACE_DETAIL_DIST_SQ;
          }
        }
        if (
          zLod === 0 ||
          walkerLodState[i] !== zLod ||
          (zLod === 1 && (i + _frameCount) % q.remoteAnimStride === 0)
        ) {
          writeWalkerParts(
            i,
            seed,
            px,
            seed.baseY,
            pz,
            seed.baseYaw,
            footShift,
            bob,
            false,
            0,
            zLod,
            zShowFace
          );
        }
      } else if (seed.arena === 'plaza_walk' && seed.waypoints && seed.waypointDists && seed.totalPathDist) {
        const u = (_crowdSimTime * seed.speed + seed.phase) % 1;
        sampleWaypointLoop(seed.waypoints, seed.waypointDists, seed.totalPathDist, u, _crowdPos);
        sampleWaypointLoop(seed.waypoints, seed.waypointDists, seed.totalPathDist, (u + 0.015) % 1, _crowdNext);
        const dirDx = _crowdNext.x - _crowdPos.x;
        const dirDz = _crowdNext.z - _crowdPos.z;
        const dirLen = Math.hypot(dirDx, dirDz) || 1;
        if (seed.laneSpread !== 0) {
          const rightX = -dirDz / dirLen;
          const rightZ = dirDx / dirLen;
          _crowdPos.x += rightX * seed.laneSpread;
          _crowdPos.z += rightZ * seed.laneSpread;
          _crowdNext.x += rightX * seed.laneSpread;
          _crowdNext.z += rightZ * seed.laneSpread;
        }
        resolveArchitectureCollision(_crowdPos, 0.48);
        const yaw = Math.atan2(_crowdNext.x - _crowdPos.x, _crowdNext.z - _crowdPos.z);
        const freq = seed.isElderly ? 4.3 : 5.4;
        const swingAmp = seed.isElderly ? 0.24 : 0.33;
        walkerMovable[i] = 1;
        walkerNomX[i] = _crowdPos.x;
        walkerNomY[i] = getHaramGroundHeightAt(_crowdPos.x, _crowdPos.z);
        walkerNomZ[i] = _crowdPos.z;
        walkerNomYaw[i] = yaw;
        walkerSwing[i] = isMoving ? Math.sin(_crowdSimTime * freq + seed.strideOffset) * swingAmp : 0;
        walkerBob[i] = isMoving ? Math.abs(Math.cos(_crowdSimTime * freq + seed.strideOffset)) * 0.042 : 0;
        walkerHarwalah[i] = 0;
      }

      if (walkerMovable[i] === 1) {
        agentX[trackedCount] = walkerNomX[i] + walkerOffX[i] * 0.88;
        agentZ[trackedCount] = walkerNomZ[i] + walkerOffZ[i] * 0.88;
        agentR[trackedCount] = seed.isChild ? 0.34 : seed.arena === 'plaza_walk' ? 0.48 : 0.44;
      } else {
        agentX[trackedCount] = _crowdPos.x;
        agentZ[trackedCount] = _crowdPos.z;
        agentR[trackedCount] = seed.isChild ? 0.34 : 0.44;
      }
      trackedCount++;
    }
    }

    if (isMoving || _crowdSimTime !== _lastSeatedSimTime || viewChanged || _pausedSettledFrames <= 1) {
      for (let i = 0; i < totalSeated; i++) {
        const s = seatedSeeds[i];
        const seatCulled = densityPct < 100 && ((i * 41 + 7) % 100) >= densityPct;
        const seatTourExcluded = tourCrowdOnly && Math.hypot(s.x, s.z) >= 42.5;
        let seatLod: 0 | 1 | 2 =
          seatCulled || seatTourExcluded || (s.y > 5 && cutawayNow >= 2) ? 2 : 0;
        let seatShowFace = true;
        if (seatLod !== 2 && hasFrustum) {
          _frustumSphere.center.set(s.x, s.y + 0.65, s.z);
          if (!frustum.intersectsSphere(_frustumSphere)) {
            seatLod = 2;
          }
        }
        if (seatLod !== 2 && hasCam) {
          const sDistSq =
            (s.x - camX) * (s.x - camX) + (s.y - camY) * (s.y - camY) + (s.z - camZ) * (s.z - camZ);
          if (sDistSq >= midDistSq) {
            seatLod = 1;
            seatShowFace = false;
          } else {
            seatShowFace = sDistSq < FACE_DETAIL_DIST_SQ;
          }
        }
        if (
          seatLod === 0 ||
          seatLodState[i] !== seatLod ||
          (seatLod === 1 && (i + _frameCount) % (q.remoteAnimStride * 2) === 0)
        ) {
          writeSeatedWorshipper(i, s, _crowdSimTime, seatLod, seatShowFace);
        }
      }
      _lastSeatedSimTime = _crowdSimTime;
      flushSeatedUpdates();
    }

    if (runWalkersAndGrid) {

    for (let w = 0; w < wheelchairAgents.length; w++) {
      const wc = wheelchairAgents[w];
      let wcYaw = 0;
      if (wc.arena === 'mataf') {
        const t = (_crowdSimTime * wc.speed + wc.phase) % 1;
        sampleTawafPoint(wc.lap, t, _wcPos);
        sampleTawafPoint(wc.lap, (t + 0.015) % 1, _wcNext);
        wcYaw = Math.atan2(_wcNext.x - _wcPos.x, _wcNext.z - _wcPos.z);
        resolveMatafCollisions(_wcPos, wcHeroClearance, crowdAvoidMatafHero);
        wc.group.position.set(_wcPos.x, 0.05, _wcPos.z);
        wc.group.rotation.y = wcYaw;
        if (isMoving) {
          wc.wheelAngle += 0.045 * crowdSpeedScale;
        }
      } else {
        const t = (_crowdSimTime * wc.speed + wc.phase) % 1;
        sampleMasaMobilityLoop(1.70, t, _wcPos);
        sampleMasaMobilityLoop(1.70, (t + 0.008) % 1, _wcNext);
        const wcDx = _wcNext.x - _wcPos.x;
        const wcDz = _wcNext.z - _wcPos.z;
        const wcDy = _wcNext.y - _wcPos.y;
        const wcHoriz = Math.hypot(wcDx, wcDz) || 1;
        wcYaw = Math.atan2(wcDx, wcDz);
        wc.group.position.set(_wcPos.x, _wcPos.y, _wcPos.z);
        wc.group.rotation.order = 'YXZ';
        wc.group.rotation.set(-Math.atan2(wcDy, wcHoriz), wcYaw, 0);
        if (isMoving) {
          wc.wheelAngle += 0.056 * crowdSpeedScale;
        }
      }

      agentX[trackedCount] = _wcPos.x;
      agentZ[trackedCount] = _wcPos.z;
      agentR[trackedCount] = 0.64;
      trackedCount++;
      if (wc.hasAttendant) {
        agentX[trackedCount] = _wcPos.x - Math.sin(wcYaw) * 0.78;
        agentZ[trackedCount] = _wcPos.z - Math.cos(wcYaw) * 0.78;
        agentR[trackedCount] = 0.44;
        trackedCount++;
      }

      wc.wheelL.rotation.x = wc.wheelAngle;
      wc.wheelR.rotation.x = wc.wheelAngle;
      if (wc.hasAttendant && wc.attendantLegL && wc.attendantLegR) {
        const legS = isMoving ? Math.sin(_crowdSimTime * 5.0 + w) * 0.32 : 0;
        wc.attendantLegL.rotation.x = legS;
        wc.attendantLegR.rotation.x = -legS;
      } else if (!wc.hasAttendant) {
        const pump = isMoving ? Math.sin(_crowdSimTime * 4.5 + w) * 0.22 : 0;
        wc.armL.rotation.x = -0.58 + pump;
        wc.armR.rotation.x = -0.58 + pump;
      }
    }

    for (let c = 0; c < electricCartAgents.length; c++) {
      const cart = electricCartAgents[c];
      const t = (_crowdSimTime * cart.speed + cart.phase) % 1;
      sampleMasaMobilityLoop(cart.laneHalfOffset, t, _wcPos);
      sampleMasaMobilityLoop(cart.laneHalfOffset, (t + 0.008) % 1, _wcNext);
      const cartDx = _wcNext.x - _wcPos.x;
      const cartDz = _wcNext.z - _wcPos.z;
      const cartDy = _wcNext.y - _wcPos.y;
      const cartHoriz = Math.hypot(cartDx, cartDz) || 1;
      const cartYaw = Math.atan2(cartDx, cartDz);
      cart.group.position.set(_wcPos.x, _wcPos.y, _wcPos.z);
      cart.group.rotation.order = 'YXZ';
      cart.group.rotation.set(-Math.atan2(cartDy, cartHoriz), cartYaw, 0);
      if (isMoving) {
        cart.wheelAngle += 0.11 * crowdSpeedScale;
      }
      for (let wi = 0; wi < cart.wheels.length; wi++) {
        cart.wheels[wi].rotation.x = cart.wheelAngle;
      }

      agentX[trackedCount] = _wcPos.x;
      agentZ[trackedCount] = _wcPos.z;
      agentR[trackedCount] = 0.95;
      trackedCount++;
    }

    totalDynamicCount = trackedCount;
    for (let sIdx = 0; sIdx < totalSeated; sIdx++) {
      if (densityPct < 100 && ((sIdx * 41 + 7) % 100) >= densityPct) continue;
      const sw = seatedSeeds[sIdx];
      if (tourCrowdOnly && Math.hypot(sw.x, sw.z) >= 42.5) continue;
      agentX[trackedCount] = sw.x;
      agentZ[trackedCount] = sw.z;
      agentR[trackedCount] = sw.kind === 'sleep' ? 0.85 : 0.48;
      trackedCount++;
    }

    const isMaqamPrayer = ritualMode === 'maqam-prayer';
    const isZamzamAfterMaqam = ritualMode === 'zamzam';
    const showMaqamWorshippers = isMaqamPrayer || isZamzamAfterMaqam;
    const mp = isMaqamPrayer
      ? THREE.MathUtils.clamp(ritualProgress, 0, 1)
      : isZamzamAfterMaqam
        ? 1.0 + THREE.MathUtils.clamp(ritualProgress, 0, 1) * (24 / 34)
        : 0;

    for (let m = 0; m < maqamWorshippers.length; m++) {
      const mw = maqamWorshippers[m];
      if (!showMaqamWorshippers) {
        mw.rig.root.visible = false;
        continue;
      }

      let wVisible = true;
      let wx = mw.spotX;
      let wz = mw.spotZ;
      let wyaw = mw.qiblaYaw;
      let wWalking = false;
      let wPraying = false;
      let wPrayPhase = 0;

      if (mw.role === 'cycle') {
        const cyclePos = (mw.initPrayPhase + mp / mw.prayDuration) % 1;
        if (cyclePos < 0.92) {
          wPraying = true;
          wPrayPhase = cyclePos / 0.92;
        } else {
          wPraying = false;
        }
      } else if (mw.role === 'starting') {
        if (mp < mw.tStart) {
          wPraying = false;
        } else {
          const elapsedSinceStart = mp - mw.tStart;
          const dur = mw.prayDuration;
          if (elapsedSinceStart < dur) {
            wPraying = true;
            wPrayPhase = elapsedSinceStart / dur;
          } else {
            const postT = elapsedSinceStart - dur;
            if (postT < 0.12) {
              wPraying = false;
            } else {
              wPraying = true;
              wPrayPhase = ((postT - 0.12) / dur) % 1;
            }
          }
        }
      } else if (mw.role === 'finishing') {
        if (mp < mw.tStart) {
          wPraying = true;
          wPrayPhase = THREE.MathUtils.clamp(
            mw.initPrayPhase + (mp / Math.max(0.01, mw.tStart)) * (1 - mw.initPrayPhase),
            0,
            1
          );
        } else if (mp < mw.tTurn) {
          const turnT = THREE.MathUtils.smoothstep(mp, mw.tStart, mw.tTurn);
          const p0 = mw.waypoints[0];
          const p1 = mw.waypoints[1];
          const exitYaw = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
          wyaw = lerpCrowdYaw(mw.qiblaYaw, exitYaw, turnT);
        } else if (mp <= mw.tMoveEnd) {
          const walkU = (mp - mw.tTurn) / Math.max(0.01, mw.tMoveEnd - mw.tTurn);
          sampleMaqamPath(mw.waypoints, mw.segCumDist, mw.totalPathDist, walkU, _maqamPose);
          wx = _maqamPose.x;
          wz = _maqamPose.z;
          wyaw = _maqamPose.yaw;
          wWalking = tourPlaying;
        } else {
          wVisible = false;
        }
      } else {
        if (mp < mw.tStart) {
          const walkU = mp / Math.max(0.01, mw.tStart);
          sampleMaqamPath(mw.waypoints, mw.segCumDist, mw.totalPathDist, walkU, _maqamPose);
          wx = _maqamPose.x;
          wz = _maqamPose.z;
          wyaw = _maqamPose.yaw;
          wWalking = tourPlaying;
        } else if (mp < mw.tTurn) {
          const n = mw.waypoints.length;
          const prevPt = mw.waypoints[n - 2];
          const endPt = mw.waypoints[n - 1];
          const arrivalYaw = Math.atan2(endPt[0] - prevPt[0], endPt[1] - prevPt[1]);
          const turnT = THREE.MathUtils.smoothstep(mp, mw.tStart, mw.tTurn);
          wyaw = lerpCrowdYaw(arrivalYaw, mw.qiblaYaw, turnT);
        } else {
          const elapsedSinceStart = mp - mw.tTurn;
          const dur = mw.prayDuration;
          if (elapsedSinceStart < dur) {
            wPraying = true;
            wPrayPhase = elapsedSinceStart / dur;
          } else {
            const postT = elapsedSinceStart - dur;
            if (postT < 0.12) {
              wPraying = false;
            } else {
              wPraying = true;
              wPrayPhase = ((postT - 0.12) / dur) % 1;
            }
          }
        }
      }

      mw.rig.root.visible = wVisible;
      if (!wVisible) continue;

      const wy = getHaramGroundHeightAt(wx, wz);
      mw.rig.root.position.set(wx, wy, wz);
      mw.rig.root.rotation.y = wyaw;

      _maqamAnimInput.visible = true;
      _maqamAnimInput.walking = wWalking;
      _maqamAnimInput.praying = wPraying;
      _maqamAnimInput.prayPhase = wPrayPhase;
      _maqamAnimInput.wearingRegularClothes = mw.regularClothes;
      _maqamAnimInput.barefoot = true;
      _maqamAnimInput.maleOutfit = mw.maleOutfit;
      _maqamAnimInput.maleHeadgear = mw.maleHeadgear;
      _maqamAnimInput.femaleStyle = mw.femaleStyle;
      _maqamAnimInput.facialHair = mw.facialHair;
      _maqamAnimInput.characterType = mw.charType;
      _maqamAnimInput.walkSpeedScale = 0.88;
      mw.rig.updateAnimation(_maqamAnimInput, elapsed + m * 0.73, isOverheadRitual);

      if (trackedCount < maxTrackedAgents) {
        agentX[trackedCount] = wx;
        agentZ[trackedCount] = wz;
        agentR[trackedCount] = wPraying ? 0.62 : 0.48;
        trackedCount++;
      }
    }

    const activeGridCount = Math.min(trackedCount, crowdGridNext.length);
    for (let iter = 0; iter < 1; iter++) {
      crowdGridHead.fill(-1);
      for (let k = 0; k < activeGridCount; k++) {
        const ax = agentX[k];
        if (ax < -9000) continue;
        const cx = Math.floor(ax / CROWD_GRID_CELL);
        const cz = Math.floor(agentZ[k] / CROWD_GRID_CELL);
        const bucket = ((cx * 73856093) ^ (cz * 19349663)) & 2047;
        crowdGridNext[k] = crowdGridHead[bucket];
        crowdGridHead[bucket] = k;
      }

      for (let i = 0; i < totalWalkers; i++) {
        if (walkerMovable[i] === 0) continue;
        let x = agentX[i];
        let z = agentZ[i];
        if (hasCam) {
          const cdx = x - camX;
          const cdz = z - camZ;
          if (cdx * cdx + cdz * cdz > gridCutoffSq) continue;
        }
        const seed = walkingSeeds[i];
        const ri = agentR[i];
        const cx = Math.floor(x / CROWD_GRID_CELL);
        const cz = Math.floor(z / CROWD_GRID_CELL);

        for (let ox = -1; ox <= 1; ox++) {
          for (let oz = -1; oz <= 1; oz++) {
            const bucket = (((cx + ox) * 73856093) ^ ((cz + oz) * 19349663)) & 2047;
            let j = crowdGridHead[bucket];
            while (j >= 0) {
              if (j !== i) {
                const dx = x - agentX[j];
                const dz = z - agentZ[j];
                const minSep = ri + agentR[j] + 0.12;
                if (Math.abs(dx) < minSep && Math.abs(dz) < minSep) {
                  const dSq = dx * dx + dz * dz;
                  if (dSq < minSep * minSep) {
                    const dist = Math.sqrt(dSq);
                    let ux = 1;
                    let uz = 0;
                    if (dist > 1e-4) {
                      ux = dx / dist;
                      uz = dz / dist;
                    } else {
                      const angFallback = (i * 1.618) % (Math.PI * 2);
                      ux = Math.cos(angFallback);
                      uz = Math.sin(angFallback);
                    }
                    const otherMovable = j < totalWalkers && walkerMovable[j] === 1;
                    const push = (minSep - dist) * (otherMovable ? 0.52 : 0.92);
                    x += ux * push;
                    z += uz * push;
                  }
                }
              }
              j = crowdGridNext[j];
            }
          }
        }

        if (seed.arena === 'plaza_walk') {
          _sepPos.set(x, 0, z);
          resolveArchitectureCollision(_sepPos, 0.48);
          x = _sepPos.x;
          z = _sepPos.z;
          if (heroState.visible) {
            const hdx = x - heroState.x;
            const hdz = z - heroState.z;
            const hdSq = hdx * hdx + hdz * hdz;
            if (hdSq < 1.0 && hdSq > 1e-4) {
              const hd = Math.sqrt(hdSq);
              x += (hdx / hd) * (1.0 - hd) * 0.7;
              z += (hdz / hd) * (1.0 - hd) * 0.7;
            }
          }
        } else if (seed.arena === 'mataf' || seed.arena === 'mataf_inner') {
          _sepPos.set(x, 0, z);
          resolveMatafCollisions(_sepPos, walkerHeroClearance, crowdAvoidMatafHero);
          x = _sepPos.x;
          z = _sepPos.z;
        } else if (seed.arena === 'masa' || seed.arena === 'masa_upper') {
          _sepPos.set(x, 0, z);
          resolveMasaCollisions(
            _sepPos,
            walkerGoingNorth[i] === 1,
            walkerHeroClearance,
            avoidStationaryHero,
            walkerMaxExtentZ[i] || MASA_RAMP_END_Z
          );
          x = _sepPos.x;
          z = _sepPos.z;
        }

        agentX[i] = x;
        agentZ[i] = z;
      }
    }

    _pose.hasCustomPose = false;
    _pose.showCup = false;
    for (let i = 0; i < totalWalkers; i++) {
      if (walkerMovable[i] === 0) continue;
      const seed = walkingSeeds[i];
      const snapT = seed.arena === 'masa' || seed.arena === 'masa_upper' ? walkerSummitSnap[i] : 0;
      const fx = snapT > 0 ? THREE.MathUtils.lerp(agentX[i], walkerNomX[i], snapT) : agentX[i];
      const fz = snapT > 0 ? THREE.MathUtils.lerp(agentZ[i], walkerNomZ[i], snapT) : agentZ[i];
      walkerOffX[i] = THREE.MathUtils.clamp(fx - walkerNomX[i], -2.6, 2.6);
      walkerOffZ[i] = THREE.MathUtils.clamp(fz - walkerNomZ[i], -2.6, 2.6);
      const isMasaGround = seed.arena === 'masa';
      const finalY = isMasaGround
        ? getMasaGroundHeightAt(fx, fz) + 0.01
        : seed.arena === 'plaza_walk'
          ? getHaramGroundHeightAt(fx, fz)
          : walkerNomY[i];
      const slopeZ = isMasaGround ? getMasaTerrainSlopeZ(fx, fz) : 0;
      let wLod: 0 | 1 | 2 = 0;
      let wShowFace = true;
      if (hasFrustum) {
        _frustumSphere.center.set(fx, finalY + 0.9, fz);
        if (!frustum.intersectsSphere(_frustumSphere)) {
          wLod = 2;
        }
      }
      if (wLod !== 2 && hasCam) {
        const wDistSq =
          (fx - camX) * (fx - camX) + (finalY - camY) * (finalY - camY) + (fz - camZ) * (fz - camZ);
        if (wDistSq >= midDistSq) {
          wLod = 1;
          wShowFace = false;
        } else {
          wShowFace = wDistSq < FACE_DETAIL_DIST_SQ;
        }
      }
      if (
        wLod === 0 ||
        walkerLodState[i] !== wLod ||
        (wLod === 1 && (i + _frameCount) % q.remoteAnimStride === 0)
      ) {
        writeWalkerParts(
          i,
          seed,
          fx,
          finalY,
          fz,
          walkerNomYaw[i],
          walkerSwing[i],
          walkerBob[i],
          walkerHarwalah[i] === 1,
          slopeZ,
          wLod,
          wShowFace
        );
      }
    }

    flushWalkerUpdates();
    }

    _prevCamX = camX;
    _prevCamY = camY;
    _prevCamZ = camZ;
    _prevP0nx = p0nx;
    _prevP0nz = p0nz;
    _prevP0c = p0c;
    _prevCutaway = cutawayNow;
    _prevTourCrowdOnly = tourCrowdOnly;
    _prevMidDistSq = midDistSq;
    _prevDensityPct = densityPct;
    _prevHeroX = heroState.x;
    _prevHeroZ = heroState.z;
    _prevHeroVisible = heroState.visible;
    _lastShowMasaOverhead = showMasaOverhead;
    void totalDynamicCount;

    if (heroGroup.visible) {
      const heroScale = isOverheadRitual ? 1.85 : 1;
      heroRig.halo.visible = isOverheadRitual && (tawaf7Group.visible || sai7Group.visible);
      heroRig.updateAnimation(heroState, elapsed, isOverheadRitual);

      const stepDt = Math.max(0.001, Math.min(frameDt || 0.016, 0.05));
      const heroBodyR = isOverheadRitual ? 0.62 : 0.40;
      const heroMargin = isOverheadRitual ? 0.28 : 0.20;
      if (
        Math.hypot(heroState.x + ctx.hero.avoidX - ctx.hero.worldPrevX, heroState.z + ctx.hero.avoidZ - ctx.hero.worldPrevZ) >
        10.0
      ) {
        ctx.hero.avoidX = 0;
        ctx.hero.avoidZ = 0;
      }

      if (heroState.walking) {
        const fwdX = Math.sin(heroState.yaw);
        const fwdZ = Math.cos(heroState.yaw);
        const rightX = -fwdZ;
        const rightZ = fwdX;

        const curHx = heroState.x + ctx.hero.avoidX;
        const curHz = heroState.z + ctx.hero.avoidZ;
        let steerX = 0;
        let steerZ = 0;
        let weightSum = 0;

        for (let k = 0; k < trackedCount; k++) {
          const ax = agentX[k];
          const az = agentZ[k];
          const minSep = heroBodyR + agentR[k] + heroMargin;

          const relX = ax - curHx;
          const relZ = az - curHz;
          const dist = Math.hypot(relX, relZ);

          const ahead = relX * fwdX + relZ * fwdZ;
          const lat = relX * rightX + relZ * rightZ;
          const lookAheadRange = minSep + 3.4;
          const latBand = minSep + 0.85;
          if (ahead > -0.3 && ahead < lookAheadRange && Math.abs(lat) < latBand) {
            const aheadT = 1 - Math.max(0, ahead) / lookAheadRange;
            const latT = 1 - Math.abs(lat) / latBand;
            const w = aheadT * aheadT * latT;
            const sideSign = lat >= 0 ? -1 : 1;
            const mag = Math.max(0.28, minSep + 0.45 - Math.abs(lat));
            steerX += rightX * sideSign * mag * w;
            steerZ += rightZ * sideSign * mag * w;
            weightSum += w;
          }

          const cushion = minSep + 0.55;
          if (dist < cushion) {
            const inv = dist > 0.02 ? 1 / dist : 1;
            const ux = dist > 0.02 ? (curHx - ax) * inv : rightX;
            const uz = dist > 0.02 ? (curHz - az) * inv : rightZ;
            const closeness = (cushion - dist) / cushion;
            const w = 0.6 + closeness * 1.4;
            steerX += ux * (minSep * 0.95) * w;
            steerZ += uz * (minSep * 0.95) * w;
            weightSum += w;
          }
        }

        let desiredAvoidX = weightSum > 0.001 ? steerX / Math.max(1, weightSum) : 0;
        let desiredAvoidZ = weightSum > 0.001 ? steerZ / Math.max(1, weightSum) : 0;
        if (heroState.x >= masaX - 4.0 && heroState.z >= 60.0) {
          const summitTaper = 1 - smoothstep01(60.0, MASA_SUMMIT_STAND_Z, heroState.z);
          desiredAvoidX *= summitTaper;
          desiredAvoidZ *= summitTaper;
        }
        let bsRelaxBoost = 0;
        if (isEnteringBlackStone && distToBsEntry < 10.5) {
          const bsTaper = smoothstep01(1.8, 10.5, distToBsEntry);
          desiredAvoidX *= bsTaper;
          desiredAvoidZ *= bsTaper;
          bsRelaxBoost = 1 - bsTaper;
        }
        const desiredMag = Math.hypot(desiredAvoidX, desiredAvoidZ);
        if (desiredMag > 1.10) {
          desiredAvoidX = (desiredAvoidX / desiredMag) * 1.10;
          desiredAvoidZ = (desiredAvoidZ / desiredMag) * 1.10;
        }

        const blendRate = THREE.MathUtils.lerp(2.4, 6.5, bsRelaxBoost);
        const blendAlpha = 1 - Math.exp(-blendRate * stepDt);
        let nextAvoidX = ctx.hero.avoidX + (desiredAvoidX - ctx.hero.avoidX) * blendAlpha;
        let nextAvoidZ = ctx.hero.avoidZ + (desiredAvoidZ - ctx.hero.avoidZ) * blendAlpha;
        const dAvoidX = nextAvoidX - ctx.hero.avoidX;
        const dAvoidZ = nextAvoidZ - ctx.hero.avoidZ;
        const dAvoidLen = Math.hypot(dAvoidX, dAvoidZ);
        const maxAvoidSpeed =
          (heroState.harwalah ? 1.85 : 1.25) *
          (1 + 1.15 * bsRelaxBoost) *
          Math.max(0.4, tourSpeed);
        const maxAvoidStep = maxAvoidSpeed * stepDt;
        if (dAvoidLen > maxAvoidStep && dAvoidLen > 1e-5) {
          const s = maxAvoidStep / dAvoidLen;
          nextAvoidX = ctx.hero.avoidX + dAvoidX * s;
          nextAvoidZ = ctx.hero.avoidZ + dAvoidZ * s;
        }
        ctx.hero.avoidX = nextAvoidX;
        ctx.hero.avoidZ = nextAvoidZ;

        let hx = heroState.x + ctx.hero.avoidX;
        let hz = heroState.z + ctx.hero.avoidZ;

        ctx.hero.safePos.set(hx, 0, hz);
        resolveArchitectureCollision(ctx.hero.safePos, heroBodyR + 0.26);
        hx = ctx.hero.safePos.x;
        hz = ctx.hero.safePos.z;

        ctx.hero.avoidX = hx - heroState.x;
        ctx.hero.avoidZ = hz - heroState.z;

        const moveDx = hx - ctx.hero.worldPrevX;
        const moveDz = hz - ctx.hero.worldPrevZ;
        const moveDist = Math.hypot(moveDx, moveDz);
        let targetYaw = heroState.yaw;
        if (moveDist > 0.012 && moveDist < 1.5) {
          const moveYaw = Math.atan2(moveDx, moveDz);
          let deltaYaw = moveYaw - heroState.yaw;
          while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
          while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
          targetYaw = heroState.yaw + THREE.MathUtils.clamp(deltaYaw, -0.20, 0.20);
        }
        let yawErr = targetYaw - ctx.hero.visualYaw;
        while (yawErr > Math.PI) yawErr -= Math.PI * 2;
        while (yawErr < -Math.PI) yawErr += Math.PI * 2;
        ctx.hero.visualYaw += yawErr * (1 - Math.exp(-5.0 * stepDt));
        updateHeroGroundAndHalo(hx, hz, heroState.y, ctx.hero.visualYaw, heroScale);
        ctx.hero.worldPrevX = hx;
        ctx.hero.worldPrevZ = hz;
      } else {
        const relaxAlpha = 1 - Math.exp(-3.0 * stepDt);
        let dAvoidX = -ctx.hero.avoidX * relaxAlpha;
        let dAvoidZ = -ctx.hero.avoidZ * relaxAlpha;
        const dAvoidLen = Math.hypot(dAvoidX, dAvoidZ);
        const maxRelaxStep = 1.45 * Math.max(0.4, tourSpeed) * stepDt;
        if (dAvoidLen > maxRelaxStep && dAvoidLen > 1e-5) {
          const s = maxRelaxStep / dAvoidLen;
          dAvoidX *= s;
          dAvoidZ *= s;
        }
        ctx.hero.avoidX += dAvoidX;
        ctx.hero.avoidZ += dAvoidZ;
        ctx.hero.safePos.set(heroState.x + ctx.hero.avoidX, 0, heroState.z + ctx.hero.avoidZ);
        resolveArchitectureCollision(ctx.hero.safePos, heroBodyR + 0.26);
        const hx = ctx.hero.safePos.x;
        const hz = ctx.hero.safePos.z;
        let yawErr = heroState.yaw - ctx.hero.visualYaw;
        while (yawErr > Math.PI) yawErr -= Math.PI * 2;
        while (yawErr < -Math.PI) yawErr += Math.PI * 2;
        ctx.hero.visualYaw += yawErr * (1 - Math.exp(-7.0 * stepDt));
        updateHeroGroundAndHalo(hx, hz, heroState.y, ctx.hero.visualYaw, heroScale);
        ctx.hero.worldPrevX = hx;
        ctx.hero.worldPrevZ = hz;
      }
    }

    const showBarbers =
      barberShopGroup.visible &&
      (!tourCrowdOnly || ritualMode === 'marwah-tahallul' || ritualMode === 'haram_tahallul_umrah');
    for (let b = 0; b < barberRigs.length; b++) {
      const barber = barberRigs[b];
      barber.rig.root.visible = showBarbers;
      if (showBarbers) {
        _barberAnimInput.facialHair = b === 0 ? 'light_beard' : 'mustache';
        barber.rig.updateAnimation(
          _barberAnimInput,
          elapsed + barber.phaseOffset,
          isOverheadRitual
        );
      }
    }
  };

  const dispose = () => {
    showPathForGate(null);
    setLandmarkToGatePath(null);
    disposables.forEach((d) => {
      try {
        d.dispose();
      } catch {}
    });
  };

  return { update, dispose };
}
