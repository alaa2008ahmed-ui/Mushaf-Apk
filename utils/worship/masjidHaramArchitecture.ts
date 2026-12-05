import * as THREE from 'three';
import { HaramGateInfo } from '../../data/worshipAndHistory/masjidHaram3DData';
import { StaticMergeAccumulator } from './threePerformanceOptimizer';

export type MinaretTier = 'colossal' | 'classic' | 'small';

export interface HaramArchMaterials {
  stoneMat: THREE.Material;
  whiteMarbleMat: THREE.Material;
  warmGraniteMat: THREE.Material;
  darkMarbleMat: THREE.Material;
  goldMat: THREE.Material;
  emissiveGoldMat: THREE.Material;
  bronzeMat: THREE.Material;
  mashrabiyaMat: THREE.Material;
  domeMat: THREE.Material;
  lampGlowMat: THREE.Material;
  roofMatStandard: THREE.Material;
  roofMatAccent: THREE.Material;
}

export interface HaramArchContext {
  mats: HaramArchMaterials;
  track: <T extends { dispose: () => void }>(item: T) => T;
  isSoftwareGl: boolean;
  geoCache?: Map<string, THREE.BufferGeometry>;
}

/**
 * Builds an authentic multi-tier Makkah Masjid al-Haram minaret matching the real
 * architectural hierarchy:
 * - 'colossal': 135m-class 3rd Expansion (King Abdullah) 3-balcony minarets (~69m scene height)
 * - 'classic': 89m-class Saudi Grand Portal 2-balcony minarets (~46m scene height)
 * - 'small': Smaller secondary portal & corner minarets/turrets (~27m scene height)
 *
 * Uses StaticMergeAccumulator + per-tier caching so each minaret renders in ~7 merged draw calls
 * (down from ~30) and all minarets of the same tier share geometry buffers.
 */
export function createMakkahMinaretBuilder(ctx: HaramArchContext) {
  const { mats, track, isSoftwareGl } = ctx;
  const {
    stoneMat,
    whiteMarbleMat,
    warmGraniteMat,
    goldMat,
    emissiveGoldMat,
    mashrabiyaMat,
    domeMat,
    lampGlowMat,
  } = mats;

  const tierMergedCache = new Map<
    MinaretTier,
    Array<{ material: THREE.Material; geo: THREE.BufferGeometry; castShadow: boolean }>
  >();

  const getTierBlueprint = (tier: MinaretTier) => {
    const cached = tierMergedCache.get(tier);
    if (cached) return cached;

    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const unitOct = new THREE.CylinderGeometry(1, 1, 1, 8);
    const unitDodec = new THREE.CylinderGeometry(1, 1, 1, 12);
    const unitCol = new THREE.CylinderGeometry(0.11, 0.13, 1, 8);
    const unitCorbel = new THREE.CylinderGeometry(1.38, 0.92, 1, 12);
    const unitBalcDeck = new THREE.CylinderGeometry(1.42, 1.38, 1, 12);
    const unitBalcRail = new THREE.CylinderGeometry(1.42, 1.42, 1, 12, 1, true);
    const unitCollar = new THREE.TorusGeometry(1, 0.14, 6, 16);
    const unitSpire = new THREE.CylinderGeometry(0.06, 0.13, 1, 8);
    const unitOrb = new THREE.SphereGeometry(0.24, 10, 8);
    const unitCrescent = new THREE.TorusGeometry(0.55, 0.12, 8, 16, Math.PI * 1.45);
    const unitCupola = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const unitArchCrown = new THREE.TorusGeometry(0.45, 0.08, 6, 12, Math.PI);

    const acc = new StaticMergeAccumulator();

    const addCupolaRibs = (baseY: number, radius: number, ribCount: number) => {
      acc.addPart(unitCupola, domeMat, 0, baseY, 0, 0, 0, 0, radius, radius * 1.32, radius);
      acc.addPart(unitCollar, goldMat, 0, baseY + 0.05, 0, Math.PI / 2, 0, 0, radius * 1.03, radius * 1.03, 0.85);
      if (!isSoftwareGl) {
        for (let i = 0; i < ribCount; i++) {
          const a = (i / ribCount) * Math.PI * 2;
          acc.addPart(
            unitBox,
            whiteMarbleMat,
            Math.cos(a) * radius * 0.68,
            baseY + radius * 0.52,
            Math.sin(a) * radius * 0.68,
            0,
            -a,
            0.58,
            radius * 0.09,
            radius * 1.18,
            radius * 0.16
          );
        }
      }
    };

    const addLanternPavilion = (baseY: number, height: number, radius: number) => {
      acc.addPart(unitOct, whiteMarbleMat, 0, baseY + 0.22, 0, 0, 0, 0, radius * 1.08, 0.45, radius * 1.08);
      acc.addPart(unitOct, lampGlowMat, 0, baseY + height * 0.48, 0, 0, 0, 0, radius * 0.52, height * 0.82, radius * 0.52);
      const colCount = 8;
      for (let i = 0; i < colCount; i++) {
        const a = (i / colCount) * Math.PI * 2;
        acc.addPart(
          unitCol,
          whiteMarbleMat,
          Math.cos(a) * radius * 0.88,
          baseY + height * 0.48,
          Math.sin(a) * radius * 0.88,
          0,
          0,
          0,
          radius * 1.1,
          height * 0.88,
          radius * 1.1
        );
      }
      acc.addPart(unitOct, goldMat, 0, baseY + height - 0.15, 0, 0, 0, 0, radius * 1.05, 0.55, radius * 1.05);
    };

    const addBalcony = (y: number, radius: number, corbelH: number) => {
      acc.addPart(unitCorbel, whiteMarbleMat, 0, y - corbelH * 0.5, 0, 0, 0, 0, radius * 0.72, corbelH, radius * 0.72);
      acc.addPart(unitBalcDeck, stoneMat, 0, y + 0.21, 0, 0, 0, 0, radius * 0.74, 0.42, radius * 0.74);
      acc.addPart(unitBalcRail, whiteMarbleMat, 0, y + 0.85, 0, 0, 0, 0, radius * 0.73, 0.92, radius * 0.73);
      acc.addPart(unitCollar, goldMat, 0, y + 1.32, 0, Math.PI / 2, 0, 0, radius * 1.04, radius * 1.04, 0.75);
    };

    const addFinial = (baseY: number, scale: number) => {
      const spireH = 4.2 * scale;
      acc.addPart(unitSpire, emissiveGoldMat, 0, baseY + spireH * 0.5, 0, 0, 0, 0, scale, spireH, scale);
      [0.24, 0.50, 0.72].forEach((f, idx) => {
        const s = scale * (1.18 - idx * 0.24);
        acc.addPart(unitOrb, emissiveGoldMat, 0, baseY + spireH * f, 0, 0, 0, 0, s, s * 0.85, s);
      });
      acc.addPart(unitCrescent, emissiveGoldMat, 0, baseY + spireH + 0.35 * scale, 0, 0, 0, Math.PI * 0.78, scale * 1.12, scale * 1.12, scale * 1.12);
    };

    if (tier === 'colossal') {
      const baseW = 3.6;
      const baseH = 16.4;
      acc.addPart(unitBox, warmGraniteMat, 0, 1.1, 0, 0, 0, 0, baseW + 0.45, 2.2, baseW + 0.45);
      acc.addPart(unitBox, stoneMat, 0, baseH / 2, 0, 0, 0, 0, baseW, baseH, baseW, false);
      acc.addPart(unitBox, mashrabiyaMat, 0, 8.8, 0, 0, 0, 0, baseW + 0.12, 9.8, 1.65);
      acc.addPart(unitBox, mashrabiyaMat, 0, 8.8, 0, 0, 0, 0, 1.65, 9.8, baseW + 0.12);
      acc.addPart(unitBox, whiteMarbleMat, 0, baseH + 0.38, 0, 0, 0, 0, baseW + 0.46, 0.78, baseW + 0.46);
      acc.addPart(unitBox, goldMat, 0, baseH + 0.88, 0, 0, 0, 0, baseW + 0.52, 0.28, baseW + 0.52);

      acc.addPart(unitOct, stoneMat, 0, 24.4, 0, 0, 0, 0, 1.65, 15.2, 1.65, false);
      acc.addPart(unitOct, mashrabiyaMat, 0, 24.4, 0, 0, 0, 0, 1.7, 10.6, 1.7);
      addBalcony(32.1, 2.15, 1.4);

      acc.addPart(unitDodec, stoneMat, 0, 38.9, 0, 0, 0, 0, 1.35, 12.6, 1.35, false);
      acc.addPart(unitCollar, goldMat, 0, 39.4, 0, Math.PI / 2, 0, 0, 1.42, 1.42, 0.9);
      addBalcony(45.2, 1.82, 1.2);

      acc.addPart(unitDodec, whiteMarbleMat, 0, 49.3, 0, 0, 0, 0, 1.08, 7.2, 1.08);
      addBalcony(52.9, 1.52, 0.98);
      addLanternPavilion(53.3, 5.8, 1.18);
      addCupolaRibs(59.2, 1.24, 10);
      addFinial(60.8, 1.25);
    } else if (tier === 'classic') {
      const baseW = 2.8;
      const baseH = 13.0;
      acc.addPart(unitBox, warmGraniteMat, 0, 0.9, 0, 0, 0, 0, baseW + 0.36, 1.8, baseW + 0.36);
      acc.addPart(unitBox, stoneMat, 0, baseH / 2, 0, 0, 0, 0, baseW, baseH, baseW, false);
      acc.addPart(unitBox, mashrabiyaMat, 0, 7.0, 0, 0, 0, 0, baseW + 0.1, 7.6, 1.25);
      acc.addPart(unitBox, mashrabiyaMat, 0, 7.0, 0, 0, 0, 0, 1.25, 7.6, baseW + 0.1);
      acc.addPart(unitBox, whiteMarbleMat, 0, baseH + 0.31, 0, 0, 0, 0, baseW + 0.38, 0.62, baseW + 0.38);
      acc.addPart(unitBox, goldMat, 0, baseH + 0.72, 0, 0, 0, 0, baseW + 0.44, 0.22, baseW + 0.44);

      acc.addPart(unitOct, stoneMat, 0, 19.2, 0, 0, 0, 0, 1.32, 12.0, 1.32, false);
      acc.addPart(unitOct, mashrabiyaMat, 0, 19.3, 0, 0, 0, 0, 1.36, 8.0, 1.36);
      addBalcony(25.2, 1.72, 1.12);

      acc.addPart(unitDodec, stoneMat, 0, 30.2, 0, 0, 0, 0, 1.02, 9.2, 1.02, false);
      acc.addPart(unitCollar, goldMat, 0, 30.5, 0, Math.PI / 2, 0, 0, 1.08, 1.08, 0.75);
      addBalcony(34.8, 1.4, 0.92);
      addLanternPavilion(35.2, 4.5, 0.96);
      addCupolaRibs(39.8, 1.02, 8);
      addFinial(41.1, 0.94);
    } else {
      const baseW = 2.0;
      const baseH = 11.4;
      acc.addPart(unitBox, warmGraniteMat, 0, 0.7, 0, 0, 0, 0, baseW + 0.26, 1.4, baseW + 0.26);
      acc.addPart(unitBox, stoneMat, 0, baseH / 2, 0, 0, 0, 0, baseW, baseH, baseW, false);
      acc.addPart(unitArchCrown, goldMat, 0, 8.8, baseW * 0.51, 0, 0, 0, 0.95, 0.95, 0.95);
      acc.addPart(unitBox, whiteMarbleMat, 0, baseH + 0.22, 0, 0, 0, 0, baseW + 0.28, 0.5, baseW + 0.28);

      acc.addPart(unitOct, stoneMat, 0, 15.4, 0, 0, 0, 0, 0.92, 7.6, 0.92);
      acc.addPart(unitOct, mashrabiyaMat, 0, 15.4, 0, 0, 0, 0, 0.96, 4.8, 0.96);
      addBalcony(19.2, 1.22, 0.78);
      addLanternPavilion(19.5, 3.2, 0.74);
      addCupolaRibs(22.8, 0.8, 6);
      addFinial(23.8, 0.68);
    }

    const entries = acc.buildCachedEntries().map((e) => ({
      material: e.material,
      geo: track(e.geo),
      castShadow: e.castShadow,
    }));

    [
      unitBox,
      unitOct,
      unitDodec,
      unitCol,
      unitCorbel,
      unitBalcDeck,
      unitBalcRail,
      unitCollar,
      unitSpire,
      unitOrb,
      unitCrescent,
      unitCupola,
      unitArchCrown,
    ].forEach((u) => u.dispose());

    tierMergedCache.set(tier, entries);
    return entries;
  };

  return (x: number, z: number, tier: MinaretTier, heightMult = 1): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const blueprint = getTierBlueprint(tier);
    for (let i = 0; i < blueprint.length; i++) {
      const part = blueprint[i];
      const mesh = new THREE.Mesh(part.geo, part.material);
      mesh.castShadow = false;
      g.add(mesh);
    }
    g.scale.set(1, heightMult, 1);
    return g;
  };
}

/**
 * Builds an authentic multi-sided clerestory drum + sculpted ribbed Saudi dome + golden finial.
 * Merges engaged clerestory pilasters and meridional ribs into single cached geometries per dome signature.
 */
export function createSaudiRibbedDome(
  ctx: HaramArchContext,
  radius: number,
  drumHeight: number,
  options?: {
    ribCount?: number;
    finialScale?: number;
    sideSegments?: number;
    drumMat?: THREE.Material;
    domeMat?: THREE.Material;
  }
): THREE.Group {
  const { mats, track, isSoftwareGl, geoCache } = ctx;
  const g = new THREE.Group();
  const segs = options?.sideSegments ?? 16;
  const ribCount = options?.ribCount ?? 16;
  const finialScale = options?.finialScale ?? Math.max(0.75, radius / 6.5);

  const drumBodyMat = options?.drumMat ?? mats.stoneMat;
  const domeShellMat = options?.domeMat ?? mats.domeMat;

  const getGeo = (key: string, factory: () => THREE.BufferGeometry): THREE.BufferGeometry => {
    if (!geoCache) return track(factory());
    let geo = geoCache.get(key);
    if (!geo) {
      geo = track(factory());
      geoCache.set(key, geo);
    }
    return geo;
  };
  const domeKey = `${radius.toFixed(2)}:${drumHeight.toFixed(2)}:${segs}:${finialScale.toFixed(2)}`;

  // Lower stone plinth drum
  const drumBase = new THREE.Mesh(
    getGeo(`dBase:${domeKey}`, () => new THREE.CylinderGeometry(radius * 1.04, radius * 1.07, drumHeight * 0.35, segs)),
    mats.whiteMarbleMat
  );
  drumBase.position.y = drumHeight * 0.175;
  g.add(drumBase);

  // Clerestory windowed drum
  const clerestoryDrum = new THREE.Mesh(
    getGeo(`dClerestory:${domeKey}`, () => new THREE.CylinderGeometry(radius * 1.0, radius * 1.03, drumHeight * 0.65, segs)),
    drumBodyMat
  );
  clerestoryDrum.position.y = drumHeight * 0.675;
  g.add(clerestoryDrum);

  // Recessed arched mashrabiya clerestory strip
  const windowBand = new THREE.Mesh(
    getGeo(`dWinBand:${domeKey}`, () => new THREE.CylinderGeometry(radius * 1.015, radius * 1.015, drumHeight * 0.42, segs)),
    mats.mashrabiyaMat
  );
  windowBand.position.y = drumHeight * 0.66;
  g.add(windowBand);

  // Engaged stone pilasters dividing clerestory windows — merged into 1 draw call
  const mergedPiersGeo = getGeo(`dPiersMerged:${domeKey}`, () => {
    const unitPier = new THREE.BoxGeometry(radius * 0.13, drumHeight * 0.72, radius * 0.12);
    const acc = new StaticMergeAccumulator();
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      acc.addPart(
        unitPier,
        mats.stoneMat,
        Math.cos(a) * radius * 0.99,
        drumHeight * 0.66,
        Math.sin(a) * radius * 0.99,
        0,
        -a + Math.PI / 2,
        0
      );
    }
    unitPier.dispose();
    return acc.buildCachedEntries()[0]?.geo ?? new THREE.BufferGeometry();
  });
  g.add(new THREE.Mesh(mergedPiersGeo, mats.stoneMat));

  // Stepped golden & white marble cornice collar
  const cornice = new THREE.Mesh(
    getGeo(`dCornice:${domeKey}`, () => new THREE.CylinderGeometry(radius * 1.08, radius * 1.02, 0.55, segs)),
    mats.whiteMarbleMat
  );
  cornice.position.y = drumHeight + 0.18;
  const goldFrieze = new THREE.Mesh(
    getGeo(`dGoldFrieze:${domeKey}`, () => new THREE.TorusGeometry(radius * 1.04, 0.16, 6, segs)),
    mats.goldMat
  );
  goldFrieze.rotation.x = Math.PI / 2;
  goldFrieze.position.y = drumHeight + 0.42;
  g.add(cornice, goldFrieze);

  // Sculpted dome shell
  const domeMesh = new THREE.Mesh(
    getGeo(`dShell:${radius.toFixed(2)}`, () => new THREE.SphereGeometry(radius * 0.98, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2)),
    domeShellMat
  );
  domeMesh.scale.set(1, 0.92, 1);
  domeMesh.position.y = drumHeight + 0.38;
  g.add(domeMesh);

  // Meridional architectural ribs crowning the dome — merged into 1 draw call
  if (!isSoftwareGl && ribCount > 0) {
    const mergedRibsGeo = getGeo(`dRibsMerged:${domeKey}:${ribCount}`, () => {
      const ribGeo = new THREE.TorusGeometry(radius * 0.985, Math.max(0.08, radius * 0.024), 5, 16, Math.PI);
      const acc = new StaticMergeAccumulator();
      for (let i = 0; i < ribCount / 2; i++) {
        acc.addPart(
          ribGeo,
          mats.whiteMarbleMat,
          0,
          drumHeight + 0.38,
          0,
          0,
          (i / (ribCount / 2)) * Math.PI,
          0,
          1,
          0.92,
          1
        );
      }
      ribGeo.dispose();
      return acc.buildCachedEntries()[0]?.geo ?? new THREE.BufferGeometry();
    });
    g.add(new THREE.Mesh(mergedRibsGeo, mats.whiteMarbleMat));
  }

  // Lantern apex cap + golden spire + crescent
  const apexCap = new THREE.Mesh(
    getGeo(`dApex:${radius.toFixed(2)}`, () => new THREE.CylinderGeometry(radius * 0.16, radius * 0.24, 0.65, 12)),
    mats.goldMat
  );
  apexCap.position.y = drumHeight + 0.38 + radius * 0.92;
  const spireH = 2.6 * finialScale;
  const spire = new THREE.Mesh(
    getGeo(`dSpire:${finialScale.toFixed(2)}`, () => new THREE.CylinderGeometry(0.08 * finialScale, 0.22 * finialScale, spireH, 8)),
    mats.emissiveGoldMat
  );
  spire.position.y = drumHeight + 0.7 + radius * 0.92 + spireH * 0.5;

  const crescent = new THREE.Mesh(
    getGeo(
      `dCrescent:${finialScale.toFixed(2)}`,
      () => new THREE.TorusGeometry(0.42 * finialScale, 0.09 * finialScale, 8, 14, Math.PI * 1.45)
    ),
    mats.emissiveGoldMat
  );
  crescent.position.y = drumHeight + 0.7 + radius * 0.92 + spireH + 0.28 * finialScale;
  crescent.rotation.z = Math.PI * 0.78;

  g.add(apexCap, spire, crescent);
  return g;
}

/**
 * Builds an authentic Saudi Royal Tri-Arch Portal (used for King Abdulaziz 1,
 * King Fahd 79, and King Abdullah 100 gates) with statically merged material buckets (~7 draw calls vs ~35).
 */
export function buildRoyalHaramPortal(
  ctx: HaramArchContext,
  gate: HaramGateInfo,
  plaqueMat: THREE.Material
): {
  group: THREE.Group;
  jambOffsets: Array<{ offX: number; halfW: number; halfD: number }>;
} {
  const { mats, track, geoCache } = ctx;
  const {
    stoneMat,
    whiteMarbleMat,
    warmGraniteMat,
    goldMat,
    bronzeMat,
    mashrabiyaMat,
    lampGlowMat,
  } = mats;

  const gWrap = new THREE.Group();
  const isRoyalTriArch =
    gate.id === 'gate-1' || gate.id === 'gate-79' || gate.id === 'gate-100';

  if (isRoyalTriArch) {
    const isGate100 = gate.id === 'gate-100';
    const scaleH = isGate100 ? 1.15 : 1.0;

    const acc = new StaticMergeAccumulator();
    const temps: THREE.BufferGeometry[] = [];
    const tmp = <T extends THREE.BufferGeometry>(geo: T): T => {
      temps.push(geo);
      return geo;
    };

    const pGeo = tmp(new THREE.BoxGeometry(2.0, 17.4 * scaleH, 3.0));
    acc.addPart(pGeo, stoneMat, -4.6, 8.7 * scaleH, 0);
    acc.addPart(pGeo, stoneMat, 4.6, 8.7 * scaleH, 0);

    const sidePGeo = tmp(new THREE.BoxGeometry(1.5, 13.8 * scaleH, 2.5));
    acc.addPart(sidePGeo, stoneMat, -8.6, 6.9 * scaleH, -0.2);
    acc.addPart(sidePGeo, stoneMat, 8.6, 6.9 * scaleH, -0.2);

    const plinthGeo = tmp(new THREE.BoxGeometry(2.15, 2.2, 3.15));
    [-4.6, 4.6].forEach((px) => acc.addPart(plinthGeo, warmGraniteMat, px, 1.1, 0));

    const sidePlinthGeo = tmp(new THREE.BoxGeometry(1.65, 2.2, 2.65));
    [-8.6, 8.6].forEach((px) => acc.addPart(sidePlinthGeo, warmGraniteMat, px, 1.1, -0.2));

    const colGeo = tmp(new THREE.CylinderGeometry(0.42, 0.48, 12.2 * scaleH, 10));
    const capGeo = tmp(new THREE.CylinderGeometry(0.68, 0.44, 0.7, 8));
    [-3.55, 3.55].forEach((cx) => {
      acc.addPart(colGeo, whiteMarbleMat, cx, 6.1 * scaleH, 1.32);
      acc.addPart(capGeo, goldMat, cx, 12.4 * scaleH, 1.32);
    });

    acc.addBox(whiteMarbleMat, 12.2, 3.6 * scaleH, 3.2, 0, 17.6 * scaleH, 0);
    acc.addBox(stoneMat, 9.6, 1.5 * scaleH, 2.8, 0, 20.1 * scaleH, 0);
    acc.addBox(goldMat, 12.6, 0.6, 3.35, 0, 19.35 * scaleH, 0);
    acc.addBox(goldMat, 5.8, 0.7 * scaleH, 2.9, 0, 21.15 * scaleH, 0);
    acc.addPart(tmp(new THREE.TorusGeometry(3.55, 0.52, 8, 18, Math.PI)), goldMat, 0, 12.0 * scaleH, 1.25);

    const centralClearH = 5.4;
    const centralSpandrelH = 16.0 * scaleH - centralClearH;
    acc.addBox(stoneMat, 7.4, centralSpandrelH, 2.34, 0, centralClearH + centralSpandrelH / 2, 0);
    acc.addBox(goldMat, 7.46, 0.46, 2.94, 0, centralClearH + 0.2, 0);
    acc.addBox(whiteMarbleMat, 7.3, 1.38, 2.68, 0, centralClearH + 1.1, 0);
    const transomH = 15.6 * scaleH - (centralClearH + 1.75);
    acc.addBox(mashrabiyaMat, 7.1, transomH, 2.48, 0, centralClearH + 1.75 + transomH / 2, 0);

    const sideClearH = 4.9;
    const sideSpandrelH = 13.2 * scaleH - sideClearH;
    const sideTransomH = 13.0 * scaleH - (sideClearH + 1.25);
    const sideLintelGeo = tmp(new THREE.BoxGeometry(3.4, 2.4 * scaleH, 2.6));
    const sideArchGeo = tmp(new THREE.TorusGeometry(1.4, 0.34, 6, 12, Math.PI));
    const sideSpandrelGeo = tmp(new THREE.BoxGeometry(2.6, sideSpandrelH, 1.88));
    const sideDoorTrimGeo = tmp(new THREE.BoxGeometry(2.65, 0.36, 2.36));
    const sideFriezeGeo = tmp(new THREE.BoxGeometry(2.55, 0.96, 2.16));
    const sideTransomGeo = tmp(new THREE.BoxGeometry(2.45, sideTransomH, 2.02));
    [-6.65, 6.65].forEach((sx) => {
      acc.addPart(sideLintelGeo, whiteMarbleMat, sx, 14.2 * scaleH, -0.2);
      acc.addPart(sideArchGeo, goldMat, sx, 9.8 * scaleH, 0.92);
      acc.addPart(sideSpandrelGeo, stoneMat, sx, sideClearH + sideSpandrelH / 2, -0.2);
      acc.addPart(sideDoorTrimGeo, goldMat, sx, sideClearH + 0.16, -0.2);
      acc.addPart(sideFriezeGeo, whiteMarbleMat, sx, sideClearH + 0.81, -0.2);
      acc.addPart(sideTransomGeo, mashrabiyaMat, sx, sideClearH + 1.25 + sideTransomH / 2, -0.2);
    });

    acc.addBox(whiteMarbleMat, 19.2, 0.14, 4.4, 0, 0.06, 0);

    const doorGeo = tmp(new THREE.BoxGeometry(0.26, 5.35, 2.3));
    acc.addPart(doorGeo, bronzeMat, -3.35, 2.675, -1.2);
    acc.addPart(doorGeo, bronzeMat, 3.35, 2.675, -1.2);

    const lampGeo = tmp(new THREE.SphereGeometry(0.42, 8, 8));
    [-4.6, 4.6, -8.6, 8.6].forEach((lx) => {
      acc.addPart(lampGeo, lampGlowMat, lx, 4.9, lx === -8.6 || lx === 8.6 ? 1.25 : 1.68);
    });

    acc.buildIntoGroup(gWrap, track);
    for (let i = 0; i < temps.length; i++) temps[i].dispose();

    // Unique per-gate Arabic/number plaques remain individual meshes
    const plaqueKey = `royalPlaque:${scaleH}`;
    let plaqueGeo = geoCache?.get(plaqueKey);
    if (!plaqueGeo) {
      plaqueGeo = track(new THREE.PlaneGeometry(9.6, 2.6));
      geoCache?.set(plaqueKey, plaqueGeo);
    }
    const plaqueFront = new THREE.Mesh(plaqueGeo, plaqueMat);
    plaqueFront.position.set(0, 17.6 * scaleH, 1.66);
    const plaqueBack = new THREE.Mesh(plaqueGeo, plaqueMat);
    plaqueBack.position.set(0, 17.6 * scaleH, -1.66);
    plaqueBack.rotation.y = Math.PI;
    gWrap.add(plaqueFront, plaqueBack);

    return {
      group: gWrap,
      jambOffsets: [
        { offX: -4.6, halfW: 1.05, halfD: 1.55 },
        { offX: 4.6, halfW: 1.05, halfD: 1.55 },
        { offX: -8.6, halfW: 0.78, halfD: 1.3 },
        { offX: 8.6, halfW: 0.78, halfD: 1.3 },
      ],
    };
  }

  return {
    group: gWrap,
    jambOffsets: gate.isMajor
      ? [
          { offX: -4.4, halfW: 0.92, halfD: 1.32 },
          { offX: 4.4, halfW: 0.92, halfD: 1.32 },
        ]
      : [
          { offX: -2.6, halfW: 0.6, halfD: 0.96 },
          { offX: 2.6, halfW: 0.6, halfD: 0.96 },
        ],
  };
}
