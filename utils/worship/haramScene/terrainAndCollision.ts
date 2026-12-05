import * as THREE from 'three';
import { HARAM_DIMENSIONS } from '../../../data/worshipAndHistory/masjidHaram3DData';
import {
  BARBER_CENTER_X,
  BARBER_CENTER_Z,
  getKaabaSanctuaryBoundaryR,
  getMasaGroundHeightAt,
  MASA_RAMP_END_Z,
  smoothstep01,
} from './typesAndPaths';
import type { HaramSceneContext } from './materialsAndContext';

export function initGroundTerrain(ctx: HaramSceneContext): void {
  const masaX = HARAM_DIMENSIONS.masaX;

  const pointInPolyXZ = (px: number, pz: number, poly: Array<[number, number]>): boolean => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0];
      const zi = poly[i][1];
      const xj = poly[j][0];
      const zj = poly[j][1];
      if ((zi > pz) !== (zj > pz) && px < ((xj - xi) * (pz - zi)) / (zj - zi || 1e-9) + xi) {
        inside = !inside;
      }
    }
    return inside;
  };

  const innerExpansionPolyXZ: Array<[number, number]> = [
    [-56.0, -59.8],
    [-76.0, -59.8],
    [-76.0, -99.0],
    [-71.0, -102.0],
    [56.0, -102.0],
    [56.0, -59.8],
  ];

  const outerCrescentPolyXZ: Array<[number, number]> = [
    [54.0, -116.0],
    [54.0, -134.0],
    [36.0, -150.5],
    [12.0, -155.0],
    [-12.0, -155.0],
    [-36.0, -150.5],
    [-58.0, -141.0],
    [-78.0, -128.0],
    [-92.0, -112.0],
    [-92.0, -100.0],
    [-74.0, -100.0],
    [-74.0, -110.0],
    [-58.0, -122.0],
    [-34.0, -129.0],
    [-14.0, -132.0],
    [14.0, -132.0],
    [34.0, -129.0],
    [47.0, -123.0],
    [47.0, -116.0],
  ];

  const getHaramGroundHeightAt = (x: number, z: number): number => {
    if (x >= masaX - 14.1 && x <= masaX + 14.2 && Math.abs(z) <= 82.0) {
      return getMasaGroundHeightAt(x, z);
    }
    if (x >= 54.0 && x <= 59.6 && Math.abs(z - 53.28) <= 2.85) {
      const rampU = THREE.MathUtils.clamp((x - 54.2) / (59.4 - 54.2), 0, 1);
      return THREE.MathUtils.lerp(0.105, ctx.layout.safaThresholdTopY, rampU);
    }

    if (
      Math.abs(x - BARBER_CENTER_X) <= 1.62 &&
      z >= BARBER_CENTER_Z + 2.84 &&
      z <= BARBER_CENTER_Z + 4.36
    ) {
      return 0.078;
    }
    if (
      Math.abs(x - BARBER_CENTER_X) <= 5.4 &&
      Math.abs(z - BARBER_CENTER_Z) <= 3.9
    ) {
      return 0.06;
    }

    let baseY = 0.0;
    const r = Math.hypot(x, z);
    if (pointInPolyXZ(x, z, ctx.layout.safaWalkPolyXZ)) {
      baseY = 0.105;
    } else if (Math.abs(x) <= 5.65 && z >= -155.6 && z <= -59.6) {
      baseY = 0.195;
    } else if (
      pointInPolyXZ(x, z, innerExpansionPolyXZ) ||
      pointInPolyXZ(x, z, outerCrescentPolyXZ)
    ) {
      baseY = 0.15;
    } else if (
      (x >= -78.0 && x <= 54.0 && z >= -135.0 && z <= -101.0) ||
      (x >= -79.0 && x <= -55.0 && z >= -59.0 && z <= -1.0)
    ) {
      baseY = 0.08;
    } else if (r <= 42.4) {
      baseY = Math.abs(x) <= 2.15 && z >= 37.65 && z <= 40.95 ? 0.09 : 0.05;
    } else if (pointInPolyXZ(x, z, ctx.layout.outerMosquePolyXZ)) {
      baseY = 0.085;
    }

    const zones = ctx.layout.gateThresholdZones;
    for (let i = 0; i < zones.length; i++) {
      const t = zones[i];
      const dx = x - t.cx;
      const dz = z - t.cz;
      const lx = dx * t.cosY - dz * t.sinY;
      const lz = dx * t.sinY + dz * t.cosY;
      if (Math.abs(lx) <= t.halfW && Math.abs(lz) <= t.halfD && t.topY > baseY) {
        baseY = t.topY;
      }
    }
    return baseY;
  };

  const isInsideHaramInterior = (x: number, z: number): boolean => {
    if (x >= masaX - 14.2 && x <= masaX + 14.2 && Math.abs(z) <= 81.5) return true;
    if (x >= 53.8 && x <= 59.8 && Math.abs(z - 53.28) <= 3.0) return true;
    if (Math.hypot(x, z) <= 42.4) return true;
    if (
      pointInPolyXZ(x, z, innerExpansionPolyXZ) ||
      pointInPolyXZ(x, z, outerCrescentPolyXZ)
    ) {
      return true;
    }
    if (pointInPolyXZ(x, z, ctx.layout.outerMosquePolyXZ)) return true;
    return false;
  };

  ctx.terrain.getHaramGroundHeightAt = getHaramGroundHeightAt;
  ctx.terrain.isInsideHaramInterior = isInsideHaramInterior;
}

export function buildCollisionAndVisibility(ctx: HaramSceneContext): void {
  const masaX = HARAM_DIMENSIONS.masaX;
  const { getHaramGroundHeightAt } = ctx.terrain;
  const {
    kaabaMesh,
    parapet,
    hatimWall,
    matafGroup,
    fahdWingGroup,
    masaGroup,
    expGroup,
    minaretsGroup,
    gatesGroup,
    landmarksGroup,
    umbBaseInst,
    umbMastInst,
    umbCanopyInst,
    umbCapInst,
    lampPoleInst,
  } = ctx.objs;
  const {
    centralColStations,
    expColCoords,
    minaretPlacements,
    wallBayCoords,
    curbCoords,
    gateJambObbs,
    archPierObbs,
    colmanRacks,
    drinkingFountains,
    pillarPositions,
    umbrellaPositions,
    plazaLampCoords,
  } = ctx.layout;

  const _visRaycaster = new THREE.Raycaster();
  _visRaycaster.layers.set(0);
  const _visDir = new THREE.Vector3();
  const labelOccluderRoots: THREE.Object3D[] = [
    kaabaMesh,
    parapet,
    hatimWall,
    matafGroup,
    fahdWingGroup,
    masaGroup,
    expGroup,
    minaretsGroup,
    gatesGroup,
    landmarksGroup,
  ];
  const instancedOccluderMeshes: THREE.InstancedMesh[] = [
    umbBaseInst,
    umbMastInst,
    umbCanopyInst,
    umbCapInst,
    lampPoleInst,
  ];

  interface OccluderEntry {
    obj: THREE.Object3D;
    box: THREE.Box3;
    instBoxes?: THREE.Box3[];
  }

  const labelOccluders: OccluderEntry[] = [];
  const cameraOccluders: OccluderEntry[] = [];
  const _tmpInstMat = new THREE.Matrix4();
  const _tmpWorldMat = new THREE.Matrix4();

  const buildInstancedEntry = (im: THREE.InstancedMesh): OccluderEntry | null => {
    if (!im || im.userData?.ignoreCameraOcclusion) return null;
    im.updateMatrixWorld(true);
    if (!im.geometry.boundingBox) im.geometry.computeBoundingBox();
    const baseBox = im.geometry.boundingBox;
    if (!baseBox) return null;
    const totalBox = new THREE.Box3();
    const instBoxes: THREE.Box3[] = [];
    for (let k = 0; k < im.count; k++) {
      im.getMatrixAt(k, _tmpInstMat);
      _tmpWorldMat.multiplyMatrices(im.matrixWorld, _tmpInstMat);
      const b = baseBox.clone().applyMatrix4(_tmpWorldMat);
      if (!b.isEmpty()) {
        instBoxes.push(b);
        totalBox.union(b);
      }
    }
    if (totalBox.isEmpty()) return null;
    return { obj: im, box: totalBox, instBoxes };
  };

  const seenOccluderObjs = new Set<THREE.Object3D>();
  for (let r = 0; r < labelOccluderRoots.length; r++) {
    const root = labelOccluderRoots[r];
    if (!root) continue;
    root.updateMatrixWorld(true);
    root.traverse((child) => {
      if (seenOccluderObjs.has(child)) return;
      if (child.userData && child.userData.ignoreCameraOcclusion) return;
      if ((child as THREE.InstancedMesh).isInstancedMesh) {
        const entry = buildInstancedEntry(child as THREE.InstancedMesh);
        if (entry) {
          seenOccluderObjs.add(child);
          labelOccluders.push(entry);
          cameraOccluders.push(entry);
        }
      } else if ((child as THREE.Mesh).isMesh) {
        const b = new THREE.Box3().setFromObject(child);
        if (!b.isEmpty()) {
          seenOccluderObjs.add(child);
          const entry: OccluderEntry = { obj: child, box: b };
          labelOccluders.push(entry);
          cameraOccluders.push(entry);
        }
      }
    });
  }
  for (let i = 0; i < instancedOccluderMeshes.length; i++) {
    const im = instancedOccluderMeshes[i];
    if (!im || seenOccluderObjs.has(im)) continue;
    const entry = buildInstancedEntry(im);
    if (entry) {
      seenOccluderObjs.add(im);
      cameraOccluders.push(entry);
    }
  }

  const isObjectHierarchyVisible = (obj: THREE.Object3D | null): boolean => {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (!cur.visible) return false;
      cur = cur.parent;
    }
    return true;
  };
  const isValidOccluderMesh = (obj: THREE.Object3D): boolean => {
    if (!isObjectHierarchyVisible(obj)) return false;
    if (obj.userData && obj.userData.ignoreCameraOcclusion) return false;
    const mesh = obj as THREE.Mesh;
    const mat = mesh.material;
    const m = Array.isArray(mat) ? mat[0] : mat;
    if (!m || !m.visible) return false;
    if (m.transparent && (m.opacity ?? 1) < 0.75) return false;
    return true;
  };

  const _raySegBox = new THREE.Box3();
  const _rayTest = new THREE.Ray();
  const _raySegPtA = new THREE.Vector3();
  const _raySegPtB = new THREE.Vector3();
  const _broadphaseObjs: THREE.Object3D[] = [];
  const _instProxyMesh = new THREE.Mesh();
  _instProxyMesh.matrixAutoUpdate = false;
  const _broadphaseInstHits: Array<{ im: THREE.InstancedMesh; indices: number[] }> = [];

  const collectBroadphaseHits = (
    occluders: OccluderEntry[],
    startPt: THREE.Vector3,
    dir: THREE.Vector3,
    nearDist: number,
    farDist: number
  ): void => {
    _broadphaseObjs.length = 0;
    _broadphaseInstHits.length = 0;
    _raySegPtA.copy(startPt).addScaledVector(dir, nearDist);
    _raySegPtB.copy(startPt).addScaledVector(dir, farDist);
    _raySegBox.makeEmpty();
    _raySegBox.expandByPoint(_raySegPtA);
    _raySegBox.expandByPoint(_raySegPtB);
    _raySegBox.expandByScalar(0.15);
    _rayTest.set(startPt, dir);

    for (let i = 0; i < occluders.length; i++) {
      const entry = occluders[i];
      if (!entry.box.intersectsBox(_raySegBox)) continue;
      if (!isValidOccluderMesh(entry.obj)) continue;
      if (entry.instBoxes) {
        const boxes = entry.instBoxes;
        let matched: number[] | null = null;
        for (let k = 0; k < boxes.length; k++) {
          if (boxes[k].intersectsBox(_raySegBox) && _rayTest.intersectsBox(boxes[k])) {
            if (!matched) matched = [];
            matched.push(k);
          }
        }
        if (matched) {
          _broadphaseInstHits.push({ im: entry.obj as THREE.InstancedMesh, indices: matched });
        }
      } else if (_rayTest.intersectsBox(entry.box)) {
        _broadphaseObjs.push(entry.obj);
      }
    }
  };

  const _raycastProxyHits: THREE.Intersection[] = [];
  const findNearestBroadphaseHit = (
    startPt: THREE.Vector3,
    dir: THREE.Vector3,
    nearDist: number,
    farDist: number
  ): number => {
    let minHitDist = Infinity;
    _visRaycaster.set(startPt, dir);
    _visRaycaster.near = nearDist;
    _visRaycaster.far = farDist;

    if (_broadphaseObjs.length > 0) {
      _raycastProxyHits.length = 0;
      _visRaycaster.intersectObjects(_broadphaseObjs, false, _raycastProxyHits);
      for (let i = 0; i < _raycastProxyHits.length; i++) {
        if (!isValidOccluderMesh(_raycastProxyHits[i].object)) continue;
        if (_raycastProxyHits[i].distance < minHitDist) {
          minHitDist = _raycastProxyHits[i].distance;
        }
        break;
      }
    }

    for (let j = 0; j < _broadphaseInstHits.length; j++) {
      const { im, indices } = _broadphaseInstHits[j];
      if (!im.geometry.boundingSphere) im.geometry.computeBoundingSphere();
      _instProxyMesh.geometry = im.geometry;
      _instProxyMesh.material = im.material;
      for (let m = 0; m < indices.length; m++) {
        im.getMatrixAt(indices[m], _tmpInstMat);
        _instProxyMesh.matrixWorld.multiplyMatrices(im.matrixWorld, _tmpInstMat);
        _raycastProxyHits.length = 0;
        _instProxyMesh.raycast(_visRaycaster, _raycastProxyHits);
        for (let h = 0; h < _raycastProxyHits.length; h++) {
          if (_raycastProxyHits[h].distance < minHitDist) {
            minHitDist = _raycastProxyHits[h].distance;
          }
        }
      }
    }

    return minHitDist;
  };

  const isWorldPointVisible = (
    cameraPos: THREE.Vector3,
    targetPoint: THREE.Vector3,
    clearanceMargin = 0.65
  ): boolean => {
    _visDir.subVectors(targetPoint, cameraPos);
    const dist = _visDir.length();
    const farDist = dist - clearanceMargin;
    if (farDist <= 0.25) return true;
    _visDir.divideScalar(dist);
    collectBroadphaseHits(labelOccluders, cameraPos, _visDir, 0.25, farDist);
    if (_broadphaseObjs.length === 0 && _broadphaseInstHits.length === 0) return true;
    return findNearestBroadphaseHit(cameraPos, _visDir, 0.25, farDist) === Infinity;
  };

  const _occDir = new THREE.Vector3();
  const _occRight = new THREE.Vector3();
  const _occTestStart = new THREE.Vector3();
  const _occTestEnd = new THREE.Vector3();
  const _occCandPos = new THREE.Vector3();
  const _occBestPos = new THREE.Vector3();
  const _occHitPos = new THREE.Vector3();
  const _occWorldUp = new THREE.Vector3(0, 1, 0);
  const _occYawOffsets = [0, 0.32, -0.32, 0.72, -0.72, 1.35, -1.35, 2.25, -2.25];
  const _occYOffsets = [0, 1.0, 2.0];
  const _occDistScales = [1.0, 0.72];
  let _prevOccValid = false;
  let _prevOccOffX = 0;
  let _prevOccOffY = 0;
  let _prevOccOffZ = 0;
  let _occReuseFrames = 0;

  const measureOcclusionAlongRay = (
    startPt: THREE.Vector3,
    endPt: THREE.Vector3,
    nearSkip = 0.28,
    endSkip = 0.18
  ): number => {
    _occDir.subVectors(endPt, startPt);
    const dist = _occDir.length();
    const farDist = dist - endSkip;
    if (farDist <= nearSkip + 0.1) return Infinity;
    _occDir.divideScalar(dist);
    collectBroadphaseHits(cameraOccluders, startPt, _occDir, nearSkip, farDist);
    if (_broadphaseObjs.length === 0 && _broadphaseInstHits.length === 0) return Infinity;
    return findNearestBroadphaseHit(startPt, _occDir, nearSkip, farDist);
  };

  const measureCameraFrustumClearance = (
    focusPt: THREE.Vector3,
    camPt: THREE.Vector3
  ): number => {
    _occDir.subVectors(camPt, focusPt);
    const dist = _occDir.length();
    if (dist < 0.5) return Infinity;
    _occRight.crossVectors(_occDir, _occWorldUp);
    if (_occRight.lengthSq() < 1e-4) {
      _occRight.set(1, 0, 0);
    } else {
      _occRight.normalize();
    }

    let minHitDist = measureOcclusionAlongRay(focusPt, camPt, 0.3, 0.15);
    if (minHitDist < Infinity) return minHitDist;

    for (let s = -1; s <= 1; s += 2) {
      _occTestStart.copy(focusPt).addScaledVector(_occRight, s * 0.36);
      _occTestEnd.copy(camPt).addScaledVector(_occRight, s * 0.72);
      const sideHit = measureOcclusionAlongRay(_occTestStart, _occTestEnd, 0.3, 0.12);
      if (sideHit < minHitDist) return sideHit;
    }

    _occTestStart.set(focusPt.x, focusPt.y + 0.38, focusPt.z);
    _occTestEnd.set(camPt.x, camPt.y + 0.35, camPt.z);
    const topHit = measureOcclusionAlongRay(_occTestStart, _occTestEnd, 0.3, 0.12);
    if (topHit < minHitDist) minHitDist = topHit;

    return minHitDist;
  };

  const resolveTourCameraOcclusion = (
    focusPoint: THREE.Vector3,
    desiredCamPos: THREE.Vector3,
    outCamPos = new THREE.Vector3(),
    minDist = 3.6,
    preferredCamPos?: THREE.Vector3,
    centerRayOnly = false
  ): THREE.Vector3 => {
    const directHitDist = centerRayOnly
      ? measureOcclusionAlongRay(focusPoint, desiredCamPos, 0.3, 0.15)
      : measureCameraFrustumClearance(focusPoint, desiredCamPos);
    if (directHitDist === Infinity) {
      _prevOccValid = false;
      _occReuseFrames = 0;
      return outCamPos.copy(desiredCamPos);
    }

    const baseDx = desiredCamPos.x - focusPoint.x;
    const baseDz = desiredCamPos.z - focusPoint.z;
    const baseHorizR = Math.hypot(baseDx, baseDz);
    const baseDist = Math.hypot(baseHorizR, desiredCamPos.y - focusPoint.y);
    if (baseDist < 0.5) {
      return outCamPos.copy(desiredCamPos);
    }

    const baseAzimuth = Math.atan2(baseDx, baseDz);
    const baseDy = desiredCamPos.y - focusPoint.y;
    const minGroundFloorY = Math.max(1.85, focusPoint.y - 0.35);
    const maxCandY =
      baseHorizR < 10.5 && desiredCamPos.y <= 4.5
        ? Math.min(focusPoint.y + 3.2, 4.45)
        : focusPoint.y + 8.5;

    if (centerRayOnly && _prevOccValid && _occReuseFrames < 6) {
      _occCandPos.set(
        focusPoint.x + _prevOccOffX,
        Math.max(minGroundFloorY, focusPoint.y + _prevOccOffY),
        focusPoint.z + _prevOccOffZ
      );
      if (measureOcclusionAlongRay(focusPoint, _occCandPos, 0.3, 0.15) === Infinity) {
        _occReuseFrames++;
        return outCamPos.copy(_occCandPos);
      }
    }

    let bestScore = Infinity;
    let foundClear = false;
    const isCandClear = (cand: THREE.Vector3): boolean =>
      centerRayOnly
        ? measureOcclusionAlongRay(focusPoint, cand, 0.3, 0.15) === Infinity
        : measureCameraFrustumClearance(focusPoint, cand) === Infinity;

    if (directHitDist > minDist + 1.15) {
      const pullDist = directHitDist - 1.15;
      const pullFrac = pullDist / baseDist;
      _occCandPos.set(
        focusPoint.x + baseDx * pullFrac,
        Math.max(minGroundFloorY, focusPoint.y + baseDy * pullFrac),
        focusPoint.z + baseDz * pullFrac
      );
      if (isCandClear(_occCandPos)) {
        foundClear = true;
        _occBestPos.copy(_occCandPos);
        const prefCost = preferredCamPos ? _occCandPos.distanceTo(preferredCamPos) * 0.55 : 0;
        bestScore = (1 - pullFrac) * 6.5 + prefCost;
      }
    }

    for (let dIdx = 0; dIdx < _occDistScales.length; dIdx++) {
      const distScale = _occDistScales[dIdx];
      const candDist = Math.max(minDist, baseDist * distScale);
      const scaleFactor = candDist / baseDist;
      const horizR = Math.max(2.6, baseHorizR * scaleFactor);
      const distPenalty = (1 - scaleFactor) * 8.0;

      if (foundClear && dIdx > 0 && bestScore <= distPenalty) break;
      if (foundClear && bestScore < 2.2) break;

      for (let yIdx = 0; yIdx < _occYOffsets.length; yIdx++) {
        const yOff = _occYOffsets[yIdx];
        const candY = Math.max(minGroundFloorY, focusPoint.y + baseDy * distScale + yOff);
        if (candY > maxCandY) continue;
        const yPenalty = Math.abs(yOff) * 1.4;
        if (foundClear && distPenalty + yPenalty >= bestScore) continue;

        for (let aIdx = 0; aIdx < _occYawOffsets.length; aIdx++) {
          const yawOff = _occYawOffsets[aIdx];
          if (dIdx === 0 && yIdx === 0 && aIdx === 0) continue;
          const flipPenalty = preferredCamPos && Math.abs(yawOff) > 1.6 ? 4.0 : 0;
          const minPossibleScore = distPenalty + yPenalty + Math.abs(yawOff) * 3.8 + flipPenalty;
          if (foundClear && minPossibleScore >= bestScore) continue;

          const az = baseAzimuth + yawOff;
          _occCandPos.set(
            focusPoint.x + Math.sin(az) * horizR,
            candY,
            focusPoint.z + Math.cos(az) * horizR
          );

          if (isCandClear(_occCandPos)) {
            const prefCost = preferredCamPos ? _occCandPos.distanceTo(preferredCamPos) * 0.55 : 0;
            const score = minPossibleScore + prefCost;
            if (!foundClear || score < bestScore) {
              foundClear = true;
              bestScore = score;
              _occBestPos.copy(_occCandPos);
              if (bestScore < 2.2) break;
            }
          }
        }
        if (foundClear && bestScore < 2.2) break;
      }
    }

    if (foundClear) {
      _prevOccValid = true;
      _prevOccOffX = _occBestPos.x - focusPoint.x;
      _prevOccOffY = _occBestPos.y - focusPoint.y;
      _prevOccOffZ = _occBestPos.z - focusPoint.z;
      _occReuseFrames = 0;
      return outCamPos.copy(_occBestPos);
    }

    _prevOccValid = false;
    _occReuseFrames = 0;
    const minSafeFrac = Math.min(0.95, Math.max(0.45, 2.3 / baseDist));
    const safeFrac = THREE.MathUtils.clamp((directHitDist - 0.95) / baseDist, minSafeFrac, 0.95);
    _occHitPos.set(
      focusPoint.x + baseDx * safeFrac,
      Math.max(minGroundFloorY, focusPoint.y + baseDy * safeFrac),
      focusPoint.z + baseDz * safeFrac
    );
    return outCamPos.copy(_occHitPos);
  };

  // =========================================================================
  // 11F. UNIFIED 2D ARCHITECTURAL OBSTACLE & WALL/COLUMN COLLISION RESOLVER
  // =========================================================================
  interface WallAabb {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  }
  interface WallObb {
    cx: number;
    cz: number;
    halfW: number;
    halfD: number;
    cosR: number;
    sinR: number;
  }
  interface PillarCircle {
    x: number;
    z: number;
    r: number;
  }

  const staticAabbs: WallAabb[] = [
    { minX: -3.68, maxX: 3.68, minZ: -4.18, maxZ: 4.18 },
    { minX: -1.45, maxX: 1.45, minZ: 40.75, maxZ: 41.65 },
    { minX: 2.5, maxX: 3.9, minZ: 40.45, maxZ: 42.75 },
    { minX: -78.8, maxX: -77.2, minZ: -1.5, maxZ: 16.0 },
    { minX: -78.8, maxX: -77.2, minZ: 32.0, maxZ: 45.0 },
    { minX: -76.0, maxX: -62.0, minZ: -1.8, maxZ: -0.2 },
    { minX: -76.0, maxX: -43.0, minZ: 44.2, maxZ: 45.8 },
    { minX: 36.8, maxX: 41.6, minZ: 57.1, maxZ: 58.5 },
    { minX: 50.2, maxX: 53.0, minZ: 57.1, maxZ: 58.5 },
    { minX: 36.3, maxX: 37.7, minZ: 49.8, maxZ: 58.4 },
    { minX: masaX + 13.3, maxX: masaX + 14.7, minZ: -80.8, maxZ: -30.6 },
    { minX: masaX + 13.3, maxX: masaX + 14.7, minZ: -25.6, maxZ: -4.4 },
    { minX: masaX + 13.3, maxX: masaX + 14.7, minZ: 4.4, maxZ: 25.6 },
    { minX: masaX + 13.3, maxX: masaX + 14.7, minZ: 30.6, maxZ: 80.8 },
    { minX: masaX - 14.1, maxX: masaX - 4.6, minZ: 80.0, maxZ: 81.6 },
    { minX: masaX + 4.6, maxX: masaX + 14.1, minZ: 80.0, maxZ: 81.6 },
    { minX: masaX - 14.1, maxX: masaX - 4.6, minZ: -81.6, maxZ: -80.0 },
    { minX: masaX + 4.6, maxX: masaX + 14.1, minZ: -81.6, maxZ: -80.0 },
    { minX: masaX - 2.8, maxX: masaX - 2.5, minZ: -57.0, maxZ: -6.0 },
    { minX: masaX + 2.5, maxX: masaX + 2.8, minZ: -57.0, maxZ: -6.0 },
    { minX: masaX - 2.8, maxX: masaX - 2.5, minZ: 6.0, maxZ: 57.0 },
    { minX: masaX + 2.5, maxX: masaX + 2.8, minZ: 6.0, maxZ: 57.0 },
    // Inner Hall North Courtyard Wall (z = -102, open at Central Nave & Sky-Bridge Portals)
    { minX: -71.2, maxX: -18.3, minZ: -102.9, maxZ: -101.1 },
    { minX: -11.7, maxX: -5.6, minZ: -102.9, maxZ: -101.1 },
    { minX: 5.6, maxX: 11.7, minZ: -102.9, maxZ: -101.1 },
    { minX: 18.3, maxX: 56.2, minZ: -102.9, maxZ: -101.1 },
    // Inner Hall West Shoulder Walls (open at Gate 160 z = -86)
    { minX: -76.9, maxX: -75.1, minZ: -99.2, maxZ: -89.3 },
    { minX: -76.9, maxX: -75.1, minZ: -82.7, maxZ: -59.8 },
    { minX: -76.2, maxX: -55.8, minZ: -60.9, maxZ: -59.1 },
    // Inner Hall East Wall (open at Gate 119 z = -86)
    { minX: 55.1, maxX: 56.9, minZ: -102.2, maxZ: -89.3 },
    { minX: 55.1, maxX: 56.9, minZ: -82.7, maxZ: -74.8 },
    // Inner Hall South Walls linking into Northern Riwaq
    { minX: -56.2, maxX: -41.4, minZ: -60.9, maxZ: -59.1 },
    { minX: -36.6, maxX: -22.8, minZ: -60.9, maxZ: -59.1 },
    { minX: 19.8, maxX: 39.6, minZ: -60.9, maxZ: -59.1 },
    { minX: 44.4, maxX: 51.2, minZ: -60.9, maxZ: -59.1 },
    // Forecourt Side Recessed Courtyard Bays
    { minX: 53.1, maxX: 54.9, minZ: -124.2, maxZ: -101.8 },
    { minX: -74.9, maxX: -73.1, minZ: -110.2, maxZ: -101.8 },
    // Two East Mas'a Protruding Escalator / Service Bays
    { minX: masaX + (HARAM_DIMENSIONS.masaWidth + 1.5) / 2 - 0.3, maxX: masaX + (HARAM_DIMENSIONS.masaWidth + 1.5) / 2 + 4.1, minZ: -18.3, maxZ: -10.7 },
    { minX: masaX + (HARAM_DIMENSIONS.masaWidth + 1.5) / 2 - 0.3, maxX: masaX + (HARAM_DIMENSIONS.masaWidth + 1.5) / 2 + 4.1, minZ: 10.7, maxZ: 18.3 },
    // Marwah Northern Vestibule Wings flanking Gate 25
    { minX: masaX - 13.6, maxX: masaX - 4.8, minZ: -86.9, maxZ: -80.7 },
    { minX: masaX + 4.8, maxX: masaX + 13.6, minZ: -86.9, maxZ: -80.7 },
    { minX: BARBER_CENTER_X - 5.65, maxX: BARBER_CENTER_X + 5.65, minZ: BARBER_CENTER_Z - 4.25, maxZ: BARBER_CENTER_Z - 3.6 },
    { minX: BARBER_CENTER_X - 5.65, maxX: BARBER_CENTER_X - 5.05, minZ: BARBER_CENTER_Z - 4.2, maxZ: BARBER_CENTER_Z + 4.2 },
    { minX: BARBER_CENTER_X + 5.05, maxX: BARBER_CENTER_X + 5.65, minZ: BARBER_CENTER_Z - 4.2, maxZ: BARBER_CENTER_Z + 4.2 },
    { minX: BARBER_CENTER_X - 5.65, maxX: BARBER_CENTER_X - 1.75, minZ: BARBER_CENTER_Z + 3.65, maxZ: BARBER_CENTER_Z + 4.25 },
    { minX: BARBER_CENTER_X + 1.75, maxX: BARBER_CENTER_X + 5.65, minZ: BARBER_CENTER_Z + 3.65, maxZ: BARBER_CENTER_Z + 4.25 },
  ];

  [-62, -71].forEach((fx) => {
    [7, 16, 32, 40].forEach((fz) => {
      staticAabbs.push({ minX: fx - 0.78, maxX: fx + 0.78, minZ: fz - 0.78, maxZ: fz + 0.78 });
    });
  });

  for (let i = 0; i < 27; i++) {
    const pz = -76.96 + i * 5.92;
    if (i !== 4 && i !== 22) {
      staticAabbs.push(
        { minX: masaX - 13.15 - 0.72, maxX: masaX - 13.15 + 0.72, minZ: pz - 0.72, maxZ: pz + 0.72 }
      );
    }
    staticAabbs.push(
      { minX: masaX + 13.15 - 0.72, maxX: masaX + 13.15 + 0.72, minZ: pz - 0.72, maxZ: pz + 0.72 }
    );
    const isSafaViewingBay = i >= 23 && i <= 25;
    const isMarwahViewingBay = i >= 1 && i <= 3;
    const isDefinedPortal = i === 4 || i === 22;
    if (isSafaViewingBay || isMarwahViewingBay) {
      staticAabbs.push(
        { minX: masaX - 14.0 - 0.52, maxX: masaX - 14.0 + 0.52, minZ: pz - 2.96, maxZ: pz - 2.15 },
        { minX: masaX - 14.0 - 0.52, maxX: masaX - 14.0 + 0.52, minZ: pz + 2.15, maxZ: pz + 2.96 }
      );
    } else if (isDefinedPortal) {
      staticAabbs.push(
        { minX: masaX - 14.0 - 0.68, maxX: masaX - 14.0 + 0.68, minZ: pz - 2.96, maxZ: pz - 1.84 },
        { minX: masaX - 14.0 - 0.68, maxX: masaX - 14.0 + 0.68, minZ: pz + 1.84, maxZ: pz + 2.96 }
      );
    } else {
      staticAabbs.push({
        minX: masaX - 14.65,
        maxX: masaX - 13.55,
        minZ: pz - 2.97,
        maxZ: pz + 2.97,
      });
    }
  }

  centralColStations.forEach((cz) => {
    [-2.65, 2.65].forEach((ox) => {
      const cx = masaX + ox;
      staticAabbs.push({ minX: cx - 0.54, maxX: cx + 0.54, minZ: cz - 0.54, maxZ: cz + 0.54 });
    });
  });

  expColCoords.forEach(([cx, cz]) => {
    staticAabbs.push({ minX: cx - 1.08, maxX: cx + 1.08, minZ: cz - 1.08, maxZ: cz + 1.08 });
  });

  minaretPlacements.forEach(({ x: mx, z: mz, tier }) => {
    const half = tier === 'colossal' ? 2.4 : tier === 'classic' ? 1.85 : 1.3;
    staticAabbs.push({ minX: mx - half, maxX: mx + half, minZ: mz - half, maxZ: mz + half });
  });

  const staticObbs: WallObb[] = [];
  const pushObb = (cx: number, cz: number, halfW: number, halfD: number, rotY: number) => {
    staticObbs.push({ cx, cz, halfW, halfD, cosR: Math.cos(rotY), sinR: Math.sin(rotY) });
  };
  wallBayCoords.forEach(([wx, wz, ry, bayW]) => {
    pushObb(wx, wz, bayW * 0.5, 0.72, ry);
  });
  curbCoords.forEach(([cx, cz, ry]) => {
    pushObb(cx, cz, 2.1, 0.28, ry);
  });
  gateJambObbs.forEach((g) => {
    pushObb(g.cx, g.cz, g.halfW, g.halfD, g.rotY);
  });
  archPierObbs.forEach((p) => {
    pushObb(p.cx, p.cz, p.halfW, p.halfD, p.rotY);
  });
  colmanRacks.forEach((r) => {
    pushObb(r.x, r.z, 1.06, 0.34, r.rotY);
  });
  drinkingFountains.forEach((f) => {
    pushObb(f.x, f.z, 1.06, 0.34, f.rotY);
  });
  const pushWallSegObb = (x1: number, z1: number, x2: number, z2: number, halfThick = 0.85) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.1) return;
    pushObb((x1 + x2) * 0.5, (z1 + z2) * 0.5, len * 0.5, halfThick, Math.atan2(-dz, dx));
  };

  // West Shoulder diagonal bevel
  pushWallSegObb(-76.0, -99.0, -71.0, -102.0);
  // Outer Crescent Perimeter Facades (open at Gate 100 [-8.5..8.5], Gate 104 [26..34], Gate 142 [-34..-26])
  pushWallSegObb(-12.0, -155.0, -8.5, -155.0);
  pushWallSegObb(8.5, -155.0, 12.0, -155.0);
  pushWallSegObb(12.0, -155.0, 26.0, -152.3);
  pushWallSegObb(34.0, -150.8, 36.0, -150.5);
  pushWallSegObb(36.0, -150.5, 54.0, -134.0);
  pushWallSegObb(54.0, -134.0, 54.0, -116.0);
  pushWallSegObb(-12.0, -155.0, -26.0, -152.3);
  pushWallSegObb(-34.0, -150.8, -36.0, -150.5);
  pushWallSegObb(-36.0, -150.5, -58.0, -141.0);
  pushWallSegObb(-58.0, -141.0, -78.0, -128.0);
  pushWallSegObb(-78.0, -128.0, -92.0, -112.0);
  pushWallSegObb(-92.0, -112.0, -92.0, -100.0);
  pushWallSegObb(-92.0, -100.0, -74.0, -100.0);
  // Outer Crescent Inner Courtyard Facades (open at central aisle & sky-bridge portals)
  pushWallSegObb(47.0, -116.0, 47.0, -123.0);
  pushWallSegObb(47.0, -123.0, 34.0, -129.0);
  pushWallSegObb(34.0, -129.0, 18.0, -131.5);
  pushWallSegObb(11.2, -132.0, 5.8, -132.0);
  pushWallSegObb(-5.8, -132.0, -11.2, -132.0);
  pushWallSegObb(-18.0, -131.5, -34.0, -129.0);
  pushWallSegObb(-34.0, -129.0, -58.0, -122.0);
  pushWallSegObb(-58.0, -122.0, -74.0, -110.0);
  pushWallSegObb(-74.0, -110.0, -74.0, -100.0);

  [
    [-74, 68, Math.PI / 5],
    [91, 82, -Math.PI / 6],
    [-94, -64, Math.PI / 2],
    [96, -94, Math.PI / 2],
  ].forEach(([px, pz, ry]) => {
    pushObb(px, pz, 5.05, 3.3, ry);
  });

  const staticCircles: PillarCircle[] = [
    { x: HARAM_DIMENSIONS.maqamX, z: HARAM_DIMENSIONS.maqamZ, r: 1.08 },
    { x: -4.275, z: -4.45, r: 0.42 },
    { x: 4.275, z: -4.45, r: 0.42 },
    { x: masaX, z: 71.8, r: 4.5 },
    { x: masaX, z: -71.8, r: 4.5 },
  ];
  pillarPositions.forEach(([px, pz]) => {
    staticCircles.push({ x: px, z: pz, r: 1.08 });
  });
  umbrellaPositions.forEach(([ux, uz]) => {
    staticCircles.push({ x: ux, z: uz, r: 1.38 });
  });
  plazaLampCoords.forEach(([lx, lz]) => {
    staticCircles.push({ x: lx, z: lz, r: 0.34 });
  });

  const resolveArchitectureCollision = (pos: THREE.Vector3, bodyRadius: number) => {
    let x = pos.x;
    let z = pos.z;

    for (let iter = 0; iter < 2; iter++) {
      const hdx = x;
      const hdz = z + 4.45;
      if (hdz <= 0) {
        const hd = Math.hypot(hdx, hdz);
        if (hd > 0.001 && hd > 3.9 - bodyRadius && hd < 4.65 + bodyRadius) {
          const targetR = hd < 4.275 ? 3.9 - bodyRadius : 4.65 + bodyRadius;
          x = (hdx / hd) * targetR;
          z = -4.45 + (hdz / hd) * targetR;
        }
      }

      for (let i = 0; i < staticAabbs.length; i++) {
        const b = staticAabbs[i];
        if (
          x + bodyRadius <= b.minX ||
          x - bodyRadius >= b.maxX ||
          z + bodyRadius <= b.minZ ||
          z - bodyRadius >= b.maxZ
        ) {
          continue;
        }
        const cx = THREE.MathUtils.clamp(x, b.minX, b.maxX);
        const cz = THREE.MathUtils.clamp(z, b.minZ, b.maxZ);
        const dx = x - cx;
        const dz = z - cz;
        const distSq = dx * dx + dz * dz;
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          if (dist < bodyRadius) {
            const push = (bodyRadius - dist) / dist;
            x += dx * push;
            z += dz * push;
          }
        } else {
          const penL = x - b.minX;
          const penR = b.maxX - x;
          const penT = z - b.minZ;
          const penB = b.maxZ - z;
          const minPen = Math.min(penL, penR, penT, penB);
          if (minPen === penL) x = b.minX - bodyRadius;
          else if (minPen === penR) x = b.maxX + bodyRadius;
          else if (minPen === penT) z = b.minZ - bodyRadius;
          else z = b.maxZ + bodyRadius;
        }
      }

      for (let i = 0; i < staticObbs.length; i++) {
        const o = staticObbs[i];
        const rx = x - o.cx;
        const rz = z - o.cz;
        const maxReach = o.halfW + o.halfD + bodyRadius;
        if (Math.abs(rx) > maxReach || Math.abs(rz) > maxReach) continue;

        const lx = rx * o.cosR - rz * o.sinR;
        const lz = rx * o.sinR + rz * o.cosR;
        if (Math.abs(lx) >= o.halfW + bodyRadius || Math.abs(lz) >= o.halfD + bodyRadius) {
          continue;
        }
        const clx = THREE.MathUtils.clamp(lx, -o.halfW, o.halfW);
        const clz = THREE.MathUtils.clamp(lz, -o.halfD, o.halfD);
        const dlx = lx - clx;
        const dlz = lz - clz;
        const dSq = dlx * dlx + dlz * dlz;
        let nlx = lx;
        let nlz = lz;
        if (dSq > 1e-6) {
          const d = Math.sqrt(dSq);
          if (d < bodyRadius) {
            const push = (bodyRadius - d) / d;
            nlx += dlx * push;
            nlz += dlz * push;
          }
        } else {
          const penW = o.halfW - Math.abs(lx);
          const penD = o.halfD - Math.abs(lz);
          if (penW < penD) {
            nlx = (lx >= 0 ? 1 : -1) * (o.halfW + bodyRadius);
          } else {
            nlz = (lz >= 0 ? 1 : -1) * (o.halfD + bodyRadius);
          }
        }
        x = o.cx + (nlx * o.cosR + nlz * o.sinR);
        z = o.cz + (-nlx * o.sinR + nlz * o.cosR);
      }

      for (let i = 0; i < staticCircles.length; i++) {
        const c = staticCircles[i];
        const dx = x - c.x;
        const dz = z - c.z;
        const minD = c.r + bodyRadius;
        if (Math.abs(dx) >= minD || Math.abs(dz) >= minD) continue;
        const dSq = dx * dx + dz * dz;
        if (dSq < minD * minD) {
          const d = Math.sqrt(dSq);
          if (d > 1e-4) {
            const s = minD / d;
            x = c.x + dx * s;
            z = c.z + dz * s;
          } else {
            z = c.z + minD;
          }
        }
      }
    }

    pos.x = x;
    pos.z = z;
  };

  const _walkResolveOut = new THREE.Vector3();
  const resolveWalkCollision = (
    x: number,
    z: number,
    bodyRadius = 0.72,
    out = _walkResolveOut
  ): THREE.Vector3 => {
    out.set(
      THREE.MathUtils.clamp(x, -110, 120),
      0,
      THREE.MathUtils.clamp(z, -182, 122)
    );
    resolveArchitectureCollision(out, bodyRadius);
    out.y = getHaramGroundHeightAt(out.x, out.z);
    return out;
  };

  const resolveMatafCollisions = (
    pos: THREE.Vector3,
    minHeroDist: number,
    avoidStationaryHero: boolean
  ) => {
    const clearObstacleOutward = (ox: number, oz: number, minDist: number) => {
      const dx = pos.x - ox;
      const dz = pos.z - oz;
      if (dx * dx + dz * dz >= minDist * minDist) return;
      const r = Math.hypot(pos.x, pos.z) || 1;
      const rx = pos.x / r;
      const rz = pos.z / r;
      const proj = ox * rx + oz * rz;
      const perpSq = Math.max(0, ox * ox + oz * oz - proj * proj);
      const radClear = Math.sqrt(Math.max(0, minDist * minDist - perpSq));
      const rOut = proj + radClear + 0.04;
      if (rOut > r) {
        pos.x = rx * rOut;
        pos.z = rz * rOut;
      }
    };

    const clearCircularObstacle = (ox: number, oz: number, minDist: number) => {
      const dx = pos.x - ox;
      const dz = pos.z - oz;
      if (dx * dx + dz * dz >= minDist * minDist) return;
      const r = Math.hypot(pos.x, pos.z) || 1;
      const rx = pos.x / r;
      const rz = pos.z / r;
      const proj = ox * rx + oz * rz;
      const perpSq = Math.max(0, ox * ox + oz * oz - proj * proj);
      const radClear = Math.sqrt(Math.max(0, minDist * minDist - perpSq));
      if (r < proj) {
        const rIn = Math.max(0.5, proj - radClear - 0.04);
        if (rIn < r) {
          pos.x = rx * rIn;
          pos.z = rz * rIn;
        }
      } else {
        const rOut = proj + radClear + 0.04;
        if (rOut > r) {
          pos.x = rx * rOut;
          pos.z = rz * rOut;
        }
      }
    };

    clearCircularObstacle(HARAM_DIMENSIONS.maqamX, HARAM_DIMENSIONS.maqamZ, 1.52);

    if (avoidStationaryHero) {
      const heroState = ctx.hero.state;
      const dx = pos.x - heroState.x;
      const dz = pos.z - heroState.z;
      const dist = Math.hypot(dx, dz);
      const softZone = minHeroDist + 1.25;
      if (dist < softZone) {
        const rPos = Math.hypot(pos.x, pos.z) || 1;
        const rx = pos.x / rPos;
        const rz = pos.z / rPos;
        const yieldMag = smoothstep01(softZone, minHeroDist * 0.45, dist) * (minHeroDist * 0.85);
        pos.x += rx * yieldMag;
        pos.z += rz * yieldMag;
      }
      clearObstacleOutward(heroState.x, heroState.z, minHeroDist);
    }

    const rFinal = Math.hypot(pos.x, pos.z) || 1;
    const thetaFinal = Math.atan2(pos.z, pos.x);
    const minSanctuaryR = getKaabaSanctuaryBoundaryR(thetaFinal) + 0.72;
    if (rFinal < minSanctuaryR) {
      const rx = pos.x / rFinal;
      const rz = pos.z / rFinal;
      pos.x = rx * minSanctuaryR;
      pos.z = rz * minSanctuaryR;
    }

    clearCircularObstacle(HARAM_DIMENSIONS.maqamX, HARAM_DIMENSIONS.maqamZ, 1.48);
  };

  const resolveMasaCollisions = (
    pos: THREE.Vector3,
    isGoingNorth: boolean,
    minHeroDist: number,
    avoidStationaryHero: boolean,
    maxExtentZ = MASA_RAMP_END_Z
  ) => {
    const inCorridor = Math.abs(pos.z) < 57.5;
    const minX = inCorridor ? (isGoingNorth ? 77.15 : 61.7) : 62.2;
    const maxX = inCorridor ? (isGoingNorth ? 85.1 : 69.65) : 84.6;
    pos.x = THREE.MathUtils.clamp(pos.x, minX, maxX);
    pos.z = THREE.MathUtils.clamp(pos.z, -maxExtentZ, maxExtentZ);

    if (!avoidStationaryHero) return;

    const heroState = ctx.hero.state;
    const dx = pos.x - heroState.x;
    const dz = pos.z - heroState.z;
    const dist = Math.hypot(dx, dz);
    const softZone = minHeroDist + 1.4;

    if (dist < softZone) {
      const spaceLeft = pos.x - minX;
      const spaceRight = maxX - pos.x;
      const latDir =
        Math.abs(dx) > 0.25
          ? Math.sign(dx)
          : spaceRight >= spaceLeft
            ? 1
            : -1;
      const yieldFactor = smoothstep01(softZone, minHeroDist * 0.35, dist);
      pos.x = THREE.MathUtils.clamp(pos.x + latDir * yieldFactor * 2.0, minX, maxX);

      const dx2 = pos.x - heroState.x;
      const dz2 = pos.z - heroState.z;
      const d2 = Math.hypot(dx2, dz2);
      if (d2 < minHeroDist) {
        const needZ = Math.sqrt(Math.max(0, minHeroDist * minHeroDist - dx2 * dx2));
        let signZ = dz2 >= 0 ? 1 : -1;
        if (heroState.z > maxExtentZ - 1.0) signZ = -1;
        else if (heroState.z < -maxExtentZ + 1.0) signZ = 1;
        let candZ = heroState.z + signZ * needZ;
        if (candZ > maxExtentZ || candZ < -maxExtentZ) {
          candZ = THREE.MathUtils.clamp(heroState.z - signZ * needZ, -maxExtentZ, maxExtentZ);
        }
        pos.z = candZ;
      }
    }
  };

  ctx.terrain.isWorldPointVisible = isWorldPointVisible;
  ctx.terrain.resolveTourCameraOcclusion = resolveTourCameraOcclusion;
  ctx.terrain.resolveArchitectureCollision = resolveArchitectureCollision;
  ctx.terrain.resolveWalkCollision = resolveWalkCollision;
  ctx.terrain.resolveMatafCollisions = resolveMatafCollisions;
  ctx.terrain.resolveMasaCollisions = resolveMasaCollisions;
}
