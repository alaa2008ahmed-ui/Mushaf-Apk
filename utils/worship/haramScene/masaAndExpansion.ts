import * as THREE from 'three';
import { HARAM_DIMENSIONS, HARAM_GATES } from '../../../data/worshipAndHistory/masjidHaram3DData';
import {
  buildRoyalHaramPortal,
  createMakkahMinaretBuilder,
  createSaudiRibbedDome,
  MinaretTier,
} from '../masjidHaramArchitecture';
import { createGatePlaqueTexture } from '../masjidHaram3DTextures';
import {
  getMasaFloorSlabY,
  getMasaGroundHeightAt,
  MASA_BASE_FLOOR_Y,
  MASA_SUMMIT_STAND_Z,
  MASA_SUMMIT_TERRACE_Y,
} from './typesAndPaths';
import type { GateJambObb, GateThresholdZone, HaramSceneContext } from './materialsAndContext';

export function buildMasaAndExpansion(ctx: HaramSceneContext): void {
  const {
    root,
    track,
    maxAniso,
    isSoftwareGl: _isSoftwareGl,
    dummy: _dummy,
    textures: { safaPlaqueTex, marwahPlaqueTex },
    mats: {
      masaFloorMat,
      matafMat,
      plazaMat,
      carpetMat,
      stoneMat,
      warmGraniteMat,
      whiteMarbleMat,
      bronzeMat,
      mashrabiyaMat,
      goldMat,
      chromeMat,
      darkGreenMarbleMat,
      coolerBeigeMat,
      coolerLidMat,
      coolBlueTapMat,
      zamzamSignMat,
      lampGlowMat,
      greenMasaMat,
      greenNeonMat,
      rockMat,
      roofMatStandard,
      roofMatAccent,
    },
    archCtx,
    createPointedArchBayGeometry,
    buildArchedSaudiWall,
    roof: { lowerRoofMeshes, upperRoofMeshes, roofMeshes },
    layout: { colmanRacks, drinkingFountains },
  } = ctx;

  // =========================================================================
  // 5. AL-MAS'A GALLERY (SAFA & MARWAH — FULL INTERIOR & EXTERIOR ARCHITECTURE)
  // =========================================================================
  const masaGroup = new THREE.Group();
  const masaOverheadMeshes: THREE.Object3D[] = ctx.objs.masaOverheadMeshes;
  root.add(masaGroup);

  const masaX = HARAM_DIMENSIONS.masaX;
  const masaW = HARAM_DIMENSIONS.masaWidth + 1.5; // 28.3m
  const masaRoofY = 14.5;

  const createMasaRampedFloorGeometry = (width: number, totalLen: number, segsZ = 220) => {
    const halfW = width / 2;
    const halfL = totalLen / 2;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    const pushQuad = (
      ax: number, ay: number, az: number, au: number, av: number,
      bx: number, by: number, bz: number, bu: number, bv: number,
      cx: number, cy: number, cz: number, cu: number, cv: number,
      dx: number, dy: number, dz: number, du: number, dv: number
    ) => {
      const base = positions.length / 3;
      positions.push(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz);
      uvs.push(au, av, bu, bv, cu, cv, du, dv);
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };

    for (let i = 0; i < segsZ; i++) {
      const f0 = i / segsZ;
      const f1 = (i + 1) / segsZ;
      const z0 = -halfL + f0 * totalLen;
      const z1 = -halfL + f1 * totalLen;
      const y0 = getMasaFloorSlabY(z0);
      const y1 = getMasaFloorSlabY(z1);
      const v0 = 1 - f0;
      const v1 = 1 - f1;

      pushQuad(
        -halfW, y0, z0, 0, v0,
        -halfW, y1, z1, 0, v1,
        halfW, y1, z1, 1, v1,
        halfW, y0, z0, 1, v0
      );
      pushQuad(
        -halfW, 0, z0, 0, v0,
        -halfW, 0, z1, 0, v1,
        -halfW, y1, z1, y1 / 2.4, v1,
        -halfW, y0, z0, y0 / 2.4, v0
      );
      pushQuad(
        halfW, 0, z1, 0, v1,
        halfW, 0, z0, 0, v0,
        halfW, y0, z0, y0 / 2.4, v0,
        halfW, y1, z1, y1 / 2.4, v1
      );
    }

    const yStart = getMasaFloorSlabY(-halfL);
    const yEnd = getMasaFloorSlabY(halfL);
    pushQuad(
      -halfW, 0, -halfL, 0, 0,
      -halfW, yStart, -halfL, 0, 1,
      halfW, yStart, -halfL, 1, 1,
      halfW, 0, -halfL, 1, 0
    );
    pushQuad(
      halfW, 0, halfL, 0, 0,
      halfW, yEnd, halfL, 0, 1,
      -halfW, yEnd, halfL, 1, 1,
      -halfW, 0, halfL, 1, 0
    );

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  const masaFloor = new THREE.Mesh(
    track(createMasaRampedFloorGeometry(masaW, 164, 220)),
    masaFloorMat
  );
  masaFloor.position.set(masaX, 0, 0);
  masaFloor.userData.ignoreCameraOcclusion = true;
  masaGroup.add(masaFloor);

  const createMasaRampedStripGeometry = (
    width: number,
    height: number,
    zStart: number,
    zEnd: number,
    yBottomOffset: number,
    segs = 48
  ) => {
    const halfW = width / 2;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const pushQuad = (
      ax: number, ay: number, az: number,
      bx: number, by: number, bz: number,
      cx: number, cy: number, cz: number,
      dx: number, dy: number, dz: number
    ) => {
      const base = positions.length / 3;
      positions.push(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz);
      uvs.push(0, 0, 0, 1, 1, 1, 1, 0);
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };

    for (let i = 0; i < segs; i++) {
      const z0 = THREE.MathUtils.lerp(zStart, zEnd, i / segs);
      const z1 = THREE.MathUtils.lerp(zStart, zEnd, (i + 1) / segs);
      const yb0 = getMasaFloorSlabY(z0) + yBottomOffset;
      const yb1 = getMasaFloorSlabY(z1) + yBottomOffset;
      const yt0 = yb0 + height;
      const yt1 = yb1 + height;
      pushQuad(-halfW, yt0, z0, -halfW, yt1, z1, halfW, yt1, z1, halfW, yt0, z0);
      pushQuad(-halfW, yb0, z0, -halfW, yb1, z1, -halfW, yt1, z1, -halfW, yt0, z0);
      pushQuad(halfW, yb1, z1, halfW, yb0, z0, halfW, yt0, z0, halfW, yt1, z1);
    }
    const ybs = getMasaFloorSlabY(zStart) + yBottomOffset;
    const ybe = getMasaFloorSlabY(zEnd) + yBottomOffset;
    pushQuad(-halfW, ybs, zStart, -halfW, ybs + height, zStart, halfW, ybs + height, zStart, halfW, ybs, zStart);
    pushQuad(halfW, ybe, zEnd, halfW, ybe + height, zEnd, -halfW, ybe + height, zEnd, -halfW, ybe, zEnd);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  // Dedicated Central Bidirectional Wheelchair & Electric Cart Corridor (x = masaX ± 2.65)
  const mobilityGuardBaseGeo = track(new THREE.BoxGeometry(0.24, 0.42, 51));
  const mobilityGuardRailGeo = track(new THREE.BoxGeometry(0.12, 0.08, 51));
  const mobilityPostGeo = track(new THREE.CylinderGeometry(0.045, 0.055, 0.42, 8));
  const mobilityCenterCurbGeo = track(new THREE.BoxGeometry(0.16, 0.11, 49.7));
  const mobilityStudGeo = track(new THREE.BoxGeometry(0.09, 0.035, 0.26));
  const mobilityBollardGeo = track(new THREE.CylinderGeometry(0.11, 0.13, 0.92, 10));
  const mobilityBollardCapGeo = track(new THREE.SphereGeometry(0.115, 10, 8));

  const groundPostMatrices: THREE.Matrix4[] = [];
  const groundBollardMatrices: THREE.Matrix4[] = [];
  const groundBollardCapMatrices: THREE.Matrix4[] = [];
  const groundStudMatrices: THREE.Matrix4[] = [];
  _dummy.rotation.set(0, 0, 0);
  _dummy.scale.set(1, 1, 1);

  [-31.5, 31.5].forEach((dz) => {
    const zMinSeg = dz - 25.5;
    const zMaxSeg = dz + 25.5;
    const groundGuardBaseGeo = track(
      createMasaRampedStripGeometry(0.24, 0.42, zMinSeg, zMaxSeg, -0.02, 42)
    );
    const groundGuardRailGeo = track(
      createMasaRampedStripGeometry(0.12, 0.08, zMinSeg, zMaxSeg, 0.65, 42)
    );
    const groundCenterCurbGeo = track(
      createMasaRampedStripGeometry(0.16, 0.11, dz - 24.85, dz + 24.85, -0.015, 42)
    );

    [-2.65, 2.65].forEach((ox) => {
      const gx = masaX + ox;
      const guardBase = new THREE.Mesh(groundGuardBaseGeo, whiteMarbleMat);
      guardBase.position.set(gx, 0, 0);
      const guardRail = new THREE.Mesh(groundGuardRailGeo, goldMat);
      guardRail.position.set(gx, 0, 0);
      masaGroup.add(guardBase, guardRail);

      for (let pz = dz - 25.2; pz <= dz + 25.3; pz += 5.04) {
        const floorRaise = getMasaFloorSlabY(pz) - MASA_BASE_FLOOR_Y;
        _dummy.position.set(gx, 0.64 + floorRaise, pz);
        _dummy.updateMatrix();
        groundPostMatrices.push(_dummy.matrix.clone());
      }

      [dz - 25.5, dz + 25.5].forEach((bz) => {
        const floorRaise = getMasaFloorSlabY(bz) - MASA_BASE_FLOOR_Y;
        _dummy.position.set(gx, 0.54 + floorRaise, bz);
        _dummy.updateMatrix();
        groundBollardMatrices.push(_dummy.matrix.clone());

        _dummy.position.set(gx, 1.02 + floorRaise, bz);
        _dummy.updateMatrix();
        groundBollardCapMatrices.push(_dummy.matrix.clone());
      });
    });

    const centerCurb = new THREE.Mesh(groundCenterCurbGeo, whiteMarbleMat);
    centerCurb.position.set(masaX, 0, 0);
    centerCurb.userData.ignoreCameraOcclusion = true;
    masaGroup.add(centerCurb);

    for (let sz = dz - 24.0; sz <= dz + 24.2; sz += 2.6) {
      const floorRaise = getMasaFloorSlabY(sz) - MASA_BASE_FLOOR_Y;
      _dummy.position.set(masaX, 0.255 + floorRaise, sz);
      _dummy.updateMatrix();
      groundStudMatrices.push(_dummy.matrix.clone());
    }
  });

  const makeStaticInst = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    mats: THREE.Matrix4[],
    parent: THREE.Object3D = masaGroup
  ) => {
    if (mats.length === 0) return null;
    const inst = track(new THREE.InstancedMesh(geo, mat, mats.length));
    for (let i = 0; i < mats.length; i++) inst.setMatrixAt(i, mats[i]);
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    parent.add(inst);
    return inst;
  };
  makeStaticInst(mobilityPostGeo, goldMat, groundPostMatrices);
  makeStaticInst(mobilityBollardGeo, greenMasaMat, groundBollardMatrices);
  makeStaticInst(mobilityBollardCapGeo, goldMat, groundBollardCapMatrices);
  makeStaticInst(mobilityStudGeo, goldMat, groundStudMatrices);

  // Massive Central Dividing Marble Colonnade (38 colossal white-marble pillars)
  const centralColStations: number[] = [];
  for (let k = 0; k < 19; k++) {
    centralColStations.push(-56.25 + k * 6.25);
  }
  const centralColPlinthGeo = track(new THREE.BoxGeometry(1.06, 0.64, 1.06));
  const centralColSubBaseGeo = track(new THREE.CylinderGeometry(0.49, 0.53, 0.34, 8));
  const centralColShaftGeo = track(new THREE.CylinderGeometry(0.41, 0.46, masaRoofY - 1.55, 14));
  const centralColRingGeo = track(new THREE.TorusGeometry(0.45, 0.055, 6, 14));
  const centralColCapGeo = track(new THREE.CylinderGeometry(0.68, 0.43, 0.66, 8));

  const centralCount = centralColStations.length * 2;
  const cPlinthInst = track(new THREE.InstancedMesh(centralColPlinthGeo, warmGraniteMat, centralCount));
  const cSubBaseInst = track(new THREE.InstancedMesh(centralColSubBaseGeo, whiteMarbleMat, centralCount));
  const cShaftInst = track(new THREE.InstancedMesh(centralColShaftGeo, whiteMarbleMat, centralCount));
  const cRingInst = track(new THREE.InstancedMesh(centralColRingGeo, goldMat, centralCount * 2));
  const cCapInst = track(new THREE.InstancedMesh(centralColCapGeo, goldMat, centralCount));
  const cBaseShaftH = masaRoofY - 1.55;

  centralColStations.forEach((cz, sIdx) => {
    const floorY = getMasaFloorSlabY(cz);
    const plinthTopY = floorY + 0.6;
    const shaftTopY = masaRoofY - 0.92;
    const shaftLen = Math.max(2.0, shaftTopY - plinthTopY);
    [-2.65, 2.65].forEach((ox, sideIdx) => {
      const idx = sIdx * 2 + sideIdx;
      const cx = masaX + ox;

      _dummy.position.set(cx, floorY + 0.3, cz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      cPlinthInst.setMatrixAt(idx, _dummy.matrix);

      _dummy.position.set(cx, floorY + 0.76, cz);
      _dummy.updateMatrix();
      cSubBaseInst.setMatrixAt(idx, _dummy.matrix);

      _dummy.position.set(cx, plinthTopY + shaftLen / 2, cz);
      _dummy.scale.set(1, shaftLen / cBaseShaftH, 1);
      _dummy.updateMatrix();
      cShaftInst.setMatrixAt(idx, _dummy.matrix);

      _dummy.position.set(cx, 6.62, cz);
      _dummy.rotation.set(Math.PI / 2, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      cRingInst.setMatrixAt(idx * 2, _dummy.matrix);

      _dummy.position.set(cx, masaRoofY - 1.24, cz);
      _dummy.updateMatrix();
      cRingInst.setMatrixAt(idx * 2 + 1, _dummy.matrix);

      _dummy.position.set(cx, masaRoofY - 0.85, cz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      cCapInst.setMatrixAt(idx, _dummy.matrix);
    });
  });
  [cPlinthInst, cSubBaseInst, cShaftInst, cRingInst, cCapInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    masaGroup.add(inst);
  });

  // Longitudinal Marble Architrave Beams linking both rows of Massive Central Columns
  const centralBeamGeo = track(new THREE.BoxGeometry(0.86, 0.56, 114));
  [-2.65, 2.65].forEach((ox) => {
    const lowBeam = new THREE.Mesh(centralBeamGeo, whiteMarbleMat);
    lowBeam.position.set(masaX + ox, 6.82, 0);
    const highBeam = new THREE.Mesh(centralBeamGeo, whiteMarbleMat);
    highBeam.position.set(masaX + ox, masaRoofY - 0.35, 0);
    masaOverheadMeshes.push(lowBeam, highBeam);
    masaGroup.add(lowBeam, highBeam);
  });

  // Rhythmic Two-Tier Arched East Outer Facade of Al-Mas'a (x = 87.4) between all East gates & corners
  buildArchedSaudiWall(masaGroup, masaX + 14.0, -80.8, masaX + 14.0, -30.6, masaRoofY, 5.0);
  buildArchedSaudiWall(masaGroup, masaX + 14.0, -25.6, masaX + 14.0, -4.4, masaRoofY, 5.3);
  buildArchedSaudiWall(masaGroup, masaX + 14.0, 4.4, masaX + 14.0, 25.6, masaRoofY, 5.3);
  buildArchedSaudiWall(masaGroup, masaX + 14.0, 30.6, masaX + 14.0, 80.8, masaRoofY, 5.0);
  [-28, 28].forEach((gz) => {
    const topWall = new THREE.Mesh(track(new THREE.BoxGeometry(1.45, 2.2, 5.4)), stoneMat);
    topWall.position.set(masaX + 14.0, masaRoofY - 1.1, gz);
    masaGroup.add(topWall);
  });

  // West Partition Wall of Al-Mas'a (x = 59.4)
  const masaArchBayGeo = createPointedArchBayGeometry(5.92, 6.8, 4.3, 3.6, 5.9, 0.95);
  const masaUpperArchGeo = createPointedArchBayGeometry(5.92, masaRoofY - 6.8, 4.1, 3.5, 6.4, 0.95);
  const westWallBackGeo = track(new THREE.BoxGeometry(0.46, 6.8, 5.94));
  const westWallDadoGeo = track(new THREE.BoxGeometry(0.62, 1.75, 5.94));
  const westGroundWinGeo = track(new THREE.BoxGeometry(0.58, 3.95, 3.55));
  const westGroundFrameGeo = track(new THREE.BoxGeometry(0.52, 4.25, 3.85));
  const westUpperWallBackGeo = track(new THREE.BoxGeometry(0.44, masaRoofY - 6.8, 5.94));
  const westUpperWinGeo = track(new THREE.BoxGeometry(0.58, 5.6, 3.65));
  const westUpperFrameGeo = track(new THREE.BoxGeometry(0.52, 5.9, 3.95));
  const westPortalPierGeo = track(new THREE.BoxGeometry(1.32, masaRoofY, 1.12));
  const westPortalPierDadoGeo = track(new THREE.BoxGeometry(1.46, 2.0, 1.24));
  const westPortalHeaderGeo = track(new THREE.BoxGeometry(1.26, 2.1, 5.92));
  const westPortalThresholdGeo = track(new THREE.BoxGeometry(2.3, 0.16, 4.6));

  const westPortalGoldBandGeo = track(new THREE.BoxGeometry(1.36, 0.34, 5.92));

  const wLowerArchMats: THREE.Matrix4[] = [];
  const wUpperArchMats: THREE.Matrix4[] = [];
  const wLowerBackMats: THREE.Matrix4[] = [];
  const wLowerDadoMats: THREE.Matrix4[] = [];
  const wLowerWinFrameMats: THREE.Matrix4[] = [];
  const wLowerWinMats: THREE.Matrix4[] = [];
  const wUpperBackMats: THREE.Matrix4[] = [];
  const wUpperFrameMats: THREE.Matrix4[] = [];
  const wUpperScreenMats: THREE.Matrix4[] = [];
  const wPortalPierMats: THREE.Matrix4[] = [];
  const wPortalDadoMats: THREE.Matrix4[] = [];
  const wPortalHeaderMats: THREE.Matrix4[] = [];
  const wPortalGoldBandMats: THREE.Matrix4[] = [];
  const wPortalThresholdMats: THREE.Matrix4[] = [];

  for (let i = 0; i < 27; i++) {
    const z = -76.96 + i * 5.92;
    const isSafaViewingBay = i >= 23 && i <= 25;
    const isMarwahViewingBay = i >= 1 && i <= 3;
    const isDefinedPortal = i === 4 || i === 22;

    if (isSafaViewingBay || isMarwahViewingBay) {
      _dummy.scale.set(1, 1, 1);
      _dummy.rotation.set(0, Math.PI / 2, 0);
      _dummy.position.set(masaX - 14.0, 0, z);
      _dummy.updateMatrix();
      wLowerArchMats.push(_dummy.matrix.clone());

      _dummy.position.set(masaX - 14.0, 6.8, z);
      _dummy.updateMatrix();
      wUpperArchMats.push(_dummy.matrix.clone());
    } else if (isDefinedPortal) {
      _dummy.scale.set(1, 1, 1);
      _dummy.rotation.set(0, 0, 0);
      _dummy.position.set(masaX - 14.0, masaRoofY / 2, z - 2.4);
      _dummy.updateMatrix();
      wPortalPierMats.push(_dummy.matrix.clone());
      _dummy.position.set(masaX - 14.0, masaRoofY / 2, z + 2.4);
      _dummy.updateMatrix();
      wPortalPierMats.push(_dummy.matrix.clone());

      _dummy.position.set(masaX - 14.0, 1.0, z - 2.4);
      _dummy.updateMatrix();
      wPortalDadoMats.push(_dummy.matrix.clone());
      _dummy.position.set(masaX - 14.0, 1.0, z + 2.4);
      _dummy.updateMatrix();
      wPortalDadoMats.push(_dummy.matrix.clone());

      _dummy.position.set(masaX - 14.0, 5.75, z);
      _dummy.updateMatrix();
      wPortalHeaderMats.push(_dummy.matrix.clone());

      _dummy.position.set(masaX - 14.0, 4.78, z);
      _dummy.updateMatrix();
      wPortalGoldBandMats.push(_dummy.matrix.clone());

      _dummy.position.set(masaX - 14.0, getMasaFloorSlabY(z) - 0.02, z);
      _dummy.updateMatrix();
      wPortalThresholdMats.push(_dummy.matrix.clone());

      _dummy.rotation.set(0, Math.PI / 2, 0);
      _dummy.position.set(masaX - 14.0, 6.8, z);
      _dummy.updateMatrix();
      wUpperArchMats.push(_dummy.matrix.clone());

      _dummy.rotation.set(0, 0, 0);
      _dummy.position.set(masaX - 14.0, 10.2, z);
      _dummy.updateMatrix();
      wUpperScreenMats.push(_dummy.matrix.clone());
      wUpperFrameMats.push(_dummy.matrix.clone());
    } else {
      _dummy.scale.set(1, 1, 1);
      _dummy.rotation.set(0, Math.PI / 2, 0);
      _dummy.position.set(masaX - 14.0, 0, z);
      _dummy.updateMatrix();
      wLowerArchMats.push(_dummy.matrix.clone());

      _dummy.position.set(masaX - 14.0, 6.8, z);
      _dummy.updateMatrix();
      wUpperArchMats.push(_dummy.matrix.clone());

      _dummy.rotation.set(0, 0, 0);
      _dummy.position.set(masaX - 14.35, 3.4, z);
      _dummy.updateMatrix();
      wLowerBackMats.push(_dummy.matrix.clone());

      _dummy.position.set(masaX - 14.05, 0.875, z);
      _dummy.updateMatrix();
      wLowerDadoMats.push(_dummy.matrix.clone());

      _dummy.position.set(masaX - 14.02, 4.05, z);
      _dummy.updateMatrix();
      wLowerWinFrameMats.push(_dummy.matrix.clone());

      _dummy.position.set(masaX - 14.0, 4.05, z);
      _dummy.updateMatrix();
      wLowerWinMats.push(_dummy.matrix.clone());

      _dummy.position.set(masaX - 14.35, 6.8 + (masaRoofY - 6.8) / 2, z);
      _dummy.updateMatrix();
      wUpperBackMats.push(_dummy.matrix.clone());

      _dummy.position.set(masaX - 14.02, 10.2, z);
      _dummy.updateMatrix();
      wUpperFrameMats.push(_dummy.matrix.clone());

      _dummy.position.set(masaX - 14.0, 10.2, z);
      _dummy.updateMatrix();
      wUpperScreenMats.push(_dummy.matrix.clone());
    }
  }

  makeStaticInst(masaArchBayGeo, stoneMat, wLowerArchMats);
  makeStaticInst(masaUpperArchGeo, stoneMat, wUpperArchMats);
  makeStaticInst(westWallBackGeo, whiteMarbleMat, wLowerBackMats);
  makeStaticInst(westWallDadoGeo, warmGraniteMat, wLowerDadoMats);
  makeStaticInst(westGroundFrameGeo, whiteMarbleMat, wLowerWinFrameMats);
  makeStaticInst(westGroundWinGeo, mashrabiyaMat, wLowerWinMats);
  makeStaticInst(westUpperWallBackGeo, whiteMarbleMat, wUpperBackMats);
  makeStaticInst(westUpperFrameGeo, whiteMarbleMat, wUpperFrameMats);
  makeStaticInst(westUpperWinGeo, mashrabiyaMat, wUpperScreenMats);
  makeStaticInst(westPortalPierGeo, whiteMarbleMat, wPortalPierMats);
  makeStaticInst(westPortalPierDadoGeo, warmGraniteMat, wPortalDadoMats);
  makeStaticInst(westPortalHeaderGeo, stoneMat, wPortalHeaderMats);
  makeStaticInst(westPortalGoldBandGeo, goldMat, wPortalGoldBandMats);
  const westThresholdInst = makeStaticInst(westPortalThresholdGeo, whiteMarbleMat, wPortalThresholdMats);
  if (westThresholdInst) westThresholdInst.userData.ignoreCameraOcclusion = true;

  // South-East & North-East End Walls flanking Safa (gate-13) and Marwah (gate-25) portals seamlessly
  [
    { z: 80.8, label: 'safa' },
    { z: -80.8, label: 'marwah' },
  ].forEach(({ z }) => {
    const sideL = new THREE.Mesh(track(new THREE.BoxGeometry(9.5, masaRoofY, 1.6)), stoneMat);
    sideL.position.set(masaX - 9.35, masaRoofY / 2, z);
    const sideR = new THREE.Mesh(track(new THREE.BoxGeometry(9.5, masaRoofY, 1.6)), stoneMat);
    sideR.position.set(masaX + 9.35, masaRoofY / 2, z);
    const sideLDado = new THREE.Mesh(track(new THREE.BoxGeometry(9.6, 2.2, 1.72)), warmGraniteMat);
    sideLDado.position.set(masaX - 9.35, 1.1, z);
    const sideRDado = new THREE.Mesh(track(new THREE.BoxGeometry(9.6, 2.2, 1.72)), warmGraniteMat);
    sideRDado.position.set(masaX + 9.35, 1.1, z);
    masaGroup.add(sideL, sideR, sideLDado, sideRDado);
  });

  // Interior Colonade Pillars & Pointed Arches along both outer sides of Al-Mas'a
  const masaPillarBaseGeo = track(new THREE.BoxGeometry(1.38, 0.55, 1.38));
  const masaPillarGeo = track(new THREE.CylinderGeometry(0.46, 0.55, masaRoofY - 1.8, 12));
  const masaPillarNeckGeo = track(new THREE.TorusGeometry(0.5, 0.06, 6, 12));
  const masaPillarCapGeo = track(new THREE.CylinderGeometry(0.78, 0.48, 0.72, 8));

  const masaColonnadeCount = 52;
  const masaPillarBaseInst = track(new THREE.InstancedMesh(masaPillarBaseGeo, warmGraniteMat, masaColonnadeCount));
  const masaPillarInst = track(new THREE.InstancedMesh(masaPillarGeo, whiteMarbleMat, masaColonnadeCount));
  const masaPillarNeckInst = track(new THREE.InstancedMesh(masaPillarNeckGeo, goldMat, masaColonnadeCount));
  const masaPillarCapInst = track(new THREE.InstancedMesh(masaPillarCapGeo, goldMat, masaColonnadeCount));
  const baseShaftH = masaRoofY - 1.8;
  let masaPillarIdx = 0;
  for (let i = 0; i < 27; i++) {
    const pz = -76.96 + i * 5.92;
    const floorY = getMasaFloorSlabY(pz);
    const plinthTopY = floorY + 0.5;
    const shaftTopY = masaRoofY - 1.45;
    const shaftLen = Math.max(2.0, shaftTopY - plinthTopY);
    [masaX - 13.15, masaX + 13.15].forEach((px, sideIdx) => {
      if (sideIdx === 0 && (i === 4 || i === 22)) return;
      const idx = masaPillarIdx++;
      _dummy.position.set(px, floorY + 0.225, pz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      masaPillarBaseInst.setMatrixAt(idx, _dummy.matrix);

      _dummy.position.set(px, plinthTopY + shaftLen / 2, pz);
      _dummy.scale.set(1, shaftLen / baseShaftH, 1);
      _dummy.updateMatrix();
      masaPillarInst.setMatrixAt(idx, _dummy.matrix);

      _dummy.position.set(px, masaRoofY - 1.25, pz);
      _dummy.rotation.set(Math.PI / 2, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      masaPillarNeckInst.setMatrixAt(idx, _dummy.matrix);

      _dummy.position.set(px, masaRoofY - 0.85, pz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      masaPillarCapInst.setMatrixAt(idx, _dummy.matrix);
    });
  }
  [masaPillarBaseInst, masaPillarInst, masaPillarNeckInst, masaPillarCapInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    masaGroup.add(inst);
  });

  // Continuous Pointed Arch Arcade along East inner side of Mas'a (x = 86.35)
  const eastInteriorArchInst = track(new THREE.InstancedMesh(masaUpperArchGeo, stoneMat, 26));
  for (let i = 0; i < 26; i++) {
    const az = -75 + i * 6.0;
    _dummy.position.set(masaX + 12.95, 6.8, az);
    _dummy.rotation.set(0, Math.PI / 2, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    eastInteriorArchInst.setMatrixAt(i, _dummy.matrix);
  }
  eastInteriorArchInst.instanceMatrix.needsUpdate = true;
  eastInteriorArchInst.computeBoundingSphere();
  masaGroup.add(eastInteriorArchInst);

  // 2nd Floor Mezzanine Balconies & Balustrades inside Al-Mas'a (y = 6.8)
  [-12.4, 12.4].forEach((offsetX) => {
    const balconySlab = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.45, 150)), stoneMat);
    balconySlab.position.set(masaX + offsetX, 6.8, 0);
    const balconyRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.95, 150)), whiteMarbleMat);
    balconyRail.position.set(masaX + (offsetX > 0 ? offsetX - 1.5 : offsetX + 1.5), 7.5, 0);
    const goldRailTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.14, 150)), goldMat);
    goldRailTop.position.set(masaX + (offsetX > 0 ? offsetX - 1.5 : offsetX + 1.5), 8.02, 0);
    masaOverheadMeshes.push(balconySlab, balconyRail, goldRailTop);
    masaGroup.add(balconySlab, balconyRail, goldRailTop);
  });

  // Full Upper Floor Sa'i Deck
  const masaUpperFloor = new THREE.Mesh(
    track(new THREE.BoxGeometry(masaW - 0.4, 0.35, 162)),
    masaFloorMat
  );
  masaUpperFloor.position.set(masaX, 7.18, 0);
  masaUpperFloor.userData.ignoreCameraOcclusion = true;
  masaOverheadMeshes.push(masaUpperFloor);
  masaGroup.add(masaUpperFloor);

  // Upper Floor Protective Balustrades & Railings
  [-masaW / 2 + 0.6, masaW / 2 - 0.6].forEach((ox) => {
    const upperRailBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.35, 0.95, 162)), whiteMarbleMat);
    upperRailBase.position.set(masaX + ox, 7.85, 0);
    const upperRailTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.12, 162)), goldMat);
    upperRailTop.position.set(masaX + ox, 8.38, 0);
    masaOverheadMeshes.push(upperRailBase, upperRailTop);
    masaGroup.add(upperRailBase, upperRailTop);
  });

  // Upper Floor Central Mobility Corridor
  const upperPostMatrices: THREE.Matrix4[] = [];
  _dummy.rotation.set(0, 0, 0);
  _dummy.scale.set(1, 1, 1);
  [-31.5, 31.5].forEach((dz) => {
    [-2.65, 2.65].forEach((ox) => {
      const gx = masaX + ox;
      const upperGuardBase = new THREE.Mesh(mobilityGuardBaseGeo, whiteMarbleMat);
      upperGuardBase.position.set(gx, 7.18 + 0.21, dz);
      const upperGuardRail = new THREE.Mesh(mobilityGuardRailGeo, goldMat);
      upperGuardRail.position.set(gx, 7.18 + 0.42, dz);
      masaOverheadMeshes.push(upperGuardBase, upperGuardRail);
      masaGroup.add(upperGuardBase, upperGuardRail);

      for (let pz = dz - 25.2; pz <= dz + 25.3; pz += 5.04) {
        _dummy.position.set(gx, 7.18 + 0.32, pz);
        _dummy.updateMatrix();
        upperPostMatrices.push(_dummy.matrix.clone());
      }
    });

    const upperCenterCurb = new THREE.Mesh(mobilityCenterCurbGeo, whiteMarbleMat);
    upperCenterCurb.position.set(masaX, 7.18 + 0.09, dz);
    upperCenterCurb.userData.ignoreCameraOcclusion = true;
    masaOverheadMeshes.push(upperCenterCurb);
    masaGroup.add(upperCenterCurb);
  });
  const upperPostInst = makeStaticInst(mobilityPostGeo, goldMat, upperPostMatrices);
  if (upperPostInst) masaOverheadMeshes.push(upperPostInst);

  // High Vaulted Mas'a Roof + Perimeter Balustrade + Sleek Stepped Skylight Ridge
  const masaRoof = new THREE.Mesh(
    track(new THREE.BoxGeometry(masaW + 0.6, 1.1, 161.6)),
    roofMatAccent
  );
  masaRoof.position.set(masaX, masaRoofY + 0.55, 0);
  upperRoofMeshes.push(masaRoof);
  roofMeshes.push(masaRoof);
  masaOverheadMeshes.push(masaRoof);
  masaGroup.add(masaRoof);

  [-masaW / 2 + 0.1, masaW / 2 - 0.1].forEach((ox) => {
    const masaParapet = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.45, 0.95, 161.2)),
      whiteMarbleMat
    );
    masaParapet.position.set(masaX + ox, masaRoofY + 1.55, 0);
    masaOverheadMeshes.push(masaParapet);
    masaGroup.add(masaParapet);
  });

  // Longitudinal Stepped Skylight Ridge along Mas'a Spine (replaces bulky dome row)
  const masaRidgePlinth = new THREE.Mesh(
    track(new THREE.BoxGeometry(8.2, 0.72, 108)),
    whiteMarbleMat
  );
  masaRidgePlinth.position.set(masaX, masaRoofY + 1.42, 0);
  const masaRidgeMonitor = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.6, 0.42, 104)),
    roofMatStandard
  );
  masaRidgeMonitor.position.set(masaX, masaRoofY + 1.98, 0);
  const masaRidgeGlaze = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.8, 0.24, 102)),
    mashrabiyaMat
  );
  masaRidgeGlaze.position.set(masaX, masaRoofY + 1.82, 0);
  masaOverheadMeshes.push(masaRidgePlinth, masaRidgeMonitor, masaRidgeGlaze);
  masaGroup.add(masaRidgePlinth, masaRidgeMonitor, masaRidgeGlaze);

  // Two Protruding Rectangular East Escalator / Service Bays along outer Mas'a wall
  [-14.5, 14.5].forEach((bz) => {
    const bayBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(4.4, masaRoofY + 0.4, 7.6)),
      stoneMat
    );
    bayBody.position.set(masaX + masaW / 2 + 1.9, (masaRoofY + 0.4) / 2, bz);
    const bayCornice = new THREE.Mesh(
      track(new THREE.BoxGeometry(4.7, 0.55, 8.0)),
      whiteMarbleMat
    );
    bayCornice.position.set(masaX + masaW / 2 + 1.9, masaRoofY + 0.68, bz);
    masaGroup.add(bayBody, bayCornice);
  });

  // Transverse Coffered Ceiling Beams & Hanging Chandeliers inside Al-Mas'a
  const masaRibGeo = track(new THREE.BoxGeometry(masaW - 0.6, 0.75, 0.65));
  const masaChandGeo = track(new THREE.TorusGeometry(1.25, 0.14, 6, 16));
  const masaBulbGeo = track(new THREE.SphereGeometry(0.45, 8, 8));
  const masaRibMats: THREE.Matrix4[] = [];
  const masaChandMats: THREE.Matrix4[] = [];
  const masaBulbMats: THREE.Matrix4[] = [];
  _dummy.scale.set(1, 1, 1);
  for (let z = -66; z <= 66; z += 11) {
    _dummy.rotation.set(0, 0, 0);
    _dummy.position.set(masaX, masaRoofY - 0.3, z);
    _dummy.updateMatrix();
    masaRibMats.push(_dummy.matrix.clone());

    _dummy.rotation.set(Math.PI / 2, 0, 0);
    _dummy.position.set(masaX, masaRoofY - 2.3, z);
    _dummy.updateMatrix();
    masaChandMats.push(_dummy.matrix.clone());

    _dummy.rotation.set(0, 0, 0);
    _dummy.position.set(masaX, masaRoofY - 2.1, z);
    _dummy.updateMatrix();
    masaBulbMats.push(_dummy.matrix.clone());
  }
  const ribInst = makeStaticInst(masaRibGeo, stoneMat, masaRibMats);
  const chandInst = makeStaticInst(masaChandGeo, goldMat, masaChandMats);
  const bulbInst = makeStaticInst(masaBulbGeo, lampGlowMat, masaBulbMats);
  if (ribInst) masaOverheadMeshes.push(ribInst);
  if (chandInst) masaOverheadMeshes.push(chandInst);
  if (bulbInst) masaOverheadMeshes.push(bulbInst);

  // Al-Milayn Al-Akhdarayn (Green-Lit Harwalah Zone z = +12.5..+37.5)
  const harwalahCrossBeamGeo = track(new THREE.BoxGeometry(masaW - 1.4, 0.34, 0.72));
  const harwalahCrossLedGeo = track(new THREE.BoxGeometry(masaW - 1.7, 0.16, 0.42));
  const harwalahOuterSleeveGeo = track(new THREE.CylinderGeometry(0.58, 0.6, 5.4, 12));
  const harwalahCentralSleeveGeo = track(new THREE.CylinderGeometry(0.51, 0.53, 5.4, 14));
  const harwalahUpperColRingGeo = track(new THREE.CylinderGeometry(0.52, 0.52, 5.3, 14));
  const harwalahSconceGeo = track(new THREE.BoxGeometry(0.28, 4.6, 0.46));

  const hBeamMats: THREE.Matrix4[] = [];
  const hLedMats: THREE.Matrix4[] = [];
  const hCSleeveLowNeon: THREE.Matrix4[] = [];
  const hCSleeveLowMat: THREE.Matrix4[] = [];
  const hCSleeveHighNeon: THREE.Matrix4[] = [];
  const hCSleeveHighMat: THREE.Matrix4[] = [];
  const hOuterLowMats: THREE.Matrix4[] = [];
  const hOuterHighMats: THREE.Matrix4[] = [];
  const hSconceMats: THREE.Matrix4[] = [];
  _dummy.rotation.set(0, 0, 0);
  _dummy.scale.set(1, 1, 1);

  [12.5, 18.75, 25.0, 31.25, 37.5].forEach((gz, gIdx) => {
    const isMainMarker = gIdx === 0 || gIdx === 2 || gIdx === 4;

    _dummy.position.set(masaX, 6.92, gz);
    _dummy.updateMatrix();
    hBeamMats.push(_dummy.matrix.clone());
    _dummy.position.set(masaX, masaRoofY - 0.42, gz);
    _dummy.updateMatrix();
    hBeamMats.push(_dummy.matrix.clone());

    _dummy.position.set(masaX, 6.72, gz);
    _dummy.updateMatrix();
    hLedMats.push(_dummy.matrix.clone());
    _dummy.position.set(masaX, masaRoofY - 0.62, gz);
    _dummy.updateMatrix();
    hLedMats.push(_dummy.matrix.clone());

    [-2.65, 2.65].forEach((ox) => {
      _dummy.position.set(masaX + ox, 3.65, gz);
      _dummy.updateMatrix();
      if (isMainMarker) hCSleeveLowNeon.push(_dummy.matrix.clone());
      else hCSleeveLowMat.push(_dummy.matrix.clone());

      _dummy.position.set(masaX + ox, 10.2, gz);
      _dummy.updateMatrix();
      if (isMainMarker) hCSleeveHighNeon.push(_dummy.matrix.clone());
      else hCSleeveHighMat.push(_dummy.matrix.clone());
    });

    if (isMainMarker) {
      [-13.15, 13.15].forEach((ox) => {
        _dummy.position.set(masaX + ox, 3.65, gz);
        _dummy.updateMatrix();
        hOuterLowMats.push(_dummy.matrix.clone());

        _dummy.position.set(masaX + ox, 10.2, gz);
        _dummy.updateMatrix();
        hOuterHighMats.push(_dummy.matrix.clone());
      });
      [-13.75, 13.75].forEach((wx) => {
        _dummy.position.set(masaX + wx, 3.85, gz);
        _dummy.updateMatrix();
        hSconceMats.push(_dummy.matrix.clone());
      });
    }
  });

  const hBeamInst = makeStaticInst(harwalahCrossBeamGeo, greenMasaMat, hBeamMats);
  const hLedInst = makeStaticInst(harwalahCrossLedGeo, greenNeonMat, hLedMats);
  const hCHighNeonInst = makeStaticInst(harwalahUpperColRingGeo, greenNeonMat, hCSleeveHighNeon);
  const hCHighMatInst = makeStaticInst(harwalahUpperColRingGeo, greenMasaMat, hCSleeveHighMat);
  const hOuterHighInst = makeStaticInst(harwalahOuterSleeveGeo, greenMasaMat, hOuterHighMats);
  if (hBeamInst) masaOverheadMeshes.push(hBeamInst);
  if (hLedInst) masaOverheadMeshes.push(hLedInst);
  if (hCHighNeonInst) masaOverheadMeshes.push(hCHighNeonInst);
  if (hCHighMatInst) masaOverheadMeshes.push(hCHighMatInst);
  if (hOuterHighInst) masaOverheadMeshes.push(hOuterHighInst);
  makeStaticInst(harwalahCentralSleeveGeo, greenNeonMat, hCSleeveLowNeon);
  makeStaticInst(harwalahCentralSleeveGeo, greenMasaMat, hCSleeveLowMat);
  makeStaticInst(harwalahOuterSleeveGeo, greenNeonMat, hOuterLowMats);
  makeStaticInst(harwalahSconceGeo, greenNeonMat, hSconceMats);

  const harwalahLongLedGeo = track(new THREE.BoxGeometry(0.28, 0.14, 25.2));
  [-7.9, 0, 7.9].forEach((lx) => {
    const lowStrip = new THREE.Mesh(harwalahLongLedGeo, greenNeonMat);
    lowStrip.position.set(masaX + lx, 6.9, 25.0);
    const highStrip = new THREE.Mesh(harwalahLongLedGeo, greenNeonMat);
    highStrip.position.set(masaX + lx, masaRoofY - 0.56, 25.0);
    masaOverheadMeshes.push(lowStrip, highStrip);
    masaGroup.add(lowStrip, highStrip);
  });

  // Zamzam Water Cooler Stations & Drinking Fountains sparsely placed along outer Mas'a edges (none along central wheelchair lane)
  [-44.2, 44.2].forEach((cz) => {
    colmanRacks.push({ x: masaX - 12.75, z: cz, rotY: Math.PI / 2, barrels: 4 });
    colmanRacks.push({ x: masaX + 12.75, z: cz, rotY: -Math.PI / 2, barrels: 4 });
  });
  [-12.95, 12.95].forEach((fz) => {
    drinkingFountains.push({ x: masaX - 12.75, z: fz, rotY: Math.PI / 2, taps: 4 });
    drinkingFountains.push({ x: masaX + 12.75, z: fz, rotY: -Math.PI / 2, taps: 4 });
  });

  // Mount Safa (+Z = 70) & Mount Marwah (-Z = -70)
  const createSafaMarwahMount = (zPos: number, isSafa: boolean) => {
    const g = new THREE.Group();
    g.position.set(masaX, 0, zPos);

    const terraceBaseY = MASA_SUMMIT_TERRACE_Y;

    const terrace1 = new THREE.Mesh(
      track(new THREE.CylinderGeometry(7.8, 8.4, 0.16, 28)),
      whiteMarbleMat
    );
    terrace1.position.set(0, terraceBaseY + 0.06, isSafa ? 1.2 : -1.2);
    terrace1.userData.ignoreCameraOcclusion = true;

    const buildWalkableRockPlateauGeo = () => {
      const segX = 28;
      const segZ = 18;
      const minLx = -9.5;
      const maxLx = 9.5;
      const minLz = -4.6;
      const maxLz = 4.6;
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];

      for (let iz = 0; iz <= segZ; iz++) {
        const fz = iz / segZ;
        const lz = THREE.MathUtils.lerp(minLz, maxLz, fz);
        const wz = zPos + lz;
        for (let ix = 0; ix <= segX; ix++) {
          const fx = ix / segX;
          const lx = THREE.MathUtils.lerp(minLx, maxLx, fx);
          const wx = masaX + lx;
          let wy = getMasaGroundHeightAt(wx, wz);
          const distFromStand = Math.hypot(lx, wz - (isSafa ? MASA_SUMMIT_STAND_Z : -MASA_SUMMIT_STAND_Z));
          if (distFromStand > 2.4 && wy > MASA_SUMMIT_TERRACE_Y + 0.04) {
            wy += Math.sin(lx * 2.3 + lz * 1.9) * 0.045;
          }
          positions.push(lx, wy, lz);
          uvs.push(fx * 2.6, fz * 2.2);
        }
      }
      const stride = segX + 1;
      for (let iz = 0; iz < segZ; iz++) {
        for (let ix = 0; ix < segX; ix++) {
          const a = iz * stride + ix;
          const b = a + 1;
          const c = (iz + 1) * stride + ix;
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };
    const rockPlateau = new THREE.Mesh(track(buildWalkableRockPlateauGeo()), rockMat);
    rockPlateau.userData.ignoreCameraOcclusion = true;

    const rock1 = new THREE.Mesh(track(new THREE.DodecahedronGeometry(3.2, 1)), rockMat);
    rock1.scale.set(2.05, 0.56, 0.85);
    rock1.position.set(0, terraceBaseY + 1.05, isSafa ? 2.1 : -2.1);

    const rock2 = new THREE.Mesh(track(new THREE.DodecahedronGeometry(2.3, 1)), rockMat);
    rock2.scale.set(1.55, 0.65, 0.85);
    rock2.position.set(-2.6, terraceBaseY + 1.38, isSafa ? 2.35 : -2.35);

    const rock3 = new THREE.Mesh(track(new THREE.DodecahedronGeometry(2.05, 1)), rockMat);
    rock3.scale.set(1.6, 0.62, 0.85);
    rock3.position.set(2.7, terraceBaseY + 1.24, isSafa ? 2.15 : -2.15);

    const rock4 = new THREE.Mesh(track(new THREE.DodecahedronGeometry(1.5, 1)), rockMat);
    rock4.scale.set(1.45, 0.55, 0.78);
    rock4.position.set(0.15, terraceBaseY + 1.55, isSafa ? 2.75 : -2.75);

    const railArc = new THREE.Mesh(
      track(new THREE.TorusGeometry(9.4, 0.16, 6, 26, Math.PI)),
      whiteMarbleMat
    );
    railArc.rotation.x = Math.PI / 2;
    railArc.rotation.z = isSafa ? 0 : Math.PI;
    railArc.position.set(0, terraceBaseY + 0.98, isSafa ? -0.4 : 0.4);

    const railGoldCap = new THREE.Mesh(
      track(new THREE.TorusGeometry(9.4, 0.09, 6, 26, Math.PI)),
      goldMat
    );
    railGoldCap.rotation.x = Math.PI / 2;
    railGoldCap.rotation.z = isSafa ? 0 : Math.PI;
    railGoldCap.position.set(0, terraceBaseY + 1.14, isSafa ? -0.4 : 0.4);

    const balusterGeo = track(new THREE.CylinderGeometry(0.08, 0.1, 0.98, 8));
    const balusterInst = track(new THREE.InstancedMesh(balusterGeo, whiteMarbleMat, 11));
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    for (let bi = 0; bi <= 10; bi++) {
      const ang = (bi / 10) * Math.PI * (isSafa ? 1 : -1);
      const bx = Math.cos(ang) * 9.4;
      const bz = (isSafa ? -0.4 : 0.4) + Math.sin(ang) * 9.4;
      _dummy.position.set(bx, terraceBaseY + 0.49, bz);
      _dummy.updateMatrix();
      balusterInst.setMatrixAt(bi, _dummy.matrix);
    }
    balusterInst.instanceMatrix.needsUpdate = true;
    balusterInst.computeBoundingSphere();
    g.add(balusterInst);

    const plaqueMat = track(
      new THREE.MeshStandardMaterial({
        map: isSafa ? safaPlaqueTex : marwahPlaqueTex,
        emissive: new THREE.Color(0x0d4f3c),
        emissiveIntensity: 0.45,
        roughness: 0.35,
      })
    );
    const plaqueMesh = new THREE.Mesh(track(new THREE.BoxGeometry(11.0, 1.42, 0.3)), plaqueMat);
    plaqueMesh.position.set(0, 6.02, isSafa ? -5.8 : 5.8);
    plaqueMesh.userData.ignoreCameraOcclusion = true;
    if (!isSafa) plaqueMesh.rotation.y = Math.PI;

    // Safa (4) circular white dome vs Marwah (2) octagonal drum dome
    const rotunda = createSaudiRibbedDome(archCtx, isSafa ? 10.6 : 10.2, 2.5, {
      ribCount: 0,
      finialScale: 1.05,
      sideSegments: isSafa ? 24 : 8,
    });
    rotunda.position.set(0, masaRoofY + 0.95, isSafa ? -0.5 : -0.5);

    const mountChand = new THREE.Mesh(track(new THREE.TorusGeometry(2.1, 0.16, 6, 18)), goldMat);
    mountChand.rotation.x = Math.PI / 2;
    mountChand.position.y = masaRoofY - 2.6;

    masaOverheadMeshes.push(rotunda, mountChand);
    g.add(
      terrace1,
      rockPlateau,
      rock1,
      rock2,
      rock3,
      rock4,
      railArc,
      railGoldCap,
      plaqueMesh,
      rotunda,
      mountChand
    );

    if (isSafa) {
      // Semicircular Southern Apse Wall Shells (4) flanking Bab Al-Safa (gate-13)
      const apseRoof = new THREE.Mesh(
        track(new THREE.CylinderGeometry(14.3, 14.3, 1.1, 28, 1, false, -Math.PI * 0.5, Math.PI)),
        roofMatAccent
      );
      apseRoof.position.set(0, masaRoofY + 0.55, 8.2);
      masaOverheadMeshes.push(apseRoof);
      g.add(apseRoof);

      [-1, 1].forEach((side) => {
        const thetaStart = side < 0 ? Math.PI * 0.58 : Math.PI * 0.05;
        const apseWall = new THREE.Mesh(
          track(new THREE.CylinderGeometry(13.9, 14.2, masaRoofY, 16, 1, false, thetaStart, Math.PI * 0.37)),
          stoneMat
        );
        apseWall.position.set(0, masaRoofY / 2, 8.2);
        g.add(apseWall);
      });
    } else {
      // Marwah (2) Protruding Northern Vestibule Wings flanking Gate 25 corridor
      [-9.2, 9.2].forEach((vx) => {
        const vestWing = new THREE.Mesh(
          track(new THREE.BoxGeometry(8.8, masaRoofY, 6.2)),
          stoneMat
        );
        vestWing.position.set(vx, masaRoofY / 2, -13.8);
        const vestCornice = new THREE.Mesh(
          track(new THREE.BoxGeometry(9.1, 0.55, 6.5)),
          whiteMarbleMat
        );
        vestCornice.position.set(vx, masaRoofY + 0.28, -13.8);
        g.add(vestWing, vestCornice);
      });
      const vestRoof = new THREE.Mesh(
        track(new THREE.BoxGeometry(27.6, 1.1, 6.5)),
        roofMatAccent
      );
      vestRoof.position.set(0, masaRoofY + 0.55, -13.8);
      masaOverheadMeshes.push(vestRoof);
      g.add(vestRoof);
    }

    return g;
  };
  masaGroup.add(createSafaMarwahMount(HARAM_DIMENSIONS.safaZ, true));
  masaGroup.add(createSafaMarwahMount(HARAM_DIMENSIONS.marwahZ, false));

  // Diagonal Stepped NE Link Gallery connecting Marwah SW corner to Inner Expansion East Wing
  const neLinkShape = new THREE.Shape();
  neLinkShape.moveTo(51.0, 59.8);
  neLinkShape.lineTo(59.6, 62.5);
  neLinkShape.lineTo(59.6, 78.5);
  neLinkShape.lineTo(55.5, 81.5);
  neLinkShape.lineTo(48.0, 74.0);
  neLinkShape.lineTo(48.0, 62.0);
  neLinkShape.closePath();
  const neLinkRoofGeo = track(new THREE.ExtrudeGeometry(neLinkShape, { depth: 1.25, bevelEnabled: false }));
  neLinkRoofGeo.rotateX(-Math.PI / 2);
  const neLinkRoof = new THREE.Mesh(neLinkRoofGeo, roofMatAccent);
  neLinkRoof.position.y = 13.6;
  upperRoofMeshes.push(neLinkRoof);
  roofMeshes.push(neLinkRoof);
  masaGroup.add(neLinkRoof);

  // =========================================================================
  // 6. 3RD SAUDI EXPANSION (KING ABDULLAH COMPLEX: INNER HALL + FORECOURT +
  //    2 SKY-BRIDGES + OUTER CURVED NORTHERN CRESCENT)
  // =========================================================================
  const expGroup = new THREE.Group();
  root.add(expGroup);

  const expH = 15.0;

  // --- PART A: INNER PRAYER HALL (z = -59.8..-102, plus West Shoulder x = -76..-56) ---
  const expInnerFloorShape = new THREE.Shape();
  expInnerFloorShape.moveTo(-56.0, 59.8);
  expInnerFloorShape.lineTo(-76.0, 59.8);
  expInnerFloorShape.lineTo(-76.0, 99.0);
  expInnerFloorShape.lineTo(-71.0, 102.0);
  expInnerFloorShape.lineTo(56.0, 102.0);
  expInnerFloorShape.lineTo(56.0, 59.8);
  expInnerFloorShape.closePath();
  const expInnerFloorGeo = track(new THREE.ShapeGeometry(expInnerFloorShape));
  expInnerFloorGeo.rotateX(-Math.PI / 2);
  const expInnerFloor = new THREE.Mesh(expInnerFloorGeo, carpetMat);
  expInnerFloor.position.y = 0.08;
  expInnerFloor.userData.ignoreCameraOcclusion = true;
  expGroup.add(expInnerFloor);

  const expCentralAisleGeo = track(new THREE.BoxGeometry(11.0, 0.05, 96));
  const expAisleUv = expCentralAisleGeo.getAttribute('uv');
  if (expAisleUv) {
    for (let i = 0; i < expAisleUv.count; i++) {
      expAisleUv.setXY(i, (expAisleUv.getX(i) * 11.0) / 86, (expAisleUv.getY(i) * 96) / 86);
    }
    expAisleUv.needsUpdate = true;
  }
  const expCentralAisle = new THREE.Mesh(expCentralAisleGeo, matafMat);
  expCentralAisle.position.set(0, 0.17, -107.5);
  expCentralAisle.userData.ignoreCameraOcclusion = true;
  expGroup.add(expCentralAisle);

  // Open North Forecourt Marble Plaza (z = -102..-133, x = -78..+54)
  const forecourtGeo = track(new THREE.BoxGeometry(132, 0.12, 34));
  {
    const fPos = forecourtGeo.getAttribute('position');
    const fNorm = forecourtGeo.getAttribute('normal');
    const fUv = forecourtGeo.getAttribute('uv');
    if (fPos && fNorm && fUv) {
      for (let i = 0; i < fUv.count; i++) {
        const px = fPos.getX(i) - 12;
        const py = fPos.getY(i) + 0.02;
        const pz = fPos.getZ(i) - 118;
        if (Math.abs(fNorm.getY(i)) > 0.5) {
          fUv.setXY(i, px / 86, -pz / 86);
        } else if (Math.abs(fNorm.getX(i)) > 0.5) {
          fUv.setXY(i, pz / 86, py / 86);
        } else {
          fUv.setXY(i, px / 86, py / 86);
        }
      }
      fUv.needsUpdate = true;
    }
  }
  const forecourtFloor = new THREE.Mesh(forecourtGeo, plazaMat);
  forecourtFloor.position.set(-12, 0.02, -118);
  forecourtFloor.userData.ignoreCameraOcclusion = true;
  expGroup.add(forecourtFloor);

  // Inner Hall North Courtyard Wall (z = -102) with open Central Nave & Sky-Bridge Portals
  buildArchedSaudiWall(expGroup, -71.0, -102.0, -18.5, -102.0, expH, 5.8);
  buildArchedSaudiWall(expGroup, -11.5, -102.0, -5.8, -102.0, expH, 5.7);
  buildArchedSaudiWall(expGroup, 5.8, -102.0, 11.5, -102.0, expH, 5.7);
  buildArchedSaudiWall(expGroup, 18.5, -102.0, 56.0, -102.0, expH, 5.4);

  // Inner Hall West Shoulder Walls (framing Western Courtyard (5) & Gate 160)
  buildArchedSaudiWall(expGroup, -76.0, -99.0, -76.0, -89.5, expH, 4.8);
  buildArchedSaudiWall(expGroup, -76.0, -82.5, -76.0, -60.0, expH, 5.6);
  buildArchedSaudiWall(expGroup, -76.0, -60.0, -56.0, -60.0, expH, 5.0);
  buildArchedSaudiWall(expGroup, -76.0, -99.0, -71.0, -102.0, expH, 3.0);

  // Inner Hall East Wall (framing Gate 119 at [56, 0, -86])
  buildArchedSaudiWall(expGroup, 56.0, -102.0, 56.0, -89.5, expH, 4.2);
  buildArchedSaudiWall(expGroup, 56.0, -82.5, 56.0, -75.0, expH, 3.8);

  // South Walls linking into Northern Riwaq (preserving open central corridor)
  buildArchedSaudiWall(expGroup, -56.0, -60.0, -41.6, -60.0, 14.0, 4.8);
  buildArchedSaudiWall(expGroup, -36.4, -60.0, -23.0, -60.0, 14.0, 4.5);
  buildArchedSaudiWall(expGroup, 20.0, -60.0, 39.4, -60.0, 14.0, 4.8);
  buildArchedSaudiWall(expGroup, 44.6, -60.0, 51.0, -60.0, 14.0, 4.5);
  {
    const neLowerArch = new THREE.Mesh(
      createPointedArchBayGeometry(8.4, 7.0, 6.4, 3.8, 6.2, 1.05),
      stoneMat
    );
    neLowerArch.position.set(55.2, 0, -60.0);
    const neUpperArch = new THREE.Mesh(
      createPointedArchBayGeometry(8.4, 7.0, 6.2, 3.6, 6.2, 0.95),
      stoneMat
    );
    neUpperArch.position.set(55.2, 7.0, -60.0);
    const neCornice = new THREE.Mesh(track(new THREE.BoxGeometry(8.6, 0.5, 1.45)), whiteMarbleMat);
    neCornice.position.set(55.2, 14.18, -60.0);
    expGroup.add(neLowerArch, neUpperArch, neCornice);
  }

  // Stepped Recessed Courtyard Side Bays flanking East & West edges of Open Forecourt Plaza
  buildArchedSaudiWall(expGroup, 54.0, -102.0, 54.0, -124.0, expH, 5.5);
  buildArchedSaudiWall(expGroup, -74.0, -102.0, -74.0, -110.0, expH, 4.0);

  // --- PART C: TWO ELEVATED COLONNADED SKY-BRIDGES (x = -14.5 & x = +14.5, z = -101.5..-133.5) ---
  [-14.5, 14.5].forEach((bx) => {
    const brDeck = new THREE.Mesh(
      track(new THREE.BoxGeometry(5.6, 0.9, 32.4)),
      stoneMat
    );
    brDeck.position.set(bx, 7.25, -117.5);

    [-2.5, 2.5].forEach((sideX) => {
      const brSideWall = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.55, 6.8, 32.2)),
        stoneMat
      );
      brSideWall.position.set(bx + sideX, 11.1, -117.5);

      const brScreen = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.62, 4.2, 29.0)),
        mashrabiyaMat
      );
      brScreen.position.set(bx + sideX, 10.9, -117.5);
      lowerRoofMeshes.push(brSideWall, brScreen);
      expGroup.add(brSideWall, brScreen);
    });

    const brRoof = new THREE.Mesh(
      track(new THREE.BoxGeometry(6.0, 1.05, 32.8)),
      roofMatAccent
    );
    brRoof.position.set(bx, expH - 0.1, -117.5);

    const brCopingL = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.75, 32.8)), whiteMarbleMat);
    brCopingL.position.set(bx - 2.75, expH + 0.75, -117.5);
    const brCopingR = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.75, 32.8)), whiteMarbleMat);
    brCopingR.position.set(bx + 2.75, expH + 0.75, -117.5);

    upperRoofMeshes.push(brRoof, brCopingL, brCopingR);
    lowerRoofMeshes.push(brDeck);
    roofMeshes.push(brRoof);
    expGroup.add(brDeck, brRoof, brCopingL, brCopingR);
  });

  // --- PART D: OUTER CURVED NORTHERN CRESCENT WING (z = -132..-155) ---
  // Polygon in Shape coords (X, -Z_world)
  const crescentFloorShape = new THREE.Shape();
  const crescentVerts: Array<[number, number]> = [
    [54.0, 116.0],
    [54.0, 134.0],
    [36.0, 150.5],
    [12.0, 155.0],
    [-12.0, 155.0],
    [-36.0, 150.5],
    [-58.0, 141.0],
    [-78.0, 128.0],
    [-92.0, 112.0],
    [-92.0, 100.0],
    [-74.0, 100.0],
    [-74.0, 110.0],
    [-58.0, 122.0],
    [-34.0, 129.0],
    [-14.0, 132.0],
    [14.0, 132.0],
    [34.0, 129.0],
    [47.0, 123.0],
    [47.0, 116.0],
  ];
  crescentVerts.forEach(([vx, vy], idx) => {
    if (idx === 0) crescentFloorShape.moveTo(vx, vy);
    else crescentFloorShape.lineTo(vx, vy);
  });
  crescentFloorShape.closePath();

  const crescentFloorGeo = track(new THREE.ShapeGeometry(crescentFloorShape));
  crescentFloorGeo.rotateX(-Math.PI / 2);
  const crescentFloor = new THREE.Mesh(crescentFloorGeo, carpetMat);
  crescentFloor.position.y = 0.08;
  crescentFloor.userData.ignoreCameraOcclusion = true;
  expGroup.add(crescentFloor);

  // Outer Crescent Perimeter Facades (open at Gate 100 [-8.5..+8.5], Gate 104 [26..34], Gate 142 [-34..-26])
  buildArchedSaudiWall(expGroup, -12.0, -155.0, -8.5, -155.0, expH, 3.5);
  buildArchedSaudiWall(expGroup, 8.5, -155.0, 12.0, -155.0, expH, 3.5);
  buildArchedSaudiWall(expGroup, 12.0, -155.0, 26.0, -152.3, expH, 4.8);
  buildArchedSaudiWall(expGroup, 34.0, -150.8, 36.0, -150.5, expH, 2.2);
  buildArchedSaudiWall(expGroup, 36.0, -150.5, 54.0, -134.0, expH, 5.6);
  buildArchedSaudiWall(expGroup, 54.0, -134.0, 54.0, -116.0, expH, 5.8);

  buildArchedSaudiWall(expGroup, -12.0, -155.0, -26.0, -152.3, expH, 4.8);
  buildArchedSaudiWall(expGroup, -34.0, -150.8, -36.0, -150.5, expH, 2.2);
  buildArchedSaudiWall(expGroup, -36.0, -150.5, -58.0, -141.0, expH, 5.6);
  buildArchedSaudiWall(expGroup, -58.0, -141.0, -78.0, -128.0, expH, 5.6);
  buildArchedSaudiWall(expGroup, -78.0, -128.0, -92.0, -112.0, expH, 5.4);
  buildArchedSaudiWall(expGroup, -92.0, -112.0, -92.0, -100.0, expH, 4.0);
  buildArchedSaudiWall(expGroup, -92.0, -100.0, -74.0, -100.0, expH, 4.5);

  // Outer Crescent Inner Courtyard Facades (open at central aisle & sky-bridge portals)
  buildArchedSaudiWall(expGroup, 47.0, -116.0, 47.0, -123.0, expH, 3.5);
  buildArchedSaudiWall(expGroup, 47.0, -123.0, 34.0, -129.0, expH, 5.0);
  buildArchedSaudiWall(expGroup, 34.0, -129.0, 18.0, -131.5, expH, 5.2);
  buildArchedSaudiWall(expGroup, 11.2, -132.0, 5.8, -132.0, expH, 5.4);
  buildArchedSaudiWall(expGroup, -5.8, -132.0, -11.2, -132.0, expH, 5.4);
  buildArchedSaudiWall(expGroup, -18.0, -131.5, -34.0, -129.0, expH, 5.2);
  buildArchedSaudiWall(expGroup, -34.0, -129.0, -58.0, -122.0, expH, 5.6);
  buildArchedSaudiWall(expGroup, -58.0, -122.0, -74.0, -110.0, expH, 5.4);
  buildArchedSaudiWall(expGroup, -74.0, -110.0, -74.0, -100.0, expH, 5.0);

  // Outer Crescent Roof Slab + White Parapet Coping
  const crescentRoofGeo = track(
    new THREE.ExtrudeGeometry(crescentFloorShape, {
      depth: 1.5,
      bevelEnabled: false,
    })
  );
  crescentRoofGeo.rotateX(-Math.PI / 2);
  const crescentRoof = new THREE.Mesh(crescentRoofGeo, roofMatAccent);
  crescentRoof.position.y = expH - 0.55;
  upperRoofMeshes.push(crescentRoof);
  roofMeshes.push(crescentRoof);
  expGroup.add(crescentRoof);

  // Inner Hall Columns + Sky-Bridge Ground Support Piers
  const expColCoords: Array<[number, number]> = [];
  for (let x = -48; x <= 48; x += 12) {
    if (Math.abs(x) < 9) continue;
    for (let z = -96; z <= -66; z += 10) {
      expColCoords.push([x, z]);
    }
  }
  [-96, -76, -66].forEach((cz) => expColCoords.push([-66, cz]));
  [-142, -138].forEach((cz) => {
    [-36, -24, 24, 36].forEach((cx) => expColCoords.push([cx, cz]));
  });
  // Sky-bridge ground piers
  [-14.5, 14.5].forEach((px) => {
    [-109, -118, -127].forEach((pz) => expColCoords.push([px, pz]));
  });

  const expColGeo = track(new THREE.CylinderGeometry(0.62, 0.74, expH - 2.4, 12));
  const expColBaseGeo = track(new THREE.BoxGeometry(1.85, 0.9, 1.85));
  const expColNeckGeo = track(new THREE.TorusGeometry(0.66, 0.08, 6, 12));
  const expColCapGeo = track(new THREE.CylinderGeometry(1.08, 0.66, 1.05, 8));

  const expColInst = track(new THREE.InstancedMesh(expColGeo, stoneMat, expColCoords.length));
  const expColBaseInst = track(new THREE.InstancedMesh(expColBaseGeo, whiteMarbleMat, expColCoords.length));
  const expColNeckInst = track(new THREE.InstancedMesh(expColNeckGeo, goldMat, expColCoords.length));
  const expColCapInst = track(new THREE.InstancedMesh(expColCapGeo, goldMat, expColCoords.length));
  expColCoords.forEach(([cx, cz], idx) => {
    _dummy.position.set(cx, (expH - 1.4) / 2 + 0.5, cz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    expColInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(cx, 0.45, cz);
    _dummy.updateMatrix();
    expColBaseInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(cx, expH - 1.55, cz);
    _dummy.rotation.set(Math.PI / 2, 0, 0);
    _dummy.updateMatrix();
    expColNeckInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(cx, expH - 0.98, cz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.updateMatrix();
    expColCapInst.setMatrixAt(idx, _dummy.matrix);
  });
  [expColInst, expColBaseInst, expColNeckInst, expColCapInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    expGroup.add(inst);
  });

  colmanRacks.push(
    { x: -12.8, z: -72, rotY: Math.PI / 2, barrels: 4 },
    { x: 12.8, z: -72, rotY: -Math.PI / 2, barrels: 4 },
    { x: -12.8, z: -96, rotY: Math.PI / 2, barrels: 4 },
    { x: 12.8, z: -96, rotY: -Math.PI / 2, barrels: 4 }
  );
  drinkingFountains.push(
    { x: -36.5, z: -72, rotY: Math.PI / 2, taps: 4 },
    { x: 36.5, z: -72, rotY: -Math.PI / 2, taps: 4 },
    { x: -36.5, z: -96, rotY: Math.PI / 2, taps: 4 },
    { x: 36.5, z: -96, rotY: -Math.PI / 2, taps: 4 }
  );

  const expNaveArchGeo = createPointedArchBayGeometry(10.5, expH - 0.6, 7.8, 6.8, 12.2, 1.1);
  const expNaveInst = track(new THREE.InstancedMesh(expNaveArchGeo, stoneMat, 8));
  for (let i = 0; i < 4; i++) {
    const az = -96 + i * 10.5;
    [-9.5, 9.5].forEach((nx) => {
      ctx.layout.archPierObbs.push(
        { cx: nx, cz: az - 4.575, halfW: 0.68, halfD: 0.58, rotY: Math.PI / 2 },
        { cx: nx, cz: az + 4.575, halfW: 0.68, halfD: 0.58, rotY: Math.PI / 2 }
      );
    });
    _dummy.position.set(-9.5, 0, az);
    _dummy.rotation.set(0, Math.PI / 2, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    expNaveInst.setMatrixAt(i * 2, _dummy.matrix);

    _dummy.position.set(9.5, 0, az);
    _dummy.updateMatrix();
    expNaveInst.setMatrixAt(i * 2 + 1, _dummy.matrix);
  }
  expNaveInst.instanceMatrix.needsUpdate = true;
  expNaveInst.computeBoundingSphere();
  expGroup.add(expNaveInst);

  [-33.0, 33.0].forEach((mx) => {
    const expMezz = new THREE.Mesh(track(new THREE.BoxGeometry(44, 0.48, 40)), whiteMarbleMat);
    expMezz.position.set(mx, 7.4, -81);
    const expRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 1.0, 40)), whiteMarbleMat);
    expRail.position.set(mx > 0 ? 11.1 : -11.1, 8.1, -81);
    lowerRoofMeshes.push(expMezz, expRail);
    roofMeshes.push(expMezz);
    expGroup.add(expMezz, expRail);
  });

  // Inner Hall Roof Slab matching Part A footprint cleanly
  const expInnerRoofGeo = track(
    new THREE.ExtrudeGeometry(expInnerFloorShape, {
      depth: 1.5,
      bevelEnabled: false,
    })
  );
  expInnerRoofGeo.rotateX(-Math.PI / 2);
  const expInnerRoof = new THREE.Mesh(expInnerRoofGeo, roofMatStandard);
  expInnerRoof.position.y = expH - 0.55;

  const expCentralNaveRoof = new THREE.Mesh(track(new THREE.BoxGeometry(34, 1.2, 42.2)), roofMatAccent);
  expCentralNaveRoof.position.set(0, expH + 0.65, -81);
  const expCentralCornice = new THREE.Mesh(track(new THREE.BoxGeometry(34.8, 0.42, 42.8)), whiteMarbleMat);
  expCentralCornice.position.set(0, expH + 1.35, -81);
  upperRoofMeshes.push(expInnerRoof, expCentralNaveRoof, expCentralCornice);
  roofMeshes.push(expInnerRoof, expCentralNaveRoof);
  expGroup.add(expInnerRoof, expCentralNaveRoof, expCentralCornice);

  // Authentic 5 Domes on Inner Expansion Hall (matching reference photo):
  // 1 Central Octagonal Lantern Dome + 2 Paired Domes East + 2 Paired Domes West
  const expMainDome = createSaudiRibbedDome(archCtx, 9.6, 3.2, {
    ribCount: 0,
    finialScale: 1.15,
    sideSegments: 8,
  });
  expMainDome.position.set(0, expH + 1.25, -82);
  const expMainChand = new THREE.Mesh(track(new THREE.TorusGeometry(3.4, 0.22, 8, 22)), goldMat);
  expMainChand.rotation.x = Math.PI / 2;
  expMainChand.position.set(0, expH - 2.6, -82);
  upperRoofMeshes.push(expMainDome, expMainChand);
  expGroup.add(expMainDome, expMainChand);

  [-35, -25, 25, 35].forEach((dx) => {
    const pairDome = createSaudiRibbedDome(archCtx, 2.6, 0.95, {
      ribCount: 0,
      finialScale: 0.44,
      sideSegments: 16,
    });
    pairDome.position.set(dx, expH + 0.9, -82);
    upperRoofMeshes.push(pairDome);
    expGroup.add(pairDome);
  });

  // =========================================================================
  // 7. AUTHENTIC MAKKAH MINARETS — CLEAN PAIRED ARRANGEMENT MATCHING HARAM
  // =========================================================================
  const minaretsGroup = new THREE.Group();
  root.add(minaretsGroup);

  const buildMakkahMinaret = createMakkahMinaretBuilder(archCtx);
  const minaretPlacements: Array<{ x: number; z: number; tier: MinaretTier; scale?: number }> = [
    // King Abdullah Gate (100) Northern Crescent Twin Pair
    { x: -13.5, z: -157.0, tier: 'colossal', scale: 0.96 },
    { x: 13.5, z: -157.0, tier: 'colossal', scale: 0.96 },

    // King Abdulaziz Gate (1) South Twin Pair
    { x: -18.0, z: 63.8, tier: 'classic', scale: 1.04 },
    { x: -2.0, z: 63.8, tier: 'classic', scale: 1.04 },

    // Ajyad & Safa SE Pair (4)
    { x: 31.5, z: 56.5, tier: 'classic', scale: 1.0 },
    { x: 61.2, z: 65.5, tier: 'classic', scale: 1.02 },

    // NE Mas'a Junction Twin Pair (3)
    { x: 54.5, z: -45.5, tier: 'classic', scale: 1.02 },
    { x: 57.2, z: -55.2, tier: 'classic', scale: 1.02 },

    // King Fahd Gate (79) West Twin Pair
    { x: -79.6, z: 15.6, tier: 'classic', scale: 1.04 },
    { x: -79.6, z: 32.4, tier: 'classic', scale: 1.04 },

    // Bab Al-Umrah (62) NW Pair
    { x: -57.5, z: -26.5, tier: 'classic', scale: 1.0 },
    { x: -49.5, z: -39.5, tier: 'classic', scale: 1.0 },

    // Bab Al-Fath (45) North Pair
    { x: -7.8, z: -61.8, tier: 'classic', scale: 1.0 },
    { x: 7.8, z: -61.8, tier: 'classic', scale: 1.0 },
  ];
  minaretPlacements.forEach(({ x, z, tier, scale }) => {
    minaretsGroup.add(buildMakkahMinaret(x, z, tier, scale ?? 1));
  });

  // =========================================================================
  // 8. ALL HARAM GATES (ROYAL TRI-ARCH PORTALS, CARVED ARCHES, DOORS & HITBOXES)
  // =========================================================================
  const gatesGroup = new THREE.Group();
  root.add(gatesGroup);
  const gateHitboxes: THREE.Mesh[] = [];
  const gateJambObbs: GateJambObb[] = [];

  const majorPortalPillarGeo = track(new THREE.BoxGeometry(1.75, 15.6, 2.5));
  const majorFlankColGeo = track(new THREE.CylinderGeometry(0.42, 0.48, 11.4, 10));
  const majorFlankCapGeo = track(new THREE.CylinderGeometry(0.66, 0.44, 0.65, 8));
  const majorPortalLintelGeo = track(new THREE.BoxGeometry(11.4, 3.4, 2.7));
  const majorPortalArchGeo = track(new THREE.TorusGeometry(3.4, 0.48, 8, 16, Math.PI));
  const majorSpandrelWallGeo = track(new THREE.BoxGeometry(7.2, 9.25, 2.04));
  const majorDoorTrimGeo = track(new THREE.BoxGeometry(7.26, 0.42, 2.54));
  const majorLowerFriezeGeo = track(new THREE.BoxGeometry(7.08, 1.24, 2.34));
  const majorTransomGeo = track(new THREE.BoxGeometry(6.8, 7.2, 2.18));
  const majorTrimGeo = track(new THREE.BoxGeometry(11.8, 0.6, 2.8));
  const majorCrestStepGeo = track(new THREE.BoxGeometry(8.6, 0.95, 2.4));
  const majorDoorLeafGeo = track(new THREE.BoxGeometry(0.24, 5.2, 2.2));
  const majorDoorBossGeo = track(new THREE.BoxGeometry(0.32, 0.62, 0.62));
  const majorDoorHandleGeo = track(new THREE.TorusGeometry(0.18, 0.04, 6, 12));
  const majorThresholdGeo = track(new THREE.BoxGeometry(8.8, 0.12, 3.6));

  const minorPortalPillarGeo = track(new THREE.BoxGeometry(1.1, 12.2, 1.8));
  const minorFlankColGeo = track(new THREE.CylinderGeometry(0.28, 0.34, 9.2, 8));
  const minorPortalLintelGeo = track(new THREE.BoxGeometry(6.6, 2.4, 2.0));
  const minorPortalArchGeo = track(new THREE.TorusGeometry(2.05, 0.3, 6, 14, Math.PI));
  const minorSpandrelWallGeo = track(new THREE.BoxGeometry(4.2, 6.65, 1.42));
  const minorDoorTrimGeo = track(new THREE.BoxGeometry(4.26, 0.34, 1.84));
  const minorLowerFriezeGeo = track(new THREE.BoxGeometry(4.12, 0.92, 1.68));
  const minorTransomGeo = track(new THREE.BoxGeometry(3.96, 5.1, 1.56));
  const minorGoldBadgeGeo = track(new THREE.BoxGeometry(3.2, 0.52, 2.1));
  const minorGoldCrestGeo = track(new THREE.BoxGeometry(6.7, 0.4, 2.06));
  const minorExpTopWallGeo = track(new THREE.BoxGeometry(6.4, 1.45, 1.65));
  const minorDoorLeafGeo = track(new THREE.BoxGeometry(0.18, 4.85, 1.4));
  const minorThresholdGeo = track(new THREE.BoxGeometry(5.2, 0.1, 2.6));
  const gateLampGeo = track(new THREE.SphereGeometry(0.38, 8, 8));
  const gateBracketGeo = track(new THREE.BoxGeometry(0.22, 0.2, 0.65));
  const hitboxGeo = track(new THREE.BoxGeometry(10.5, 15, 6));

  const majorPlaqueGeo = track(new THREE.PlaneGeometry(8.8, 2.5));
  const minorPlaqueGeo = track(new THREE.PlaneGeometry(5.6, 1.7));
  const gateHitboxMat = track(new THREE.MeshBasicMaterial({ visible: false }));
  const gateThresholdZones: GateThresholdZone[] = [];

  const gatePoolAnchor = new THREE.Object3D();
  const gatePoolChild = new THREE.Object3D();
  gatePoolAnchor.add(gatePoolChild);
  const gateInstBatches = new Map<
    string,
    { geo: THREE.BufferGeometry; mat: THREE.Material; matrices: THREE.Matrix4[] }
  >();
  const addPooledGatePart = (
    key: string,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    lx: number,
    ly: number,
    lz: number,
    rx = 0,
    ry = 0,
    rz = 0,
    scale = 1
  ) => {
    gatePoolChild.position.set(lx, ly, lz);
    gatePoolChild.rotation.set(rx, ry, rz);
    gatePoolChild.scale.setScalar(scale);
    gatePoolAnchor.updateMatrixWorld(true);
    let bucket = gateInstBatches.get(key);
    if (!bucket) {
      bucket = { geo, mat, matrices: [] };
      gateInstBatches.set(key, bucket);
    }
    bucket.matrices.push(gatePoolChild.matrixWorld.clone());
  };

  HARAM_GATES.forEach((gate) => {
    const [gx, , gz] = gate.position;
    let yaw = 0;
    if (gate.id === 'gate-8' || gate.id === 'gate-13') yaw = 0;
    else if (gate.id === 'gate-25') yaw = Math.PI;
    else if (gate.id === 'gate-119' || gate.direction === 'east') yaw = Math.PI / 2;
    else if (gate.id === 'gate-160' || gate.id === 'gate-79') yaw = -Math.PI / 2;
    else if (gate.direction === 'north' || gate.direction === 'expansion') yaw = Math.PI;
    else {
      yaw = Math.atan2(gx, gz);
    }

    const plaqueTex = track(
      createGatePlaqueTexture(gate.nameAr, gate.number, Boolean(gate.isMajor), maxAniso)
    );
    const plaqueMat = track(
      new THREE.MeshBasicMaterial({
        map: plaqueTex,
      })
    );

    const isRoyalTriArch =
      gate.id === 'gate-1' || gate.id === 'gate-79' || gate.id === 'gate-100';

    let gWrap: THREE.Group;
    const jCos = Math.cos(yaw);
    const jSin = Math.sin(yaw);
    gateThresholdZones.push({
      cx: gx,
      cz: gz,
      cosY: jCos,
      sinY: jSin,
      halfW: isRoyalTriArch ? 9.6 : gate.isMajor ? 4.4 : 2.6,
      halfD: isRoyalTriArch ? 2.2 : gate.isMajor ? 1.8 : 1.3,
      topY: isRoyalTriArch ? 0.13 : gate.isMajor ? 0.11 : 0.09,
    });

    if (isRoyalTriArch) {
      const royal = buildRoyalHaramPortal(archCtx, gate, plaqueMat);
      gWrap = royal.group;
      gWrap.position.set(gx, 0, gz);
      gWrap.rotation.y = yaw;
      royal.jambOffsets.forEach((j) => {
        gateJambObbs.push({
          cx: gx + j.offX * jCos,
          cz: gz - j.offX * jSin,
          halfW: j.halfW,
          halfD: j.halfD,
          rotY: yaw,
        });
      });
    } else {
      gWrap = new THREE.Group();
      gWrap.position.set(gx, 0, gz);
      gWrap.rotation.y = yaw;

      gatePoolAnchor.position.set(gx, 0, gz);
      gatePoolAnchor.rotation.set(0, yaw, 0);

      const jOffX = gate.isMajor ? 4.4 : 2.6;
      const jHalfW = gate.isMajor ? 0.92 : 0.6;
      const jHalfD = gate.isMajor ? 1.32 : 0.96;
      gateJambObbs.push(
        { cx: gx - jOffX * jCos, cz: gz + jOffX * jSin, halfW: jHalfW, halfD: jHalfD, rotY: yaw },
        { cx: gx + jOffX * jCos, cz: gz - jOffX * jSin, halfW: jHalfW, halfD: jHalfD, rotY: yaw }
      );

      if (gate.isMajor) {
        addPooledGatePart('majPillar', majorPortalPillarGeo, stoneMat, -4.4, 7.8, 0);
        addPooledGatePart('majPillar', majorPortalPillarGeo, stoneMat, 4.4, 7.8, 0);
        addPooledGatePart('majFlankCol', majorFlankColGeo, whiteMarbleMat, -3.45, 5.7, 1.12);
        addPooledGatePart('majFlankCol', majorFlankColGeo, whiteMarbleMat, 3.45, 5.7, 1.12);
        addPooledGatePart('majFlankCap', majorFlankCapGeo, goldMat, -3.45, 11.6, 1.12);
        addPooledGatePart('majFlankCap', majorFlankCapGeo, goldMat, 3.45, 11.6, 1.12);
        addPooledGatePart('majLintel', majorPortalLintelGeo, whiteMarbleMat, 0, 16.0, 0);
        addPooledGatePart('majArch', majorPortalArchGeo, goldMat, 0, 11.2, 1.15);
        addPooledGatePart('majSpandrel', majorSpandrelWallGeo, stoneMat, 0, 9.875, 0);
        addPooledGatePart('majDoorTrim', majorDoorTrimGeo, goldMat, 0, 5.44, 0);
        addPooledGatePart('majLowerFrieze', majorLowerFriezeGeo, whiteMarbleMat, 0, 6.24, 0);
        addPooledGatePart('majTransom', majorTransomGeo, mashrabiyaMat, 0, 10.4, 0);
        addPooledGatePart('majTrim', majorTrimGeo, goldMat, 0, 17.8, 0);
        addPooledGatePart('majCrest', majorCrestStepGeo, stoneMat, 0, 18.55, 0);
        addPooledGatePart('majThresh', majorThresholdGeo, whiteMarbleMat, 0, 0.05, 0);

        const plaqueFront = new THREE.Mesh(majorPlaqueGeo, plaqueMat);
        plaqueFront.position.set(0, 16.0, 1.42);
        const plaqueBack = new THREE.Mesh(majorPlaqueGeo, plaqueMat);
        plaqueBack.position.set(0, 16.0, -1.42);
        plaqueBack.rotation.y = Math.PI;

        addPooledGatePart('majDoor', majorDoorLeafGeo, bronzeMat, -3.2, 2.6, -1.1);
        addPooledGatePart('majDoor', majorDoorLeafGeo, bronzeMat, 3.2, 2.6, -1.1);
        [1.65, 3.75].forEach((by) => {
          addPooledGatePart('majBoss', majorDoorBossGeo, goldMat, -3.2, by, -1.1);
          addPooledGatePart('majBoss', majorDoorBossGeo, goldMat, 3.2, by, -1.1);
        });
        addPooledGatePart('majRing', majorDoorHandleGeo, goldMat, -3.04, 2.2, -1.1, 0, Math.PI / 2, 0);
        addPooledGatePart('majRing', majorDoorHandleGeo, goldMat, 3.04, 2.2, -1.1, 0, Math.PI / 2, 0);
        addPooledGatePart('majBracket', gateBracketGeo, bronzeMat, -4.4, 4.5, 1.3);
        addPooledGatePart('majBracket', gateBracketGeo, bronzeMat, 4.4, 4.5, 1.3);
        addPooledGatePart('gateLamp', gateLampGeo, lampGlowMat, -4.4, 4.85, 1.55);
        addPooledGatePart('gateLamp', gateLampGeo, lampGlowMat, 4.4, 4.85, 1.55);

        gWrap.add(plaqueFront, plaqueBack);
      } else {
        addPooledGatePart('minPillar', minorPortalPillarGeo, stoneMat, -2.6, 6.1, 0);
        addPooledGatePart('minPillar', minorPortalPillarGeo, stoneMat, 2.6, 6.1, 0);
        addPooledGatePart('minFlankCol', minorFlankColGeo, whiteMarbleMat, -1.95, 4.6, 0.78);
        addPooledGatePart('minFlankCol', minorFlankColGeo, whiteMarbleMat, 1.95, 4.6, 0.78);
        addPooledGatePart('minLintel', minorPortalLintelGeo, whiteMarbleMat, 0, 12.6, 0);
        addPooledGatePart('minArch', minorPortalArchGeo, goldMat, 0, 8.8, 0.86);
        addPooledGatePart('minSpandrel', minorSpandrelWallGeo, stoneMat, 0, 8.225, 0);
        addPooledGatePart('minDoorTrim', minorDoorTrimGeo, goldMat, 0, 5.07, 0);
        addPooledGatePart('minLowerFrieze', minorLowerFriezeGeo, whiteMarbleMat, 0, 5.68, 0);
        addPooledGatePart('minTransom', minorTransomGeo, mashrabiyaMat, 0, 8.65, 0);
        addPooledGatePart('minBadge', minorGoldBadgeGeo, goldMat, 0, 11.4, 0);
        addPooledGatePart('minCrest', minorGoldCrestGeo, goldMat, 0, 13.98, 0);
        addPooledGatePart('minThresh', minorThresholdGeo, whiteMarbleMat, 0, 0.04, 0);

        const plaqueFront = new THREE.Mesh(minorPlaqueGeo, plaqueMat);
        plaqueFront.position.set(0, 12.65, 1.06);
        const plaqueBack = new THREE.Mesh(minorPlaqueGeo, plaqueMat);
        plaqueBack.position.set(0, 12.65, -1.06);
        plaqueBack.rotation.y = Math.PI;

        addPooledGatePart('minDoor', minorDoorLeafGeo, bronzeMat, -1.85, 2.425, -0.7);
        addPooledGatePart('minDoor', minorDoorLeafGeo, bronzeMat, 1.85, 2.425, -0.7);
        addPooledGatePart('gateLamp', gateLampGeo, lampGlowMat, -2.6, 3.9, 1.02, 0, 0, 0, 0.75);
        addPooledGatePart('gateLamp', gateLampGeo, lampGlowMat, 2.6, 3.9, 1.02, 0, 0, 0, 0.75);

        gWrap.add(plaqueFront, plaqueBack);
        if (gate.direction === 'expansion') {
          addPooledGatePart('minExpTopWall', minorExpTopWallGeo, stoneMat, 0, 14.55, 0);
        }
      }
    }

    const hitbox = new THREE.Mesh(hitboxGeo, gateHitboxMat);
    hitbox.position.set(0, 7.5, 0);
    hitbox.layers.set(1);
    hitbox.userData.gateId = gate.id;
    gWrap.add(hitbox);
    gateHitboxes.push(hitbox);

    gatesGroup.add(gWrap);
  });

  gateInstBatches.forEach(({ geo, mat, matrices }) => {
    makeStaticInst(geo, mat, matrices, gatesGroup);
  });

  // =========================================================================
  // 8B. OUTER PLAZA DRINKING FOUNTAINS & BATCHED ZAMZAM COLMAN / FOUNTAIN RENDERING
  // =========================================================================
  colmanRacks.push(
    { x: -24, z: 71, rotY: 0, barrels: 4 },
    { x: 14, z: 68, rotY: 0, barrels: 4 },
    { x: -86, z: 12, rotY: -Math.PI / 2, barrels: 4 },
    { x: -16, z: -124, rotY: Math.PI, barrels: 4 }
  );
  drinkingFountains.push(
    { x: 4, z: 71, rotY: 0, taps: 4 },
    { x: -86, z: 36, rotY: -Math.PI / 2, taps: 4 },
    { x: 96, z: 12, rotY: Math.PI / 2, taps: 4 },
    { x: 16, z: -124, rotY: Math.PI, taps: 4 },
    { x: 58, z: 86, rotY: 0, taps: 4 },
    { x: 58, z: -86, rotY: Math.PI, taps: 4 }
  );

  const totalBarrels = colmanRacks.reduce((sum, r) => sum + r.barrels, 0);
  if (colmanRacks.length > 0 && totalBarrels > 0) {
    const rackBaseGeo = track(new THREE.BoxGeometry(2.1, 0.34, 0.56));
    const rackTrayGeo = track(new THREE.BoxGeometry(2.02, 0.06, 0.24));
    const rackSignPostGeo = track(new THREE.CylinderGeometry(0.025, 0.025, 1.38, 6));
    const rackSignGeo = track(new THREE.BoxGeometry(1.75, 0.42, 0.05));
    const colmanBodyGeo = track(new THREE.CylinderGeometry(0.165, 0.165, 0.68, 12));
    const colmanLidGeo = track(new THREE.CylinderGeometry(0.172, 0.172, 0.09, 12));
    const colmanBandGeo = track(new THREE.CylinderGeometry(0.169, 0.169, 0.07, 12));
    const colmanSpoutGeo = track(new THREE.BoxGeometry(0.04, 0.05, 0.11));

    const rackBaseInst = track(new THREE.InstancedMesh(rackBaseGeo, whiteMarbleMat, colmanRacks.length));
    const rackTrayInst = track(new THREE.InstancedMesh(rackTrayGeo, chromeMat, colmanRacks.length));
    const rackPostInst = track(new THREE.InstancedMesh(rackSignPostGeo, chromeMat, colmanRacks.length * 2));
    const rackSignInst = track(new THREE.InstancedMesh(rackSignGeo, zamzamSignMat, colmanRacks.length));

    const barrelBodyInst = track(new THREE.InstancedMesh(colmanBodyGeo, coolerBeigeMat, totalBarrels));
    const barrelLidInst = track(new THREE.InstancedMesh(colmanLidGeo, coolerLidMat, totalBarrels));
    const barrelBandInst = track(new THREE.InstancedMesh(colmanBandGeo, goldMat, totalBarrels));
    const barrelSpoutInst = track(new THREE.InstancedMesh(colmanSpoutGeo, coolBlueTapMat, totalBarrels));

    let bIdx = 0;
    colmanRacks.forEach((rack, rIdx) => {
      const cosR = Math.cos(rack.rotY);
      const sinR = Math.sin(rack.rotY);
      const inMasa = rack.x >= masaX - 14.2 && rack.x <= masaX + 14.2 && Math.abs(rack.z) < 82;
      const baseRaise = inMasa ? getMasaFloorSlabY(rack.z) - MASA_BASE_FLOOR_Y : 0;

      _dummy.position.set(rack.x, 0.17 + baseRaise, rack.z);
      _dummy.rotation.set(0, rack.rotY, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      rackBaseInst.setMatrixAt(rIdx, _dummy.matrix);

      _dummy.position.set(rack.x + sinR * 0.22, 0.37 + baseRaise, rack.z + cosR * 0.22);
      _dummy.updateMatrix();
      rackTrayInst.setMatrixAt(rIdx, _dummy.matrix);

      [-0.86, 0.86].forEach((ox, pSide) => {
        _dummy.position.set(
          rack.x + cosR * ox - sinR * 0.18,
          0.92 + baseRaise,
          rack.z - sinR * ox - cosR * 0.18
        );
        _dummy.updateMatrix();
        rackPostInst.setMatrixAt(rIdx * 2 + pSide, _dummy.matrix);
      });
      _dummy.position.set(rack.x - sinR * 0.16, 1.48 + baseRaise, rack.z - cosR * 0.16);
      _dummy.updateMatrix();
      rackSignInst.setMatrixAt(rIdx, _dummy.matrix);

      const span = (rack.barrels - 1) * 0.46;
      for (let b = 0; b < rack.barrels; b++) {
        const ox = -span / 2 + b * 0.46;
        const bx = rack.x + cosR * ox - sinR * 0.04;
        const bz = rack.z - sinR * ox - cosR * 0.04;

        _dummy.position.set(bx, 0.72 + baseRaise, bz);
        _dummy.rotation.set(0, rack.rotY, 0);
        _dummy.updateMatrix();
        barrelBodyInst.setMatrixAt(bIdx, _dummy.matrix);

        _dummy.position.set(bx, 1.09 + baseRaise, bz);
        _dummy.updateMatrix();
        barrelLidInst.setMatrixAt(bIdx, _dummy.matrix);

        _dummy.position.set(bx, 0.84 + baseRaise, bz);
        _dummy.updateMatrix();
        barrelBandInst.setMatrixAt(bIdx, _dummy.matrix);

        _dummy.position.set(bx + sinR * 0.19, 0.56 + baseRaise, bz + cosR * 0.19);
        _dummy.updateMatrix();
        barrelSpoutInst.setMatrixAt(bIdx, _dummy.matrix);
        bIdx++;
      }
    });
    [
      rackBaseInst,
      rackTrayInst,
      rackPostInst,
      rackSignInst,
      barrelBodyInst,
      barrelLidInst,
      barrelBandInst,
      barrelSpoutInst,
    ].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      root.add(inst);
    });
  }

  const totalTaps = drinkingFountains.reduce((sum, f) => sum + f.taps, 0);
  if (drinkingFountains.length > 0 && totalTaps > 0) {
    const fPedestalGeo = track(new THREE.BoxGeometry(2.25, 0.78, 0.58));
    const fBasinGeo = track(new THREE.BoxGeometry(2.04, 0.1, 0.36));
    const fSplashGeo = track(new THREE.BoxGeometry(2.18, 0.72, 0.12));
    const fSignGeo = track(new THREE.BoxGeometry(1.78, 0.4, 0.06));
    const fTapStemGeo = track(new THREE.CylinderGeometry(0.025, 0.032, 0.24, 8));
    const fTapNozzleGeo = track(new THREE.BoxGeometry(0.035, 0.04, 0.15));
    const fTapCapGeo = track(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 8));

    const fPedInst = track(new THREE.InstancedMesh(fPedestalGeo, whiteMarbleMat, drinkingFountains.length));
    const fBasinInst = track(new THREE.InstancedMesh(fBasinGeo, chromeMat, drinkingFountains.length));
    const fSplashInst = track(new THREE.InstancedMesh(fSplashGeo, darkGreenMarbleMat, drinkingFountains.length));
    const fSignInst = track(new THREE.InstancedMesh(fSignGeo, zamzamSignMat, drinkingFountains.length));

    const fTapStemInst = track(new THREE.InstancedMesh(fTapStemGeo, chromeMat, totalTaps));
    const fTapNozzleInst = track(new THREE.InstancedMesh(fTapNozzleGeo, chromeMat, totalTaps));
    const fTapCapInst = track(new THREE.InstancedMesh(fTapCapGeo, goldMat, totalTaps));

    let tIdx = 0;
    drinkingFountains.forEach((f, fIdx) => {
      const cosR = Math.cos(f.rotY);
      const sinR = Math.sin(f.rotY);
      const inMasa = f.x >= masaX - 14.2 && f.x <= masaX + 14.2 && Math.abs(f.z) < 82;
      const baseRaise = inMasa ? getMasaFloorSlabY(f.z) - MASA_BASE_FLOOR_Y : 0;

      _dummy.position.set(f.x, 0.39 + baseRaise, f.z);
      _dummy.rotation.set(0, f.rotY, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      fPedInst.setMatrixAt(fIdx, _dummy.matrix);

      _dummy.position.set(f.x + sinR * 0.06, 0.81 + baseRaise, f.z + cosR * 0.06);
      _dummy.updateMatrix();
      fBasinInst.setMatrixAt(fIdx, _dummy.matrix);

      _dummy.position.set(f.x - sinR * 0.22, 1.14 + baseRaise, f.z - cosR * 0.22);
      _dummy.updateMatrix();
      fSplashInst.setMatrixAt(fIdx, _dummy.matrix);

      _dummy.position.set(f.x - sinR * 0.16, 1.32 + baseRaise, f.z - cosR * 0.16);
      _dummy.updateMatrix();
      fSignInst.setMatrixAt(fIdx, _dummy.matrix);

      const span = (f.taps - 1) * 0.48;
      for (let t = 0; t < f.taps; t++) {
        const ox = -span / 2 + t * 0.48;
        const tx = f.x + cosR * ox - sinR * 0.12;
        const tz = f.z - sinR * ox - cosR * 0.12;

        _dummy.position.set(tx, 0.96 + baseRaise, tz);
        _dummy.rotation.set(0, f.rotY, 0);
        _dummy.updateMatrix();
        fTapStemInst.setMatrixAt(tIdx, _dummy.matrix);

        _dummy.position.set(tx + sinR * 0.07, 1.07 + baseRaise, tz + cosR * 0.07);
        _dummy.updateMatrix();
        fTapNozzleInst.setMatrixAt(tIdx, _dummy.matrix);

        _dummy.position.set(tx, 1.11 + baseRaise, tz);
        _dummy.updateMatrix();
        fTapCapInst.setMatrixAt(tIdx, _dummy.matrix);
        tIdx++;
      }
    });
    [fPedInst, fBasinInst, fSplashInst, fSignInst, fTapStemInst, fTapNozzleInst, fTapCapInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      root.add(inst);
    });
  }

  // Glowing Selection Ring
  const gateHighlightRing = new THREE.Mesh(
    track(new THREE.RingGeometry(4.4, 5.6, 28)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    )
  );
  gateHighlightRing.rotation.x = -Math.PI / 2;
  gateHighlightRing.position.y = 0.02;
  gateHighlightRing.renderOrder = 2;
  gateHighlightRing.visible = false;
  root.add(gateHighlightRing);

  ctx.layout.centralColStations.push(...centralColStations);
  ctx.layout.expColCoords.push(...expColCoords);
  ctx.layout.minaretPlacements.push(...minaretPlacements);
  ctx.layout.gateHitboxes.push(...gateHitboxes);
  ctx.layout.gateJambObbs.push(...gateJambObbs);
  ctx.layout.gateThresholdZones.push(...gateThresholdZones);

  ctx.objs.masaGroup = masaGroup;
  ctx.objs.expGroup = expGroup;
  ctx.objs.minaretsGroup = minaretsGroup;
  ctx.objs.gatesGroup = gatesGroup;
  ctx.objs.gateHighlightRing = gateHighlightRing;
}
