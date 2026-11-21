"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Clock,
  Image as ImageIcon,
  LayoutGrid,
  MapPin,
  Plus,
  Search,
  Share2,
  Sparkles,
} from "lucide-react";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { AtlasSubTabs } from "@/components/atlas/AtlasSubTabs";
import { FilmStrip } from "@/components/effects/FilmStrip";
import { Counter, Magnetic, SplitText } from "@/components/motion/primitives";
import { MemoryCardGeneratorModal } from "@/components/memories/MemoryCardGeneratorModal";
import { MemoryFormModal } from "@/components/memories/MemoryFormModal";
import { EditorialCover } from "@/components/ui/EditorialCover";
import { useAtlas } from "@/context/AtlasContext";
import { formatEditorialDate } from "@/lib/utils";
import { MemoryItem } from "@/types/atlas";

export default function MemoriesPage() {
  const { atlas, isLoading } = useAtlas();

  const [viewMode, setViewMode] = useState<"timeline" | "album">("timeline");
  const [sourceFilter, setSourceFilter] = useState<
    "all" | "linked" | "serendipity"
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [openCreateModal, setOpenCreateModal] = useState(false);
  const [cardTarget, setCardTarget] = useState<MemoryItem | null>(null);

  const memories = useMemo(() => atlas?.memories || [], [atlas?.memories]);
  const wishesMap = useMemo(() => {
    const map: Record<string, string> = {};
    atlas?.wishes.forEach((w) => {
      map[w.id] = w.title;
    });
    return map;
  }, [atlas?.wishes]);

  const filteredMemories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...memories]
      .filter((m) => {
        if (sourceFilter === "linked" && !m.linkedWishId) return false;
        if (sourceFilter === "serendipity" && m.linkedWishId) return false;
        if (q) {
          const text = [
            m.title,
            m.story,
            m.feelings,
            m.location,
            m.archiveNo,
            ...m.tags,
          ]
            .join(" ")
            .toLowerCase();
          if (!text.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  }, [memories, sourceFilter, searchQuery]);

  // 按年份分组用于时间线编年史视图
  const groupedByYear = useMemo(() => {
    const groups: { year: string; items: MemoryItem[] }[] = [];
    filteredMemories.forEach((item) => {
      const year = item.occurredAt.slice(0, 4) || "未记年";
      const last = groups[groups.length - 1];
      if (last && last.year === year) {
        last.items.push(item);
      } else {
        groups.push({ year, items: [item] });
      }
    });
    return groups;
  }, [filteredMemories]);

  const filmFrames = useMemo(
    () =>
      [...memories]
        .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
        .flatMap((m) =>
          (m.photos.length ? m.photos : [{ url: "" }]).slice(0, 3).map((p, i) => ({
            id: `${m.id}-${i}`,
            src: p.url || undefined,
            label: m.title.length > 10 ? `${m.title.slice(0, 10)}…` : m.title,
          }))
        ),
    [memories]
  );
  const placesCount = useMemo(() => new Set(memories.map((m) => m.location).filter(Boolean)).size, [memories]);
  const photoCount = useMemo(() => memories.reduce((n, m) => n + m.photos.length, 0), [memories]);

  if (isLoading && !atlas) {
    return (
      <div className="py-24 text-center text-sm text-ink-secondary">
        正在开启私人数字档案馆……
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <AtlasSubTabs />

      {/* ==================== 1. 刊头：暗房 × 胶片 ==================== */}
      <header className="space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7 space-y-6">
            <p className="text-[11px] tracking-[0.3em] uppercase text-accent-moss">My Atlas · Memories</p>
            <h1 className="font-serif font-medium text-ink tracking-tight leading-[1.02] text-[52px] sm:text-[80px]">
              <SplitText text="人生" delay={0.1} />
              <span className="display-italic text-accent-ochre">
                <SplitText text="显影" delay={0.25} stagger={0.08} />
              </span>
            </h1>
            <p className="text-sm sm:text-[15px] text-ink-secondary leading-[1.9] max-w-lg">
              愿望实现的那一刻固然动人，生活里不在计划内的意外奇遇同样珍贵。把它们连同照片与当时的温度，一卷一卷冲洗出来。
            </p>
          </div>
          <div className="lg:col-span-5 flex flex-col gap-6 lg:items-end">
            <div className="grid grid-cols-3 gap-6 lg:text-right">
              {[
                { n: memories.length, t: "段经历" },
                { n: photoCount, t: "张底片" },
                { n: placesCount, t: "个地点" },
              ].map((it) => (
                <div key={it.t}>
                  <Counter value={it.n} className="font-serif text-4xl text-ink tabular-nums" />
                  <p className="text-[11px] text-ink-muted mt-1 tracking-widest">{it.t}</p>
                </div>
              ))}
            </div>
            <Magnetic>
              <motion.button
                type="button"
                onClick={() => setOpenCreateModal(true)}
                whileTap={{ scale: 0.95 }}
                className="group/btn relative overflow-hidden inline-flex items-center gap-2 pl-5 pr-6 py-3 text-sm rounded-full bg-ink text-canvas"
              >
                <span className="absolute inset-0 bg-accent-ochre translate-y-full transition-transform duration-500 ease-editorial group-hover/btn:translate-y-0" />
                <Plus className="relative w-4 h-4 transition-transform duration-500 ease-editorial group-hover/btn:rotate-90" />
                <span className="relative">冲洗一段新经历</span>
              </motion.button>
            </Magnetic>
          </div>
        </div>

        {filmFrames.length > 0 && (
          <div className="bleed overflow-hidden py-8">
            <FilmStrip frames={filmFrames} />
          </div>
        )}
      </header>

      {/* ==================== 2. 筛选栏与时间线/相册切换 ==================== */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
          {[
            { key: "all", label: `全部档案（${memories.length}）` },
            {
              key: "linked",
              label: `源自清单心愿（${
                memories.filter((m) => Boolean(m.linkedWishId)).length
              }）`,
            },
            {
              key: "serendipity",
              label: `意外发生的美好（${
                memories.filter((m) => !m.linkedWishId).length
              }）`,
            },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() =>
                setSourceFilter(tab.key as "all" | "linked" | "serendipity")
              }
              className={`relative shrink-0 px-4 py-2 sm:py-1.5 text-xs sm:text-sm rounded-full border transition-colors ${
                sourceFilter === tab.key
                  ? "text-canvas border-transparent"
                  : "text-ink-secondary border-hairline hover:text-ink hover:border-ink-muted"
              }`}
            >
              {sourceFilter === tab.key && (
                <motion.span
                  layoutId="memory-source-pill"
                  className="absolute inset-0 rounded-full bg-ink"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                />
              )}
              <span className="relative">{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-60">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索记忆标题、地点、故事…"
              className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm bg-surface border border-hairline rounded-[6px] text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss"
            />
          </div>

          <div className="inline-flex items-center bg-surface border border-hairline rounded-[6px] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("timeline")}
              className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-[6px] transition-colors ${
                viewMode === "timeline" ? "text-ink font-medium" : "text-ink-muted hover:text-ink"
              }`}
            >
              {viewMode === "timeline" && (
                <motion.span layoutId="memory-view-pill" className="absolute inset-0 rounded-[6px] bg-subtle" transition={{ type: "spring", stiffness: 400, damping: 32 }} />
              )}
              <Clock className="relative w-3.5 h-3.5" />
              <span className="relative">时间线</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("album")}
              className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-[6px] transition-colors ${
                viewMode === "album" ? "text-ink font-medium" : "text-ink-muted hover:text-ink"
              }`}
            >
              {viewMode === "album" && (
                <motion.span layoutId="memory-view-pill" className="absolute inset-0 rounded-[6px] bg-subtle" transition={{ type: "spring", stiffness: 400, damping: 32 }} />
              )}
              <LayoutGrid className="relative w-3.5 h-3.5" />
              <span className="relative">私人画册</span>
            </button>
          </div>
        </div>
      </div>

      {/* ==================== 3. 档案内容展示 ==================== */}
      {filteredMemories.length === 0 ? (
        <div className="py-16 px-6 bg-surface border border-hairline rounded-[8px] text-center space-y-4">
          <p className="font-serif text-lg text-ink">
            这座私人档案馆正在等待你的第一段真实故事
          </p>
          <p className="text-xs sm:text-sm text-ink-secondary max-w-md mx-auto leading-relaxed">
            不必等到环游世界才动笔。今天下班路上看见的一场火烧云、第一次亲手做成的家常菜，都可以成为珍贵的第
            001 号档案。
          </p>
          <button
            type="button"
            onClick={() => setOpenCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm rounded bg-accent-moss text-white"
          >
            <Plus className="w-4 h-4" />
            <span>记录第一份人生档案</span>
          </button>
        </div>
      ) : viewMode === "timeline" ? (
        /* ---------- 时间线编年史视图 ---------- */
        <InkTimeline>
          {groupedByYear.map((group) => (
            <section key={group.year} className="space-y-8">
              <div className="flex items-baseline gap-4">
                <motion.h2
                  className="font-serif italic text-5xl sm:text-7xl font-medium text-ink leading-none"
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                >
                  {group.year}
                </motion.h2>
                <span className="text-xs text-ink-muted">
                  共留存 {group.items.length} 段经历
                </span>
                <div className="flex-1 h-px bg-hairline" />
              </div>

              <div className="relative pl-7 sm:pl-12 space-y-8 sm:space-y-10">
                {group.items.map((mem) => {
                  const linkedTitle = mem.linkedWishId
                    ? wishesMap[mem.linkedWishId]
                    : null;
                  return (
                    <motion.article
                      key={mem.id}
                      initial={{ opacity: 0, y: 40 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: "-10% 0px" }}
                      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                      whileHover={{ y: -4 }}
                      className="relative group paper-card rounded-[16px] shadow-paper hover:shadow-elevated transition-shadow duration-500"
                    >
                      {/* 时间轴节点：进入视口时点亮 */}
                      <motion.span
                        className="absolute -left-[27px] sm:-left-[47px] top-8 w-3 h-3 rounded-full border-2 border-accent-ochre bg-canvas"
                        initial={{ scale: 0.4 }}
                        whileInView={{ scale: 1, backgroundColor: "var(--accent-ochre)" }}
                        viewport={{ once: true, margin: "-30% 0px" }}
                        transition={{ type: "spring", stiffness: 300, damping: 14 }}
                      />

                      <div className="grid grid-cols-1 md:grid-cols-12">
                        <Link
                          href={`/memories/detail?id=${encodeURIComponent(mem.id)}`}
                          className="md:col-span-5 block relative overflow-hidden rounded-t-[16px] md:rounded-l-[16px] md:rounded-tr-none"
                        >
                          {/* 显影：从过曝泛黄到清晰 */}
                          <motion.div
                            className="h-full"
                            initial={{ filter: "sepia(1) brightness(1.7) contrast(0.6) blur(6px)", scale: 1.08 }}
                            whileInView={{ filter: "sepia(0.08) brightness(1) contrast(1) blur(0px)", scale: 1 }}
                            viewport={{ once: true, margin: "-15% 0px" }}
                            transition={{ duration: 2.2, ease: [0.22, 1, 0.36, 1] }}
                          >
                            <EditorialCover
                              src={mem.photos[0]?.url}
                              alt={mem.title}
                              catalogCode={mem.archiveNo}
                              aspectClassName="aspect-[16/10] md:aspect-auto md:h-full min-h-[240px]"
                              className="transition-transform duration-[1.4s] ease-editorial group-hover:scale-[1.06]"
                            />
                          </motion.div>
                          {mem.photos.length > 1 && (
                            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded bg-black/65 text-white">
                              <ImageIcon className="w-3 h-3" />
                              {mem.photos.length} 张
                            </span>
                          )}
                        </Link>

                        <div className="md:col-span-7 p-5 sm:p-7 flex flex-col justify-between space-y-4">
                          <div className="space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                              <span className="font-serif tracking-wider">
                                {mem.archiveNo} ·{" "}
                                {formatEditorialDate(mem.occurredAt)}
                              </span>
                              {mem.location && (
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="w-3 h-3" />
                                  {mem.location}
                                </span>
                              )}
                            </div>

                            <Link
                              href={`/memories/detail?id=${encodeURIComponent(mem.id)}`}
                              className="block font-serif text-2xl sm:text-[28px] text-ink group-hover:text-accent-moss transition-colors leading-snug"
                            >
                              {mem.title}
                            </Link>

                            <p className="text-sm text-ink-secondary line-clamp-3 leading-relaxed">
                              {mem.story}
                            </p>

                            {mem.feelings && (
                              <blockquote className="text-xs sm:text-sm italic text-ink-muted border-l-2 border-accent-moss/40 pl-3 py-0.5 line-clamp-2">
                                「{mem.feelings}」
                              </blockquote>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-hairline text-xs">
                            <div>
                              {linkedTitle ? (
                                <Link
                                  href={`/my-list/detail?id=${encodeURIComponent(mem.linkedWishId || "")}`}
                                  className="text-accent-moss hover:underline"
                                >
                                  源自清单：{linkedTitle}
                                </Link>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-accent-ochre">
                                  <Sparkles className="w-3 h-3" />
                                  <span>意外发生的美好</span>
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => setCardTarget(mem)}
                                className="inline-flex items-center gap-1 text-ink-secondary hover:text-ink"
                              >
                                <Share2 className="w-3.5 h-3.5" />
                                <span>生成记忆卡</span>
                              </button>
                              <Link
                                href={`/memories/detail?id=${encodeURIComponent(mem.id)}`}
                                className="inline-flex items-center gap-1 text-accent-moss font-medium"
                              >
                                <span>翻阅详情</span>
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </Link>
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            </section>
          ))}
        </InkTimeline>
      ) : (
        /* ---------- 私人画册相簿视图 ---------- */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12 px-2 pt-4">
          <AnimatePresence>
          {filteredMemories.map((mem, idx) => (
            <motion.article
              key={mem.id}
              initial={{ opacity: 0, y: 60, rotate: 0 }}
              animate={{ opacity: 1, y: 0, rotate: [-2.5, 1.8, -1.2, 2.2, -0.8][idx % 5] }}
              whileHover={{ rotate: 0, y: -10, scale: 1.02, zIndex: 5 }}
              transition={{ type: "spring", stiffness: 160, damping: 16, delay: Math.min(idx, 8) * 0.06 }}
              className="group relative photo-mat rounded-[3px] flex flex-col"
            >
              {/* 胶带 */}
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 w-20 h-6 bg-[#e8dcc4]/80 rotate-[-3deg] shadow-sm" />
              <Link href={`/memories/detail?id=${encodeURIComponent(mem.id)}`} className="block overflow-hidden">
                <EditorialCover
                  src={mem.photos[0]?.url}
                  alt={mem.title}
                  catalogCode={mem.archiveNo}
                  aspectClassName="aspect-[4/3]"
                  className="transition-transform duration-[1.4s] ease-editorial group-hover:scale-105"
                />
              </Link>
              <div className="pt-4 px-1 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-ink-muted font-serif">
                    <span>{mem.archiveNo}</span>
                    <span>{formatEditorialDate(mem.occurredAt)}</span>
                  </div>
                  <Link
                    href={`/memories/detail?id=${encodeURIComponent(mem.id)}`}
                    className="block font-serif text-lg text-ink group-hover:text-accent-moss transition-colors leading-snug"
                  >
                    {mem.title}
                  </Link>
                  <p className="text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                    {mem.story}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-hairline text-xs">
                  <button
                    type="button"
                    onClick={() => setCardTarget(mem)}
                    className="text-ink-muted hover:text-ink"
                  >
                    生成记忆卡
                  </button>
                  <Link
                    href={`/memories/detail?id=${encodeURIComponent(mem.id)}`}
                    className="text-accent-moss font-medium"
                  >
                    阅读档案 →
                  </Link>
                </div>
              </div>
            </motion.article>
          ))}
          </AnimatePresence>
        </div>
      )}

      {/* 新建经历档案弹窗 */}
      <MemoryFormModal
        open={openCreateModal}
        onClose={() => setOpenCreateModal(false)}
      />

      {/* 人生记忆卡生成器弹窗 */}
      <MemoryCardGeneratorModal
        memory={cardTarget}
        open={Boolean(cardTarget)}
        onClose={() => setCardTarget(null)}
      />
    </div>
  );
}

/** 时间线容器：左侧墨线随页面滚动被逐渐「书写」出来 */
function InkTimeline({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 70%", "end 60%"] });
  const ink = useSpring(scrollYProgress, { stiffness: 80, damping: 22 });
  return (
    <div ref={ref} className="relative space-y-16">
      <div className="absolute left-[5px] sm:left-[7px] top-20 bottom-0 w-px bg-ink/15" />
      <motion.div
        style={{ scaleY: ink }}
        className="absolute left-[5px] sm:left-[7px] top-20 bottom-0 w-[2px] bg-accent-ochre origin-top"
      />
      {children}
    </div>
  );
}
