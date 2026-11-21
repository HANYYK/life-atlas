"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Compass,
  FolderPlus,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { AtlasSubTabs } from "@/components/atlas/AtlasSubTabs";
import { ConstellationLegend, WishConstellation } from "@/components/effects/WishConstellation";
import { Counter, Magnetic, SplitText } from "@/components/motion/primitives";
import { EditorialCover } from "@/components/ui/EditorialCover";
import { EditorialModal } from "@/components/ui/EditorialModal";
import { WishStatusBadge } from "@/components/ui/WishStatusBadge";
import { WishFormModal } from "@/components/wishes/WishFormModal";
import { useAtlas } from "@/context/AtlasContext";
import {
  CORE_CATEGORIES,
  resolveCategoryName,
  WISH_PRIORITY_LIST,
  WISH_PRIORITY_MAP,
  WISH_STATUS_LIST,
} from "@/lib/constants";
import { WishItem, WishPriority, WishStatus } from "@/types/atlas";

export default function MyListPage() {
  const {
    atlas,
    isLoading,
    updateWish,
    deleteWish,
    addCustomCategory,
  } = useAtlas();

  // 视图与筛选状态
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [statusFilter, setStatusFilter] = useState<WishStatus | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<WishPriority | "all">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");

  // 弹窗状态
  const [openCreateModal, setOpenCreateModal] = useState(false);
  const [editingWish, setEditingWish] = useState<WishItem | null>(null);
  const [deletingWish, setDeletingWish] = useState<WishItem | null>(null);

  // 快速创建自定义分类弹窗
  const [openCategoryModal, setOpenCategoryModal] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");

  const wishes = useMemo(() => atlas?.wishes || [], [atlas?.wishes]);
  const customCategories = useMemo(
    () => atlas?.profile.customCategories || [],
    [atlas?.profile.customCategories]
  );

  // 各状态数量统计（仅用于温和索引展示，绝不计算完成率焦虑百分比）
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: wishes.length };
    WISH_STATUS_LIST.forEach((s) => {
      counts[s.key] = 0;
    });
    wishes.forEach((w) => {
      counts[w.status] = (counts[w.status] || 0) + 1;
    });
    return counts;
  }, [wishes]);

  const filteredWishes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return wishes.filter((w) => {
      if (statusFilter !== "all" && w.status !== statusFilter) return false;
      if (categoryFilter !== "all" && w.category !== categoryFilter) {
        return false;
      }
      if (priorityFilter !== "all" && w.priority !== priorityFilter) {
        return false;
      }
      if (q) {
        const text = [
          w.title,
          w.description,
          w.whyWantToDo,
          w.personalNotes,
          w.targetTime,
          ...w.tags,
        ]
          .join(" ")
          .toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [wishes, statusFilter, categoryFilter, priorityFilter, searchQuery]);

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const created = await addCustomCategory({
      name: newCatName,
      description: newCatDesc,
      tone: "moss",
    });
    if (created) {
      setNewCatName("");
      setNewCatDesc("");
      setOpenCategoryModal(false);
    }
  }

  if (isLoading && !atlas) {
    return (
      <div className="py-20 text-center text-sm text-ink-secondary">
        正在读取你的私人愿望清单……
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <AtlasSubTabs />

      {/* ==================== 1. 刊头：愿望星图 ==================== */}
      <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center pb-4">
        <div className="lg:col-span-5 space-y-7">
          <p className="text-[11px] tracking-[0.3em] uppercase text-accent-moss">My Atlas · Wishes</p>
          <h1 className="font-serif font-medium text-ink tracking-tight leading-[1.02] text-[52px] sm:text-[76px]">
            <SplitText text="我的" delay={0.1} />
            <span className="display-italic text-accent-moss">
              <SplitText text="星图" delay={0.25} stagger={0.08} />
            </span>
          </h1>
          <p className="text-sm sm:text-[15px] text-ink-secondary leading-[1.9] max-w-md">
            每一个真正动心过的愿望，都是夜空里的一颗星。不必给它们规定期限，也允许某颗星暂时黯淡。
          </p>
          <div className="grid grid-cols-3 gap-4 py-5 border-y border-hairline max-w-md">
            {[
              { n: statusCounts.all || 0, t: "颗星" },
              { n: (statusCounts.in_progress || 0) + (statusCounts.preparing || 0), t: "正在靠近" },
              { n: statusCounts.experienced || 0, t: "已经抵达" },
            ].map((it) => (
              <div key={it.t}>
                <Counter value={it.n} className="font-serif text-4xl text-ink tabular-nums" />
                <p className="text-[11px] text-ink-muted mt-1 tracking-widest">{it.t}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Magnetic>
              <motion.button
                type="button"
                onClick={() => setOpenCreateModal(true)}
                whileTap={{ scale: 0.95 }}
                className="group/btn relative overflow-hidden inline-flex items-center gap-2 pl-5 pr-6 py-3 text-sm rounded-full bg-ink text-canvas"
              >
                <span className="absolute inset-0 bg-accent-moss translate-y-full transition-transform duration-500 ease-editorial group-hover/btn:translate-y-0" />
                <Plus className="relative w-4 h-4 transition-transform duration-500 ease-editorial group-hover/btn:rotate-90" />
                <span className="relative">点亮一颗新愿望</span>
              </motion.button>
            </Magnetic>
            <button
              type="button"
              onClick={() => setOpenCategoryModal(true)}
              className="group/fc inline-flex items-center gap-2 text-sm text-ink"
            >
              <FolderPlus className="w-4 h-4" />
              <span className="ink-link">新建分类</span>
            </button>
          </div>
        </div>

        <motion.div
          className="lg:col-span-7 relative rounded-[20px] bg-[#1c1b18] text-[#ece8df] shadow-elevated p-4 sm:p-6 overflow-hidden"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        >
          {/* 夜空的暖色晕光 */}
          <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[radial-gradient(circle,rgba(226,187,134,0.16),transparent_65%)]" />
          <div className="relative flex items-center justify-between text-[10px] tracking-[0.28em] uppercase text-[#ece8df]/55 mb-2">
            <span>Constellation of Wishes</span>
            <span className="font-serif italic normal-case tracking-normal text-xs">悬停查看 · 点击打开</span>
          </div>
          <WishConstellation wishes={wishes} />
          <div className="relative pt-3 border-t border-[#ece8df]/10">
            <ConstellationLegend />
          </div>
        </motion.div>
      </header>

      {/* ==================== 2. 六种生命状态书签栏（移动端单行横向滑动） ==================== */}
      <div className="flex flex-nowrap sm:flex-wrap gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
        <StatusPill active={statusFilter === "all"} onClick={() => setStatusFilter("all")}>
          全部 <span className="opacity-60 tabular-nums">{statusCounts.all || 0}</span>
        </StatusPill>
        {WISH_STATUS_LIST.map((st) => (
          <StatusPill key={st.key} active={statusFilter === st.key} onClick={() => setStatusFilter(st.key)}>
            {st.label} <span className="opacity-60 tabular-nums">{statusCounts[st.key] || 0}</span>
          </StatusPill>
        ))}
      </div>

      {/* 状态温和注解 */}
      {statusFilter !== "all" && (
        <p className="text-xs text-ink-muted -mt-3 pl-0.5">
          {WISH_STATUS_LIST.find((s) => s.key === statusFilter)?.gentleHint}
        </p>
      )}

      {/* ==================== 3. 搜索、分类筛选与视图切换 ==================== */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索清单标题、动机、标签或备注…"
              className="w-full pl-9 pr-8 py-2 text-sm bg-surface border border-hairline rounded-[6px] text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="按分类筛选"
            className="px-3 py-2 text-xs sm:text-sm bg-surface border border-hairline rounded-[6px] text-ink-secondary focus:outline-none focus:border-accent-moss"
          >
            <option value="all">所有分类</option>
            <optgroup label="核心人生维度">
              {CORE_CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.name}
                </option>
              ))}
            </optgroup>
            {customCategories.length > 0 && (
              <optgroup label="我的自定义分类">
                {customCategories.map((cc) => (
                  <option key={cc.id} value={cc.id}>
                    {cc.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) =>
              setPriorityFilter(e.target.value as WishPriority | "all")
            }
            aria-label="按心意程度筛选"
            className="px-3 py-2 text-xs sm:text-sm bg-surface border border-hairline rounded-[6px] text-ink-secondary focus:outline-none focus:border-accent-moss"
          >
            <option value="all">全部向往程度</option>
            {WISH_PRIORITY_LIST.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        {/* 网格 / 列表双视图切换器 */}
        <div className="inline-flex items-center self-end lg:self-auto bg-surface border border-hairline rounded-[6px] p-0.5">
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-[6px] transition-colors ${
              viewMode === "grid" ? "text-ink font-medium" : "text-ink-muted hover:text-ink"
            }`}
          >
            {viewMode === "grid" && (
              <motion.span layoutId="wish-view-pill" className="absolute inset-0 rounded-[6px] bg-subtle" transition={{ type: "spring", stiffness: 400, damping: 32 }} />
            )}
            <LayoutGrid className="relative w-3.5 h-3.5" />
            <span className="relative">画册网格</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-[6px] transition-colors ${
              viewMode === "list" ? "text-ink font-medium" : "text-ink-muted hover:text-ink"
            }`}
          >
            {viewMode === "list" && (
              <motion.span layoutId="wish-view-pill" className="absolute inset-0 rounded-[6px] bg-subtle" transition={{ type: "spring", stiffness: 400, damping: 32 }} />
            )}
            <List className="relative w-3.5 h-3.5" />
            <span className="relative">目录列表</span>
          </button>
        </div>
      </div>

      {/* ==================== 4. 愿望内容展示区（空状态 / 网格视图 / 列表视图） ==================== */}
      {filteredWishes.length === 0 ? (
        <div className="py-16 px-6 bg-surface border border-hairline rounded-[8px] text-center space-y-4">
          <p className="font-serif text-lg text-ink">
            {wishes.length === 0
              ? "你的个人清单还在等待第一颗心动的种子"
              : "当前筛选条件下暂无愿望条目"}
          </p>
          <p className="text-xs sm:text-sm text-ink-secondary max-w-md mx-auto leading-relaxed">
            {wishes.length === 0
              ? "你可以直接记下脑海里盘旋已久的愿望，或者去「探索人生」翻翻那 108 种生活可能性。"
              : "试试切换其他状态标签或清空关键词。"}
          </p>
          <div className="flex items-center justify-center gap-3 pt-1">
            {wishes.length === 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => setOpenCreateModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm rounded bg-accent-moss text-white"
                >
                  <Plus className="w-4 h-4" />
                  <span>创建第一件愿望</span>
                </button>
                <Link
                  href="/discover"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm rounded border border-hairline bg-canvas hover:bg-subtle text-ink"
                >
                  <Compass className="w-4 h-4" />
                  <span>去探索灵感库</span>
                </Link>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("all");
                  setCategoryFilter("all");
                  setPriorityFilter("all");
                  setSearchQuery("");
                }}
                className="px-4 py-2 text-xs rounded border border-hairline bg-canvas hover:bg-subtle text-ink"
              >
                查看全部愿望
              </button>
            )}
          </div>
        </div>
      ) : viewMode === "grid" ? (
        /* ---------- 画册网格视图 ---------- */
        <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence mode="popLayout">
          {filteredWishes.map((wish, idx) => (
            <motion.article
              key={wish.id}
              layout
              initial={{ opacity: 0, y: 30, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.2 } }}
              transition={{ type: "spring", stiffness: 220, damping: 26, delay: Math.min(idx, 8) * 0.04 }}
              whileHover={{ y: -6 }}
              className={`group flex flex-col paper-card rounded-[14px] overflow-hidden shadow-paper hover:shadow-elevated transition-shadow duration-500 ${
                wish.status === "released" ? "opacity-70 grayscale" : ""
              }`}
            >
              <Link href={`/my-list/detail?id=${encodeURIComponent(wish.id)}`} className="block relative overflow-hidden">
                <EditorialCover
                  src={wish.coverImage}
                  alt={wish.title}
                  category={wish.category}
                  aspectClassName="aspect-[16/10]"
                  className="transition-transform duration-[1.4s] ease-editorial group-hover:scale-[1.08]"
                />
                <div className="absolute top-3 left-3">
                  <span className="px-2.5 py-0.5 text-[11px] rounded-[4px] bg-surface/92 text-ink border border-hairline backdrop-blur-sm">
                    {resolveCategoryName(wish.category, customCategories)}
                  </span>
                </div>
                <div className="absolute top-3 right-3">
                  <span className="px-2 py-0.5 text-[10px] rounded-[4px] bg-surface/90 text-ink-secondary border border-hairline backdrop-blur-sm">
                    {WISH_PRIORITY_MAP[wish.priority]?.label}
                  </span>
                </div>
              </Link>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <WishStatusBadge status={wish.status} />
                    {wish.targetTime && (
                      <span className="text-[11px] text-ink-muted truncate max-w-[130px]">
                        {wish.targetTime}
                      </span>
                    )}
                  </div>

                  <Link
                    href={`/my-list/detail?id=${encodeURIComponent(wish.id)}`}
                    className="block font-serif text-lg text-ink group-hover:text-accent-moss transition-colors leading-snug"
                  >
                    {wish.title}
                  </Link>

                  {(wish.whyWantToDo || wish.description) && (
                    <p className="text-xs sm:text-sm text-ink-secondary line-clamp-2 leading-relaxed">
                      {wish.whyWantToDo || wish.description}
                    </p>
                  )}
                </div>

                <div className="space-y-3 pt-3 border-t border-hairline">
                  {wish.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {wish.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="text-[11px] text-ink-muted bg-canvas px-2 py-0.5 rounded border border-hairline"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <select
                        value={wish.status}
                        onChange={(e) =>
                          updateWish(wish.id, {
                            status: e.target.value as WishStatus,
                          })
                        }
                        aria-label="快捷更改愿望状态"
                        className="px-2 py-1 text-xs bg-canvas border border-hairline rounded text-ink-secondary focus:outline-none focus:border-accent-moss"
                      >
                        {WISH_STATUS_LIST.map((st) => (
                          <option key={st.key} value={st.key}>
                            {st.label}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => setEditingWish(wish)}
                        className="p-1.5 text-ink-muted hover:text-ink rounded hover:bg-subtle"
                        title="编辑愿望"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingWish(wish)}
                        className="p-1.5 text-ink-muted hover:text-red-700 rounded hover:bg-subtle"
                        title="删除愿望"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <Link
                      href={`/my-list/detail?id=${encodeURIComponent(wish.id)}`}
                      className="inline-flex items-center gap-1 text-xs text-accent-moss font-medium hover:underline"
                    >
                      <span>打开详情</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </motion.article>
          ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        /* ---------- 目录索引列表视图 ---------- */
        <div className="bg-surface border border-hairline rounded-[8px] divide-y divide-hairline overflow-hidden shadow-paper">
          {filteredWishes.map((wish) => (
            <div
              key={wish.id}
              className="p-4 sm:px-6 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-subtle/35 transition-colors"
            >
              <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                <Link href={`/my-list/detail?id=${encodeURIComponent(wish.id)}`} className="shrink-0">
                  <EditorialCover
                    src={wish.coverImage}
                    alt={wish.title}
                    category={wish.category}
                    aspectClassName="aspect-[4/3]"
                    className="w-20 sm:w-24 rounded-[4px]"
                  />
                </Link>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <WishStatusBadge status={wish.status} />
                    <span className="text-ink-muted">
                      {resolveCategoryName(wish.category, customCategories)}
                    </span>
                    <span className="text-ink-muted">·</span>
                    <span className="text-ink-muted">
                      {WISH_PRIORITY_MAP[wish.priority]?.label}
                    </span>
                    {wish.targetTime && (
                      <>
                        <span className="text-ink-muted">·</span>
                        <span className="text-ink-muted">
                          {wish.targetTime}
                        </span>
                      </>
                    )}
                  </div>

                  <Link
                    href={`/my-list/detail?id=${encodeURIComponent(wish.id)}`}
                    className="block text-sm sm:text-base font-medium text-ink hover:text-accent-moss transition-colors truncate"
                  >
                    {wish.title}
                  </Link>

                  {(wish.nextAction || wish.whyWantToDo) && (
                    <p className="text-xs text-ink-secondary truncate">
                      {wish.nextAction
                        ? `下一步：${wish.nextAction}`
                        : wish.whyWantToDo}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 shrink-0">
                <select
                  value={wish.status}
                  onChange={(e) =>
                    updateWish(wish.id, {
                      status: e.target.value as WishStatus,
                    })
                  }
                  aria-label="修改状态"
                  className="px-2.5 py-1.5 text-xs bg-canvas border border-hairline rounded text-ink-secondary"
                >
                  {WISH_STATUS_LIST.map((st) => (
                    <option key={st.key} value={st.key}>
                      {st.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setEditingWish(wish)}
                  className="p-1.5 text-ink-muted hover:text-ink rounded border border-hairline bg-canvas"
                  title="编辑"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeletingWish(wish)}
                  className="p-1.5 text-ink-muted hover:text-red-700 rounded border border-hairline bg-canvas"
                  title="删除"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <Link
                  href={`/my-list/detail?id=${encodeURIComponent(wish.id)}`}
                  className="px-3 py-1.5 text-xs rounded bg-accent-moss-soft text-accent-moss font-medium"
                >
                  详情 →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 创建/编辑愿望弹窗 */}
      <WishFormModal
        open={openCreateModal || Boolean(editingWish)}
        onClose={() => {
          setOpenCreateModal(false);
          setEditingWish(null);
        }}
        existingWish={editingWish}
      />

      {/* 新建自定义分类小弹窗 */}
      <EditorialModal
        open={openCategoryModal}
        onClose={() => setOpenCategoryModal(false)}
        title="创建私人愿望分类"
        subtitle="CUSTOM CURATION CATEGORY"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCreateCategory} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1.5">
              分类名称 <span className="text-accent-ochre">*</span>
            </label>
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="例如：十年慢事 / 和妈妈一起 / 城市散步学"
              className="w-full px-3.5 py-2 text-sm bg-canvas border border-hairline rounded text-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1.5">
              分类寄语（选填）
            </label>
            <input
              type="text"
              value={newCatDesc}
              onChange={(e) => setNewCatDesc(e.target.value)}
              placeholder="一句话描述这个私人分类的意义"
              className="w-full px-3.5 py-2 text-sm bg-canvas border border-hairline rounded text-ink"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setOpenCategoryModal(false)}
              className="px-4 py-2 text-xs rounded border border-hairline text-ink-secondary"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs rounded bg-accent-moss text-white"
            >
              保存分类
            </button>
          </div>
        </form>
      </EditorialModal>

      {/* 删除确认弹窗 */}
      <EditorialModal
        open={Boolean(deletingWish)}
        onClose={() => setDeletingWish(null)}
        title="确认移除这项愿望？"
        subtitle="CONFIRM REMOVAL"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-secondary leading-relaxed">
            你即将从清单中彻底删除「{deletingWish?.title}」。
            <br />
            小提示：如果只是你的心意发生了变化，其实可以将它设为{" "}
            <strong className="text-ink">「已不再向往」</strong> 或{" "}
            <strong className="text-ink">「暂时搁置」</strong>
            ，留下一份诚实的自我认知轨迹。
          </p>
          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setDeletingWish(null)}
              className="px-3.5 py-2 text-xs rounded border border-hairline text-ink-secondary"
            >
              取消
            </button>
            {deletingWish && deletingWish.status !== "released" && (
              <button
                type="button"
                onClick={async () => {
                  await updateWish(
                    deletingWish.id,
                    { status: "released" },
                    "心意变化，温柔释怀"
                  );
                  setDeletingWish(null);
                }}
                className="px-3.5 py-2 text-xs rounded border border-accent-slate text-accent-slate bg-accent-slate-soft"
              >
                改为「已不再向往」
              </button>
            )}
            <button
              type="button"
              onClick={async () => {
                if (deletingWish) {
                  await deleteWish(deletingWish.id);
                  setDeletingWish(null);
                }
              }}
              className="px-4 py-2 text-xs rounded bg-red-700 text-white hover:bg-red-800"
            >
              确认彻底删除
            </button>
          </div>
        </div>
      </EditorialModal>
    </div>
  );
}

function StatusPill({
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
          layoutId="wish-status-pill"
          className="absolute inset-0 rounded-full bg-ink"
          transition={{ type: "spring", stiffness: 400, damping: 32 }}
        />
      )}
      <span className="relative inline-flex items-center gap-1.5">{children}</span>
    </button>
  );
}
