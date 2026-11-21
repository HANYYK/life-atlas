import { CORE_CATEGORY_MAP, CORE_CATEGORIES } from "@/lib/constants";
import { CoreCategoryKey, InspirationItem, WishItem } from "@/types/atlas";
import { INSPIRATIONS_PART_1 } from "./inspirations-part1";
import { INSPIRATIONS_PART_2 } from "./inspirations-part2";
import { INSPIRATIONS_PART_3 } from "./inspirations-part3";

/**
 * 完整公共人生灵感库（共 150 条，只读种子数据，与用户私人数据严格隔离）
 */
export const ALL_INSPIRATIONS: InspirationItem[] = [
  ...INSPIRATIONS_PART_1,
  ...INSPIRATIONS_PART_2,
  ...INSPIRATIONS_PART_3,
];

export const INSPIRATION_MAP: Record<string, InspirationItem> =
  ALL_INSPIRATIONS.reduce((acc, item) => {
    acc[item.id] = item;
    return acc;
  }, {} as Record<string, InspirationItem>);

/**
 * 获取今日人生灵感（基于日期确定性哈希 + 可手动翻页偏移）
 */
export function getDailyInspiration(
  dateKey: string,
  manualOffset = 0,
  skippedIds: string[] = []
): InspirationItem {
  const pool = ALL_INSPIRATIONS.filter((item) => !skippedIds.includes(item.id));
  const list = pool.length > 0 ? pool : ALL_INSPIRATIONS;
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const index = (hash + manualOffset * 7) % list.length;
  return list[index];
}

export interface CuratedRecommendation {
  item: InspirationItem;
  /** 温和的编辑部推荐理由（解释相邻连接或跨界启发逻辑） */
  reason: string;
}

/**
 * 差异化功能 2：相邻探索（Adjacent Exploration）
 * 根据用户已收入清单或收藏的内容标签，发现与原有兴趣自然延伸的新方向，而非机械重复同类词条。
 */
export function getAdjacentExplorations(
  wishes: WishItem[],
  bookmarkedIds: string[],
  skippedIds: string[],
  limit = 4
): CuratedRecommendation[] {
  // 已在清单或已跳过的内容不再重复推荐
  const collectedInspIds = new Set<string>([
    ...wishes.map((w) => w.sourceInspirationId).filter(Boolean) as string[],
    ...skippedIds,
  ]);

  // 提取用户已有兴趣种子（来自个人清单 + 收藏灵感）
  const seedTags = new Set<string>();
  const seedAdjacent = new Set<string>();
  const seedTitles: string[] = [];
  const categoryCount: Record<string, number> = {};

  wishes.forEach((w) => {
    if (w.status === "released") return;
    categoryCount[w.category] = (categoryCount[w.category] || 0) + 1;
    w.tags.forEach((t) => seedTags.add(t));
    seedTitles.push(w.title);
    if (w.sourceInspirationId && INSPIRATION_MAP[w.sourceInspirationId]) {
      INSPIRATION_MAP[w.sourceInspirationId].adjacentThemes?.forEach((at) =>
        seedAdjacent.add(at)
      );
    }
  });

  bookmarkedIds.forEach((id) => {
    const insp = INSPIRATION_MAP[id];
    if (!insp) return;
    categoryCount[insp.category] = (categoryCount[insp.category] || 0) + 1;
    insp.tags.forEach((t) => seedTags.add(t));
    insp.adjacentThemes?.forEach((at) => seedAdjacent.add(at));
  });

  const candidates = ALL_INSPIRATIONS.filter(
    (item) => !collectedInspIds.has(item.id)
  );

  // 如果用户尚无足够偏好，给出一组温润多元的起步相邻提案
  if (seedTags.size === 0 && seedAdjacent.size === 0) {
    return candidates.slice(0, limit).map((item) => ({
      item,
      reason: `从「${CORE_CATEGORY_MAP[item.category].name}」开启第一块好奇心拼图`,
    }));
  }

  // 计算“相邻桥梁分”：优先奖励跨分类但共享 adjacentThemes / 标签意象的灵感
  const topCategory = Object.entries(categoryCount).sort(
    (a, b) => b[1] - a[1]
  )[0]?.[0];

  const scored = candidates.map((item) => {
    let score = 0;
    let matchedTheme = "";

    item.tags.forEach((tag) => {
      if (seedAdjacent.has(tag)) {
        score += 5;
        matchedTheme = tag;
      } else if (seedTags.has(tag)) {
        score += 2;
        if (!matchedTheme) matchedTheme = tag;
      }
    });

    item.adjacentThemes?.forEach((adj) => {
      if (seedTags.has(adj)) {
        score += 4;
        if (!matchedTheme) matchedTheme = adj;
      } else if (seedAdjacent.has(adj)) {
        score += 2;
      }
    });

    // 鼓励从原偏好分类轻轻迈向相邻分类，避免原地打转
    if (topCategory && item.category !== topCategory && score > 0) {
      score += 3;
    }

    const reason = matchedTheme
      ? `由你关注的「${matchedTheme}」自然延伸至${CORE_CATEGORY_MAP[item.category].name}`
      : `与你近期的探索气质相呼应的相邻体验`;

    return { item, score, reason };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ item, reason }) => ({ item, reason }));
}

/**
 * 差异化功能 1：「原来人生还可以这样」（反信息茧房 · 跨界视野拓展）
 * 刻意寻找用户尚未涉足或较少触碰的人生维度，建立出人意料却合情合理的跨界启发。
 */
export function getSerendipityExplorations(
  wishes: WishItem[],
  bookmarkedIds: string[],
  skippedIds: string[],
  batchSeed = 0,
  limit = 4
): CuratedRecommendation[] {
  const excluded = new Set<string>([
    ...wishes.map((w) => w.sourceInspirationId).filter(Boolean) as string[],
    ...skippedIds,
  ]);

  // 统计各核心分类当前探索密度
  const counts: Record<CoreCategoryKey, number> = {
    "explore-world": 0,
    "experience-life": 0,
    "know-yourself": 0,
    "create-work": 0,
    relationships: 0,
    "challenge-breakthrough": 0,
    "life-freedom": 0,
  };

  wishes.forEach((w) => {
    if (w.category in counts && w.status !== "released") {
      counts[w.category as CoreCategoryKey] += 2;
    }
  });
  bookmarkedIds.forEach((id) => {
    const insp = INSPIRATION_MAP[id];
    if (insp) counts[insp.category] += 1;
  });

  // 找出用户最熟悉的领域与最空白的未知大陆
  const sortedCategories = [...CORE_CATEGORIES].sort(
    (a, b) => counts[a.key] - counts[b.key]
  );
  const dominantCategory = [...CORE_CATEGORIES].sort(
    (a, b) => counts[b.key] - counts[a.key]
  )[0];
  const hasDominant = counts[dominantCategory.key] > 0;

  // 优先从最少涉足的 4 个分类中各取一则不同气质的灵感，打破信息茧房
  const targetCategories = sortedCategories.slice(0, 4);
  const results: CuratedRecommendation[] = [];

  targetCategories.forEach((catMeta, idx) => {
    const catPool = ALL_INSPIRATIONS.filter(
      (item) => item.category === catMeta.key && !excluded.has(item.id)
    );
    if (catPool.length === 0) return;

    const pickIdx = (batchSeed * 3 + idx * 5) % catPool.length;
    const chosen = catPool[pickIdx];

    const reason = hasDominant
      ? `跳出熟悉的「${dominantCategory.name}」，在很少涉足的「${catMeta.name}」看见另一种活法`
      : `跨界盲盒 · 来自「${catMeta.name}」维度的非日常提案`;

    results.push({ item: chosen, reason });
  });

  return results.slice(0, limit);
}
