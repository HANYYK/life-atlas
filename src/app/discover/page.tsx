"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Check,
  Clock,
  Compass,
  Dices,
  EyeOff,
  PenLine,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { TiltedPhotoWall } from "@/components/effects/TiltedPhotoWall";
import { Counter, Magnetic, SplitText } from "@/components/motion/primitives";
import { InspirationDetailModal } from "@/components/discover/InspirationDetailModal";
import { EditorialCover } from "@/components/ui/EditorialCover";
import { WishFormModal } from "@/components/wishes/WishFormModal";
import { useAtlas } from "@/context/AtlasContext";
import {
  ALL_INSPIRATIONS,
  getAdjacentExplorations,
  getSerendipityExplorations,
} from "@/data/inspirations";
import {
  CORE_CATEGORIES,
  CORE_CATEGORY_MAP,
  DIFFICULTY_LEVELS,
} from "@/lib/constants";
import {
  CoreCategoryKey,
  InspirationDifficulty,
  InspirationItem,
} from "@/types/atlas";

const BATCH_SIZE = 12;

export default function DiscoverPage() {
  const {
    atlas,
    collectInspiration,
    toggleBookmarkInspiration,
    skipInspiration,
    restoreAllSkippedInspirations,
  } = useAtlas();

  // 筛选与浏览状态
  const [selectedCategory, setSelectedCategory] = useState<
    CoreCategoryKey | "all"
  >("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState<
    InspirationDifficulty | "all"
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [batchIndex, setBatchIndex] = useState(0);
  const [showAllInFilter, setShowAllInFilter] = useState(false);

  // 顶部差异化推荐视角切换：serendipity（原来人生还可以这样） | adjacent（相邻探索）
  const [discoveryLens, setDiscoveryLens] = useState<
    "serendipity" | "adjacent"
  >("serendipity");
  const [lensSeed, setLensSeed] = useState(0);

  // 弹窗交互目标
  const [detailItem, setDetailItem] = useState<InspirationItem | null>(null);
  const [customizeItem, setCustomizeItem] = useState<InspirationItem | null>(
    null
  );

  const skippedIds = useMemo(
    () => atlas?.profile.skippedInspirationIds || [],
    [atlas?.profile.skippedInspirationIds]
  );
  const bookmarkedIds = useMemo(
    () => atlas?.profile.bookmarkedInspirationIds || [],
    [atlas?.profile.bookmarkedInspirationIds]
  );
  const wishes = useMemo(() => atlas?.wishes || [], [atlas?.wishes]);

  const wishBySourceMap = useMemo(() => {
    const map: Record<string, string> = {};
    wishes.forEach((w) => {
      if (w.sourceInspirationId) map[w.sourceInspirationId] = w.id;
    });
    return map;
  }, [wishes]);

  // 过滤主列表（自动排除已跳过项）
  const filteredInspirations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_INSPIRATIONS.filter((item) => {
      if (skippedIds.includes(item.id)) return false;
      if (selectedCategory !== "all" && item.category !== selectedCategory) {
        return false;
      }
      if (
        selectedDifficulty !== "all" &&
        item.difficulty !== selectedDifficulty
      ) {
        return false;
      }
      if (q) {
        const haystack = [
          item.title,
          item.description,
          item.whyWorthIt,
          item.howToStart,
          ...item.tags,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [skippedIds, selectedCategory, selectedDifficulty, searchQuery]);

  // 批次切片计算（支持「换一批」与「展开全部」）
  const visibleInspirations = useMemo(() => {
    if (showAllInFilter || searchQuery.trim()) {
      return filteredInspirations;
    }
    if (filteredInspirations.length <= BATCH_SIZE) {
      return filteredInspirations;
    }
    const totalBatches = Math.ceil(filteredInspirations.length / BATCH_SIZE);
    const safeBatch = batchIndex % totalBatches;
    const start = safeBatch * BATCH_SIZE;
    return filteredInspirations.slice(start, start + BATCH_SIZE);
  }, [filteredInspirations, batchIndex, showAllInFilter, searchQuery]);

  // 差异化策展推荐
  const lensRecommendations = useMemo(() => {
    if (discoveryLens === "serendipity") {
      return getSerendipityExplorations(
        wishes,
        bookmarkedIds,
        skippedIds,
        lensSeed,
        4
      );
    }
    return getAdjacentExplorations(wishes, bookmarkedIds, skippedIds, 4);
  }, [discoveryLens, wishes, bookmarkedIds, skippedIds, lensSeed]);

  // 照片墙素材：取全部灵感封面（压缩尺寸）
  const wallImages = useMemo(
    () =>
      ALL_INSPIRATIONS.filter((x) => x.coverImage)
        .slice(0, 40)
        .map((x) => ({
          id: x.id,
          src: x.coverImage.replace("w=1000", "w=420"),
          title: x.title,
        })),
    []
  );

  // 随机发现一则灵感
  const handleRandomDraw = () => {
    const pool =
      filteredInspirations.length > 0 ? filteredInspirations : ALL_INSPIRATIONS;
    const uncollected = pool.filter((item) => !wishBySourceMap[item.id]);
    const source = uncollected.length > 0 ? uncollected : pool;
    const randomPick = source[Math.floor(Math.random() * source.length)];
    if (randomPick) setDetailItem(randomPick);
  };

  const handleRefreshBatch = () => {
    setShowAllInFilter(false);
    setBatchIndex((prev) => prev + 1);
  };

  return (
    <div className="space-y-10">
      {/* ==================== 1. 首屏：3D 倾斜照片墙 ==================== */}
      <section className="bleed relative -mt-5 sm:-mt-10 h-[78svh] min-h-[560px] overflow-hidden border-b border-hairline">
        <div className="absolute inset-0 lg:left-[30%]">
          <TiltedPhotoWall
            images={wallImages}
            onPick={(id) => {
              const hit = ALL_INSPIRATIONS.find((x) => x.id === id);
              if (hit) setDetailItem(hit);
            }}
          />
        </div>
        {/* 左侧纸面渐隐，让文字落在纸上 */}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,var(--bg-canvas)_0%,var(--bg-canvas)_40%,transparent_78%)] max-lg:bg-[linear-gradient(0deg,var(--bg-canvas)_0%,var(--bg-canvas)_38%,transparent_80%)]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-canvas to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-canvas to-transparent" />

        <div className="relative z-10 h-full w-full max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 flex flex-col justify-end lg:justify-center pb-10 lg:pb-0 pointer-events-none">
          <div className="max-w-xl space-y-7 pointer-events-auto">
            <p className="text-[11px] tracking-[0.3em] uppercase text-accent-moss">
              Chapter II · Discover Possibilities
            </p>
            <h1 className="font-serif font-medium text-ink tracking-tight leading-[1.02] text-[52px] sm:text-[84px]">
              <SplitText text="人生" delay={0.1} />
              <span className="display-italic text-accent-moss">
                <SplitText text="探索" delay={0.25} stagger={0.08} />
              </span>
              <br />
              <SplitText text="灵感库" delay={0.4} />
            </h1>
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-end gap-5"
            >
              <Counter value={ALL_INSPIRATIONS.length} className="font-serif italic text-6xl sm:text-7xl leading-none text-ink tabular-nums" />
              <p className="pb-1 text-sm text-ink-secondary leading-relaxed max-w-xs">
                种覆盖不同人生阶段、预算与性格的生活提案——不是考核表，是等待与你共鸣的可能性。
              </p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-wrap items-center gap-4"
            >
              <Magnetic>
                <motion.button
                  type="button"
                  onClick={handleRandomDraw}
                  whileTap={{ scale: 0.95 }}
                  className="group/btn relative overflow-hidden inline-flex items-center gap-2.5 pl-5 pr-6 py-3 text-sm rounded-full bg-ink text-canvas"
                >
                  <span className="absolute inset-0 bg-accent-moss translate-y-full transition-transform duration-500 ease-editorial group-hover/btn:translate-y-0" />
                  <Dices className="relative w-4 h-4 transition-transform duration-700 ease-editorial group-hover/btn:rotate-[200deg]" />
                  <span className="relative">随机遇见一件事</span>
                </motion.button>
              </Magnetic>
              <button
                type="button"
                onClick={handleRefreshBatch}
                className="group/re inline-flex items-center gap-2 text-sm text-ink"
              >
                <RefreshCw className="w-4 h-4 transition-transform duration-700 ease-editorial group-hover/re:-rotate-180" />
                <span className="ink-link">换一批灵感</span>
              </button>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ==================== 2. 差异化策展席：原来人生还可以这样 & 相邻探索 ==================== */}
      <section className="paper-card p-5 sm:p-8 rounded-[16px] shadow-print space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-hairline pb-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDiscoveryLens("serendipity")}
              className={`relative inline-flex items-center gap-1.5 px-4 py-2 text-xs rounded-full transition-colors ${
                discoveryLens === "serendipity" ? "text-canvas font-medium" : "text-ink-secondary hover:text-ink"
              }`}
            >
              {discoveryLens === "serendipity" && (
                <motion.span
                  layoutId="lens-pill"
                  className="absolute inset-0 rounded-full bg-accent-moss"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <Sparkles className="relative w-3.5 h-3.5" />
              <span className="relative">原来人生还可以这样</span>
            </button>
            <button
              type="button"
              onClick={() => setDiscoveryLens("adjacent")}
              className={`relative inline-flex items-center gap-1.5 px-4 py-2 text-xs rounded-full transition-colors ${
                discoveryLens === "adjacent" ? "text-canvas font-medium" : "text-ink-secondary hover:text-ink"
              }`}
            >
              {discoveryLens === "adjacent" && (
                <motion.span
                  layoutId="lens-pill"
                  className="absolute inset-0 rounded-full bg-accent-slate"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <Compass className="relative w-3.5 h-3.5" />
              <span className="relative">相邻探索</span>
            </button>
          </div>

          {discoveryLens === "serendipity" && (
            <button
              type="button"
              onClick={() => setLensSeed((s) => s + 1)}
              className="inline-flex items-center gap-1 text-xs text-ink-muted hover:text-ink self-start sm:self-auto"
            >
              <RefreshCw className="w-3 h-3" />
              <span>切换跨界视角</span>
            </button>
          )}
        </div>

        <p className="text-xs text-ink-muted">
          {discoveryLens === "serendipity"
            ? "不局限于你已有的偏好，特意从你平时较少涉足的生命维度挑选启发，避免形成信息茧房。"
            : "基于你已加入清单或收藏的兴趣脉络，寻找气味相投但形式崭新的相邻体验。"}
        </p>

        <AnimatePresence mode="wait">
          <motion.div
            key={`${discoveryLens}-${lensSeed}`}
            className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-5 px-5 sm:mx-0 sm:px-0 pb-1"
            initial="hidden"
            animate="show"
            exit="exit"
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.07 } },
              exit: { opacity: 0, transition: { duration: 0.2 } },
            }}
          >
            {lensRecommendations.map(({ item, reason }) => {
              const existingWishId = wishBySourceMap[item.id];
              return (
                <motion.div
                  key={item.id}
                  variants={{
                    hidden: { opacity: 0, y: 24, rotate: -1.5 },
                    show: { opacity: 1, y: 0, rotate: 0, transition: { type: "spring", stiffness: 200, damping: 20 } },
                  }}
                  whileHover={{ y: -6 }}
                  onClick={() => setDetailItem(item)}
                  className="group shrink-0 w-[72vw] sm:w-auto snap-start flex flex-col bg-canvas border border-hairline rounded-[12px] overflow-hidden cursor-pointer hover:shadow-elevated transition-shadow"
                >
                  <div className="relative aspect-[5/3] overflow-hidden">
                    <EditorialCover
                      src={item.coverImage?.replace("w=1000", "w=500")}
                      alt={item.title}
                      category={item.category}
                      aspectClassName="h-full w-full"
                      className="transition-transform duration-[1.2s] ease-editorial group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent pointer-events-none" />
                    <span className="absolute z-10 left-3 bottom-3 right-3 text-[11px] leading-snug text-white line-clamp-2">
                      {reason}
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <h3 className="font-serif text-[15px] text-ink group-hover:text-accent-moss transition-colors leading-snug">
                      {item.title}
                    </h3>
                    <div
                      className="flex items-center justify-between pt-2 border-t border-hairline text-[11px]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="text-ink-muted">{CORE_CATEGORY_MAP[item.category].name}</span>
                      {existingWishId ? (
                        <Link
                          href={`/my-list/detail?id=${encodeURIComponent(existingWishId)}`}
                          className="inline-flex items-center gap-1 text-accent-moss font-medium"
                        >
                          <Check className="w-3 h-3" /> 已在清单
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => collectInspiration(item)}
                          className="inline-flex items-center gap-1 text-accent-moss font-medium"
                        >
                          <Plus className="w-3 h-3 transition-transform duration-500 group-hover:rotate-90" />
                          <span className="ink-link">收入清单</span>
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </section>

      {/* ==================== 3. 分类导航与搜索筛选栏 ==================== */}
      <section className="space-y-4 sticky top-14 lg:top-0 z-20 -mx-4 px-4 sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12 py-4 bg-canvas/90 backdrop-blur-[2px] border-b border-hairline">
        {/* 七大分类标签栏（移动端横向顺滑滑动，桌面端优雅平铺） */}
        <div className="flex flex-nowrap sm:flex-wrap gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
          <CategoryPill
            active={selectedCategory === "all"}
            onClick={() => {
              setSelectedCategory("all");
              setBatchIndex(0);
            }}
          >
            全部领域
          </CategoryPill>
          {CORE_CATEGORIES.map((cat) => (
            <CategoryPill
              key={cat.key}
              active={selectedCategory === cat.key}
              onClick={() => {
                setSelectedCategory(cat.key);
                setBatchIndex(0);
              }}
            >
              {cat.name}
            </CategoryPill>
          ))}
        </div>

        {/* 当前分类副标题说明 */}
        {selectedCategory !== "all" && (
          <p className="text-xs text-ink-muted pl-0.5">
            {CORE_CATEGORY_MAP[selectedCategory].englishLabel} —{" "}
            {CORE_CATEGORY_MAP[selectedCategory].subtitle}
          </p>
        )}

        {/* 搜索框 + 难度参考筛选 + 统计操作 */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索关键词、场景或标签（如：慢火车、陶艺、星空、父母）"
              className="w-full pl-9 pr-8 py-2 text-sm bg-surface border border-hairline rounded-[6px] text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                aria-label="清空搜索"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <select
              value={selectedDifficulty}
              onChange={(e) => {
                setSelectedDifficulty(
                  e.target.value as InspirationDifficulty | "all"
                );
                setBatchIndex(0);
              }}
              aria-label="按难度参考筛选"
              className="px-3 py-2 bg-surface border border-hairline rounded-[6px] text-ink-secondary focus:outline-none focus:border-accent-moss"
            >
              <option value="all">全部投入程度</option>
              {DIFFICULTY_LEVELS.map((lv) => (
                <option key={lv} value={lv}>
                  {lv}
                </option>
              ))}
            </select>

            {filteredInspirations.length > BATCH_SIZE && !searchQuery && (
              <button
                type="button"
                onClick={() => setShowAllInFilter((v) => !v)}
                className="px-3 py-2 rounded-[6px] border border-hairline bg-surface hover:bg-subtle text-ink-secondary transition-colors"
              >
                {showAllInFilter
                  ? "切换为轻量分批浏览"
                  : `展开全部 ${filteredInspirations.length} 条`}
              </button>
            )}

            {skippedIds.length > 0 && (
              <button
                type="button"
                onClick={restoreAllSkippedInspirations}
                className="inline-flex items-center gap-1 px-2.5 py-2 text-ink-muted hover:text-ink"
                title="恢复曾跳过的灵感条目"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>已跳过 {skippedIds.length} 条 · 恢复</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ==================== 4. 灵感卡片杂志网格 ==================== */}
      {visibleInspirations.length === 0 ? (
        <div className="py-16 px-6 bg-surface border border-hairline rounded-[8px] text-center space-y-3">
          <p className="text-base text-ink">没有找到与当前条件匹配的灵感条目</p>
          <p className="text-xs text-ink-muted">
            可以尝试切换分类、清空搜索词，或者直接把你脑海中的独特想法创建为个人愿望。
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("all");
              setSelectedDifficulty("all");
              setSearchQuery("");
            }}
            className="px-4 py-2 text-xs rounded bg-accent-moss text-white"
          >
            重置筛选条件
          </button>
        </div>
      ) : (
        <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence mode="popLayout">
          {visibleInspirations.map((item, idx) => {
            const catMeta = CORE_CATEGORY_MAP[item.category];
            const existingWishId = wishBySourceMap[item.id];
            const isBookmarked = bookmarkedIds.includes(item.id);

            return (
              <motion.article
                key={item.id}
                layout
                initial={{ opacity: 0, y: 30, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.2 } }}
                transition={{ type: "spring", stiffness: 220, damping: 26, delay: Math.min(idx, 8) * 0.04 }}
                whileHover={{ y: -6 }}
                className="group flex flex-col paper-card rounded-[14px] overflow-hidden shadow-paper hover:shadow-elevated transition-shadow duration-500"
              >
                {/* 封面图点击查看详情 */}
                <div
                  onClick={() => setDetailItem(item)}
                  className="relative cursor-pointer overflow-hidden"
                >
                  <EditorialCover
                    src={item.coverImage}
                    alt={item.title}
                    category={item.category}
                    catalogCode={item.id.toUpperCase()}
                    aspectClassName="aspect-[16/10]"
                    className="transition-transform duration-[1.4s] ease-editorial group-hover:scale-[1.08]"
                  />
                  <span className="absolute right-4 bottom-2 font-serif italic text-5xl leading-none text-white/85 drop-shadow-[0_2px_8px_rgba(0,0,0,0.35)] translate-y-3 opacity-0 transition-all duration-700 ease-editorial group-hover:translate-y-0 group-hover:opacity-100">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span className="px-2.5 py-0.5 text-[11px] rounded-[4px] bg-surface/92 text-ink backdrop-blur-sm border border-hairline">
                      {catMeta.name}
                    </span>
                  </div>
                  <div className="absolute top-3 right-3 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleBookmarkInspiration(item.id);
                      }}
                      title={isBookmarked ? "取消灵感收藏" : "收藏备忘"}
                      className={`p-1.5 rounded-[4px] border backdrop-blur-sm transition-colors ${
                        isBookmarked
                          ? "bg-accent-ochre text-white border-accent-ochre"
                          : "bg-surface/90 text-ink-secondary border-hairline hover:text-ink"
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        skipInspiration(item.id);
                      }}
                      title="暂不感兴趣，跳过此条"
                      className="p-1.5 rounded-[4px] bg-surface/90 text-ink-muted hover:text-ink border border-hairline backdrop-blur-sm transition-colors"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* 正文内容 */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div
                    onClick={() => setDetailItem(item)}
                    className="space-y-2.5 cursor-pointer"
                  >
                    <h2 className="font-serif text-lg text-ink group-hover:text-accent-moss transition-colors leading-snug">
                      {item.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-ink-secondary line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                    <p className="text-xs text-ink-muted line-clamp-2 border-l-2 border-hairline pl-2.5">
                      意义：{item.whyWorthIt}
                    </p>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-hairline">
                    {/* 时间、预算、难度参考 */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-muted">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {item.timeCommitment}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Wallet className="w-3 h-3" />
                        {item.budgetRange}
                      </span>
                      <span className="px-1.5 py-0.2 bg-subtle rounded text-ink-secondary">
                        {item.difficulty}
                      </span>
                    </div>

                    {/* 标签 */}
                    <div className="flex flex-wrap gap-1">
                      {item.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="text-[11px] text-ink-muted bg-canvas px-2 py-0.5 rounded border border-hairline"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>

                    {/* 底部操作按钮 */}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setCustomizeItem(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded border border-hairline bg-canvas hover:bg-subtle text-ink-secondary transition-colors"
                      >
                        <PenLine className="w-3 h-3" />
                        <span>改写后收藏</span>
                      </button>

                      {existingWishId ? (
                        <Link
                          href={`/my-list/detail?id=${encodeURIComponent(existingWishId)}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded bg-accent-moss-soft text-accent-moss border border-accent-moss/25 font-medium"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>已在我的清单</span>
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => collectInspiration(item)}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs rounded bg-accent-moss text-white hover:opacity-95 transition-opacity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>收入清单</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* 分批浏览底部操作条 */}
      {!showAllInFilter &&
        !searchQuery &&
        filteredInspirations.length > BATCH_SIZE && (
          <div className="flex items-center justify-center gap-4 pt-4">
            <button
              type="button"
              onClick={handleRefreshBatch}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm rounded-[6px] border border-hairline bg-surface hover:bg-subtle text-ink shadow-paper transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>换一批生活灵感</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAllInFilter(true)}
              className="text-xs text-ink-muted hover:text-ink underline underline-offset-4"
            >
              查看当前分类全部 {filteredInspirations.length} 条
            </button>
          </div>
        )}

      {/* 灵感详情弹窗 & 自定义改写弹窗 */}
      <InspirationDetailModal
        inspiration={detailItem}
        open={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        onCustomizeCollect={(insp) => setCustomizeItem(insp)}
      />

      <WishFormModal
        open={Boolean(customizeItem)}
        onClose={() => setCustomizeItem(null)}
        fromInspiration={customizeItem}
      />
    </div>
  );
}

function CategoryPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative shrink-0 px-4 py-2 sm:py-1.5 text-xs sm:text-sm rounded-full border transition-colors ${
        active ? "text-canvas border-transparent" : "text-ink-secondary border-hairline hover:text-ink hover:border-ink-muted"
      }`}
    >
      {active && (
        <motion.span
          layoutId="discover-cat-pill"
          className="absolute inset-0 rounded-full bg-ink"
          transition={{ type: "spring", stiffness: 400, damping: 32 }}
        />
      )}
      <span className="relative">{children}</span>
    </button>
  );
}
