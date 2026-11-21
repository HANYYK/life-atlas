"use client";

import React, { useMemo, useState } from "react";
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
import { AtlasSubTabs } from "@/components/atlas/AtlasSubTabs";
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

  if (isLoading && !atlas) {
    return (
      <div className="py-24 text-center text-sm text-ink-secondary">
        正在开启私人数字档案馆……
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-atlas-in">
      <AtlasSubTabs />

      {/* ==================== 1. 刊头与记录入口 ==================== */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-5 border-b border-hairline pb-7">
        <div className="space-y-2 max-w-2xl">
          <p className="font-serif text-[11px] uppercase tracking-[0.24em] text-ink-muted">
            MY ATLAS · 经历
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-ink">
            我的人生经历
          </h1>
          <p className="text-sm text-ink-secondary leading-relaxed">
            愿望实现的那一刻固然动人，生活里不在计划内的意外奇遇同样珍贵。把它们连同照片与当时的温度一起封存在这里。
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOpenCreateModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm rounded-[6px] bg-accent-moss text-white hover:opacity-95 transition-opacity shadow-paper shrink-0 self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>记录一段人生经历</span>
        </button>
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
              className={`shrink-0 px-3.5 py-2 sm:py-1.5 text-xs sm:text-sm rounded-[5px] border transition-colors ${
                sourceFilter === tab.key
                  ? "bg-ink text-canvas border-ink"
                  : "bg-surface text-ink-secondary border-hairline hover:bg-subtle"
              }`}
            >
              {tab.label}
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
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-[4px] transition-colors ${
                viewMode === "timeline"
                  ? "bg-subtle text-ink font-medium"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>时间线</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("album")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-[4px] transition-colors ${
                viewMode === "album"
                  ? "bg-subtle text-ink font-medium"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>私人画册</span>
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
        <div className="space-y-12">
          {groupedByYear.map((group) => (
            <section key={group.year} className="space-y-6">
              <div className="flex items-baseline gap-4">
                <h2 className="font-serif text-3xl font-medium text-ink">
                  {group.year}
                </h2>
                <span className="text-xs text-ink-muted">
                  共留存 {group.items.length} 段经历
                </span>
                <div className="flex-1 h-px bg-hairline" />
              </div>

              <div className="relative pl-5 sm:pl-8 border-l border-hairline space-y-6 sm:space-y-8 ml-1.5 sm:ml-2">
                {group.items.map((mem) => {
                  const linkedTitle = mem.linkedWishId
                    ? wishesMap[mem.linkedWishId]
                    : null;
                  return (
                    <article
                      key={mem.id}
                      className="relative group bg-surface border border-hairline rounded-[8px] overflow-hidden shadow-paper hover:border-ink-muted/70 transition-all"
                    >
                      {/* 时间轴圆点 */}
                      <span className="absolute -left-[27px] sm:-left-[39px] top-7 w-3 h-3 rounded-full bg-surface border-2 border-accent-moss" />

                      <div className="grid grid-cols-1 md:grid-cols-12">
                        <Link
                          href={`/memories/detail?id=${encodeURIComponent(mem.id)}`}
                          className="md:col-span-5 block relative"
                        >
                          <EditorialCover
                            src={mem.photos[0]?.url}
                            alt={mem.title}
                            catalogCode={mem.archiveNo}
                            aspectClassName="aspect-[16/10] md:aspect-auto md:h-full min-h-[220px]"
                          />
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
                              className="block text-lg sm:text-xl font-medium text-ink group-hover:text-accent-moss transition-colors leading-snug"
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
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        /* ---------- 私人画册相簿视图 ---------- */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMemories.map((mem) => (
            <article
              key={mem.id}
              className="group bg-surface border border-hairline rounded-[8px] overflow-hidden shadow-paper flex flex-col"
            >
              <Link href={`/memories/detail?id=${encodeURIComponent(mem.id)}`} className="block p-3 pb-0">
                <EditorialCover
                  src={mem.photos[0]?.url}
                  alt={mem.title}
                  catalogCode={mem.archiveNo}
                  aspectClassName="aspect-[4/3]"
                  className="rounded-[4px]"
                />
              </Link>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-ink-muted font-serif">
                    <span>{mem.archiveNo}</span>
                    <span>{formatEditorialDate(mem.occurredAt)}</span>
                  </div>
                  <Link
                    href={`/memories/detail?id=${encodeURIComponent(mem.id)}`}
                    className="block text-base font-medium text-ink group-hover:text-accent-moss transition-colors leading-snug"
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
            </article>
          ))}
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
