import * as THREE from 'three';
import { evaluateSalahCycle } from '../haramCharacters3D';
import type { CarpetWorshipperSeed, WalkingCrowdSeed } from './typesAndPaths';
import type { HaramSceneContext } from './materialsAndContext';

export function initCrowdPoses(ctx: HaramSceneContext): void {
  const { dummy: _dummy } = ctx;
  const { isInsideHaramInterior } = ctx.terrain;
  const _salahPose = evaluateSalahCycle(0);
  const {
    crowdHeadInst,
    crowdFaceScleraInst,
    crowdFaceInst,
    crowdFaceGlintInst,
    crowdFaceLipsInst,
    crowdBeardInst,
    crowdLightBeardInst,
    crowdMustacheInst,
    crowdTorsoInst,
    crowdShirtTorsoInst,
    crowdSuitJacketInst,
    crowdIzarInst,
    crowdThobeInst,
    crowdTrouserPelvisInst,
    crowdTrouserLegLInst,
    crowdTrouserLegRInst,
    crowdAbayaInst,
    crowdHijabInst,
    crowdKhimarInst,
    crowdNiqabInst,
    crowdHairInst,
    crowdShortHairInst,
    crowdTaqiyahInst,
    crowdShemaghInst,
    crowdAgalInst,
    crowdSashInst,
    crowdArmLInst,
    crowdArmRInst,
    crowdShortSleeveLInst,
    crowdShortSleeveRInst,
    crowdHandLInst,
    crowdHandRInst,
    crowdLegLInst,
    crowdLegRInst,
    crowdSandalLInst,
    crowdSandalRInst,
    crowdSneakerLInst,
    crowdSneakerRInst,
    crowdDressShoeLInst,
    crowdDressShoeRInst,
    crowdFemaleFlatLInst,
    crowdFemaleFlatRInst,
    crowdCaneInst,
    crowdCupInst,
    crowdInstList,
    crowdHeadLowInst,
    crowdTorsoLowInst,
    crowdIzarLowInst,
    crowdThobeLowInst,
    crowdTrouserPelvisLowInst,
    crowdAbayaLowInst,
    crowdHijabLowInst,
    crowdKhimarLowInst,
    crowdArmLLowInst,
    crowdArmRLowInst,
    crowdHandLLowInst,
    crowdHandRLowInst,
    crowdLegLLowInst,
    crowdLegRLowInst,
    crowdLowInstList,
    crowdShadowInst,
  } = ctx.crowd.walkInsts;

  const {
    seatHeadInst,
    seatFaceScleraInst,
    seatFaceInst,
    seatFaceGlintInst,
    seatFaceLipsInst,
    seatBeardInst,
    seatLightBeardInst,
    seatMustacheInst,
    seatTorsoInst,
    seatShirtTorsoInst,
    seatSuitJacketInst,
    seatIzarInst,
    seatThobeInst,
    seatThobeLowerInst,
    seatTrouserPelvisInst,
    seatTrouserLegLInst,
    seatTrouserLegRInst,
    seatAbayaInst,
    seatAbayaLowerInst,
    seatLowerInst,
    seatHijabInst,
    seatKhimarInst,
    seatNiqabInst,
    seatHairInst,
    seatTaqiyahInst,
    seatShemaghInst,
    seatAgalInst,
    seatArmLInst,
    seatArmRInst,
    seatShortSleeveLInst,
    seatShortSleeveRInst,
    seatHandLInst,
    seatHandRInst,
    seatLegLInst,
    seatLegRInst,
    seatMushafCoverInst,
    seatMushafPagesInst,
    seatRehalInst,
    seatedInstList,
    seatHeadLowInst,
    seatTorsoLowInst,
    seatIzarLowInst,
    seatThobeLowInst,
    seatThobeLowerLowInst,
    seatTrouserPelvisLowInst,
    seatAbayaLowInst,
    seatAbayaLowerLowInst,
    seatLowerLowInst,
    seatHijabLowInst,
    seatKhimarLowInst,
    seatArmLLowInst,
    seatArmRLowInst,
    seatHandLLowInst,
    seatHandRLowInst,
    seatLegLLowInst,
    seatLegRLowInst,
    seatedLowInstList,
    seatShadowInst,
  } = ctx.crowd.seatInsts;

  const { walkerLodState, seatLodState, totalWalkers, totalSeated } = ctx.crowd;

  const walkerActiveBucket = new Uint8Array(totalWalkers);
  const walkerShadowActive = new Uint8Array(totalWalkers);
  const walkerFaceActive = new Uint8Array(totalWalkers);
  const walkerCupActive = new Uint8Array(totalWalkers);
  const walkerCaneActive = new Uint8Array(totalWalkers);
  let walkHighCount = 0;
  let walkLowCount = 0;
  let walkShadowCount = 0;
  let walkFaceCount = 0;
  let walkCupCount = 0;
  let walkCaneCount = 0;
  let walkHighDirty = false;
  let walkFaceDirty = false;
  let walkLowDirty = false;
  let walkShadowDirty = false;

  const seatActiveBucket = new Uint8Array(totalSeated);
  const seatShadowActive = new Uint8Array(totalSeated);
  const seatFaceActive = new Uint8Array(totalSeated);
  const seatMushafActive = new Uint8Array(totalSeated);
  const seatRehalActive = new Uint8Array(totalSeated);
  let seatHighCount = 0;
  let seatLowCount = 0;
  let seatShadowCount = 0;
  let seatFaceCount = 0;
  let seatMushafCount = 0;
  let seatRehalCount = 0;
  let seatHighDirty = false;
  let seatFaceDirty = false;
  let seatLowDirty = false;
  let seatShadowDirty = false;

  _dummy.position.set(0, -100, 0);
  _dummy.rotation.set(0, 0, 0);
  _dummy.scale.set(0, 0, 0);
  _dummy.updateMatrix();
  const _zeroMat = _dummy.matrix.clone();

  const _zeroEl = _zeroMat.elements;

  const clearInstList = (list: THREE.InstancedMesh[], idx: number) => {
    const base = idx * 16;
    for (let k = 0; k < list.length; k++) {
      (list[k].instanceMatrix.array as Float32Array).set(_zeroEl, base);
    }
  };

  let _pIdx = 0;
  let _pWx = 0;
  let _pWy = 0;
  let _pWz = 0;
  let _pYaw = 0;
  let _pCosY = 1;
  let _pSinY = 0;
  let _pScW = 1;
  let _pScH = 1;
  let _pBob = 0;

  const writeFastMatrix = (
    inst: THREE.InstancedMesh,
    idx: number,
    px: number,
    py: number,
    pz: number,
    rx: number,
    ryOffset: number,
    rz: number,
    scaleX: number,
    scaleY: number,
    scaleZ: number
  ) => {
    const te = inst.instanceMatrix.array as Float32Array;
    const o = idx * 16;
    const c = ryOffset === 0 ? _pCosY : Math.cos(_pYaw + ryOffset);
    const d = ryOffset === 0 ? _pSinY : Math.sin(_pYaw + ryOffset);

    if (rx === 0 && rz === 0) {
      te[o] = c * scaleX;
      te[o + 1] = 0;
      te[o + 2] = -d * scaleX;
      te[o + 3] = 0;

      te[o + 4] = 0;
      te[o + 5] = scaleY;
      te[o + 6] = 0;
      te[o + 7] = 0;

      te[o + 8] = d * scaleZ;
      te[o + 9] = 0;
      te[o + 10] = c * scaleZ;
      te[o + 11] = 0;
    } else {
      const a = rx === 0 ? 1 : Math.cos(rx);
      const b = rx === 0 ? 0 : Math.sin(rx);
      const e = rz === 0 ? 1 : Math.cos(rz);
      const f = rz === 0 ? 0 : Math.sin(rz);
      const ce = c * e;
      const cf = c * f;
      const de = d * e;
      const df = d * f;

      te[o] = (ce + df * b) * scaleX;
      te[o + 1] = a * f * scaleX;
      te[o + 2] = (cf * b - de) * scaleX;
      te[o + 3] = 0;

      te[o + 4] = (de * b - cf) * scaleY;
      te[o + 5] = a * e * scaleY;
      te[o + 6] = (df + ce * b) * scaleY;
      te[o + 7] = 0;

      te[o + 8] = a * d * scaleZ;
      te[o + 9] = -b * scaleZ;
      te[o + 10] = a * c * scaleZ;
      te[o + 11] = 0;
    }

    te[o + 12] = px;
    te[o + 13] = py;
    te[o + 14] = pz;
    te[o + 15] = 1;
  };

  const place = (
    inst: THREE.InstancedMesh,
    lx: number,
    ly: number,
    lz: number,
    rx: number,
    ryOffset: number,
    rz: number,
    sx: number,
    sy: number,
    sz: number
  ) => {
    if (sx <= 0.001 || sy <= 0.001 || sz <= 0.001) {
      (inst.instanceMatrix.array as Float32Array).set(_zeroEl, _pIdx * 16);
      return;
    }
    writeFastMatrix(
      inst,
      _pIdx,
      _pWx + (lx * _pCosY + lz * _pSinY) * _pScW,
      _pWy + ly * _pScH + _pBob * _pScH,
      _pWz + (-lx * _pSinY + lz * _pCosY) * _pScW,
      rx,
      ryOffset,
      rz,
      sx * _pScW,
      sy * _pScH,
      sz * _pScW
    );
  };

  const _pose = {
    hasCustomPose: false,
    leanX: 0,
    headRx: 0,
    headRy: 0,
    armLRx: 0,
    armLRy: 0,
    armLRz: 0.07,
    armRRx: 0,
    armRRy: 0,
    armRRz: -0.07,
    showCup: false,
  };
  ctx.crowd.poseState = _pose;

  const writeWalkerParts = (
    idx: number,
    seed: WalkingCrowdSeed,
    wx: number,
    wy: number,
    wz: number,
    yaw: number,
    swing: number,
    bob: number,
    harwalahLean: boolean,
    groundSlopeZ = 0,
    lodMode: 0 | 1 | 2 = 0,
    showFaceDetails = true
  ) => {
    const scH = seed.heightScale;
    const scW = seed.widthScale;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const leanX = _pose.hasCustomPose
      ? _pose.leanX
      : seed.isElderly
        ? 0.14
        : harwalahLean
          ? 0.09
          : 0.02;
    const leanZ = leanX * 0.35;

    const isHiddenOffscreen = wx < -9000 || wy < -50 || lodMode === 2;
    const prevLod = walkerLodState[idx];
    const prevBucket = walkerActiveBucket[idx];
    if (isHiddenOffscreen) {
      if (prevBucket === 1) {
        clearInstList(crowdInstList, idx);
        walkHighCount--;
        walkHighDirty = true;
        if (walkerFaceActive[idx]) {
          walkerFaceActive[idx] = 0;
          walkFaceCount--;
          walkFaceDirty = true;
        }
        if (walkerCupActive[idx]) {
          walkerCupActive[idx] = 0;
          walkCupCount--;
        }
        if (walkerCaneActive[idx]) {
          walkerCaneActive[idx] = 0;
          walkCaneCount--;
        }
      } else if (prevBucket === 2) {
        clearInstList(crowdLowInstList, idx);
        walkLowCount--;
        walkLowDirty = true;
      } else if (prevLod !== 2) {
        clearInstList(crowdInstList, idx);
        clearInstList(crowdLowInstList, idx);
        walkHighDirty = true;
        walkFaceDirty = true;
        walkLowDirty = true;
      }
      if (walkerShadowActive[idx] || prevLod !== 2) {
        (crowdShadowInst.instanceMatrix.array as Float32Array).set(_zeroEl, idx * 16);
        if (walkerShadowActive[idx]) {
          walkerShadowActive[idx] = 0;
          walkShadowCount--;
        }
        walkShadowDirty = true;
      }
      walkerActiveBucket[idx] = 0;
      walkerLodState[idx] = 2;
      return;
    }
    if (lodMode === 1) {
      if (prevBucket === 1) {
        clearInstList(crowdInstList, idx);
        walkHighCount--;
        walkHighDirty = true;
        if (walkerFaceActive[idx]) {
          walkerFaceActive[idx] = 0;
          walkFaceCount--;
          walkFaceDirty = true;
        }
        if (walkerCupActive[idx]) {
          walkerCupActive[idx] = 0;
          walkCupCount--;
        }
        if (walkerCaneActive[idx]) {
          walkerCaneActive[idx] = 0;
          walkCaneCount--;
        }
      }
      if (prevBucket !== 2) {
        walkLowCount++;
        walkerActiveBucket[idx] = 2;
      }
      walkerLodState[idx] = 1;
      walkLowDirty = true;
    } else {
      if (prevBucket === 2) {
        clearInstList(crowdLowInstList, idx);
        walkLowCount--;
        walkLowDirty = true;
      }
      if (prevBucket !== 1) {
        walkHighCount++;
        walkerActiveBucket[idx] = 1;
      }
      walkerLodState[idx] = 0;
      walkHighDirty = true;
    }

    _pIdx = idx;
    _pWx = wx;
    _pWy = wy;
    _pWz = wz;
    _pYaw = yaw;
    _pCosY = cosY;
    _pSinY = sinY;
    _pScW = scW;
    _pScH = scH;
    _pBob = bob;

    const absSlopeZ = Math.abs(groundSlopeZ);
    const slopeAng = groundSlopeZ === 0 ? 0 : Math.atan(groundSlopeZ);
    const shadowRx = slopeAng === 0 ? 0 : -slopeAng * cosY;
    const shadowRz = slopeAng === 0 ? 0 : -slopeAng * sinY;
    writeFastMatrix(
      crowdShadowInst,
      idx,
      wx,
      wy + 0.016 + absSlopeZ * 0.14,
      wz,
      shadowRx,
      0,
      shadowRz,
      0.74 * scW,
      1,
      0.78 * scW
    );
    if (!walkerShadowActive[idx]) {
      walkerShadowActive[idx] = 1;
      walkShadowCount++;
    }
    walkShadowDirty = true;

    const legSwing = seed.isFemale ? swing * 0.14 : swing;
    const armSwing = seed.isFemale ? swing * 0.35 : swing * 0.72;

    const headZ = leanZ * 1.45 + (seed.isFemale ? 0.010 : 0);
    const hRx = _pose.hasCustomPose ? _pose.headRx + leanX * 0.3 : leanX * 0.4;
    const hRy = _pose.hasCustomPose ? _pose.headRy : 0;
    const hs = seed.isChild ? 1.18 : 1;

    const usesTrousers =
      !seed.isFemale &&
      !seed.isIhram &&
      (seed.maleOutfit === 'shirt_trousers' ||
        seed.maleOutfit === 'tshirt_jeans' ||
        seed.maleOutfit === 'formal_suit' ||
        seed.maleOutfit === 'tracksuit');

    if (lodMode === 1) {
      place(crowdHeadLowInst, 0, 1.56, headZ, hRx, hRy, 0, hs, hs, hs);
      if (seed.isFemale) {
        crowdTorsoLowInst.setMatrixAt(idx, _zeroMat);
        crowdIzarLowInst.setMatrixAt(idx, _zeroMat);
        crowdThobeLowInst.setMatrixAt(idx, _zeroMat);
        crowdTrouserPelvisLowInst.setMatrixAt(idx, _zeroMat);
        place(crowdAbayaLowInst, 0, 0, 0, 0, 0, 0, 1, 1, 1);
        place(crowdHijabLowInst, 0, 1.56, headZ, hRx, hRy, 0, hs, hs, hs);
        place(crowdKhimarLowInst, 0, 1.345, leanZ * 1.15, leanX * 0.45, 0, 0, 1, 1, 1);
      } else {
        place(crowdTorsoLowInst, 0, 1.16, leanZ, leanX, 0, 0, 1, 1, 1);
        crowdAbayaLowInst.setMatrixAt(idx, _zeroMat);
        crowdHijabLowInst.setMatrixAt(idx, _zeroMat);
        crowdKhimarLowInst.setMatrixAt(idx, _zeroMat);
        if (seed.isIhram) {
          place(crowdIzarLowInst, 0, 0, 0, 0, 0, 0, 1, 1, 1);
          crowdThobeLowInst.setMatrixAt(idx, _zeroMat);
          crowdTrouserPelvisLowInst.setMatrixAt(idx, _zeroMat);
        } else if (usesTrousers) {
          crowdIzarLowInst.setMatrixAt(idx, _zeroMat);
          crowdThobeLowInst.setMatrixAt(idx, _zeroMat);
          place(crowdTrouserPelvisLowInst, 0, 0, 0, 0, 0, 0, 1, 1, 1);
        } else {
          crowdIzarLowInst.setMatrixAt(idx, _zeroMat);
          place(crowdThobeLowInst, 0, 0, 0, 0, 0, 0, 1, 1, 1);
          crowdTrouserPelvisLowInst.setMatrixAt(idx, _zeroMat);
        }
      }

      const wArmX = seed.isFemale ? 0.164 : 0.192;
      const wArmY = seed.isFemale ? 1.348 : 1.375;
      if (_pose.hasCustomPose) {
        place(crowdArmLLowInst, wArmX, wArmY, leanZ, _pose.armLRx, _pose.armLRy, _pose.armLRz, 1, 1, 1);
        place(crowdArmRLowInst, -wArmX, wArmY, leanZ, _pose.armRRx, _pose.armRRy, _pose.armRRz, 1, 1, 1);
        place(crowdHandLLowInst, wArmX, wArmY, leanZ, _pose.armLRx, _pose.armLRy, _pose.armLRz, 1, 1, 1);
        place(crowdHandRLowInst, -wArmX, wArmY, leanZ, _pose.armRRx, _pose.armRRy, _pose.armRRz, 1, 1, 1);
      } else {
        const rightPitch = seed.isElderly ? -0.35 + armSwing * 0.3 : armSwing + leanX * 0.4;
        place(crowdArmLLowInst, wArmX, wArmY, leanZ, -armSwing + leanX * 0.4, 0, 0.06, 1, 1, 1);
        place(crowdHandLLowInst, wArmX, wArmY, leanZ, -armSwing + leanX * 0.4, 0, 0.06, 1, 1, 1);
        place(crowdArmRLowInst, -wArmX, wArmY, leanZ, rightPitch, 0, -0.06, 1, 1, 1);
        place(crowdHandRLowInst, -wArmX, wArmY, leanZ, rightPitch, 0, -0.06, 1, 1, 1);
      }

      const legX = seed.isFemale ? 0.072 : 0.092;
      const legS = seed.isFemale ? 0.74 : 1;
      place(crowdLegLLowInst, legX, 0.80, 0, legSwing, 0, 0, legS, 1.0, legS);
      place(crowdLegRLowInst, -legX, 0.80, 0, -legSwing, 0, 0, legS, 1.0, legS);
      return;
    }

    place(crowdHeadInst, 0, 1.56, headZ, hRx, hRy, 0, hs, hs, hs);
    if (showFaceDetails) {
      place(crowdFaceScleraInst, 0, 1.56, headZ, hRx, hRy, 0, hs, hs, hs);
      place(crowdFaceInst, 0, 1.56, headZ, hRx, hRy, 0, hs, hs, hs);
      place(crowdFaceGlintInst, 0, 1.56, headZ, hRx, hRy, 0, hs, hs, hs);
      place(crowdFaceLipsInst, 0, 1.56, headZ, hRx, hRy, 0, hs, hs, hs);
      if (!walkerFaceActive[idx]) {
        walkerFaceActive[idx] = 1;
        walkFaceCount++;
      }
      walkFaceDirty = true;
    } else if (walkerFaceActive[idx] || prevLod !== 0) {
      crowdFaceScleraInst.setMatrixAt(idx, _zeroMat);
      crowdFaceInst.setMatrixAt(idx, _zeroMat);
      crowdFaceGlintInst.setMatrixAt(idx, _zeroMat);
      crowdFaceLipsInst.setMatrixAt(idx, _zeroMat);
      if (walkerFaceActive[idx]) {
        walkerFaceActive[idx] = 0;
        walkFaceCount--;
      }
      walkFaceDirty = true;
    }

    const usesShirtTorso = !seed.isFemale && seed.maleOutfit === 'shirt_trousers';
    const usesSuitJacket = !seed.isFemale && seed.maleOutfit === 'formal_suit';

    if (seed.isFemale) {
      place(crowdTorsoInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      place(crowdShirtTorsoInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      place(crowdSuitJacketInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    } else if (usesShirtTorso) {
      place(crowdTorsoInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      place(crowdShirtTorsoInst, 0, 1.16, leanZ, leanX, 0, 0, 1, 1, 1);
      place(crowdSuitJacketInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    } else if (usesSuitJacket) {
      place(crowdTorsoInst, 0, 1.16, leanZ, leanX, 0, 0, 1, 1, 1);
      place(crowdShirtTorsoInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      place(crowdSuitJacketInst, 0, 1.16, leanZ, leanX, 0, 0, 1, 1, 1);
    } else {
      place(crowdTorsoInst, 0, 1.16, leanZ, leanX, 0, 0, 1, 1, 1);
      place(crowdShirtTorsoInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      place(crowdSuitJacketInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    }

    const isInside = seed.arena !== 'plaza_walk' || isInsideHaramInterior(wx, wz);

    if (seed.isFemale) {
      place(crowdIzarInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      place(crowdThobeInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      place(crowdTrouserPelvisInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      if (!isInside) {
        // Modest cloth-covered lower legs connecting inside closed abaya straight into femaleFlat shoes
        place(crowdTrouserLegLInst, 0.072, 0.80, 0, legSwing, 0, 0, 0.74, 1.0, 0.74);
        place(crowdTrouserLegRInst, -0.072, 0.80, 0, -legSwing, 0, 0, 0.74, 1.0, 0.74);
      } else {
        place(crowdTrouserLegLInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        place(crowdTrouserLegRInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      }
      place(crowdSashInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      place(crowdHairInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      place(crowdShortHairInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      place(crowdTaqiyahInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      place(crowdShemaghInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      place(crowdAgalInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      place(crowdBeardInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      place(crowdLightBeardInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      place(crowdMustacheInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      place(crowdAbayaInst, 0, 0, 0, 0, 0, 0, 1, 1, 1);
      place(crowdHijabInst, 0, 1.56, headZ, hRx, hRy, 0, hs, hs, hs);
      place(crowdKhimarInst, 0, 1.345, leanZ * 1.15, leanX * 0.45, 0, 0, 1, 1, 1);
      const showNiqab =
        (seed.femaleStyle === 'abaya_niqab' || seed.femaleStyle === 'female_ihram_niqab') &&
        !seed.isChild
          ? hs
          : 0;
      place(crowdNiqabInst, 0, 1.56, headZ, hRx, hRy, 0, showNiqab, showNiqab, showNiqab);
    } else {
      place(crowdAbayaInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      place(crowdHijabInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      place(crowdKhimarInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      place(crowdNiqabInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);

      if (seed.isIhram) {
        place(crowdIzarInst, 0, 0, 0, 0, 0, 0, 1, 1, 1);
        place(crowdThobeInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        place(crowdTrouserPelvisInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        place(crowdTrouserLegLInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        place(crowdTrouserLegRInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      } else if (usesTrousers) {
        place(crowdIzarInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        place(crowdThobeInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        place(crowdTrouserPelvisInst, 0, 0, 0, 0, 0, 0, 1, 1, 1);
        place(crowdTrouserLegLInst, 0.092, 0.80, 0, legSwing, 0, 0, 1, 1, 1);
        place(crowdTrouserLegRInst, -0.092, 0.80, 0, -legSwing, 0, 0, 1, 1, 1);
      } else {
        place(crowdIzarInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        place(crowdThobeInst, 0, 0, 0, 0, 0, 0, 1, 1, 1);
        place(crowdTrouserPelvisInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        place(crowdTrouserLegLInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        place(crowdTrouserLegRInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      }

      const showIdtiba =
        seed.isIhram &&
        (seed.arena === 'mataf' || seed.arena === 'mataf_inner' || seed.arena === 'kaaba_static');
      if (showIdtiba) {
        place(crowdSashInst, 0, 1.16, leanZ, leanX, 0, 0, 1, 1, 1);
      } else {
        place(crowdSashInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      }

      if (seed.maleHeadgear === 'shemagh') {
        place(crowdHairInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        place(crowdShortHairInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        place(crowdTaqiyahInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        place(crowdShemaghInst, 0, 1.56, headZ, hRx, hRy, 0, hs, hs, hs);
        place(crowdAgalInst, 0, 1.56, headZ, hRx, hRy, 0, hs, hs, hs);
      } else {
        place(crowdShemaghInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        place(crowdAgalInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        if (!seed.isIhram || seed.archetype === 'youth_m' || seed.isChild) {
          place(crowdHairInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
          place(crowdShortHairInst, 0, 1.56, headZ, hRx, hRy, 0, hs, hs, hs);
        } else {
          place(crowdHairInst, 0, 1.56, headZ, hRx, hRy, 0, hs, hs, hs);
          place(crowdShortHairInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        }
        if (seed.hasTaqiyah) {
          place(crowdTaqiyahInst, 0, 1.565, headZ, hRx, hRy, 0, hs, hs, hs);
        } else {
          place(crowdTaqiyahInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        }
      }

      const fhFull = seed.facialHair === 'full_beard' ? hs : 0;
      const fhLight = seed.facialHair === 'light_beard' ? hs : 0;
      const fhStache = seed.facialHair === 'mustache' ? hs : 0;
      place(crowdBeardInst, 0, 1.56, headZ, hRx, hRy, 0, fhFull, fhFull, fhFull);
      place(crowdLightBeardInst, 0, 1.56, headZ, hRx, hRy, 0, fhLight, fhLight, fhLight);
      place(crowdMustacheInst, 0, 1.56, headZ, hRx, hRy, 0, fhStache, fhStache, fhStache);
    }

    const ss = !seed.isFemale && seed.shortSleeves ? 1 : 0;
    const wArmX = seed.isFemale ? 0.164 : 0.192;
    const wArmY = seed.isFemale ? 1.348 : 1.375;
    if (_pose.hasCustomPose) {
      place(crowdArmLInst, wArmX, wArmY, leanZ, _pose.armLRx, _pose.armLRy, _pose.armLRz, 1, 1, 1);
      place(crowdArmRInst, -wArmX, wArmY, leanZ, _pose.armRRx, _pose.armRRy, _pose.armRRz, 1, 1, 1);
      place(crowdShortSleeveLInst, wArmX, wArmY, leanZ, _pose.armLRx, _pose.armLRy, _pose.armLRz, ss, ss, ss);
      place(crowdShortSleeveRInst, -wArmX, wArmY, leanZ, _pose.armRRx, _pose.armRRy, _pose.armRRz, ss, ss, ss);
      place(crowdHandLInst, wArmX, wArmY, leanZ, _pose.armLRx, _pose.armLRy, _pose.armLRz, 1, 1, 1);
      place(crowdHandRInst, -wArmX, wArmY, leanZ, _pose.armRRx, _pose.armRRy, _pose.armRRz, 1, 1, 1);
      place(crowdCaneInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      if (walkerCaneActive[idx]) {
        walkerCaneActive[idx] = 0;
        walkCaneCount--;
      }
      if (_pose.showCup) {
        const rx = _pose.armRRx;
        const ry = _pose.armRRy;
        const yHandArm = -0.45 * Math.cos(rx) - 0.055 * Math.sin(rx);
        const zHandArm = -0.45 * Math.sin(rx) + 0.055 * Math.cos(rx);
        const lxCup = -wArmX + zHandArm * Math.sin(ry);
        const lyCup = wArmY + yHandArm + 0.02;
        const lzCup = leanZ + zHandArm * Math.cos(ry);
        place(crowdCupInst, lxCup, lyCup, lzCup, 0.08, 0, 0, 1, 1, 1);
        if (!walkerCupActive[idx]) {
          walkerCupActive[idx] = 1;
          walkCupCount++;
        }
      } else {
        place(crowdCupInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        if (walkerCupActive[idx]) {
          walkerCupActive[idx] = 0;
          walkCupCount--;
        }
      }
    } else {
      place(crowdArmLInst, wArmX, wArmY, leanZ, -armSwing + leanX * 0.4, 0, 0.06, 1, 1, 1);
      place(crowdShortSleeveLInst, wArmX, wArmY, leanZ, -armSwing + leanX * 0.4, 0, 0.06, ss, ss, ss);
      place(crowdHandLInst, wArmX, wArmY, leanZ, -armSwing + leanX * 0.4, 0, 0.06, 1, 1, 1);
      if (seed.isElderly) {
        place(crowdArmRInst, -wArmX, wArmY, leanZ, -0.35 + armSwing * 0.3, 0, -0.06, 1, 1, 1);
        place(crowdShortSleeveRInst, -wArmX, wArmY, leanZ, -0.35 + armSwing * 0.3, 0, -0.06, ss, ss, ss);
        place(crowdHandRInst, -wArmX, wArmY, leanZ, -0.35 + armSwing * 0.3, 0, -0.06, 1, 1, 1);
        place(crowdCaneInst, -0.23, 0.43, 0.19 + armSwing * 0.08, 0.08, 0, 0, 1, 1, 1);
        if (!walkerCaneActive[idx]) {
          walkerCaneActive[idx] = 1;
          walkCaneCount++;
        }
      } else {
        place(crowdArmRInst, -wArmX, wArmY, leanZ, armSwing + leanX * 0.4, 0, -0.06, 1, 1, 1);
        place(crowdShortSleeveRInst, -wArmX, wArmY, leanZ, armSwing + leanX * 0.4, 0, -0.06, ss, ss, ss);
        place(crowdHandRInst, -wArmX, wArmY, leanZ, armSwing + leanX * 0.4, 0, -0.06, 1, 1, 1);
        place(crowdCaneInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        if (walkerCaneActive[idx]) {
          walkerCaneActive[idx] = 0;
          walkCaneCount--;
        }
      }
      place(crowdCupInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      if (walkerCupActive[idx]) {
        walkerCupActive[idx] = 0;
        walkCupCount--;
      }
    }

    if (seed.isFemale) {
      if (isInside) {
        // Slim barefoot ankles/legs connecting solidly from inside closed abaya underside to feet
        place(crowdLegLInst, 0.072, 0.80, 0, legSwing, 0, 0, 0.74, 1.0, 0.74);
        place(crowdLegRInst, -0.072, 0.80, 0, -legSwing, 0, 0, 0.74, 1.0, 0.74);
      } else {
        place(crowdLegLInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        place(crowdLegRInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      }
    } else if (!isInside && usesTrousers) {
      place(crowdLegLInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      place(crowdLegRInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    } else {
      place(crowdLegLInst, 0.092, 0.80, 0, legSwing, 0, 0, 1, 1.0, 1);
      place(crowdLegRInst, -0.092, 0.80, 0, -legSwing, 0, 0, 1, 1.0, 1);
    }

    const sandalS = !isInside && seed.outdoorFootwear === 'sandal' ? 1 : 0;
    const sneakerS = !isInside && seed.outdoorFootwear === 'sneaker' ? 1 : 0;
    const dressS = !isInside && seed.outdoorFootwear === 'dress_shoe' ? 1 : 0;
    const flatS = !isInside && seed.outdoorFootwear === 'female_flat' ? 0.92 : 0;
    place(crowdSandalLInst, 0.092, 0.80, 0, legSwing, 0, 0, sandalS, sandalS, sandalS);
    place(crowdSandalRInst, -0.092, 0.80, 0, -legSwing, 0, 0, sandalS, sandalS, sandalS);
    place(crowdSneakerLInst, 0.092, 0.80, 0, legSwing, 0, 0, sneakerS, sneakerS, sneakerS);
    place(crowdSneakerRInst, -0.092, 0.80, 0, -legSwing, 0, 0, sneakerS, sneakerS, sneakerS);
    place(crowdDressShoeLInst, 0.092, 0.80, 0, legSwing, 0, 0, dressS, dressS, dressS);
    place(crowdDressShoeRInst, -0.092, 0.80, 0, -legSwing, 0, 0, dressS, dressS, dressS);
    place(crowdFemaleFlatLInst, 0.072, 0.80, 0, legSwing, 0, 0, flatS, flatS, flatS);
    place(crowdFemaleFlatRInst, -0.072, 0.80, 0, -legSwing, 0, 0, flatS, flatS, flatS);
  };

  let _sIsLow = false;
  let _sIsFemale = false;
  let _sUsesShirtTorso = false;
  let _sUsesSuitJacket = false;
  let _sShowHair = 0;
  let _sShowTaqiyah = 0;
  let _sShowShemagh = 0;
  let _sShowFullBeard = 0;
  let _sShowLightBeard = 0;
  let _sShowMustache = 0;
  let _sShowHijab = 0;
  let _sShowNiqab = 0;
  let _sActiveHeadInst = seatHeadInst;
  let _sActiveTorsoInst = seatTorsoInst;
  let _sActiveHijabInst = seatHijabInst;

  let _sShowFaceDetails = true;
  let _sPrevLod = 255;

  const placeSeat = (
    inst: THREE.InstancedMesh,
    lx: number,
    ly: number,
    lz: number,
    rx: number,
    ryOffset: number,
    rz: number,
    sx: number,
    sy: number,
    sz: number
  ) => {
    if (sx <= 0.001 || sy <= 0.001 || sz <= 0.001) {
      (inst.instanceMatrix.array as Float32Array).set(_zeroEl, _pIdx * 16);
      return;
    }
    writeFastMatrix(
      inst,
      _pIdx,
      _pWx + (lx * _pCosY + lz * _pSinY) * _pScW,
      _pWy + ly * _pScH,
      _pWz + (-lx * _pSinY + lz * _pCosY) * _pScW,
      rx,
      ryOffset,
      rz,
      sx * _pScW,
      sy * _pScH,
      sz * _pScW
    );
  };

  const setSeatedSparse = (idx: number, mushafOn: boolean, rehalOn: boolean) => {
    const prevM = seatMushafActive[idx];
    const nextM = mushafOn ? 1 : 0;
    if (prevM !== nextM) {
      seatMushafActive[idx] = nextM;
      seatMushafCount += nextM - prevM;
    }
    const prevR = seatRehalActive[idx];
    const nextR = rehalOn ? 1 : 0;
    if (prevR !== nextR) {
      seatRehalActive[idx] = nextR;
      seatRehalCount += nextR - prevR;
    }
  };

  const placeSeatTorso = (ly: number, lz: number, rx: number, rz: number, hideFemaleTorso = false) => {
    if (_sIsLow) {
      if (_sIsFemale && hideFemaleTorso) {
        _sActiveTorsoInst.setMatrixAt(_pIdx, _zeroMat);
      } else {
        placeSeat(_sActiveTorsoInst, 0, ly, lz, rx, 0, rz, 1, 1, 1);
      }
      return;
    }
    if (_sIsFemale && hideFemaleTorso) {
      placeSeat(seatTorsoInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(seatShirtTorsoInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(seatSuitJacketInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    } else if (_sUsesShirtTorso) {
      placeSeat(seatTorsoInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(seatShirtTorsoInst, 0, ly, lz, rx, 0, rz, 1, 1, 1);
      placeSeat(seatSuitJacketInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    } else if (_sUsesSuitJacket) {
      placeSeat(seatTorsoInst, 0, ly, lz, rx, 0, rz, 1, 1, 1);
      placeSeat(seatShirtTorsoInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(seatSuitJacketInst, 0, ly, lz, rx, 0, rz, 1, 1, 1);
    } else {
      placeSeat(seatTorsoInst, 0, ly, lz, rx, 0, rz, 1, 1, 1);
      placeSeat(seatShirtTorsoInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(seatSuitJacketInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    }
  };

  const placeSeatHeadBlock = (hy: number, hz: number, hrx: number, hry: number, hrz: number) => {
    placeSeat(_sActiveHeadInst, 0, hy, hz, hrx, hry, hrz, 1, 1, 1);
    placeSeat(_sActiveHijabInst, 0, hy, hz, hrx, hry, hrz, _sShowHijab, _sShowHijab, _sShowHijab);
    if (_sIsLow) return;
    if (_sShowFaceDetails) {
      placeSeat(seatFaceScleraInst, 0, hy, hz, hrx, hry, hrz, 1, 1, 1);
      placeSeat(seatFaceInst, 0, hy, hz, hrx, hry, hrz, 1, 1, 1);
      placeSeat(seatFaceGlintInst, 0, hy, hz, hrx, hry, hrz, 1, 1, 1);
      placeSeat(seatFaceLipsInst, 0, hy, hz, hrx, hry, hrz, 1, 1, 1);
      if (!seatFaceActive[_pIdx]) {
        seatFaceActive[_pIdx] = 1;
        seatFaceCount++;
      }
      seatFaceDirty = true;
    } else if (seatFaceActive[_pIdx] || _sPrevLod !== 0) {
      seatFaceScleraInst.setMatrixAt(_pIdx, _zeroMat);
      seatFaceInst.setMatrixAt(_pIdx, _zeroMat);
      seatFaceGlintInst.setMatrixAt(_pIdx, _zeroMat);
      seatFaceLipsInst.setMatrixAt(_pIdx, _zeroMat);
      if (seatFaceActive[_pIdx]) {
        seatFaceActive[_pIdx] = 0;
        seatFaceCount--;
      }
      seatFaceDirty = true;
    }
    placeSeat(seatHairInst, 0, hy, hz, hrx, hry, hrz, _sShowHair, _sShowHair, _sShowHair);
    placeSeat(seatTaqiyahInst, 0, hy + 0.004, hz, hrx, hry, hrz, _sShowTaqiyah, _sShowTaqiyah, _sShowTaqiyah);
    placeSeat(seatShemaghInst, 0, hy, hz, hrx, hry, hrz, _sShowShemagh, _sShowShemagh, _sShowShemagh);
    placeSeat(seatAgalInst, 0, hy, hz, hrx, hry, hrz, _sShowShemagh, _sShowShemagh, _sShowShemagh);
    placeSeat(seatBeardInst, 0, hy, hz, hrx, hry, hrz, _sShowFullBeard, _sShowFullBeard, _sShowFullBeard);
    placeSeat(seatLightBeardInst, 0, hy, hz, hrx, hry, hrz, _sShowLightBeard, _sShowLightBeard, _sShowLightBeard);
    placeSeat(seatMustacheInst, 0, hy, hz, hrx, hry, hrz, _sShowMustache, _sShowMustache, _sShowMustache);
    placeSeat(seatNiqabInst, 0, hy, hz, hrx, hry, hrz, _sShowNiqab, _sShowNiqab, _sShowNiqab);
  };

  const writeSeatedWorshipper = (
    idx: number,
    s: CarpetWorshipperSeed,
    simTime: number,
    lodMode: 0 | 1 | 2 = 0,
    showFaceDetails = true
  ) => {
    const isSecondFloor = s.y > 5;
    const hideSecondFloor = isSecondFloor && ctx.roof.currentCutawayMode >= 2;
    const isHidden = hideSecondFloor || lodMode === 2;
    const prevLod = seatLodState[idx];
    const prevBucket = seatActiveBucket[idx];
    if (isHidden) {
      if (prevBucket === 1) {
        clearInstList(seatedInstList, idx);
        seatHighCount--;
        seatHighDirty = true;
        if (seatFaceActive[idx]) {
          seatFaceActive[idx] = 0;
          seatFaceCount--;
          seatFaceDirty = true;
        }
        setSeatedSparse(idx, false, false);
      } else if (prevBucket === 2) {
        clearInstList(seatedLowInstList, idx);
        seatLowCount--;
        seatLowDirty = true;
      } else if (prevLod !== 2) {
        clearInstList(seatedInstList, idx);
        clearInstList(seatedLowInstList, idx);
        seatHighDirty = true;
        seatFaceDirty = true;
        seatLowDirty = true;
      }
      if (seatShadowActive[idx] || prevLod !== 2) {
        (seatShadowInst.instanceMatrix.array as Float32Array).set(_zeroEl, idx * 16);
        if (seatShadowActive[idx]) {
          seatShadowActive[idx] = 0;
          seatShadowCount--;
        }
        seatShadowDirty = true;
      }
      seatActiveBucket[idx] = 0;
      seatLodState[idx] = 2;
      return;
    }
    const isLow = lodMode === 1;
    _sPrevLod = prevLod;
    _sShowFaceDetails = showFaceDetails;
    if (isLow) {
      if (prevBucket === 1) {
        clearInstList(seatedInstList, idx);
        seatHighCount--;
        seatHighDirty = true;
        if (seatFaceActive[idx]) {
          seatFaceActive[idx] = 0;
          seatFaceCount--;
          seatFaceDirty = true;
        }
        setSeatedSparse(idx, false, false);
      }
      if (prevBucket !== 2) {
        seatLowCount++;
        seatActiveBucket[idx] = 2;
      }
      seatLodState[idx] = 1;
      seatLowDirty = true;
    } else {
      if (prevBucket === 2) {
        clearInstList(seatedLowInstList, idx);
        seatLowCount--;
        seatLowDirty = true;
      }
      if (prevBucket !== 1) {
        seatHighCount++;
        seatActiveBucket[idx] = 1;
      }
      seatLodState[idx] = 0;
      seatHighDirty = true;
      setSeatedSparse(idx, s.kind === 'quran', s.kind === 'quran' && Boolean(s.hasRehal));
    }

    const activeHeadInst = isLow ? seatHeadLowInst : seatHeadInst;
    const activeTorsoInst = isLow ? seatTorsoLowInst : seatTorsoInst;
    const activeIzarInst = isLow ? seatIzarLowInst : seatIzarInst;
    const activeThobeInst = isLow ? seatThobeLowInst : seatThobeInst;
    const activeThobeLowerInst = isLow ? seatThobeLowerLowInst : seatThobeLowerInst;
    const activeTrouserPelvisInst = isLow ? seatTrouserPelvisLowInst : seatTrouserPelvisInst;
    const activeAbayaInst = isLow ? seatAbayaLowInst : seatAbayaInst;
    const activeAbayaLowerInst = isLow ? seatAbayaLowerLowInst : seatAbayaLowerInst;
    const activeLowerInst = isLow ? seatLowerLowInst : seatLowerInst;
    const activeHijabInst = isLow ? seatHijabLowInst : seatHijabInst;
    const activeKhimarInst = isLow ? seatKhimarLowInst : seatKhimarInst;
    const activeArmLInst = isLow ? seatArmLLowInst : seatArmLInst;
    const activeArmRInst = isLow ? seatArmRLowInst : seatArmRInst;
    const activeHandLInst = isLow ? seatHandLLowInst : seatHandLInst;
    const activeHandRInst = isLow ? seatHandRLowInst : seatHandRInst;
    const activeLegLInst = isLow ? seatLegLLowInst : seatLegLInst;
    const activeLegRInst = isLow ? seatLegRLowInst : seatLegRInst;

    _pIdx = idx;
    _pWx = s.x;
    _pWy = s.y;
    _pWz = s.z;
    _pYaw = s.yaw;
    _pCosY = Math.cos(s.yaw);
    _pSinY = Math.sin(s.yaw);
    _pScH = s.heightScale;
    _pScW = s.widthScale;
    _pBob = 0;

    const usesShemagh = !s.isFemale && s.maleHeadgear === 'shemagh';
    const showHair = !s.isFemale && !usesShemagh ? 1 : 0;
    const showTaqiyah = !s.isFemale && s.hasTaqiyah ? 1 : 0;
    const showShemagh = usesShemagh ? 1 : 0;
    const showFullBeard = !s.isFemale && s.facialHair === 'full_beard' ? 1 : 0;
    const showLightBeard = !s.isFemale && s.facialHair === 'light_beard' ? 1 : 0;
    const showMustache = !s.isFemale && s.facialHair === 'mustache' ? 1 : 0;
    const showHijab = s.isFemale ? 1 : 0;
    const showNiqab =
      s.isFemale && (s.femaleStyle === 'abaya_niqab' || s.femaleStyle === 'female_ihram_niqab')
        ? 1
        : 0;
    const sArmX = s.isFemale ? 0.164 : 0.192;
    const sArmSitX = s.isFemale ? 0.164 : 0.190;
    const usesShirtTorso = !s.isFemale && s.maleOutfit === 'shirt_trousers';
    const usesSuitJacket = !s.isFemale && s.maleOutfit === 'formal_suit';
    const usesTrousers =
      !s.isFemale &&
      !s.isIhram &&
      (s.maleOutfit === 'shirt_trousers' ||
        s.maleOutfit === 'tshirt_jeans' ||
        s.maleOutfit === 'formal_suit' ||
        s.maleOutfit === 'tracksuit');
    const ss = !s.isFemale && s.shortSleeves ? 1 : 0;

    _sIsLow = isLow;
    _sIsFemale = s.isFemale;
    _sUsesShirtTorso = usesShirtTorso;
    _sUsesSuitJacket = usesSuitJacket;
    _sShowHair = showHair;
    _sShowTaqiyah = showTaqiyah;
    _sShowShemagh = showShemagh;
    _sShowFullBeard = showFullBeard;
    _sShowLightBeard = showLightBeard;
    _sShowMustache = showMustache;
    _sShowHijab = showHijab;
    _sShowNiqab = showNiqab;
    _sActiveHeadInst = activeHeadInst;
    _sActiveTorsoInst = activeTorsoInst;
    _sActiveHijabInst = activeHijabInst;

    if (!seatShadowActive[idx]) {
      seatShadowActive[idx] = 1;
      seatShadowCount++;
    }
    seatShadowDirty = true;

    if (s.kind === 'sleep') {
      writeFastMatrix(
        seatShadowInst,
        idx,
        _pWx - 0.28 * _pSinY * _pScW,
        _pWy + 0.015,
        _pWz - 0.28 * _pCosY * _pScW,
        0,
        0,
        0,
        0.84 * _pScW,
        1,
        1.58 * _pScW
      );
      if (!isLow) {
        placeSeat(seatMushafCoverInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        placeSeat(seatMushafPagesInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        placeSeat(seatRehalInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      }
      placeSeat(activeLowerInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);

      const sleepBreath = Math.sin(simTime * 1.1 + s.phase * 12) * 0.008;
      const flatRx = -Math.PI / 2;

      placeSeat(activeAbayaLowerInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeThobeLowerInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);

      if (s.isFemale) {
        placeSeat(activeIzarInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        placeSeat(activeThobeInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        placeSeat(activeTrouserPelvisInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        if (!isLow) {
          placeSeat(seatTrouserLegLInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
          placeSeat(seatTrouserLegRInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        }
        placeSeat(activeAbayaInst, 0, 0.135, 0.72, flatRx, 0, 0, 1, 1, 1);
      } else if (s.isIhram) {
        placeSeat(activeAbayaInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        placeSeat(activeIzarInst, 0, 0.135, 0.72, flatRx, 0, 0, 1, 1, 1);
        placeSeat(activeThobeInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        placeSeat(activeTrouserPelvisInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        if (!isLow) {
          placeSeat(seatTrouserLegLInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
          placeSeat(seatTrouserLegRInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        }
      } else if (usesTrousers) {
        placeSeat(activeAbayaInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        placeSeat(activeIzarInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        placeSeat(activeThobeInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        placeSeat(activeTrouserPelvisInst, 0, 0.135, 0.72, flatRx, 0, 0, 1, 1, 1);
        if (!isLow) {
          placeSeat(seatTrouserLegLInst, 0.095, 0.11, -0.08, flatRx + 0.04, 0, 0.06, 1, 0.98, 1);
          placeSeat(seatTrouserLegRInst, -0.095, 0.11, -0.08, flatRx + 0.04, 0, -0.06, 1, 0.98, 1);
        }
      } else {
        placeSeat(activeAbayaInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        placeSeat(activeIzarInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        placeSeat(activeThobeInst, 0, 0.135, 0.72, flatRx, 0, 0, 1, 1, 1);
        placeSeat(activeTrouserPelvisInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        if (!isLow) {
          placeSeat(seatTrouserLegLInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
          placeSeat(seatTrouserLegRInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        }
      }

      placeSeatTorso(0.145 + sleepBreath, -0.44, flatRx, 0, true);
      placeSeat(activeLegLInst, 0.095, 0.11, -0.08, flatRx + 0.04, 0, 0.06, 1, 0.98, 1);
      placeSeat(activeLegRInst, -0.095, 0.11, -0.08, flatRx + 0.04, 0, -0.06, 1, 0.98, 1);

      const headRoll = s.sleepSide * 0.28;
      placeSeatHeadBlock(0.125, -0.84, flatRx + 0.08, 0, headRoll);
      placeSeat(activeKhimarInst, 0, 0.14, -0.60, flatRx, 0, 0, showHijab, showHijab, showHijab);

      placeSeat(activeArmRInst, -sArmX, 0.13, -0.64, flatRx - 2.32, 0, -0.26, 1, 1, 1);
      if (!isLow) placeSeat(seatShortSleeveRInst, -sArmX, 0.13, -0.64, flatRx - 2.32, 0, -0.26, ss, ss, ss);
      placeSeat(activeHandRInst, -sArmX, 0.13, -0.64, flatRx - 2.32, 0, -0.26, 1, 1, 1);
      placeSeat(activeArmLInst, sArmX, 0.14 + sleepBreath, -0.64, flatRx - 0.26, 0, 0.24, 1, 1, 1);
      if (!isLow) placeSeat(seatShortSleeveLInst, sArmX, 0.14 + sleepBreath, -0.64, flatRx - 0.26, 0, 0.24, ss, ss, ss);
      placeSeat(activeHandLInst, sArmX, 0.14 + sleepBreath, -0.64, flatRx - 0.26, 0, 0.24, 1, 1, 1);
      return;
    }

    if (s.kind === 'sit') {
      writeFastMatrix(
        seatShadowInst,
        idx,
        _pWx + 0.03 * _pSinY * _pScW,
        _pWy + 0.015,
        _pWz + 0.03 * _pCosY * _pScW,
        0,
        0,
        0,
        0.86 * _pScW,
        1,
        0.88 * _pScW
      );
      if (!isLow) {
        placeSeat(seatMushafCoverInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        placeSeat(seatMushafPagesInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        placeSeat(seatRehalInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        placeSeat(seatTrouserLegLInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        placeSeat(seatTrouserLegRInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      }
      placeSeat(activeLowerInst, 0, 0, 0, 0, 0, 0, 1, 1, 1);
      placeSeat(activeIzarInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeThobeInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeThobeLowerInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeTrouserPelvisInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeAbayaInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeAbayaLowerInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeLegLInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeLegRInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);

      const t = simTime * 1.15 + s.phase * Math.PI * 2;
      const swayRx = (s.sitVariant === 1 ? -0.02 : 0.05) + Math.sin(t) * 0.028;
      const swayRz = Math.sin(t * 0.55) * 0.022;
      const torsoY = 0.52;
      const torsoZ = Math.sin(swayRx) * 0.10;
      placeSeatTorso(torsoY, torsoZ, swayRx, swayRz);

      const headY = 0.90;
      const headZ = torsoZ + 0.03 + (s.isFemale ? 0.008 : 0);
      const headRx = s.sitVariant === 1 ? -0.10 + Math.sin(t) * 0.03 : 0.09 + Math.sin(t * 0.8) * 0.04;
      const headRy = Math.sin(t * 0.42) * 0.16;
      placeSeatHeadBlock(headY, headZ, headRx, headRy, swayRz * 0.5);
      placeSeat(activeKhimarInst, 0, torsoY + 0.175, torsoZ + 0.015, swayRx * 0.6, 0, swayRz * 0.4, showHijab, showHijab, showHijab);

      if (s.sitVariant === 1) {
        const duaWave = Math.sin(t * 1.4) * 0.06;
        placeSeat(activeArmLInst, sArmSitX, torsoY + 0.19, torsoZ + 0.03, -1.06 + duaWave, -0.22, 0.12, 1, 1, 1);
        if (!isLow) placeSeat(seatShortSleeveLInst, sArmSitX, torsoY + 0.19, torsoZ + 0.03, -1.06 + duaWave, -0.22, 0.12, ss, ss, ss);
        placeSeat(activeHandLInst, sArmSitX, torsoY + 0.19, torsoZ + 0.03, -1.06 + duaWave, -0.22, 0.12, 1, 1, 1);
        placeSeat(activeArmRInst, -sArmSitX, torsoY + 0.19, torsoZ + 0.03, -1.06 + duaWave, 0.22, -0.12, 1, 1, 1);
        if (!isLow) placeSeat(seatShortSleeveRInst, -sArmSitX, torsoY + 0.19, torsoZ + 0.03, -1.06 + duaWave, 0.22, -0.12, ss, ss, ss);
        placeSeat(activeHandRInst, -sArmSitX, torsoY + 0.19, torsoZ + 0.03, -1.06 + duaWave, 0.22, -0.12, 1, 1, 1);
      } else if (s.sitVariant === 2) {
        const tasbeeh = Math.sin(t * 2.4) * 0.09;
        placeSeat(activeArmLInst, sArmSitX, torsoY + 0.19, torsoZ + 0.02, -0.64, -0.24, 0.08, 1, 1, 1);
        if (!isLow) placeSeat(seatShortSleeveLInst, sArmSitX, torsoY + 0.19, torsoZ + 0.02, -0.64, -0.24, 0.08, ss, ss, ss);
        placeSeat(activeHandLInst, sArmSitX, torsoY + 0.19, torsoZ + 0.02, -0.64, -0.24, 0.08, 1, 1, 1);
        placeSeat(activeArmRInst, -sArmSitX, torsoY + 0.19, torsoZ + 0.02, -0.80 + tasbeeh, 0.26, -0.10, 1, 1, 1);
        if (!isLow) placeSeat(seatShortSleeveRInst, -sArmSitX, torsoY + 0.19, torsoZ + 0.02, -0.80 + tasbeeh, 0.26, -0.10, ss, ss, ss);
        placeSeat(activeHandRInst, -sArmSitX, torsoY + 0.19, torsoZ + 0.02, -0.80 + tasbeeh, 0.26, -0.10, 1, 1, 1);
      } else {
        placeSeat(activeArmLInst, sArmSitX, torsoY + 0.19, torsoZ + 0.02, -0.62, -0.28, 0.08, 1, 1, 1);
        if (!isLow) placeSeat(seatShortSleeveLInst, sArmSitX, torsoY + 0.19, torsoZ + 0.02, -0.62, -0.28, 0.08, ss, ss, ss);
        placeSeat(activeHandLInst, sArmSitX, torsoY + 0.19, torsoZ + 0.02, -0.62, -0.28, 0.08, 1, 1, 1);
        placeSeat(activeArmRInst, -sArmSitX, torsoY + 0.19, torsoZ + 0.02, -0.62, 0.28, -0.08, 1, 1, 1);
        if (!isLow) placeSeat(seatShortSleeveRInst, -sArmSitX, torsoY + 0.19, torsoZ + 0.02, -0.62, 0.28, -0.08, ss, ss, ss);
        placeSeat(activeHandRInst, -sArmSitX, torsoY + 0.19, torsoZ + 0.02, -0.62, 0.28, -0.08, 1, 1, 1);
      }
      return;
    }

    if (s.kind === 'quran') {
      const shLz = s.hasRehal ? 0.12 : 0.06;
      const shSz = s.hasRehal ? 1.04 : 0.92;
      writeFastMatrix(
        seatShadowInst,
        idx,
        _pWx + shLz * _pSinY * _pScW,
        _pWy + 0.015,
        _pWz + shLz * _pCosY * _pScW,
        0,
        0,
        0,
        0.86 * _pScW,
        1,
        shSz * _pScW
      );
      const t = simTime * 1.45 + s.phase * Math.PI * 2;
      const swayRx = 0.14 + Math.sin(t) * 0.045;
      const swayRz = Math.sin(t * 0.65) * 0.03;
      const headRx = 0.38 + Math.sin(t * 1.15) * 0.06;
      const headRy = Math.sin(t * 0.55) * 0.11;
      const pageTurnPulse = Math.pow(Math.max(0, Math.sin(simTime * 0.38 + s.phase * 9)), 12);

      placeSeat(activeLowerInst, 0, 0, 0, 0, 0, 0, 1, 1, 1);
      placeSeat(activeIzarInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeThobeInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeThobeLowerInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeTrouserPelvisInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      if (!isLow) {
        placeSeat(seatTrouserLegLInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        placeSeat(seatTrouserLegRInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      }
      placeSeat(activeAbayaInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeAbayaLowerInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeLegLInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeLegRInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);

      const torsoY = 0.52;
      const torsoZ = Math.sin(swayRx) * 0.12;
      placeSeatTorso(torsoY, torsoZ, swayRx, swayRz);

      const headY = 0.90;
      const headZ = torsoZ + 0.09 + (s.isFemale ? 0.008 : 0);
      placeSeatHeadBlock(headY, headZ, headRx, headRy, swayRz * 0.5);
      placeSeat(activeKhimarInst, 0, torsoY + 0.175, torsoZ + 0.035, swayRx * 0.6, 0, swayRz * 0.4, showHijab, showHijab, showHijab);

      const armPitch = s.hasRehal ? -0.82 : -1.04;
      placeSeat(activeArmLInst, sArmSitX, torsoY + 0.19, torsoZ + 0.03, armPitch, -0.26, 0.10, 1, 1, 1);
      if (!isLow) placeSeat(seatShortSleeveLInst, sArmSitX, torsoY + 0.19, torsoZ + 0.03, armPitch, -0.26, 0.10, ss, ss, ss);
      placeSeat(activeHandLInst, sArmSitX, torsoY + 0.19, torsoZ + 0.03, armPitch, -0.26, 0.10, 1, 1, 1);
      placeSeat(
        activeArmRInst,
        -sArmSitX,
        torsoY + 0.19,
        torsoZ + 0.03,
        armPitch - pageTurnPulse * 0.32,
        0.26 + pageTurnPulse * 0.25,
        -0.10,
        1,
        1,
        1
      );
      if (!isLow) {
        placeSeat(
          seatShortSleeveRInst,
          -sArmSitX,
          torsoY + 0.19,
          torsoZ + 0.03,
          armPitch - pageTurnPulse * 0.32,
          0.26 + pageTurnPulse * 0.25,
          -0.10,
          ss,
          ss,
          ss
        );
      }
      placeSeat(
        activeHandRInst,
        -sArmSitX,
        torsoY + 0.19,
        torsoZ + 0.03,
        armPitch - pageTurnPulse * 0.32,
        0.26 + pageTurnPulse * 0.25,
        -0.10,
        1,
        1,
        1
      );

      if (!isLow) {
        const mushafY = s.hasRehal ? 0.22 : 0.52 + Math.sin(t) * 0.015;
        const mushafZ = s.hasRehal ? 0.42 : 0.36;
        const mushafRx = s.hasRehal ? 0.42 : 0.56;
        placeSeat(seatMushafCoverInst, 0, mushafY, mushafZ, mushafRx, 0, 0, 1, 1, 1);
        placeSeat(seatMushafPagesInst, 0, mushafY, mushafZ, mushafRx, 0, 0, 1, 1, 1);
        placeSeat(seatRehalInst, 0, 0, mushafZ, 0, 0, 0, s.hasRehal ? 1 : 0, s.hasRehal ? 1 : 0, s.hasRehal ? 1 : 0);
      }
      return;
    }

    if (!isLow) {
      placeSeat(seatMushafCoverInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(seatMushafPagesInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(seatRehalInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    }

    const cyc = ((simTime + s.phase * 26) % 26) / 26;
    const breathe = Math.sin(simTime * 2.2 + s.phase * 10) * 0.015;
    const {
      takbirRaise,
      qiyamFold,
      rukuAmt,
      kneelAmt,
      sujoodAmt,
      tasleemYaw,
    } = evaluateSalahCycle(cyc, _salahPose);

    const standActive = kneelAmt < 0.45;

    if (standActive) {
      const shLz = 0.16 * rukuAmt;
      const shSz = 0.80 + 0.34 * rukuAmt;
      writeFastMatrix(
        seatShadowInst,
        idx,
        _pWx + shLz * _pSinY * _pScW,
        _pWy + 0.015,
        _pWz + shLz * _pCosY * _pScW,
        0,
        0,
        0,
        0.76 * _pScW,
        1,
        shSz * _pScW
      );
      placeSeat(activeLowerInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeAbayaInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeThobeInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      const hipBackZ = -0.10 * rukuAmt;
      const legRx = -0.14 * rukuAmt;
      const hipPivotY = 0.85;
      const hipTargetY = 0.85 - 0.025 * rukuAmt;
      const hipGarmentY = hipTargetY - hipPivotY * Math.cos(legRx);
      const hipGarmentZ = hipBackZ - hipPivotY * Math.sin(legRx);

      if (s.isFemale) {
        placeSeat(activeLegLInst, 0.072, 0.80, hipBackZ, legRx, 0, 0, 0.74, 1.0, 0.74);
        placeSeat(activeLegRInst, -0.072, 0.80, hipBackZ, legRx, 0, 0, 0.74, 1.0, 0.74);
        placeSeat(activeIzarInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        placeSeat(activeThobeLowerInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        placeSeat(activeTrouserPelvisInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        if (!isLow) {
          placeSeat(seatTrouserLegLInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
          placeSeat(seatTrouserLegRInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        }
        placeSeat(activeAbayaLowerInst, 0, hipGarmentY, hipGarmentZ, legRx, 0, 0, 1, 1, 1);
      } else {
        placeSeat(activeAbayaLowerInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        if (s.isIhram) {
          placeSeat(activeLegLInst, 0.092, 0.80, hipBackZ, legRx, 0, 0, 1, 1.0, 1);
          placeSeat(activeLegRInst, -0.092, 0.80, hipBackZ, legRx, 0, 0, 1, 1.0, 1);
          placeSeat(activeIzarInst, 0, hipGarmentY, hipGarmentZ, legRx, 0, 0, 1, 1, 1);
          placeSeat(activeThobeLowerInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
          placeSeat(activeTrouserPelvisInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
          if (!isLow) {
            placeSeat(seatTrouserLegLInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
            placeSeat(seatTrouserLegRInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
          }
        } else if (usesTrousers) {
          if (isLow) {
            placeSeat(activeLegLInst, 0.092, 0.80, hipBackZ, legRx, 0, 0, 1, 1.0, 1);
            placeSeat(activeLegRInst, -0.092, 0.80, hipBackZ, legRx, 0, 0, 1, 1.0, 1);
          } else {
            placeSeat(seatLegLInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
            placeSeat(seatLegRInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
            placeSeat(seatTrouserLegLInst, 0.092, 0.80, hipBackZ, legRx, 0, 0, 1, 1.0, 1);
            placeSeat(seatTrouserLegRInst, -0.092, 0.80, hipBackZ, legRx, 0, 0, 1, 1.0, 1);
          }
          placeSeat(activeIzarInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
          placeSeat(activeThobeLowerInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
          placeSeat(activeTrouserPelvisInst, 0, hipGarmentY, hipGarmentZ, legRx, 0, 0, 1, 1, 1);
        } else {
          placeSeat(activeLegLInst, 0.092, 0.80, hipBackZ, legRx, 0, 0, 1, 1.0, 1);
          placeSeat(activeLegRInst, -0.092, 0.80, hipBackZ, legRx, 0, 0, 1, 1.0, 1);
          placeSeat(activeIzarInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
          placeSeat(activeThobeLowerInst, 0, hipGarmentY, hipGarmentZ, legRx, 0, 0, 1, 1, 1);
          placeSeat(activeTrouserPelvisInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
          if (!isLow) {
            placeSeat(seatTrouserLegLInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
            placeSeat(seatTrouserLegRInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
          }
        }
      }

      const bend = rukuAmt * 1.38 + 0.03 * qiyamFold + breathe * 0.6;
      const waistY = 0.91 - 0.07 * rukuAmt;
      const waistZ = hipBackZ - 0.015 * rukuAmt;
      const torsoDist = 0.23 - 0.01 * rukuAmt;
      const torsoY = waistY + torsoDist * Math.cos(bend);
      const torsoZ = waistZ + torsoDist * Math.sin(bend);
      placeSeatTorso(torsoY, torsoZ, bend, 0, false);

      const headRx = bend * 0.82 + 0.09 * qiyamFold;
      const headY = waistY + 0.48 * Math.cos(bend) + 0.165 * Math.cos(headRx);
      const headZ =
        waistZ + 0.48 * Math.sin(bend) + 0.165 * Math.sin(headRx) + (s.isFemale ? 0.008 : 0);
      placeSeatHeadBlock(headY, headZ, headRx, 0, 0);
      const khimarY = waistY + 0.415 * Math.cos(bend);
      const khimarZ = waistZ + 0.415 * Math.sin(bend);
      placeSeat(activeKhimarInst, 0, khimarY, khimarZ, bend * 0.85, 0, 0, showHijab, showHijab, showHijab);

      const shY = waistY + 0.425 * Math.cos(bend);
      const shZ = waistZ + 0.425 * Math.sin(bend);
      const armSy = THREE.MathUtils.lerp(1.0, 0.72, qiyamFold);
      const armRx = -2.20 * takbirRaise - 0.62 * qiyamFold + 0.66 * rukuAmt;
      const neutralWeight = Math.max(0, 1 - takbirRaise - qiyamFold - rukuAmt);
      const armRzL = 0.06 * neutralWeight + 0.16 * takbirRaise - 0.60 * qiyamFold - 0.18 * rukuAmt;
      const armRzR = -0.06 * neutralWeight - 0.16 * takbirRaise + 0.60 * qiyamFold + 0.18 * rukuAmt;
      placeSeat(activeArmLInst, sArmX, shY, shZ, armRx, 0, armRzL, 1, armSy, 1);
      if (!isLow) placeSeat(seatShortSleeveLInst, sArmX, shY, shZ, armRx, 0, armRzL, ss, ss * armSy, ss);
      placeSeat(activeHandLInst, sArmX, shY, shZ, armRx, 0, armRzL, 1, armSy, 1);
      placeSeat(activeArmRInst, -sArmX, shY, shZ, armRx - 0.04 * qiyamFold, 0, armRzR, 1, armSy, 1);
      if (!isLow) placeSeat(seatShortSleeveRInst, -sArmX, shY, shZ, armRx - 0.04 * qiyamFold, 0, armRzR, ss, ss * armSy, ss);
      placeSeat(activeHandRInst, -sArmX, shY, shZ, armRx - 0.04 * qiyamFold, 0, armRzR, 1, armSy, 1);
    } else {
      const shLz = THREE.MathUtils.lerp(0.02, 0.14, sujoodAmt);
      const shSz = THREE.MathUtils.lerp(0.88, 1.26, sujoodAmt);
      writeFastMatrix(
        seatShadowInst,
        idx,
        _pWx + shLz * _pSinY * _pScW,
        _pWy + 0.015,
        _pWz + shLz * _pCosY * _pScW,
        0,
        0,
        0,
        0.84 * _pScW,
        1,
        shSz * _pScW
      );
      placeSeat(activeIzarInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeThobeInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeThobeLowerInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeTrouserPelvisInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      if (!isLow) {
        placeSeat(seatTrouserLegLInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        placeSeat(seatTrouserLegRInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      }
      placeSeat(activeAbayaInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeAbayaLowerInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeLegLInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      placeSeat(activeLegRInst, 0, 0, 0, 0, 0, 0, 0, 0, 0);

      const hipY = THREE.MathUtils.lerp(0.28, 0.21, sujoodAmt);
      const hipZ = THREE.MathUtils.lerp(0, -0.20, sujoodAmt);
      placeSeat(activeLowerInst, 0, 0, hipZ, 0, 0, 0, 1, 1, 1);

      const bend = THREE.MathUtils.lerp(0.05 + breathe, 1.78 + breathe * 0.2, sujoodAmt);
      const torsoDist = THREE.MathUtils.lerp(0.24, 0.20, sujoodAmt);
      const torsoY = hipY + torsoDist * Math.cos(bend);
      const torsoZ = hipZ + torsoDist * Math.sin(bend);
      placeSeatTorso(torsoY, torsoZ, bend, 0);

      const headRx = THREE.MathUtils.lerp(0.12, 1.48, sujoodAmt);
      const neckDist = THREE.MathUtils.lerp(0.475, 0.45, sujoodAmt);
      const headY = hipY + neckDist * Math.cos(bend) + 0.165 * Math.cos(headRx);
      const headZ =
        hipZ + neckDist * Math.sin(bend) + 0.165 * Math.sin(headRx) + (s.isFemale ? 0.008 : 0);
      placeSeatHeadBlock(headY, headZ, headRx, tasleemYaw, 0);
      const khimarY = hipY + 0.40 * Math.cos(bend);
      const khimarZ = hipZ + 0.40 * Math.sin(bend);
      placeSeat(activeKhimarInst, 0, khimarY, khimarZ, bend * 0.85, tasleemYaw * 0.4, 0, showHijab, showHijab, showHijab);

      const shDist = THREE.MathUtils.lerp(0.42, 0.40, sujoodAmt);
      const shY = hipY + shDist * Math.cos(bend);
      const shZ = hipZ + shDist * Math.sin(bend);
      const armSy = THREE.MathUtils.lerp(1.0, 0.60, sujoodAmt);
      const armRx = THREE.MathUtils.lerp(-0.62, -0.12, sujoodAmt);
      const armRyL = -1.14 * sujoodAmt;
      const armRyR = 1.14 * sujoodAmt;
      const armRzL = 1.20 * sujoodAmt;
      const armRzR = -1.20 * sujoodAmt;
      placeSeat(activeArmLInst, sArmSitX, shY, shZ, armRx, armRyL, armRzL, 1, armSy, 1);
      if (!isLow) placeSeat(seatShortSleeveLInst, sArmSitX, shY, shZ, armRx, armRyL, armRzL, ss, ss * armSy, ss);
      placeSeat(activeHandLInst, sArmSitX, shY, shZ, armRx, armRyL, armRzL, 1, armSy, 1);
      placeSeat(activeArmRInst, -sArmSitX, shY, shZ, armRx, armRyR, armRzR, 1, armSy, 1);
      if (!isLow) placeSeat(seatShortSleeveRInst, -sArmSitX, shY, shZ, armRx, armRyR, armRzR, ss, ss * armSy, ss);
      placeSeat(activeHandRInst, -sArmSitX, shY, shZ, armRx, armRyR, armRzR, 1, armSy, 1);
    }
  };

  const findLastActiveIndexPlus1 = (flags: Uint8Array, targetVal: number, activeCount: number): number => {
    if (activeCount <= 0) return 0;
    for (let i = flags.length - 1; i >= 0; i--) {
      if (flags[i] === targetVal) return i + 1;
    }
    return 0;
  };

  let walkHighEnd = 0;
  let walkFaceEnd = 0;
  let walkCupEnd = 0;
  let walkCaneEnd = 0;
  let walkLowEnd = 0;
  let walkShadowEnd = 0;

  let seatHighEnd = 0;
  let seatFaceEnd = 0;
  let seatMushafEnd = 0;
  let seatRehalEnd = 0;
  let seatLowEnd = 0;
  let seatShadowEnd = 0;

  const flushWalkerUpdates = () => {
    if (walkHighDirty) {
      walkHighEnd = findLastActiveIndexPlus1(walkerActiveBucket, 1, walkHighCount);
      walkCupEnd = findLastActiveIndexPlus1(walkerCupActive, 1, walkCupCount);
      walkCaneEnd = findLastActiveIndexPlus1(walkerCaneActive, 1, walkCaneCount);
    }
    if (walkFaceDirty) {
      walkFaceEnd = findLastActiveIndexPlus1(walkerFaceActive, 1, walkFaceCount);
    }
    if (walkLowDirty) {
      walkLowEnd = findLastActiveIndexPlus1(walkerActiveBucket, 2, walkLowCount);
    }
    if (walkShadowDirty) {
      walkShadowEnd = findLastActiveIndexPlus1(walkerShadowActive, 1, walkShadowCount);
    }

    const hasHigh = walkHighCount > 0;
    const hasFace = walkFaceCount > 0;
    const hasLow = walkLowCount > 0;
    const hasCup = walkCupCount > 0;
    const hasCane = walkCaneCount > 0;
    for (let k = 0; k < crowdInstList.length; k++) {
      const im = crowdInstList[k];
      if (
        im === crowdFaceScleraInst ||
        im === crowdFaceInst ||
        im === crowdFaceGlintInst ||
        im === crowdFaceLipsInst
      ) {
        const wasVis = im.visible;
        im.visible = hasFace;
        im.count = walkFaceEnd;
        if (walkFaceDirty && (hasFace || wasVis)) im.instanceMatrix.needsUpdate = true;
      } else if (im === crowdCupInst) {
        const wasVis = im.visible;
        im.visible = hasCup;
        im.count = walkCupEnd;
        if (walkHighDirty && (hasCup || wasVis)) im.instanceMatrix.needsUpdate = true;
      } else if (im === crowdCaneInst) {
        const wasVis = im.visible;
        im.visible = hasCane;
        im.count = walkCaneEnd;
        if (walkHighDirty && (hasCane || wasVis)) im.instanceMatrix.needsUpdate = true;
      } else {
        const wasVis = im.visible;
        im.visible = hasHigh;
        im.count = walkHighEnd;
        if (walkHighDirty && (hasHigh || wasVis)) im.instanceMatrix.needsUpdate = true;
      }
    }
    for (let k = 0; k < crowdLowInstList.length; k++) {
      const im = crowdLowInstList[k];
      const wasVis = im.visible;
      im.visible = hasLow;
      im.count = walkLowEnd;
      if (walkLowDirty && (hasLow || wasVis)) im.instanceMatrix.needsUpdate = true;
    }
    const hasWalkShadow = walkShadowCount > 0;
    const wasWalkShadowVis = crowdShadowInst.visible;
    crowdShadowInst.visible = hasWalkShadow;
    crowdShadowInst.count = walkShadowEnd;
    if (walkShadowDirty && (hasWalkShadow || wasWalkShadowVis)) {
      crowdShadowInst.instanceMatrix.needsUpdate = true;
    }
    walkHighDirty = false;
    walkFaceDirty = false;
    walkLowDirty = false;
    walkShadowDirty = false;
  };

  const flushSeatedUpdates = () => {
    if (seatHighDirty) {
      seatHighEnd = findLastActiveIndexPlus1(seatActiveBucket, 1, seatHighCount);
      seatMushafEnd = findLastActiveIndexPlus1(seatMushafActive, 1, seatMushafCount);
      seatRehalEnd = findLastActiveIndexPlus1(seatRehalActive, 1, seatRehalCount);
    }
    if (seatFaceDirty) {
      seatFaceEnd = findLastActiveIndexPlus1(seatFaceActive, 1, seatFaceCount);
    }
    if (seatLowDirty) {
      seatLowEnd = findLastActiveIndexPlus1(seatActiveBucket, 2, seatLowCount);
    }
    if (seatShadowDirty) {
      seatShadowEnd = findLastActiveIndexPlus1(seatShadowActive, 1, seatShadowCount);
    }

    const hasHigh = seatHighCount > 0;
    const hasFace = seatFaceCount > 0;
    const hasLow = seatLowCount > 0;
    const hasMushaf = seatMushafCount > 0;
    const hasRehal = seatRehalCount > 0;
    for (let k = 0; k < seatedInstList.length; k++) {
      const im = seatedInstList[k];
      if (
        im === seatFaceScleraInst ||
        im === seatFaceInst ||
        im === seatFaceGlintInst ||
        im === seatFaceLipsInst
      ) {
        const wasVis = im.visible;
        im.visible = hasFace;
        im.count = seatFaceEnd;
        if (seatFaceDirty && (hasFace || wasVis)) im.instanceMatrix.needsUpdate = true;
      } else if (im === seatMushafCoverInst || im === seatMushafPagesInst) {
        const wasVis = im.visible;
        im.visible = hasMushaf;
        im.count = seatMushafEnd;
        if (seatHighDirty && (hasMushaf || wasVis)) im.instanceMatrix.needsUpdate = true;
      } else if (im === seatRehalInst) {
        const wasVis = im.visible;
        im.visible = hasRehal;
        im.count = seatRehalEnd;
        if (seatHighDirty && (hasRehal || wasVis)) im.instanceMatrix.needsUpdate = true;
      } else {
        const wasVis = im.visible;
        im.visible = hasHigh;
        im.count = seatHighEnd;
        if (seatHighDirty && (hasHigh || wasVis)) im.instanceMatrix.needsUpdate = true;
      }
    }
    for (let k = 0; k < seatedLowInstList.length; k++) {
      const im = seatedLowInstList[k];
      const wasVis = im.visible;
      im.visible = hasLow;
      im.count = seatLowEnd;
      if (seatLowDirty && (hasLow || wasVis)) im.instanceMatrix.needsUpdate = true;
    }
    const hasSeatShadow = seatShadowCount > 0;
    const wasSeatShadowVis = seatShadowInst.visible;
    seatShadowInst.visible = hasSeatShadow;
    seatShadowInst.count = seatShadowEnd;
    if (seatShadowDirty && (hasSeatShadow || wasSeatShadowVis)) {
      seatShadowInst.instanceMatrix.needsUpdate = true;
    }
    seatHighDirty = false;
    seatFaceDirty = false;
    seatLowDirty = false;
    seatShadowDirty = false;
  };

  ctx.crowd.writeWalkerParts = writeWalkerParts;
  ctx.crowd.writeSeatedWorshipper = writeSeatedWorshipper;
  ctx.crowd.flushWalkerUpdates = flushWalkerUpdates;
  ctx.crowd.flushSeatedUpdates = flushSeatedUpdates;
}
