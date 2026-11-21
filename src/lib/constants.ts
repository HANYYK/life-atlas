import {
  CoreCategoryKey,
  CustomCategory,
  InspirationDifficulty,
  WishPriority,
  WishStatus,
  AtlasTheme,
} from "@/types/atlas";

/** 七大核心分类元数据配置 */
export interface CategoryMeta {
  key: CoreCategoryKey;
  name: string;
  englishLabel: string;
  subtitle: string;
  /** 用于兴趣地图与封面回退的低饱和编辑部色值 */
  colorHex: string;
  /** 跨界探索时优先推荐的“远距但富有启发”的领域 */
  crossPollinationCategories: CoreCategoryKey[];
}

export const CORE_CATEGORIES: CategoryMeta[] = [
  {
    key: "explore-world",
    name: "探索世界",
    englishLabel: "GEOGRAPHY & HORIZONS",
    subtitle: "旅行、城市肌理、荒野自然与异域文化",
    colorHex: "#355245",
    crossPollinationCategories: ["know-yourself", "create-work"],
  },
  {
    key: "experience-life",
    name: "体验生活",
    englishLabel: "SENSORY & CRAFT",
    subtitle: "手作兴趣、身体律动、艺术现场与日常新意",
    colorHex: "#6E5A44",
    crossPollinationCategories: ["challenge-breakthrough", "life-freedom"],
  },
  {
    key: "know-yourself",
    name: "认识自己",
    englishLabel: "INNER COMPASS",
    subtitle: "知识脉络、新技能、独处哲思与内在成长",
    colorHex: "#495C6B",
    crossPollinationCategories: ["experience-life", "relationships"],
  },
  {
    key: "create-work",
    name: "创造与事业",
    englishLabel: "MAKING & VOCATION",
    subtitle: "独立创作、个人作品、职业实验与真实建造",
    colorHex: "#5B4E43",
    crossPollinationCategories: ["relationships", "explore-world"],
  },
  {
    key: "relationships",
    name: "人与关系",
    englishLabel: "BONDS & DIALOGUE",
    subtitle: "家人记忆、挚友同行、深度倾听与温柔陪伴",
    colorHex: "#7A5448",
    crossPollinationCategories: ["life-freedom", "know-yourself"],
  },
  {
    key: "challenge-breakthrough",
    name: "挑战与突破",
    englishLabel: "BEYOND COMFORT",
    subtitle: "尝试畏惧之事、跨越边界与重建勇气",
    colorHex: "#3E4E50",
    crossPollinationCategories: ["experience-life", "relationships"],
  },
  {
    key: "life-freedom",
    name: "生活与自由",
    englishLabel: "AUTONOMY & RHYTHM",
    subtitle: "理想栖居、时间主权、留白节律与生活方式实验",
    colorHex: "#4F6254",
    crossPollinationCategories: ["create-work", "challenge-breakthrough"],
  },
];

export const CORE_CATEGORY_MAP: Record<CoreCategoryKey, CategoryMeta> =
  CORE_CATEGORIES.reduce((acc, item) => {
    acc[item.key] = item;
    return acc;
  }, {} as Record<CoreCategoryKey, CategoryMeta>);

/** 获取任意分类（含用户自定义分类）的展示名称 */
export function resolveCategoryName(
  categoryKey: string,
  customCategories: CustomCategory[] = []
): string {
  if (categoryKey in CORE_CATEGORY_MAP) {
    return CORE_CATEGORY_MAP[categoryKey as CoreCategoryKey].name;
  }
  const found = customCategories.find((c) => c.id === categoryKey);
  return found ? found.name : "私人分类";
}

/** 六种愿望状态的编辑部定义与温和文案 */
export interface WishStatusMeta {
  key: WishStatus;
  label: string;
  englishCode: string;
  gentleHint: string;
  badgeClass: string;
  dotColor: string;
}

export const WISH_STATUS_LIST: WishStatusMeta[] = [
  {
    key: "saved",
    label: "收藏中",
    englishCode: "COLLECTED",
    gentleHint: "安静躺着的心动种子，不必急于立刻出发。",
    badgeClass: "bg-subtle text-ink-secondary border-hairline",
    dotColor: "#8A847A",
  },
  {
    key: "preparing",
    label: "准备中",
    englishCode: "PREPARING",
    gentleHint: "正在收集线索、时间或勇气，慢慢靠近它。",
    badgeClass: "bg-accent-slate-soft text-accent-slate border-accent-slate/25",
    dotColor: "#4B5E6D",
  },
  {
    key: "in_progress",
    label: "进行中",
    englishCode: "UNFOLDING",
    gentleHint: "正身处这段体验之中，请尽情感受过程。",
    badgeClass: "bg-accent-ochre-soft text-accent-ochre border-accent-ochre/25",
    dotColor: "#8C6B48",
  },
  {
    key: "experienced",
    label: "已经历",
    englishCode: "LIVED",
    gentleHint: "它已化作你真实生命肌理的一部分。",
    badgeClass: "bg-accent-moss-soft text-accent-moss border-accent-moss/25",
    dotColor: "#2B4236",
  },
  {
    key: "paused",
    label: "暂时搁置",
    englishCode: "RESTING",
    gentleHint: "当下或许不是最合适的季节，先为它留一个位置。",
    badgeClass: "bg-subtle/70 text-ink-muted border-hairline",
    dotColor: "#A09A90",
  },
  {
    key: "released",
    label: "已不再向往",
    englishCode: "RELEASED",
    gentleHint: "承认心意的变化不是半途而废，而是更清楚自己是谁。",
    badgeClass: "bg-transparent text-ink-muted border-dashed border-hairline",
    dotColor: "#B8B2A8",
  },
];

export const WISH_STATUS_MAP: Record<WishStatus, WishStatusMeta> =
  WISH_STATUS_LIST.reduce((acc, item) => {
    acc[item.key] = item;
    return acc;
  }, {} as Record<WishStatus, WishStatusMeta>);

/** 心意优先级元数据 */
export const WISH_PRIORITY_LIST: {
  key: WishPriority;
  label: string;
  desc: string;
}[] = [
  { key: "gentle", label: "随缘淡然", desc: "若机缘巧合便去体验" },
  { key: "warm", label: "心向往之", desc: "时常浮上心头的期待" },
  { key: "essential", label: "此生必赴", desc: "不愿错过的重要人生拼图" },
];

export const WISH_PRIORITY_MAP: Record<
  WishPriority,
  { key: WishPriority; label: string; desc: string }
> = WISH_PRIORITY_LIST.reduce((acc, item) => {
  acc[item.key] = item;
  return acc;
}, {} as Record<WishPriority, { key: WishPriority; label: string; desc: string }>);

/** 难度参考筛选列表 */
export const DIFFICULTY_LEVELS: InspirationDifficulty[] = [
  "轻松尝试",
  "需要准备",
  "深度投入",
  "长期探索",
];

/** 编辑部主题配置 */
export const ATLAS_THEMES: {
  key: AtlasTheme;
  name: string;
  subtitle: string;
  previewBg: string;
  previewSurface: string;
  previewInk: string;
  previewAccent: string;
}[] = [
  {
    key: "warm-paper",
    name: "暖白纸本",
    subtitle: "默认 · 温润棉浆纸与深松林绿装帧",
    previewBg: "#F6F3EC",
    previewSurface: "#FCFBF8",
    previewInk: "#1C1B18",
    previewAccent: "#2B4236",
  },
  {
    key: "ivory-archive",
    name: "经典象牙",
    subtitle: "清朗画廊白纸与雾霭灰蓝索引",
    previewBg: "#FAF9F6",
    previewSurface: "#FFFFFF",
    previewInk: "#181816",
    previewAccent: "#3D5263",
  },
  {
    key: "night-ink",
    name: "夜读深墨",
    subtitle: "深夜静谧书房与微光苔绿字迹",
    previewBg: "#151513",
    previewSurface: "#1F1E1B",
    previewInk: "#ECE8DF",
    previewAccent: "#86A895",
  },
];

/** 编辑部精选摄影封面预设（供创建愿望或经历时快速选用） */
export const EDITORIAL_COVER_PRESETS: {
  id: string;
  label: string;
  url: string;
}[] = [
  {
    id: "preset-train",
    label: "晨雾慢火车",
    url: "https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "preset-forest",
    label: "松林深处",
    url: "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "preset-sea",
    label: "冬日海岸线",
    url: "https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "preset-ceramic",
    label: "手作陶艺器皿",
    url: "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "preset-notebook",
    label: "纸笔与午后光影",
    url: "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "preset-stars",
    label: "暗夜银河旷野",
    url: "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "preset-film",
    label: "胶片暗房与街角",
    url: "https://images.unsplash.com/photo-1495745966610-2a67f2297e5e?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "preset-tea",
    label: "山间木屋与热茶",
    url: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "preset-dinner",
    label: "挚友烛光晚餐",
    url: "https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "preset-mountain",
    label: "高海拔雪线徒步",
    url: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80",
  },
];
