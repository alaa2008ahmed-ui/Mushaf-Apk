import type { ShareDesignId, ShareDesignMeta, DesignTypographyTheme } from './shareCardDesigns';

export type BreathtakingShareDesignId =
  | 'bt_emerald_pine_morning'
  | 'bt_sunlit_cypress_meadow'
  | 'bt_spring_blossom_forest'
  | 'bt_jade_bamboo_grove'
  | 'bt_golden_morning_woods'
  | 'bt_alpine_cedar_meadow'
  | 'bt_lavender_mist_forest'
  | 'bt_turquoise_tropical_sea'
  | 'bt_cerulean_morning_ocean'
  | 'bt_pearl_sandy_cove'
  | 'bt_pastel_coral_sea'
  | 'bt_mint_island_horizon'
  | 'bt_silver_sky_ocean'
  | 'bt_golden_sunbeam_bay'
  | 'bt_emerald_river_valley'
  | 'bt_sky_brook_meadow'
  | 'bt_peach_dawn_river'
  | 'bt_lotus_mist_stream'
  | 'bt_alpine_stream_pines'
  | 'bt_sunlit_oasis_river';

export interface BreathtakingShareDesignMeta extends Omit<ShareDesignMeta, 'id'> {
  id: BreathtakingShareDesignId;
  isDark: false;
}

export const BREATHTAKING_SHARE_CARD_DESIGNS: BreathtakingShareDesignMeta[] = [
  // --- FORESTS (7) ---
  {
    id: 'bt_emerald_pine_morning',
    nameAr: 'غابة الصنوبر والندى الصباحي',
    nameEn: 'Morning Mist Pine Forest',
    descAr: 'سماء صباحية مشرقة بنفحات النعناع فوق غابات الصنوبر المكللة بضباب الفجر',
    descEn: 'Bright mint morning sky over layered emerald pine ridges and gentle dawn mist',
    previewColors: ['#ECFDF5', '#A7F3D0', '#166534'],
    isDark: false,
  },
  {
    id: 'bt_sunlit_cypress_meadow',
    nameAr: 'غابة السرو وأشعة الضحى',
    nameEn: 'Sunlit Cypress Woodland',
    descAr: 'أشعة شمس لطيفة تتخلل سماء زرقاء صافية فوق تلال السرو والمروج الخضراء',
    descEn: 'Warm sunbeams streaming from a pale sky across lush green cypress hills',
    previewColors: ['#F0F9FF', '#BAE6FD', '#15803D'],
    isDark: false,
  },
  {
    id: 'bt_spring_blossom_forest',
    nameAr: 'غابة الربيع وأزهار الصباح',
    nameEn: 'Spring Blossom Forest',
    descAr: 'أجواء ربيعية فاتحة بنسمات وردية ناعمة وأشجار مزهرة على تلال خضراء هادئة',
    descEn: 'Pastel rose-tinted spring sky overlooking fresh green woodland and blossom trees',
    previewColors: ['#FFF1F2', '#FCE7F3', '#3F6212'],
    isDark: false,
  },
  {
    id: 'bt_jade_bamboo_grove',
    nameAr: 'واحة الخيزران والضباب المضيء',
    nameEn: 'Jade Bamboo Mist Grove',
    descAr: 'بستان خيزران هادئ بألوان اليشم الفاتحة وضباب صباحي ناعم يبعث على السكينة',
    descEn: 'Serene pale jade sky framing slender bamboo groves and tranquil morning haze',
    previewColors: ['#F0FDFA', '#99F6E4', '#115E59'],
    isDark: false,
  },
  {
    id: 'bt_golden_morning_woods',
    nameAr: 'غابة الصباح الذهبية',
    nameEn: 'Golden Morning Woods',
    descAr: 'إشراقة صباحية دافئة بألوان الكريمي والعسل الفاتح فوق غابات وارفة الظلال',
    descEn: 'Luminous cream and soft honey daylight glowing softly above leafy forest hills',
    previewColors: ['#FFFBEB', '#FEF3C7', '#3F6212'],
    isDark: false,
  },
  {
    id: 'bt_alpine_cedar_meadow',
    nameAr: 'مروج الأرز والقمم السماوية',
    nameEn: 'Alpine Cedar Meadow',
    descAr: 'سماء زرقاء فاتحة مع سحب بيضاء ناعمة وغابات أرز تحيط بالقمم الهادئة',
    descEn: 'Crisp powder-blue sky with soft white clouds above alpine ridges and cedar trees',
    previewColors: ['#EFF6FF', '#DBEAFE', '#1E3A8A'],
    isDark: false,
  },
  {
    id: 'bt_lavender_mist_forest',
    nameAr: 'غابة الخزامى وضباب الفجر',
    nameEn: 'Lavender Mist Forest',
    descAr: 'سماء ليلكية فاتحة حالمة تعانق تلال الضباب وغابات السكينة الصباحية',
    descEn: 'Airy pastel lilac dawn sky drifting gently over misty forest ridges',
    previewColors: ['#FAF5FF', '#E9D5FF', '#3730A3'],
    isDark: false,
  },

  // --- SEAS (7) ---
  {
    id: 'bt_turquoise_tropical_sea',
    nameAr: 'البحر الفيروزي الصافي',
    nameEn: 'Crystal Turquoise Sea',
    descAr: 'سماء صافية بألوان الأكوا الفاتحة فوق أمواج بحر فيروزي هادئ وبريق شمس ناعم',
    descEn: 'Bright aqua sky meeting shimmering crystal-turquoise waves and coastal palms',
    previewColors: ['#ECFEFF', '#A5F3FC', '#0E7490'],
    isDark: false,
  },
  {
    id: 'bt_cerulean_morning_ocean',
    nameAr: 'أمواج الصباح اللازوردية',
    nameEn: 'Cerulean Morning Ocean',
    descAr: 'إطلالة بحرية مشرقة بألوان الأزرق السماوي الهادئ وتكسر الأمواج البيضاء اللطيفة',
    descEn: 'Clear morning cerulean ocean horizon with sunlit ripples and soft seafoam',
    previewColors: ['#F0F9FF', '#7DD3FC', '#0369A1'],
    isDark: false,
  },
  {
    id: 'bt_pearl_sandy_cove',
    nameAr: 'شاطئ اللؤلؤ والبحر الهادئ',
    nameEn: 'Pearl Cove Calm Sea',
    descAr: 'ساحل لؤلؤي فاتح يلتقي بصفحة بحر فيروزية رائقة تحت سماء الصباح الصافية',
    descEn: 'Soft pearl-sand shoreline kissed by gentle pastel sea waves under bright skies',
    previewColors: ['#FEFCE8', '#BAE6FD', '#0F766E'],
    isDark: false,
  },
  {
    id: 'bt_pastel_coral_sea',
    nameAr: 'أفق البحر المرجاني الفاتح',
    nameEn: 'Pastel Coral Sea Horizon',
    descAr: 'شروق ناعم بألوان الوردي الفاتح والسماوي ينعكس نوره على سطح البحر الساكن',
    descEn: 'Soft pastel rose and sky-blue dawn shimmering calmly across a gentle ocean bay',
    previewColors: ['#FFF1F2', '#FFE4E6', '#0284C7'],
    isDark: false,
  },
  {
    id: 'bt_mint_island_horizon',
    nameAr: 'جزيرة النعناع والأفق البحري',
    nameEn: 'Mint Breeze Sea Horizon',
    descAr: 'نسمات بحرية منعشة بألوان النعناع الفاتح وجزر خضراء هادئة في الأفق البعيد',
    descEn: 'Fresh seafoam-mint sky overlooking tranquil distant islands and luminous water',
    previewColors: ['#F0FDFA', '#CCFBF1', '#0D9488'],
    isDark: false,
  },
  {
    id: 'bt_silver_sky_ocean',
    nameAr: 'سكون البحر السماوي الفضي',
    nameEn: 'Silver Sky Calm Ocean',
    descAr: 'أفق بحري نقي بلون الثلج والسماء الفاتحة مع تموجات مائية رقيقة وطيور محلقة',
    descEn: 'Pure ice-blue sky and sunlit silver sea swells with soaring distant seabirds',
    previewColors: ['#F8FAFC', '#E0F2FE', '#0284C7'],
    isDark: false,
  },
  {
    id: 'bt_golden_sunbeam_bay',
    nameAr: 'خليج الشروق المذهب',
    nameEn: 'Golden Sunrise Bay',
    descAr: 'شمس شروق دافئة بألوان الكريمي والأكوا تنير صفحة خليج بحري هادئ',
    descEn: 'Warm sunlit cream sky rising gently over a tranquil coastal bay and pines',
    previewColors: ['#FEFCE8', '#E0F2FE', '#0369A1'],
    isDark: false,
  },

  // --- RIVERS (6) ---
  {
    id: 'bt_emerald_river_valley',
    nameAr: 'نهر الوادي الأخضر الصافي',
    nameEn: 'Emerald River Valley',
    descAr: 'نهر صافٍ ينساب بهدوء بين ضفاف المروج والغابات الخضراء تحت سماء ربيعية مشرقة',
    descEn: 'Sparkling azure river winding gently through sunlit emerald meadows and hills',
    previewColors: ['#F0FDF4', '#BBF7D0', '#0284C7'],
    isDark: false,
  },
  {
    id: 'bt_sky_brook_meadow',
    nameAr: 'جدول المروج السماوي',
    nameEn: 'Sky Brook Meadow',
    descAr: 'جدول ماء رقراق يعكس صفاء السماء الزرقاء الفاتحة وسط مروج هادئة مشرقة',
    descEn: 'Wide sky-blue stream reflecting bright white morning clouds across soft meadows',
    previewColors: ['#F0F9FF', '#DBEAFE', '#15803D'],
    isDark: false,
  },
  {
    id: 'bt_peach_dawn_river',
    nameAr: 'نهر الفجر المشرق والضفاف',
    nameEn: 'Peach Dawn River',
    descAr: 'فجر مشرق بألوان الخوخ الفاتح يغمر نهراً متعرجاً بين التلال والضفاف الخضراء',
    descEn: 'Warm pastel peach dawn illuminating a peaceful silver-blue river valley',
    previewColors: ['#FFF7ED', '#FFEDD5', '#0F766E'],
    isDark: false,
  },
  {
    id: 'bt_lotus_mist_stream',
    nameAr: 'نهر السكينة وضباب الصباح',
    nameEn: 'Serene Lotus Mist River',
    descAr: 'مجرى مائي هادئ بألوان الفيروز الفاتح تحفّه الأعشاب والنباتات المائية في الصباح',
    descEn: 'Tranquil pale-turquoise stream framed by morning mist and delicate reeds',
    previewColors: ['#F0FDFA', '#99F6E4', '#0F766E'],
    isDark: false,
  },
  {
    id: 'bt_alpine_stream_pines',
    nameAr: 'نهر الجبال وغابات الصنوبر',
    nameEn: 'Alpine Stream & Pines',
    descAr: 'نهر جبلي رقراق ينساب بين أشجار الصنوبر الزاهية تحت سماء زرقاء صافية',
    descEn: 'Crystal alpine river flowing softly past sunlit ridges and tall green pines',
    previewColors: ['#EFF6FF', '#BFDBFE', '#065F46'],
    isDark: false,
  },
  {
    id: 'bt_sunlit_oasis_river',
    nameAr: 'نهر الواحة والنسيم العليل',
    nameEn: 'Sunlit Oasis River',
    descAr: 'نهر عذب في واحة مشرقة بألوان السماوي والأخضر الفاتح مع ظلال النخيل والأشجار',
    descEn: 'Bright sunlit oasis river framed by graceful palms and fresh pastel meadows',
    previewColors: ['#FEFCE8', '#ECFDF5', '#0D9488'],
    isDark: false,
  },
];

const BREATHTAKING_IDS_SET = new Set<string>(
  BREATHTAKING_SHARE_CARD_DESIGNS.map((d) => d.id)
);

export function isBreathtakingShareDesignId(id: string): id is BreathtakingShareDesignId {
  return BREATHTAKING_IDS_SET.has(id);
}

// ============================================================================
// DETERMINISTIC PRNG & SCENE CONFIGURATION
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
  let s = hashString(seedStr) || 987654321;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type BreathtakingTerrainType =
  | 'pine_forest'
  | 'cypress_meadow'
  | 'blossom_forest'
  | 'bamboo_forest'
  | 'calm_sea'
  | 'tropical_sea'
  | 'sandy_cove_sea'
  | 'winding_river'
  | 'forest_river'
  | 'oasis_river';

interface BreathtakingSceneConfig {
  skyStops: [number, string][];
  cloudFill: string;
  cloudHighlight: string;
  cloudOpacity: number;
  sunX: number;
  sunY: number;
  sunR: number;
  sunCoreColor: string;
  sunGlowColor: string;
  sunbeamsAlpha: number;
  birdsCount: number;
  ridgeColors: [string, string, string];
  treePrimary: string;
  treeSecondary: string;
  blossomColor?: string;
  terrainType: BreathtakingTerrainType;
  waterTopColor?: string;
  waterBottomColor?: string;
  foamColor?: string;
  sandColor?: string;
  mistColor: string;
  // Crisp dark-ink typography colors for bright readability
  inkPrimary: string;
  inkAccent: string;
  inkMuted: string;
  badgeBgStops: [string, string, string];
  badgeBorder: string;
}

const BREATHTAKING_CONFIGS: Record<BreathtakingShareDesignId, BreathtakingSceneConfig> = {
  // --- FORESTS ---
  bt_emerald_pine_morning: {
    skyStops: [
      [0, '#F4FBF7'],
      [0.32, '#E2F7EC'],
      [0.64, '#C6F0DA'],
      [0.82, '#DCFCE7'],
      [1, '#A7E8C3'],
    ],
    cloudFill: 'rgba(255, 255, 255, 0.78)',
    cloudHighlight: 'rgba(236, 253, 245, 0.92)',
    cloudOpacity: 0.9,
    sunX: 0.74,
    sunY: 0.66,
    sunR: 0.068,
    sunCoreColor: '#FFFDF4',
    sunGlowColor: 'rgba(254, 243, 199, 0.85)',
    sunbeamsAlpha: 0.24,
    birdsCount: 4,
    ridgeColors: ['#9BD4B8', '#68B490', '#388E67'],
    treePrimary: '#1D6B4A',
    treeSecondary: '#2E855F',
    terrainType: 'pine_forest',
    mistColor: 'rgba(240, 253, 244, 0.78)',
    inkPrimary: '#052E16',
    inkAccent: '#047857',
    inkMuted: '#166534',
    badgeBgStops: ['rgba(255, 255, 255, 0.84)', 'rgba(240, 253, 244, 0.94)', 'rgba(236, 253, 245, 0.86)'],
    badgeBorder: 'rgba(5, 150, 105, 0.38)',
  },
  bt_sunlit_cypress_meadow: {
    skyStops: [
      [0, '#F3FAFF'],
      [0.35, '#DFEFFC'],
      [0.65, '#CBE7F8'],
      [0.84, '#E7F5DC'],
      [1, '#C5E6B8'],
    ],
    cloudFill: 'rgba(255, 255, 255, 0.82)',
    cloudHighlight: 'rgba(240, 249, 255, 0.95)',
    cloudOpacity: 0.88,
    sunX: 0.26,
    sunY: 0.63,
    sunR: 0.064,
    sunCoreColor: '#FFFBEB',
    sunGlowColor: 'rgba(254, 240, 138, 0.7)',
    sunbeamsAlpha: 0.28,
    birdsCount: 5,
    ridgeColors: ['#A9D1BE', '#76B593', '#499164'],
    treePrimary: '#1F6E43',
    treeSecondary: '#358856',
    terrainType: 'cypress_meadow',
    mistColor: 'rgba(240, 253, 250, 0.7)',
    inkPrimary: '#0F2E24',
    inkAccent: '#0F766E',
    inkMuted: '#115E59',
    badgeBgStops: ['rgba(255, 255, 255, 0.86)', 'rgba(240, 249, 255, 0.94)', 'rgba(236, 253, 245, 0.86)'],
    badgeBorder: 'rgba(13, 148, 136, 0.36)',
  },
  bt_spring_blossom_forest: {
    skyStops: [
      [0, '#FFF7F9'],
      [0.34, '#FFEAF0'],
      [0.65, '#FCE7F3'],
      [0.84, '#EAF7E6'],
      [1, '#CFE8C9'],
    ],
    cloudFill: 'rgba(255, 255, 255, 0.84)',
    cloudHighlight: 'rgba(255, 241, 242, 0.92)',
    cloudOpacity: 0.9,
    sunX: 0.5,
    sunY: 0.67,
    sunR: 0.065,
    sunCoreColor: '#FFFDF7',
    sunGlowColor: 'rgba(254, 215, 226, 0.82)',
    sunbeamsAlpha: 0.18,
    birdsCount: 4,
    ridgeColors: ['#C5DFC0', '#96C493', '#609B64'],
    treePrimary: '#3D7847',
    treeSecondary: '#54965C',
    blossomColor: '#F9A8D4',
    terrainType: 'blossom_forest',
    mistColor: 'rgba(255, 245, 247, 0.72)',
    inkPrimary: '#3B0764',
    inkAccent: '#9D174D',
    inkMuted: '#6B21A8',
    badgeBgStops: ['rgba(255, 255, 255, 0.88)', 'rgba(255, 241, 242, 0.95)', 'rgba(253, 242, 248, 0.88)'],
    badgeBorder: 'rgba(219, 39, 119, 0.32)',
  },
  bt_jade_bamboo_grove: {
    skyStops: [
      [0, '#F2FCFA'],
      [0.34, '#DCFAF4'],
      [0.66, '#BCEFE5'],
      [0.85, '#CCF5EB'],
      [1, '#9FE0D0'],
    ],
    cloudFill: 'rgba(255, 255, 255, 0.78)',
    cloudHighlight: 'rgba(240, 253, 250, 0.92)',
    cloudOpacity: 0.85,
    sunX: 0.5,
    sunY: 0.68,
    sunR: 0.072,
    sunCoreColor: '#FFFBEB',
    sunGlowColor: 'rgba(254, 243, 199, 0.72)',
    sunbeamsAlpha: 0.22,
    birdsCount: 3,
    ridgeColors: ['#9CDAD0', '#69BCB0', '#389689'],
    treePrimary: '#0F6A5F',
    treeSecondary: '#208A7C',
    terrainType: 'bamboo_forest',
    mistColor: 'rgba(240, 253, 250, 0.8)',
    inkPrimary: '#042F2E',
    inkAccent: '#0F766E',
    inkMuted: '#115E59',
    badgeBgStops: ['rgba(255, 255, 255, 0.85)', 'rgba(240, 253, 250, 0.95)', 'rgba(204, 251, 241, 0.85)'],
    badgeBorder: 'rgba(15, 118, 110, 0.38)',
  },
  bt_golden_morning_woods: {
    skyStops: [
      [0, '#FFFDF5'],
      [0.34, '#FEF7DF'],
      [0.64, '#FDECC2'],
      [0.84, '#E8F2CF'],
      [1, '#C5DCAC'],
    ],
    cloudFill: 'rgba(255, 255, 255, 0.82)',
    cloudHighlight: 'rgba(255, 251, 235, 0.95)',
    cloudOpacity: 0.86,
    sunX: 0.68,
    sunY: 0.66,
    sunR: 0.074,
    sunCoreColor: '#FFFFFF',
    sunGlowColor: 'rgba(253, 224, 71, 0.62)',
    sunbeamsAlpha: 0.26,
    birdsCount: 4,
    ridgeColors: ['#C7D8A8', '#98B77C', '#678E53'],
    treePrimary: '#3D6B35',
    treeSecondary: '#58894B',
    terrainType: 'cypress_meadow',
    mistColor: 'rgba(255, 251, 235, 0.75)',
    inkPrimary: '#451A03',
    inkAccent: '#B45309',
    inkMuted: '#78350F',
    badgeBgStops: ['rgba(255, 255, 255, 0.86)', 'rgba(255, 251, 235, 0.95)', 'rgba(254, 243, 199, 0.85)'],
    badgeBorder: 'rgba(217, 119, 6, 0.38)',
  },
  bt_alpine_cedar_meadow: {
    skyStops: [
      [0, '#F5F9FF'],
      [0.35, '#E3EEFF'],
      [0.66, '#CBE0FE'],
      [0.85, '#DCF5E6'],
      [1, '#B5E2C8'],
    ],
    cloudFill: 'rgba(255, 255, 255, 0.86)',
    cloudHighlight: 'rgba(239, 246, 255, 0.95)',
    cloudOpacity: 0.92,
    sunX: 0.3,
    sunY: 0.64,
    sunR: 0.06,
    sunCoreColor: '#FFFDF7',
    sunGlowColor: 'rgba(254, 249, 195, 0.72)',
    sunbeamsAlpha: 0.2,
    birdsCount: 5,
    ridgeColors: ['#A9C1E0', '#7DA4CE', '#3B7C6A'],
    treePrimary: '#195E4B',
    treeSecondary: '#2A7A62',
    terrainType: 'pine_forest',
    mistColor: 'rgba(239, 246, 255, 0.72)',
    inkPrimary: '#0F172A',
    inkAccent: '#1D4ED8',
    inkMuted: '#1E40AF',
    badgeBgStops: ['rgba(255, 255, 255, 0.86)', 'rgba(239, 246, 255, 0.94)', 'rgba(219, 234, 254, 0.86)'],
    badgeBorder: 'rgba(37, 99, 235, 0.34)',
  },
  bt_lavender_mist_forest: {
    skyStops: [
      [0, '#FCF8FF'],
      [0.34, '#F3E8FF'],
      [0.64, '#E7D7FE'],
      [0.84, '#E2ECE9'],
      [1, '#BEDCD5'],
    ],
    cloudFill: 'rgba(255, 255, 255, 0.82)',
    cloudHighlight: 'rgba(250, 245, 255, 0.94)',
    cloudOpacity: 0.88,
    sunX: 0.52,
    sunY: 0.68,
    sunR: 0.068,
    sunCoreColor: '#FFFDF9',
    sunGlowColor: 'rgba(243, 232, 255, 0.9)',
    sunbeamsAlpha: 0.16,
    birdsCount: 4,
    ridgeColors: ['#C4B5DF', '#9A8EC4', '#4B7D74'],
    treePrimary: '#285D57',
    treeSecondary: '#3C7A72',
    terrainType: 'pine_forest',
    mistColor: 'rgba(250, 245, 255, 0.76)',
    inkPrimary: '#1E1B4B',
    inkAccent: '#6D28D9',
    inkMuted: '#4C1D95',
    badgeBgStops: ['rgba(255, 255, 255, 0.86)', 'rgba(250, 245, 255, 0.95)', 'rgba(243, 232, 255, 0.86)'],
    badgeBorder: 'rgba(124, 58, 237, 0.34)',
  },

  // --- SEAS ---
  bt_turquoise_tropical_sea: {
    skyStops: [
      [0, '#F3FEFF'],
      [0.35, '#DEF9FD'],
      [0.64, '#BFF3FA'],
      [0.77, '#99EBF5'],
      [1, '#5CD3E2'],
    ],
    cloudFill: 'rgba(255, 255, 255, 0.86)',
    cloudHighlight: 'rgba(236, 254, 255, 0.96)',
    cloudOpacity: 0.9,
    sunX: 0.5,
    sunY: 0.67,
    sunR: 0.065,
    sunCoreColor: '#FFFDF2',
    sunGlowColor: 'rgba(254, 249, 195, 0.8)',
    sunbeamsAlpha: 0.16,
    birdsCount: 5,
    ridgeColors: ['#8CD8DF', '#52B7C4', '#1F8B9C'],
    treePrimary: '#0E7490',
    treeSecondary: '#155E75',
    terrainType: 'tropical_sea',
    waterTopColor: '#7BE0EC',
    waterBottomColor: '#239CB2',
    foamColor: 'rgba(255, 255, 255, 0.72)',
    mistColor: 'rgba(236, 254, 255, 0.6)',
    inkPrimary: '#083344',
    inkAccent: '#0E7490',
    inkMuted: '#155E75',
    badgeBgStops: ['rgba(255, 255, 255, 0.86)', 'rgba(236, 254, 255, 0.95)', 'rgba(207, 250, 254, 0.88)'],
    badgeBorder: 'rgba(8, 145, 178, 0.36)',
  },
  bt_cerulean_morning_ocean: {
    skyStops: [
      [0, '#F4FAFF'],
      [0.34, '#E0F2FE'],
      [0.65, '#BAE6FD'],
      [0.78, '#7DD3FC'],
      [1, '#38BDF8'],
    ],
    cloudFill: 'rgba(255, 255, 255, 0.88)',
    cloudHighlight: 'rgba(240, 249, 255, 0.96)',
    cloudOpacity: 0.92,
    sunX: 0.66,
    sunY: 0.67,
    sunR: 0.06,
    sunCoreColor: '#FFFFFF',
    sunGlowColor: 'rgba(254, 249, 195, 0.8)',
    sunbeamsAlpha: 0.14,
    birdsCount: 6,
    ridgeColors: ['#93C5FD', '#60A5FA', '#0284C7'],
    treePrimary: '#0369A1',
    treeSecondary: '#0C4A6E',
    terrainType: 'calm_sea',
    waterTopColor: '#7DD3FC',
    waterBottomColor: '#0284C7',
    foamColor: 'rgba(255, 255, 255, 0.76)',
    mistColor: 'rgba(240, 249, 255, 0.55)',
    inkPrimary: '#082F49',
    inkAccent: '#0369A1',
    inkMuted: '#075985',
    badgeBgStops: ['rgba(255, 255, 255, 0.88)', 'rgba(240, 249, 255, 0.95)', 'rgba(224, 242, 254, 0.88)'],
    badgeBorder: 'rgba(2, 132, 199, 0.38)',
  },
  bt_pearl_sandy_cove: {
    skyStops: [
      [0, '#FFFEFA'],
      [0.35, '#EFF8FF'],
      [0.64, '#D6F0FA'],
      [0.78, '#9CE8DF'],
      [1, '#F5E6CA'],
    ],
    cloudFill: 'rgba(255, 255, 255, 0.86)',
    cloudHighlight: 'rgba(255, 253, 244, 0.96)',
    cloudOpacity: 0.85,
    sunX: 0.34,
    sunY: 0.66,
    sunR: 0.062,
    sunCoreColor: '#FFFDF4',
    sunGlowColor: 'rgba(253, 230, 138, 0.74)',
    sunbeamsAlpha: 0.18,
    birdsCount: 4,
    ridgeColors: ['#A7DFD7', '#71C7BE', '#349C94'],
    treePrimary: '#0F766E',
    treeSecondary: '#115E59',
    terrainType: 'sandy_cove_sea',
    waterTopColor: '#81E6D9',
    waterBottomColor: '#2C9E95',
    foamColor: 'rgba(255, 255, 255, 0.88)',
    sandColor: '#F3DFC1',
    mistColor: 'rgba(255, 251, 235, 0.6)',
    inkPrimary: '#0F172A',
    inkAccent: '#0F766E',
    inkMuted: '#334155',
    badgeBgStops: ['rgba(255, 255, 255, 0.88)', 'rgba(255, 251, 235, 0.95)', 'rgba(240, 253, 250, 0.88)'],
    badgeBorder: 'rgba(13, 148, 136, 0.34)',
  },
  bt_pastel_coral_sea: {
    skyStops: [
      [0, '#FFF7F8'],
      [0.34, '#FFE7EB'],
      [0.64, '#FEDCE5'],
      [0.78, '#C8E9F7'],
      [1, '#78C2DF'],
    ],
    cloudFill: 'rgba(255, 255, 255, 0.84)',
    cloudHighlight: 'rgba(255, 241, 242, 0.96)',
    cloudOpacity: 0.9,
    sunX: 0.5,
    sunY: 0.69,
    sunR: 0.072,
    sunCoreColor: '#FFFBF7',
    sunGlowColor: 'rgba(253, 186, 116, 0.55)',
    sunbeamsAlpha: 0.14,
    birdsCount: 5,
    ridgeColors: ['#C3D8EA', '#94BBD8', '#528BB3'],
    treePrimary: '#0369A1',
    treeSecondary: '#1E3A8A',
    terrainType: 'calm_sea',
    waterTopColor: '#B5DFEE',
    waterBottomColor: '#5AA6C8',
    foamColor: 'rgba(255, 248, 250, 0.78)',
    mistColor: 'rgba(255, 241, 242, 0.62)',
    inkPrimary: '#3B0A1E',
    inkAccent: '#BE123C',
    inkMuted: '#881337',
    badgeBgStops: ['rgba(255, 255, 255, 0.88)', 'rgba(255, 241, 242, 0.95)', 'rgba(255, 228, 230, 0.88)'],
    badgeBorder: 'rgba(225, 29, 72, 0.32)',
  },
  bt_mint_island_horizon: {
    skyStops: [
      [0, '#F3FEFB'],
      [0.34, '#DDF9F2'],
      [0.64, '#C2F2E6'],
      [0.78, '#93E2D2'],
      [1, '#4ABAA6'],
    ],
    cloudFill: 'rgba(255, 255, 255, 0.85)',
    cloudHighlight: 'rgba(240, 253, 250, 0.95)',
    cloudOpacity: 0.88,
    sunX: 0.72,
    sunY: 0.65,
    sunR: 0.062,
    sunCoreColor: '#FFFDF5',
    sunGlowColor: 'rgba(254, 249, 195, 0.75)',
    sunbeamsAlpha: 0.16,
    birdsCount: 4,
    ridgeColors: ['#95D6C7', '#5DB7A3', '#238673'],
    treePrimary: '#115E59',
    treeSecondary: '#0F766E',
    terrainType: 'tropical_sea',
    waterTopColor: '#8CE2D0',
    waterBottomColor: '#36A38E',
    foamColor: 'rgba(255, 255, 255, 0.76)',
    mistColor: 'rgba(240, 253, 250, 0.65)',
    inkPrimary: '#042F2E',
    inkAccent: '#0F766E',
    inkMuted: '#134E4A',
    badgeBgStops: ['rgba(255, 255, 255, 0.88)', 'rgba(240, 253, 250, 0.95)', 'rgba(204, 251, 241, 0.88)'],
    badgeBorder: 'rgba(13, 148, 136, 0.38)',
  },
  bt_silver_sky_ocean: {
    skyStops: [
      [0, '#F8FBFF'],
      [0.35, '#EAF3FC'],
      [0.65, '#D4E9FA'],
      [0.78, '#B6DCFA'],
      [1, '#6FB5EA'],
    ],
    cloudFill: 'rgba(255, 255, 255, 0.9)',
    cloudHighlight: 'rgba(248, 250, 252, 0.98)',
    cloudOpacity: 0.92,
    sunX: 0.5,
    sunY: 0.66,
    sunR: 0.06,
    sunCoreColor: '#FFFFFF',
    sunGlowColor: 'rgba(255, 255, 255, 0.9)',
    sunbeamsAlpha: 0.14,
    birdsCount: 7,
    ridgeColors: ['#B3CEE8', '#83B0D9', '#4A89C0'],
    treePrimary: '#1E40AF',
    treeSecondary: '#0369A1',
    terrainType: 'calm_sea',
    waterTopColor: '#B5DCFA',
    waterBottomColor: '#559FD9',
    foamColor: 'rgba(255, 255, 255, 0.85)',
    mistColor: 'rgba(248, 250, 252, 0.68)',
    inkPrimary: '#0F172A',
    inkAccent: '#0369A1',
    inkMuted: '#334155',
    badgeBgStops: ['rgba(255, 255, 255, 0.9)', 'rgba(248, 250, 252, 0.96)', 'rgba(224, 242, 254, 0.9)'],
    badgeBorder: 'rgba(59, 130, 246, 0.32)',
  },
  bt_golden_sunbeam_bay: {
    skyStops: [
      [0, '#FFFEFA'],
      [0.34, '#FEF9E7'],
      [0.64, '#E2F3FB'],
      [0.78, '#9BD7F0'],
      [1, '#44A0CC'],
    ],
    cloudFill: 'rgba(255, 255, 255, 0.86)',
    cloudHighlight: 'rgba(255, 251, 235, 0.96)',
    cloudOpacity: 0.88,
    sunX: 0.28,
    sunY: 0.65,
    sunR: 0.068,
    sunCoreColor: '#FFFFFF',
    sunGlowColor: 'rgba(253, 224, 71, 0.68)',
    sunbeamsAlpha: 0.22,
    birdsCount: 5,
    ridgeColors: ['#95C5D6', '#5A9BB5', '#286E8C'],
    treePrimary: '#1E4D5C',
    treeSecondary: '#2E6C7E',
    terrainType: 'sandy_cove_sea',
    waterTopColor: '#8FD0EA',
    waterBottomColor: '#308FB8',
    foamColor: 'rgba(255, 255, 255, 0.82)',
    sandColor: '#F5E1BE',
    mistColor: 'rgba(254, 252, 232, 0.64)',
    inkPrimary: '#0F172A',
    inkAccent: '#B45309',
    inkMuted: '#0369A1',
    badgeBgStops: ['rgba(255, 255, 255, 0.88)', 'rgba(254, 252, 232, 0.95)', 'rgba(224, 242, 254, 0.88)'],
    badgeBorder: 'rgba(217, 119, 6, 0.36)',
  },

  // --- RIVERS ---
  bt_emerald_river_valley: {
    skyStops: [
      [0, '#F5FDF8'],
      [0.34, '#E3F8ED'],
      [0.64, '#CEF2DF'],
      [0.82, '#B6E8C8'],
      [1, '#79C99B'],
    ],
    cloudFill: 'rgba(255, 255, 255, 0.84)',
    cloudHighlight: 'rgba(240, 253, 244, 0.96)',
    cloudOpacity: 0.9,
    sunX: 0.72,
    sunY: 0.64,
    sunR: 0.062,
    sunCoreColor: '#FFFDF5',
    sunGlowColor: 'rgba(254, 243, 199, 0.78)',
    sunbeamsAlpha: 0.18,
    birdsCount: 4,
    ridgeColors: ['#9ED8B8', '#6DC092', '#4AA673'],
    treePrimary: '#166534',
    treeSecondary: '#228B4E',
    terrainType: 'winding_river',
    waterTopColor: '#BAE6FD',
    waterBottomColor: '#38BDF8',
    foamColor: 'rgba(255, 255, 255, 0.8)',
    mistColor: 'rgba(240, 253, 244, 0.7)',
    inkPrimary: '#052E16',
    inkAccent: '#0369A1',
    inkMuted: '#15803D',
    badgeBgStops: ['rgba(255, 255, 255, 0.88)', 'rgba(240, 253, 244, 0.95)', 'rgba(220, 252, 231, 0.88)'],
    badgeBorder: 'rgba(22, 163, 74, 0.36)',
  },
  bt_sky_brook_meadow: {
    skyStops: [
      [0, '#F4FAFF'],
      [0.34, '#E0F1FE'],
      [0.64, '#C8E7FC'],
      [0.82, '#D2F1D5'],
      [1, '#93D49D'],
    ],
    cloudFill: 'rgba(255, 255, 255, 0.88)',
    cloudHighlight: 'rgba(240, 249, 255, 0.98)',
    cloudOpacity: 0.92,
    sunX: 0.3,
    sunY: 0.64,
    sunR: 0.062,
    sunCoreColor: '#FFFFFF',
    sunGlowColor: 'rgba(254, 249, 195, 0.8)',
    sunbeamsAlpha: 0.16,
    birdsCount: 5,
    ridgeColors: ['#A9DAB8', '#7AC491', '#53AC6E'],
    treePrimary: '#15803D',
    treeSecondary: '#22C55E',
    terrainType: 'winding_river',
    waterTopColor: '#93C5FD',
    waterBottomColor: '#2563EB',
    foamColor: 'rgba(255, 255, 255, 0.82)',
    mistColor: 'rgba(240, 249, 255, 0.66)',
    inkPrimary: '#0C4A6E',
    inkAccent: '#0284C7',
    inkMuted: '#15803D',
    badgeBgStops: ['rgba(255, 255, 255, 0.88)', 'rgba(240, 249, 255, 0.95)', 'rgba(219, 234, 254, 0.88)'],
    badgeBorder: 'rgba(2, 132, 199, 0.36)',
  },
  bt_peach_dawn_river: {
    skyStops: [
      [0, '#FFF9F5'],
      [0.34, '#FFEDD5'],
      [0.64, '#FEDCC1'],
      [0.82, '#D7EBE2'],
      [1, '#8FC4B4'],
    ],
    cloudFill: 'rgba(255, 255, 255, 0.84)',
    cloudHighlight: 'rgba(255, 247, 237, 0.95)',
    cloudOpacity: 0.88,
    sunX: 0.5,
    sunY: 0.68,
    sunR: 0.072,
    sunCoreColor: '#FFFDF7',
    sunGlowColor: 'rgba(253, 186, 116, 0.65)',
    sunbeamsAlpha: 0.18,
    birdsCount: 4,
    ridgeColors: ['#B8D4C9', '#8AB7A8', '#5B9687'],
    treePrimary: '#115E59',
    treeSecondary: '#0F766E',
    terrainType: 'forest_river',
    waterTopColor: '#BAE6FD',
    waterBottomColor: '#0284C7',
    foamColor: 'rgba(255, 251, 235, 0.82)',
    mistColor: 'rgba(255, 247, 237, 0.72)',
    inkPrimary: '#431407',
    inkAccent: '#C2410C',
    inkMuted: '#0F766E',
    badgeBgStops: ['rgba(255, 255, 255, 0.88)', 'rgba(255, 247, 237, 0.95)', 'rgba(255, 237, 213, 0.88)'],
    badgeBorder: 'rgba(234, 88, 12, 0.34)',
  },
  bt_lotus_mist_stream: {
    skyStops: [
      [0, '#F3FEFC'],
      [0.34, '#DFFAF5'],
      [0.64, '#C3F4EA'],
      [0.82, '#A7E8DB'],
      [1, '#5FBFAD'],
    ],
    cloudFill: 'rgba(255, 255, 255, 0.84)',
    cloudHighlight: 'rgba(240, 253, 250, 0.96)',
    cloudOpacity: 0.88,
    sunX: 0.5,
    sunY: 0.67,
    sunR: 0.068,
    sunCoreColor: '#FFFDF4',
    sunGlowColor: 'rgba(254, 243, 199, 0.76)',
    sunbeamsAlpha: 0.16,
    birdsCount: 3,
    ridgeColors: ['#9DDAD0', '#6CC1B4', '#399C8E'],
    treePrimary: '#0F766E',
    treeSecondary: '#14B8A6',
    terrainType: 'winding_river',
    waterTopColor: '#99F6E4',
    waterBottomColor: '#0D9488',
    foamColor: 'rgba(255, 255, 255, 0.8)',
    mistColor: 'rgba(240, 253, 250, 0.78)',
    inkPrimary: '#042F2E',
    inkAccent: '#0F766E',
    inkMuted: '#115E59',
    badgeBgStops: ['rgba(255, 255, 255, 0.88)', 'rgba(240, 253, 250, 0.95)', 'rgba(204, 251, 241, 0.88)'],
    badgeBorder: 'rgba(13, 148, 136, 0.38)',
  },
  bt_alpine_stream_pines: {
    skyStops: [
      [0, '#F5F9FF'],
      [0.34, '#E2EEFE'],
      [0.64, '#C8DFFD'],
      [0.82, '#CBEAD9'],
      [1, '#7FC2A4'],
    ],
    cloudFill: 'rgba(255, 255, 255, 0.86)',
    cloudHighlight: 'rgba(239, 246, 255, 0.96)',
    cloudOpacity: 0.9,
    sunX: 0.7,
    sunY: 0.64,
    sunR: 0.06,
    sunCoreColor: '#FFFFFF',
    sunGlowColor: 'rgba(254, 249, 195, 0.74)',
    sunbeamsAlpha: 0.2,
    birdsCount: 5,
    ridgeColors: ['#ABC3E0', '#7FA5CE', '#448B73'],
    treePrimary: '#065F46',
    treeSecondary: '#047857',
    terrainType: 'forest_river',
    waterTopColor: '#A5F3FC',
    waterBottomColor: '#0284C7',
    foamColor: 'rgba(255, 255, 255, 0.85)',
    mistColor: 'rgba(239, 246, 255, 0.72)',
    inkPrimary: '#0F172A',
    inkAccent: '#047857',
    inkMuted: '#1E40AF',
    badgeBgStops: ['rgba(255, 255, 255, 0.88)', 'rgba(239, 246, 255, 0.95)', 'rgba(224, 242, 254, 0.88)'],
    badgeBorder: 'rgba(4, 120, 87, 0.36)',
  },
  bt_sunlit_oasis_river: {
    skyStops: [
      [0, '#FFFEFA'],
      [0.34, '#FEF8E4'],
      [0.64, '#E1F5EB'],
      [0.82, '#CBEEDB'],
      [1, '#7FC8A5'],
    ],
    cloudFill: 'rgba(255, 255, 255, 0.84)',
    cloudHighlight: 'rgba(255, 251, 235, 0.96)',
    cloudOpacity: 0.86,
    sunX: 0.3,
    sunY: 0.65,
    sunR: 0.066,
    sunCoreColor: '#FFFFFF',
    sunGlowColor: 'rgba(253, 224, 71, 0.68)',
    sunbeamsAlpha: 0.2,
    birdsCount: 4,
    ridgeColors: ['#B5D8C1', '#83BC9B', '#4E9A74'],
    treePrimary: '#14532D',
    treeSecondary: '#166534',
    terrainType: 'oasis_river',
    waterTopColor: '#99F6E4',
    waterBottomColor: '#0284C7',
    foamColor: 'rgba(255, 255, 255, 0.82)',
    mistColor: 'rgba(254, 252, 232, 0.68)',
    inkPrimary: '#052E16',
    inkAccent: '#0F766E',
    inkMuted: '#166534',
    badgeBgStops: ['rgba(255, 255, 255, 0.88)', 'rgba(254, 252, 232, 0.95)', 'rgba(236, 253, 245, 0.88)'],
    badgeBorder: 'rgba(21, 128, 61, 0.36)',
  },
};

export function getBreathtakingDesignTypographyTheme(
  designId: BreathtakingShareDesignId
): DesignTypographyTheme {
  const cfg =
    BREATHTAKING_CONFIGS[designId] || BREATHTAKING_CONFIGS.bt_emerald_pine_morning;
  return {
    bismillahColor: cfg.inkAccent,
    bismillahShadow: 'rgba(255, 255, 255, 0.72)',
    badgeBgStops: cfg.badgeBgStops,
    badgeBorder: cfg.badgeBorder,
    badgeInnerLine: 'rgba(255, 255, 255, 0.75)',
    badgeStarColor: cfg.inkAccent,
    badgeTextColor: cfg.inkPrimary,
    titleColor: cfg.inkAccent,
    titleShadow: 'rgba(255, 255, 255, 0.7)',
    bodyColor: cfg.inkPrimary,
    highlightColor: cfg.inkAccent,
    highlightShadow: 'rgba(255, 255, 255, 0.65)',
    bulletColor: cfg.inkMuted,
    bodyShadow: 'rgba(255, 255, 255, 0.68)',
    sourceDividerColor: cfg.badgeBorder,
    sourceColor: cfg.inkMuted,
    footerLineColor: cfg.badgeBorder,
    footerStarFill: cfg.inkAccent,
    footerStarStroke: '#FFFFFF',
    brandColor: cfg.inkPrimary,
    brandShadow: 'rgba(255, 255, 255, 0.8)',
    subtitleColor: cfg.inkMuted,
  };
}

// ============================================================================
// LIGHT-PALETTE DAYLIGHT VECTOR ILLUSTRATION PAINTERS
// ============================================================================

function drawSoftDaylightCloud(
  ctx: CanvasRenderingContext2D,
  width: number,
  yCenter: number,
  thickness: number,
  fillTop: string,
  fillHighlight: string,
  rand: () => number
) {
  ctx.save();
  const xStart = -width * 0.08 + rand() * width * 0.34;
  const xEnd = xStart + width * (0.42 + rand() * 0.44);
  const yShift1 = (rand() - 0.5) * thickness * 0.7;
  const yShift2 = (rand() - 0.5) * thickness * 0.7;
  const midX = (xStart + xEnd) * 0.5;

  const grad = ctx.createLinearGradient(0, yCenter - thickness, 0, yCenter + thickness);
  grad.addColorStop(0, fillHighlight);
  grad.addColorStop(1, fillTop);
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(xStart, yCenter + yShift1);
  ctx.bezierCurveTo(
    xStart + (xEnd - xStart) * 0.24,
    yCenter - thickness * (0.9 + rand() * 0.55),
    midX + (rand() - 0.5) * width * 0.12,
    yCenter - thickness * (0.45 + rand() * 0.45),
    xEnd,
    yCenter + yShift2
  );
  ctx.bezierCurveTo(
    xStart + (xEnd - xStart) * 0.68,
    yCenter + thickness * (0.65 + rand() * 0.4),
    xStart + (xEnd - xStart) * 0.32,
    yCenter + thickness * 0.35,
    xStart,
    yCenter + yShift1
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawDistantBirds(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  count: number,
  color: string,
  rand: () => number
) {
  if (count <= 0) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  const baseX = width * (0.28 + rand() * 0.44);
  const baseY = height * (0.46 + rand() * 0.14);

  for (let i = 0; i < count; i++) {
    const bx = baseX + (i - count / 2) * (width * 0.045) + (rand() - 0.5) * width * 0.02;
    const by = baseY + Math.abs(i - count / 2) * (height * 0.012) + (rand() - 0.5) * height * 0.02;
    const span = width * (0.014 + rand() * 0.01);
    ctx.globalAlpha = 0.28 + rand() * 0.22;
    ctx.lineWidth = Math.max(1.2, (width / 1080) * 2.2);
    ctx.beginPath();
    ctx.moveTo(bx - span, by + span * 0.22);
    ctx.quadraticCurveTo(bx - span * 0.45, by - span * 0.35, bx, by);
    ctx.quadraticCurveTo(bx + span * 0.45, by - span * 0.35, bx + span, by + span * 0.22);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLayeredHillPath(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  baseYFrac: number,
  ampFrac: number,
  peaks: number,
  fillStyle: string | CanvasGradient,
  rand: () => number,
  smooth = true
) {
  const baseY = height * baseYFrac;
  const amp = height * ampFrac;
  ctx.save();
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, baseY + (rand() - 0.5) * amp * 0.4);

  const step = width / peaks;
  let prevX = 0;
  let prevY = baseY + (rand() - 0.5) * amp * 0.4;

  for (let i = 1; i <= peaks; i++) {
    const nextX = i * step;
    const wave = smooth
      ? Math.sin(i * 1.35 + rand() * 0.7) * amp * 0.55
      : ((i % 2 === 0 ? -1 : 0.42) * (0.45 + rand() * 0.6)) * amp;
    const nextY = baseY + wave;
    if (smooth) {
      ctx.bezierCurveTo(
        prevX + step * 0.48,
        prevY,
        nextX - step * 0.48,
        nextY,
        nextX,
        nextY
      );
    } else {
      const midX = (prevX + nextX) * 0.5;
      const midY = (prevY + nextY) * 0.5 + (rand() - 0.5) * amp * 0.35;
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

function drawVectorPineTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  treeH: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  const trunkW = treeH * 0.042;
  ctx.fillRect(x - trunkW * 0.5, baseY - treeH * 0.78, trunkW, treeH * 0.8);

  const tiers = [
    { y: 0.94, w: 0.14 },
    { y: 0.76, w: 0.24 },
    { y: 0.57, w: 0.34 },
    { y: 0.38, w: 0.42 },
    { y: 0.21, w: 0.32 },
  ];
  for (const tier of tiers) {
    const ty = baseY - treeH * tier.y;
    const hw = treeH * tier.w * 0.55;
    ctx.beginPath();
    ctx.moveTo(x, ty - treeH * 0.11);
    ctx.quadraticCurveTo(x + hw * 0.7, ty + treeH * 0.02, x + hw, ty + treeH * 0.07);
    ctx.quadraticCurveTo(x, ty + treeH * 0.03, x - hw, ty + treeH * 0.07);
    ctx.quadraticCurveTo(x - hw * 0.7, ty + treeH * 0.02, x, ty - treeH * 0.11);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawBroadleafTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  treeH: number,
  foliageColor: string,
  blossomColor?: string
) {
  ctx.save();
  ctx.fillStyle = foliageColor;
  const trunkW = Math.max(2, treeH * 0.048);
  ctx.fillRect(x - trunkW * 0.5, baseY - treeH * 0.55, trunkW, treeH * 0.58);

  // Soft overlapping canopy puffs
  const puffs: [number, number, number][] = [
    [0, -0.72, 0.27],
    [-0.18, -0.62, 0.21],
    [0.18, -0.63, 0.21],
    [-0.1, -0.82, 0.18],
    [0.11, -0.8, 0.17],
  ];
  for (const [ox, oy, r] of puffs) {
    ctx.beginPath();
    ctx.arc(x + treeH * ox, baseY + treeH * oy, treeH * r, 0, Math.PI * 2);
    ctx.fill();
  }

  if (blossomColor) {
    ctx.fillStyle = blossomColor;
    ctx.globalAlpha = 0.75;
    for (const [ox, oy, r] of [
      [-0.14, -0.76, 0.09],
      [0.14, -0.7, 0.085],
      [0, -0.86, 0.08],
      [-0.22, -0.6, 0.07],
    ]) {
      ctx.beginPath();
      ctx.arc(x + treeH * ox, baseY + treeH * oy, treeH * r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBambooCluster(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  stalkH: number,
  color: string,
  lean: number
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  const segments = 5;
  const segH = stalkH / segments;
  const topX = x + lean * stalkH;

  for (let i = 0; i < segments; i++) {
    const t0 = i / segments;
    const t1 = (i + 0.92) / segments;
    const x0 = x + (topX - x) * t0;
    const y0 = baseY - i * segH;
    const x1 = x + (topX - x) * t1;
    const y1 = baseY - (i + 0.92) * segH;

    ctx.lineWidth = Math.max(2, stalkH * 0.022 * (1 - t0 * 0.45));
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    // Bamboo leaves on upper segments
    if (i >= 2) {
      const dir = i % 2 === 0 ? 1 : -1;
      for (let l = 0; l < 2; l++) {
        ctx.save();
        ctx.translate(x1, y1);
        ctx.rotate(dir * (0.45 + l * 0.35));
        ctx.beginPath();
        ctx.ellipse(dir * stalkH * 0.055, 0, stalkH * 0.055, stalkH * 0.012, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }
  ctx.restore();
}

function drawCoastalPalmTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  treeH: number,
  color: string,
  leanDir: 1 | -1
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, treeH * 0.045);
  ctx.lineCap = 'round';

  const topX = x + leanDir * treeH * 0.16;
  const topY = baseY - treeH * 0.88;
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.quadraticCurveTo(x + leanDir * treeH * 0.04, baseY - treeH * 0.48, topX, topY);
  ctx.stroke();

  const frondAngles = [-2.5, -1.9, -1.2, -0.45, 0.25, 0.95];
  for (const ang of frondAngles) {
    ctx.beginPath();
    ctx.ellipse(
      topX + Math.cos(ang) * treeH * 0.16,
      topY + Math.sin(ang) * treeH * 0.11 + treeH * 0.02,
      treeH * 0.19,
      treeH * 0.028,
      ang * 0.65,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.restore();
}

function drawSeaWavesAndFoam(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  waterTop: string,
  waterBottom: string,
  foamColor: string,
  sunX: number,
  sunR: number,
  rand: () => number
) {
  const waterGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  waterGrad.addColorStop(0, waterTop);
  waterGrad.addColorStop(1, waterBottom);
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, horizonY, width, height - horizonY);

  // Soft sunlit shimmer path on water
  const refGlow = ctx.createRadialGradient(
    sunX,
    horizonY + height * 0.05,
    4,
    sunX,
    horizonY + height * 0.08,
    width * 0.28
  );
  refGlow.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
  refGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = refGlow;
  ctx.fillRect(0, horizonY, width, height - horizonY);

  ctx.save();
  for (let i = 0; i < 18; i++) {
    const t = i / 17;
    const ry = horizonY + 4 + t * (height - horizonY) * 0.9;
    const rw = sunR * (2.2 - t * 1.1) * (0.55 + rand() * 0.65);
    const rh = Math.max(1.5, (height / 1920) * (3 + t * 2));
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = (1 - t * 0.5) * 0.55;
    ctx.fillRect(sunX - rw / 2 + (rand() - 0.5) * 14, ry, rw, rh);
  }
  ctx.restore();

  // Stylized gentle horizontal wave crest arcs
  ctx.save();
  ctx.strokeStyle = foamColor;
  const rows = 7;
  for (let r = 0; r < rows; r++) {
    const t = (r + 1) / (rows + 1);
    const wy = horizonY + t * (height - horizonY) * 0.92;
    ctx.lineWidth = Math.max(1.4, (height / 1920) * (2.2 + t * 2.8));
    ctx.globalAlpha = 0.38 + t * 0.34;

    const segs = 3 + (r % 2);
    for (let s = 0; s < segs; s++) {
      const x0 = width * (s / segs + rand() * 0.08);
      const len = width * (0.16 + rand() * 0.14);
      ctx.beginPath();
      ctx.moveTo(x0, wy);
      ctx.quadraticCurveTo(x0 + len * 0.5, wy - (height / 1920) * (5 + t * 6), x0 + len, wy);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawBreathtakingBackdropAndFrame(
  ctx: CanvasRenderingContext2D,
  designId: ShareDesignId,
  width: number,
  height: number,
  _outerMargin: number,
  _innerMargin: number
): boolean {
  if (!isBreathtakingShareDesignId(designId)) return false;
  const cfg =
    BREATHTAKING_CONFIGS[designId] || BREATHTAKING_CONFIGS.bt_emerald_pine_morning;
  const rand = createPrng(designId);

  // 1. Airy Light Multi-Stop Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  for (const [stop, color] of cfg.skyStops) {
    skyGrad.addColorStop(stop, color);
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Soft Sun Halo & Morning Sunbeams
  const sunX = width * cfg.sunX;
  const sunY = height * cfg.sunY;
  const sunR = width * cfg.sunR;

  const haloR = sunR * 4.8;
  const haloGrad = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, haloR);
  haloGrad.addColorStop(0, cfg.sunGlowColor);
  haloGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.25)');
  haloGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, haloR, 0, Math.PI * 2);
  ctx.fill();

  if (cfg.sunbeamsAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = cfg.sunbeamsAlpha;
    for (let i = 0; i < 4; i++) {
      const ang = -0.35 + i * 0.24;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(sunX, sunY);
      ctx.lineTo(sunX + Math.sin(ang - 0.08) * width * 0.9, sunY + Math.cos(ang - 0.08) * height * 0.55);
      ctx.lineTo(sunX + Math.sin(ang + 0.08) * width * 0.9, sunY + Math.cos(ang + 0.08) * height * 0.55);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Soft White Daylight Clouds
  ctx.save();
  ctx.globalAlpha = cfg.cloudOpacity;
  for (let i = 0; i < 6; i++) {
    const cy = height * (0.1 + i * 0.088 + rand() * 0.035);
    const th = height * (0.022 + rand() * 0.025);
    drawSoftDaylightCloud(ctx, width, cy, th, cfg.cloudFill, cfg.cloudHighlight, rand);
  }
  ctx.restore();

  // 4. Luminous Morning Sun Disc
  const discGrad = ctx.createRadialGradient(
    sunX - sunR * 0.15,
    sunY - sunR * 0.15,
    sunR * 0.05,
    sunX,
    sunY,
    sunR
  );
  discGrad.addColorStop(0, cfg.sunCoreColor);
  discGrad.addColorStop(0.75, cfg.sunCoreColor);
  discGrad.addColorStop(1, cfg.sunGlowColor);
  ctx.fillStyle = discGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();

  // Subtle soaring birds in open sky
  drawDistantBirds(ctx, width, height, cfg.birdsCount, cfg.inkMuted, rand);

  // 5. Terrain Painting (Forests / Seas / Rivers)
  const [farRidge, midRidge, nearRidge] = cfg.ridgeColors;
  const horizonY = height * 0.76;

  if (cfg.terrainType === 'pine_forest') {
    drawLayeredHillPath(ctx, width, height, 0.71, 0.055, 6, farRidge, rand, false);
    // Soft morning valley mist
    const mistGrad = ctx.createLinearGradient(0, height * 0.69, 0, height * 0.85);
    mistGrad.addColorStop(0, 'rgba(255,255,255,0)');
    mistGrad.addColorStop(0.5, cfg.mistColor);
    mistGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, height * 0.69, width, height * 0.16);

    drawLayeredHillPath(ctx, width, height, 0.78, 0.045, 5, midRidge, rand, true);
    drawLayeredHillPath(ctx, width, height, 0.87, 0.036, 4, nearRidge, rand, true);

    // Midground soft pines
    const midPines = [0.08, 0.18, 0.31, 0.69, 0.82, 0.93];
    for (const px of midPines) {
      drawVectorPineTree(
        ctx,
        width * px,
        height * (0.88 + rand() * 0.03),
        height * (0.1 + rand() * 0.045),
        cfg.treeSecondary
      );
    }
    // Foreground rich evergreen pines framing edges
    const frontPines = [0.05, 0.14, 0.24, 0.76, 0.86, 0.96];
    for (const px of frontPines) {
      drawVectorPineTree(
        ctx,
        width * px,
        height * (0.97 + rand() * 0.03),
        height * (0.145 + rand() * 0.055),
        cfg.treePrimary
      );
    }
  } else if (cfg.terrainType === 'cypress_meadow' || cfg.terrainType === 'blossom_forest') {
    drawLayeredHillPath(ctx, width, height, 0.72, 0.048, 5, farRidge, rand, true);
    const mistGrad = ctx.createLinearGradient(0, height * 0.71, 0, height * 0.86);
    mistGrad.addColorStop(0, 'rgba(255,255,255,0)');
    mistGrad.addColorStop(0.5, cfg.mistColor);
    mistGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, height * 0.71, width, height * 0.15);

    drawLayeredHillPath(ctx, width, height, 0.8, 0.04, 4, midRidge, rand, true);
    drawLayeredHillPath(ctx, width, height, 0.89, 0.035, 3, nearRidge, rand, true);

    const trees = [
      { x: 0.08, y: 0.94, h: 0.15, c: cfg.treePrimary },
      { x: 0.21, y: 0.92, h: 0.125, c: cfg.treeSecondary },
      { x: 0.34, y: 0.95, h: 0.095, c: cfg.treeSecondary },
      { x: 0.67, y: 0.95, h: 0.1, c: cfg.treeSecondary },
      { x: 0.79, y: 0.92, h: 0.135, c: cfg.treePrimary },
      { x: 0.92, y: 0.95, h: 0.16, c: cfg.treePrimary },
    ];
    for (const t of trees) {
      drawBroadleafTree(ctx, width * t.x, height * t.y, height * t.h, t.c, cfg.blossomColor);
    }
  } else if (cfg.terrainType === 'bamboo_forest') {
    drawLayeredHillPath(ctx, width, height, 0.73, 0.045, 5, farRidge, rand, true);
    const mistGrad = ctx.createLinearGradient(0, height * 0.72, 0, height * 0.88);
    mistGrad.addColorStop(0, 'rgba(255,255,255,0)');
    mistGrad.addColorStop(0.5, cfg.mistColor);
    mistGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, height * 0.72, width, height * 0.16);

    drawLayeredHillPath(ctx, width, height, 0.82, 0.038, 4, midRidge, rand, true);
    drawLayeredHillPath(ctx, width, height, 0.91, 0.03, 3, nearRidge, rand, true);

    const stalks = [
      { x: 0.06, h: 0.27, c: cfg.treePrimary, lean: 0.04 },
      { x: 0.12, h: 0.23, c: cfg.treeSecondary, lean: -0.02 },
      { x: 0.18, h: 0.19, c: cfg.treePrimary, lean: 0.03 },
      { x: 0.82, h: 0.2, c: cfg.treeSecondary, lean: -0.04 },
      { x: 0.88, h: 0.25, c: cfg.treePrimary, lean: 0.02 },
      { x: 0.94, h: 0.28, c: cfg.treePrimary, lean: -0.03 },
    ];
    for (const s of stalks) {
      drawBambooCluster(ctx, width * s.x, height, height * s.h, s.c, s.lean);
    }
  } else if (
    cfg.terrainType === 'calm_sea' ||
    cfg.terrainType === 'tropical_sea' ||
    cfg.terrainType === 'sandy_cove_sea'
  ) {
    // Soft distant island silhouettes
    drawLayeredHillPath(ctx, width, height, 0.745, 0.032, 4, farRidge, rand, true);

    drawSeaWavesAndFoam(
      ctx,
      width,
      height,
      horizonY,
      cfg.waterTopColor || midRidge,
      cfg.waterBottomColor || nearRidge,
      cfg.foamColor || 'rgba(255,255,255,0.78)',
      sunX,
      sunR,
      rand
    );

    if (cfg.terrainType === 'sandy_cove_sea' && cfg.sandColor) {
      // Sweeping pearl-sand cove at bottom
      ctx.save();
      ctx.fillStyle = cfg.sandColor;
      ctx.beginPath();
      ctx.moveTo(0, height * 0.91);
      ctx.quadraticCurveTo(width * 0.45, height * 0.88, width, height * 0.94);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // White shoreline surf edge
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = Math.max(2, (height / 1920) * 6);
      ctx.beginPath();
      ctx.moveTo(0, height * 0.91);
      ctx.quadraticCurveTo(width * 0.45, height * 0.88, width, height * 0.94);
      ctx.stroke();
      ctx.restore();
    }

    if (cfg.terrainType === 'tropical_sea') {
      // Gentle coastal headland + palm silhouettes on corners
      ctx.fillStyle = nearRidge;
      ctx.beginPath();
      ctx.moveTo(0, height * 0.89);
      ctx.quadraticCurveTo(width * 0.16, height * 0.91, width * 0.28, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      drawCoastalPalmTree(ctx, width * 0.07, height * 0.95, height * 0.16, cfg.treePrimary, 1);
      drawCoastalPalmTree(ctx, width * 0.91, height * 0.97, height * 0.135, cfg.treeSecondary, -1);
    }
  } else {
    // winding_river | forest_river | oasis_river
    drawLayeredHillPath(ctx, width, height, 0.72, 0.048, 6, farRidge, rand, true);
    drawLayeredHillPath(ctx, width, height, 0.77, 0.036, 5, midRidge, rand, true);

    // Lush sunlit meadow floor
    const groundGrad = ctx.createLinearGradient(0, horizonY, 0, height);
    groundGrad.addColorStop(0, midRidge);
    groundGrad.addColorStop(1, nearRidge);
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, horizonY, width, height - horizonY);

    // Winding luminous sky-reflecting river
    const riverGrad = ctx.createLinearGradient(0, horizonY, 0, height);
    riverGrad.addColorStop(0, cfg.waterTopColor || '#BAE6FD');
    riverGrad.addColorStop(1, cfg.waterBottomColor || '#0284C7');
    ctx.fillStyle = riverGrad;
    ctx.beginPath();
    ctx.moveTo(width * 0.47, horizonY);
    ctx.bezierCurveTo(width * 0.34, height * 0.83, width * 0.7, height * 0.89, width * 0.36, height);
    ctx.lineTo(width * 0.65, height);
    ctx.bezierCurveTo(width * 0.86, height * 0.89, width * 0.47, height * 0.83, width * 0.54, horizonY);
    ctx.closePath();
    ctx.fill();

    // Riverbank sunlit highlight edge
    ctx.save();
    ctx.strokeStyle = cfg.foamColor || 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = Math.max(1.5, (height / 1920) * 3.5);
    ctx.beginPath();
    ctx.moveTo(width * 0.47, horizonY);
    ctx.bezierCurveTo(width * 0.34, height * 0.83, width * 0.7, height * 0.89, width * 0.36, height);
    ctx.stroke();
    ctx.restore();

    if (cfg.terrainType === 'forest_river') {
      drawVectorPineTree(ctx, width * 0.1, height * 0.94, height * 0.145, cfg.treePrimary);
      drawVectorPineTree(ctx, width * 0.21, height * 0.9, height * 0.105, cfg.treeSecondary);
      drawVectorPineTree(ctx, width * 0.81, height * 0.9, height * 0.11, cfg.treeSecondary);
      drawVectorPineTree(ctx, width * 0.91, height * 0.95, height * 0.15, cfg.treePrimary);
    } else if (cfg.terrainType === 'oasis_river') {
      drawCoastalPalmTree(ctx, width * 0.12, height * 0.93, height * 0.155, cfg.treePrimary, 1);
      drawCoastalPalmTree(ctx, width * 0.88, height * 0.93, height * 0.15, cfg.treeSecondary, -1);
    } else {
      drawBroadleafTree(ctx, width * 0.11, height * 0.94, height * 0.12, cfg.treePrimary);
      drawBroadleafTree(ctx, width * 0.89, height * 0.93, height * 0.125, cfg.treeSecondary);
    }
  }

  // 6. Gentle Bright Airy Veil in upper/mid text zone for crisp dark-ink legibility
  const veilGrad = ctx.createLinearGradient(0, 0, 0, height);
  veilGrad.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
  veilGrad.addColorStop(0.42, 'rgba(255, 255, 255, 0.16)');
  veilGrad.addColorStop(0.7, 'rgba(255, 255, 255, 0)');
  veilGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = veilGrad;
  ctx.fillRect(0, 0, width, height);

  return true;
}

const breathtakingThumbCache = new Map<string, string>();

export function renderBreathtakingBackdropThumbDataUrl(
  designId: ShareDesignId,
  size = 220
): string {
  if (!isBreathtakingShareDesignId(designId)) return '';
  const key = `${designId}_${size}`;
  const cached = breathtakingThumbCache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  drawBreathtakingBackdropAndFrame(ctx, designId, size, size, 0, 0);

  const url = canvas.toDataURL('image/jpeg', 0.88);
  breathtakingThumbCache.set(key, url);
  return url;
}
