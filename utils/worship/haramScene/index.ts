import * as THREE from 'three';
import type { HaramSceneHandles } from './typesAndPaths';
import { createSceneContext } from './materialsAndContext';
import { buildArchitectureCore } from './architectureCore';
import { buildMasaAndExpansion } from './masaAndExpansion';
import { buildNavigationAndLandmarks } from './navigationAndLandmarks';
import { buildCollisionAndVisibility, initGroundTerrain } from './terrainAndCollision';
import { buildLightingAndTourVisuals } from './lightingAndTourVisuals';
import { buildCrowdWalkers } from './crowdWalkers';
import { buildCrowdWorshippersAndVehicles } from './crowdWorshippersAndVehicles';
import { initCrowdPoses } from './crowdPoses';
import { createSceneUpdateLoop } from './sceneUpdateLoop';

export {
  BARBER_CENTER_X,
  getKaabaSanctuaryBoundaryR,
  getMasaFloorSlabY,
  getMasaGroundHeightAt,
  getMasaTerrainSlopeZ,
  MASA_BASE_FLOOR_Y,
  MASA_RAMP_END_Z,
  MASA_RAMP_START_Z,
  MASA_ROCK_SUMMIT_Y,
  MASA_SUMMIT_STAND_Z,
  MASA_SUMMIT_TERRACE_Y,
  sampleInnerKaabaTawafPoint,
  sampleMasaMobilityLoop,
  sampleSaiPoint,
  sampleTawafPoint,
} from './typesAndPaths';

export type {
  FemaleOutfitStyle,
  FootwearStyle,
  HaramSceneHandles,
  HeroCharacterType,
  HeroHairStyle,
  LightingPreset,
  MaleHeadgearStyle,
  MaleOutfitStyle,
  TourHeroState,
} from './typesAndPaths';

export function buildMasjidHaramScene(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): HaramSceneHandles {
  const ctx = createSceneContext(renderer, isSoftwareGl);

  buildArchitectureCore(ctx);
  buildMasaAndExpansion(ctx);
  buildNavigationAndLandmarks(ctx);
  initGroundTerrain(ctx);
  buildLightingAndTourVisuals(ctx);
  buildCrowdWalkers(ctx);
  buildCrowdWorshippersAndVehicles(ctx);
  initCrowdPoses(ctx);
  buildCollisionAndVisibility(ctx);

  const { update, dispose } = createSceneUpdateLoop(ctx);

  return {
    root: ctx.root,
    roofMeshes: ctx.roof.roofMeshes,
    roofMaterials: ctx.roof.roofMaterials,
    gateHitboxes: ctx.layout.gateHitboxes,
    gateHighlightRing: ctx.objs.gateHighlightRing,
    pathGroup: ctx.nav.pathGroup,
    sunLight: ctx.lighting.sunLight,
    fillLight: ctx.lighting.fillLight,
    hemiLight: ctx.lighting.hemiLight,
    nightGlowLights: ctx.lighting.nightGlowLights,
    emissiveGoldMat: ctx.mats.emissiveGoldMat,
    greenMasaMat: ctx.mats.greenMasaMat,
    applyLighting: ctx.lighting.applyLighting,
    setRoofCutaway: ctx.lighting.setRoofCutaway,
    showPathForGate: ctx.nav.showPathForGate,
    setRitualOverlay: ctx.rituals.setRitualOverlay,
    setZamzamToSafaPath: ctx.rituals.setZamzamToSafaPath,
    setLandmarkToGatePath: ctx.nav.setLandmarkToGatePath,
    sampleLandmarkToGatePoint: ctx.nav.sampleLandmarkToGatePoint,
    getLandmarkToGateLength: ctx.nav.getLandmarkToGateLength,
    setTourHeroState: ctx.hero.setTourHeroState,
    getTourHeroPosition: ctx.hero.getTourHeroPosition,
    isWorldPointVisible: ctx.terrain.isWorldPointVisible,
    resolveTourCameraOcclusion: ctx.terrain.resolveTourCameraOcclusion,
    resolveWalkCollision: ctx.terrain.resolveWalkCollision,
    setTourCrowdFilter: (tourOnly: boolean) => {
      ctx.crowd.tourCrowdOnly = tourOnly;
    },
    update,
    dispose,
  };
}
