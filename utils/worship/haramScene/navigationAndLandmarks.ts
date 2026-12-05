import * as THREE from 'three';
import {
  HARAM_DIMENSIONS,
  HaramGateInfo,
} from '../../../data/worshipAndHistory/masjidHaram3DData';
import { createBarberShopSignTexture } from '../masjidHaram3DTextures';
import { createHeroCharacterRig, HeroCharacterRig } from '../haramCharacters3D';
import { BARBER_CENTER_X, BARBER_CENTER_Z, getMasaGroundHeightAt } from './typesAndPaths';
import type { HaramSceneContext } from './materialsAndContext';

export function buildNavigationAndLandmarks(ctx: HaramSceneContext): void {
  const {
    root,
    track,
    maxAniso,
    isSoftwareGl,
    curvePoints: _curvePoints,
    textures: { charTextures },
    mats: {
      stoneMat,
      warmGraniteMat,
      darkMarbleMat,
      whiteMarbleMat,
      bronzeMat,
      mashrabiyaMat,
      goldMat,
      chromeMat,
      darkGreenMarbleMat,
      emissiveGoldMat,
      lampGlowMat,
      domeMat,
      abrajPodiumMat,
      abrajTowerMat,
      abrajCopperRoofMat,
      safwahTowerMat,
      hiltonMakkahMat,
      jabalOmarMat,
      shamiyahTowerMat,
      ghazzahTowerMat,
      qubaisPalaceMat,
      qushashiyahTowerMat,
      emeraldDomeMat,
      libraryPlaqueMat,
      jabalRockMat,
      towerGlassMat,
      clockHousingMat,
      clockMashrabiyaMat,
      clockCrestMat,
      clockBandMat,
      clockDialMat,
      clockHandDarkMat,
      roofMatStandard,
    },
    decals: {
      createFlatGroundRibbon,
      flatChevronGeo,
      flatFloorOrbGeo,
      flatOrbDecalMat,
    },
    objs: { gateHighlightRing },
  } = ctx;

  // =========================================================================
  // 9. DYNAMIC ROUTE PATH GROUP (FLAT FLOOR GUIDANCE RIBBON + CHEVRONS + DISCS)
  // =========================================================================
  const pathGroup = new THREE.Group();
  root.add(pathGroup);
  let activePathMat: THREE.MeshBasicMaterial | null = null;
  let activePathGeo: THREE.BufferGeometry | null = null;
  const pathOrbs: THREE.Mesh[] = ctx.nav.pathOrbs;
  let currentCurve: THREE.CatmullRomCurve3 | null = null;

  const orbGeo = track(new THREE.SphereGeometry(0.18, 10, 10));
  const orbMat = track(new THREE.MeshBasicMaterial({ color: 0xfef08a }));

  const showPathForGate = (
    gate: HaramGateInfo | null,
    customWaypoints?: Array<[number, number, number]> | null
  ) => {
    while (pathGroup.children.length > 0) {
      pathGroup.remove(pathGroup.children[0]);
    }
    pathOrbs.length = 0;
    if (activePathGeo) {
      activePathGeo.dispose();
      activePathGeo = null;
    }
    if (activePathMat) {
      activePathMat.dispose();
      activePathMat = null;
    }
    currentCurve = null;
    ctx.nav.currentCurve = null;

    if (!gate && (!customWaypoints || customWaypoints.length < 2)) {
      gateHighlightRing.visible = false;
      return;
    }

    const getHaramGroundHeightAt = ctx.terrain.getHaramGroundHeightAt;

    if (gate && !customWaypoints) {
      const ringY = getHaramGroundHeightAt(gate.position[0], gate.position[2]) + 0.015;
      gateHighlightRing.position.set(gate.position[0], ringY, gate.position[2]);
      gateHighlightRing.visible = true;
    } else {
      gateHighlightRing.visible = false;
    }

    _curvePoints.length = 0;
    if (customWaypoints && customWaypoints.length >= 2) {
      for (let i = 0; i < customWaypoints.length; i++) {
        const wp = customWaypoints[i];
        _curvePoints.push(
          new THREE.Vector3(wp[0], getHaramGroundHeightAt(wp[0], wp[2]), wp[2])
        );
      }
      currentCurve = new THREE.CatmullRomCurve3(_curvePoints, false, 'catmullrom', 0.22);
    } else if (gate) {
      const outsideX = gate.exteriorCamera[0] * 0.35 + gate.position[0] * 0.65;
      const outsideZ = gate.exteriorCamera[2] * 0.35 + gate.position[2] * 0.65;
      const outsidePt = new THREE.Vector3(outsideX, getHaramGroundHeightAt(outsideX, outsideZ), outsideZ);
      const gatePt = new THREE.Vector3(
        gate.position[0],
        getHaramGroundHeightAt(gate.position[0], gate.position[2]),
        gate.position[2]
      );
      const insidePt = new THREE.Vector3(
        gate.interiorWalkPoint[0],
        getHaramGroundHeightAt(gate.interiorWalkPoint[0], gate.interiorWalkPoint[2]),
        gate.interiorWalkPoint[2]
      );

      _curvePoints.push(outsidePt, gatePt, insidePt);

      if (gate.leadsTo === 'masa') {
        const targetZ = gate.position[2] >= 0 ? HARAM_DIMENSIONS.safaZ - 8 : HARAM_DIMENSIONS.marwahZ + 8;
        const targetY = getMasaGroundHeightAt(HARAM_DIMENSIONS.masaX, targetZ);
        _curvePoints.push(new THREE.Vector3(HARAM_DIMENSIONS.masaX, targetY, targetZ));
      } else if (gate.leadsTo === 'expansion') {
        _curvePoints.push(new THREE.Vector3(0, getHaramGroundHeightAt(0, -68), -68));
        _curvePoints.push(new THREE.Vector3(0, getHaramGroundHeightAt(0, -45), -45));
        _curvePoints.push(new THREE.Vector3(0, getHaramGroundHeightAt(0, -18), -18));
      } else {
        const dirToKaaba = insidePt.clone().setY(0).normalize().multiplyScalar(15);
        _curvePoints.push(
          new THREE.Vector3(
            dirToKaaba.x,
            getHaramGroundHeightAt(dirToKaaba.x, dirToKaaba.z),
            dirToKaaba.z
          )
        );
      }
      currentCurve = new THREE.CatmullRomCurve3(_curvePoints);
    }

    ctx.nav.currentCurve = currentCurve;
    if (!currentCurve) return;

    activePathMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      side: THREE.DoubleSide,
    });
    const curveLen = currentCurve.getLength();
    const segCount = Math.max(64, Math.min(140, Math.round(curveLen * 1.4)));
    activePathGeo = createFlatGroundRibbon(
      currentCurve,
      segCount,
      0.11,
      (x, z) => getHaramGroundHeightAt(x, z),
      0.011
    );
    const ribbonMesh = new THREE.Mesh(activePathGeo, activePathMat);
    ribbonMesh.renderOrder = 2;
    ribbonMesh.userData.ignoreCameraOcclusion = true;
    pathGroup.add(ribbonMesh);

    const chevronFracs = curveLen > 50 ? [0.16, 0.38, 0.62, 0.84] : [0.22, 0.52, 0.82];
    chevronFracs.forEach((u) => {
      if (!currentCurve || !activePathMat) return;
      const pos = currentCurve.getPointAt(u);
      const tan = currentCurve.getTangentAt(u);
      const gy = getHaramGroundHeightAt(pos.x, pos.z) + 0.014;
      const arrow = new THREE.Mesh(flatChevronGeo, activePathMat);
      arrow.scale.set(1.25, 1, 1.25);
      arrow.position.set(pos.x, gy, pos.z);
      arrow.lookAt(pos.x + tan.x, gy + tan.y, pos.z + tan.z);
      arrow.renderOrder = 2;
      arrow.userData.ignoreCameraOcclusion = true;
      pathGroup.add(arrow);
    });

    for (let i = 0; i < 4; i++) {
      const orb = new THREE.Mesh(flatFloorOrbGeo, flatOrbDecalMat);
      orb.renderOrder = 3;
      orb.userData.ignoreCameraOcclusion = true;
      pathGroup.add(orb);
      pathOrbs.push(orb);
    }
  };

  // =========================================================================
  // 9A. EXTERIOR LANDMARK -> SELECTED GATE NAVIGATION LINE
  // =========================================================================
  const landmarkGatePathGroup = new THREE.Group();
  root.add(landmarkGatePathGroup);
  let landmarkGateCurve: THREE.CatmullRomCurve3 | null = null;
  let landmarkGateGeo: THREE.BufferGeometry | null = null;
  let landmarkGateMat: THREE.MeshStandardMaterial | null = null;
  let landmarkStartRingGeo: THREE.BufferGeometry | null = null;
  let landmarkStartRingMat: THREE.MeshBasicMaterial | null = null;
  const landmarkGateOrbs: THREE.Mesh[] = ctx.nav.landmarkGateOrbs;
  const navArrowGeo = track(new THREE.ConeGeometry(0.2, 0.5, 8));
  navArrowGeo.rotateX(Math.PI / 2);

  const setLandmarkToGatePath = (
    waypoints: Array<[number, number, number]> | null,
    destinationGate?: HaramGateInfo | null
  ) => {
    while (landmarkGatePathGroup.children.length > 0) {
      landmarkGatePathGroup.remove(landmarkGatePathGroup.children[0]);
    }
    landmarkGateOrbs.length = 0;
    if (landmarkGateGeo) {
      landmarkGateGeo.dispose();
      landmarkGateGeo = null;
    }
    if (landmarkGateMat) {
      landmarkGateMat.dispose();
      landmarkGateMat = null;
    }
    if (landmarkStartRingGeo) {
      landmarkStartRingGeo.dispose();
      landmarkStartRingGeo = null;
    }
    if (landmarkStartRingMat) {
      landmarkStartRingMat.dispose();
      landmarkStartRingMat = null;
    }
    landmarkGateCurve = null;
    ctx.nav.landmarkGateCurve = null;

    if (!waypoints || waypoints.length < 2) {
      return;
    }

    const pts = waypoints.map((w) => new THREE.Vector3(w[0], w[1] + 0.14, w[2]));
    landmarkGateCurve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.22);
    ctx.nav.landmarkGateCurve = landmarkGateCurve;

    landmarkGateMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: new THREE.Color(0x10b981),
      emissiveIntensity: 1.05,
      roughness: 0.2,
      metalness: 0.25,
      transparent: true,
      opacity: 0.95,
    });
    landmarkGateGeo = new THREE.TubeGeometry(landmarkGateCurve, 110, 0.12, 8, false);
    const tube = new THREE.Mesh(landmarkGateGeo, landmarkGateMat);
    landmarkGatePathGroup.add(tube);

    const startRing = new THREE.Mesh(
      (landmarkStartRingGeo = new THREE.RingGeometry(1.8, 2.7, 24)),
      (landmarkStartRingMat = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      }))
    );
    startRing.rotation.x = -Math.PI / 2;
    startRing.position.set(pts[0].x, 0.26, pts[0].z);
    landmarkGatePathGroup.add(startRing);

    const arrowCount = Math.max(3, Math.min(9, Math.floor(landmarkGateCurve.getLength() / 32)));
    for (let i = 1; i <= arrowCount; i++) {
      const u = i / (arrowCount + 1);
      const pos = landmarkGateCurve.getPointAt(u);
      const tan = landmarkGateCurve.getTangentAt(u);
      const arrow = new THREE.Mesh(navArrowGeo, landmarkGateMat);
      arrow.position.copy(pos).setY(pos.y + 0.24);
      arrow.lookAt(pos.x + tan.x, pos.y + 0.24, pos.z + tan.z);
      landmarkGatePathGroup.add(arrow);
    }

    for (let i = 0; i < 6; i++) {
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.scale.setScalar(0.85);
      landmarkGatePathGroup.add(orb);
      landmarkGateOrbs.push(orb);
    }

    if (destinationGate) {
      gateHighlightRing.position.set(destinationGate.position[0], 0.25, destinationGate.position[2]);
      gateHighlightRing.visible = true;
    }
  };

  const sampleLandmarkToGatePoint = (t: number, out: THREE.Vector3): boolean => {
    if (!landmarkGateCurve) return false;
    landmarkGateCurve.getPointAt(THREE.MathUtils.clamp(t, 0, 1), out);
    return true;
  };

  const getLandmarkToGateLength = (): number => {
    return landmarkGateCurve ? landmarkGateCurve.getLength() : 0;
  };

  // =========================================================================
  // 9B. ICONIC EXTERIOR MAKKAH LANDMARKS (AUTHENTIC ARCHITECTURAL SHAPES & COLORS)
  // =========================================================================
  const landmarksGroup = new THREE.Group();
  root.add(landmarksGroup);

  const createChamferedBlockGeo = (
    w: number,
    d: number,
    h: number,
    chamfer = Math.min(w, d) * 0.14
  ) => {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const c = Math.max(0.15, Math.min(chamfer, hw * 0.45, hd * 0.45));
    const s = new THREE.Shape();
    s.moveTo(-hw + c, -hd);
    s.lineTo(hw - c, -hd);
    s.lineTo(hw, -hd + c);
    s.lineTo(hw, hd - c);
    s.lineTo(hw - c, hd);
    s.lineTo(-hw + c, hd);
    s.lineTo(-hw, hd - c);
    s.lineTo(-hw, -hd + c);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    return track(geo);
  };

  const setTowerShadow = (_obj: THREE.Object3D) => {};

  type TowerCrownStyle = 'pyramid' | 'stepped-arch' | 'lantern' | 'octagonal';
  const buildMakkahTower = (
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    mat: THREE.Material,
    crownStyle: TowerCrownStyle = 'stepped-arch',
    roofMat: THREE.Material = abrajCopperRoofMat,
    includeBase = true
  ) => {
    const tg = new THREE.Group();
    tg.position.set(x, 0, z);
    const ch = Math.min(w, d) * 0.15;

    const baseH = includeBase ? 6.5 : 0;
    if (includeBase) {
      const base = new THREE.Mesh(
        createChamferedBlockGeo(w + 2.4, d + 2.4, baseH, ch + 0.35),
        stoneMat
      );
      setTowerShadow(base);
      const baseTrim = new THREE.Mesh(
        createChamferedBlockGeo(w + 2.7, d + 2.7, 0.55, ch + 0.38),
        goldMat
      );
      baseTrim.position.y = baseH - 0.25;
      tg.add(base, baseTrim);
    }

    const lowerH = h * 0.68;
    const shaft = new THREE.Mesh(createChamferedBlockGeo(w, d, lowerH, ch), mat);
    shaft.position.y = baseH;
    setTowerShadow(shaft);

    const ribA = new THREE.Mesh(
      createChamferedBlockGeo(w * 0.56, d + 0.9, lowerH, ch * 0.55),
      mat
    );
    ribA.position.y = baseH;
    setTowerShadow(ribA);

    const ribB = new THREE.Mesh(
      createChamferedBlockGeo(w + 0.9, d * 0.56, lowerH, ch * 0.55),
      mat
    );
    ribB.position.y = baseH;
    setTowerShadow(ribB);

    const midCornice = new THREE.Mesh(
      createChamferedBlockGeo(w + 1.3, d + 1.3, 0.65, ch + 0.2),
      goldMat
    );
    midCornice.position.y = baseH + lowerH - 0.32;
    setTowerShadow(midCornice);

    const upperH = h * 0.32;
    const upperW = w * 0.84;
    const upperD = d * 0.84;
    const upperCh = Math.min(upperW, upperD) * 0.15;
    const upperShaft = new THREE.Mesh(
      createChamferedBlockGeo(upperW, upperD, upperH, upperCh),
      mat
    );
    upperShaft.position.y = baseH + lowerH;
    setTowerShadow(upperShaft);

    const topCornice = new THREE.Mesh(
      createChamferedBlockGeo(upperW + 0.9, upperD + 0.9, 0.6, upperCh + 0.15),
      goldMat
    );
    topCornice.position.y = baseH + h - 0.05;
    setTowerShadow(topCornice);

    tg.add(shaft, ribA, ribB, midCornice, upperShaft, topCornice);

    const roofBaseY = baseH + h + 0.55;
    if (crownStyle === 'pyramid') {
      const pyrR = Math.min(upperW, upperD) * 0.64;
      const pyrH = Math.max(5.2, Math.min(upperW, upperD) * 0.54);
      const pyr = new THREE.Mesh(
        track(new THREE.ConeGeometry(pyrR, pyrH, 4)),
        roofMat
      );
      pyr.rotation.y = Math.PI / 4;
      pyr.position.y = roofBaseY + pyrH / 2;
      setTowerShadow(pyr);
      const spire = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.14, 0.32, 3.6, 8)),
        goldMat
      );
      spire.position.y = roofBaseY + pyrH + 1.6;
      tg.add(pyr, spire);
    } else if (crownStyle === 'octagonal') {
      const oct = new THREE.Mesh(
        track(new THREE.CylinderGeometry(upperW * 0.42, upperW * 0.48, 4.4, 8)),
        mat
      );
      oct.position.y = roofBaseY + 2.2;
      setTowerShadow(oct);
      const cap = new THREE.Mesh(
        track(new THREE.CylinderGeometry(upperW * 0.18, upperW * 0.42, 3.2, 8)),
        roofMat
      );
      cap.position.y = roofBaseY + 6.0;
      const finial = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.12, 0.26, 2.8, 8)),
        goldMat
      );
      finial.position.y = roofBaseY + 8.8;
      tg.add(oct, cap, finial);
    } else if (crownStyle === 'lantern') {
      const parapet = new THREE.Mesh(
        createChamferedBlockGeo(upperW * 0.78, upperD * 0.78, 3.6, upperCh * 0.75),
        towerGlassMat
      );
      parapet.position.y = roofBaseY;
      const crownTrim = new THREE.Mesh(
        createChamferedBlockGeo(upperW * 0.82, upperD * 0.82, 0.5, upperCh * 0.8),
        emissiveGoldMat
      );
      crownTrim.position.y = roofBaseY + 3.55;
      tg.add(parapet, crownTrim);
    } else {
      const crown = new THREE.Mesh(
        createChamferedBlockGeo(upperW * 0.76, upperD * 0.76, 3.8, upperCh * 0.75),
        mat
      );
      crown.position.y = roofBaseY;
      setTowerShadow(crown);
      const cap = new THREE.Mesh(
        createChamferedBlockGeo(upperW * 0.56, upperD * 0.56, 2.4, upperCh * 0.55),
        roofMat
      );
      cap.position.y = roofBaseY + 3.8;
      const cxOff = upperW * 0.35;
      const czOff = upperD * 0.35;
      [
        [-cxOff, -czOff],
        [cxOff, -czOff],
        [-cxOff, czOff],
        [cxOff, czOff],
      ].forEach(([px, pz]) => {
        const pin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.38, 3.2, 8)), goldMat);
        pin.position.set(px, roofBaseY + 1.6, pz);
        tg.add(pin);
      });
      tg.add(crown, cap);
    }
    return tg;
  };

  // -------------------------------------------------------------------------
  // 1) ABRAJ AL-BAIT / MAKKAH ROYAL CLOCK TOWER (SOUTH, [-10, 0, 162])
  // -------------------------------------------------------------------------
  const clockComplex = new THREE.Group();
  clockComplex.position.set(-10, 0, 162);
  landmarksGroup.add(clockComplex);

  const abrajPodium1 = new THREE.Mesh(
    createChamferedBlockGeo(96, 42, 13.5, 4.4),
    abrajPodiumMat
  );
  setTowerShadow(abrajPodium1);
  const abrajPodium2 = new THREE.Mesh(
    createChamferedBlockGeo(88, 34, 9.5, 3.8),
    stoneMat
  );
  abrajPodium2.position.set(0, 13.5, 0);
  setTowerShadow(abrajPodium2);
  const abrajArchTrim = new THREE.Mesh(
    createChamferedBlockGeo(90, 35.4, 0.85, 3.9),
    goldMat
  );
  abrajArchTrim.position.set(0, 22.8, 0);
  setTowerShadow(abrajArchTrim);

  // NW / West Stepped Annex Cluster descending toward Ibrahim Al-Khalil Street (reference image 6)
  const annexWestDeck = new THREE.Mesh(
    createChamferedBlockGeo(34, 44, 6.2, 2.6),
    abrajPodiumMat
  );
  annexWestDeck.position.set(-55, 0, -14);
  setTowerShadow(annexWestDeck);
  clockComplex.add(annexWestDeck);

  [
    { x: -49, z: -24, w: 11.5, d: 11.5, h: 22, c: 1.4 },
    { x: -62, z: -23, w: 10.8, d: 10.4, h: 17, c: 1.3 },
    { x: -48, z: -10, w: 12.2, d: 11.5, h: 25, c: 1.5 },
    { x: -62, z: -9, w: 11.0, d: 11.2, h: 19, c: 1.3 },
    { x: -50, z: 4, w: 11.8, d: 11.0, h: 23, c: 1.4 },
    { x: -63, z: 5, w: 10.6, d: 10.4, h: 15, c: 1.2 },
  ].forEach(({ x, z, w, d, h, c }) => {
    const block = new THREE.Mesh(createChamferedBlockGeo(w, d, h, c), abrajTowerMat);
    block.position.set(x, 6.1, z);
    setTowerShadow(block);
    const capTrim = new THREE.Mesh(
      createChamferedBlockGeo(w + 0.5, d + 0.5, 0.6, c + 0.1),
      stoneMat
    );
    capTrim.position.set(x, 6.1 + h, z);
    setTowerShadow(capTrim);
    const crownBox = new THREE.Mesh(
      createChamferedBlockGeo(w * 0.72, d * 0.72, 2.1, c * 0.7),
      abrajTowerMat
    );
    crownBox.position.set(x, 6.7 + h, z);
    setTowerShadow(crownBox);
    clockComplex.add(block, capTrim, crownBox);
  });

  const abrajPortalFrame = new THREE.Mesh(
    track(new THREE.BoxGeometry(20, 14.5, 2.2)),
    stoneMat
  );
  abrajPortalFrame.position.set(0, 7.25, -20.8);
  setTowerShadow(abrajPortalFrame);
  const abrajPortalRecess = new THREE.Mesh(
    track(new THREE.BoxGeometry(13.5, 11.2, 1.2)),
    clockHousingMat
  );
  abrajPortalRecess.position.set(0, 5.6, -21.5);
  const abrajPortalGlow = new THREE.Mesh(
    track(new THREE.BoxGeometry(9.5, 8.2, 0.6)),
    lampGlowMat
  );
  abrajPortalGlow.position.set(0, 4.1, -21.9);
  const abrajPortalCornice = new THREE.Mesh(
    track(new THREE.BoxGeometry(21, 1.0, 2.6)),
    goldMat
  );
  abrajPortalCornice.position.set(0, 14.8, -20.8);

  [-34, -22, 22, 34].forEach((ax) => {
    const archBay = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 9.2, 1.4)), stoneMat);
    archBay.position.set(ax, 4.6, -21.1);
    const archGlass = new THREE.Mesh(track(new THREE.BoxGeometry(4.6, 6.6, 0.8)), towerGlassMat);
    archGlass.position.set(ax, 3.6, -21.5);
    clockComplex.add(archBay, archGlass);
  });

  clockComplex.add(
    abrajPodium1,
    abrajPodium2,
    abrajArchTrim,
    abrajPortalFrame,
    abrajPortalRecess,
    abrajPortalGlow,
    abrajPortalCornice
  );

  // 6 Asymmetric Chamfered Flanking Skyscrapers (kept <= 86m total height so Clock Dials remain unobstructed)
  const flankingSpecs: Array<{
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    crown: TowerCrownStyle;
  }> = [
    { x: -20.5, z: -5, w: 15.8, d: 15.8, h: 52, crown: 'pyramid' },
    { x: 20.5, z: -4, w: 15.8, d: 15.8, h: 55, crown: 'pyramid' },
    { x: -35, z: 2, w: 15.2, d: 15.2, h: 40, crown: 'stepped-arch' },
    { x: 35, z: 1, w: 15.2, d: 15.2, h: 46, crown: 'stepped-arch' },
    { x: -25, z: 13, w: 14.2, d: 14.2, h: 36, crown: 'stepped-arch' },
    { x: 25, z: 13, w: 14.2, d: 14.2, h: 41, crown: 'stepped-arch' },
  ];
  flankingSpecs.forEach(({ x, z, w, d, h, crown }) => {
    const fl = buildMakkahTower(x, z, w, d, h, abrajTowerMat, crown, abrajCopperRoofMat, false);
    fl.position.y = 22.8;
    clockComplex.add(fl);
  });

  // Central Makkah Royal Clock Tower Shaft (sleek chamfered pier + overhanging observation balcony)
  const ctLowerBody = new THREE.Mesh(
    createChamferedBlockGeo(18.8, 18.8, 43.2, 2.2),
    abrajTowerMat
  );
  ctLowerBody.position.set(0, 22.8, 0);
  setTowerShadow(ctLowerBody);
  const ctLowerRibX = new THREE.Mesh(
    createChamferedBlockGeo(20.2, 10.6, 42.4, 1.1),
    abrajTowerMat
  );
  ctLowerRibX.position.set(0, 22.8, 0);
  setTowerShadow(ctLowerRibX);
  const ctLowerRibZ = new THREE.Mesh(
    createChamferedBlockGeo(10.6, 20.2, 42.4, 1.1),
    abrajTowerMat
  );
  ctLowerRibZ.position.set(0, 22.8, 0);
  setTowerShadow(ctLowerRibZ);

  [
    [-8.9, -8.9],
    [8.9, -8.9],
    [-8.9, 8.9],
    [8.9, 8.9],
  ].forEach(([bx, bz]) => {
    const buttress = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.7, 2.1, 44, 8)),
      stoneMat
    );
    buttress.position.set(bx, 44.8, bz);
    setTowerShadow(buttress);
    clockComplex.add(buttress);
  });

  const ctShaftCornice = new THREE.Mesh(
    createChamferedBlockGeo(20.6, 20.6, 1.1, 2.1),
    goldMat
  );
  ctShaftCornice.position.set(0, 65.2, 0);
  setTowerShadow(ctShaftCornice);

  const ctMashrabiyaCollar = new THREE.Mesh(
    createChamferedBlockGeo(17.4, 17.4, 19.6, 1.8),
    clockMashrabiyaMat
  );
  ctMashrabiyaCollar.position.set(0, 66.0, 0);
  setTowerShadow(ctMashrabiyaCollar);

  // Projecting Cantilevered Observation Balcony Ledge right below Clock Housing
  const ctBalconyCorbel = new THREE.Mesh(
    createChamferedBlockGeo(19.2, 19.2, 1.1, 1.8),
    stoneMat
  );
  ctBalconyCorbel.position.set(0, 84.4, 0);
  setTowerShadow(ctBalconyCorbel);

  const ctSubClockDeck = new THREE.Mesh(
    createChamferedBlockGeo(22.0, 22.0, 1.25, 2.0),
    goldMat
  );
  ctSubClockDeck.position.set(0, 85.4, 0);
  setTowerShadow(ctSubClockDeck);

  const ctBalconyParapet = new THREE.Mesh(
    createChamferedBlockGeo(21.6, 21.6, 0.75, 2.0),
    stoneMat
  );
  ctBalconyParapet.position.set(0, 86.4, 0);
  setTowerShadow(ctBalconyParapet);

  const ctClockBox = new THREE.Mesh(
    track(new THREE.BoxGeometry(16.6, 19.8, 16.6)),
    clockHousingMat
  );
  ctClockBox.position.set(0, 96.5, 0);
  setTowerShadow(ctClockBox);

  [
    [-8.3, -8.3],
    [8.3, -8.3],
    [-8.3, 8.3],
    [8.3, 8.3],
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.15, 1.35, 22.4, 8)),
      stoneMat
    );
    col.position.set(px, 97.6, pz);
    setTowerShadow(col);
    const cap = new THREE.Mesh(
      track(new THREE.ConeGeometry(1.3, 3.2, 8)),
      goldMat
    );
    cap.position.set(px, 110.4, pz);
    clockComplex.add(col, cap);
  });

  const dialPlaneGeo = track(new THREE.PlaneGeometry(14.4, 14.4));
  const dialBezelGeo = track(new THREE.TorusGeometry(6.05, 0.3, 10, 48));
  const crestPlaneGeo = track(new THREE.PlaneGeometry(13.8, 4.6));
  const crestHoodGeo = track(new THREE.BoxGeometry(14.4, 0.55, 0.7));
  const bandPlaneGeo = track(new THREE.PlaneGeometry(14.6, 2.3));

  const hourHandGeo = track(new THREE.BoxGeometry(0.46, 3.85, 0.14));
  hourHandGeo.translate(0, 1.45, 0);
  const hourGoldStripeGeo = track(new THREE.BoxGeometry(0.14, 3.2, 0.17));
  hourGoldStripeGeo.translate(0, 1.45, 0);

  const minHandGeo = track(new THREE.BoxGeometry(0.32, 5.45, 0.14));
  minHandGeo.translate(0, 2.15, 0);
  const minGoldStripeGeo = track(new THREE.BoxGeometry(0.1, 4.8, 0.17));
  minGoldStripeGeo.translate(0, 2.15, 0);

  const centerBossGeo = track(new THREE.CylinderGeometry(0.48, 0.48, 0.28, 16));
  centerBossGeo.rotateX(Math.PI / 2);

  const clockHandPivots: Array<{ hourPivot: THREE.Group; minutePivot: THREE.Group }> =
    ctx.objs.clockHandPivots;

  [0, Math.PI, Math.PI / 2, -Math.PI / 2].forEach((rotY) => {
    const faceGroup = new THREE.Group();
    faceGroup.position.set(0, 0, 0);
    faceGroup.rotation.y = rotY;
    clockComplex.add(faceGroup);

    const dial = new THREE.Mesh(dialPlaneGeo, clockDialMat);
    dial.position.set(0, 96.4, 8.38);
    faceGroup.add(dial);

    const bezel = new THREE.Mesh(dialBezelGeo, goldMat);
    bezel.position.set(0, 96.4, 8.46);
    faceGroup.add(bezel);

    const hourPivot = new THREE.Group();
    hourPivot.position.set(0, 96.4, 8.54);
    const hourMesh = new THREE.Mesh(hourHandGeo, clockHandDarkMat);
    const hourTrim = new THREE.Mesh(hourGoldStripeGeo, goldMat);
    hourPivot.add(hourMesh, hourTrim);

    const minutePivot = new THREE.Group();
    minutePivot.position.set(0, 96.4, 8.64);
    const minMesh = new THREE.Mesh(minHandGeo, clockHandDarkMat);
    const minTrim = new THREE.Mesh(minGoldStripeGeo, goldMat);
    minutePivot.add(minMesh, minTrim);

    const centerBoss = new THREE.Mesh(centerBossGeo, goldMat);
    centerBoss.position.set(0, 96.4, 8.68);

    faceGroup.add(hourPivot, minutePivot, centerBoss);
    clockHandPivots.push({ hourPivot, minutePivot });

    const crest = new THREE.Mesh(crestPlaneGeo, clockCrestMat);
    crest.position.set(0, 106.0, 8.42);
    const crestHood = new THREE.Mesh(crestHoodGeo, goldMat);
    crestHood.position.set(0, 108.4, 8.56);
    faceGroup.add(crest, crestHood);

    const band = new THREE.Mesh(bandPlaneGeo, clockBandMat);
    band.position.set(0, 87.9, 8.42);
    faceGroup.add(band);
  });

  const ctUpperDeck = new THREE.Mesh(
    createChamferedBlockGeo(18.6, 18.6, 1.8, 1.8),
    goldMat
  );
  ctUpperDeck.position.set(0, 108.3, 0);
  setTowerShadow(ctUpperDeck);

  const ctLanternBody = new THREE.Mesh(
    track(new THREE.CylinderGeometry(4.8, 7.2, 11.5, 8)),
    towerGlassMat
  );
  ctLanternBody.position.set(0, 115.8, 0);
  setTowerShadow(ctLanternBody);

  for (let r = 0; r < 8; r++) {
    const a = (r / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 11.8, 0.85)), goldMat);
    rib.position.set(Math.cos(a) * 6.0, 115.8, Math.sin(a) * 6.0);
    rib.rotation.y = -a;
    clockComplex.add(rib);
  }

  const ctLanternRing = new THREE.Mesh(
    track(new THREE.CylinderGeometry(5.2, 5.2, 1.6, 12)),
    emissiveGoldMat
  );
  ctLanternRing.position.set(0, 121.8, 0);

  const ctJewelSphere = new THREE.Mesh(
    track(new THREE.SphereGeometry(2.55, 16, 12)),
    lampGlowMat
  );
  ctJewelSphere.position.set(0, 124.8, 0);
  const ctJewelRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(2.7, 0.28, 8, 24)),
    goldMat
  );
  ctJewelRing.position.set(0, 124.8, 0);
  ctJewelRing.rotation.x = Math.PI / 2;

  const ctSpire = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.38, 1.9, 11.5, 8)),
    goldMat
  );
  ctSpire.position.set(0, 132.2, 0);
  setTowerShadow(ctSpire);

  const ctCrescentGroup = new THREE.Group();
  ctCrescentGroup.position.set(0, 140.2, 0);
  const ctCrescentOuter = new THREE.Mesh(
    track(new THREE.TorusGeometry(2.65, 0.56, 10, 24, Math.PI * 1.48)),
    emissiveGoldMat
  );
  ctCrescentOuter.rotation.z = Math.PI * 0.76;
  const ctCrescentBase = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.72, 10, 8)),
    emissiveGoldMat
  );
  ctCrescentBase.position.set(0, -2.5, 0);
  ctCrescentGroup.add(ctCrescentOuter, ctCrescentBase);

  clockComplex.add(
    ctLowerBody,
    ctLowerRibX,
    ctLowerRibZ,
    ctShaftCornice,
    ctMashrabiyaCollar,
    ctBalconyCorbel,
    ctSubClockDeck,
    ctBalconyParapet,
    ctClockBox,
    ctUpperDeck,
    ctLanternBody,
    ctLanternRing,
    ctJewelSphere,
    ctJewelRing,
    ctSpire,
    ctCrescentGroup
  );

  // -------------------------------------------------------------------------
  // 2) AL-SAFWAH TOWERS
  // -------------------------------------------------------------------------
  const safwahComplex = new THREE.Group();
  landmarksGroup.add(safwahComplex);
  const safwahPodium = new THREE.Mesh(
    track(new THREE.BoxGeometry(44, 12.5, 24)),
    abrajPodiumMat
  );
  safwahPodium.position.set(65, 6.25, 152);
  const safwahPodiumTrim = new THREE.Mesh(
    track(new THREE.BoxGeometry(45, 0.7, 25)),
    goldMat
  );
  safwahPodiumTrim.position.set(65, 12.7, 152);
  safwahComplex.add(safwahPodium, safwahPodiumTrim);

  [
    { x: 51, z: 150, w: 12, d: 14, h: 36 },
    { x: 63, z: 154, w: 14, d: 15, h: 42 },
    { x: 76, z: 151, w: 13, d: 14, h: 34 },
  ].forEach(({ x, z, w, d, h }) => {
    const tw = buildMakkahTower(x, z, w, d, h, safwahTowerMat, 'stepped-arch', bronzeMat, false);
    tw.position.y = 12.8;
    safwahComplex.add(tw);
  });

  // -------------------------------------------------------------------------
  // 3) MAKKAH TOWERS & MAKKAH HILTON
  // -------------------------------------------------------------------------
  const hiltonComplex = new THREE.Group();
  landmarksGroup.add(hiltonComplex);
  const hiltonPodium = new THREE.Mesh(
    track(new THREE.BoxGeometry(46, 11.5, 28)),
    abrajPodiumMat
  );
  hiltonPodium.position.set(-90, 5.75, 144);
  const hiltonPodiumTrim = new THREE.Mesh(
    track(new THREE.BoxGeometry(47, 0.7, 29)),
    goldMat
  );
  hiltonPodiumTrim.position.set(-90, 11.7, 144);
  hiltonComplex.add(hiltonPodium, hiltonPodiumTrim);

  [
    { x: -77, z: 146, w: 15, d: 15, h: 38 },
    { x: -91, z: 144, w: 16, d: 16, h: 41 },
    { x: -104, z: 140, w: 14, d: 14, h: 34 },
  ].forEach(({ x, z, w, d, h }) => {
    const tw = buildMakkahTower(x, z, w, d, h, hiltonMakkahMat, 'octagonal', darkGreenMarbleMat, false);
    tw.position.y = 11.8;
    hiltonComplex.add(tw);
  });

  // -------------------------------------------------------------------------
  // 4) DAR AL TAWHID INTERCONTINENTAL
  // -------------------------------------------------------------------------
  const darAlTawhidComplex = new THREE.Group();
  landmarksGroup.add(darAlTawhidComplex);

  const darPodium = new THREE.Mesh(
    track(new THREE.BoxGeometry(22, 10.5, 64)),
    abrajPodiumMat
  );
  darPodium.position.set(-130, 5.25, 56);
  const darPodiumTrim = new THREE.Mesh(
    track(new THREE.BoxGeometry(23, 0.7, 65)),
    goldMat
  );
  darPodiumTrim.position.set(-130, 10.7, 56);
  const darEntrancePortico = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.2, 8.6, 20)),
    mashrabiyaMat
  );
  darEntrancePortico.position.set(-118.4, 4.3, 56);
  const darEntranceCrown = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.8, 0.85, 22)),
    goldMat
  );
  darEntranceCrown.position.set(-118.4, 9.0, 56);
  darAlTawhidComplex.add(darPodium, darPodiumTrim, darEntrancePortico, darEntranceCrown);

  [
    { x: -130, z: 34, w: 15, d: 17, h: 30, crown: 'stepped-arch' as TowerCrownStyle },
    { x: -130, z: 56, w: 17, d: 20, h: 35, crown: 'octagonal' as TowerCrownStyle },
    { x: -130, z: 78, w: 15, d: 17, h: 30, crown: 'stepped-arch' as TowerCrownStyle },
  ].forEach(({ x, z, w, d, h, crown }) => {
    const tw = buildMakkahTower(x, z, w, d, h, qubaisPalaceMat, crown, bronzeMat, false);
    tw.position.y = 10.8;
    darAlTawhidComplex.add(tw);
  });

  // -------------------------------------------------------------------------
  // 4B) IBRAHIM AL-KHALIL STREET HOTELS
  // -------------------------------------------------------------------------
  const ibrahimKhalilComplex = new THREE.Group();
  landmarksGroup.add(ibrahimKhalilComplex);

  const ibrahimPodium = new THREE.Mesh(
    track(new THREE.BoxGeometry(52, 10.0, 30)),
    abrajPodiumMat
  );
  ibrahimPodium.position.set(-116, 5.0, 186);
  const ibrahimPodiumTrim = new THREE.Mesh(
    track(new THREE.BoxGeometry(53, 0.7, 31)),
    goldMat
  );
  ibrahimPodiumTrim.position.set(-116, 10.2, 186);
  ibrahimKhalilComplex.add(ibrahimPodium, ibrahimPodiumTrim);

  [
    { x: -99, z: 185, w: 14, d: 14, h: 34, mat: safwahTowerMat, crown: 'stepped-arch' as TowerCrownStyle, roof: bronzeMat },
    { x: -116, z: 187, w: 16, d: 16, h: 40, mat: qushashiyahTowerMat, crown: 'lantern' as TowerCrownStyle, roof: towerGlassMat },
    { x: -133, z: 184, w: 14, d: 14, h: 31, mat: safwahTowerMat, crown: 'octagonal' as TowerCrownStyle, roof: darkGreenMarbleMat },
  ].forEach(({ x, z, w, d, h, mat, crown, roof }) => {
    const tw = buildMakkahTower(x, z, w, d, h, mat, crown, roof, false);
    tw.position.y = 10.4;
    ibrahimKhalilComplex.add(tw);
  });

  // -------------------------------------------------------------------------
  // 5) JABAL OMAR TOWERS
  // -------------------------------------------------------------------------
  const jabalOmarComplex = new THREE.Group();
  landmarksGroup.add(jabalOmarComplex);

  const joHillBase = new THREE.Mesh(
    track(new THREE.BoxGeometry(42, 8.5, 134)),
    jabalRockMat
  );
  joHillBase.position.set(-168, 4.25, 8);
  const joHillNorth = new THREE.Mesh(
    track(new THREE.BoxGeometry(24, 8.5, 68)),
    jabalRockMat
  );
  joHillNorth.position.set(-144, 4.25, -26);
  const joMallPodium = new THREE.Mesh(
    track(new THREE.BoxGeometry(36, 9.0, 128)),
    stoneMat
  );
  joMallPodium.position.set(-166, 12.5, 8);
  const joMallNorth = new THREE.Mesh(
    track(new THREE.BoxGeometry(20, 9.0, 62)),
    stoneMat
  );
  joMallNorth.position.set(-143, 12.5, -26);
  const joPodiumTrim = new THREE.Mesh(
    track(new THREE.BoxGeometry(37, 0.7, 129)),
    goldMat
  );
  joPodiumTrim.position.set(-166, 17.2, 8);
  const joNorthTrim = new THREE.Mesh(
    track(new THREE.BoxGeometry(21, 0.7, 63)),
    goldMat
  );
  joNorthTrim.position.set(-143, 17.2, -26);
  jabalOmarComplex.add(joHillBase, joHillNorth, joMallPodium, joMallNorth, joPodiumTrim, joNorthTrim);

  const jabalOmarSpecs: Array<{
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    crown: TowerCrownStyle;
  }> = [
    { x: -142, z: -14, w: 15, d: 15, h: 42, crown: 'lantern' },
    { x: -142, z: -42, w: 15, d: 15, h: 37, crown: 'stepped-arch' },
    { x: -164, z: 58, w: 16, d: 16, h: 44, crown: 'lantern' },
    { x: -164, z: 32, w: 18, d: 16, h: 52, crown: 'lantern' },
    { x: -164, z: 6, w: 17, d: 16, h: 48, crown: 'lantern' },
    { x: -164, z: -22, w: 16, d: 16, h: 42, crown: 'lantern' },
    { x: -164, z: -48, w: 15, d: 15, h: 38, crown: 'stepped-arch' },
    { x: -180, z: 20, w: 17, d: 18, h: 50, crown: 'stepped-arch' },
  ];
  jabalOmarSpecs.forEach(({ x, z, w, d, h, crown }) => {
    const tw = buildMakkahTower(x, z, w, d, h, jabalOmarMat, crown, towerGlassMat, false);
    tw.position.y = 17.4;
    jabalOmarComplex.add(tw);
  });

  [45, 19, -8].forEach((bz) => {
    const bridge = new THREE.Mesh(
      track(new THREE.BoxGeometry(10, 4.2, 7.5)),
      jabalOmarMat
    );
    bridge.position.set(-164, 44, bz);
    jabalOmarComplex.add(bridge);
  });
  const joFrontBridge = new THREE.Mesh(
    track(new THREE.BoxGeometry(9.5, 4.0, 7.5)),
    jabalOmarMat
  );
  joFrontBridge.position.set(-142, 41, -28);
  jabalOmarComplex.add(joFrontBridge);

  // -------------------------------------------------------------------------
  // 6) SHAMIYAH & AL-GHAZZAH TOWERS
  // -------------------------------------------------------------------------
  const shamiyahHill = new THREE.Mesh(
    createChamferedBlockGeo(48, 24, 7.5, 2.5),
    jabalRockMat
  );
  shamiyahHill.position.set(-96, 0, -166);
  const shamiyahPodium = new THREE.Mesh(
    createChamferedBlockGeo(44, 20, 7.5, 2.2),
    stoneMat
  );
  shamiyahPodium.position.set(-96, 7.5, -166);
  setTowerShadow(shamiyahHill);
  setTowerShadow(shamiyahPodium);
  landmarksGroup.add(shamiyahHill, shamiyahPodium);

  const shamTw1 = buildMakkahTower(-108, -164, 18, 16, 36, shamiyahTowerMat, 'stepped-arch', towerGlassMat, false);
  shamTw1.position.y = 15.0;
  const shamTw2 = buildMakkahTower(-84, -168, 17, 15, 32, shamiyahTowerMat, 'lantern', towerGlassMat, false);
  shamTw2.position.y = 15.0;
  landmarksGroup.add(shamTw1, shamTw2);

  const ghazzahPodium = new THREE.Mesh(
    track(new THREE.BoxGeometry(38, 9.5, 22)),
    abrajPodiumMat
  );
  ghazzahPodium.position.set(122, 4.75, -134);
  landmarksGroup.add(ghazzahPodium);
  const ghz1 = buildMakkahTower(112, -135, 16, 16, 35, ghazzahTowerMat, 'stepped-arch', bronzeMat, false);
  ghz1.position.y = 9.6;
  const ghz2 = buildMakkahTower(132, -132, 15, 15, 30, ghazzahTowerMat, 'stepped-arch', bronzeMat, false);
  ghz2.position.y = 9.6;
  landmarksGroup.add(ghz1, ghz2);

  // -------------------------------------------------------------------------
  // 7) JABAL ABI QUBAIS & AL-SAFA ROYAL PALACE
  // -------------------------------------------------------------------------
  const qubaisComplex = new THREE.Group();
  qubaisComplex.position.set(154, 0, 74);
  landmarksGroup.add(qubaisComplex);

  const qubaisTerrainBase = new THREE.Mesh(
    track(new THREE.BoxGeometry(38, 10.5, 48)),
    jabalRockMat
  );
  qubaisTerrainBase.position.set(2, 2.45, 0);
  const qubaisRidgeUpper = new THREE.Mesh(
    track(new THREE.BoxGeometry(24, 9.5, 40)),
    jabalRockMat
  );
  qubaisRidgeUpper.position.set(9, 10.5, 0);
  qubaisComplex.add(qubaisTerrainBase, qubaisRidgeUpper);

  [
    { x: 11, y: 16.5, z: -14, sx: 6.2, sy: 4.8, sz: 7.4 },
    { x: 13, y: 18.2, z: 2, sx: 7.0, sy: 5.5, sz: 8.2 },
    { x: 10, y: 16.0, z: 16, sx: 6.0, sy: 4.6, sz: 6.8 },
    { x: -12, y: 8.5, z: -19, sx: 4.4, sy: 2.8, sz: 4.2 },
    { x: -12, y: 8.5, z: 19, sx: 4.4, sy: 2.8, sz: 4.2 },
  ].forEach((crag) => {
    const rock = new THREE.Mesh(track(new THREE.DodecahedronGeometry(1.4, 1)), jabalRockMat);
    rock.scale.set(crag.sx, crag.sy, crag.sz);
    rock.position.set(crag.x, crag.y, crag.z);
    qubaisComplex.add(rock);
  });

  const qubaisPodium = new THREE.Mesh(
    track(new THREE.BoxGeometry(26, 7.2, 34)),
    stoneMat
  );
  qubaisPodium.position.set(-4, 10.8, 0);
  const qubaisPodiumTrim = new THREE.Mesh(
    track(new THREE.BoxGeometry(27, 0.75, 35)),
    goldMat
  );
  qubaisPodiumTrim.position.set(-4, 14.6, 0);
  qubaisComplex.add(qubaisPodium, qubaisPodiumTrim);

  const palaceBody = new THREE.Mesh(
    track(new THREE.BoxGeometry(19, 12.5, 26)),
    qubaisPalaceMat
  );
  palaceBody.position.set(-3.5, 21.2, 0);
  const palacePortico = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.4, 9.6, 18)),
    mashrabiyaMat
  );
  palacePortico.position.set(-13.2, 19.8, 0);
  const palaceCornice = new THREE.Mesh(
    track(new THREE.BoxGeometry(20.4, 0.9, 27.4)),
    goldMat
  );
  palaceCornice.position.set(-3.5, 27.8, 0);
  qubaisComplex.add(palaceBody, palacePortico, palaceCornice);

  [
    [-11.5, -11.5],
    [-11.5, 11.5],
    [4.5, -11.5],
    [4.5, 11.5],
  ].forEach(([tx, tz]) => {
    const turret = new THREE.Mesh(
      track(new THREE.CylinderGeometry(2.6, 2.9, 15.2, 8)),
      stoneMat
    );
    turret.position.set(tx, 22.4, tz);
    const turretCap = new THREE.Mesh(
      track(new THREE.SphereGeometry(2.7, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2)),
      goldMat
    );
    turretCap.position.set(tx, 30.0, tz);
    qubaisComplex.add(turret, turretCap);
  });

  const palaceDrum = new THREE.Mesh(
    track(new THREE.CylinderGeometry(5.6, 6.0, 3.2, 16)),
    darkGreenMarbleMat
  );
  palaceDrum.position.set(-3.5, 29.8, 0);
  const palaceDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(5.5, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
    domeMat
  );
  palaceDome.position.set(-3.5, 31.4, 0);
  const palaceSpire = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.14, 0.34, 4.2, 8)),
    goldMat
  );
  palaceSpire.position.set(-3.5, 38.6, 0);
  qubaisComplex.add(palaceDrum, palaceDome, palaceSpire);

  // -------------------------------------------------------------------------
  // 8) MAKKAH LIBRARY & SHI'B ALI PAVILION
  // -------------------------------------------------------------------------
  const libraryComplex = new THREE.Group();
  libraryComplex.position.set(154, 0, 10);
  landmarksGroup.add(libraryComplex);

  const libBaseLower = new THREE.Mesh(
    track(new THREE.BoxGeometry(34, 6.2, 42)),
    warmGraniteMat
  );
  libBaseLower.position.set(0, 0.3, 0);
  const libBaseUpper = new THREE.Mesh(
    track(new THREE.BoxGeometry(30, 4.2, 38)),
    whiteMarbleMat
  );
  libBaseUpper.position.set(0, 5.4, 0);
  const libPodiumTrim = new THREE.Mesh(
    track(new THREE.BoxGeometry(31, 0.65, 39)),
    goldMat
  );
  libPodiumTrim.position.set(0, 7.6, 0);
  libraryComplex.add(libBaseLower, libBaseUpper, libPodiumTrim);

  for (let s = 0; s < 4; s++) {
    const libStep = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.4, 0.85, 16 - s * 1.2)),
      s % 2 === 0 ? whiteMarbleMat : stoneMat
    );
    libStep.position.set(-15.6 - s * 0.95, 6.6 - s * 1.4, 0);
    libraryComplex.add(libStep);
  }

  const libPavilion = new THREE.Mesh(
    track(new THREE.BoxGeometry(15.5, 10.2, 18.5)),
    stoneMat
  );
  libPavilion.position.set(-5.5, 12.8, 0);
  const libFacade = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.4, 7.4, 14.5)),
    mashrabiyaMat
  );
  libFacade.position.set(-13.4, 12.2, 0);
  const libPortalFrame = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.9, 8.8, 6.8)),
    goldMat
  );
  libPortalFrame.position.set(-13.6, 12.4, 0);
  const libPlaque = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.4, 2.4, 6.2)),
    libraryPlaqueMat
  );
  libPlaque.position.set(-14.7, 15.6, 0);
  const libCornice = new THREE.Mesh(
    track(new THREE.BoxGeometry(16.6, 0.8, 19.6)),
    goldMat
  );
  libCornice.position.set(-5.5, 18.2, 0);
  libraryComplex.add(libPavilion, libFacade, libPortalFrame, libPlaque, libCornice);

  const libDrum = new THREE.Mesh(
    track(new THREE.CylinderGeometry(4.6, 5.0, 2.8, 16)),
    stoneMat
  );
  libDrum.position.set(-5.5, 19.8, 0);
  const libDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(4.6, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
    emeraldDomeMat
  );
  libDome.position.set(-5.5, 21.2, 0);
  const libSpire = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.12, 0.28, 3.6, 8)),
    goldMat
  );
  libSpire.position.set(-5.5, 27.2, 0);
  libraryComplex.add(libDrum, libDome, libSpire);

  const shibTw1 = buildMakkahTower(7, -11, 13, 13, 25, qubaisPalaceMat, 'stepped-arch', bronzeMat, false);
  shibTw1.position.y = 7.6;
  const shibTw2 = buildMakkahTower(7, 11, 13, 13, 22, qushashiyahTowerMat, 'octagonal', emeraldDomeMat, false);
  shibTw2.position.y = 7.6;
  libraryComplex.add(shibTw1, shibTw2);

  // -------------------------------------------------------------------------
  // 9) EASTERN TUNNELS & AL-QUSHASHIYAH PLAZAS
  // -------------------------------------------------------------------------
  const qushashiyahComplex = new THREE.Group();
  landmarksGroup.add(qushashiyahComplex);

  const qushRockBase = new THREE.Mesh(
    track(new THREE.BoxGeometry(34, 8.2, 52)),
    jabalRockMat
  );
  qushRockBase.position.set(155, 1.3, -46);
  const qushPodium = new THREE.Mesh(
    track(new THREE.BoxGeometry(30, 6.8, 48)),
    abrajPodiumMat
  );
  qushPodium.position.set(154, 8.6, -46);
  const qushPodiumTrim = new THREE.Mesh(
    track(new THREE.BoxGeometry(31, 0.7, 49)),
    goldMat
  );
  qushPodiumTrim.position.set(154, 12.2, -46);
  qushashiyahComplex.add(qushRockBase, qushPodium, qushPodiumTrim);

  [-34, -58].forEach((tz) => {
    const tunnelFrame = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.2, 6.2, 11.5)),
      stoneMat
    );
    tunnelFrame.position.set(137.4, 3.1, tz);
    const tunnelArch = new THREE.Mesh(
      track(new THREE.CylinderGeometry(4.4, 4.4, 3.4, 16, 1, false, 0, Math.PI)),
      stoneMat
    );
    tunnelArch.rotation.z = Math.PI / 2;
    tunnelArch.position.set(137.4, 5.2, tz);
    const tunnelVoid = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.6, 4.8, 8.2)),
      darkMarbleMat
    );
    tunnelVoid.position.set(136.9, 2.4, tz);
    const tunnelGlow = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.4, 0.55, 7.6)),
      lampGlowMat
    );
    tunnelGlow.position.set(136.0, 5.0, tz);
    qushashiyahComplex.add(tunnelFrame, tunnelArch, tunnelVoid, tunnelGlow);
  });

  [
    { x: 149, z: -30, w: 14, d: 14, h: 33, crown: 'lantern' as TowerCrownStyle, roof: towerGlassMat },
    { x: 157, z: -46, w: 16, d: 15, h: 38, crown: 'stepped-arch' as TowerCrownStyle, roof: bronzeMat },
    { x: 149, z: -62, w: 14, d: 14, h: 31, crown: 'octagonal' as TowerCrownStyle, roof: emeraldDomeMat },
  ].forEach(({ x, z, w, d, h, crown, roof }) => {
    const tw = buildMakkahTower(x, z, w, d, h, qushashiyahTowerMat, crown, roof, false);
    tw.position.y = 12.4;
    qushashiyahComplex.add(tw);
  });

  const qushBridge = new THREE.Mesh(
    track(new THREE.BoxGeometry(8.5, 3.8, 9.5)),
    qushashiyahTowerMat
  );
  qushBridge.position.set(151, 31, -38);
  qushashiyahComplex.add(qushBridge);

  // -------------------------------------------------------------------------
  // 10B. EXTERIOR PILGRIMS' BARBER SHOP (محل حلاقة المعتمرين - الحلق والتقصير)
  // -------------------------------------------------------------------------
  const barberShopGroup = new THREE.Group();
  barberShopGroup.position.set(BARBER_CENTER_X, 0, BARBER_CENTER_Z);
  landmarksGroup.add(barberShopGroup);

  const barberWallGroup = new THREE.Group();
  const barberOverheadGroup = new THREE.Group();
  barberShopGroup.add(barberWallGroup, barberOverheadGroup);

  const barberSignTex = track(createBarberShopSignTexture(maxAniso));
  const barberSignMat = track(
    new THREE.MeshStandardMaterial({
      map: barberSignTex,
      emissive: new THREE.Color(0x0b4433),
      emissiveMap: barberSignTex,
      emissiveIntensity: 0.55,
      roughness: 0.28,
      metalness: 0.12,
    })
  );
  const barberGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcbeafe,
      roughness: 0.08,
      metalness: 0.22,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const barberMirrorMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.05,
      metalness: 0.94,
    })
  );
  const barberChairMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0f3d2e,
      roughness: 0.42,
      metalness: 0.14,
    })
  );
  const barberWoodMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x6b4a32,
      roughness: 0.56,
      metalness: 0.06,
    })
  );
  const barberLedMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: new THREE.Color(0xfef3c7),
      emissiveIntensity: 1.25,
      roughness: 0.15,
    })
  );
  const barberRedMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: new THREE.Color(0x059669),
      emissiveIntensity: 0.65,
      roughness: 0.25,
    })
  );

  const barberFloor = new THREE.Mesh(
    track(new THREE.BoxGeometry(10.8, 0.06, 7.8)),
    whiteMarbleMat
  );
  barberFloor.position.set(0, 0.03, 0);
  barberFloor.userData.ignoreCameraOcclusion = true;
  const barberMat = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.2, 0.025, 1.5)),
    darkGreenMarbleMat
  );
  barberMat.position.set(0, 0.065, 3.6);
  barberMat.userData.ignoreCameraOcclusion = true;
  barberShopGroup.add(barberFloor, barberMat);

  const bBackWall = new THREE.Mesh(track(new THREE.BoxGeometry(11.0, 4.6, 0.45)), stoneMat);
  bBackWall.position.set(0, 2.3, -3.9);
  const bSideWallL = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 4.6, 8.2)), stoneMat);
  bSideWallL.position.set(-5.35, 2.3, 0);
  const bSideWallR = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 4.6, 8.2)), stoneMat);
  bSideWallR.position.set(5.35, 2.3, 0);

  [-3.65, 3.65].forEach((fx) => {
    const kneeWall = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.95, 0.36)), stoneMat);
    kneeWall.position.set(fx, 0.475, 3.92);
    const outerPilaster = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.62, 4.6, 0.56)),
      whiteMarbleMat
    );
    outerPilaster.position.set(fx < 0 ? -5.25 : 5.25, 2.3, 3.95);
    const doorJamb = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.42, 3.55, 0.52)),
      whiteMarbleMat
    );
    doorJamb.position.set(fx < 0 ? -1.96 : 1.96, 1.775, 3.95);

    const glassPane = new THREE.Mesh(track(new THREE.BoxGeometry(2.9, 2.55, 0.08)), barberGlassMat);
    glassPane.position.set(fx, 2.22, 3.92);
    glassPane.userData.ignoreCameraOcclusion = true;

    const glassTopFrame = new THREE.Mesh(track(new THREE.BoxGeometry(3.3, 0.14, 0.24)), bronzeMat);
    glassTopFrame.position.set(fx, 3.52, 3.92);

    barberWallGroup.add(kneeWall, outerPilaster, doorJamb, glassTopFrame);
    barberShopGroup.add(glassPane);
  });

  const bFascia = new THREE.Mesh(track(new THREE.BoxGeometry(11.1, 1.28, 0.52)), stoneMat);
  bFascia.position.set(0, 4.18, 3.95);
  const bCornice = new THREE.Mesh(track(new THREE.BoxGeometry(11.4, 0.24, 8.55)), goldMat);
  bCornice.position.set(0, 4.74, 0);
  const bSignBoard = new THREE.Mesh(track(new THREE.BoxGeometry(7.6, 1.22, 0.16)), barberSignMat);
  bSignBoard.position.set(0, 4.14, 4.24);
  const bSignFrame = new THREE.Mesh(track(new THREE.BoxGeometry(7.82, 1.38, 0.1)), goldMat);
  bSignFrame.position.set(0, 4.14, 4.18);

  [-1.72, 1.72].forEach((dx) => {
    const doorLeaf = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 3.15, 0.95)), barberGlassMat);
    doorLeaf.position.set(dx, 1.62, 3.48);
    doorLeaf.userData.ignoreCameraOcclusion = true;
    const doorEdge = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 3.15, 0.1)), goldMat);
    doorEdge.position.set(dx, 1.62, 3.02);
    barberShopGroup.add(doorLeaf, doorEdge);
  });

  [-2.22, 2.22].forEach((px) => {
    const poleMount = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.12, 0.14, 0.18, 12)),
      goldMat
    );
    poleMount.position.set(px, 1.25, 4.26);
    const poleCore = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.1, 0.1, 0.86, 12)),
      barberLedMat
    );
    poleCore.position.set(px, 1.75, 4.26);
    const poleBand1 = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 12)),
      barberRedMat
    );
    poleBand1.position.set(px, 1.56, 4.26);
    const poleBand2 = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 12)),
      barberRedMat
    );
    poleBand2.position.set(px, 1.94, 4.26);
    const poleCap = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.12, 0.14, 0.18, 12)),
      goldMat
    );
    poleCap.position.set(px, 2.25, 4.26);
    barberWallGroup.add(poleMount, poleCore, poleBand1, poleBand2, poleCap);
  });

  barberWallGroup.add(bBackWall, bSideWallL, bSideWallR, bFascia, bCornice, bSignBoard, bSignFrame);

  const bRoofSlab = new THREE.Mesh(track(new THREE.BoxGeometry(11.3, 0.36, 8.45)), roofMatStandard);
  bRoofSlab.position.set(0, 4.92, 0);
  const bParapet = new THREE.Mesh(track(new THREE.BoxGeometry(11.1, 0.65, 8.25)), stoneMat);
  bParapet.position.set(0, 5.38, 0);
  const bCeilPanel = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 0.08, 4.8)), barberLedMat);
  bCeilPanel.position.set(0, 4.7, -0.3);
  barberOverheadGroup.add(bRoofSlab, bParapet, bCeilPanel);

  const bWoodPanel = new THREE.Mesh(track(new THREE.BoxGeometry(9.8, 3.2, 0.14)), barberWoodMat);
  bWoodPanel.position.set(0, 1.66, -3.62);
  const bCounter = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.96, 0.72)), whiteMarbleMat);
  bCounter.position.set(0, 0.52, -3.15);
  const bCounterTop = new THREE.Mesh(track(new THREE.BoxGeometry(3.3, 0.08, 0.8)), darkGreenMarbleMat);
  bCounterTop.position.set(0, 1.02, -3.15);
  barberShopGroup.add(bWoodPanel, bCounter, bCounterTop);

  const addBarberStation = (sx: number, sz: number, rotY: number) => {
    const st = new THREE.Group();
    st.position.set(sx, 0.06, sz);
    st.rotation.y = rotY;

    const mHalo = new THREE.Mesh(track(new THREE.BoxGeometry(1.56, 1.88, 0.08)), barberLedMat);
    mHalo.position.set(0, 1.82, -1.05);
    const mGlass = new THREE.Mesh(track(new THREE.BoxGeometry(1.36, 1.66, 0.1)), barberMirrorMat);
    mGlass.position.set(0, 1.82, -1.03);
    const shelf = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.09, 0.42)), barberWoodMat);
    shelf.position.set(0, 0.86, -0.84);

    const cBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.38, 0.42, 0.08, 16)), chromeMat);
    cBase.position.set(0, 0.04, 0);
    const cStem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.1, 0.42, 12)), chromeMat);
    cStem.position.set(0, 0.28, 0);
    const cSeat = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.16, 0.64)), barberChairMat);
    cSeat.position.set(0, 0.54, 0.04);
    const cBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.64, 0.72, 0.15)), barberChairMat);
    cBack.position.set(0, 0.92, -0.24);
    const cHeadrest = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.2, 0.12)), barberChairMat);
    cHeadrest.position.set(0, 1.38, -0.26);
    const cFoot = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.06, 0.28)), chromeMat);
    cFoot.position.set(0, 0.18, 0.48);

    st.add(mHalo, mGlass, shelf, cBase, cStem, cSeat, cBack, cHeadrest, cFoot);
    barberShopGroup.add(st);
  };
  addBarberStation(-3.9, -0.3, Math.PI / 2);
  addBarberStation(3.9, -0.3, -Math.PI / 2);
  addBarberStation(-3.2, -2.55, 0);

  const barberSpecs = [
    { bx: -2.65, bz: -1.15, yaw: 0.65, skinHex: 0xc68e6b, hairHex: 0x1b1512, shirtHex: 0xf8fafc, pantsHex: 0x1e293b, apronHex: 0x0f5132, facialHair: 'light_beard' as const },
    { bx: 2.65, bz: -1.15, yaw: -0.65, skinHex: 0xd8a378, hairHex: 0x241a14, shirtHex: 0xf1f5f9, pantsHex: 0x1e293b, apronHex: 0x0f5132, facialHair: 'mustache' as const },
  ];
  const barberRigs: Array<{ rig: HeroCharacterRig; phaseOffset: number }> = ctx.objs.barberRigs;
  barberSpecs.forEach((b, bIdx) => {
    const bRig = createHeroCharacterRig(track, charTextures, emissiveGoldMat, {
      showIndicators: false,
      skinHex: b.skinHex,
      hairHex: b.hairHex,
      shirtHex: b.shirtHex,
      pantsHex: b.pantsHex,
      shoeHex: 0x111827,
      apronHex: b.apronHex,
      showApron: true,
      shadowGeo: ctx.crowd.geos.cShadowGeo,
      shadowMat: ctx.mats.contactShadowMat,
    });
    bRig.setAppearance('man', false, false, true, {
      barefoot: false,
      maleOutfit: 'shirt_trousers',
      maleHeadgear: 'none',
      facialHair: b.facialHair,
      showApron: true,
    });
    bRig.root.visible = true;
    bRig.root.position.set(b.bx, 0.06, b.bz);
    bRig.root.rotation.y = b.yaw;
    barberShopGroup.add(bRig.root);
    barberRigs.push({ rig: bRig, phaseOffset: bIdx * 1.8 });
  });

  const barberInteriorLight = new THREE.PointLight(0xfff1d6, 2.8, 22, 1.25);
  barberInteriorLight.position.set(BARBER_CENTER_X, 3.9, BARBER_CENTER_Z - 0.5);
  root.add(barberInteriorLight);
  ctx.lighting.nightGlowLights.push(barberInteriorLight);

  ctx.objs.landmarksGroup = landmarksGroup;
  ctx.objs.barberShopGroup = barberShopGroup;
  ctx.objs.barberWallGroup = barberWallGroup;
  ctx.objs.barberOverheadGroup = barberOverheadGroup;
  ctx.objs.barberInteriorLight = barberInteriorLight;

  ctx.nav.pathGroup = pathGroup;
  ctx.nav.showPathForGate = showPathForGate;
  ctx.nav.setLandmarkToGatePath = setLandmarkToGatePath;
  ctx.nav.sampleLandmarkToGatePoint = sampleLandmarkToGatePoint;
  ctx.nav.getLandmarkToGateLength = getLandmarkToGateLength;
}
