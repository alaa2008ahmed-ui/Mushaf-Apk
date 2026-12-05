import type { ShareDesignId, ShareDesignMeta, DesignTypographyTheme } from './shareCardDesigns';

export type ScenicShareDesignId =
  | 'scenic_twilight_salmon_moon'
  | 'scenic_turquoise_bay_moon'
  | 'scenic_indigo_lake_gold'
  | 'scenic_mosque_moonlight'
  | 'scenic_pine_sunset_coast'
  | 'scenic_ocean_mist_moon'
  | 'scenic_cobalt_dawn_dunes'
  | 'scenic_amber_ridge_dusk'
  | 'scenic_violet_river_valley'
  | 'scenic_starry_alpine_lake'
  | 'scenic_fjord_night_gleam'
  | 'scenic_acacia_coral_river'
  | 'scenic_crimson_desert_dunes'
  | 'scenic_ember_dune_horizon'
  | 'scenic_golden_canyon_moon'
  | 'scenic_bronze_hills_sunset'
  | 'scenic_coral_sun_oasis'
  | 'scenic_misty_star_horizon'
  | 'scenic_midnight_slate_waves'
  | 'scenic_peach_clouds_orb';

export interface ScenicShareDesignMeta extends Omit<ShareDesignMeta, 'id'> {
  id: ScenicShareDesignId;
  isDark: boolean;
}

export const SCENIC_SHARE_CARD_DESIGNS: ScenicShareDesignMeta[] = [
  {
    id: 'scenic_twilight_salmon_moon',
    nameAr: 'شفق المساء والقمر الوردي',
    nameEn: 'Twilight Rose & Moon',
    descAr: 'سماء مسائية مرصعة بالنجوم مع غيوم وردية وقمر مضيء فوق القمم الهادئة',
    descEn: 'Starry indigo twilight with coral-rose clouds and glowing moon over mountain ridges',
    previewColors: ['#222F4D', '#D26E6E', '#F7D7CE'],
    isDark: true,
  },
  {
    id: 'scenic_turquoise_bay_moon',
    nameAr: 'خليج الفيروز والبدر',
    nameEn: 'Turquoise Bay Moonrise',
    descAr: 'بدر فيروزي ساطع فوق خليج هادئ وتلال زرقاء متدرجة',
    descEn: 'Luminous cyan full moon rising over misty turquoise coastal hills and calm bay',
    previewColors: ['#09253B', '#1E7E9C', '#9AF0F5'],
    isDark: true,
  },
  {
    id: 'scenic_indigo_lake_gold',
    nameAr: 'بحيرة السكينة والقمر الذهبي',
    nameEn: 'Indigo Lake & Golden Moon',
    descAr: 'قمر ذهبي هادئ ينعكس نوره على صفحة البحيرة بين الجبال الزرقاء',
    descEn: 'Warm golden moon reflected across a tranquil midnight indigo mountain lake',
    previewColors: ['#0A1B33', '#274E78', '#FDE3A7'],
    isDark: true,
  },
  {
    id: 'scenic_mosque_moonlight',
    nameAr: 'قباب المسجد تحت البدر',
    nameEn: 'Moonlit Mosque Silhouettes',
    descAr: 'قباب ومآذن مضاءة بنور البدر السماوي وانعكاسها على صفحة الماء',
    descEn: 'Silhouette mosque domes and minarets framed by a radiant turquoise moon and reflection',
    previewColors: ['#061329', '#125F80', '#8BF3F9'],
    isDark: true,
  },
  {
    id: 'scenic_pine_sunset_coast',
    nameAr: 'شاطئ الغروب والصنوبر',
    nameEn: 'Sunset Coast & Lone Pine',
    descAr: 'شفق غروب دافئ مع شمس ذهبية هادئة وشجرة صنوبر على الساحل',
    descEn: 'Teal dusk meeting a golden-orange horizon, calm sea and coastal pine silhouette',
    previewColors: ['#0F3C4C', '#E8834A', '#FFD38A'],
    isDark: true,
  },
  {
    id: 'scenic_ocean_mist_moon',
    nameAr: 'سكون البحر وضباب الليل',
    nameEn: 'Misty Ocean Moonlight',
    descAr: 'سماء ليلية فيروزية عميقة وبريق قمر خافت فوق أمواج البحر الساكنة',
    descEn: 'Deep oceanic teal night sky with hazy drifting clouds and golden moonlight ripples',
    previewColors: ['#071D2E', '#144B66', '#E9CF8C'],
    isDark: true,
  },
  {
    id: 'scenic_cobalt_dawn_dunes',
    nameAr: 'فجر الكثبان الزرقاء',
    nameEn: 'Cobalt Dawn Dunes',
    descAr: 'كثبان صحراوية زرقاء متموجة تحت شفق الفجر الوردي والنجوم',
    descEn: 'Sweeping cobalt desert waves beneath a peach dawn horizon and pale moon',
    previewColors: ['#132752', '#C26C5B', '#F4D4BD'],
    isDark: true,
  },
  {
    id: 'scenic_amber_ridge_dusk',
    nameAr: 'غسق الجبال الكهرماني',
    nameEn: 'Amber Ridge Dusk',
    descAr: 'غسق دخاني دافئ متوهج بالكهرمان فوق سلسلة قمم صحراوية داكنة',
    descEn: 'Smoky twilight fading to warm amber horizon glow above dark desert peaks',
    previewColors: ['#1C2630', '#D97236', '#FFE29F'],
    isDark: true,
  },
  {
    id: 'scenic_violet_river_valley',
    nameAr: 'وادي البنفسج والنهر الهادئ',
    nameEn: 'Violet River Valley',
    descAr: 'سماء أرجوانية حالمة تنعكس على نهر متعرج بين التلال البنفسجية',
    descEn: 'Vivid plum and rose twilight sky mirrored in a winding lavender mountain river',
    previewColors: ['#341757', '#C74B87', '#F9C3CE'],
    isDark: true,
  },
  {
    id: 'scenic_starry_alpine_lake',
    nameAr: 'ليلة النجوم وبحيرة الجبال',
    nameEn: 'Starry Alpine Lake',
    descAr: 'ليلة نجمية صافية وبدر منير ينساب نوره على بحيرة جبلية هادئة',
    descEn: 'Crisp starry navy night with glowing full moon and shimmering alpine lake reflections',
    previewColors: ['#0C1E38', '#29577D', '#EFF6FF'],
    isDark: true,
  },
  {
    id: 'scenic_fjord_night_gleam',
    nameAr: 'هدوء الليل والخلجان',
    nameEn: 'Nocturnal Fjord Gleam',
    descAr: 'أفق بحري ليلي هادئ مع قمر خافت وظلال الرؤوس الجبلية الداكنة',
    descEn: 'Nocturnal teal bay bordered by dark headland silhouettes and quiet moonlight',
    previewColors: ['#081A24', '#163D4D', '#D3E5E0'],
    isDark: true,
  },
  {
    id: 'scenic_acacia_coral_river',
    nameAr: 'شفق النهر وأشجار السافانا',
    nameEn: 'Coral Canyon & Acacia',
    descAr: 'سماء مرجانية دافئة فوق نهر هادئ تحفّه أشجار السنط في وقت الغروب',
    descEn: 'Warm coral-peach sunset above a reflective valley river and lone acacia trees',
    previewColors: ['#512630', '#C95E4F', '#F7C6B0'],
    isDark: true,
  },
  {
    id: 'scenic_crimson_desert_dunes',
    nameAr: 'كثبان الغروب القرمزية',
    nameEn: 'Crimson Desert Dunes',
    descAr: 'كثبان رملية قرمزية متموجة تحت سماء برتقالية عميقة وقرص شمس ناعم',
    descEn: 'Rich terracotta sky and glowing orb overlooking sculpted crimson sand dunes',
    previewColors: ['#7D2418', '#D15129', '#FFD3A6'],
    isDark: true,
  },
  {
    id: 'scenic_ember_dune_horizon',
    nameAr: 'جمر الصحراء والغروب',
    nameEn: 'Ember Horizon Dunes',
    descAr: 'قرص شمس ذهبي متوهج يغمر تموجات الصحراء الداكنة بنور دافئ',
    descEn: 'Deep smoky horizon lit by a radiant amber sun glowing across dark sand waves',
    previewColors: ['#1C1714', '#A84819', '#FFD170'],
    isDark: true,
  },
  {
    id: 'scenic_golden_canyon_moon',
    nameAr: 'القمر الذهبي والوادي',
    nameEn: 'Golden Valley Moon',
    descAr: 'بدر كبير مضيء فوق نهر هادئ يتلوى بين المنحدرات الصخرية عند الغسق',
    descEn: 'Large bright ivory moon glowing over a calm winding canyon river at twilight',
    previewColors: ['#1A2842', '#B56B45', '#FFF0C2'],
    isDark: true,
  },
  {
    id: 'scenic_bronze_hills_sunset',
    nameAr: 'تلال البرونز والغسق',
    nameEn: 'Bronze Hills Sunset',
    descAr: 'غروب برونزي هادئ تتوارى فيه الشمس الكبيرة خلف التلال الدافئة',
    descEn: 'Warm bronze dusk sky with a soft golden sun sinking behind quiet hills',
    previewColors: ['#291810', '#8C431C', '#F7BC6B'],
    isDark: true,
  },
  {
    id: 'scenic_coral_sun_oasis',
    nameAr: 'قرص الشمس المرجاني',
    nameEn: 'Coral Sun Horizon',
    descAr: 'سماء مرجانية صافية تحتضن قرص شمس مضيء فوق أفق صحراوي ناعم',
    descEn: 'Luminous coral-tangerine dusk sky with soft giant sun orb over warm desert sands',
    previewColors: ['#96311D', '#E86C43', '#FFE0B5'],
    isDark: true,
  },
  {
    id: 'scenic_misty_star_horizon',
    nameAr: 'نور الأفق الهادئ',
    nameEn: 'Misty Horizon Starlight',
    descAr: 'نور ذهبي هادئ يبزغ من بين الضباب الداكن في سكون الليل',
    descEn: 'Dark atmospheric twilight mist illuminated by a tranquil golden horizon star',
    previewColors: ['#111216', '#4A3122', '#FFE9AC'],
    isDark: true,
  },
  {
    id: 'scenic_midnight_slate_waves',
    nameAr: 'سكون الموج الليلي',
    nameEn: 'Midnight Slate Waves',
    descAr: 'أمواج داكنة هادئة تحت سماء فحمية مرصعة بالنجوم الخافتة',
    descEn: 'Minimal dark slate ocean ridges beneath a quiet mist-kissed starry night sky',
    previewColors: ['#0E141B', '#253340', '#9FB5C7'],
    isDark: true,
  },
  {
    id: 'scenic_peach_clouds_orb',
    nameAr: 'غيوم الخوخ والقمر الساكن',
    nameEn: 'Peach Clouds & Serene Orb',
    descAr: 'غيوم مسائية دافئة بلون الخوخ والوردي فوق قمر هادئ وتلال داكنة',
    descEn: 'Dusty peach and salmon twilight clouds drifting above a calm glowing moon',
    previewColors: ['#6E2D2C', '#D66B5A', '#FFE3D6'],
    isDark: true,
  },
];

export const DARK_SCENIC_SHARE_DESIGN_IDS: ScenicShareDesignId[] = SCENIC_SHARE_CARD_DESIGNS.filter(
  (d) => d.isDark
).map((d) => d.id);

const SCENIC_IDS_SET = new Set<string>(SCENIC_SHARE_CARD_DESIGNS.map((d) => d.id));

export function isScenicShareDesignId(id: string): id is ScenicShareDesignId {
  return SCENIC_IDS_SET.has(id);
}

// ============================================================================
// DETERMINISTIC RNG & SCENIC SPECIFICATION TABLE
// ============================================================================

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createPrng(seedStr: string) {
  let s = hashString(seedStr) || 123456789;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface ScenicSceneConfig {
  skyStops: [number, string][];
  cloudTintTop: string;
  cloudTintLit: string;
  cloudOpacity: number;
  starsOpacity: number;
  orbX: number; // fraction of width
  orbY: number; // fraction of height
  orbR: number; // fraction of width
  orbCoreColor: string;
  orbEdgeColor: string;
  orbGlowColor: string;
  orbGlowAlpha: number;
  horizonGlowColor: string;
  horizonGlowY: number;
  horizonGlowAlpha: number;
  ridgeColors: [string, string, string];
  terrainType: 'mountains_lake' | 'mosque_bay' | 'pine_coast' | 'dunes' | 'winding_river' | 'acacia_river' | 'hills_mist';
  waterTopColor?: string;
  waterBottomColor?: string;
  reflectionColor?: string;
  accentColor: string;
  brandColor: string;
  scrimTopAlpha: number;
  scrimMidAlpha: number;
}

const SCENIC_CONFIGS: Record<ScenicShareDesignId, ScenicSceneConfig> = {
  scenic_twilight_salmon_moon: {
    skyStops: [
      [0, '#1D2944'],
      [0.24, '#2F3B5C'],
      [0.48, '#66546D'],
      [0.68, '#B8666A'],
      [0.84, '#DE7B6D'],
      [1, '#4A3142'],
    ],
    cloudTintTop: 'rgba(42, 50, 82, 0.42)',
    cloudTintLit: 'rgba(235, 134, 122, 0.34)',
    cloudOpacity: 0.9,
    starsOpacity: 0.78,
    orbX: 0.52,
    orbY: 0.72,
    orbR: 0.088,
    orbCoreColor: '#FFF5EF',
    orbEdgeColor: '#F3B4AA',
    orbGlowColor: 'rgba(255, 198, 178, 0.55)',
    orbGlowAlpha: 0.55,
    horizonGlowColor: 'rgba(244, 138, 118, 0.42)',
    horizonGlowY: 0.75,
    horizonGlowAlpha: 0.65,
    ridgeColors: ['#69485C', '#3F2B40', '#211829'],
    terrainType: 'mountains_lake',
    waterTopColor: '#9E5863',
    waterBottomColor: '#241B2E',
    reflectionColor: 'rgba(255, 224, 214, 0.48)',
    accentColor: '#FDE6D8',
    brandColor: '#FFF1E8',
    scrimTopAlpha: 0.2,
    scrimMidAlpha: 0.16,
  },
  scenic_turquoise_bay_moon: {
    skyStops: [
      [0, '#071B2E'],
      [0.32, '#0E3652'],
      [0.62, '#1A6984'],
      [0.82, '#4BB7C2'],
      [1, '#081D2B'],
    ],
    cloudTintTop: 'rgba(10, 34, 56, 0.48)',
    cloudTintLit: 'rgba(130, 232, 238, 0.28)',
    cloudOpacity: 0.85,
    starsOpacity: 0.72,
    orbX: 0.53,
    orbY: 0.56,
    orbR: 0.115,
    orbCoreColor: '#EEFEFF',
    orbEdgeColor: '#7BE1E8',
    orbGlowColor: 'rgba(128, 244, 250, 0.62)',
    orbGlowAlpha: 0.75,
    horizonGlowColor: 'rgba(110, 232, 238, 0.35)',
    horizonGlowY: 0.68,
    horizonGlowAlpha: 0.55,
    ridgeColors: ['#134963', '#0B2F45', '#061928'],
    terrainType: 'mountains_lake',
    waterTopColor: '#195E78',
    waterBottomColor: '#051522',
    reflectionColor: 'rgba(195, 252, 255, 0.58)',
    accentColor: '#A5F3FC',
    brandColor: '#E0FCFF',
    scrimTopAlpha: 0.24,
    scrimMidAlpha: 0.14,
  },
  scenic_indigo_lake_gold: {
    skyStops: [
      [0, '#08162C'],
      [0.36, '#132D4F'],
      [0.64, '#2A4E73'],
      [0.78, '#7A798A'],
      [1, '#0A192D'],
    ],
    cloudTintTop: 'rgba(12, 27, 52, 0.45)',
    cloudTintLit: 'rgba(255, 214, 150, 0.26)',
    cloudOpacity: 0.82,
    starsOpacity: 0.85,
    orbX: 0.5,
    orbY: 0.64,
    orbR: 0.082,
    orbCoreColor: '#FFFDF0',
    orbEdgeColor: '#FAD17A',
    orbGlowColor: 'rgba(255, 224, 148, 0.72)',
    orbGlowAlpha: 0.78,
    horizonGlowColor: 'rgba(253, 210, 140, 0.34)',
    horizonGlowY: 0.68,
    horizonGlowAlpha: 0.6,
    ridgeColors: ['#213F62', '#132844', '#091529'],
    terrainType: 'mountains_lake',
    waterTopColor: '#254366',
    waterBottomColor: '#071324',
    reflectionColor: 'rgba(255, 233, 175, 0.62)',
    accentColor: '#FDE68A',
    brandColor: '#FEF3C7',
    scrimTopAlpha: 0.22,
    scrimMidAlpha: 0.15,
  },
  scenic_mosque_moonlight: {
    skyStops: [
      [0, '#051024'],
      [0.34, '#0B2344'],
      [0.64, '#114A6B'],
      [0.82, '#1D748B'],
      [1, '#051022'],
    ],
    cloudTintTop: 'rgba(7, 22, 46, 0.5)',
    cloudTintLit: 'rgba(105, 228, 240, 0.22)',
    cloudOpacity: 0.72,
    starsOpacity: 0.92,
    orbX: 0.5,
    orbY: 0.61,
    orbR: 0.142,
    orbCoreColor: '#ECFEFF',
    orbEdgeColor: '#67E8F9',
    orbGlowColor: 'rgba(84, 226, 245, 0.65)',
    orbGlowAlpha: 0.8,
    horizonGlowColor: 'rgba(56, 189, 248, 0.28)',
    horizonGlowY: 0.72,
    horizonGlowAlpha: 0.5,
    ridgeColors: ['#0A2C47', '#061D33', '#03101F'],
    terrainType: 'mosque_bay',
    waterTopColor: '#0F4766',
    waterBottomColor: '#030E1C',
    reflectionColor: 'rgba(150, 247, 255, 0.54)',
    accentColor: '#99F6E4',
    brandColor: '#CCFBF1',
    scrimTopAlpha: 0.25,
    scrimMidAlpha: 0.15,
  },
  scenic_pine_sunset_coast: {
    skyStops: [
      [0, '#0C3240'],
      [0.35, '#195663'],
      [0.6, '#7C857A'],
      [0.75, '#E2864B'],
      [0.88, '#F6B16A'],
      [1, '#0B1D24'],
    ],
    cloudTintTop: 'rgba(15, 50, 64, 0.36)',
    cloudTintLit: 'rgba(255, 195, 128, 0.32)',
    cloudOpacity: 0.78,
    starsOpacity: 0.25,
    orbX: 0.44,
    orbY: 0.69,
    orbR: 0.068,
    orbCoreColor: '#FFFBE0',
    orbEdgeColor: '#FFB357',
    orbGlowColor: 'rgba(255, 198, 102, 0.75)',
    orbGlowAlpha: 0.78,
    horizonGlowColor: 'rgba(255, 175, 92, 0.48)',
    horizonGlowY: 0.73,
    horizonGlowAlpha: 0.7,
    ridgeColors: ['#214952', '#143038', '#09181D'],
    terrainType: 'pine_coast',
    waterTopColor: '#9A634C',
    waterBottomColor: '#0A1E26',
    reflectionColor: 'rgba(255, 210, 128, 0.65)',
    accentColor: '#FED7AA',
    brandColor: '#FFF7ED',
    scrimTopAlpha: 0.22,
    scrimMidAlpha: 0.18,
  },
  scenic_ocean_mist_moon: {
    skyStops: [
      [0, '#051726'],
      [0.36, '#0B2F45'],
      [0.66, '#15526B'],
      [0.82, '#286E80'],
      [1, '#04121D'],
    ],
    cloudTintTop: 'rgba(6, 25, 42, 0.5)',
    cloudTintLit: 'rgba(145, 224, 232, 0.22)',
    cloudOpacity: 0.9,
    starsOpacity: 0.6,
    orbX: 0.56,
    orbY: 0.6,
    orbR: 0.056,
    orbCoreColor: '#FFFDF0',
    orbEdgeColor: '#BAE6FD',
    orbGlowColor: 'rgba(186, 230, 253, 0.62)',
    orbGlowAlpha: 0.7,
    horizonGlowColor: 'rgba(134, 215, 222, 0.26)',
    horizonGlowY: 0.7,
    horizonGlowAlpha: 0.45,
    ridgeColors: ['#0D3A4F', '#082636', '#04141F'],
    terrainType: 'mountains_lake',
    waterTopColor: '#174A60',
    waterBottomColor: '#04111B',
    reflectionColor: 'rgba(246, 220, 148, 0.56)',
    accentColor: '#BAE6FD',
    brandColor: '#E0F2FE',
    scrimTopAlpha: 0.2,
    scrimMidAlpha: 0.14,
  },
  scenic_cobalt_dawn_dunes: {
    skyStops: [
      [0, '#10224A'],
      [0.32, '#22427C'],
      [0.58, '#536A99'],
      [0.74, '#C97B6B'],
      [0.86, '#F2AE7E'],
      [1, '#0C1734'],
    ],
    cloudTintTop: 'rgba(20, 38, 82, 0.4)',
    cloudTintLit: 'rgba(255, 198, 160, 0.34)',
    cloudOpacity: 0.78,
    starsOpacity: 0.68,
    orbX: 0.52,
    orbY: 0.52,
    orbR: 0.058,
    orbCoreColor: '#FFFDF9',
    orbEdgeColor: '#BFDBFE',
    orbGlowColor: 'rgba(191, 219, 254, 0.62)',
    orbGlowAlpha: 0.72,
    horizonGlowColor: 'rgba(248, 168, 118, 0.48)',
    horizonGlowY: 0.74,
    horizonGlowAlpha: 0.66,
    ridgeColors: ['#314373', '#1D2B54', '#0F1836'],
    terrainType: 'dunes',
    accentColor: '#FDE6C4',
    brandColor: '#FFF7ED',
    scrimTopAlpha: 0.22,
    scrimMidAlpha: 0.14,
  },
  scenic_amber_ridge_dusk: {
    skyStops: [
      [0, '#151D26'],
      [0.32, '#263440'],
      [0.56, '#5D524C'],
      [0.73, '#B86437'],
      [0.85, '#EA9A4D'],
      [1, '#120F10'],
    ],
    cloudTintTop: 'rgba(24, 33, 42, 0.45)',
    cloudTintLit: 'rgba(246, 173, 98, 0.34)',
    cloudOpacity: 0.85,
    starsOpacity: 0.36,
    orbX: 0.54,
    orbY: 0.64,
    orbR: 0.055,
    orbCoreColor: '#FFFCEB',
    orbEdgeColor: '#FBBF66',
    orbGlowColor: 'rgba(253, 196, 108, 0.72)',
    orbGlowAlpha: 0.8,
    horizonGlowColor: 'rgba(245, 152, 68, 0.45)',
    horizonGlowY: 0.74,
    horizonGlowAlpha: 0.65,
    ridgeColors: ['#452C23', '#291B18', '#140F10'],
    terrainType: 'dunes',
    accentColor: '#FDE68A',
    brandColor: '#FEF3C7',
    scrimTopAlpha: 0.24,
    scrimMidAlpha: 0.18,
  },
  scenic_violet_river_valley: {
    skyStops: [
      [0, '#2B144A'],
      [0.3, '#5B226E'],
      [0.58, '#A63C7E'],
      [0.74, '#EB7C8D'],
      [0.86, '#FBC2B5'],
      [1, '#26123B'],
    ],
    cloudTintTop: 'rgba(55, 22, 86, 0.36)',
    cloudTintLit: 'rgba(255, 192, 203, 0.35)',
    cloudOpacity: 0.84,
    starsOpacity: 0.54,
    orbX: 0.48,
    orbY: 0.66,
    orbR: 0.068,
    orbCoreColor: '#FFF7FA',
    orbEdgeColor: '#FBCFE8',
    orbGlowColor: 'rgba(251, 207, 232, 0.68)',
    orbGlowAlpha: 0.75,
    horizonGlowColor: 'rgba(244, 114, 182, 0.4)',
    horizonGlowY: 0.72,
    horizonGlowAlpha: 0.58,
    ridgeColors: ['#692D6D', '#431D52', '#261136'],
    terrainType: 'winding_river',
    waterTopColor: '#EC93AE',
    waterBottomColor: '#692C68',
    reflectionColor: 'rgba(255, 228, 240, 0.55)',
    accentColor: '#FBCFE8',
    brandColor: '#FDF2F8',
    scrimTopAlpha: 0.22,
    scrimMidAlpha: 0.15,
  },
  scenic_starry_alpine_lake: {
    skyStops: [
      [0, '#091930'],
      [0.36, '#143257'],
      [0.64, '#24527A'],
      [0.8, '#4F88A8'],
      [1, '#091829'],
    ],
    cloudTintTop: 'rgba(10, 26, 52, 0.44)',
    cloudTintLit: 'rgba(186, 230, 253, 0.26)',
    cloudOpacity: 0.88,
    starsOpacity: 0.94,
    orbX: 0.48,
    orbY: 0.57,
    orbR: 0.072,
    orbCoreColor: '#FFFFFF',
    orbEdgeColor: '#DBEAFE',
    orbGlowColor: 'rgba(219, 234, 254, 0.68)',
    orbGlowAlpha: 0.76,
    horizonGlowColor: 'rgba(147, 197, 253, 0.3)',
    horizonGlowY: 0.7,
    horizonGlowAlpha: 0.5,
    ridgeColors: ['#1C4466', '#112D48', '#081829'],
    terrainType: 'mountains_lake',
    waterTopColor: '#245478',
    waterBottomColor: '#071526',
    reflectionColor: 'rgba(239, 246, 255, 0.6)',
    accentColor: '#E0F2FE',
    brandColor: '#F0F9FF',
    scrimTopAlpha: 0.22,
    scrimMidAlpha: 0.15,
  },
  scenic_fjord_night_gleam: {
    skyStops: [
      [0, '#06151F'],
      [0.38, '#0D2938'],
      [0.68, '#1A4658'],
      [0.84, '#2D6270'],
      [1, '#040F17'],
    ],
    cloudTintTop: 'rgba(7, 22, 32, 0.48)',
    cloudTintLit: 'rgba(165, 222, 225, 0.2)',
    cloudOpacity: 0.8,
    starsOpacity: 0.52,
    orbX: 0.62,
    orbY: 0.64,
    orbR: 0.052,
    orbCoreColor: '#F8FAFC',
    orbEdgeColor: '#99D5D8',
    orbGlowColor: 'rgba(153, 213, 216, 0.58)',
    orbGlowAlpha: 0.66,
    horizonGlowColor: 'rgba(94, 179, 186, 0.26)',
    horizonGlowY: 0.71,
    horizonGlowAlpha: 0.45,
    ridgeColors: ['#103240', '#09202B', '#041017'],
    terrainType: 'mountains_lake',
    waterTopColor: '#184452',
    waterBottomColor: '#040F17',
    reflectionColor: 'rgba(226, 244, 240, 0.48)',
    accentColor: '#CCFBF1',
    brandColor: '#F0FDFA',
    scrimTopAlpha: 0.22,
    scrimMidAlpha: 0.15,
  },
  scenic_acacia_coral_river: {
    skyStops: [
      [0, '#44222B'],
      [0.32, '#7B393E'],
      [0.62, '#C76152'],
      [0.8, '#F29D7D'],
      [1, '#26141B'],
    ],
    cloudTintTop: 'rgba(66, 30, 38, 0.36)',
    cloudTintLit: 'rgba(255, 206, 179, 0.32)',
    cloudOpacity: 0.82,
    starsOpacity: 0.24,
    orbX: 0.47,
    orbY: 0.6,
    orbR: 0.054,
    orbCoreColor: '#FFF5EC',
    orbEdgeColor: '#FDB99B',
    orbGlowColor: 'rgba(254, 205, 176, 0.65)',
    orbGlowAlpha: 0.7,
    horizonGlowColor: 'rgba(244, 134, 108, 0.45)',
    horizonGlowY: 0.72,
    horizonGlowAlpha: 0.6,
    ridgeColors: ['#5E2D32', '#3D1D24', '#211015'],
    terrainType: 'acacia_river',
    waterTopColor: '#EE9F84',
    waterBottomColor: '#4A2129',
    reflectionColor: 'rgba(255, 224, 206, 0.5)',
    accentColor: '#FED7AA',
    brandColor: '#FFF7ED',
    scrimTopAlpha: 0.24,
    scrimMidAlpha: 0.16,
  },
  scenic_crimson_desert_dunes: {
    skyStops: [
      [0, '#6A2016'],
      [0.34, '#A83B22'],
      [0.64, '#DA5B30'],
      [0.82, '#F59153'],
      [1, '#3D150E'],
    ],
    cloudTintTop: 'rgba(92, 24, 16, 0.34)',
    cloudTintLit: 'rgba(255, 198, 146, 0.28)',
    cloudOpacity: 0.75,
    starsOpacity: 0.15,
    orbX: 0.52,
    orbY: 0.66,
    orbR: 0.068,
    orbCoreColor: '#FFF4E6',
    orbEdgeColor: '#FFC285',
    orbGlowColor: 'rgba(255, 204, 145, 0.66)',
    orbGlowAlpha: 0.75,
    horizonGlowColor: 'rgba(255, 160, 88, 0.45)',
    horizonGlowY: 0.72,
    horizonGlowAlpha: 0.62,
    ridgeColors: ['#A13A1F', '#732514', '#42140C'],
    terrainType: 'dunes',
    accentColor: '#FFEDD5',
    brandColor: '#FFF7ED',
    scrimTopAlpha: 0.24,
    scrimMidAlpha: 0.18,
  },
  scenic_ember_dune_horizon: {
    skyStops: [
      [0, '#141111'],
      [0.34, '#2A1D19'],
      [0.58, '#6B2F18'],
      [0.74, '#CE6121'],
      [0.86, '#FAAC48'],
      [1, '#0F0D0E'],
    ],
    cloudTintTop: 'rgba(22, 18, 18, 0.45)',
    cloudTintLit: 'rgba(255, 178, 86, 0.32)',
    cloudOpacity: 0.78,
    starsOpacity: 0.3,
    orbX: 0.52,
    orbY: 0.67,
    orbR: 0.088,
    orbCoreColor: '#FFFBE6',
    orbEdgeColor: '#FFB647',
    orbGlowColor: 'rgba(255, 186, 78, 0.82)',
    orbGlowAlpha: 0.85,
    horizonGlowColor: 'rgba(250, 148, 46, 0.55)',
    horizonGlowY: 0.74,
    horizonGlowAlpha: 0.72,
    ridgeColors: ['#3A2117', '#211514', '#100C0D'],
    terrainType: 'dunes',
    accentColor: '#FDE68A',
    brandColor: '#FEF3C7',
    scrimTopAlpha: 0.2,
    scrimMidAlpha: 0.16,
  },
  scenic_golden_canyon_moon: {
    skyStops: [
      [0, '#172540'],
      [0.32, '#2B3E5E'],
      [0.58, '#7A5F5A'],
      [0.75, '#D1874E'],
      [0.88, '#F6C473'],
      [1, '#141926'],
    ],
    cloudTintTop: 'rgba(24, 38, 66, 0.4)',
    cloudTintLit: 'rgba(255, 212, 140, 0.34)',
    cloudOpacity: 0.82,
    starsOpacity: 0.45,
    orbX: 0.72,
    orbY: 0.61,
    orbR: 0.108,
    orbCoreColor: '#FFFDF2',
    orbEdgeColor: '#FDE3A0',
    orbGlowColor: 'rgba(255, 232, 170, 0.76)',
    orbGlowAlpha: 0.8,
    horizonGlowColor: 'rgba(245, 186, 98, 0.42)',
    horizonGlowY: 0.72,
    horizonGlowAlpha: 0.6,
    ridgeColors: ['#433C4B', '#272633', '#131621'],
    terrainType: 'winding_river',
    waterTopColor: '#EEBA78',
    waterBottomColor: '#252636',
    reflectionColor: 'rgba(255, 240, 194, 0.62)',
    accentColor: '#FEF08A',
    brandColor: '#FFFBEB',
    scrimTopAlpha: 0.22,
    scrimMidAlpha: 0.15,
  },
  scenic_bronze_hills_sunset: {
    skyStops: [
      [0, '#24140D'],
      [0.35, '#4A2614'],
      [0.64, '#92481D'],
      [0.82, '#DC863B'],
      [1, '#140B07'],
    ],
    cloudTintTop: 'rgba(38, 20, 12, 0.42)',
    cloudTintLit: 'rgba(246, 170, 90, 0.3)',
    cloudOpacity: 0.74,
    starsOpacity: 0.18,
    orbX: 0.5,
    orbY: 0.67,
    orbR: 0.125,
    orbCoreColor: '#FFF9DE',
    orbEdgeColor: '#F7AD4C',
    orbGlowColor: 'rgba(252, 186, 86, 0.76)',
    orbGlowAlpha: 0.82,
    horizonGlowColor: 'rgba(232, 138, 56, 0.48)',
    horizonGlowY: 0.73,
    horizonGlowAlpha: 0.65,
    ridgeColors: ['#402112', '#26130A', '#120905'],
    terrainType: 'hills_mist',
    accentColor: '#FDE68A',
    brandColor: '#FEF3C7',
    scrimTopAlpha: 0.24,
    scrimMidAlpha: 0.16,
  },
  scenic_coral_sun_oasis: {
    skyStops: [
      [0, '#8A2D1C'],
      [0.32, '#C7492A'],
      [0.62, '#EE6D43'],
      [0.82, '#FBB074'],
      [1, '#541E14'],
    ],
    cloudTintTop: 'rgba(130, 42, 24, 0.32)',
    cloudTintLit: 'rgba(255, 214, 170, 0.28)',
    cloudOpacity: 0.7,
    starsOpacity: 0.1,
    orbX: 0.5,
    orbY: 0.68,
    orbR: 0.145,
    orbCoreColor: '#FFF7E8',
    orbEdgeColor: '#FFC98E',
    orbGlowColor: 'rgba(255, 210, 152, 0.74)',
    orbGlowAlpha: 0.8,
    horizonGlowColor: 'rgba(255, 186, 122, 0.5)',
    horizonGlowY: 0.74,
    horizonGlowAlpha: 0.68,
    ridgeColors: ['#963C22', '#662717', '#3E160D'],
    terrainType: 'dunes',
    accentColor: '#FFEDD5',
    brandColor: '#FFF7ED',
    scrimTopAlpha: 0.25,
    scrimMidAlpha: 0.18,
  },
  scenic_misty_star_horizon: {
    skyStops: [
      [0, '#101216'],
      [0.38, '#1B1A1D'],
      [0.64, '#3D2C21'],
      [0.78, '#8D582E'],
      [1, '#0B0B0D'],
    ],
    cloudTintTop: 'rgba(18, 18, 22, 0.52)',
    cloudTintLit: 'rgba(240, 186, 114, 0.25)',
    cloudOpacity: 0.9,
    starsOpacity: 0.42,
    orbX: 0.5,
    orbY: 0.7,
    orbR: 0.044,
    orbCoreColor: '#FFFFFF',
    orbEdgeColor: '#FDE090',
    orbGlowColor: 'rgba(255, 224, 138, 0.85)',
    orbGlowAlpha: 0.9,
    horizonGlowColor: 'rgba(235, 162, 78, 0.42)',
    horizonGlowY: 0.72,
    horizonGlowAlpha: 0.66,
    ridgeColors: ['#211A16', '#151211', '#09090A'],
    terrainType: 'hills_mist',
    accentColor: '#FDE68A',
    brandColor: '#FEF3C7',
    scrimTopAlpha: 0.2,
    scrimMidAlpha: 0.12,
  },
  scenic_midnight_slate_waves: {
    skyStops: [
      [0, '#0C1117'],
      [0.4, '#18222C'],
      [0.72, '#2B3B48'],
      [0.86, '#3D5160'],
      [1, '#080C10'],
    ],
    cloudTintTop: 'rgba(14, 20, 28, 0.48)',
    cloudTintLit: 'rgba(164, 188, 208, 0.2)',
    cloudOpacity: 0.86,
    starsOpacity: 0.68,
    orbX: 0.52,
    orbY: 0.58,
    orbR: 0.048,
    orbCoreColor: '#F1F5F9',
    orbEdgeColor: '#94A3B8',
    orbGlowColor: 'rgba(186, 206, 226, 0.5)',
    orbGlowAlpha: 0.62,
    horizonGlowColor: 'rgba(148, 174, 198, 0.25)',
    horizonGlowY: 0.72,
    horizonGlowAlpha: 0.45,
    ridgeColors: ['#1C2731', '#111921', '#080C11'],
    terrainType: 'dunes',
    accentColor: '#E2E8F0',
    brandColor: '#F8FAFC',
    scrimTopAlpha: 0.18,
    scrimMidAlpha: 0.12,
  },
  scenic_peach_clouds_orb: {
    skyStops: [
      [0, '#5B2527'],
      [0.32, '#9E453B'],
      [0.62, '#DF765C'],
      [0.82, '#F9BA9A'],
      [1, '#3D191B'],
    ],
    cloudTintTop: 'rgba(116, 48, 44, 0.34)',
    cloudTintLit: 'rgba(255, 226, 208, 0.38)',
    cloudOpacity: 0.92,
    starsOpacity: 0.3,
    orbX: 0.51,
    orbY: 0.66,
    orbR: 0.075,
    orbCoreColor: '#FFF9F4',
    orbEdgeColor: '#FED4C2',
    orbGlowColor: 'rgba(255, 222, 204, 0.68)',
    orbGlowAlpha: 0.75,
    horizonGlowColor: 'rgba(255, 182, 152, 0.42)',
    horizonGlowY: 0.72,
    horizonGlowAlpha: 0.6,
    ridgeColors: ['#6E2D2D', '#4B1E20', '#2E1214'],
    terrainType: 'hills_mist',
    accentColor: '#FFEDD5',
    brandColor: '#FFF7ED',
    scrimTopAlpha: 0.24,
    scrimMidAlpha: 0.18,
  },
};

export function getScenicDesignTypographyTheme(
  designId: ScenicShareDesignId
): DesignTypographyTheme {
  const cfg = SCENIC_CONFIGS[designId] || SCENIC_CONFIGS.scenic_twilight_salmon_moon;
  return {
    bismillahColor: cfg.accentColor,
    bismillahShadow: 'rgba(0, 0, 0, 0.55)',
    badgeBgStops: ['rgba(15, 23, 42, 0.42)', 'rgba(15, 23, 42, 0.34)', 'rgba(15, 23, 42, 0.46)'],
    badgeBorder: 'rgba(255, 255, 255, 0.34)',
    badgeInnerLine: 'rgba(255, 255, 255, 0.18)',
    badgeStarColor: cfg.accentColor,
    badgeTextColor: '#FFFFFF',
    titleColor: cfg.accentColor,
    titleShadow: 'rgba(0, 0, 0, 0.58)',
    bodyColor: '#FFFFFF',
    highlightColor: cfg.accentColor,
    highlightShadow: 'rgba(0, 0, 0, 0.5)',
    bulletColor: '#F8FAFC',
    bodyShadow: 'rgba(0, 0, 0, 0.62)',
    sourceDividerColor: 'rgba(255, 255, 255, 0.36)',
    sourceColor: cfg.accentColor,
    footerLineColor: 'rgba(255, 255, 255, 0.36)',
    footerStarFill: cfg.accentColor,
    footerStarStroke: 'rgba(255, 255, 255, 0.65)',
    brandColor: cfg.brandColor,
    brandShadow: 'rgba(0, 0, 0, 0.72)',
    subtitleColor: 'rgba(255, 255, 255, 0.84)',
  };
}

// ============================================================================
// ARTISTIC SCENIC VECTOR-ILLUSTRATION PAINTERS
// ============================================================================

function drawSparkleStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawWispyCloudRibbon(
  ctx: CanvasRenderingContext2D,
  width: number,
  yCenter: number,
  thickness: number,
  fillTop: string,
  fillLit: string,
  seedRand: () => number
) {
  ctx.save();
  const yShift1 = (seedRand() - 0.5) * thickness * 0.9;
  const yShift2 = (seedRand() - 0.5) * thickness * 0.9;
  const xStart = -width * 0.12 + seedRand() * width * 0.28;
  const xEnd = width * (0.72 + seedRand() * 0.42);
  const midX = (xStart + xEnd) * 0.5;

  const grad = ctx.createLinearGradient(0, yCenter - thickness, 0, yCenter + thickness);
  grad.addColorStop(0, fillTop);
  grad.addColorStop(1, fillLit);
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(xStart, yCenter + yShift1);
  ctx.bezierCurveTo(
    xStart + (xEnd - xStart) * 0.25,
    yCenter - thickness * (0.8 + seedRand() * 0.7),
    midX + (seedRand() - 0.5) * width * 0.14,
    yCenter + thickness * (0.35 + seedRand() * 0.45),
    xEnd,
    yCenter + yShift2
  );
  ctx.bezierCurveTo(
    xStart + (xEnd - xStart) * 0.65,
    yCenter + thickness * (0.9 + seedRand() * 0.6),
    xStart + (xEnd - xStart) * 0.3,
    yCenter - thickness * 0.2,
    xStart,
    yCenter + yShift1
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMountainPath(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  baseYFrac: number,
  ampFrac: number,
  peaks: number,
  fillStyle: string | CanvasGradient,
  rand: () => number,
  smoothDunes = false
) {
  const baseY = height * baseYFrac;
  const amp = height * ampFrac;
  ctx.save();
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, baseY + (rand() - 0.5) * amp * 0.5);

  const step = width / peaks;
  let prevX = 0;
  let prevY = baseY + (rand() - 0.4) * amp * 0.5;

  for (let i = 1; i <= peaks; i++) {
    const nextX = i * step;
    const wave = smoothDunes
      ? Math.sin(i * 1.45 + rand() * 0.7) * amp * 0.55
      : ((i % 2 === 0 ? -1 : 0.45) * (0.45 + rand() * 0.65)) * amp;
    const nextY = baseY + wave;
    if (smoothDunes) {
      const cpx1 = prevX + step * 0.48;
      const cpx2 = nextX - step * 0.48;
      ctx.bezierCurveTo(cpx1, prevY, cpx2, nextY, nextX, nextY);
    } else {
      const midX = (prevX + nextX) * 0.5;
      const midY = (prevY + nextY) * 0.5 + (rand() - 0.5) * amp * 0.42;
      ctx.quadraticCurveTo(midX, midY, nextX, nextY);
    }
    prevX = nextX;
    prevY = nextY;
  }

  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMosqueSkyline(
  ctx: CanvasRenderingContext2D,
  width: number,
  horizonY: number,
  fillColor: string
) {
  ctx.save();
  ctx.fillStyle = fillColor;
  const cx = width * 0.5;

  // Base platform
  ctx.fillRect(0, horizonY - width * 0.014, width, width * 0.025);

  // Main central dome
  const mainDomeR = width * 0.095;
  ctx.beginPath();
  ctx.arc(cx, horizonY - width * 0.012, mainDomeR, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  // Main dome spire
  ctx.beginPath();
  ctx.moveTo(cx - width * 0.005, horizonY - width * 0.012 - mainDomeR + 2);
  ctx.lineTo(cx, horizonY - width * 0.012 - mainDomeR - width * 0.038);
  ctx.lineTo(cx + width * 0.005, horizonY - width * 0.012 - mainDomeR + 2);
  ctx.fill();

  // Flanking smaller domes
  for (const offsetFrac of [-0.145, 0.145, -0.255, 0.255]) {
    const dx = cx + width * offsetFrac;
    const r = Math.abs(offsetFrac) < 0.2 ? width * 0.048 : width * 0.032;
    ctx.beginPath();
    ctx.arc(dx, horizonY - width * 0.012, r, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
  }

  // Tall slender minarets
  const minarets: [number, number][] = [
    [-0.21, 0.2],
    [0.21, 0.2],
    [-0.36, 0.145],
    [0.36, 0.145],
  ];
  for (const [offsetFrac, hFrac] of minarets) {
    const mx = cx + width * offsetFrac;
    const mw = width * 0.018;
    const mh = width * hFrac;
    ctx.fillRect(mx - mw / 2, horizonY - mh, mw, mh);
    // Balcony ring
    ctx.fillRect(mx - mw * 0.85, horizonY - mh * 0.68, mw * 1.7, width * 0.007);
    ctx.fillRect(mx - mw * 0.78, horizonY - mh * 0.92, mw * 1.56, width * 0.006);
    // Conical spire
    ctx.beginPath();
    ctx.moveTo(mx - mw * 0.55, horizonY - mh);
    ctx.lineTo(mx, horizonY - mh - width * 0.042);
    ctx.lineTo(mx + mw * 0.55, horizonY - mh);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle golden lit arch windows along mosque facade
  ctx.fillStyle = 'rgba(175, 245, 250, 0.42)';
  for (let i = -5; i <= 5; i++) {
    const wx = cx + i * width * 0.028;
    ctx.beginPath();
    ctx.arc(wx, horizonY - width * 0.018, width * 0.006, Math.PI, 0);
    ctx.lineTo(wx + width * 0.006, horizonY - width * 0.006);
    ctx.lineTo(wx - width * 0.006, horizonY - width * 0.006);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawSilhouettePineTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  treeH: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  // Trunk
  const trunkW = treeH * 0.045;
  ctx.fillRect(x - trunkW * 0.5, baseY - treeH * 0.85, trunkW, treeH * 0.85);

  // Layered organic pine boughs
  const tiers = [
    { y: 0.92, w: 0.12 },
    { y: 0.76, w: 0.22 },
    { y: 0.58, w: 0.3 },
    { y: 0.4, w: 0.36 },
    { y: 0.24, w: 0.28 },
  ];
  for (const tier of tiers) {
    const ty = baseY - treeH * tier.y;
    const bw = treeH * tier.w;
    ctx.beginPath();
    ctx.ellipse(x - bw * 0.28, ty, bw * 0.52, treeH * 0.048, -0.15, 0, Math.PI * 2);
    ctx.ellipse(x + bw * 0.24, ty + treeH * 0.015, bw * 0.48, treeH * 0.045, 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSilhouetteAcaciaTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  treeH: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, treeH * 0.05);
  ctx.lineCap = 'round';

  // Curved trunk & fork branches
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.quadraticCurveTo(x - treeH * 0.04, baseY - treeH * 0.45, x + treeH * 0.02, baseY - treeH * 0.78);
  ctx.stroke();

  ctx.lineWidth = Math.max(1.5, treeH * 0.028);
  ctx.beginPath();
  ctx.moveTo(x, baseY - treeH * 0.55);
  ctx.quadraticCurveTo(x - treeH * 0.18, baseY - treeH * 0.72, x - treeH * 0.32, baseY - treeH * 0.78);
  ctx.moveTo(x + treeH * 0.01, baseY - treeH * 0.6);
  ctx.quadraticCurveTo(x + treeH * 0.18, baseY - treeH * 0.75, x + treeH * 0.34, baseY - treeH * 0.79);
  ctx.stroke();

  // Flat umbrella canopy
  ctx.beginPath();
  ctx.ellipse(x, baseY - treeH * 0.83, treeH * 0.46, treeH * 0.085, 0, 0, Math.PI * 2);
  ctx.ellipse(x - treeH * 0.26, baseY - treeH * 0.8, treeH * 0.26, treeH * 0.06, -0.05, 0, Math.PI * 2);
  ctx.ellipse(x + treeH * 0.28, baseY - treeH * 0.81, treeH * 0.24, treeH * 0.058, 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawScenicBackdropAndFrame(
  ctx: CanvasRenderingContext2D,
  designId: ShareDesignId,
  width: number,
  height: number,
  _outerMargin: number,
  _innerMargin: number
): boolean {
  if (!isScenicShareDesignId(designId)) return false;
  const cfg = SCENIC_CONFIGS[designId] || SCENIC_CONFIGS.scenic_twilight_salmon_moon;
  const rand = createPrng(designId);

  // 1. Rich Multi-Stop Atmospheric Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  for (const [stop, color] of cfg.skyStops) {
    skyGrad.addColorStop(stop, color);
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Soft Horizon Atmospheric Light Wash
  const hGlowY = height * cfg.horizonGlowY;
  const hGlow = ctx.createRadialGradient(
    width * cfg.orbX,
    hGlowY,
    width * 0.05,
    width * cfg.orbX,
    hGlowY,
    width * 0.92
  );
  hGlow.addColorStop(0, cfg.horizonGlowColor);
  hGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.save();
  ctx.globalAlpha = cfg.horizonGlowAlpha;
  ctx.fillStyle = hGlow;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // 3. Celestial Starfield & Delicate Twinkle Sparkles (Upper 65% sky)
  if (cfg.starsOpacity > 0.05) {
    const starCount = Math.round(70 * cfg.starsOpacity);
    for (let i = 0; i < starCount; i++) {
      const sx = rand() * width;
      const sy = rand() * height * 0.64;
      const skyFade = Math.max(0.15, 1 - sy / (height * 0.66));
      const alpha = (0.25 + rand() * 0.72) * cfg.starsOpacity * skyFade;
      const sr = (0.9 + rand() * 2.1) * (width / 1080);

      if (rand() > 0.84) {
        drawSparkleStar(ctx, sx, sy, sr * 2.6, alpha);
      } else {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // 4. Painterly Drifting Sky Clouds (Behind Orb)
  const backCloudCount = 6;
  ctx.save();
  ctx.globalAlpha = cfg.cloudOpacity * 0.85;
  for (let i = 0; i < backCloudCount; i++) {
    const cy = height * (0.1 + i * 0.095 + rand() * 0.04);
    const th = height * (0.025 + rand() * 0.028);
    drawWispyCloudRibbon(ctx, width, cy, th, cfg.cloudTintTop, cfg.cloudTintLit, rand);
  }
  ctx.restore();

  // 5. Luminous Full Moon / Sun Orb with Soft Radial Halo
  const orbX = width * cfg.orbX;
  const orbY = height * cfg.orbY;
  const orbR = width * cfg.orbR;

  const haloR = orbR * 4.4;
  const haloGrad = ctx.createRadialGradient(orbX, orbY, orbR * 0.5, orbX, orbY, haloR);
  haloGrad.addColorStop(0, cfg.orbGlowColor);
  haloGrad.addColorStop(0.45, cfg.horizonGlowColor);
  haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.save();
  ctx.globalAlpha = cfg.orbGlowAlpha;
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(orbX, orbY, haloR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Crisp glowing celestial disc
  const discGrad = ctx.createRadialGradient(
    orbX - orbR * 0.2,
    orbY - orbR * 0.25,
    orbR * 0.08,
    orbX,
    orbY,
    orbR
  );
  discGrad.addColorStop(0, cfg.orbCoreColor);
  discGrad.addColorStop(0.68, cfg.orbCoreColor);
  discGrad.addColorStop(1, cfg.orbEdgeColor);
  ctx.fillStyle = discGrad;
  ctx.beginPath();
  ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
  ctx.fill();

  // Subtle horizon mist wisps crossing gently near the orb (matching main screenshot)
  ctx.save();
  ctx.globalAlpha = cfg.cloudOpacity * 0.7;
  drawWispyCloudRibbon(
    ctx,
    width,
    orbY - orbR * 0.65,
    height * 0.022,
    cfg.cloudTintTop,
    cfg.cloudTintLit,
    rand
  );
  drawWispyCloudRibbon(
    ctx,
    width,
    orbY + orbR * 0.45,
    height * 0.018,
    cfg.cloudTintTop,
    cfg.cloudTintLit,
    rand
  );
  ctx.restore();

  // 6. Layered Terrain & Water Rendering
  const [farRidge, midRidge, nearRidge] = cfg.ridgeColors;
  const waterHorizonY = height * 0.77;

  if (cfg.terrainType === 'mosque_bay') {
    drawMountainPath(ctx, width, height, 0.74, 0.055, 6, farRidge, rand, false);

    // Calm reflective water plane
    const waterGrad = ctx.createLinearGradient(0, waterHorizonY, 0, height);
    waterGrad.addColorStop(0, cfg.waterTopColor || midRidge);
    waterGrad.addColorStop(1, cfg.waterBottomColor || nearRidge);
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, waterHorizonY, width, height - waterHorizonY);

    // Shimmering moon reflection on water
    if (cfg.reflectionColor) {
      for (let i = 0; i < 24; i++) {
        const t = i / 23;
        const ry = waterHorizonY + t * (height - waterHorizonY) * 0.92;
        const rw = orbR * (1.85 - t * 1.15) * (0.65 + rand() * 0.6);
        const rh = Math.max(2, (height / 1920) * (3.5 + t * 2));
        ctx.fillStyle = cfg.reflectionColor;
        ctx.globalAlpha = (1 - t * 0.55) * 0.52;
        ctx.fillRect(orbX - rw / 2 + (rand() - 0.5) * 14, ry, rw, rh);
      }
      ctx.globalAlpha = 1;
    }

    // Mosque skyline silhouette + inverted reflection
    drawMosqueSkyline(ctx, width, waterHorizonY, nearRidge);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, waterHorizonY, width, height - waterHorizonY);
    ctx.clip();
    ctx.translate(0, waterHorizonY * 2);
    ctx.scale(1, -0.55);
    ctx.globalAlpha = 0.42;
    drawMosqueSkyline(ctx, width, waterHorizonY, nearRidge);
    ctx.restore();
  } else if (cfg.terrainType === 'mountains_lake' || cfg.terrainType === 'pine_coast') {
    drawMountainPath(ctx, width, height, 0.7, 0.06, 7, farRidge, rand, false);
    drawMountainPath(ctx, width, height, 0.74, 0.045, 6, midRidge, rand, false);

    // Lake / sea plane
    const waterGrad = ctx.createLinearGradient(0, waterHorizonY, 0, height);
    waterGrad.addColorStop(0, cfg.waterTopColor || midRidge);
    waterGrad.addColorStop(1, cfg.waterBottomColor || nearRidge);
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, waterHorizonY, width, height - waterHorizonY);

    // Shimmering vertical water reflection column
    if (cfg.reflectionColor) {
      const refGlow = ctx.createRadialGradient(
        orbX,
        waterHorizonY + height * 0.05,
        8,
        orbX,
        waterHorizonY + height * 0.09,
        width * 0.25
      );
      refGlow.addColorStop(0, cfg.reflectionColor);
      refGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = refGlow;
      ctx.fillRect(0, waterHorizonY, width, height - waterHorizonY);

      ctx.save();
      for (let i = 0; i < 28; i++) {
        const t = i / 27;
        const ry = waterHorizonY + 4 + t * (height - waterHorizonY) * 0.92;
        const rw = orbR * (1.7 - t * 1.15) * (0.5 + rand() * 0.75);
        const rh = Math.max(2, (height / 1920) * (3 + t * 2.5));
        ctx.fillStyle = cfg.reflectionColor;
        ctx.globalAlpha = (1 - t * 0.65) * 0.62;
        ctx.fillRect(orbX - rw / 2 + (rand() - 0.5) * 16, ry, rw, rh);
      }
      ctx.restore();
    }

    // Near dark coastal headlands framing left & right
    ctx.save();
    ctx.fillStyle = nearRidge;
    ctx.beginPath();
    ctx.moveTo(0, waterHorizonY + height * 0.02);
    ctx.quadraticCurveTo(width * 0.22, waterHorizonY + height * 0.035, width * 0.42, waterHorizonY + height * 0.09);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(width, waterHorizonY + height * 0.015);
    ctx.quadraticCurveTo(width * 0.76, waterHorizonY + height * 0.025, width * 0.56, waterHorizonY + height * 0.095);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (cfg.terrainType === 'pine_coast') {
      drawSilhouettePineTree(ctx, width * 0.83, waterHorizonY + height * 0.045, height * 0.19, nearRidge);
      drawSilhouettePineTree(ctx, width * 0.91, waterHorizonY + height * 0.055, height * 0.13, nearRidge);
    }
  } else if (cfg.terrainType === 'winding_river' || cfg.terrainType === 'acacia_river') {
    drawMountainPath(ctx, width, height, 0.71, 0.05, 6, farRidge, rand, false);
    drawMountainPath(ctx, width, height, 0.75, 0.038, 5, midRidge, rand, true);

    // Valley floor + S-curve reflective river
    ctx.fillStyle = nearRidge;
    ctx.fillRect(0, waterHorizonY - height * 0.01, width, height - waterHorizonY + height * 0.02);

    const riverGrad = ctx.createLinearGradient(0, waterHorizonY, 0, height);
    riverGrad.addColorStop(0, cfg.waterTopColor || cfg.orbCoreColor);
    riverGrad.addColorStop(1, cfg.waterBottomColor || midRidge);
    ctx.fillStyle = riverGrad;
    ctx.beginPath();
    ctx.moveTo(width * 0.47, waterHorizonY - height * 0.008);
    ctx.bezierCurveTo(width * 0.36, height * 0.83, width * 0.68, height * 0.89, width * 0.38, height);
    ctx.lineTo(width * 0.62, height);
    ctx.bezierCurveTo(width * 0.82, height * 0.89, width * 0.46, height * 0.83, width * 0.53, waterHorizonY - height * 0.008);
    ctx.closePath();
    ctx.fill();

    if (cfg.terrainType === 'acacia_river') {
      drawSilhouetteAcaciaTree(ctx, width * 0.22, height * 0.82, height * 0.11, nearRidge);
      drawSilhouetteAcaciaTree(ctx, width * 0.79, height * 0.8, height * 0.125, nearRidge);
    }
  } else if (cfg.terrainType === 'dunes') {
    // Sweeping illuminated desert sand dunes
    drawMountainPath(ctx, width, height, 0.72, 0.05, 4, farRidge, rand, true);
    drawMountainPath(ctx, width, height, 0.79, 0.055, 3, midRidge, rand, true);

    // Warm sunlit ridge crest highlight along mid dune
    ctx.save();
    ctx.strokeStyle = cfg.orbGlowColor;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = Math.max(2, (height / 1920) * 4);
    ctx.beginPath();
    ctx.moveTo(0, height * 0.84);
    ctx.bezierCurveTo(width * 0.3, height * 0.79, width * 0.68, height * 0.9, width, height * 0.83);
    ctx.stroke();
    ctx.restore();

    drawMountainPath(ctx, width, height, 0.88, 0.048, 3, nearRidge, rand, true);
  } else {
    // hills_mist: soft rolling silhouette hills with atmospheric mist band
    drawMountainPath(ctx, width, height, 0.73, 0.048, 5, farRidge, rand, true);

    const mistGrad = ctx.createLinearGradient(0, height * 0.72, 0, height * 0.88);
    mistGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    mistGrad.addColorStop(0.5, cfg.horizonGlowColor);
    mistGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.save();
    ctx.globalAlpha = 0.36;
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, height * 0.72, width, height * 0.16);
    ctx.restore();

    drawMountainPath(ctx, width, height, 0.81, 0.042, 4, midRidge, rand, true);
    drawMountainPath(ctx, width, height, 0.9, 0.036, 3, nearRidge, rand, true);
  }

  // 7. Gentle Protective Readability Scrim (keeps white Quran/Dua/Dhikr text crystal sharp)
  const scrimGrad = ctx.createLinearGradient(0, 0, 0, height);
  scrimGrad.addColorStop(0, `rgba(5, 10, 22, ${cfg.scrimTopAlpha})`);
  scrimGrad.addColorStop(0.38, `rgba(5, 10, 22, ${cfg.scrimMidAlpha})`);
  scrimGrad.addColorStop(0.68, 'rgba(5, 10, 22, 0.04)');
  scrimGrad.addColorStop(1, 'rgba(5, 10, 22, 0.28)');
  ctx.fillStyle = scrimGrad;
  ctx.fillRect(0, 0, width, height);

  return true;
}

const scenicThumbCache = new Map<string, string>();

export function renderScenicBackdropThumbDataUrl(
  designId: ShareDesignId,
  size = 220
): string {
  if (!isScenicShareDesignId(designId)) return '';
  const key = `${designId}_${size}`;
  const cached = scenicThumbCache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  drawScenicBackdropAndFrame(ctx, designId, size, size, 0, 0);

  const url = canvas.toDataURL('image/jpeg', 0.88);
  scenicThumbCache.set(key, url);
  return url;
}
