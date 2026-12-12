import { HARAM_DIMENSIONS, HARAM_GATES } from '../models3D/masjidHaram/masjidHaram3DData';
import { getKaabaSanctuaryBoundaryR } from '../models3D/masjidHaram/scene/typesAndPaths';

/**
 * Navigation Grid Bounds & Resolution spanning Masjid al-Haram interior + outer plazas.
 * 2.0m cells give 127 x 164 = 20,828 cells: precomputing 9 multi-source Dijkstra flow fields
 * runs once in ~3ms with zero per-agent A* and zero per-frame heap allocations.
 */
const GRID_MIN_X = -124.0;
const GRID_MIN_Z = -190.0;
const CELL_SIZE = 2.0;
const GRID_COLS = 127; // X: -124 .. +130
const GRID_ROWS = 164; // Z: -190 .. +138
const CELL_COUNT = GRID_COLS * GRID_ROWS;
const INF_DIST = 1e7;

// Far outer plaza perimeter spawn pockets mapped to ALL open main & secondary HARAM_GATES.
// Every ground-floor worshipper spawns strictly at the outer border of the exterior plazas
// (never mid-plaza or right next to a gate door) and walks across the plaza through their
// assigned open gate centerline (`gateX, gateZ` -> `entryX, entryZ`).
const OUTER_PLAZA_BORDER_GATES = [
  // South outer perimeter (z = 128..134)
  { id: 'gate-1', x: -10, z: 130.5, spreadX: 12.0, spreadZ: 3.5, gateX: -10, gateZ: 84, entryX: -10, entryZ: 72, female: false, dir: 'south' },
  { id: 'gate-5', x: 26, z: 130.5, spreadX: 11.0, spreadZ: 3.5, gateX: 26, gateZ: 84, entryX: 24, entryZ: 72, female: false, dir: 'south' },
  { id: 'gate-8', x: 48.5, z: 129.5, spreadX: 9.0, spreadZ: 3.5, gateX: 48.5, gateZ: 74, entryX: 46, entryZ: 63, female: false, dir: 'south' },
  { id: 'gate-13', x: 73.4, z: 131.0, spreadX: 10.0, spreadZ: 3.5, gateX: 73.4, gateZ: 98.8, entryX: 73.4, entryZ: 84, female: false, dir: 'south' },
  // East outer perimeter (x = 123.5..127.5)
  { id: 'gate-15', x: 124.5, z: 32, spreadX: 3.0, spreadZ: 11.0, gateX: 88.7, gateZ: 28, entryX: 79.5, entryZ: 27, female: false, dir: 'east' },
  { id: 'gate-19', x: 124.5, z: 0, spreadX: 3.0, spreadZ: 12.0, gateX: 88.7, gateZ: 0, entryX: 74.0, entryZ: 0, female: false, dir: 'east' },
  { id: 'gate-22', x: 124.5, z: -30, spreadX: 3.0, spreadZ: 11.0, gateX: 88.7, gateZ: -28, entryX: 79.0, entryZ: -27, female: false, dir: 'east' },
  { id: 'gate-25', x: 123.5, z: -84, spreadX: 3.0, spreadZ: 10.0, gateX: 73.4, gateZ: -81.5, entryX: 73.4, entryZ: -68, female: false, dir: 'east' },
  // West outer perimeter (x = -114.5..-118.5)
  { id: 'gate-62', x: -115.5, z: -36, spreadX: 3.0, spreadZ: 10.0, gateX: -54, gateZ: -34, entryX: -43, entryZ: -28, female: false, dir: 'west' },
  { id: 'gate-70', x: -115.5, z: -6, spreadX: 3.0, spreadZ: 11.0, gateX: -63.5, gateZ: -6, entryX: -51, entryZ: -5, female: false, dir: 'west' },
  { id: 'gate-79', x: -116.0, z: 24, spreadX: 3.0, spreadZ: 12.0, gateX: -86, gateZ: 24, entryX: -72, entryZ: 22, female: false, dir: 'west' },
  { id: 'gate-88', x: -114.5, z: 82, spreadX: 3.5, spreadZ: 12.0, gateX: -60, gateZ: 68, entryX: -50, entryZ: 58, female: false, dir: 'west' },
  // North & North-East outer perimeter (z = -182..-186)
  { id: 'gate-40', x: 52, z: -183.5, spreadX: 10.0, spreadZ: 3.0, gateX: 42, gateZ: -60, entryX: 38, entryZ: -46, female: false, dir: 'north' },
  { id: 'gate-45', x: 0, z: -184.0, spreadX: 10.0, spreadZ: 3.0, gateX: 0, gateZ: -63, entryX: 0, entryZ: -48, female: false, dir: 'north' },
  { id: 'gate-100', x: 0, z: -184.0, spreadX: 12.0, spreadZ: 3.0, gateX: 0, gateZ: -155, entryX: 0, entryZ: -140, female: false, dir: 'north' },
  { id: 'gate-104', x: 32, z: -183.5, spreadX: 10.0, spreadZ: 3.0, gateX: 30, gateZ: -150, entryX: 28, entryZ: -136, female: false, dir: 'north' },
  { id: 'gate-119', x: 122.5, z: -112, spreadX: 3.0, spreadZ: 11.0, gateX: 56, gateZ: -86, entryX: 43, entryZ: -82, female: false, dir: 'east' },
  // North-West Expansion & NW Plaza (Dedicated Women's Gates — far NW outer borders)
  { id: 'gate-53', x: -50, z: -183.5, spreadX: 10.0, spreadZ: 3.0, gateX: -39, gateZ: -60, entryX: -35, entryZ: -46, female: true, dir: 'nw' },
  { id: 'gate-142', x: -32, z: -183.5, spreadX: 11.0, spreadZ: 3.0, gateX: -30, gateZ: -150, entryX: -28, entryZ: -136, female: true, dir: 'nw' },
  { id: 'gate-160', x: -115.5, z: -88, spreadX: 3.0, spreadZ: 12.0, gateX: -76, gateZ: -86, entryX: -60, entryZ: -83, female: true, dir: 'nw' },
  { id: 'nw-corner', x: -96, z: -183.0, spreadX: 12.0, spreadZ: 3.0, gateX: -76, gateZ: -86, entryX: -60, entryZ: -83, female: true, dir: 'nw' },
];

const MALE_SPAWN_GATES = OUTER_PLAZA_BORDER_GATES.filter((g) => !g.female);
const FEMALE_SPAWN_GATES = OUTER_PLAZA_BORDER_GATES.filter((g) => g.female);

const MASA_X = HARAM_DIMENSIONS.masaX;
// Interior 2nd-floor stair/escalator portals matching 2nd-floor prayer slabs (zero rooftops)
const RIWAQ_2F_STAIRS = [
  [-10, 49.5],
  [24, 44.5],
  [-49.5, 10],
  [-42, -26],
  [42, -26],
];
const MASA_2F_STAIRS = [
  [MASA_X - 8.5, 22],
  [MASA_X + 8.5, 22],
  [MASA_X - 8.5, -22],
  [MASA_X + 8.5, -22],
];
const EXP_2F_STAIRS_FEMALE = [
  [-44, -90],
  [-24, -80],
];
const EXP_2F_STAIRS_MALE = [
  [24, -80],
  [44, -90],
];

const INFLOW_TARGETS = [
  // 0: Inner Mataf Core (4 quadrants around Kaaba)
  [
    [0, 22],
    [0, -24],
    [22, 0],
    [-22, 0],
  ],
  // 1: South Riwaq & King Abdulaziz South Wing
  [
    [-10, 56],
    [16, 58],
    [-34, 62],
  ],
  // 2: West Riwaq & King Fahd West Wing
  [
    [-58, 4],
    [-64, 24],
    [-54, -22],
  ],
  // 3: Al-Mas'a & East Riwaq
  [
    [72, 0],
    [72, 38],
    [72, -38],
    [50, 0],
  ],
  // 4: North Riwaq & North-East Expansion (Male)
  [
    [0, -82],
    [20, -112],
    [4, -124],
  ],
  // 5: North-West 3rd Expansion (Dedicated Women's Hall)
  [
    [-44, -116],
    [-58, -110],
    [-36, -132],
  ],
];

// Reusable binary min-heap backed by flat typed arrays (zero object allocation)
class FlatMinHeap {
  constructor(capacity) {
    this.cells = new Int32Array(capacity);
    this.dists = new Float32Array(capacity);
    this.size = 0;
  }
  clear() {
    this.size = 0;
  }
  push(cell, dist) {
    let i = this.size++;
    this.cells[i] = cell;
    this.dists[i] = dist;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.dists[p] <= dist) break;
      this.cells[i] = this.cells[p];
      this.dists[i] = this.dists[p];
      i = p;
    }
    this.cells[i] = cell;
    this.dists[i] = dist;
  }
  popCell() {
    const top = this.cells[0];
    const lastIdx = --this.size;
    if (lastIdx > 0) {
      const c = this.cells[lastIdx];
      const d = this.dists[lastIdx];
      let i = 0;
      const half = this.size >> 1;
      while (i < half) {
        let child = (i << 1) + 1;
        const right = child + 1;
        if (right < this.size && this.dists[right] < this.dists[child]) {
          child = right;
        }
        if (d <= this.dists[child]) break;
        this.cells[i] = this.cells[child];
        this.dists[i] = this.dists[child];
        i = child;
      }
      this.cells[i] = c;
      this.dists[i] = d;
    }
    return top;
  }
}

const DX8 = [1, -1, 0, 0, 1, 1, -1, -1];
const DZ8 = [0, 0, 1, -1, 1, -1, 1, -1];
const COST8 = [1, 1, 1, 1, Math.SQRT2, Math.SQRT2, Math.SQRT2, Math.SQRT2];

function clampInt(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function hash01(seed, salt) {
  let h = (Math.imul(seed | 0, 374761393) + Math.imul(salt | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Precomputed Vector Flow-Field + Spatial Hash Grid Engine for Makkah Live Prayer.
 * Provides:
 *   - 6 sector inflow vector fields (Mataf, South, West, Mas'a/East, NE Expansion, NW Women's Hall)
 *   - 2 outward dispersal vector fields (EXIT_MALE, EXIT_FEMALE) routing through open Haram gates
 *   - Doorway bottleneck density mask for realistic queue throttling at narrow gates
 *   - O(1) spatial hash grid for active walker-to-walker personal-space separation
 */
export class HaramCrowdFlowFieldSystem {
  /**
   * @param {import('../models3D/masjidHaram/scene/materialsAndContext').HaramSceneContext} ctx
   */
  constructor(ctx) {
    this.ctx = ctx;
    this.blocked = new Uint8Array(CELL_COUNT);
    this.bottleneckMask = new Float32Array(CELL_COUNT);

    /** @type {Array<{ vx: Float32Array, vz: Float32Array, dist: Float32Array }>} */
    this.inflowFields = [];
    this.exitMaleField = null;
    this.exitFemaleField = null;

    // Spatial hash grid for active dynamic walkers (1.6m cell)
    this.dynCellSize = 1.6;
    this.dynCols = Math.ceil((GRID_COLS * CELL_SIZE) / this.dynCellSize);
    this.dynRows = Math.ceil((GRID_ROWS * CELL_SIZE) / this.dynCellSize);
    this.dynHead = new Int32Array(this.dynCols * this.dynRows).fill(-1);
    this.dynNext = null; // allocated lazily for max pool size

    // Per-gate load counters for fair load-balanced distribution across all four sides
    this._maleGateLoad = new Int32Array(MALE_SPAWN_GATES.length);
    this._femaleGateLoad = new Int32Array(FEMALE_SPAWN_GATES.length);

    this._buildNavGrid();
    this._buildAllFields();
  }

  resetGateLoads() {
    this._maleGateLoad.fill(0);
    this._femaleGateLoad.fill(0);
  }

  _worldToCol(x) {
    return clampInt(Math.floor((x - GRID_MIN_X) / CELL_SIZE), 0, GRID_COLS - 1);
  }

  _worldToRow(z) {
    return clampInt(Math.floor((z - GRID_MIN_Z) / CELL_SIZE), 0, GRID_ROWS - 1);
  }

  _colToWorld(c) {
    return GRID_MIN_X + (c + 0.5) * CELL_SIZE;
  }

  _rowToWorld(r) {
    return GRID_MIN_Z + (r + 0.5) * CELL_SIZE;
  }

  _markDisc(wx, wz, rad, val) {
    const cMin = this._worldToCol(wx - rad);
    const cMax = this._worldToCol(wx + rad);
    const rMin = this._worldToRow(wz - rad);
    const rMax = this._worldToRow(wz + rad);
    const rSq = rad * rad;
    for (let r = rMin; r <= rMax; r++) {
      const pz = this._rowToWorld(r);
      const dz = pz - wz;
      const rowOff = r * GRID_COLS;
      for (let c = cMin; c <= cMax; c++) {
        const px = this._colToWorld(c);
        const dx = px - wx;
        if (dx * dx + dz * dz <= rSq) {
          this.blocked[rowOff + c] = val;
        }
      }
    }
  }

  _buildNavGrid() {
    const colliders = this.ctx.layout.colliders;
    const doorways = this.ctx.layout.doorways || [];
    const masaX = HARAM_DIMENSIONS.masaX;
    const maqamX = HARAM_DIMENSIONS.maqamX;
    const maqamZ = HARAM_DIMENSIONS.maqamZ;

    // 1. Rasterize all solid structural colliders (walls, piers, barriers, large pillars)
    if (colliders) {
      const aabbs = colliders.aabbs || [];
      for (let i = 0; i < aabbs.length; i++) {
        const a = aabbs[i];
        const cMin = this._worldToCol(a.minX - 0.15);
        const cMax = this._worldToCol(a.maxX + 0.15);
        const rMin = this._worldToRow(a.minZ - 0.15);
        const rMax = this._worldToRow(a.maxZ + 0.15);
        for (let r = rMin; r <= rMax; r++) {
          const rowOff = r * GRID_COLS;
          for (let c = cMin; c <= cMax; c++) {
            this.blocked[rowOff + c] = 1;
          }
        }
      }

      const obbs = colliders.obbs || [];
      for (let i = 0; i < obbs.length; i++) {
        const o = obbs[i];
        const span = o.halfW + o.halfD + 0.35;
        const cMin = this._worldToCol(o.cx - span);
        const cMax = this._worldToCol(o.cx + span);
        const rMin = this._worldToRow(o.cz - span);
        const rMax = this._worldToRow(o.cz + span);
        for (let r = rMin; r <= rMax; r++) {
          const pz = this._rowToWorld(r);
          const rowOff = r * GRID_COLS;
          for (let c = cMin; c <= cMax; c++) {
            const px = this._colToWorld(c);
            const rx = px - o.cx;
            const rz = pz - o.cz;
            const lx = rx * o.cosR - rz * o.sinR;
            const lz = rx * o.sinR + rz * o.cosR;
            if (Math.abs(lx) <= o.halfW + 0.15 && Math.abs(lz) <= o.halfD + 0.15) {
              this.blocked[rowOff + c] = 1;
            }
          }
        }
      }

      const circles = colliders.circles || [];
      for (let i = 0; i < circles.length; i++) {
        const c = circles[i];
        if (c.r < 0.55) continue; // small poles steered smoothly by local collision avoidance
        this._markDisc(c.x, c.z, c.r + 0.15, 1);
      }
    }

    // 2. Rasterize Kaaba + Hijr Ismail, Maqam Ibrahim, Imam Mihrab, and Mas'a rocks/dividers
    for (let r = 0; r < GRID_ROWS; r++) {
      const pz = this._rowToWorld(r);
      const rowOff = r * GRID_COLS;
      for (let c = 0; c < GRID_COLS; c++) {
        const px = this._colToWorld(c);
        const ang = Math.atan2(pz, px);
        const sanR = getKaabaSanctuaryBoundaryR(ang) + 0.9;
        if (px * px + pz * pz < sanR * sanR) {
          this.blocked[rowOff + c] = 1;
          continue;
        }
        const mdx = px - maqamX;
        const mdz = pz - maqamZ;
        if (mdx * mdx + mdz * mdz < 1.9 * 1.9) {
          this.blocked[rowOff + c] = 1;
          continue;
        }
        // Protected Imam Sanctuary & Microphone Stand Exclusion Zone behind Maqam Ibrahim
        if (
          (px >= 10.0 && px <= 14.05 && Math.abs(pz - -0.95) <= 2.05) ||
          (px - 12.10) * (px - 12.10) + (pz - -0.95) * (pz - -0.95) < 2.05 * 2.05
        ) {
          this.blocked[rowOff + c] = 1;
          continue;
        }
        if (px >= masaX - 15.0 && px <= masaX + 15.0) {
          if (Math.abs(px - masaX) > 2.0 && Math.abs(px - masaX) < 3.3 && Math.abs(pz) < 57.5) {
            this.blocked[rowOff + c] = 1;
            continue;
          }
          if (Math.hypot(px - masaX, pz - 71.8) < 4.9 || Math.hypot(px - masaX, pz + 71.8) < 4.9) {
            this.blocked[rowOff + c] = 1;
          }
        }
      }
    }

    // 3. Explicitly carve open all architectural doorways & HARAM_GATES passages + populate bottleneck mask
    for (let i = 0; i < doorways.length; i++) {
      const p = doorways[i];
      const carveR = Math.max(1.8, p.clearHalfW - 0.15);
      // Carve along doorway normal (-3m .. +3m) so narrow walls never seal a doorway cell
      for (let t = -3.0; t <= 3.0; t += 1.5) {
        this._markDisc(p.x + p.nx * t, p.z + p.nz * t, carveR, 0);
      }
      this._markBottleneck(p.x, p.z, Math.max(4.8, p.clearHalfW + 2.2));
    }

    for (let i = 0; i < HARAM_GATES.length; i++) {
      const g = HARAM_GATES[i];
      const gx = g.position[0];
      const gz = g.position[2];
      const ix = g.interiorWalkPoint[0];
      const iz = g.interiorWalkPoint[2];
      const dx = ix - gx;
      const dz = iz - gz;
      const len = Math.hypot(dx, dz) || 1;
      const ux = dx / len;
      const uz = dz / len;
      const isRoyal = g.id === 'gate-1' || g.id === 'gate-79' || g.id === 'gate-100';
      const carveRad = isRoyal ? 3.8 : g.isMajor ? 3.2 : 2.6;
      // Carve wide unobstructed doorway center from 7m outside to 14m inside
      for (let t = -7.0; t <= Math.min(len, 14.0); t += 1.5) {
        this._markDisc(gx + ux * t, gz + uz * t, carveRad, 0);
      }
      this._markBottleneck(gx, gz, isRoyal ? 6.4 : 5.2);
    }
  }

  _markBottleneck(wx, wz, rad) {
    const cMin = this._worldToCol(wx - rad);
    const cMax = this._worldToCol(wx + rad);
    const rMin = this._worldToRow(wz - rad);
    const rMax = this._worldToRow(wz + rad);
    const rSq = rad * rad;
    for (let r = rMin; r <= rMax; r++) {
      const pz = this._rowToWorld(r);
      const dz = pz - wz;
      const rowOff = r * GRID_COLS;
      for (let c = cMin; c <= cMax; c++) {
        const px = this._colToWorld(c);
        const dx = px - wx;
        const dSq = dx * dx + dz * dz;
        if (dSq <= rSq) {
          const w = 1.0 - Math.sqrt(dSq) / rad;
          if (w > this.bottleneckMask[rowOff + c]) {
            this.bottleneckMask[rowOff + c] = w;
          }
        }
      }
    }
  }

  _computeDijkstraField(seedsXZ, femaleOnlyBounds = false) {
    const dist = new Float32Array(CELL_COUNT);
    dist.fill(INF_DIST);
    const heap = new FlatMinHeap(CELL_COUNT * 2);

    for (let s = 0; s < seedsXZ.length; s++) {
      const c = this._worldToCol(seedsXZ[s][0]);
      const r = this._worldToRow(seedsXZ[s][1]);
      const idx = r * GRID_COLS + c;
      if (this.blocked[idx] === 1) {
        // Nudge to nearest unblocked neighbor if seed fell on a pillar edge
        let picked = -1;
        for (let k = 0; k < 8; k++) {
          const nc = clampInt(c + DX8[k], 0, GRID_COLS - 1);
          const nr = clampInt(r + DZ8[k], 0, GRID_ROWS - 1);
          const nIdx = nr * GRID_COLS + nc;
          if (this.blocked[nIdx] === 0) {
            picked = nIdx;
            break;
          }
        }
        if (picked >= 0 && dist[picked] > 0) {
          dist[picked] = 0;
          heap.push(picked, 0);
        }
      } else if (dist[idx] > 0) {
        dist[idx] = 0;
        heap.push(idx, 0);
      }
    }

    while (heap.size > 0) {
      const cur = heap.popCell();
      const curD = dist[cur];
      const cr = Math.floor(cur / GRID_COLS);
      const cc = cur - cr * GRID_COLS;

      for (let k = 0; k < 8; k++) {
        const nc = cc + DX8[k];
        const nr = cr + DZ8[k];
        if (nc < 0 || nc >= GRID_COLS || nr < 0 || nr >= GRID_ROWS) continue;
        const nIdx = nr * GRID_COLS + nc;
        if (this.blocked[nIdx] === 1) continue;

        // Corner-cut guard on diagonals so walkers never scrape around wall corners
        if (k >= 4) {
          if (
            this.blocked[cr * GRID_COLS + nc] === 1 ||
            this.blocked[nr * GRID_COLS + cc] === 1
          ) {
            continue;
          }
        }

        // Keep dedicated female corridor inside NW sector when building female-only fields
        if (femaleOnlyBounds) {
          const wx = this._colToWorld(nc);
          const wz = this._rowToWorld(nr);
          if (wx > -18.0 && wz > -90.0) continue;
        }

        // Light bottleneck penalty balances traffic fairly across main and secondary gates
        const nextD = curD + COST8[k] * (1.0 + this.bottleneckMask[nIdx] * 0.12);
        if (nextD < dist[nIdx]) {
          dist[nIdx] = nextD;
          heap.push(nIdx, nextD);
        }
      }
    }

    // Build smooth gradient vector field (gx, gz pointing DOWN gradient toward seed!)
    const vx = new Float32Array(CELL_COUNT);
    const vz = new Float32Array(CELL_COUNT);

    for (let r = 0; r < GRID_ROWS; r++) {
      const rUp = Math.max(0, r - 1);
      const rDn = Math.min(GRID_ROWS - 1, r + 1);
      const rowOff = r * GRID_COLS;
      for (let c = 0; c < GRID_COLS; c++) {
        const idx = rowOff + c;
        if (this.blocked[idx] === 1) {
          // Point outward from blocked cell to nearest walkable neighbor so stray walkers escape easily
          let escX = 0;
          let escZ = 0;
          for (let k = 0; k < 8; k++) {
            const nc = clampInt(c + DX8[k], 0, GRID_COLS - 1);
            const nr = clampInt(r + DZ8[k], 0, GRID_ROWS - 1);
            if (this.blocked[nr * GRID_COLS + nc] === 0) {
              escX += DX8[k];
              escZ += DZ8[k];
            }
          }
          const el = Math.hypot(escX, escZ);
          if (el > 1e-4) {
            vx[idx] = escX / el;
            vz[idx] = escZ / el;
          }
          continue;
        }

        const cLt = Math.max(0, c - 1);
        const cRt = Math.min(GRID_COLS - 1, c + 1);

        const dHere = dist[idx];
        const dL = this.blocked[rowOff + cLt] === 1 ? dHere + 1.5 : dist[rowOff + cLt];
        const dR = this.blocked[rowOff + cRt] === 1 ? dHere + 1.5 : dist[rowOff + cRt];
        const dU = this.blocked[rUp * GRID_COLS + c] === 1 ? dHere + 1.5 : dist[rUp * GRID_COLS + c];
        const dD = this.blocked[rDn * GRID_COLS + c] === 1 ? dHere + 1.5 : dist[rDn * GRID_COLS + c];

        let gx = dL - dR;
        let gz = dU - dD;
        let gl = Math.hypot(gx, gz);
        if (gl < 1e-4) {
          // Fallback to lowest neighbor among all 8
          let bestD = dHere;
          for (let k = 0; k < 8; k++) {
            const nc = clampInt(c + DX8[k], 0, GRID_COLS - 1);
            const nr = clampInt(r + DZ8[k], 0, GRID_ROWS - 1);
            const nd = dist[nr * GRID_COLS + nc];
            if (nd < bestD) {
              bestD = nd;
              gx = DX8[k];
              gz = DZ8[k];
            }
          }
          gl = Math.hypot(gx, gz);
        }
        if (gl > 1e-4) {
          vx[idx] = gx / gl;
          vz[idx] = gz / gl;
        }
      }
    }

    return { vx, vz, dist };
  }

  _buildAllFields() {
    for (let i = 0; i < INFLOW_TARGETS.length; i++) {
      this.inflowFields.push(this._computeDijkstraField(INFLOW_TARGETS[i], i === 5));
    }

    const maleExitSeeds = MALE_SPAWN_GATES.map((g) => [g.x, g.z]);
    // Ensure every open exterior gate threshold is included as an exit sink corridor
    maleExitSeeds.push(
      [-60, 132],
      [-10, 132],
      [26, 132],
      [75, 132],
      [125, 65],
      [125, 18],
      [125, -18],
      [125, -65],
      [-116, 65],
      [-116, 15],
      [-116, -24],
      [18, -184],
      [48, -184]
    );
    this.exitMaleField = this._computeDijkstraField(maleExitSeeds, false);

    const femaleExitSeeds = FEMALE_SPAWN_GATES.map((g) => [g.x, g.z]);
    femaleExitSeeds.push([-68, -184], [-116, -120], [-116, -66]);
    this.exitFemaleField = this._computeDijkstraField(femaleExitSeeds, true);
  }

  /**
   * Samples smooth bilinear flow direction + bottleneck weight at any world `(x, z)`.
   * Zero allocations (`out.x`, `out.z`, `out.bottleneck`).
   */
  sampleFlow(field, x, z, out) {
    const fx = (x - GRID_MIN_X) / CELL_SIZE - 0.5;
    const fz = (z - GRID_MIN_Z) / CELL_SIZE - 0.5;
    const c0 = clampInt(Math.floor(fx), 0, GRID_COLS - 2);
    const r0 = clampInt(Math.floor(fz), 0, GRID_ROWS - 2);
    const tx = Math.max(0, Math.min(1, fx - c0));
    const tz = Math.max(0, Math.min(1, fz - r0));

    const i00 = r0 * GRID_COLS + c0;
    const i10 = i00 + 1;
    const i01 = i00 + GRID_COLS;
    const i11 = i01 + 1;

    const w00 = (1 - tx) * (1 - tz);
    const w10 = tx * (1 - tz);
    const w01 = (1 - tx) * tz;
    const w11 = tx * tz;

    const vx = field.vx[i00] * w00 + field.vx[i10] * w10 + field.vx[i01] * w01 + field.vx[i11] * w11;
    const vz = field.vz[i00] * w00 + field.vz[i10] * w10 + field.vz[i01] * w01 + field.vz[i11] * w11;
    const len = Math.hypot(vx, vz);
    if (len > 1e-4) {
      out.x = vx / len;
      out.z = vz / len;
    } else {
      out.x = 0;
      out.z = 0;
    }
    const cNear = this._worldToCol(x);
    const rNear = this._worldToRow(z);
    out.bottleneck = this.bottleneckMask[rNear * GRID_COLS + cNear];
  }

  /**
   * Returns Dijkstra cell distance to nearest sink for `(x, z)`. Zero allocations.
   */
  sampleDist(field, x, z) {
    const c = this._worldToCol(x);
    const r = this._worldToRow(z);
    return field.dist[r * GRID_COLS + c];
  }

  /**
   * Checks whether straight segment `(x0, z0) -> (x1, z1)` is free of solid walls,
   * Kaaba/Maqam colliders, and female-corridor boundaries. Zero allocations.
   */
  hasLineOfSight(x0, z0, x1, z1, femaleOnlyBounds = false) {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const dist = Math.hypot(dx, dz);
    if (dist <= 1.2) return true;
    const steps = Math.min(96, Math.ceil(dist / 1.1));
    const inv = 1 / steps;
    for (let i = 1; i < steps; i++) {
      const t = i * inv;
      const px = x0 + dx * t;
      const pz = z0 + dz * t;
      if (femaleOnlyBounds && px > -18.0 && pz > -90.0) return false;
      const c = this._worldToCol(px);
      const r = this._worldToRow(pz);
      if (this.blocked[r * GRID_COLS + c] === 1) return false;
    }
    return true;
  }

  /**
   * If desired heading `(dirX, dirZ)` leads into a blocked wall/pillar cell within ~1.6m,
   * picks the closest unobstructed angled slide direction (`out.x`, `out.z`).
   */
  steerAroundGridBlockers(wx, wz, dirX, dirZ, femaleOnlyBounds, out) {
    const lookX = wx + dirX * 1.65;
    const lookZ = wz + dirZ * 1.65;
    const c0 = this._worldToCol(lookX);
    const r0 = this._worldToRow(lookZ);
    const blockedAhead =
      this.blocked[r0 * GRID_COLS + c0] === 1 ||
      (femaleOnlyBounds && lookX > -18.0 && lookZ > -90.0);
    if (!blockedAhead) {
      out.x = dirX;
      out.z = dirZ;
      return;
    }
    const baseAng = Math.atan2(dirZ, dirX);
    const probeOffsets = [0.61, -0.61, 1.13, -1.13, 1.66, -1.66, 2.2, -2.2];
    for (let i = 0; i < probeOffsets.length; i++) {
      const ang = baseAng + probeOffsets[i];
      const ax = Math.cos(ang);
      const az = Math.sin(ang);
      const tx = wx + ax * 1.75;
      const tz = wz + az * 1.75;
      if (femaleOnlyBounds && tx > -18.0 && tz > -90.0) continue;
      const cc = this._worldToCol(tx);
      const rr = this._worldToRow(tz);
      if (this.blocked[rr * GRID_COLS + cc] === 0) {
        out.x = ax;
        out.z = az;
        return;
      }
    }
    out.x = dirX;
    out.z = dirZ;
  }

  /**
   * Returns whether navigation grid cell at `(x, z)` is solid/blocked.
   */
  isWorldCellBlocked(x, z, femaleOnlyBounds = false) {
    if (femaleOnlyBounds && x > -18.0 && z > -90.0) return true;
    const c = this._worldToCol(x);
    const r = this._worldToRow(z);
    return this.blocked[r * GRID_COLS + c] === 1;
  }

  _nudgeOutToWalkable(out, femaleOnlyBounds = false) {
    out.x = Math.max(GRID_MIN_X + 2, Math.min(GRID_MIN_X + GRID_COLS * CELL_SIZE - 2, out.x));
    out.z = Math.max(GRID_MIN_Z + 2, Math.min(GRID_MIN_Z + GRID_ROWS * CELL_SIZE - 2, out.z));
    if (!this.isWorldCellBlocked(out.x, out.z, femaleOnlyBounds)) return;
    const c0 = this._worldToCol(out.x);
    const r0 = this._worldToRow(out.z);
    for (let rad = 1; rad <= 4; rad++) {
      for (let k = 0; k < 8; k++) {
        const nc = clampInt(c0 + DX8[k] * rad, 1, GRID_COLS - 2);
        const nr = clampInt(r0 + DZ8[k] * rad, 1, GRID_ROWS - 2);
        const wx = this._colToWorld(nc);
        const wz = this._rowToWorld(nr);
        if (femaleOnlyBounds && wx > -18.0 && wz > -90.0) continue;
        if (this.blocked[nr * GRID_COLS + nc] === 0) {
          out.x = wx;
          out.z = wz;
          return;
        }
      }
    }
  }

  /**
   * Returns inflow field index (`0..5`, `-1` for outer-plaza steering, or `-3` for 2nd-floor interior deck walk).
   */
  getInflowFieldForSlot(x, z, zone, isFemale, isSecondFloor = false) {
    if (isSecondFloor) return -3;
    if (isFemale) {
      return zone === 3 ? -1 : 5;
    }
    if (zone === 3) return -1;
    if (zone === 0) return 0;
    if (zone === 2) return 3;
    if (z <= -43.0) return 4;
    if (z >= 43.0) return 1;
    if (x >= 42.0) return 3;
    return 2;
  }

  /**
   * Picks an interior stairwell/escalator landing on the matching 2nd-floor prayer slab.
   */
  pickSecondFloorPortalForSlot(slotIdx, px, pz, isFemale, out) {
    let pool;
    if (px >= 59.0 && Math.abs(pz) <= 60.5) {
      pool = MASA_2F_STAIRS;
    } else if (pz <= -60.5) {
      pool = isFemale || px < 0 ? EXP_2F_STAIRS_FEMALE : EXP_2F_STAIRS_MALE;
    } else {
      pool = RIWAQ_2F_STAIRS;
    }

    let bestIdx = 0;
    let secondIdx = 0;
    let d1 = Infinity;
    let d2 = Infinity;
    for (let i = 0; i < pool.length; i++) {
      const dx = pool[i][0] - px;
      const dz = pool[i][1] - pz;
      const d = dx * dx + dz * dz;
      if (d < d1) {
        d2 = d1;
        secondIdx = bestIdx;
        d1 = d;
        bestIdx = i;
      } else if (d < d2) {
        d2 = d;
        secondIdx = i;
      }
    }

    const chosen = hash01(slotIdx, 29) < 0.72 ? pool[bestIdx] : pool[secondIdx];
    const jx = (hash01(slotIdx, 53) - 0.5) * 1.2;
    const jz = (hash01(slotIdx, 67) - 0.5) * 1.2;
    out.x = chosen[0] + jx;
    out.z = chosen[1] + jz;
  }

  /**
   * Deterministic exterior spawn position strictly at the far outer edges/borders
   * of the Masjid al-Haram exterior plazas.
   * Assigns every interior worshipper via load-balanced selection across ALL open
   * main & secondary gates on all four sides and populates `out.gateX/gateZ/entryX/entryZ`
   * so walkers travel straight through wide gate centers without clumping or pillar stops.
   */
  pickSpawnPointForSlot(slotIdx, targetX, targetZ, zone, isFemale, isSecondFloor, out) {
    out.gateX = targetX;
    out.gateZ = targetZ;
    out.entryX = targetX;
    out.entryZ = targetZ;
    out.useGateWaypoint = false;

    if (isSecondFloor) {
      this.pickSecondFloorPortalForSlot(slotIdx, targetX, targetZ, isFemale, out);
      return;
    }

    const pool = isFemale ? FEMALE_SPAWN_GATES : MALE_SPAWN_GATES;
    const loads = isFemale ? this._femaleGateLoad : this._maleGateLoad;

    // For Outer Plaza worshippers (zone 3), strictly spawn at the far outer street border
    if (zone === 3) {
      const rJitter = (hash01(slotIdx, 31) - 0.5) * 16.0;
      const rDepth = hash01(slotIdx, 47) * 4.5;
      if (isFemale) {
        if (targetX <= -84.0) {
          out.x = -115.5 - rDepth * 0.6;
          out.z = Math.max(-180, Math.min(-54, targetZ + rJitter * 0.5));
        } else {
          out.x = Math.max(-110, Math.min(-24, targetX + rJitter * 0.5));
          out.z = -183.5 - rDepth * 0.6;
        }
        this._nudgeOutToWalkable(out, true);
        return;
      }
      if (targetZ >= 84.0) {
        out.x = Math.max(-112, Math.min(120, targetX + rJitter));
        out.z = 130.5 + rDepth * 0.7;
      } else if (targetZ <= -104.0) {
        out.x = Math.max(-22, Math.min(92, targetX + rJitter));
        out.z = -183.5 - rDepth * 0.6;
      } else if (targetX >= 86.0) {
        out.x = 124.5 + rDepth * 0.6;
        out.z = Math.max(-178, Math.min(96, targetZ + rJitter));
      } else {
        out.x = -115.5 - rDepth * 0.6;
        out.z = Math.max(-50, Math.min(102, targetZ + rJitter));
      }
      this._nudgeOutToWalkable(out, false);
      return;
    }

    // Interior zones (Mataf / Riwaqs / Mas'a / Expansions):
    // Fair load-balanced assignment across ALL open gates on all 4 sides combining
    // distance to target + current gate load penalty so every gate receives balanced flow
    // and no single door overflows while side gates remain empty.
    let avgLoad = 0;
    for (let i = 0; i < pool.length; i++) avgLoad += loads[i];
    avgLoad /= Math.max(1, pool.length);

    let chosenIdx = 0;
    let bestScore = Infinity;
    const isCentralMataf = zone === 0 || Math.hypot(targetX, targetZ) < 46;
    const hashBias = hash01(slotIdx, 19);

    for (let i = 0; i < pool.length; i++) {
      const g = pool[i];
      const dist = Math.hypot(g.gateX - targetX, g.gateZ - targetZ);
      // Central Mataf uses stronger round-robin load balancing so all 4 directions fill equally
      const loadPenalty = (loads[i] - avgLoad) * (isCentralMataf ? 46.0 : 28.0);
      const distWeight = isCentralMataf ? 0.25 : 0.72;
      const jitter = (hash01(slotIdx, 97 + i * 13) - 0.5) * 14.0;
      // Slight rotation preference for perfectly uniform live-sync initial spread
      const rrPenalty = i === Math.floor(hashBias * pool.length) ? -12.0 : 0.0;
      const score = dist * distWeight + loadPenalty + jitter + rrPenalty;
      if (score < bestScore) {
        bestScore = score;
        chosenIdx = i;
      }
    }

    loads[chosenIdx]++;
    const gate = pool[chosenIdx];
    const jx = (hash01(slotIdx, 53) - 0.5) * gate.spreadX;
    const jz = (hash01(slotIdx, 67) - 0.5) * gate.spreadZ;
    out.x = gate.x + jx;
    out.z = gate.z + jz;
    out.gateX = gate.gateX;
    out.gateZ = gate.gateZ;
    out.entryX = gate.entryX;
    out.entryZ = gate.entryZ;
    out.useGateWaypoint = true;
    this._nudgeOutToWalkable(out, isFemale);
  }

  /**
   * Rebuilds flat spatial hash grid over active pooled walkers for O(1) neighbor separation.
   */
  rebuildWalkerSpatialGrid(maxPoolSize, poolActive, posX, posZ) {
    if (!this.dynNext || this.dynNext.length < maxPoolSize) {
      this.dynNext = new Int32Array(maxPoolSize);
    }
    this.dynHead.fill(-1);
    const cs = this.dynCellSize;
    const cols = this.dynCols;
    const rows = this.dynRows;
    for (let w = 0; w < maxPoolSize; w++) {
      if (poolActive[w] === 0) continue;
      const cx = clampInt(Math.floor((posX[w] - GRID_MIN_X) / cs), 0, cols - 1);
      const cz = clampInt(Math.floor((posZ[w] - GRID_MIN_Z) / cs), 0, rows - 1);
      const cell = cz * cols + cx;
      this.dynNext[w] = this.dynHead[cell];
      this.dynHead[cell] = w;
    }
  }

  /**
   * Computes personal-space separation push `(out.x, out.z)` and local neighbor count
   * for active walker `w` in O(1) average time.
   */
  computeNeighborSeparation(w, wx, wz, poolActive, posX, posZ, out) {
    const cs = this.dynCellSize;
    const cols = this.dynCols;
    const rows = this.dynRows;
    const cx = clampInt(Math.floor((wx - GRID_MIN_X) / cs), 0, cols - 1);
    const cz = clampInt(Math.floor((wz - GRID_MIN_Z) / cs), 0, rows - 1);

    let pushX = 0;
    let pushZ = 0;
    let nearCount = 0;
    const minSep = 0.72;
    const minSepSq = minSep * minSep;

    for (let dz = -1; dz <= 1; dz++) {
      const nr = cz + dz;
      if (nr < 0 || nr >= rows) continue;
      const rowOff = nr * cols;
      for (let dx = -1; dx <= 1; dx++) {
        const nc = cx + dx;
        if (nc < 0 || nc >= cols) continue;
        let other = this.dynHead[rowOff + nc];
        let guard = 0;
        while (other >= 0 && guard++ < 14) {
          if (other !== w && poolActive[other] === 1) {
            const ox = wx - posX[other];
            const oz = wz - posZ[other];
            const dSq = ox * ox + oz * oz;
            if (dSq < 1.96) nearCount++;
            if (dSq < minSepSq) {
              if (dSq > 1e-4) {
                const d = Math.sqrt(dSq);
                const strength = (minSep - d) / minSep;
                pushX += (ox / d) * strength;
                pushZ += (oz / d) * strength;
              } else {
                const a = (w * 2.39996) % (Math.PI * 2);
                pushX += Math.cos(a) * 0.5;
                pushZ += Math.sin(a) * 0.5;
              }
            }
          }
          other = this.dynNext[other];
        }
      }
    }

    out.x = pushX;
    out.z = pushZ;
    out.nearCount = nearCount;
  }

  /**
   * Checks if an exiting walker has crossed outside the outer perimeter of the Haram plazas.
   */
  hasClearedOuterExit(x, z, zone, isFemale) {
    if (isFemale) {
      return x <= -110.5 || z <= -178.0 || (zone === 3 && (x <= -104.0 || z <= -172.0));
    }
    return x <= -111.5 || x >= 120.0 || z >= 127.0 || z <= -179.0;
  }
}
