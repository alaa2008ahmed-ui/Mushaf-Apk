import * as THREE from 'three';
import {
  HARAM_DIMENSIONS,
  RitualOverlayMode,
} from '../../../data/worshipAndHistory/masjidHaram3DData';
import {
  createHeroCharacterRig,
  FemaleOutfitStyle,
  FootwearStyle,
  HeroCharacterType,
  HeroHairStyle,
  MaleFacialHairStyle,
  MaleHeadgearStyle,
  MaleOutfitStyle,
} from '../haramCharacters3D';
import {
  getMasaGroundHeightAt,
  getMasaTerrainSlopeZ,
  LightingPreset,
  MaqamWorshipperConfig,
  MaqamWorshipperRole,
  SAI_EVEN_U_END,
  SAI_EVEN_U_START,
  SAI_ODD_U_END,
  SAI_ODD_U_START,
  sampleSaiPoint,
  sampleTawafPoint,
  TourHeroState,
} from './typesAndPaths';
import type { HaramSceneContext } from './materialsAndContext';

export function buildLightingAndTourVisuals(ctx: HaramSceneContext): void {
  const {
    root,
    track,
    isSoftwareGl: _isSoftwareGl,
    textures: { charTextures },
    mats: {
      emissiveGoldMat,
      greenMasaMat,
      greenNeonMat,
      lampGlowMat,
      clockDialMat,
      clockCrestMat,
      clockBandMat,
      clockMashrabiyaMat,
    },
    decals: {
      createFlatGroundRibbon,
      flatChevronGeo,
      flatFloorOrbGeo,
      flatOrbDecalMat,
    },
    roof: { upperRoofMeshes, lowerRoofMeshes },
    lighting: { nightGlowLights },
    objs: { barberInteriorLight },
  } = ctx;

  const masaX = HARAM_DIMENSIONS.masaX;

  // =========================================================================
  // 10. THREE-POINT STUDIO + INTERIOR MASA & MATAF LIGHTING RIG
  // =========================================================================
  const ambientLight = new THREE.AmbientLight(0xfffdf8, 0.42);
  root.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0xc7b396, 0.92);
  hemiLight.position.set(0, 120, 0);
  root.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff6e5, 2.02);
  sunLight.position.set(135, 118, 72);
  sunLight.castShadow = false;
  root.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0xbae6fd, 0.72);
  fillLight.position.set(-120, 82, -105);
  root.add(fillLight);

  const kaabaFlood = new THREE.PointLight(0xffebc2, 0.85, 80, 1.4);
  kaabaFlood.position.set(0, 18, 0);
  root.add(kaabaFlood);
  nightGlowLights.push(kaabaFlood);

  const safaInteriorLight = new THREE.PointLight(0xfff1cf, 1.5, 52, 1.3);
  safaInteriorLight.position.set(masaX, 11.5, 66);
  root.add(safaInteriorLight);
  nightGlowLights.push(safaInteriorLight);

  const masaGreenLight = new THREE.PointLight(0x10b981, 3.2, 36, 1.25);
  masaGreenLight.position.set(masaX, 5.6, 25.0);
  root.add(masaGreenLight);
  nightGlowLights.push(masaGreenLight);

  const masaGreenUpperLight = new THREE.PointLight(0x34d399, 2.2, 38, 1.25);
  masaGreenUpperLight.position.set(masaX, 12.2, 25.0);
  root.add(masaGreenUpperLight);
  nightGlowLights.push(masaGreenUpperLight);

  const marwahInteriorLight = new THREE.PointLight(0xfff1cf, 1.5, 52, 1.3);
  marwahInteriorLight.position.set(masaX, 11.5, -66);
  root.add(marwahInteriorLight);
  nightGlowLights.push(marwahInteriorLight);

  const expInteriorLight = new THREE.PointLight(0xfff0cc, 1.2, 85, 1.4);
  expInteriorLight.position.set(0, 12.0, -88);
  root.add(expInteriorLight);
  nightGlowLights.push(expInteriorLight);

  const _skyColor = new THREE.Color();
  const applyLighting = (preset: LightingPreset, scene: THREE.Scene) => {
    ctx.lighting.currentPreset = preset;
    if (preset === 'day') {
      _skyColor.setHex(0xdbeafe);
      scene.background = _skyColor;
      scene.fog = new THREE.FogExp2(0xdbeafe, 0.0012);
      ambientLight.color.setHex(0xfffdf8);
      ambientLight.intensity = 0.42;
      hemiLight.color.setHex(0xe0f2fe);
      hemiLight.groundColor.setHex(0xcab598);
      hemiLight.intensity = 0.94;
      sunLight.color.setHex(0xfff6e5);
      sunLight.intensity = 2.02;
      sunLight.position.set(135, 118, 72);
      fillLight.color.setHex(0xbae6fd);
      fillLight.intensity = 0.72;
      emissiveGoldMat.emissiveIntensity = 0.25;
      greenMasaMat.emissiveIntensity = 1.35;
      greenNeonMat.emissiveIntensity = 2.05;
      lampGlowMat.emissiveIntensity = 0.7;
      kaabaFlood.intensity = 0.75;
      safaInteriorLight.intensity = 1.45;
      masaGreenLight.intensity = 3.1;
      masaGreenUpperLight.intensity = 2.1;
      marwahInteriorLight.intensity = 1.45;
      expInteriorLight.intensity = 1.15;
      barberInteriorLight.intensity = 2.4;
      clockDialMat.emissive.setHex(0xffffff);
      clockDialMat.emissiveIntensity = 0.22;
      clockCrestMat.emissiveIntensity = 0.28;
      clockBandMat.emissiveIntensity = 0.26;
      clockMashrabiyaMat.emissiveIntensity = 0.14;
    } else if (preset === 'sunset') {
      _skyColor.setHex(0xfdba74);
      scene.background = _skyColor;
      scene.fog = new THREE.FogExp2(0xf3a678, 0.0014);
      ambientLight.color.setHex(0xfee2c5);
      ambientLight.intensity = 0.38;
      hemiLight.color.setHex(0xfed7aa);
      hemiLight.groundColor.setHex(0x5b4636);
      hemiLight.intensity = 0.82;
      sunLight.color.setHex(0xff9e54);
      sunLight.intensity = 2.15;
      sunLight.position.set(-140, 42, 65);
      fillLight.color.setHex(0x818cf8);
      fillLight.intensity = 0.58;
      emissiveGoldMat.emissiveIntensity = 0.78;
      greenMasaMat.emissiveIntensity = 1.45;
      greenNeonMat.emissiveIntensity = 2.25;
      lampGlowMat.emissiveIntensity = 1.15;
      kaabaFlood.intensity = 2.2;
      safaInteriorLight.intensity = 2.1;
      masaGreenLight.intensity = 3.8;
      masaGreenUpperLight.intensity = 2.6;
      marwahInteriorLight.intensity = 2.1;
      expInteriorLight.intensity = 1.85;
      barberInteriorLight.intensity = 3.0;
      clockDialMat.emissive.setHex(0xd1fae5);
      clockDialMat.emissiveIntensity = 0.65;
      clockCrestMat.emissiveIntensity = 0.72;
      clockBandMat.emissiveIntensity = 0.68;
      clockMashrabiyaMat.emissiveIntensity = 0.42;
    } else {
      _skyColor.setHex(0x0b1220);
      scene.background = _skyColor;
      scene.fog = new THREE.FogExp2(0x0b1220, 0.0013);
      ambientLight.color.setHex(0x64748b);
      ambientLight.intensity = 0.72;
      hemiLight.color.setHex(0x94a3b8);
      hemiLight.groundColor.setHex(0x475569);
      hemiLight.intensity = 1.18;
      sunLight.color.setHex(0xc7d2fe);
      sunLight.intensity = 1.15;
      sunLight.position.set(-70, 125, -60);
      fillLight.color.setHex(0xfde68a);
      fillLight.intensity = 0.96;
      emissiveGoldMat.emissiveIntensity = 1.38;
      greenMasaMat.emissiveIntensity = 1.85;
      greenNeonMat.emissiveIntensity = 2.65;
      lampGlowMat.emissiveIntensity = 1.5;
      kaabaFlood.intensity = 3.8;
      safaInteriorLight.intensity = 2.8;
      masaGreenLight.intensity = 4.6;
      masaGreenUpperLight.intensity = 3.2;
      marwahInteriorLight.intensity = 2.8;
      expInteriorLight.intensity = 2.6;
      barberInteriorLight.intensity = 3.8;
      clockDialMat.emissive.setHex(0xa7f3d0);
      clockDialMat.emissiveIntensity = 1.25;
      clockCrestMat.emissiveIntensity = 1.28;
      clockBandMat.emissiveIntensity = 1.18;
      clockMashrabiyaMat.emissiveIntensity = 0.78;
    }
  };

  const setCutawayObjectVisibility = (obj: THREE.Object3D, visible: boolean) => {
    obj.visible = visible;
    obj.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh || !mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      if (mesh.material) {
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((mat) => {
            if ('transparent' in mat) {
              const nextTransparent = !visible;
              if (mat.transparent !== nextTransparent) {
                mat.transparent = nextTransparent;
                mat.needsUpdate = true;
              }
              mat.depthWrite = visible;
              mat.opacity = visible ? 1 : 0;
            }
          });
        } else if ('transparent' in mesh.material) {
          const nextTransparent = !visible;
          if (mesh.material.transparent !== nextTransparent) {
            mesh.material.transparent = nextTransparent;
            mesh.material.needsUpdate = true;
          }
          mesh.material.depthWrite = visible;
          mesh.material.opacity = visible ? 1 : 0;
        }
      }
    });
  };
  const setRoofCutaway = (cutaway: boolean | number) => {
    const mode = typeof cutaway === 'number' ? cutaway : (cutaway ? 1 : 0);
    ctx.roof.currentCutawayMode = mode;

    upperRoofMeshes.forEach((m) => {
      if (!m) return;
      setCutawayObjectVisibility(m, mode === 0);
    });

    lowerRoofMeshes.forEach((m) => {
      if (!m) return;
      setCutawayObjectVisibility(m, mode < 2);
    });
  };

  // =========================================================================
  // 11. LIVING UMRAH TOUR VISUALS: 7 TAWAF CIRCUITS + 7 SA'I LAPS + HERO PILGRIM
  // =========================================================================
  const ritualOverlayGroup = new THREE.Group();
  root.add(ritualOverlayGroup);

  const tawaf7Group = new THREE.Group();
  tawaf7Group.visible = false;
  ritualOverlayGroup.add(tawaf7Group);

  const sai7Group = new THREE.Group();
  sai7Group.visible = false;
  ritualOverlayGroup.add(sai7Group);

  const tawafRingMats: THREE.MeshBasicMaterial[] = [];
  const tawafRingCurves: THREE.CatmullRomCurve3[] = ctx.rituals.tawafRingCurves;
  const tawafOrbs = ctx.rituals.tawafOrbs;
  const MATAF_MARBLE_TOP_Y = 0.05;

  for (let lap = 0; lap < 7; lap++) {
    const pts: THREE.Vector3[] = [];
    const segs = 40;
    for (let s = 0; s < segs; s++) {
      pts.push(sampleTawafPoint(lap, s / segs, new THREE.Vector3()));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    tawafRingCurves.push(curve);

    const isRamal = lap < 3;
    const baseColor = isRamal ? 0xf59e0b : 0x10b981;
    const ringMat = track(
      new THREE.MeshBasicMaterial({
        color: baseColor,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
        side: THREE.DoubleSide,
      })
    );
    tawafRingMats.push(ringMat);

    const ringGeo = track(
      createFlatGroundRibbon(curve, 84, 0.085, () => MATAF_MARBLE_TOP_Y, 0.009)
    );
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.renderOrder = 2;
    tawaf7Group.add(ringMesh);

    [0.12, 0.62].forEach((u) => {
      const pos = curve.getPointAt(u);
      const tan = curve.getTangentAt(u);
      const gy = MATAF_MARBLE_TOP_Y + 0.012;
      const arrow = new THREE.Mesh(flatChevronGeo, ringMat);
      arrow.position.set(pos.x, gy, pos.z);
      arrow.lookAt(pos.x + tan.x, gy + tan.y, pos.z + tan.z);
      arrow.renderOrder = 2;
      tawaf7Group.add(arrow);
    });

    const orb = new THREE.Mesh(flatFloorOrbGeo, flatOrbDecalMat);
    orb.renderOrder = 3;
    tawaf7Group.add(orb);
    tawafOrbs.push({ mesh: orb, lap, phase: lap * 0.14 });
  }

  const saiNormalMats: THREE.MeshBasicMaterial[] = [];
  const saiFastMats: THREE.MeshBasicMaterial[] = [];
  const saiLapCurves: THREE.CatmullRomCurve3[] = ctx.rituals.saiLapCurves;
  const saiOrbs = ctx.rituals.saiOrbs;

  for (let lap = 0; lap < 7; lap++) {
    const pts: THREE.Vector3[] = [];
    const segs = 40;
    for (let s = 0; s <= segs; s++) {
      const pt = sampleSaiPoint(lap, s / segs, new THREE.Vector3());
      pts.push(pt);
    }
    const curve = new THREE.CatmullRomCurve3(pts, false);
    saiLapCurves.push(curve);

    const normalMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
        side: THREE.DoubleSide,
      })
    );
    const fastMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
        side: THREE.DoubleSide,
      })
    );
    saiNormalMats.push(normalMat);
    saiFastMats.push(fastMat);

    const buildSubPoints = (uStart: number, uEnd: number, count: number) => {
      const sub: THREE.Vector3[] = [];
      for (let k = 0; k <= count; k++) {
        const pt = sampleSaiPoint(lap, THREE.MathUtils.lerp(uStart, uEnd, k / count), new THREE.Vector3());
        sub.push(pt);
      }
      return new THREE.CatmullRomCurve3(sub, false);
    };

    const isGoingNorth = lap % 2 === 0;
    const uFastA = isGoingNorth ? SAI_EVEN_U_START : SAI_ODD_U_START;
    const uFastB = isGoingNorth ? SAI_EVEN_U_END : SAI_ODD_U_END;
    const normCurve1 = buildSubPoints(0, uFastA, isGoingNorth ? 14 : 22);
    const fastCurve = buildSubPoints(uFastA, uFastB, 10);
    const normCurve2 = buildSubPoints(uFastB, 1, isGoingNorth ? 22 : 14);

    const normMesh1 = new THREE.Mesh(
      track(createFlatGroundRibbon(normCurve1, 24, 0.08, (x, z) => getMasaGroundHeightAt(x, z), 0.008)),
      normalMat
    );
    const fastMesh = new THREE.Mesh(
      track(createFlatGroundRibbon(fastCurve, 16, 0.115, (x, z) => getMasaGroundHeightAt(x, z), 0.009)),
      fastMat
    );
    const normMesh2 = new THREE.Mesh(
      track(createFlatGroundRibbon(normCurve2, 24, 0.08, (x, z) => getMasaGroundHeightAt(x, z), 0.008)),
      normalMat
    );
    normMesh1.renderOrder = 2;
    fastMesh.renderOrder = 2;
    normMesh2.renderOrder = 2;
    sai7Group.add(normMesh1, fastMesh, normMesh2);

    [
      { u: isGoingNorth ? 0.1 : 0.3, mat: normalMat },
      { u: isGoingNorth ? 0.3 : 0.7, mat: fastMat },
      { u: isGoingNorth ? 0.7 : 0.9, mat: normalMat },
    ].forEach(({ u, mat }) => {
      const pos = curve.getPointAt(u);
      const tan = curve.getTangentAt(u);
      const gy = getMasaGroundHeightAt(pos.x, pos.z) + 0.012;
      const arrow = new THREE.Mesh(flatChevronGeo, mat);
      arrow.position.set(pos.x, gy, pos.z);
      arrow.lookAt(pos.x + tan.x, gy + tan.y, pos.z + tan.z);
      arrow.renderOrder = 2;
      sai7Group.add(arrow);
    });

    const orb = new THREE.Mesh(flatFloorOrbGeo, flatOrbDecalMat);
    orb.renderOrder = 3;
    sai7Group.add(orb);
    saiOrbs.push({ mesh: orb, lap, phase: lap * 0.17 });
  }

  const setRitualOverlay = (
    mode: RitualOverlayMode,
    activeTawafLap = 0,
    activeSaiLap = 0
  ) => {
    tawaf7Group.visible = mode === 'tawaf' || mode === 'both';
    sai7Group.visible = mode === 'sai' || mode === 'both';
    ctx.rituals.currentActiveTawafLap = activeTawafLap;
    ctx.rituals.currentActiveSaiLap = activeSaiLap;

    tawafRingMats.forEach((mat, idx) => {
      const isHighlighted = activeTawafLap > 0 && idx + 1 === activeTawafLap;
      mat.opacity = isHighlighted ? 0.9 : activeTawafLap > 0 ? 0.4 : 0.72;
    });
    saiNormalMats.forEach((mat, idx) => {
      const isHighlighted = activeSaiLap > 0 && idx + 1 === activeSaiLap;
      mat.opacity = isHighlighted ? 0.88 : activeSaiLap > 0 ? 0.38 : 0.68;
    });
    saiFastMats.forEach((mat, idx) => {
      const isHighlighted = activeSaiLap > 0 && idx + 1 === activeSaiLap;
      mat.opacity = isHighlighted ? 0.92 : activeSaiLap > 0 ? 0.48 : 0.75;
    });
  };

  const setZamzamToSafaPath = (_visible: boolean) => {};

  // =========================================================================
  // 11B. HIGH-DETAIL SCULPTED ANATOMICAL HERO PILGRIM
  // =========================================================================
  const heroRig = createHeroCharacterRig(track, charTextures, emissiveGoldMat, {
    shadowGeo: ctx.crowd.geos.cShadowGeo,
    shadowMat: ctx.mats.contactShadowMat,
  });
  const heroGroup = heroRig.root;
  root.add(heroGroup);

  const updateHeroGroundAndHalo = (
    hx: number,
    hz: number,
    stateY: number,
    visualYaw: number,
    heroScale: number
  ) => {
    const inMasaGround =
      hx >= masaX - 14.2 &&
      hx <= masaX + 14.2 &&
      Math.abs(hz) <= 82.0 &&
      stateY < 5.0;
    const hy = stateY >= 5.0 ? stateY : ctx.terrain.getHaramGroundHeightAt(hx, hz);
    heroGroup.position.set(hx, hy, hz);
    heroGroup.rotation.y = visualYaw;

    const ringProbeR = 0.78 * Math.max(1, heroScale);
    let ringMaxY = hy;
    if (stateY < 5.0) {
      const diagR = ringProbeR * 0.7071;
      const getH = ctx.terrain.getHaramGroundHeightAt;
      let py = getH(hx + ringProbeR, hz);
      if (py > ringMaxY) ringMaxY = py;
      py = getH(hx - ringProbeR, hz);
      if (py > ringMaxY) ringMaxY = py;
      py = getH(hx, hz + ringProbeR);
      if (py > ringMaxY) ringMaxY = py;
      py = getH(hx, hz - ringProbeR);
      if (py > ringMaxY) ringMaxY = py;
      py = getH(hx + diagR, hz + diagR);
      if (py > ringMaxY) ringMaxY = py;
      py = getH(hx - diagR, hz + diagR);
      if (py > ringMaxY) ringMaxY = py;
      py = getH(hx + diagR, hz - diagR);
      if (py > ringMaxY) ringMaxY = py;
      py = getH(hx - diagR, hz - diagR);
      if (py > ringMaxY) ringMaxY = py;
    }
    const localRingClearance = Math.max(0.038, ringMaxY - hy + 0.038);

    if (inMasaGround) {
      const slopeZ = getMasaTerrainSlopeZ(hx, hz);
      const slopeAng = Math.atan(slopeZ);
      const slopePitchLocalX = -slopeAng * Math.cos(visualYaw);
      const slopePitchLocalZ = slopeAng * Math.sin(visualYaw);
      heroRig.halo.rotation.set(-Math.PI / 2 + slopePitchLocalX, 0, slopePitchLocalZ);
      heroRig.halo.position.y = Math.max(localRingClearance, 0.045 + Math.abs(slopeZ) * 0.28);
      heroRig.shadow.rotation.set(slopePitchLocalX, 0, -slopePitchLocalZ);
      heroRig.shadow.position.y = Math.max(
        0.016,
        (ringMaxY - hy) * 0.5 + 0.016 + Math.abs(slopeZ) * 0.14
      );
    } else {
      heroRig.halo.rotation.set(-Math.PI / 2, 0, 0);
      heroRig.halo.position.y = localRingClearance;
      heroRig.shadow.rotation.set(0, 0, 0);
      heroRig.shadow.position.y = 0.015;
    }
  };

  const _heroAppearanceOpts: {
    barefoot: boolean;
    maleOutfit?: MaleOutfitStyle;
    maleHeadgear?: MaleHeadgearStyle;
    femaleStyle?: FemaleOutfitStyle;
    facialHair: MaleFacialHairStyle;
    hairStyle?: HeroHairStyle;
    footwear?: FootwearStyle;
  } = {
    barefoot: true,
    maleOutfit: undefined,
    maleHeadgear: undefined,
    femaleStyle: undefined,
    facialHair: 'full_beard',
    hairStyle: undefined,
    footwear: undefined,
  };

  const setTourHeroState = (state: TourHeroState) => {
    const hero = ctx.hero;
    const jumped =
      !hero.state.visible ||
      !state.visible ||
      Math.hypot(state.x - hero.lastRawX, state.z - hero.lastRawZ) > 5.5;
    if (jumped) {
      hero.avoidX = 0;
      hero.avoidZ = 0;
      hero.worldPrevX = state.x;
      hero.worldPrevZ = state.z;
      hero.visualYaw = state.yaw;
    }
    hero.lastRawX = state.x;
    hero.lastRawZ = state.z;
    hero.state.visible = state.visible;
    hero.state.x = state.x;
    hero.state.y = state.y;
    hero.state.z = state.z;
    hero.state.yaw = state.yaw;
    hero.state.walking = state.walking;
    hero.state.praying = state.praying;
    hero.state.prayPhase = state.prayPhase;
    hero.state.raisingHands = state.raisingHands;
    hero.state.pointingRightHand = state.pointingRightHand;
    hero.state.drinking = state.drinking;
    hero.state.harwalah = state.harwalah;
    hero.state.idtiba = state.idtiba;
    hero.state.hairShort = state.hairShort;
    hero.state.hairStyle = state.hairStyle;
    hero.state.trimmingHair = state.trimmingHair;
    hero.state.wearingRegularClothes = state.wearingRegularClothes;
    hero.state.barefoot = state.barefoot;
    hero.state.maleOutfit = state.maleOutfit;
    hero.state.maleHeadgear = state.maleHeadgear;
    hero.state.femaleStyle = state.femaleStyle;
    hero.state.facialHair = state.facialHair;
    hero.state.characterType = state.characterType;
    hero.state.walkSpeedScale = state.walkSpeedScale;
    heroGroup.visible = state.visible;
    hero.safePos.set(state.x + hero.avoidX, state.y, state.z + hero.avoidZ);
    ctx.terrain.resolveArchitectureCollision(hero.safePos, 0.45);
    updateHeroGroundAndHalo(
      hero.safePos.x,
      hero.safePos.z,
      state.y,
      hero.visualYaw,
      Math.max(1, heroGroup.scale.x || 1)
    );

    _heroAppearanceOpts.barefoot =
      state.barefoot ?? ctx.terrain.isInsideHaramInterior(hero.safePos.x, hero.safePos.z);
    _heroAppearanceOpts.maleOutfit = state.maleOutfit;
    _heroAppearanceOpts.maleHeadgear = state.maleHeadgear;
    _heroAppearanceOpts.femaleStyle = state.femaleStyle;
    _heroAppearanceOpts.facialHair = state.facialHair ?? 'full_beard';
    _heroAppearanceOpts.hairStyle =
      state.characterType !== 'woman' && state.characterType !== 'child_f'
        ? state.hairStyle
        : 'long';
    _heroAppearanceOpts.footwear = _heroAppearanceOpts.barefoot ? 'barefoot' : state.footwear;

    heroRig.setAppearance(
      state.characterType || 'man',
      Boolean(state.idtiba),
      Boolean(state.hairShort) &&
        state.characterType !== 'woman' &&
        state.characterType !== 'child_f',
      Boolean(state.wearingRegularClothes),
      _heroAppearanceOpts
    );
  };

  const getTourHeroPosition = (out = new THREE.Vector3()): THREE.Vector3 =>
    out.copy(heroGroup.position);

  // =========================================================================
  // 11B2. UMRAH MAQAM-PRAYER WORSHIPPERS
  // =========================================================================
  const buildSegCumDist = (pts: Array<[number, number]>): { cum: number[]; total: number } => {
    const cum: number[] = [0];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      cum.push(total);
    }
    return { cum, total: Math.max(0.001, total) };
  };

  const makeMaqamWorshipper = (spec: {
    role: MaqamWorshipperRole;
    spotX: number;
    spotZ: number;
    waypoints: Array<[number, number]>;
    tStart: number;
    tTurn: number;
    tMoveEnd: number;
    prayDuration: number;
    initPrayPhase?: number;
    charType?: HeroCharacterType;
    regularClothes?: boolean;
    maleOutfit?: MaleOutfitStyle;
    maleHeadgear?: MaleHeadgearStyle;
    femaleStyle?: FemaleOutfitStyle;
    facialHair?: MaleFacialHairStyle;
    skinHex?: number;
    hairHex?: number;
    thobeHex?: number;
    abayaHex?: number;
    hijabHex?: number;
    shirtHex?: number;
    pantsHex?: number;
    suitHex?: number;
  }): MaqamWorshipperConfig => {
    const rig = createHeroCharacterRig(track, charTextures, emissiveGoldMat, {
      showIndicators: false,
      skinHex: spec.skinHex,
      hairHex: spec.hairHex,
      thobeHex: spec.thobeHex,
      abayaHex: spec.abayaHex,
      hijabHex: spec.hijabHex,
      shirtHex: spec.shirtHex,
      pantsHex: spec.pantsHex,
      suitHex: spec.suitHex,
      shadowGeo: ctx.crowd.geos.cShadowGeo,
      shadowMat: ctx.mats.contactShadowMat,
    });
    const charType = spec.charType ?? 'man';
    const regularClothes = Boolean(spec.regularClothes);
    const maleOutfit: MaleOutfitStyle | undefined =
      charType === 'woman' || charType === 'child_f'
        ? undefined
        : spec.maleOutfit ?? (regularClothes ? 'thobe' : 'ihram');
    const maleHeadgear: MaleHeadgearStyle | undefined =
      charType === 'woman' || charType === 'child_f'
        ? undefined
        : spec.maleHeadgear ?? (regularClothes ? 'taqiyah' : 'none');
    const femaleStyle: FemaleOutfitStyle | undefined =
      charType === 'woman' || charType === 'child_f'
        ? spec.femaleStyle ?? 'abaya_hijab'
        : undefined;
    const facialHair: MaleFacialHairStyle | undefined =
      charType === 'woman' || charType === 'child_f' || charType === 'child_m'
        ? 'none'
        : spec.facialHair ?? 'full_beard';
    rig.setAppearance(charType, false, false, regularClothes, {
      barefoot: true,
      maleOutfit,
      maleHeadgear,
      femaleStyle,
      facialHair,
    });
    rig.root.visible = false;
    root.add(rig.root);
    const { cum, total } = buildSegCumDist(spec.waypoints);
    return {
      role: spec.role,
      rig,
      spotX: spec.spotX,
      spotZ: spec.spotZ,
      qiblaYaw: Math.atan2(-spec.spotX, -spec.spotZ),
      waypoints: spec.waypoints,
      segCumDist: cum,
      totalPathDist: total,
      tStart: spec.tStart,
      tTurn: spec.tTurn,
      tMoveEnd: spec.tMoveEnd,
      prayDuration: spec.prayDuration,
      initPrayPhase: spec.initPrayPhase ?? 0.5,
      charType,
      regularClothes,
      maleOutfit,
      maleHeadgear,
      femaleStyle,
      facialHair,
    };
  };

  const maqamWorshippers: MaqamWorshipperConfig[] = [
    makeMaqamWorshipper({
      role: 'cycle',
      spotX: 24.5,
      spotZ: -5.2,
      waypoints: [[24.5, -5.2]],
      tStart: 0,
      tTurn: 0,
      tMoveEnd: 0,
      prayDuration: 0.86,
      initPrayPhase: 0.14,
      skinHex: 0xc68b5e,
      hairHex: 0x1b1512,
      facialHair: 'full_beard',
    }),
    makeMaqamWorshipper({
      role: 'cycle',
      spotX: 24.5,
      spotZ: -3.2,
      waypoints: [[24.5, -3.2]],
      tStart: 0,
      tTurn: 0,
      tMoveEnd: 0,
      prayDuration: 0.86,
      initPrayPhase: 0.36,
      skinHex: 0xebd0b6,
      hairHex: 0x261d17,
      facialHair: 'light_beard',
    }),
    makeMaqamWorshipper({
      role: 'starting',
      spotX: 24.5,
      spotZ: -1.2,
      waypoints: [[24.5, -1.2]],
      tStart: 0.14,
      tTurn: 0.14,
      tMoveEnd: 0.14,
      prayDuration: 0.8,
      skinHex: 0x764528,
      hairHex: 0x171311,
      facialHair: 'full_beard',
    }),
    makeMaqamWorshipper({
      role: 'cycle',
      spotX: 24.5,
      spotZ: 0.9,
      waypoints: [[24.5, 0.9]],
      tStart: 0,
      tTurn: 0,
      tMoveEnd: 0,
      prayDuration: 0.86,
      initPrayPhase: 0.64,
      skinHex: 0xf2cfb3,
      hairHex: 0x2b2019,
      facialHair: 'mustache',
    }),
    makeMaqamWorshipper({
      role: 'finishing',
      spotX: 24.7,
      spotZ: 3.1,
      waypoints: [
        [24.7, 3.1],
        [25.6, 6.5],
        [28.0, 12.0],
        [32.0, 18.0],
        [38.5, 25.5],
      ],
      tStart: 0.34,
      tTurn: 0.38,
      tMoveEnd: 0.92,
      prayDuration: 0.34,
      initPrayPhase: 0.54,
      skinHex: 0xb67b52,
      hairHex: 0x1c1613,
      facialHair: 'light_beard',
    }),
    makeMaqamWorshipper({
      role: 'arriving',
      spotX: 24.8,
      spotZ: -7.2,
      waypoints: [
        [33.5, -14.5],
        [29.0, -10.8],
        [24.8, -7.2],
      ],
      tStart: 0.44,
      tTurn: 0.48,
      tMoveEnd: 0.48,
      prayDuration: 0.78,
      charType: 'woman',
      femaleStyle: 'abaya_niqab',
      skinHex: 0xc88f64,
      abayaHex: 0x16171d,
      hijabHex: 0x181920,
    }),
    makeMaqamWorshipper({
      role: 'finishing',
      spotX: 26.5,
      spotZ: -4.4,
      waypoints: [
        [26.5, -4.4],
        [27.4, -7.8],
        [31.5, -11.5],
        [37.5, -16.0],
        [44.5, -21.0],
      ],
      tStart: 0.28,
      tTurn: 0.32,
      tMoveEnd: 1.08,
      prayDuration: 0.28,
      initPrayPhase: 0.58,
      skinHex: 0x6b3d24,
      hairHex: 0x171311,
      facialHair: 'none',
    }),
    makeMaqamWorshipper({
      role: 'cycle',
      spotX: 26.5,
      spotZ: -2.3,
      waypoints: [[26.5, -2.3]],
      tStart: 0,
      tTurn: 0,
      tMoveEnd: 0,
      prayDuration: 0.86,
      initPrayPhase: 0.8,
      skinHex: 0xdba87e,
      hairHex: 0x201814,
      facialHair: 'full_beard',
    }),
    makeMaqamWorshipper({
      role: 'starting',
      spotX: 26.4,
      spotZ: -0.1,
      waypoints: [[26.4, -0.1]],
      tStart: 0.21,
      tTurn: 0.21,
      tMoveEnd: 0.21,
      prayDuration: 0.78,
      skinHex: 0xc68b5e,
      hairHex: 0x1b1512,
      facialHair: 'light_beard',
    }),
    makeMaqamWorshipper({
      role: 'arriving',
      spotX: 26.2,
      spotZ: 2.0,
      waypoints: [
        [34.5, 11.5],
        [30.2, 6.6],
        [26.2, 2.0],
      ],
      tStart: 0.52,
      tTurn: 0.56,
      tMoveEnd: 0.56,
      prayDuration: 0.78,
      skinHex: 0xf0cbb0,
      hairHex: 0x2b2019,
      facialHair: 'mustache',
    }),
    makeMaqamWorshipper({
      role: 'cycle',
      spotX: 28.2,
      spotZ: -5.6,
      waypoints: [[28.2, -5.6]],
      tStart: 0,
      tTurn: 0,
      tMoveEnd: 0,
      prayDuration: 0.86,
      initPrayPhase: 0.23,
      charType: 'woman',
      femaleStyle: 'abaya_hijab',
      skinHex: 0xd8a378,
      abayaHex: 0x17181f,
      hijabHex: 0x1b1c24,
    }),
    makeMaqamWorshipper({
      role: 'starting',
      spotX: 28.1,
      spotZ: -3.55,
      waypoints: [[28.1, -3.55]],
      tStart: 0.25,
      tTurn: 0.25,
      tMoveEnd: 0.25,
      prayDuration: 0.78,
      skinHex: 0x935b38,
      hairHex: 0x1a1411,
      facialHair: 'full_beard',
    }),
    makeMaqamWorshipper({
      role: 'cycle',
      spotX: 30.8,
      spotZ: 2.2,
      waypoints: [[30.8, 2.2]],
      tStart: 0,
      tTurn: 0,
      tMoveEnd: 0,
      prayDuration: 0.86,
      initPrayPhase: 0.5,
      skinHex: 0x5c341d,
      hairHex: 0x171311,
      facialHair: 'light_beard',
    }),
    makeMaqamWorshipper({
      role: 'arriving',
      spotX: 30.5,
      spotZ: -3.9,
      waypoints: [
        [39.5, -14.8],
        [35.4, -9.8],
        [32.2, -6.2],
        [30.5, -3.9],
      ],
      tStart: 0.46,
      tTurn: 0.5,
      tMoveEnd: 0.5,
      prayDuration: 0.78,
      skinHex: 0xd8a378,
      hairHex: 0x221914,
      facialHair: 'full_beard',
    }),
    makeMaqamWorshipper({
      role: 'finishing',
      spotX: 30.6,
      spotZ: -6.1,
      waypoints: [
        [30.6, -6.1],
        [32.5, -9.6],
        [36.8, -14.5],
        [43.5, -19.5],
      ],
      tStart: 0.54,
      tTurn: 0.58,
      tMoveEnd: 1.24,
      prayDuration: 0.54,
      initPrayPhase: 0.4,
      skinHex: 0xc68b5e,
      hairHex: 0x1b1512,
      facialHair: 'none',
    }),
    makeMaqamWorshipper({
      role: 'finishing',
      spotX: 31.8,
      spotZ: 5.4,
      waypoints: [
        [31.8, 5.4],
        [34.5, 9.2],
        [38.5, 14.8],
        [43.8, 21.8],
      ],
      tStart: 0.68,
      tTurn: 0.72,
      tMoveEnd: 1.42,
      prayDuration: 0.68,
      initPrayPhase: 0.3,
      skinHex: 0x824f31,
      hairHex: 0x171311,
      facialHair: 'mustache',
    }),
    makeMaqamWorshipper({
      role: 'starting',
      spotX: 30.8,
      spotZ: -8.2,
      waypoints: [[30.8, -8.2]],
      tStart: 0.3,
      tTurn: 0.3,
      tMoveEnd: 0.3,
      prayDuration: 0.78,
      charType: 'woman',
      femaleStyle: 'female_ihram',
      skinHex: 0xc68b5e,
      abayaHex: 0xfbfbfa,
      hijabHex: 0xfbfbfa,
    }),
    makeMaqamWorshipper({
      role: 'cycle',
      spotX: 28.5,
      spotZ: 2.6,
      waypoints: [[28.5, 2.6]],
      tStart: 0,
      tTurn: 0,
      tMoveEnd: 0,
      prayDuration: 0.86,
      initPrayPhase: 0.42,
      charType: 'woman',
      femaleStyle: 'female_ihram_niqab',
      skinHex: 0xecc3a3,
      abayaHex: 0xfbfbfa,
      hijabHex: 0xf8fafc,
    }),
    makeMaqamWorshipper({
      role: 'arriving',
      spotX: 33.2,
      spotZ: -5.2,
      waypoints: [
        [41.0, -13.5],
        [37.2, -9.4],
        [33.2, -5.2],
      ],
      tStart: 0.72,
      tTurn: 0.76,
      tMoveEnd: 0.76,
      prayDuration: 0.78,
      skinHex: 0xe3b896,
      hairHex: 0x261d17,
      facialHair: 'light_beard',
    }),
    makeMaqamWorshipper({
      role: 'cycle',
      spotX: 33.0,
      spotZ: 3.6,
      waypoints: [[33.0, 3.6]],
      tStart: 0,
      tTurn: 0,
      tMoveEnd: 0,
      prayDuration: 0.86,
      initPrayPhase: 0.04,
      skinHex: 0xc88f64,
      hairHex: 0x1c1613,
      facialHair: 'none',
    }),
    makeMaqamWorshipper({
      role: 'finishing',
      spotX: 32.8,
      spotZ: -2.9,
      waypoints: [
        [32.8, -2.9],
        [35.2, -6.4],
        [39.0, -11.4],
        [44.5, -17.0],
      ],
      tStart: 1.08,
      tTurn: 1.12,
      tMoveEnd: 1.72,
      prayDuration: 1.08,
      initPrayPhase: 0.16,
      skinHex: 0xb67b52,
      hairHex: 0x1c1613,
      facialHair: 'full_beard',
    }),
  ];

  const sampleMaqamPath = (
    pts: Array<[number, number]>,
    cum: number[],
    totalDist: number,
    uRaw: number,
    out: { x: number; z: number; yaw: number }
  ) => {
    const u = THREE.MathUtils.clamp(uRaw, 0, 1);
    const targetDist = u * totalDist;
    let segIdx = 0;
    for (let i = 0; i < cum.length - 1; i++) {
      if (targetDist >= cum[i]) segIdx = i;
    }
    const d0 = cum[segIdx];
    const d1 = cum[segIdx + 1] ?? d0 + 0.001;
    const segT = THREE.MathUtils.clamp((targetDist - d0) / Math.max(0.0001, d1 - d0), 0, 1);
    const p0 = pts[segIdx];
    const p1 = pts[segIdx + 1] ?? p0;
    out.x = THREE.MathUtils.lerp(p0[0], p1[0], segT);
    out.z = THREE.MathUtils.lerp(p0[1], p1[1], segT);
    out.yaw = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
  };

  ctx.lighting.hemiLight = hemiLight;
  ctx.lighting.sunLight = sunLight;
  ctx.lighting.fillLight = fillLight;
  ctx.lighting.applyLighting = applyLighting;
  ctx.lighting.setRoofCutaway = setRoofCutaway;

  ctx.rituals.tawaf7Group = tawaf7Group;
  ctx.rituals.sai7Group = sai7Group;
  ctx.rituals.setRitualOverlay = setRitualOverlay;
  ctx.rituals.setZamzamToSafaPath = setZamzamToSafaPath;

  ctx.hero.rig = heroRig;
  ctx.hero.group = heroGroup;
  ctx.hero.updateHeroGroundAndHalo = updateHeroGroundAndHalo;
  ctx.hero.setTourHeroState = setTourHeroState;
  ctx.hero.getTourHeroPosition = getTourHeroPosition;
  ctx.hero.maqamWorshippers.push(...maqamWorshippers);
  ctx.hero.sampleMaqamPath = sampleMaqamPath;
}
