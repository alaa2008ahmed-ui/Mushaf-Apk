// ============================================================================
// LivePrayerAudioSequencer — 100% Audio-Driven Makkah & Madinah Salah Engine
// ============================================================================
// Single-channel HTML5 Audio state machine synchronizing:
//   - Haram-specific Adhan (azan1.mp3 / azan2.mp3)
//   - Full Iqamah call (الاقامه_مكه_المدينه.mp3)
//   - Row Straightening / Taswiyah (استوو_مكه_المدينه.mp3)
//   - Takbirat (التكبير_مكه.mp3 / التكبير_المدينه.mp3) at every transition
//   - Dynamic Jahri Quran Recitation (Fajr, Maghrib, Isha Raka'ah 1 & 2)
//     using diverse reciters from ARABIC_READERS for Al-Fatihah + 3..10 ayahs
//     from short Surahs (78..114) by the SAME reciter, chained via onended
//   - Tasmee' & Tahmeed (سمع الله لمن حمده_مكه.mp3 / _المدينه.mp3)
//   - Tasleem (التسليم_مكه.mp3 / التسليم_المدينه.mp3)
//
// Zero overlapping channels. Gracefully handles browser autoplay locks, mute
// toggles, pause/resume, playbackRate (preview timeScale), and offline fallback.
// ============================================================================

import {
  ARABIC_READERS,
  DEFAULT_ARABIC_READER_ID,
  type ReaderItem,
} from '../../../components/QuranReader/constants';
import {
  acquireListenInterruption,
  releaseListenInterruption,
} from '../../../utils/audio/listenAudioCoordinator';
import {
  createEmptySalahPose,
  type PrayerRakahCount,
  type UnifiedSalahPose,
} from './unifiedPrayerSystem';

export type HaramLocation = 'makkah' | 'madinah';
export type PrayerId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type AudioPrayerStepKind =
  | 'idle'
  | 'adhan'
  | 'iqamah'
  | 'taswiyah'
  | 'takbir_ihram'
  | 'rise_qiyam_takbir'
  | 'qiyam_recite'
  | 'ruku_takbir'
  | 'tasmee_itidal'
  | 'sujud1_takbir'
  | 'jalsa_takbir'
  | 'sujud2_takbir'
  | 'tashahhud_mid_takbir'
  | 'tashahhud_mid_hold'
  | 'tashahhud_final_takbir'
  | 'tashahhud_final_hold'
  | 'tasleem'
  | 'completed';

export interface RecitationDisplayInfo {
  readerId: string;
  readerName: string;
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  totalAyahs: number;
  isFatihah: boolean;
}

export interface AudioPoseSnapshot {
  active: boolean;
  haram: HaramLocation;
  prayerId: PrayerId;
  rakahs: PrayerRakahCount;
  currentRakah: number;
  stepKind: AudioPrayerStepKind;
  stepElapsedSec: number;
  stepDurationSec: number;
  audioProgress: number; // 0..1 of active audio clip
  recitationInfo: RecitationDisplayInfo | null;
  isMuted: boolean;
  autoplayBlocked: boolean;
}

export interface AyahQueueItem {
  url: string;
  fallbackUrl: string;
  readerId: string;
  readerName: string;
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  totalAyahs: number;
  isFatihah: boolean;
  estDurationSec: number;
}

export interface FixedPrayerAyahSegment {
  index: number;
  startSec: number;
  endSec: number;
  durationSec: number;
  item: AyahQueueItem;
}

export interface FixedPrayerTimelineEvent {
  id: string;
  rakah: number;
  stepKind: AudioPrayerStepKind;
  startSec: number;
  endSec: number;
  durationSec: number;
  isSilent: boolean;
  ayahSegments?: FixedPrayerAyahSegment[];
}

export interface FixedPrayerTimeline {
  version: number;
  haram: HaramLocation;
  windowKey: string;
  prayerId: PrayerId;
  rakahs: PrayerRakahCount;
  iqamahMs: number;
  adhanDurationSec: number;
  totalDurationSec: number;
  tasleemStartSec: number;
  events: FixedPrayerTimelineEvent[];
}

export interface TimelinePositionResult {
  completed: boolean;
  event: FixedPrayerTimelineEvent | null;
  eventElapsedSec: number;
  ayahSegment: FixedPrayerAyahSegment | null;
  ayahElapsedSec: number;
}

interface ShortSurahMeta {
  number: number;
  name: string;
  ayahCount: number;
  safeMaxAyah?: number; // Exclude Sajdah verses from random congregational Qiyam ranges
}

// Verified exact ayah counts from /data/quran/quran-metadata.json (Surahs 78..114)
const SHORT_SURAHS: ShortSurahMeta[] = [
  { number: 78, name: 'النبأ', ayahCount: 40 },
  { number: 79, name: 'النازعات', ayahCount: 46 },
  { number: 80, name: 'عبس', ayahCount: 42 },
  { number: 81, name: 'التكوير', ayahCount: 29 },
  { number: 82, name: 'الانفطار', ayahCount: 19 },
  { number: 83, name: 'المطففين', ayahCount: 36 },
  { number: 84, name: 'الانشقاق', ayahCount: 25, safeMaxAyah: 20 },
  { number: 85, name: 'البروج', ayahCount: 22 },
  { number: 86, name: 'الطارق', ayahCount: 17 },
  { number: 87, name: 'الأعلى', ayahCount: 19 },
  { number: 88, name: 'الغاشية', ayahCount: 26 },
  { number: 89, name: 'الفجر', ayahCount: 30 },
  { number: 90, name: 'البلد', ayahCount: 20 },
  { number: 91, name: 'الشمس', ayahCount: 15 },
  { number: 92, name: 'الليل', ayahCount: 21 },
  { number: 93, name: 'الضحى', ayahCount: 11 },
  { number: 94, name: 'الشرح', ayahCount: 8 },
  { number: 95, name: 'التين', ayahCount: 8 },
  { number: 96, name: 'العلق', ayahCount: 19, safeMaxAyah: 18 },
  { number: 97, name: 'القدر', ayahCount: 5 },
  { number: 98, name: 'البينة', ayahCount: 8 },
  { number: 99, name: 'الزلزلة', ayahCount: 8 },
  { number: 100, name: 'العاديات', ayahCount: 11 },
  { number: 101, name: 'القارعة', ayahCount: 11 },
  { number: 102, name: 'التكاثر', ayahCount: 8 },
  { number: 103, name: 'العصر', ayahCount: 3 },
  { number: 104, name: 'الهمزة', ayahCount: 9 },
  { number: 105, name: 'الفيل', ayahCount: 5 },
  { number: 106, name: 'قريش', ayahCount: 4 },
  { number: 107, name: 'الماعون', ayahCount: 7 },
  { number: 108, name: 'الكوثر', ayahCount: 3 },
  { number: 109, name: 'الكافرون', ayahCount: 6 },
  { number: 110, name: 'النصر', ayahCount: 3 },
  { number: 111, name: 'المسد', ayahCount: 5 },
  { number: 112, name: 'الإخلاص', ayahCount: 4 },
  { number: 113, name: 'الفلق', ayahCount: 5 },
  { number: 114, name: 'الناس', ayahCount: 6 },
];

// Exclude child-teaching repeat styles ("Teacher" / "Muallim") so congregational recitation stays fluid
const CONGREGATIONAL_READERS: ReaderItem[] = (() => {
  const list = ARABIC_READERS.filter(
    (r) =>
      !r.id.toLowerCase().includes('teacher') &&
      !r.id.toLowerCase().includes('muallim')
  );
  return list.length > 0 ? list : ARABIC_READERS;
})();

const DEFAULT_READER: ReaderItem =
  CONGREGATIONAL_READERS.find((r) => r.id === DEFAULT_ARABIC_READER_ID) ||
  CONGREGATIONAL_READERS[0];

const AUDIO_BASE = '/assets/audio/';
function localAudio(filename: string): string {
  return encodeURI(AUDIO_BASE + filename);
}

// Measured exact MP3 durations (seconds) from public/assets/audio/
const CLIP_DURATIONS = {
  makkah: {
    adhan: 133.33,
    iqamah: 48.29,
    taswiyah: 8.33,
    takbir: 7.22,
    tasmee: 9.94,
    tasleem: 21.84,
  },
  madinah: {
    adhan: 186.15,
    iqamah: 48.29,
    taswiyah: 8.33,
    takbir: 6.46,
    tasmee: 9.79,
    tasleem: 21.84,
  },
} as const;

const URLS = {
  makkah: {
    adhan: '/assets/audio/azan1.mp3',
    iqamah: localAudio('الاقامه_مكه_المدينه.mp3'),
    taswiyah: localAudio('استوو_مكه_المدينه.mp3'),
    takbir: localAudio('التكبير_مكه.mp3'),
    tasmee: localAudio('سمع الله لمن حمده_مكه.mp3'),
    tasleemPrimary: localAudio('التسليم_مكه.mp3'),
    tasleemFallback: localAudio('التسليم_المدينه.mp3'),
  },
  madinah: {
    adhan: '/assets/audio/azan2.mp3',
    iqamah: localAudio('الاقامه_مكه_المدينه.mp3'),
    taswiyah: localAudio('استوو_مكه_المدينه.mp3'),
    takbir: localAudio('التكبير_المدينه.mp3'),
    tasmee: localAudio('سمع الله لمن حمده_المدينه.mp3'),
    tasleemPrimary: localAudio('التسليم_المدينه.mp3'),
    tasleemFallback: localAudio('التسليم_المدينه.mp3'),
  },
} as const;

const SILENT_STEP_DURATIONS = {
  qiyamSirriSec: 10.0,
  tashahhudMidHoldSec: 10.0,
  tashahhudFinalHoldSec: 12.0,
};

// Module-level check so Makkah checks once whether التسليم_مكه.mp3 exists as real audio
let _makkahTasleemResolvedUrl: string | null = null;
let _makkahTasleemCheckPromise: Promise<string> | null = null;

function resolveMakkahTasleemUrl(): Promise<string> {
  if (_makkahTasleemResolvedUrl) {
    return Promise.resolve(_makkahTasleemResolvedUrl);
  }
  if (_makkahTasleemCheckPromise) {
    return _makkahTasleemCheckPromise;
  }
  const primary = URLS.makkah.tasleemPrimary;
  const fallback = URLS.makkah.tasleemFallback;
  if (typeof fetch !== 'function') {
    _makkahTasleemResolvedUrl = fallback;
    return Promise.resolve(fallback);
  }
  _makkahTasleemCheckPromise = fetch(primary, { method: 'HEAD' })
    .then((res) => {
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (res.ok && (ct.startsWith('audio/') || ct.includes('octet-stream'))) {
        _makkahTasleemResolvedUrl = primary;
      } else {
        _makkahTasleemResolvedUrl = fallback;
      }
      return _makkahTasleemResolvedUrl;
    })
    .catch(() => {
      _makkahTasleemResolvedUrl = fallback;
      return fallback;
    });
  return _makkahTasleemCheckPromise;
}

function getMakkahTasleemUrlSync(): string {
  return _makkahTasleemResolvedUrl || URLS.makkah.tasleemFallback;
}

// Single-channel global registry: ensures Makkah & Madinah never overlap audio
let _activeGlobalSequencer: LivePrayerAudioSequencer | null = null;

function buildEveryAyahUrl(readerId: string, surah: number, ayah: number): string {
  const s = String(surah).padStart(3, '0');
  const a = String(ayah).padStart(3, '0');
  return `https://everyayah.com/data/${readerId}/${s}${a}.mp3`;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function cubicEaseInOut(a: number, b: number, x: number): number {
  if (x <= a) return 0;
  if (x >= b) return 1;
  const t = (x - a) / (b - a);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function hermiteSmooth(a: number, b: number, x: number): number {
  if (x <= a) return 0;
  if (x >= b) return 1;
  const t = (x - a) / (b - a);
  return t * t * (3 - 2 * t);
}

function pulseSmooth(a: number, b: number, c: number, d: number, x: number): number {
  if (x <= a || x >= d) return 0;
  if (x < b) return cubicEaseInOut(a, b, x);
  if (x <= c) return 1;
  return 1 - cubicEaseInOut(c, d, x);
}

export function isJahriPrayer(prayerId: PrayerId): boolean {
  return prayerId === 'fajr' || prayerId === 'maghrib' || prayerId === 'isha';
}

export function getPrayerRakahCountForId(prayerId: PrayerId): PrayerRakahCount {
  if (prayerId === 'fajr') return 2;
  if (prayerId === 'maghrib') return 3;
  return 4;
}

export function getAdhanClipDurationSec(haram: HaramLocation): number {
  return CLIP_DURATIONS[haram]?.adhan ?? CLIP_DURATIONS.makkah.adhan;
}

export function getIqamahClipDurationSec(haram: HaramLocation): number {
  return CLIP_DURATIONS[haram]?.iqamah ?? CLIP_DURATIONS.makkah.iqamah;
}

// ── Deterministic Fixed Prayer Timeline Builder & Storage Persistence ────────

const TIMELINE_STORAGE_PREFIX = 'live_prayer_timeline_v1:';
const TIMELINE_SCHEMA_VERSION = 1;
const _memoryTimelineCache = new Map<string, FixedPrayerTimeline>();

function hashStringSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1;
}

function createSeededRng(seedStr: string): () => number {
  let state = hashStringSeed(seedStr);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildDeterministicJahriQueue(
  rng: () => number,
  excludedSurahs: number[],
  preferredReader?: ReaderItem
): { queue: AyahQueueItem[]; reader: ReaderItem; surahNumber: number } {
  const readerPool = CONGREGATIONAL_READERS;
  const reader =
    preferredReader ||
    readerPool[Math.floor(rng() * readerPool.length)] ||
    DEFAULT_READER;

  const queue: AyahQueueItem[] = [];
  for (let a = 1; a <= 7; a++) {
    queue.push({
      url: buildEveryAyahUrl(reader.id, 1, a),
      fallbackUrl: buildEveryAyahUrl(DEFAULT_READER.id, 1, a),
      readerId: reader.id,
      readerName: reader.name,
      surahNumber: 1,
      surahName: 'الفاتحة',
      ayahNumber: a,
      totalAyahs: 7,
      isFatihah: true,
      estDurationSec: a === 7 ? 6.2 : 3.8,
    });
  }

  const surahPool = SHORT_SURAHS.filter((s) => !excludedSurahs.includes(s.number));
  const pool = surahPool.length > 0 ? surahPool : SHORT_SURAHS;
  const chosenSurah = pool[Math.floor(rng() * pool.length)] || SHORT_SURAHS[0];
  const maxSafe = chosenSurah.safeMaxAyah || chosenSurah.ayahCount;

  let startAyah = 1;
  let len = maxSafe;
  if (maxSafe > 10) {
    len = 3 + Math.floor(rng() * 8);
    startAyah =
      rng() < 0.72
        ? 1
        : 1 + Math.floor(rng() * Math.max(1, maxSafe - len + 1));
  }

  for (let i = 0; i < len; i++) {
    const a = startAyah + i;
    if (a > maxSafe) break;
    queue.push({
      url: buildEveryAyahUrl(reader.id, chosenSurah.number, a),
      fallbackUrl: buildEveryAyahUrl(DEFAULT_READER.id, chosenSurah.number, a),
      readerId: reader.id,
      readerName: reader.name,
      surahNumber: chosenSurah.number,
      surahName: chosenSurah.name,
      ayahNumber: a,
      totalAyahs: chosenSurah.ayahCount,
      isFatihah: false,
      estDurationSec: 4.1,
    });
  }

  return { queue, reader, surahNumber: chosenSurah.number };
}

function buildFixedPrayerTimeline(
  haram: HaramLocation,
  prayerId: PrayerId,
  windowKey: string,
  iqamahMs: number
): FixedPrayerTimeline {
  const rakahs = getPrayerRakahCountForId(prayerId);
  const durs = CLIP_DURATIONS[haram] || CLIP_DURATIONS.makkah;
  const rng = createSeededRng(`${haram}|${prayerId}|${iqamahMs}|${windowKey}`);
  const events: FixedPrayerTimelineEvent[] = [];

  let cursorSec = 0;
  let seqIdx = 0;
  const pushEvent = (
    rakah: number,
    stepKind: AudioPrayerStepKind,
    durationSec: number,
    isSilent: boolean,
    ayahItems?: AyahQueueItem[]
  ) => {
    const startSec = Number(cursorSec.toFixed(3));
    let actualDur = durationSec;
    let ayahSegments: FixedPrayerAyahSegment[] | undefined;

    if (ayahItems && ayahItems.length > 0) {
      ayahSegments = [];
      let aCursor = startSec;
      for (let i = 0; i < ayahItems.length; i++) {
        const item = ayahItems[i];
        const aStart = Number(aCursor.toFixed(3));
        const aEnd = Number((aStart + item.estDurationSec).toFixed(3));
        ayahSegments.push({
          index: i,
          startSec: aStart,
          endSec: aEnd,
          durationSec: item.estDurationSec,
          item,
        });
        aCursor = aEnd;
      }
      actualDur = Number((aCursor - startSec).toFixed(3));
    }

    const endSec = Number((startSec + actualDur).toFixed(3));
    events.push({
      id: `${seqIdx++}:${rakah}:${stepKind}`,
      rakah,
      stepKind,
      startSec,
      endSec,
      durationSec: Number(actualDur.toFixed(3)),
      isSilent,
      ...(ayahSegments ? { ayahSegments } : {}),
    });
    cursorSec = endSec;
  };

  pushEvent(1, 'iqamah', durs.iqamah, false);
  pushEvent(1, 'taswiyah', durs.taswiyah, false);

  const usedSurahs: number[] = [];
  // Keep one diverse reciter consistently leading the prayer's Jahri Rak'ahs
  const leadReader =
    CONGREGATIONAL_READERS[Math.floor(rng() * CONGREGATIONAL_READERS.length)] || DEFAULT_READER;

  let tasleemStartSec = 0;
  for (let r = 1; r <= rakahs; r++) {
    pushEvent(r, r === 1 ? 'takbir_ihram' : 'rise_qiyam_takbir', durs.takbir, false);

    if (isJahriPrayer(prayerId) && r <= 2) {
      const { queue, surahNumber } = buildDeterministicJahriQueue(rng, usedSurahs, leadReader);
      usedSurahs.push(surahNumber);
      pushEvent(r, 'qiyam_recite', 0, false, queue);
    } else {
      pushEvent(r, 'qiyam_recite', SILENT_STEP_DURATIONS.qiyamSirriSec, true);
    }

    pushEvent(r, 'ruku_takbir', durs.takbir, false);
    pushEvent(r, 'tasmee_itidal', durs.tasmee, false);
    pushEvent(r, 'sujud1_takbir', durs.takbir, false);
    pushEvent(r, 'jalsa_takbir', durs.takbir, false);
    pushEvent(r, 'sujud2_takbir', durs.takbir, false);

    if (r === 2 && rakahs > 2) {
      pushEvent(2, 'tashahhud_mid_takbir', durs.takbir, false);
      pushEvent(2, 'tashahhud_mid_hold', SILENT_STEP_DURATIONS.tashahhudMidHoldSec, true);
    } else if (r === rakahs) {
      pushEvent(r, 'tashahhud_final_takbir', durs.takbir, false);
      pushEvent(r, 'tashahhud_final_hold', SILENT_STEP_DURATIONS.tashahhudFinalHoldSec, true);
      tasleemStartSec = Number(cursorSec.toFixed(3));
      pushEvent(r, 'tasleem', durs.tasleem, false);
    }
  }

  return {
    version: TIMELINE_SCHEMA_VERSION,
    haram,
    windowKey,
    prayerId,
    rakahs,
    iqamahMs,
    adhanDurationSec: durs.adhan,
    totalDurationSec: Number(cursorSec.toFixed(3)),
    tasleemStartSec,
    events,
  };
}

function readTimelineFromStorage(storageKey: string): FixedPrayerTimeline | null {
  if (typeof window === 'undefined') return null;
  const stores: Storage[] = [];
  try {
    if (window.localStorage) stores.push(window.localStorage);
  } catch {}
  try {
    if (window.sessionStorage) stores.push(window.sessionStorage);
  } catch {}

  for (let i = 0; i < stores.length; i++) {
    try {
      const raw = stores[i].getItem(storageKey);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as FixedPrayerTimeline;
      if (
        parsed &&
        parsed.version === TIMELINE_SCHEMA_VERSION &&
        Array.isArray(parsed.events) &&
        parsed.events.length > 0 &&
        typeof parsed.totalDurationSec === 'number' &&
        parsed.totalDurationSec > 10
      ) {
        return parsed;
      }
    } catch {}
  }
  return null;
}

function writeTimelineToStorage(storageKey: string, timeline: FixedPrayerTimeline): void {
  if (typeof window === 'undefined') return;
  let serialized = '';
  try {
    serialized = JSON.stringify(timeline);
  } catch {
    return;
  }
  const nowMs = Date.now();
  const stores: Storage[] = [];
  try {
    if (window.localStorage) stores.push(window.localStorage);
  } catch {}
  try {
    if (window.sessionStorage) stores.push(window.sessionStorage);
  } catch {}

  for (let i = 0; i < stores.length; i++) {
    const store = stores[i];
    try {
      // Prune stale timelines well past their prayer+dispersal window
      const toRemove: string[] = [];
      for (let k = 0; k < store.length; k++) {
        const key = store.key(k);
        if (!key || !key.startsWith(TIMELINE_STORAGE_PREFIX) || key === storageKey) continue;
        try {
          const item = JSON.parse(store.getItem(key) || 'null') as FixedPrayerTimeline | null;
          if (!item || !item.iqamahMs || nowMs > item.iqamahMs + (item.totalDurationSec + 7200) * 1000) {
            toRemove.push(key);
          }
        } catch {
          toRemove.push(key);
        }
      }
      for (let r = 0; r < toRemove.length; r++) {
        store.removeItem(toRemove[r]);
      }
      store.setItem(storageKey, serialized);
    } catch {}
  }
}

export function getOrCreateFixedPrayerTimeline(
  haram: HaramLocation,
  prayerId: PrayerId,
  windowKey: string,
  iqamahMs: number,
  opts?: { persist?: boolean }
): FixedPrayerTimeline {
  const cacheKey = `${haram}:${windowKey}`;
  const storageKey = `${TIMELINE_STORAGE_PREFIX}${cacheKey}`;
  const shouldPersist = Boolean(opts?.persist);

  let timeline = _memoryTimelineCache.get(cacheKey) || null;
  if (!timeline && shouldPersist) {
    timeline = readTimelineFromStorage(storageKey);
  }
  if (!timeline) {
    timeline = buildFixedPrayerTimeline(haram, prayerId, windowKey, iqamahMs);
  }
  _memoryTimelineCache.set(cacheKey, timeline);
  if (shouldPersist) {
    writeTimelineToStorage(storageKey, timeline);
  }
  return timeline;
}

const _persistedRuntimeKeys = new Set<string>();

export function ensureFixedPrayerTimelinePersisted(
  haram: HaramLocation,
  prayerId: PrayerId,
  windowKey: string,
  iqamahMs: number
): FixedPrayerTimeline {
  const cacheKey = `${haram}:${windowKey}`;
  if (_persistedRuntimeKeys.has(cacheKey)) {
    const cached = _memoryTimelineCache.get(cacheKey);
    if (cached) return cached;
  }
  const tl = getOrCreateFixedPrayerTimeline(haram, prayerId, windowKey, iqamahMs, { persist: true });
  _persistedRuntimeKeys.add(cacheKey);
  return tl;
}

export function resolveTimelinePosition(
  timeline: FixedPrayerTimeline,
  elapsedSec: number
): TimelinePositionResult {
  const t = Math.max(0, elapsedSec);
  if (t >= timeline.totalDurationSec || timeline.events.length === 0) {
    return {
      completed: true,
      event: null,
      eventElapsedSec: 0,
      ayahSegment: null,
      ayahElapsedSec: 0,
    };
  }

  let activeEvent = timeline.events[timeline.events.length - 1];
  for (let i = 0; i < timeline.events.length; i++) {
    const ev = timeline.events[i];
    if (t < ev.endSec) {
      activeEvent = ev;
      break;
    }
  }

  const eventElapsedSec = Math.max(0, t - activeEvent.startSec);
  let ayahSegment: FixedPrayerAyahSegment | null = null;
  let ayahElapsedSec = 0;

  if (activeEvent.ayahSegments && activeEvent.ayahSegments.length > 0) {
    ayahSegment = activeEvent.ayahSegments[activeEvent.ayahSegments.length - 1];
    for (let j = 0; j < activeEvent.ayahSegments.length; j++) {
      const seg = activeEvent.ayahSegments[j];
      if (t < seg.endSec) {
        ayahSegment = seg;
        break;
      }
    }
    ayahElapsedSec = Math.max(0, t - ayahSegment.startSec);
  }

  return {
    completed: false,
    event: activeEvent,
    eventElapsedSec,
    ayahSegment,
    ayahElapsedSec,
  };
}

/**
 * Evaluates exact audio-driven UnifiedSalahPose for any wave delay (`0` for Imam, `0.05..0.25` for followers).
 */
export function evaluateAudioDrivenPose(
  snap: AudioPoseSnapshot,
  delaySec: number,
  out: UnifiedSalahPose = createEmptySalahPose(),
  oscTime: number = 0,
  tasleemMaxYawRad: number = 1.72
): UnifiedSalahPose {
  out.takbirRaise = 0;
  out.qiyamFold = 0;
  out.itidalAmt = 0;
  out.rukuAmt = 0;
  out.kneelAmt = 0;
  out.sujoodAmt = 0;
  out.julusSitAmt = 0;
  out.tashahhudAmt = 0;
  out.indexFingerPoint = 0;
  out.indexFingerOsc = 0;
  out.tasleemYaw = 0;
  out.rakahIndex = snap.currentRakah || 1;
  out.rukn = 'qiyam';

  const t = Math.max(0, snap.stepElapsedSec - Math.max(0, delaySec));
  const dur = Math.max(0.5, snap.stepDurationSec || 6.5);
  const k = snap.stepKind;

  switch (k) {
    case 'iqamah': {
      // Standing reverently upright facing Qiblah during Iqamah call
      out.qiyamFold = 0.04;
      (out as any).rukn = 'iqamah_stand';
      break;
    }

    case 'taswiyah': {
      // Standing upright while rows align horizontally and shoulders settle shoulder-to-shoulder
      out.qiyamFold = 0.04;
      const p = clamp01(t / dur);
      // Slight gentle head look during middle of Estawu to check row alignment
      if (delaySec > 0.01) {
        const glanceWave = Math.sin((p - 0.14) * Math.PI * 2.0);
        const env = pulseSmooth(0.12, 0.28, 0.72, 0.88, p);
        out.tasleemYaw = glanceWave * 0.14 * env;
      }
      (out as any).rukn = 'taswiyah_align';
      break;
    }

    case 'takbir_ihram': {
      // Imam leads Takbir at 0.00s, congregation trails smoothly 0.05..0.25s; hands raise then fold onto chest
      const raise = pulseSmooth(0.02, 0.65, 1.35, 2.55, t);
      const fold = cubicEaseInOut(1.55, 2.85, t);
      out.takbirRaise = raise;
      out.qiyamFold = fold;
      out.rukn = t < 2.2 ? 'takbir' : 'qiyam';
      break;
    }

    case 'rise_qiyam_takbir': {
      if (snap.currentRakah === 3) {
        // Rising from Mid-Tashahhud with Sunnah Raf' al-Yadayn before folding onto chest
        const sitClear = 1 - cubicEaseInOut(0.05, 1.85, t);
        const tashClear = 1 - hermiteSmooth(0.02, 0.85, t);
        const raf = pulseSmooth(1.25, 1.95, 2.55, 3.45, t);
        const fold = cubicEaseInOut(2.65, 3.75, t);
        out.kneelAmt = sitClear;
        out.tashahhudAmt = tashClear;
        out.takbirRaise = raf;
        out.qiyamFold = fold;
        out.rukn = t < 2.3 ? 'rise_qiyam' : 'qiyam';
      } else {
        // Rising smoothly from Sujood 2 to Qiyam
        const sujClear = 1 - hermiteSmooth(0.02, 1.05, t);
        const kneelClear = 1 - cubicEaseInOut(0.45, 2.35, t);
        const fold = cubicEaseInOut(1.90, 3.05, t);
        out.sujoodAmt = sujClear;
        out.kneelAmt = kneelClear;
        out.qiyamFold = fold;
        out.rukn = t < 2.35 ? 'rise_qiyam' : 'qiyam';
      }
      break;
    }

    case 'qiyam_recite': {
      out.qiyamFold = 1;
      out.rukn = 'qiyam';
      break;
    }

    case 'ruku_takbir': {
      // Release fold + Sunnah Raf' al-Yadayn + smooth 90° bow into Rukoo'
      const release = 1 - hermiteSmooth(0.0, 0.72, t);
      const raf = pulseSmooth(0.15, 0.55, 0.85, 1.30, t) * 0.85;
      const bow = cubicEaseInOut(0.85, 2.40, t);
      out.qiyamFold = release;
      out.takbirRaise = raf * (1 - bow);
      out.rukuAmt = bow;
      out.rukn = t < 1.3 ? 'raf_ruku' : 'ruku';
      break;
    }

    case 'tasmee_itidal': {
      // Imam rises on "Sami'Allahu liman hamidah" (~0.35s..2.35s);
      // Congregation rises staggered and settles upright into Muballigh's "Rabbana wa lakal hamd" (~2.0s..4.8s).
      const isImam = delaySec <= 0.005;
      const riseStart = isImam ? 0.28 : 1.55 + delaySec * 4.8;
      const riseEnd = isImam ? 2.15 : 3.65 + delaySec * 4.8;
      const rise = cubicEaseInOut(riseStart, riseEnd, t);
      const raf = pulseSmooth(riseStart + 0.15, riseStart + 0.65, riseEnd - 0.35, riseEnd + 0.55, t) * 0.82;
      out.rukuAmt = 1 - rise;
      out.itidalAmt = rise;
      out.takbirRaise = raf;
      out.rukn = 'itidal';
      break;
    }

    case 'sujud1_takbir': {
      const itidalFade = 1 - cubicEaseInOut(0.0, 1.10, t);
      const kneel = cubicEaseInOut(0.05, 1.35, t);
      const suj = cubicEaseInOut(0.75, 2.05, t);
      out.itidalAmt = itidalFade;
      out.kneelAmt = kneel;
      out.sujoodAmt = suj;
      out.rukn = t < 1.6 ? 'descent_sujood' : 'sujood_1';
      break;
    }

    case 'jalsa_takbir': {
      out.kneelAmt = 1;
      out.sujoodAmt = 1 - cubicEaseInOut(0.10, 1.55, t);
      out.rukn = 'jalsa';
      break;
    }

    case 'sujud2_takbir': {
      out.kneelAmt = 1;
      out.sujoodAmt = cubicEaseInOut(0.10, 1.55, t);
      out.rukn = t < 1.0 ? 'descent_sujood' : 'sujood_2';
      break;
    }

    case 'tashahhud_mid_takbir':
    case 'tashahhud_final_takbir': {
      out.kneelAmt = 1;
      out.sujoodAmt = 1 - cubicEaseInOut(0.08, 1.45, t);
      out.tashahhudAmt = hermiteSmooth(0.70, 1.65, t);
      out.indexFingerPoint = hermiteSmooth(1.10, 2.10, t);
      out.rukn = k === 'tashahhud_mid_takbir' ? 'tashahhud_mid' : 'tashahhud_final';
      break;
    }

    case 'tashahhud_mid_hold':
    case 'tashahhud_final_hold': {
      out.kneelAmt = 1;
      out.tashahhudAmt = 1;
      out.indexFingerPoint = 1;
      out.rukn = k === 'tashahhud_mid_hold' ? 'tashahhud_mid' : 'tashahhud_final';
      break;
    }

    case 'tasleem': {
      // Exact 0..1 progress locked to Tasleem audio clip (~21.84s)
      const pRaw = clamp01(snap.audioProgress > 0 ? snap.audioProgress : snap.stepElapsedSec / dur);
      const u = clamp01(pRaw - delaySec * 0.038);
      out.kneelAmt = 1;
      out.tashahhudAmt = 1 - hermiteSmooth(0.93, 0.99, u);
      out.indexFingerPoint = 1 - hermiteSmooth(0.0, 0.04, u);

      const rightTurn = pulseSmooth(0.03, 0.13, 0.34, 0.44, u);
      const leftTurn = pulseSmooth(0.51, 0.61, 0.84, 0.94, u);
      out.tasleemYaw = (leftTurn - rightTurn) * tasleemMaxYawRad;

      if (u < 0.48) out.rukn = 'tasleem_right';
      else if (u < 0.96) out.rukn = 'tasleem_left';
      else out.rukn = 'stand_up';
      break;
    }

    case 'completed': {
      out.kneelAmt = 1;
      out.julusSitAmt = 1;
      out.rukn = 'stand_up';
      break;
    }

    default:
      out.qiyamFold = 0.06;
      out.rukn = 'qiyam';
      break;
  }

  out.julusSitAmt = clamp01(out.kneelAmt * (1 - out.sujoodAmt));
  if (out.indexFingerPoint > 0.01) {
    out.indexFingerOsc = Math.sin(oscTime * 2.8) * out.indexFingerPoint;
  }
  return out;
}

/**
 * Computes subtle deterministic row-straightening lateral/forward offset (meters) during `taswiyah`.
 * Smoothly peaks around the middle of "استووا" and decays back to 0 cleanly before Takbirat al-Ihram.
 */
export function computeTaswiyahAlignmentOffset(
  snap: AudioPoseSnapshot | null | undefined,
  seed: number,
  outXY: { dx: number; dz: number }
): void {
  outXY.dx = 0;
  outXY.dz = 0;
  if (!snap || snap.stepKind !== 'taswiyah') return;
  const dur = Math.max(1, snap.stepDurationSec || 8.33);
  const p = clamp01(snap.stepElapsedSec / dur);
  const env = pulseSmooth(0.06, 0.25, 0.72, 0.94, p);
  if (env <= 0.001) return;

  // Gentle inward/forward shuffle toward row shoulder contact (<= ±4.5cm X, <= ±3.5cm Z)
  const osc = Math.sin(p * Math.PI * 3.0 + seed * 1.9) * 0.5 + Math.cos(p * Math.PI * 2.0 + seed * 0.7) * 0.5;
  const signX = Math.sin(seed * 12.9898) >= 0 ? 1 : -1;
  const signZ = Math.cos(seed * 78.233) >= 0 ? 1 : -1;
  outXY.dx = signX * 0.042 * env * (0.65 + 0.35 * osc);
  outXY.dz = signZ * 0.032 * env * (0.55 + 0.45 * Math.sin(p * Math.PI * 2.5 + seed));
}

export class LivePrayerAudioSequencer {
  public readonly haram: HaramLocation;
  private readonly coordinatorToken: string;

  private _activeAudio: HTMLAudioElement | null = null;
  private _preloadAudio: HTMLAudioElement | null = null;
  private _audioGeneration = 0;

  private _isMuted = false;
  private _paused = false;
  private _playbackRate = 1.0;
  private _autoplayBlocked = false;

  private _activeWindowKey = '';
  private _adhanCompletedWindowKey = '';

  private _prayerActive = false;
  private _prayerId: PrayerId = 'maghrib';
  private _rakahs: PrayerRakahCount = 3;
  private _currentRakah = 1;
  private _stepKind: AudioPrayerStepKind = 'idle';
  private _stepElapsedSec = 0;
  private _stepDurationSec = 0;
  private _lastClipUrl = '';
  private _lastClipFallbackUrl = '';
  private _pendingSeekSec = 0;
  private _tasleemCompletedCallback: (() => void) | null = null;

  // Live broadcast synchronization keys
  private _activeEventId = '';
  private _activeAyahSegmentIdx = -1;
  private _currentExpectedAudioOffsetSec = 0;
  private _lastLiveSyncTarget:
    | {
        mode: 'adhan';
        windowKey: string;
        prayerId: PrayerId;
        elapsedSec: number;
      }
    | {
        mode: 'prayer';
        windowKey: string;
        prayerId: PrayerId;
        elapsedSec: number;
        timeline: FixedPrayerTimeline;
      }
    | {
        mode: 'janazah';
        windowKey: string;
        prayerId: PrayerId;
        elapsedSec: number;
        durationSec: number;
      }
    | null = null;

  // Jahri Qiyam recitation queue (sourced from FixedPrayerTimeline)
  private _ayahQueue: AyahQueueItem[] = [];
  private _ayahIndex = -1;

  private _poseSnap: AudioPoseSnapshot;

  constructor(haram: HaramLocation) {
    this.haram = haram;
    this.coordinatorToken = `live-prayer-${haram}`;
    this._poseSnap = {
      active: false,
      haram,
      prayerId: 'maghrib',
      rakahs: 3,
      currentRakah: 1,
      stepKind: 'idle',
      stepElapsedSec: 0,
      stepDurationSec: 0,
      audioProgress: 0,
      recitationInfo: null,
      isMuted: false,
      autoplayBlocked: false,
    };

    // Preflight Makkah Tasleem availability cleanly without blocking
    if (haram === 'makkah') {
      void resolveMakkahTasleemUrl();
    }
  }

  public isMuted(): boolean {
    return this._isMuted;
  }

  public isAutoplayBlocked(): boolean {
    return this._autoplayBlocked;
  }

  public setMuted(muted: boolean): void {
    const next = Boolean(muted);
    if (this._isMuted === next) return;
    this._isMuted = next;
    if (next) {
      if (this._activeAudio) {
        try {
          this._activeAudio.muted = true;
          this._activeAudio.volume = 0;
        } catch {}
      }
      releaseListenInterruption(this.coordinatorToken);
    } else {
      this._autoplayBlocked = false;
      this._resumeAndSeekCurrentLiveAudio();
    }
    this._syncPoseSnapshot();
  }

  public toggleMute(): boolean {
    this.setMuted(!this._isMuted);
    return this._isMuted;
  }

  /**
   * Called on any user gesture (click / pointerdown / unmute) to unlock browser audio immediately,
   * seeking directly to the exact live broadcast second without ever restarting from 0.
   */
  public unlockAudio(): void {
    if (this._isMuted) {
      this.setMuted(false);
      return;
    }
    this._autoplayBlocked = false;
    this._resumeAndSeekCurrentLiveAudio();
    this._syncPoseSnapshot();
  }

  private _resumeAndSeekCurrentLiveAudio(): void {
    if (this._paused || this._isMuted || this._playbackRate > 4.0) return;

    // Re-sync target first if a live timeline is active
    if (this._lastLiveSyncTarget) {
      if (this._lastLiveSyncTarget.mode === 'adhan') {
        const target = this._lastLiveSyncTarget;
        const dur = getAdhanClipDurationSec(this.haram);
        if (target.elapsedSec >= 0 && target.elapsedSec < dur - 0.15) {
          this._seekOrStartClip(
            URLS[this.haram].adhan,
            target.elapsedSec,
            () => this._onAdhanEnded(target.windowKey)
          );
        }
        return;
      } else if (this._lastLiveSyncTarget.mode === 'janazah') {
        const target = this._lastLiveSyncTarget;
        const cue = this._resolveJanazahCue(target.elapsedSec, target.durationSec);
        if (cue && cue.offsetSec < cue.clipDurationSec - 0.15) {
          this._seekOrStartClip(cue.url, cue.offsetSec, () => {}, cue.fallbackUrl);
        }
        return;
      } else {
        const target = this._lastLiveSyncTarget;
        const pos = resolveTimelinePosition(target.timeline, target.elapsedSec);
        if (!pos.completed && pos.event && !pos.event.isSilent) {
          const offset = pos.ayahSegment ? pos.ayahElapsedSec : pos.eventElapsedSec;
          const clipInfo = this._resolveClipForEvent(pos.event, pos.ayahSegment);
          if (clipInfo) {
            this._seekOrStartClip(clipInfo.url, offset, clipInfo.onEnded, clipInfo.fallbackUrl);
          }
        }
        return;
      }
    }

    if (this._activeAudio && this._activeAudio.src) {
      this._seekElementSafely(this._activeAudio, this._currentExpectedAudioOffsetSec);
      acquireListenInterruption(this.coordinatorToken);
      this._attemptPlay(this._activeAudio);
    } else if (this._lastClipUrl) {
      this._playAudioUrl(
        this._lastClipUrl,
        Math.max(0, this._currentExpectedAudioOffsetSec),
        () => {},
        this._lastClipFallbackUrl || undefined
      );
    }
  }

  private _seekOrStartClip(
    url: string,
    offsetSec: number,
    onEnded: () => void,
    fallbackUrl?: string
  ): void {
    const safeOffset = Math.max(0, offsetSec);
    if (this._activeAudio && this._activeAudio.src && this._lastClipUrl === url) {
      this._pendingSeekSec = safeOffset;
      this._seekElementSafely(this._activeAudio, safeOffset);
      if (this._activeAudio.paused) {
        acquireListenInterruption(this.coordinatorToken);
        this._attemptPlay(this._activeAudio);
      }
    } else {
      this._playAudioUrl(url, safeOffset, onEnded, fallbackUrl);
    }
  }

  public setPaused(paused: boolean): void {
    const next = Boolean(paused);
    if (this._paused === next) return;
    this._paused = next;
    if (this._activeAudio) {
      try {
        if (next) {
          this._activeAudio.pause();
        } else if (this._activeAudio.src && !this._isMuted && this._playbackRate <= 4.0) {
          this._attemptPlay(this._activeAudio);
        }
      } catch {}
    }
  }

  public setPlaybackRate(rate: number): void {
    const rawRate = Math.max(0.5, Number(rate) || 1.0);
    const prevWasFast = this._playbackRate > 4.0;
    this._playbackRate = rawRate;
    const isFast = rawRate > 4.0;
    if (this._activeAudio) {
      try {
        if (isFast) {
          this._activeAudio.pause();
        } else {
          this._activeAudio.playbackRate = Math.min(4.0, rawRate);
          if (prevWasFast && !this._paused && !this._isMuted && !this._autoplayBlocked && this._activeAudio.src) {
            this._seekElementSafely(this._activeAudio, this._currentExpectedAudioOffsetSec);
            this._attemptPlay(this._activeAudio);
          }
        }
      } catch {}
    }
  }

  public stopAll(): void {
    this._audioGeneration++;
    this._stopActiveAudioElement();
    this._prayerActive = false;
    this._activeWindowKey = '';
    this._adhanCompletedWindowKey = '';
    this._activeEventId = '';
    this._activeAyahSegmentIdx = -1;
    this._currentExpectedAudioOffsetSec = 0;
    this._lastLiveSyncTarget = null;
    this._stepKind = 'idle';
    this._stepElapsedSec = 0;
    this._stepDurationSec = 0;
    this._ayahQueue = [];
    this._ayahIndex = -1;
    this._lastClipUrl = '';
    this._lastClipFallbackUrl = '';
    this._pendingSeekSec = 0;
    if (_activeGlobalSequencer === this) {
      _activeGlobalSequencer = null;
    }
    releaseListenInterruption(this.coordinatorToken);
    this._syncPoseSnapshot();
  }

  public dispose(): void {
    this.stopAll();
    this._tasleemCompletedCallback = null;
  }

  public setOnPrayerCompleted(cb: (() => void) | null): void {
    this._tasleemCompletedCallback = cb;
  }

  public getPoseSnapshot(): AudioPoseSnapshot {
    return this._poseSnap;
  }

  public isPrayerSequenceRunning(): boolean {
    return (
      this._prayerActive &&
      this._stepKind !== 'idle' &&
      this._stepKind !== 'adhan' &&
      this._stepKind !== 'completed'
    );
  }

  public hasCompletedCurrentPrayer(windowKey: string): boolean {
    return this._activeWindowKey === windowKey && this._stepKind === 'completed';
  }

  /**
   * Wall-clock synchronized Adhan controller.
   * - If `0 <= adhanElapsedSec < adhanDurationSec`: plays immediately starting at `adhanElapsedSec` (via Audio.currentTime).
   * - If `adhanElapsedSec >= adhanDurationSec`: never plays Adhan (its live broadcast window has already ended).
   */
  public syncAdhanLive(
    windowKey: string,
    prayerId: PrayerId,
    adhanElapsedSec: number,
    paused: boolean = false,
    playbackRate: number = 1.0
  ): void {
    this.setPaused(paused);
    this.setPlaybackRate(playbackRate);

    const adhanDur = getAdhanClipDurationSec(this.haram);
    const elapsed = Math.max(0, adhanElapsedSec);

    if (elapsed >= adhanDur - 0.15) {
      this._adhanCompletedWindowKey = windowKey;
      this._lastLiveSyncTarget = null;
      this.stopAdhanIfPlaying();
      return;
    }

    this._lastLiveSyncTarget = {
      mode: 'adhan',
      windowKey,
      prayerId,
      elapsedSec: elapsed,
    };

    if (this._adhanCompletedWindowKey === windowKey || this._prayerActive) {
      return;
    }

    const enteringFresh =
      this._stepKind !== 'adhan' || this._activeWindowKey !== windowKey;

    if (enteringFresh) {
      this._claimSingleChannel();
      this._activeWindowKey = windowKey;
      this._prayerId = prayerId;
      this._rakahs = getPrayerRakahCountForId(prayerId);
      this._currentRakah = 1;
      this._prayerActive = false;
      this._activeEventId = `adhan:${windowKey}`;
      this._activeAyahSegmentIdx = -1;
      this._ayahQueue = [];
      this._ayahIndex = -1;
      this._stepKind = 'adhan';
      this._stepDurationSec = adhanDur;
      this._stepElapsedSec = elapsed;
      this._currentExpectedAudioOffsetSec = elapsed;

      this._playAudioUrl(URLS[this.haram].adhan, elapsed, () =>
        this._onAdhanEnded(windowKey)
      );
    } else {
      this._stepElapsedSec = elapsed;
      this._currentExpectedAudioOffsetSec = elapsed;
      this._syncAudioDriftIfPlaying(elapsed);
    }

    this._syncPoseSnapshot();
  }

  private _onAdhanEnded(windowKey: string): void {
    if (this._stepKind === 'adhan' && this._activeWindowKey === windowKey) {
      this._adhanCompletedWindowKey = windowKey;
      this._stepKind = 'idle';
      this._stepElapsedSec = 0;
      this._lastLiveSyncTarget = null;
      releaseListenInterruption(this.coordinatorToken);
      this._syncPoseSnapshot();
    }
  }

  /**
   * Stops Adhan cleanly when leaving Adhan window or entering Pre-Adhan / Praying.
   */
  public stopAdhanIfPlaying(): void {
    if (this._stepKind === 'adhan') {
      this._audioGeneration++;
      this._stopActiveAudioElement();
      this._stepKind = 'idle';
      this._stepElapsedSec = 0;
      this._activeEventId = '';
      releaseListenInterruption(this.coordinatorToken);
      this._syncPoseSnapshot();
    }
  }

  /**
   * Wall-clock synchronized live prayer broadcaster.
   * Resolves the exact event & ayah at `prayerElapsedSec` inside the fixed prayer timeline,
   * snaps Imam/congregation poses immediately, and seeks audio directly to the current second.
   */
  public syncPrayerLive(
    windowKey: string,
    prayerId: PrayerId,
    prayerElapsedSec: number,
    timeline: FixedPrayerTimeline,
    paused: boolean = false,
    playbackRate: number = 1.0
  ): void {
    this.setPaused(paused);
    this.setPlaybackRate(playbackRate);

    const elapsed = Math.max(0, prayerElapsedSec);
    const pos = resolveTimelinePosition(timeline, elapsed);

    if (pos.completed || !pos.event) {
      const wasActiveSame = this._prayerActive && this._activeWindowKey === windowKey;
      this._audioGeneration++;
      this._stopActiveAudioElement();
      this._prayerActive = false;
      this._activeWindowKey = windowKey;
      this._prayerId = prayerId;
      this._rakahs = timeline.rakahs;
      this._currentRakah = timeline.rakahs;
      this._stepKind = 'completed';
      this._stepElapsedSec = 0;
      this._stepDurationSec = 0;
      this._activeEventId = '';
      this._activeAyahSegmentIdx = -1;
      this._ayahQueue = [];
      this._ayahIndex = -1;
      this._lastLiveSyncTarget = null;
      releaseListenInterruption(this.coordinatorToken);
      this._syncPoseSnapshot();
      if (wasActiveSame && this._tasleemCompletedCallback) {
        try {
          this._tasleemCompletedCallback();
        } catch {}
      }
      return;
    }

    this._lastLiveSyncTarget = {
      mode: 'prayer',
      windowKey,
      prayerId,
      elapsedSec: elapsed,
      timeline,
    };

    const ev = pos.event;
    const ayahSeg = pos.ayahSegment;
    const ayahIdx = ayahSeg ? ayahSeg.index : -1;
    const expectedOffset = ayahSeg ? pos.ayahElapsedSec : pos.eventElapsedSec;

    const windowChanged = this._activeWindowKey !== windowKey || !this._prayerActive;
    const eventChanged = windowChanged || this._activeEventId !== ev.id;
    const ayahChanged = ayahIdx !== this._activeAyahSegmentIdx;

    if (windowChanged) {
      this._claimSingleChannel();
      this._activeWindowKey = windowKey;
      this._prayerActive = true;
      this._prayerId = prayerId;
      this._rakahs = timeline.rakahs;
    }

    this._currentRakah = ev.rakah;
    this._stepKind = ev.stepKind;
    this._stepDurationSec = ev.durationSec;
    this._stepElapsedSec = pos.eventElapsedSec;
    this._currentExpectedAudioOffsetSec = expectedOffset;

    if (eventChanged || ayahChanged) {
      this._activeEventId = ev.id;
      this._activeAyahSegmentIdx = ayahIdx;

      if (ev.ayahSegments && ev.ayahSegments.length > 0 && ayahSeg) {
        if (eventChanged || this._ayahQueue.length === 0) {
          this._ayahQueue = ev.ayahSegments.map((s) => s.item);
        }
        this._ayahIndex = ayahSeg.index;
        this._preloadNextAyah(ev.ayahSegments[ayahSeg.index + 1]?.item);
      } else {
        this._ayahQueue = [];
        this._ayahIndex = -1;
      }

      if (ev.isSilent) {
        this._audioGeneration++;
        this._stopActiveAudioElement();
        this._lastClipUrl = '';
        this._lastClipFallbackUrl = '';
        releaseListenInterruption(this.coordinatorToken);
      } else {
        const clipInfo = this._resolveClipForEvent(ev, ayahSeg);
        if (clipInfo) {
          // Only start playback if offset has not already passed the clip's duration margin
          if (pos.ayahSegment && pos.ayahElapsedSec >= pos.ayahSegment.durationSec - 0.12) {
            this._audioGeneration++;
            this._stopActiveAudioElement();
          } else {
            this._playAudioUrl(
              clipInfo.url,
              expectedOffset,
              clipInfo.onEnded,
              clipInfo.fallbackUrl,
              clipInfo.onTotalFailure
            );
          }
        }
      }
    } else if (!ev.isSilent && !this._paused && this._playbackRate <= 4.0) {
      this._syncAudioDriftIfPlaying(expectedOffset);
    }

    this._syncPoseSnapshot();
  }

  private _resolveJanazahCue(
    janazahElapsedSec: number,
    janazahDurationSec: number
  ): {
    cueId: string;
    stepKind: AudioPrayerStepKind;
    url: string;
    fallbackUrl?: string;
    offsetSec: number;
    cueDurationSec: number;
    clipDurationSec: number;
    takbirIndex: number;
  } | null {
    const dur = Math.max(8, janazahDurationSec || 64);
    const elapsed = Math.max(0, janazahElapsedSec);
    const u = elapsed / dur;
    if (u < 0 || u >= 1) return null;

    const urls = URLS[this.haram];
    const durs = CLIP_DURATIONS[this.haram];

    if (u >= 0.88) {
      const startSec = 0.88 * dur;
      const primary =
        this.haram === 'makkah' ? getMakkahTasleemUrlSync() : urls.tasleemPrimary;
      return {
        cueId: 'tasleem',
        stepKind: 'tasleem',
        url: primary,
        fallbackUrl: urls.tasleemFallback,
        offsetSec: Math.max(0, elapsed - startSec),
        cueDurationSec: 0.12 * dur,
        clipDurationSec: durs.tasleem,
        takbirIndex: 4,
      };
    }

    const takbirIdx = u < 0.22 ? 0 : u < 0.44 ? 1 : u < 0.66 ? 2 : 3;
    const startSec = takbirIdx * 0.22 * dur;
    return {
      cueId: `takbir-${takbirIdx + 1}`,
      stepKind: takbirIdx === 0 ? 'takbir_ihram' : 'rise_qiyam_takbir',
      url: urls.takbir,
      offsetSec: Math.max(0, elapsed - startSec),
      cueDurationSec: 0.22 * dur,
      clipDurationSec: durs.takbir,
      takbirIndex: takbirIdx + 1,
    };
  }

  /**
   * Wall-clock synchronized Janazah prayer audio controller.
   * Plays the 4 consecutive Takbeer clips (matching evaluateJanazahPose starts: 0%, 22%, 44%, 66%)
   * followed by the Tasleem clip at 88%..100%.
   */
  public syncJanazahLive(
    windowKey: string,
    prayerId: PrayerId,
    janazahElapsedSec: number,
    janazahDurationSec: number,
    paused: boolean = false,
    playbackRate: number = 1.0
  ): void {
    this.setPaused(paused);
    this.setPlaybackRate(playbackRate);

    const cue = this._resolveJanazahCue(janazahElapsedSec, janazahDurationSec);
    if (!cue) {
      this.stopBroadcastIfActive();
      return;
    }

    const dur = Math.max(8, janazahDurationSec || 64);
    const elapsed = Math.max(0, janazahElapsedSec);
    const eventId = `janazah:${windowKey}:${cue.cueId}`;

    this._lastLiveSyncTarget = {
      mode: 'janazah',
      windowKey,
      prayerId,
      elapsedSec: elapsed,
      durationSec: dur,
    };

    const eventChanged = this._activeEventId !== eventId;
    if (eventChanged) {
      this._claimSingleChannel();
      this._activeWindowKey = windowKey;
      this._prayerId = prayerId;
      this._prayerActive = false; // Keep Fard prayer pose override inactive during Janazah
      this._activeEventId = eventId;
      this._activeAyahSegmentIdx = -1;
      this._ayahQueue = [];
      this._ayahIndex = -1;
      this._stepKind = cue.stepKind;
      this._stepDurationSec = cue.cueDurationSec;
      this._stepElapsedSec = cue.offsetSec;
      this._currentExpectedAudioOffsetSec = cue.offsetSec;
      this._currentRakah = cue.takbirIndex;

      if (cue.offsetSec < cue.clipDurationSec - 0.15) {
        this._playAudioUrl(
          cue.url,
          cue.offsetSec,
          () => {},
          cue.fallbackUrl
        );
      } else {
        this._audioGeneration++;
        this._stopActiveAudioElement();
      }
    } else {
      this._stepKind = cue.stepKind;
      this._stepDurationSec = cue.cueDurationSec;
      this._stepElapsedSec = cue.offsetSec;
      this._currentExpectedAudioOffsetSec = cue.offsetSec;
      this._currentRakah = cue.takbirIndex;
      if (cue.offsetSec < cue.clipDurationSec - 0.15 && !this._paused && this._playbackRate <= 4.0) {
        this._syncAudioDriftIfPlaying(cue.offsetSec);
      }
    }

    this._syncPoseSnapshot();
  }

  /**
   * Stops playback when outside ADHAN_PREPARATION (!isPreAdhan), PRAYING, and Janazah phases.
   */
  public stopBroadcastIfActive(): void {
    if (this._stepKind !== 'idle' && this._stepKind !== 'completed') {
      this._audioGeneration++;
      this._stopActiveAudioElement();
      this._prayerActive = false;
      this._activeEventId = '';
      this._activeAyahSegmentIdx = -1;
      this._lastLiveSyncTarget = null;
      this._stepKind = 'idle';
      this._stepElapsedSec = 0;
      this._stepDurationSec = 0;
      this._ayahQueue = [];
      this._ayahIndex = -1;
      releaseListenInterruption(this.coordinatorToken);
      this._syncPoseSnapshot();
    }
  }

  private _preloadNextAyah(nextItem?: AyahQueueItem): void {
    if (!nextItem || typeof Audio === 'undefined') return;
    try {
      if (!this._preloadAudio) {
        this._preloadAudio = new Audio();
        this._preloadAudio.preload = 'auto';
      }
      this._preloadAudio.src = nextItem.url;
      this._preloadAudio.load();
    } catch {}
  }

  private _resolveClipForEvent(
    ev: FixedPrayerTimelineEvent,
    ayahSeg: FixedPrayerAyahSegment | null
  ): {
    url: string;
    fallbackUrl?: string;
    onEnded: () => void;
    onTotalFailure?: () => void;
  } | null {
    const urls = URLS[this.haram];
    switch (ev.stepKind) {
      case 'iqamah':
        return { url: urls.iqamah, onEnded: () => {} };
      case 'taswiyah':
        return { url: urls.taswiyah, onEnded: () => {} };
      case 'takbir_ihram':
      case 'rise_qiyam_takbir':
      case 'ruku_takbir':
      case 'sujud1_takbir':
      case 'jalsa_takbir':
      case 'sujud2_takbir':
      case 'tashahhud_mid_takbir':
      case 'tashahhud_final_takbir':
        return { url: urls.takbir, onEnded: () => {} };
      case 'tasmee_itidal':
        return { url: urls.tasmee, onEnded: () => {} };
      case 'tasleem': {
        const primary =
          this.haram === 'makkah' ? getMakkahTasleemUrlSync() : urls.tasleemPrimary;
        return {
          url: primary,
          fallbackUrl: urls.tasleemFallback,
          onEnded: () => {},
        };
      }
      case 'qiyam_recite': {
        if (!ayahSeg) return null;
        return {
          url: ayahSeg.item.url,
          fallbackUrl: ayahSeg.item.fallbackUrl,
          onEnded: () => {
            // Natural saktah breath pause until wall clock advances to next ayah segment
          },
          onTotalFailure: () => {
            this._stopActiveAudioElement();
          },
        };
      }
      default:
        return null;
    }
  }

  private _syncAudioDriftIfPlaying(expectedOffsetSec: number): void {
    const audio = this._activeAudio;
    if (!audio) return;
    if (
      this._isMuted ||
      this._paused ||
      this._autoplayBlocked ||
      this._playbackRate > 4.0 ||
      audio.ended ||
      audio.paused ||
      audio.readyState < 2
    ) {
      return;
    }
    const dur = audio.duration;
    if (!Number.isFinite(dur) || dur <= 0.4) return;
    if (expectedOffsetSec >= dur - 0.15) return;
    const drift = Math.abs(audio.currentTime - expectedOffsetSec);
    if (drift > 1.5) {
      this._seekElementSafely(audio, expectedOffsetSec);
    }
  }

  private _seekElementSafely(audio: HTMLAudioElement, targetSec: number): void {
    const sec = Math.max(0, targetSec);
    try {
      const dur = audio.duration;
      if (Number.isFinite(dur) && dur > 0.25) {
        if (sec >= dur - 0.15) {
          audio.pause();
          return;
        }
        audio.currentTime = Math.min(dur - 0.15, sec);
      } else if (sec > 0.05) {
        audio.currentTime = sec;
      }
    } catch {}
  }

  private _claimSingleChannel(): void {
    if (_activeGlobalSequencer && _activeGlobalSequencer !== this) {
      _activeGlobalSequencer.stopAll();
    }
    _activeGlobalSequencer = this;
  }

  private _stopActiveAudioElement(): void {
    if (this._activeAudio) {
      try {
        this._activeAudio.onended = null;
        this._activeAudio.onerror = null;
        this._activeAudio.pause();
        this._activeAudio.removeAttribute('src');
        this._activeAudio.load();
      } catch {}
      this._activeAudio = null;
    }
  }

  private _playAudioUrl(
    url: string,
    startTimeSec: number,
    onEnded: () => void,
    fallbackUrl?: string,
    onTotalFailure?: () => void
  ): void {
    this._audioGeneration++;
    this._stopActiveAudioElement();
    this._lastClipUrl = url;
    this._lastClipFallbackUrl = fallbackUrl || '';
    this._pendingSeekSec = Math.max(0, startTimeSec);

    if (typeof Audio === 'undefined') return;
    const gen = this._audioGeneration;
    const audio = new Audio();
    audio.preload = 'auto';
    audio.playbackRate = Math.min(4.0, Math.max(0.5, this._playbackRate));
    audio.muted = this._isMuted;
    audio.volume = this._isMuted ? 0 : 1;

    let triedFallback = false;
    const applyPendingSeek = () => {
      if (gen !== this._audioGeneration) return;
      const targetSeek = Math.max(this._pendingSeekSec, this._currentExpectedAudioOffsetSec);
      if (targetSeek > 0.08 && Number.isFinite(audio.duration) && audio.duration > 0.25) {
        if (targetSeek >= audio.duration - 0.15) {
          audio.pause();
          onEnded();
          return;
        }
        try {
          if (Math.abs(audio.currentTime - targetSeek) > 0.2) {
            audio.currentTime = Math.min(audio.duration - 0.15, targetSeek);
          }
        } catch {}
      }
    };

    audio.addEventListener('loadedmetadata', applyPendingSeek, { once: true });
    audio.addEventListener('canplay', applyPendingSeek, { once: true });

    audio.onended = () => {
      if (gen !== this._audioGeneration) return;
      onEnded();
    };
    audio.onerror = () => {
      if (gen !== this._audioGeneration) return;
      if (!triedFallback && fallbackUrl && fallbackUrl !== audio.src) {
        triedFallback = true;
        this._lastClipUrl = fallbackUrl;
        audio.src = fallbackUrl;
        audio.load();
        if (!this._isMuted && !this._paused && this._playbackRate <= 4.0) {
          this._attemptPlay(audio);
        }
        return;
      }
      if (onTotalFailure) {
        onTotalFailure();
      }
    };

    audio.src = url;
    this._activeAudio = audio;
    if (!this._isMuted && !this._paused && this._playbackRate <= 4.0) {
      acquireListenInterruption(this.coordinatorToken);
      this._attemptPlay(audio);
    }
  }

  private _attemptPlay(audio: HTMLAudioElement): void {
    const gen = this._audioGeneration;
    try {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (gen === this._audioGeneration) {
              this._autoplayBlocked = false;
              const targetSeek = Math.max(this._pendingSeekSec, this._currentExpectedAudioOffsetSec);
              if (
                targetSeek > 0.2 &&
                Number.isFinite(audio.duration) &&
                audio.duration > 0.25 &&
                Math.abs(audio.currentTime - targetSeek) > 0.35
              ) {
                this._seekElementSafely(audio, targetSeek);
              }
              this._syncPoseSnapshot();
            }
          })
          .catch((err) => {
            if (gen !== this._audioGeneration) return;
            const name = err?.name || '';
            if (name === 'NotAllowedError') {
              this._autoplayBlocked = true;
              this._syncPoseSnapshot();
            }
          });
      }
    } catch {
      this._autoplayBlocked = true;
    }
  }

  private _syncPoseSnapshot(): void {
    const active = this.isPrayerSequenceRunning();
    let audioProgress = 0;
    if (this._stepDurationSec > 0.05) {
      audioProgress = clamp01(this._stepElapsedSec / this._stepDurationSec);
    }

    let recitationInfo: RecitationDisplayInfo | null = null;
    if (this._stepKind === 'qiyam_recite' && this._ayahQueue.length > 0) {
      const cur = this._ayahQueue[this._ayahIndex];
      if (cur) {
        recitationInfo = {
          readerId: cur.readerId,
          readerName: cur.readerName,
          surahNumber: cur.surahNumber,
          surahName: cur.surahName,
          ayahNumber: cur.ayahNumber,
          totalAyahs: cur.totalAyahs,
          isFatihah: cur.isFatihah,
        };
      }
    }

    this._poseSnap = {
      active,
      haram: this.haram,
      prayerId: this._prayerId,
      rakahs: this._rakahs,
      currentRakah: this._currentRakah,
      stepKind: this._stepKind,
      stepElapsedSec: this._stepElapsedSec,
      stepDurationSec: this._stepDurationSec,
      audioProgress,
      recitationInfo,
      isMuted: this._isMuted,
      autoplayBlocked: this._autoplayBlocked,
    };
  }
}
