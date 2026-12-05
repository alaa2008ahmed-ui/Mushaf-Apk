import * as THREE from 'three';
import { HARAM_DIMENSIONS } from '../../../data/worshipAndHistory/masjidHaram3DData';
import { createSaudiRibbedDome } from '../masjidHaramArchitecture';
import { getMasaFloorSlabY } from './typesAndPaths';
import type { HaramSceneContext } from './materialsAndContext';
import { buildMaqamIbrahimModel } from './maqamIbrahimBuilder';
import { StaticMergeAccumulator } from '../threePerformanceOptimizer';

export function buildArchitectureCore(ctx: HaramSceneContext): void {
  const {
    root,
    track,
    isSoftwareGl: _isSoftwareGl,
    dummy: _dummy,
    textures: { kiswahPlainTex, kiswahSitaraTex, kaabaRoofTex },
    mats: {
      matafMat,
      plazaMat,
      carpetMat,
      stoneMat,
      warmGraniteMat,
      darkMarbleMat,
      whiteMarbleMat,
      bronzeMat,
      mashrabiyaMat,
      goldMat,
      darkGreenMarbleMat,
      emissiveGoldMat,
      lampGlowMat,
      domeMat,
      canopyMat,
      roofMatStandard,
      roofMatAccent,
    },
    archCtx,
    createPointedArchBayGeometry,
    buildArchedSaudiWall,
    roof: { lowerRoofMeshes, upperRoofMeshes, roofMeshes },
    layout: { colmanRacks, drinkingFountains, isNearGateAngle },
  } = ctx;

  // =========================================================================
  // 1. ARCHITECTURAL OUTER PLAZA PODIUM & COURTYARD DETAILS (NO EXTERNAL PYRAMIDS)
  // =========================================================================
  const exteriorGroup = new THREE.Group();
  root.add(exteriorGroup);

  const applyMatafWorldBoxUvs = (
    geo: THREE.BoxGeometry,
    offsetX: number,
    offsetY: number,
    offsetZ: number
  ) => {
    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    const uv = geo.getAttribute('uv');
    if (!pos || !norm || !uv) return;
    const refSpan = (HARAM_DIMENSIONS.matafOuterRadius + 1) * 2; // 86m matches matafFloor CircleGeometry diameter
    for (let i = 0; i < uv.count; i++) {
      const px = pos.getX(i) + offsetX;
      const py = pos.getY(i) + offsetY;
      const pz = pos.getZ(i) + offsetZ;
      if (Math.abs(norm.getY(i)) > 0.5) {
        uv.setXY(i, px / refSpan, -pz / refSpan);
      } else if (Math.abs(norm.getX(i)) > 0.5) {
        uv.setXY(i, pz / refSpan, py / refSpan);
      } else {
        uv.setXY(i, px / refSpan, py / refSpan);
      }
    }
    uv.needsUpdate = true;
  };

  // Outer Marble Plaza Platform (clean architectural plinth extended north for 3rd Expansion)
  const plazaGeo = track(new THREE.BoxGeometry(238, 0.5, 314));
  applyMatafWorldBoxUvs(plazaGeo, 6, -0.25, -27);
  const plazaMesh = new THREE.Mesh(plazaGeo, plazaMat);
  plazaMesh.position.set(6, -0.25, -27);
  exteriorGroup.add(plazaMesh);

  // Stepped Granite & White Marble Base Podium Skirt
  const plinthUpper = new THREE.Mesh(
    track(new THREE.BoxGeometry(241, 0.9, 317)),
    whiteMarbleMat
  );
  plinthUpper.position.set(6, -0.95, -27);
  exteriorGroup.add(plinthUpper);

  const plinthLower = new THREE.Mesh(
    track(new THREE.BoxGeometry(246, 1.4, 322)),
    darkMarbleMat
  );
  plinthLower.position.set(6, -2.1, -27);
  exteriorGroup.add(plinthLower);

  // Perimeter Plaza Balustrade Walls (segmented around plaza borders with entrance staircases)
  const plazaMinX = -113;
  const plazaMaxX = 125;
  const plazaMinZ = -184;
  const plazaMaxZ = 130;

  const plazaBorderMerge = new StaticMergeAccumulator();
  const addPlazaWallRail = (x1: number, z1: number, x2: number, z2: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    if (len < 1) return;
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const ang = Math.atan2(x2 - x1, z2 - z1);
    plazaBorderMerge.addBox(stoneMat, 0.9, 1.15, len, cx, 0.57, cz, 0, ang, 0);
    plazaBorderMerge.addBox(whiteMarbleMat, 1.15, 0.22, len + 0.2, cx, 1.22, cz, 0, ang, 0);
  };

  // South Plaza Border with wide central staircase opening
  addPlazaWallRail(plazaMinX, plazaMaxZ, -22, plazaMaxZ);
  addPlazaWallRail(22, plazaMaxZ, plazaMaxX, plazaMaxZ);
  // North Plaza Border with central opening
  addPlazaWallRail(plazaMinX, plazaMinZ, -24, plazaMinZ);
  addPlazaWallRail(24, plazaMinZ, plazaMaxX, plazaMinZ);
  // West Plaza Border with central opening
  addPlazaWallRail(plazaMinX, plazaMinZ, plazaMinX, -8);
  addPlazaWallRail(plazaMinX, 44, plazaMinX, plazaMaxZ);
  // East Plaza Border with central opening
  addPlazaWallRail(plazaMaxX, plazaMinZ, plazaMaxX, -20);
  addPlazaWallRail(plazaMaxX, 20, plazaMaxX, plazaMaxZ);

  // Plaza Access Staircases at the 4 main outer approaches
  const addPlazaStairs = (cx: number, cz: number, rotY: number, width: number) => {
    const sinR = Math.sin(rotY);
    const cosR = Math.cos(rotY);
    for (let s = 0; s < 4; s++) {
      const lz = s * 1.15;
      plazaBorderMerge.addBox(
        s % 2 === 0 ? whiteMarbleMat : stoneMat,
        width,
        0.42,
        1.2,
        cx + sinR * lz,
        -0.22 - s * 0.42,
        cz + cosR * lz,
        0,
        rotY,
        0
      );
    }
  };
  addPlazaStairs(0, plazaMaxZ + 0.6, 0, 44);
  addPlazaStairs(0, plazaMinZ - 0.6, Math.PI, 48);
  addPlazaStairs(plazaMinX - 0.6, 18, -Math.PI / 2, 52);
  addPlazaStairs(plazaMaxX + 0.6, 0, Math.PI / 2, 40);
  plazaBorderMerge.buildIntoGroup(exteriorGroup, track);

  // Detailed Makkah Courtyard Shading Umbrellas (positioned clear of bridges & Tahallul zones)
  const umbrellaPositions: Array<[number, number]> = [
    // South Plaza
    [-46, 84], [-26, 84], [24, 84], [46, 84],
    [-46, 106], [46, 106],
    // West Plaza
    [-86, -24], [-86, 4], [-86, 42],
    // East Plaza
    [104, -36], [104, 0], [104, 36],
    // North Forecourt & Outer Gate 100 Plaza
    [36, -114], [-46, -167], [-18, -167], [18, -167], [46, -167],
  ];
  const umbBaseGeo = track(new THREE.CylinderGeometry(1.15, 1.4, 1.2, 8));
  const umbMastGeo = track(new THREE.CylinderGeometry(0.32, 0.42, 10.6, 8));
  const umbCanopyGeo = track(new THREE.ConeGeometry(6.4, 1.6, 4, 1, true));
  const umbCapGeo = track(new THREE.ConeGeometry(0.65, 1.1, 4));

  const umbBaseInst = track(new THREE.InstancedMesh(umbBaseGeo, whiteMarbleMat, umbrellaPositions.length));
  const umbMastInst = track(new THREE.InstancedMesh(umbMastGeo, stoneMat, umbrellaPositions.length));
  const umbCanopyInst = track(new THREE.InstancedMesh(umbCanopyGeo, canopyMat, umbrellaPositions.length));
  const umbCapInst = track(new THREE.InstancedMesh(umbCapGeo, goldMat, umbrellaPositions.length));

  umbrellaPositions.forEach(([x, z], idx) => {
    _dummy.position.set(x, 0.6, z);
    _dummy.rotation.set(0, Math.PI / 4, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    umbBaseInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(x, 5.8, z);
    _dummy.rotation.set(0, 0, 0);
    _dummy.updateMatrix();
    umbMastInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(x, 11.4, z);
    _dummy.rotation.set(0, Math.PI / 4, 0);
    _dummy.updateMatrix();
    umbCanopyInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(x, 12.6, z);
    _dummy.rotation.set(0, Math.PI / 4, 0);
    _dummy.updateMatrix();
    umbCapInst.setMatrixAt(idx, _dummy.matrix);
  });
  [umbBaseInst, umbMastInst, umbCanopyInst, umbCapInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    exteriorGroup.add(inst);
  });

  // Exterior Plaza Candelabra Lamp Columns (InstancedMesh)
  const plazaLampCoords: Array<[number, number]> = [
    [-68, 92], [-14, 108], [14, 108], [68, 92],
    [-96, -54], [-96, -12], [-96, 28], [-96, 68],
    [112, -56], [112, -18], [112, 18], [112, 56],
    [-68, -166], [-32, -166], [32, -166], [68, -166],
    [-46, -124], [46, -124],
  ];
  const lampPoleGeo = track(new THREE.CylinderGeometry(0.16, 0.26, 7.6, 8));
  const lampHeadGeo = track(new THREE.SphereGeometry(0.58, 10, 8));
  const lampPoleInst = track(new THREE.InstancedMesh(lampPoleGeo, bronzeMat, plazaLampCoords.length));
  const lampHeadInst = track(new THREE.InstancedMesh(lampHeadGeo, lampGlowMat, plazaLampCoords.length));
  plazaLampCoords.forEach(([lx, lz], idx) => {
    _dummy.position.set(lx, 3.8, lz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    lampPoleInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(lx, 7.9, lz);
    _dummy.updateMatrix();
    lampHeadInst.setMatrixAt(idx, _dummy.matrix);
  });
  lampPoleInst.instanceMatrix.needsUpdate = true;
  lampHeadInst.instanceMatrix.needsUpdate = true;
  lampPoleInst.computeBoundingSphere();
  lampHeadInst.computeBoundingSphere();
  exteriorGroup.add(lampPoleInst, lampHeadInst);

  // Exterior Escalator & Ablution Pavilions (adds architectural realism to outer plazas)
  const addEscalatorPavilion = (px: number, pz: number, rotY = 0) => {
    const pav = new THREE.Group();
    pav.position.set(px, 0, pz);
    pav.rotation.y = rotY;
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(10, 0.8, 6.5)), whiteMarbleMat);
    base.position.y = 0.4;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(9.2, 3.6, 5.6)), stoneMat);
    body.position.y = 2.6;
    const archWin = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 2.4, 5.8)), mashrabiyaMat);
    archWin.position.y = 2.6;
    const roof = new THREE.Mesh(track(new THREE.BoxGeometry(10.6, 0.55, 7.0)), goldMat);
    roof.position.y = 4.65;
    pav.add(base, body, archWin, roof);
    exteriorGroup.add(pav);
  };
  addEscalatorPavilion(-74, 68, Math.PI / 5);
  addEscalatorPavilion(91, 82, -Math.PI / 6);
  addEscalatorPavilion(-94, -64, Math.PI / 2);
  addEscalatorPavilion(96, -94, Math.PI / 2);

  // =========================================================================
  // 2. KAABA COMPOSITE HERO MODEL (CENTER [0,0,0] — HIGH REALISM REDESIGN)
  // =========================================================================
  const kaabaGroup = new THREE.Group();
  root.add(kaabaGroup);

  const { kaabaWidth: kw, kaabaDepth: kd, kaabaHeight: kh } = HARAM_DIMENSIONS;

  // (a) Multi-tier Chamfered Shadharwan Marble Plinth + Dark Marble Collar + Brass Tie-Rings
  const shadharwanLower = new THREE.Mesh(
    track(new THREE.BoxGeometry(kw + 0.96, 0.24, kd + 0.96)),
    whiteMarbleMat
  );
  shadharwanLower.position.set(0, 0.12, 0);

  const shadharwanUpper = new THREE.Mesh(
    track(new THREE.BoxGeometry(kw + 0.72, 0.26, kd + 0.72)),
    whiteMarbleMat
  );
  shadharwanUpper.position.set(0, 0.36, 0);

  const shadharwanTrim = new THREE.Mesh(
    track(new THREE.BoxGeometry(kw + 0.76, 0.08, kd + 0.76)),
    whiteMarbleMat
  );
  shadharwanTrim.position.set(0, 0.51, 0);
  kaabaGroup.add(shadharwanLower, shadharwanUpper, shadharwanTrim);

  // Al-Multazam marble slab inlay on East Shadharwan between Bab al-Kaaba & Black Stone
  const multazamSlab = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.42, 0.06, 1.95)),
    darkGreenMarbleMat
  );
  multazamSlab.position.set(kw / 2 + 0.26, 0.53, 2.35);
  kaabaGroup.add(multazamSlab);

  // Brass Kiswah Tie-Rings (Halqat al-Shadharwan) arrayed along all 4 sides via InstancedMesh
  const tieRingGeo = track(new THREE.TorusGeometry(0.11, 0.028, 6, 14));
  const tiePlateGeo = track(new THREE.BoxGeometry(0.16, 0.16, 0.06));
  const tieRingCoords: Array<[number, number, number, number]> = [];
  // South & North (outside Hatim ends)
  for (let i = -2; i <= 2; i++) {
    tieRingCoords.push([i * 1.12, 0.42, kd / 2 + 0.42, 0]);
    if (Math.abs(i) === 2) {
      tieRingCoords.push([i * 1.32, 0.42, -kd / 2 - 0.42, Math.PI]);
    }
  }
  // East & West
  for (let i = -2; i <= 2; i++) {
    tieRingCoords.push([kw / 2 + 0.42, 0.42, i * 1.25, Math.PI / 2]);
    tieRingCoords.push([-kw / 2 - 0.42, 0.42, i * 1.25, -Math.PI / 2]);
  }
  const tieRingInst = track(new THREE.InstancedMesh(tieRingGeo, goldMat, tieRingCoords.length));
  const tiePlateInst = track(new THREE.InstancedMesh(tiePlateGeo, bronzeMat, tieRingCoords.length));
  tieRingCoords.forEach(([tx, ty, tz, ry], idx) => {
    _dummy.position.set(tx, ty, tz);
    _dummy.rotation.set(0.25, ry, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    tieRingInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(tx - Math.sin(ry) * 0.04, ty + 0.05, tz - Math.cos(ry) * 0.04);
    _dummy.rotation.set(0, ry, 0);
    _dummy.updateMatrix();
    tiePlateInst.setMatrixAt(idx, _dummy.matrix);
  });
  tieRingInst.instanceMatrix.needsUpdate = true;
  tiePlateInst.instanceMatrix.needsUpdate = true;
  tieRingInst.computeBoundingSphere();
  tiePlateInst.computeBoundingSphere();
  kaabaGroup.add(tieRingInst, tiePlateInst);

  // (b) Kaaba main body with 6-material array (+X East has Sitara curtain, +Y has detailed roof pavers)
  const kiswahPlainMat = track(
    new THREE.MeshStandardMaterial({
      map: kiswahPlainTex,
      roughness: 0.74,
      metalness: 0.09,
    })
  );
  const kiswahEastMat = track(
    new THREE.MeshStandardMaterial({
      map: kiswahSitaraTex,
      roughness: 0.68,
      metalness: 0.16,
    })
  );
  const kaabaRoofMat = track(
    new THREE.MeshStandardMaterial({
      map: kaabaRoofTex,
      roughness: 0.46,
      metalness: 0.05,
    })
  );
  const kaabaBodyGeo = track(new THREE.BoxGeometry(kw, kh, kd));
  const kaabaMesh = new THREE.Mesh(kaabaBodyGeo, [
    kiswahEastMat,
    kiswahPlainMat,
    kaabaRoofMat,
    kaabaRoofMat,
    kiswahPlainMat,
    kiswahPlainMat,
  ]);
  kaabaMesh.position.set(0, kh / 2 + 0.35, 0);
  kaabaGroup.add(kaabaMesh);

  // (c) Multi-band 3D Golden Hizam Belt Relief & Corner Seam Trim
  const hizamCenterY = kh * 0.72 + 0.35;
  const hizamUpperRail = new THREE.Mesh(
    track(new THREE.BoxGeometry(kw + 0.12, 0.11, kd + 0.12)),
    emissiveGoldMat
  );
  hizamUpperRail.position.set(0, hizamCenterY + 0.36, 0);
  const hizamLowerRail = new THREE.Mesh(
    track(new THREE.BoxGeometry(kw + 0.12, 0.11, kd + 0.12)),
    emissiveGoldMat
  );
  hizamLowerRail.position.set(0, hizamCenterY - 0.36, 0);
  const hizamBaseBorder = new THREE.Mesh(
    track(new THREE.BoxGeometry(kw + 0.08, 0.09, kd + 0.08)),
    goldMat
  );
  hizamBaseBorder.position.set(0, 0.66, 0);
  kaabaGroup.add(hizamUpperRail, hizamLowerRail, hizamBaseBorder);

  // Subtle vertical golden Kiswah corner trims on Iraqi (+X, -Z) & Shami (-X, -Z) corners
  const cornerSeamGeo = track(new THREE.BoxGeometry(0.14, kh - 0.2, 0.14));
  [
    [kw / 2 + 0.01, kh / 2 + 0.35, -kd / 2 - 0.01],
    [-kw / 2 - 0.01, kh / 2 + 0.35, -kd / 2 - 0.01],
  ].forEach(([cx, cy, cz]) => {
    const seam = new THREE.Mesh(cornerSeamGeo, bronzeMat);
    seam.position.set(cx, cy, cz);
    kaabaGroup.add(seam);
  });

  // (d) Stepped Roof Parapet Rim, Bab al-Tawbah Roof Hatch & Ornate Mizab Al-Rahmah
  const parapetGeo = track(new THREE.BoxGeometry(kw + 0.26, 0.38, kd + 0.26));
  const parapet = new THREE.Mesh(parapetGeo, darkMarbleMat);
  parapet.position.set(0, kh + 0.35, 0);
  const parapetCap = new THREE.Mesh(
    track(new THREE.BoxGeometry(kw + 0.32, 0.12, kd + 0.32)),
    whiteMarbleMat
  );
  parapetCap.position.set(0, kh + 0.56, 0);
  // Raised Bab al-Tawbah roof hatch shelter on Kaaba rooftop
  const roofHatch = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.45, 0.65, 1.85)),
    whiteMarbleMat
  );
  roofHatch.position.set(1.2, kh + 0.68, -1.4);
  const roofHatchTop = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.55, 0.12, 1.95)),
    goldMat
  );
  roofHatchTop.position.set(1.2, kh + 1.04, -1.4);
  kaabaGroup.add(parapet, parapetCap, roofHatch, roofHatchTop);

  // (e) Black Stone (Al-Hajar Al-Aswad) compact sculpted silver bezel recessed into corner (+X, +Z)
  const silverMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdce1e8,
      roughness: 0.16,
      metalness: 0.95,
    })
  );
  const blackStoneGroup = new THREE.Group();
  blackStoneGroup.position.set(kw / 2 + 0.01, 1.48, kd / 2 + 0.01);
  blackStoneGroup.rotation.y = Math.PI / 4;
  const blackStoneBezel = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.11, 0.034, 10, 20)),
    silverMat
  );
  blackStoneBezel.scale.set(0.84, 1.15, 0.72);
  blackStoneBezel.position.z = 0.01;
  const blackStoneBacking = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.132, 0.145, 0.16, 16)),
    silverMat
  );
  blackStoneBacking.rotation.x = Math.PI / 2;
  blackStoneBacking.scale.set(0.84, 1.0, 1.15);
  blackStoneBacking.position.z = -0.072;
  const blackStoneCore = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.082, 12, 12)),
    darkMarbleMat
  );
  blackStoneCore.scale.set(0.78, 1.05, 0.25);
  blackStoneCore.position.z = 0.006;
  blackStoneGroup.add(blackStoneBacking, blackStoneBezel, blackStoneCore);
  kaabaGroup.add(blackStoneGroup);

  // (f) Yemeni Corner ornate gold-bronze vertical casing (-X, +Z)
  const yemeniCornerGroup = new THREE.Group();
  yemeniCornerGroup.position.set(-kw / 2 - 0.02, 0, kd / 2 + 0.02);
  const yemeniCorner = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.3, 2.55, 0.3)),
    goldMat
  );
  yemeniCorner.position.y = 1.65;
  const yemeniCollar = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.36, 0.16, 0.36)),
    bronzeMat
  );
  yemeniCollar.position.y = 2.95;
  yemeniCornerGroup.add(yemeniCorner, yemeniCollar);
  kaabaGroup.add(yemeniCornerGroup);

  // (g) Hijr Ismail / Al-Hatim (curved semicircular marble wall + dark-green marble coping + inner pavement + bollards + 3 ornate lanterns)
  const hatimShape = new THREE.Shape();
  const hatimOuterR = 4.65;
  const hatimInnerR = 3.9;
  hatimShape.absarc(0, 0, hatimOuterR, 0, Math.PI, false);
  hatimShape.lineTo(-hatimInnerR, 0);
  hatimShape.absarc(0, 0, hatimInnerR, Math.PI, 0, true);
  hatimShape.closePath();

  const hatimGeo = track(
    new THREE.ExtrudeGeometry(hatimShape, {
      depth: 1.24,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    })
  );
  hatimGeo.rotateX(Math.PI / 2);
  const hatimWall = new THREE.Mesh(hatimGeo, whiteMarbleMat);
  hatimWall.position.set(0, 1.26, -kd / 2 - 0.85);
  hatimWall.rotation.y = Math.PI;
  kaabaGroup.add(hatimWall);

  // Dark green/black bevelled marble coping crowning Al-Hatim wall
  const hatimCopingGeo = track(
    new THREE.ExtrudeGeometry(hatimShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.03,
      bevelSegments: 1,
    })
  );
  hatimCopingGeo.rotateX(Math.PI / 2);
  const hatimCoping = new THREE.Mesh(hatimCopingGeo, whiteMarbleMat);
  hatimCoping.position.set(0, 1.38, -kd / 2 - 0.85);
  hatimCoping.rotation.y = Math.PI;
  kaabaGroup.add(hatimCoping);

  // Inner Hijr Ismail Marble Pavement + golden accent border ring
  const hatimFloor = new THREE.Mesh(
    track(new THREE.CircleGeometry(hatimInnerR, 24, 0, Math.PI)),
    whiteMarbleMat
  );
  hatimFloor.rotation.x = -Math.PI / 2;
  hatimFloor.position.set(0, 0.12, -kd / 2 - 0.85);
  const hatimBorderRing = new THREE.Mesh(
    track(new THREE.RingGeometry(hatimInnerR - 0.35, hatimInnerR - 0.12, 24, 1, 0, Math.PI)),
    darkMarbleMat
  );
  hatimBorderRing.rotation.x = -Math.PI / 2;
  hatimBorderRing.position.set(0, 0.135, -kd / 2 - 0.85);
  kaabaGroup.add(hatimFloor, hatimBorderRing);

  // 3 Tall Ornate Mamluk/Ottoman Golden Lanterns crowning Al-Hatim
  const hatimLanternBaseGeo = track(new THREE.CylinderGeometry(0.28, 0.36, 0.38, 8));
  const hatimLanternGeo = track(new THREE.CylinderGeometry(0.15, 0.22, 1.75, 10));
  const hatimOrbGeo = track(new THREE.CylinderGeometry(0.24, 0.18, 0.48, 8));
  const hatimCapGeo = track(new THREE.ConeGeometry(0.26, 0.34, 8));
  [
    [-4.28, -kd / 2 - 0.85],
    [4.28, -kd / 2 - 0.85],
    [0, -kd / 2 - 5.14],
  ].forEach(([lx, lz]) => {
    const lBase = new THREE.Mesh(hatimLanternBaseGeo, whiteMarbleMat);
    lBase.position.set(lx, 0.2, lz);
    const lantern = new THREE.Mesh(hatimLanternGeo, goldMat);
    lantern.position.set(lx, 1.15, lz);
    const orb = new THREE.Mesh(hatimOrbGeo, lampGlowMat);
    orb.position.set(lx, 2.24, lz);
    const lCap = new THREE.Mesh(hatimCapGeo, goldMat);
    lCap.position.set(lx, 2.65, lz);
    kaabaGroup.add(lBase, lantern, orb, lCap);
  });

  // =========================================================================
  // 3. MAQAM IBRAHIM, ZAMZAM STATIONS & MATAF DETAILS
  // =========================================================================
  buildMaqamIbrahimModel(ctx);

  // Imam Prayer Niche & Minbar near South Mataf Edge + Imam Prayer Carpet
  const mihrabGroup = new THREE.Group();
  mihrabGroup.position.set(0, 0, 41.2);
  const mihrabArch = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 3.4, 0.8)), whiteMarbleMat);
  mihrabArch.position.y = 1.7;
  const mihrabInlay = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 2.4, 0.9)), goldMat);
  mihrabInlay.position.y = 1.4;
  const minbarBase = new THREE.Mesh(track(new THREE.BoxGeometry(1.3, 2.6, 2.2)), bronzeMat);
  minbarBase.position.set(3.2, 1.3, 0.4);
  const imamCarpet = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.04, 3.2)), carpetMat);
  imamCarpet.position.set(0, 0.07, -1.9);
  imamCarpet.userData.ignoreCameraOcclusion = true;
  mihrabGroup.add(mihrabArch, mihrabInlay, minbarBase, imamCarpet);
  root.add(mihrabGroup);

  // =========================================================================
  // 4. AL-MATAF FLOOR, MULTI-LEVEL RIWAQ ARCHES & COMPLETE PERIMETER WALLS
  // =========================================================================
  const matafGroup = new THREE.Group();
  root.add(matafGroup);

  // Mataf Circular White Thassos Marble Courtyard
  const matafFloor = new THREE.Mesh(
    track(new THREE.CircleGeometry(HARAM_DIMENSIONS.matafOuterRadius + 1, 64)),
    matafMat
  );
  matafFloor.rotation.x = -Math.PI / 2;
  matafFloor.position.y = 0.05;
  matafFloor.userData.ignoreCameraOcclusion = true;
  matafGroup.add(matafFloor);

  // Unified Continuous Ground Prayer Carpet (exact interior footprint minus Mataf — zero stray wedges)
  const buildOuterMosqueShape = (shape: THREE.Shape) => {
    const aSe = Math.atan2(-50.37, 37.0) + Math.PI * 2; // 5.3460
    const aSw = Math.atan2(-45.0, -43.37) + Math.PI * 2; // 3.9457
    const aNw = Math.atan2(1.0, -62.49); // 3.1256
    const aNe = Math.atan2(59.5, 19.1); // 1.2603

    shape.moveTo(59.4, 30.0);
    shape.lineTo(59.4, 59.5);
    shape.lineTo(19.1, 59.5);
    shape.absarc(0, 0, 62.5, aNe, aNw, false);
    shape.lineTo(-75.5, 1.0);
    shape.lineTo(-78.0, -1.5);
    shape.lineTo(-78.0, -42.5);
    shape.lineTo(-75.5, -45.0);
    shape.lineTo(-43.37, -45.0);
    shape.absarc(0, 0, 62.5, aSw, aSe, false);
    shape.lineTo(37.0, -57.8);
    shape.lineTo(59.4, -57.8);
    shape.closePath();
  };

  const unifiedCarpetShape = new THREE.Shape();
  buildOuterMosqueShape(unifiedCarpetShape);
  const outerMosquePolyXZ: Array<[number, number]> = unifiedCarpetShape
    .getPoints(24)
    .map((pt) => [pt.x, -pt.y]);
  const matafCarpetHole = new THREE.Path();
  matafCarpetHole.absarc(0, 0, 42.4, 0, Math.PI * 2, true);
  unifiedCarpetShape.holes.push(matafCarpetHole);

  const riwaqCarpetGeo = track(new THREE.ShapeGeometry(unifiedCarpetShape, 36));
  const carpetUv = riwaqCarpetGeo.getAttribute('uv');
  if (carpetUv) {
    for (let i = 0; i < carpetUv.count; i++) {
      carpetUv.setXY(i, carpetUv.getX(i) / 120, carpetUv.getY(i) / 120);
    }
    carpetUv.needsUpdate = true;
  }
  riwaqCarpetGeo.rotateX(-Math.PI / 2);
  const riwaqCarpetRing = new THREE.Mesh(riwaqCarpetGeo, carpetMat);
  riwaqCarpetRing.position.y = 0.085;
  riwaqCarpetRing.userData.ignoreCameraOcclusion = true;
  matafGroup.add(riwaqCarpetRing);

  // Dedicated White Thassos Marble Processional Corridor (Mataf -> Bab Ismail passage -> Bab Al-Safa Portal)
  const safaWalkShape = new THREE.Shape();
  safaWalkShape.moveTo(24.79, -33.41);
  safaWalkShape.lineTo(29.05, -29.77);
  safaWalkShape.lineTo(39.75, -42.32);
  safaWalkShape.lineTo(43.8, -46.8);
  safaWalkShape.lineTo(49.5, -49.6);
  safaWalkShape.lineTo(59.4, -50.2);
  safaWalkShape.lineTo(59.4, -56.2);
  safaWalkShape.lineTo(50.2, -56.2);
  safaWalkShape.lineTo(50.2, -58.0);
  safaWalkShape.lineTo(41.6, -58.0);
  safaWalkShape.lineTo(41.6, -53.2);
  safaWalkShape.lineTo(37.7, -49.6);
  safaWalkShape.lineTo(35.49, -45.96);
  safaWalkShape.closePath();

  const safaWalkPolyXZ: Array<[number, number]> = safaWalkShape
    .getPoints(8)
    .map((pt) => [pt.x, -pt.y]);

  const safaWalkGeo = track(new THREE.ShapeGeometry(safaWalkShape, 12));
  const safaWalkUv = safaWalkGeo.getAttribute('uv');
  if (safaWalkUv) {
    for (let i = 0; i < safaWalkUv.count; i++) {
      safaWalkUv.setXY(i, safaWalkUv.getX(i) / 86, safaWalkUv.getY(i) / 86);
    }
    safaWalkUv.needsUpdate = true;
  }
  safaWalkGeo.rotateX(-Math.PI / 2);
  const safaMarbleWalkway = new THREE.Mesh(safaWalkGeo, matafMat);
  safaMarbleWalkway.position.y = 0.105;
  safaMarbleWalkway.userData.ignoreCameraOcclusion = true;
  matafGroup.add(safaMarbleWalkway);

  // Smooth marble ramp connecting the SE Gallery marble walkway (x = 54.2) up to Bab Al-Safa Portal threshold (x = 59.4, z = 53.28)
  const safaThresholdTopY = getMasaFloorSlabY(53.28) - 0.02;
  const safaRampDx = 59.4 - 54.2;
  const safaRampDy = safaThresholdTopY - 0.105;
  const safaRampLen = Math.hypot(safaRampDx, safaRampDy);
  const safaRampGeo = track(new THREE.BoxGeometry(safaRampLen, 0.14, 5.4));
  const safaRampUv = safaRampGeo.getAttribute('uv');
  if (safaRampUv) {
    for (let i = 0; i < safaRampUv.count; i++) {
      safaRampUv.setXY(i, (safaRampUv.getX(i) * safaRampLen) / 86, (safaRampUv.getY(i) * 5.4) / 86);
    }
    safaRampUv.needsUpdate = true;
  }
  const safaThresholdRamp = new THREE.Mesh(
    safaRampGeo,
    matafMat
  );
  safaThresholdRamp.position.set((54.2 + 59.4) * 0.5, (0.105 + safaThresholdTopY) * 0.5 - 0.07, 53.28);
  safaThresholdRamp.rotation.z = Math.atan2(safaRampDy, safaRampDx);
  safaThresholdRamp.userData.ignoreCameraOcclusion = true;
  matafGroup.add(safaThresholdRamp);

  // Inner Mataf-to-Riwaq Marble Balustrade Curb (with wide passages at all cardinal & major gate corridors)
  const innerCurbSegments = 48;
  const curbGeo = track(new THREE.BoxGeometry(4.2, 0.85, 0.55));
  const curbCoords: Array<[number, number, number]> = [];
  for (let i = 0; i < innerCurbSegments; i++) {
    const ang = (i / innerCurbSegments) * Math.PI * 2;
    const normAng = Math.atan2(Math.sin(ang), Math.cos(ang));
    if (
      Math.abs(normAng) < 0.35 ||
      Math.abs(normAng + Math.PI / 2) < 0.35 ||
      Math.abs(normAng - Math.PI / 2) < 0.16 ||
      Math.abs(Math.abs(normAng) - Math.PI) < 0.16 ||
      isNearGateAngle(normAng, 0.13, true)
    ) {
      continue;
    }
    curbCoords.push([Math.cos(ang) * 42.3, Math.sin(ang) * 42.3, -ang + Math.PI / 2]);
  }
  const curbInst = track(new THREE.InstancedMesh(curbGeo, whiteMarbleMat, curbCoords.length));
  curbCoords.forEach(([cx, cz, ry], idx) => {
    _dummy.position.set(cx, 0.45, cz);
    _dummy.rotation.set(0, ry, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    curbInst.setMatrixAt(idx, _dummy.matrix);
  });
  curbInst.instanceMatrix.needsUpdate = true;
  curbInst.computeBoundingSphere();
  matafGroup.add(curbInst);

  const pillarPositions: Array<[number, number, number]> = []; // x, z, ang
  const rings = [44, 51, 58];
  rings.forEach((radius, rIdx) => {
    const count = 48 + rIdx * 8;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const normAng = Math.atan2(Math.sin(ang), Math.cos(ang));
      if (Math.abs(normAng) < 0.52) continue; // Open to Mas'a
      if (Math.abs(normAng + Math.PI / 2) < 0.44) continue; // Open to 3rd Expansion
      if (isNearGateAngle(normAng)) continue;
      pillarPositions.push([Math.cos(normAng) * radius, Math.sin(normAng) * radius, normAng]);
    }
  });

  const colH = HARAM_DIMENSIONS.riwaqHeight - 0.5;
  const colBaseGeo = track(new THREE.BoxGeometry(1.65, 0.55, 1.65));
  const colDadoGeo = track(new THREE.CylinderGeometry(0.68, 0.74, 0.85, 8));
  const colShaftGeo = track(new THREE.CylinderGeometry(0.52, 0.62, colH - 2.1, 12));
  const colNeckGeo = track(new THREE.TorusGeometry(0.56, 0.07, 6, 12));
  const colCapGeo = track(new THREE.CylinderGeometry(0.92, 0.56, 0.85, 8));
  const colAbacusGeo = track(new THREE.BoxGeometry(1.72, 0.28, 1.72));

  const colBaseInst = track(new THREE.InstancedMesh(colBaseGeo, whiteMarbleMat, pillarPositions.length));
  const colDadoInst = track(new THREE.InstancedMesh(colDadoGeo, warmGraniteMat, pillarPositions.length));
  const colShaftInst = track(new THREE.InstancedMesh(colShaftGeo, stoneMat, pillarPositions.length));
  const colNeckInst = track(new THREE.InstancedMesh(colNeckGeo, goldMat, pillarPositions.length));
  const colCapInst = track(new THREE.InstancedMesh(colCapGeo, goldMat, pillarPositions.length));
  const colAbacusInst = track(new THREE.InstancedMesh(colAbacusGeo, whiteMarbleMat, pillarPositions.length));

  pillarPositions.forEach(([px, pz, ang], idx) => {
    _dummy.position.set(px, 0.275, pz);
    _dummy.rotation.set(0, -ang, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    colBaseInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(px, 0.96, pz);
    _dummy.updateMatrix();
    colDadoInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(px, (colH - 1.5) / 2 + 1.15, pz);
    _dummy.updateMatrix();
    colShaftInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(px, colH - 0.62, pz);
    _dummy.rotation.set(Math.PI / 2, 0, 0);
    _dummy.updateMatrix();
    colNeckInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(px, colH - 0.16, pz);
    _dummy.rotation.set(0, -ang, 0);
    _dummy.updateMatrix();
    colCapInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(px, colH + 0.32, pz);
    _dummy.updateMatrix();
    colAbacusInst.setMatrixAt(idx, _dummy.matrix);
  });
  [colBaseInst, colDadoInst, colShaftInst, colNeckInst, colCapInst, colAbacusInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    matafGroup.add(inst);
  });

  // Outer Mataf Edge (r = 40.2) & Riwaq Inner Hall (r = 55.4) Zamzam Colmans & Drinking Fountains
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + 0.14;
    const normAng = Math.atan2(Math.sin(ang), Math.cos(ang));
    if (Math.abs(normAng) < 0.48 || Math.abs(normAng + Math.PI / 2) < 0.42) continue;
    if (isNearGateAngle(normAng, 0.15, true)) continue;

    if (i % 2 === 0) {
      colmanRacks.push({
        x: Math.cos(normAng) * 40.3,
        z: Math.sin(normAng) * 40.3,
        rotY: -normAng - Math.PI / 2,
        barrels: 4,
      });
    } else {
      drinkingFountains.push({
        x: Math.cos(normAng) * 40.3,
        z: Math.sin(normAng) * 40.3,
        rotY: -normAng - Math.PI / 2,
        taps: 4,
      });
    }
  }
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2 + 0.22;
    const normAng = Math.atan2(Math.sin(ang), Math.cos(ang));
    if (Math.abs(normAng) < 0.52 || Math.abs(normAng + Math.PI / 2) < 0.44) continue;
    if (isNearGateAngle(normAng, 0.16, true)) continue;
    if (i % 2 === 0) {
      colmanRacks.push({
        x: Math.cos(normAng) * 55.4,
        z: Math.sin(normAng) * 55.4,
        rotY: -normAng - Math.PI / 2,
        barrels: 4,
      });
    } else {
      drinkingFountains.push({
        x: Math.cos(normAng) * 55.4,
        z: Math.sin(normAng) * 55.4,
        rotY: -normAng - Math.PI / 2,
        taps: 4,
      });
    }
  }

  // Real Multi-Tier Carved Pointed Islamic Arch Bays along Inner (r = 43.2) & Mid (r = 52.5) Riwaq Rings
  const innerArchCoords: Array<[number, number, number]> = [];
  const innerRingCount = 48;
  for (let i = 0; i < innerRingCount; i++) {
    const ang = ((i + 0.5) / innerRingCount) * Math.PI * 2;
    const normAng = Math.atan2(Math.sin(ang), Math.cos(ang));
    if (Math.abs(normAng) < 0.5 || Math.abs(normAng + Math.PI / 2) < 0.42) continue;
    if (isNearGateAngle(normAng, 0.095, true)) continue;
    innerArchCoords.push([Math.cos(normAng) * 43.2, Math.sin(normAng) * 43.2, -normAng + Math.PI / 2]);
  }
  const groundArchBayGeo = createPointedArchBayGeometry(5.68, 6.2, 4.1, 3.3, 5.35, 0.92);
  const upperArchBayGeo = createPointedArchBayGeometry(5.68, 5.5, 3.85, 2.8, 4.65, 0.86);
  const archCorniceGeo = track(new THREE.BoxGeometry(5.76, 0.28, 1.08));

  const groundArchInst = track(new THREE.InstancedMesh(groundArchBayGeo, stoneMat, innerArchCoords.length));
  const upperArchInst = track(new THREE.InstancedMesh(upperArchBayGeo, stoneMat, innerArchCoords.length));
  const archCorniceInst = track(new THREE.InstancedMesh(archCorniceGeo, goldMat, innerArchCoords.length * 2));

  innerArchCoords.forEach(([ax, az, ry], idx) => {
    const cosR = Math.cos(ry);
    const sinR = Math.sin(ry);
    ctx.layout.archPierObbs.push(
      { cx: ax - 2.445 * cosR, cz: az + 2.445 * sinR, halfW: 0.42, halfD: 0.48, rotY: ry },
      { cx: ax + 2.445 * cosR, cz: az - 2.445 * sinR, halfW: 0.42, halfD: 0.48, rotY: ry }
    );

    _dummy.position.set(ax, 0, az);
    _dummy.rotation.set(0, ry, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    groundArchInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(ax, 6.2, az);
    _dummy.updateMatrix();
    upperArchInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(ax, 6.18, az);
    _dummy.updateMatrix();
    archCorniceInst.setMatrixAt(idx * 2, _dummy.matrix);

    _dummy.position.set(ax, HARAM_DIMENSIONS.riwaqHeight + 0.25, az);
    _dummy.updateMatrix();
    archCorniceInst.setMatrixAt(idx * 2 + 1, _dummy.matrix);
  });
  [groundArchInst, upperArchInst, archCorniceInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    matafGroup.add(inst);
  });

  // Middle Arcade Ring (r = 52.5) for authentic multi-aisle interior architectural depth
  const midArchCoords: Array<[number, number, number]> = [];
  const midRingCount = 54;
  for (let i = 0; i < midRingCount; i++) {
    const ang = ((i + 0.5) / midRingCount) * Math.PI * 2;
    const normAng = Math.atan2(Math.sin(ang), Math.cos(ang));
    if (Math.abs(normAng) < 0.52 || Math.abs(normAng + Math.PI / 2) < 0.44) continue;
    if (isNearGateAngle(normAng, 0.095, true)) continue;
    midArchCoords.push([Math.cos(normAng) * 52.5, Math.sin(normAng) * 52.5, -normAng + Math.PI / 2]);
  }
  const midGroundArchGeo = createPointedArchBayGeometry(6.15, 6.2, 4.45, 3.4, 5.4, 0.85);
  const midUpperArchGeo = createPointedArchBayGeometry(6.15, 5.5, 4.2, 2.8, 4.7, 0.8);
  const midGroundArchInst = track(new THREE.InstancedMesh(midGroundArchGeo, stoneMat, midArchCoords.length));
  const midUpperArchInst = track(new THREE.InstancedMesh(midUpperArchGeo, stoneMat, midArchCoords.length));
  midArchCoords.forEach(([ax, az, ry], idx) => {
    const cosR = Math.cos(ry);
    const sinR = Math.sin(ry);
    ctx.layout.archPierObbs.push(
      { cx: ax - 2.65 * cosR, cz: az + 2.65 * sinR, halfW: 0.45, halfD: 0.45, rotY: ry },
      { cx: ax + 2.65 * cosR, cz: az - 2.65 * sinR, halfW: 0.45, halfD: 0.45, rotY: ry }
    );

    _dummy.position.set(ax, 0, az);
    _dummy.rotation.set(0, ry, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    midGroundArchInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(ax, 6.2, az);
    _dummy.updateMatrix();
    midUpperArchInst.setMatrixAt(idx, _dummy.matrix);
  });
  midGroundArchInst.instanceMatrix.needsUpdate = true;
  midUpperArchInst.instanceMatrix.needsUpdate = true;
  midGroundArchInst.computeBoundingSphere();
  midUpperArchInst.computeBoundingSphere();
  matafGroup.add(midGroundArchInst, midUpperArchInst);

  // 2nd-Floor Mezzanine Slabs & Balustrades inside Riwaq (y = 6.2), split around East Mas'a & North Expansion openings
  const mezzSegments: Array<[number, number]> = [
    [0.52, Math.PI * 2 - 2.02], // South, West, and North-West gallery crescent
    [Math.PI * 2 - 1.12, Math.PI * 2 - 0.52], // North-East gallery crescent
  ];
  const mezzEndRailGeo = track(new THREE.CylinderGeometry(0.18, 0.18, 16.9, 6));
  const mezzEndPostGeo = track(new THREE.CylinderGeometry(0.22, 0.24, 0.9, 6));
  mezzSegments.forEach(([startAng, endAng]) => {
    const segShape = new THREE.Shape();
    segShape.absarc(0, 0, 61.5, startAng, endAng, false);
    segShape.absarc(0, 0, 44.6, endAng, startAng, true);
    segShape.closePath();
    const segGeo = track(new THREE.ExtrudeGeometry(segShape, { depth: 0.45, bevelEnabled: false }));
    segGeo.rotateX(Math.PI / 2);
    const segMesh = new THREE.Mesh(segGeo, whiteMarbleMat);
    segMesh.position.y = 6.2;
    lowerRoofMeshes.push(segMesh);
    roofMeshes.push(segMesh);
    matafGroup.add(segMesh);

    const railGeo = track(new THREE.TorusGeometry(44.6, 0.24, 6, 48, endAng - startAng));
    const railMesh = new THREE.Mesh(railGeo, whiteMarbleMat);
    railMesh.rotation.x = Math.PI / 2;
    railMesh.rotation.z = startAng;
    railMesh.position.y = 7.05;
    lowerRoofMeshes.push(railMesh);
    matafGroup.add(railMesh);

    [startAng, endAng].forEach((edgeAng) => {
      const cosE = Math.cos(edgeAng);
      const sinE = Math.sin(edgeAng);
      const endRail = new THREE.Mesh(mezzEndRailGeo, whiteMarbleMat);
      endRail.position.set(cosE * 53.05, 7.05, sinE * 53.05);
      endRail.rotation.order = 'YXZ';
      endRail.rotation.y = -edgeAng + Math.PI / 2;
      endRail.rotation.x = Math.PI / 2;

      const endPost = new THREE.Mesh(mezzEndPostGeo, whiteMarbleMat);
      endPost.position.set(cosE * 44.6, 6.62, sinE * 44.6);

      lowerRoofMeshes.push(endRail, endPost);
      matafGroup.add(endRail, endPost);
    });
  });

  // Faceted Crescent/Octagonal Mataf Roof Inner Opening Polygon (in Shape XZ where Y_shape = -Z_world)
  const MATAF_FACET_VERTS: ReadonlyArray<[number, number]> = [
    [41.8, 13.0],
    [35.5, 25.5],
    [19.0, 42.4],
    [-15.0, 42.4],
    [-31.5, 31.5],
    [-43.6, 14.0],
    [-43.6, -11.0],
    [-36.5, -26.0],
    [-18.0, -42.4],
    [14.0, -42.4],
    [29.0, -32.0],
    [41.8, -13.0],
  ];

  const roofInnerParapetShape = new THREE.Shape();
  MATAF_FACET_VERTS.forEach(([vx, vy], idx) => {
    const scaleOut = 1.016;
    if (idx === 0) roofInnerParapetShape.moveTo(vx * scaleOut, vy * scaleOut);
    else roofInnerParapetShape.lineTo(vx * scaleOut, vy * scaleOut);
  });
  roofInnerParapetShape.closePath();
  const roofInnerParapetHole = new THREE.Path();
  for (let idx = MATAF_FACET_VERTS.length - 1; idx >= 0; idx--) {
    const [vx, vy] = MATAF_FACET_VERTS[idx];
    if (idx === MATAF_FACET_VERTS.length - 1) roofInnerParapetHole.moveTo(vx, vy);
    else roofInnerParapetHole.lineTo(vx, vy);
  }
  roofInnerParapetHole.closePath();
  roofInnerParapetShape.holes.push(roofInnerParapetHole);

  const roofInnerParapet = new THREE.Mesh(
    track(
      new THREE.ExtrudeGeometry(roofInnerParapetShape, {
        depth: 0.95,
        bevelEnabled: false,
      })
    ),
    whiteMarbleMat
  );
  roofInnerParapet.rotation.x = -Math.PI / 2;
  roofInnerParapet.position.y = HARAM_DIMENSIONS.riwaqHeight;
  lowerRoofMeshes.push(roofInnerParapet);
  matafGroup.add(roofInnerParapet);

  // COMPLETE CONTINUOUS OUTER RIWAQ PERIMETER WALL (r = 62.5) — EXACT FLUSH ARCS BETWEEN EVERY GATE & CORNER
  const wallBayCoords: Array<[number, number, number, number]> = [];
  const addWallArc = (startAng: number, endAng: number) => {
    const span = endAng - startAng;
    if (span <= 0.008) return;
    const bayCount = Math.max(1, Math.ceil((span * 62.5) / 4.8));
    const step = span / bayCount;
    for (let k = 0; k < bayCount; k++) {
      const a = startAng + (k + 0.5) * step;
      const bayWidth = step * 62.5 + 0.45;
      wallBayCoords.push([Math.cos(a) * 62.5, Math.sin(a) * 62.5, -a + Math.PI / 2, bayWidth]);
    }
  };

  const g5Ang = Math.atan2(59, 26); // 1.156
  const g1Ang = Math.atan2(63, -10); // 1.728
  const g88Ang = Math.atan2(49, -41.5); // 2.273
  const g70Ang = Math.atan2(-6, -63.5) + Math.PI * 2; // 3.236
  const g62Ang = Math.atan2(-34, -54) + Math.PI * 2; // 3.703
  const g45Ang = Math.PI * 1.5; // 4.7124
  const angSeCorner = Math.atan2(50.37, 37); // 0.9372
  const angFahdSouth = Math.atan2(45.0, -43.37); // 2.3375
  const angFahdNorth = Math.atan2(-1.0, -62.49) + Math.PI * 2; // 3.1576
  const angG53Path = Math.atan2(-60, -39) + Math.PI * 2; // 4.136
  const angNeJoin = Math.atan2(-59.5, 19.1) + Math.PI * 2; // 5.0229

  addWallArc(angSeCorner, g5Ang - 0.068);
  addWallArc(g5Ang + 0.068, g1Ang - 0.145);
  addWallArc(g1Ang + 0.145, g88Ang - 0.068);
  addWallArc(g88Ang + 0.068, angFahdSouth);
  addWallArc(angFahdNorth, g70Ang - 0.044);
  addWallArc(g70Ang + 0.044, g62Ang - 0.072);
  addWallArc(g62Ang + 0.072, angG53Path - 0.045);
  addWallArc(angG53Path + 0.045, g45Ang - 0.078);
  addWallArc(g45Ang + 0.078, angNeJoin);

  const baseBayW = 5.3;
  const wallBodyGeo = track(new THREE.BoxGeometry(baseBayW, 14.0, 1.38));
  const wallDadoGeo = track(new THREE.BoxGeometry(baseBayW + 0.05, 2.2, 1.52));
  const wallWinGeo = track(new THREE.BoxGeometry(3.2, 6.8, 1.48));
  const wallWinFrameGeo = track(new THREE.BoxGeometry(3.58, 7.2, 1.4));
  const wallWinSillGeo = track(new THREE.BoxGeometry(3.78, 0.28, 1.74));
  const wallCorniceGeo = track(new THREE.BoxGeometry(baseBayW + 0.06, 0.45, 1.65));
  const wallMerlonGeo = track(new THREE.BoxGeometry(1.1, 1.15, 0.85));

  const wallBodyInst = track(new THREE.InstancedMesh(wallBodyGeo, stoneMat, wallBayCoords.length));
  const wallDadoInst = track(new THREE.InstancedMesh(wallDadoGeo, warmGraniteMat, wallBayCoords.length));
  const wallWinInst = track(new THREE.InstancedMesh(wallWinGeo, mashrabiyaMat, wallBayCoords.length));
  const wallWinFrameInst = track(new THREE.InstancedMesh(wallWinFrameGeo, whiteMarbleMat, wallBayCoords.length));
  const wallWinSillInst = track(new THREE.InstancedMesh(wallWinSillGeo, goldMat, wallBayCoords.length));
  const wallCorniceInst = track(new THREE.InstancedMesh(wallCorniceGeo, whiteMarbleMat, wallBayCoords.length));
  const wallMerlonInst = track(new THREE.InstancedMesh(wallMerlonGeo, whiteMarbleMat, wallBayCoords.length * 3));

  wallBayCoords.forEach(([wx, wz, ry, bayW], idx) => {
    const sx = bayW / baseBayW;
    _dummy.position.set(wx, 7.0, wz);
    _dummy.rotation.set(0, ry, 0);
    _dummy.scale.set(sx, 1, 1);
    _dummy.updateMatrix();
    wallBodyInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(wx, 1.1, wz);
    _dummy.updateMatrix();
    wallDadoInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(wx, 14.1, wz);
    _dummy.updateMatrix();
    wallCorniceInst.setMatrixAt(idx, _dummy.matrix);

    const winScale = Math.min(1.15, sx);
    _dummy.position.set(wx, 7.2, wz);
    _dummy.scale.set(winScale, 1, 1);
    _dummy.updateMatrix();
    wallWinInst.setMatrixAt(idx, _dummy.matrix);
    wallWinFrameInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(wx, 3.6, wz);
    _dummy.updateMatrix();
    wallWinSillInst.setMatrixAt(idx, _dummy.matrix);

    // 3 crenellated parapet merlons crowning each wall bay
    _dummy.scale.set(1, 1, 1);
    for (let m = -1; m <= 1; m++) {
      const tx = wx + Math.cos(ry) * (m * bayW * 0.31);
      const tz = wz - Math.sin(ry) * (m * bayW * 0.31);
      _dummy.position.set(tx, 14.75, tz);
      _dummy.updateMatrix();
      wallMerlonInst.setMatrixAt(idx * 3 + (m + 1), _dummy.matrix);
    }
  });
  [
    wallBodyInst,
    wallDadoInst,
    wallWinInst,
    wallWinFrameInst,
    wallWinSillInst,
    wallCorniceInst,
    wallMerlonInst,
  ].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    matafGroup.add(inst);
  });

  // Hanging Golden Chandeliers inside Riwaq Colonnades
  const chandelierCoords: Array<[number, number, number]> = [];
  for (let i = 0; i < 28; i++) {
    const ang = (i / 28) * Math.PI * 2;
    const normAng = Math.atan2(Math.sin(ang), Math.cos(ang));
    if (Math.abs(normAng) < 0.5 || Math.abs(normAng + Math.PI / 2) < 0.44) continue;
    chandelierCoords.push([Math.cos(normAng) * 47.5, 4.6, Math.sin(normAng) * 47.5]);
  }
  const chandRingGeo = track(new THREE.TorusGeometry(1.1, 0.12, 6, 16));
  const chandCoreGeo = track(new THREE.SphereGeometry(0.42, 8, 8));
  const chandRingInst = track(new THREE.InstancedMesh(chandRingGeo, goldMat, chandelierCoords.length));
  const chandCoreInst = track(new THREE.InstancedMesh(chandCoreGeo, lampGlowMat, chandelierCoords.length));
  chandelierCoords.forEach(([cx, cy, cz], idx) => {
    _dummy.position.set(cx, cy, cz);
    _dummy.rotation.set(Math.PI / 2, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    chandRingInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(cx, cy + 0.15, cz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.updateMatrix();
    chandCoreInst.setMatrixAt(idx, _dummy.matrix);
  });
  chandRingInst.instanceMatrix.needsUpdate = true;
  chandCoreInst.instanceMatrix.needsUpdate = true;
  chandRingInst.computeBoundingSphere();
  chandCoreInst.computeBoundingSphere();
  matafGroup.add(chandRingInst, chandCoreInst);

  // =========================================================================
  // 4A. TIER 1: FACETED-CRESCENT RIWAQ ROOF DECK (CLEAN REALISTIC TOP SURFACE)
  // =========================================================================
  const riwaqEastAng = 0.58; // ~33.2°
  const riwaqJoinX = Math.cos(riwaqEastAng) * 55.0; // 46.02
  const riwaqJoinY = Math.sin(riwaqEastAng) * 55.0; // 30.14
  const riwaqRoofShape = new THREE.Shape();
  riwaqRoofShape.moveTo(59.0, -riwaqJoinY);
  riwaqRoofShape.lineTo(59.0, riwaqJoinY);
  riwaqRoofShape.lineTo(riwaqJoinX, riwaqJoinY);
  riwaqRoofShape.absarc(0, 0, 55.0, riwaqEastAng, Math.PI * 2 - riwaqEastAng, false);
  riwaqRoofShape.closePath();

  const riwaqInnerHole = new THREE.Path();
  for (let idx = MATAF_FACET_VERTS.length - 1; idx >= 0; idx--) {
    const [vx, vy] = MATAF_FACET_VERTS[idx];
    if (idx === MATAF_FACET_VERTS.length - 1) riwaqInnerHole.moveTo(vx, vy);
    else riwaqInnerHole.lineTo(vx, vy);
  }
  riwaqInnerHole.closePath();
  riwaqRoofShape.holes.push(riwaqInnerHole);

  const riwaqRoofGeo = track(
    new THREE.ExtrudeGeometry(riwaqRoofShape, {
      depth: 1.0,
      bevelEnabled: false,
      curveSegments: 48,
    })
  );
  riwaqRoofGeo.rotateX(-Math.PI / 2);
  const riwaqRoof = new THREE.Mesh(riwaqRoofGeo, roofMatAccent);
  riwaqRoof.position.y = 10.5;
  lowerRoofMeshes.push(riwaqRoof);
  roofMeshes.push(riwaqRoof);
  matafGroup.add(riwaqRoof);

  // =========================================================================
  // 4B. TIER 2: UNIFIED SAUDI EXPANSION TERRACE, KING FAHD WING & NW 4 DOMES
  // =========================================================================
  const fahdWingGroup = new THREE.Group();
  root.add(fahdWingGroup);

  // Clean Marble Floor Paving inside the Open Western Courtyard U-bay (5)
  const westCourtGeo = track(new THREE.BoxGeometry(24, 0.1, 58));
  applyMatafWorldBoxUvs(westCourtGeo, -67, 0.03, -30);
  const westCourtFloor = new THREE.Mesh(westCourtGeo, plazaMat);
  westCourtFloor.position.set(-67, 0.03, -30);
  westCourtFloor.userData.ignoreCameraOcclusion = true;
  fahdWingGroup.add(westCourtFloor);

  const saudiRoofShape = new THREE.Shape();
  buildOuterMosqueShape(saudiRoofShape);
  const saudiInnerHole = new THREE.Path();
  const sHoleAng = 0.58;
  const sHoleX = Math.cos(sHoleAng) * 54.6;
  const sHoleY = Math.sin(sHoleAng) * 54.6;
  saudiInnerHole.moveTo(58.8, -sHoleY);
  saudiInnerHole.lineTo(sHoleX, -sHoleY);
  saudiInnerHole.absarc(0, 0, 54.6, Math.PI * 2 - sHoleAng, sHoleAng, true);
  saudiInnerHole.lineTo(58.8, sHoleY);
  saudiInnerHole.closePath();
  saudiRoofShape.holes.push(saudiInnerHole);

  const saudiRoofGeo = track(
    new THREE.ExtrudeGeometry(saudiRoofShape, {
      depth: 1.45,
      bevelEnabled: false,
      curveSegments: 48,
    })
  );
  saudiRoofGeo.rotateX(-Math.PI / 2);
  const saudiRoof = new THREE.Mesh(saudiRoofGeo, roofMatStandard);
  saudiRoof.position.y = 12.55;
  upperRoofMeshes.push(saudiRoof);
  roofMeshes.push(saudiRoof);
  fahdWingGroup.add(saudiRoof);

  // Inner step-up white marble parapet separating Tier 1 Riwaq (11.5m) and Tier 2 Saudi Terrace (14.0m)
  const tierStepParapet = new THREE.Mesh(
    track(new THREE.TorusGeometry(54.8, 0.34, 6, 64, Math.PI * 2 - 1.16)),
    whiteMarbleMat
  );
  tierStepParapet.rotation.x = Math.PI / 2;
  tierStepParapet.rotation.z = 0.58;
  tierStepParapet.position.y = 14.25;
  upperRoofMeshes.push(tierStepParapet);
  fahdWingGroup.add(tierStepParapet);

  // King Fahd West Wing Outer Arched Facades (South wall of the Western Courtyard (5))
  buildArchedSaudiWall(fahdWingGroup, -78.0, 1.5, -78.0, 15.8, 14.0, 4.8);
  buildArchedSaudiWall(fahdWingGroup, -78.0, 32.2, -78.0, 42.5, 14.0, 5.0);
  buildArchedSaudiWall(fahdWingGroup, -75.5, -1.0, -78.0, 1.5, 14.0, 3.6);
  buildArchedSaudiWall(fahdWingGroup, -78.0, 42.5, -75.5, 45.0, 14.0, 3.6);
  buildArchedSaudiWall(fahdWingGroup, -75.5, -1.0, -62.5, -1.0, 14.0, 4.4);
  buildArchedSaudiWall(fahdWingGroup, -75.5, 45.0, -43.4, 45.0, 14.0, 5.3);

  // Interior Marble Columns & Zamzam Stations inside King Fahd Wing (clear of Gate 79 z = 24 axis)
  {
    const fBaseGeo = track(new THREE.BoxGeometry(1.5, 0.6, 1.5));
    const fShaftGeo = track(new THREE.CylinderGeometry(0.5, 0.58, 12.2, 10));
    const fCapGeo = track(new THREE.CylinderGeometry(0.85, 0.52, 0.8, 8));
    const fBaseInst = track(new THREE.InstancedMesh(fBaseGeo, whiteMarbleMat, 8));
    const fShaftInst = track(new THREE.InstancedMesh(fShaftGeo, stoneMat, 8));
    const fCapInst = track(new THREE.InstancedMesh(fCapGeo, goldMat, 8));
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    let fIdx = 0;
    [-62, -71].forEach((fx) => {
      [7, 16, 32, 40].forEach((fz) => {
        _dummy.position.set(fx, 0.3, fz);
        _dummy.updateMatrix();
        fBaseInst.setMatrixAt(fIdx, _dummy.matrix);
        _dummy.position.set(fx, 6.6, fz);
        _dummy.updateMatrix();
        fShaftInst.setMatrixAt(fIdx, _dummy.matrix);
        _dummy.position.set(fx, 12.9, fz);
        _dummy.updateMatrix();
        fCapInst.setMatrixAt(fIdx, _dummy.matrix);
        fIdx++;
      });
    });
    [fBaseInst, fShaftInst, fCapInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      fahdWingGroup.add(inst);
    });
  }
  colmanRacks.push(
    { x: -76.2, z: 7.5, rotY: Math.PI / 2, barrels: 4 },
    { x: -76.2, z: 39.5, rotY: Math.PI / 2, barrels: 4 }
  );
  drinkingFountains.push(
    { x: -76.2, z: 13.5, rotY: Math.PI / 2, taps: 4 },
    { x: -76.2, z: 34.5, rotY: Math.PI / 2, taps: 4 }
  );

  // Signature 4 Aligned White Ottoman Domes on NW / West Terrace (matching reference visual)
  [
    [-49.5, -26.0],
    [-51.5, -18.0],
    [-53.0, -10.0],
    [-54.0, -2.0],
  ].forEach(([dx, dz]) => {
    const d = createSaudiRibbedDome(archCtx, 2.55, 1.2, {
      ribCount: 0,
      finialScale: 0.42,
      sideSegments: 18,
    });
    d.position.set(dx, 14.0, dz);
    upperRoofMeshes.push(d);
    fahdWingGroup.add(d);
  });

  // Subtle low stepped central roof monitor over King Fahd Axis (z = 24)
  const fahdAxisDeck = new THREE.Mesh(
    track(new THREE.BoxGeometry(20, 0.55, 16)),
    roofMatAccent
  );
  fahdAxisDeck.position.set(-66, 14.28, 24);
  upperRoofMeshes.push(fahdAxisDeck);
  fahdWingGroup.add(fahdAxisDeck);

  // South-East Corner Arched Facades flanking Bab Ismail (gate-8) & Open Pointed Viewing Arcade facing Safa
  buildArchedSaudiWall(fahdWingGroup, 37.0, 57.8, 41.6, 57.8, 14.0, 4.6);
  buildArchedSaudiWall(fahdWingGroup, 50.2, 57.8, 52.8, 57.8, 14.0, 2.6);
  buildArchedSaudiWall(fahdWingGroup, 37.0, 50.37, 37.0, 57.8, 14.0, 3.8);
  {
    const seLowerArch = new THREE.Mesh(
      createPointedArchBayGeometry(6.6, 7.0, 5.1, 3.8, 6.2, 1.05),
      stoneMat
    );
    seLowerArch.position.set(56.1, 0, 57.8);
    const seUpperArch = new THREE.Mesh(
      createPointedArchBayGeometry(6.6, 7.0, 4.9, 3.6, 6.2, 0.95),
      stoneMat
    );
    seUpperArch.position.set(56.1, 7.0, 57.8);
    const seCornice = new THREE.Mesh(track(new THREE.BoxGeometry(6.7, 0.5, 1.45)), whiteMarbleMat);
    seCornice.position.set(56.1, 14.18, 57.8);
    fahdWingGroup.add(seLowerArch, seUpperArch, seCornice);
  }

  // Populate shared layout & object references on context
  ctx.layout.umbrellaPositions.push(...umbrellaPositions);
  ctx.layout.plazaLampCoords.push(...plazaLampCoords);
  ctx.layout.outerMosquePolyXZ.push(...outerMosquePolyXZ);
  ctx.layout.safaWalkPolyXZ.push(...safaWalkPolyXZ);
  ctx.layout.safaThresholdTopY = safaThresholdTopY;
  ctx.layout.curbCoords.push(...curbCoords);
  ctx.layout.pillarPositions.push(...pillarPositions);
  ctx.layout.wallBayCoords.push(...wallBayCoords);

  ctx.objs.umbBaseInst = umbBaseInst;
  ctx.objs.umbMastInst = umbMastInst;
  ctx.objs.umbCanopyInst = umbCanopyInst;
  ctx.objs.umbCapInst = umbCapInst;
  ctx.objs.lampPoleInst = lampPoleInst;
  ctx.objs.kaabaMesh = kaabaMesh;
  ctx.objs.parapet = parapet;
  ctx.objs.hatimWall = hatimWall;
  ctx.objs.matafGroup = matafGroup;
  ctx.objs.fahdWingGroup = fahdWingGroup;
}
