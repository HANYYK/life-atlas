"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Calendar,
  CheckSquare,
  Pencil,
  Plus,
  Sparkles,
  Square,
  Trash2,
  Wallet,
} from "lucide-react";
import { MemoryFormModal } from "@/components/memories/MemoryFormModal";
import { EditorialCover } from "@/components/ui/EditorialCover";
import { WishStatusBadge } from "@/components/ui/WishStatusBadge";
import { WishFormModal } from "@/components/wishes/WishFormModal";
import { useAtlas } from "@/context/AtlasContext";
import {
  resolveCategoryName,
  WISH_PRIORITY_MAP,
  WISH_STATUS_LIST,
  WISH_STATUS_MAP,
} from "@/lib/constants";
import { formatEditorialDate, generateId } from "@/lib/utils";
import { WishStatus } from "@/types/atlas";

export function WishDetailView({ wishId }: { wishId: string }) {
  const router = useRouter();
  const {
    atlas,
    isLoading,
    updateWish,
    deleteWish,
    toggleWishPreparation,
    notify,
  } = useAtlas();

  const [openEditModal, setOpenEditModal] = useState(false);
  const [openRecordMemoryModal, setOpenRecordMemoryModal] = useState(false);
  const [newPrepInput, setNewPrepInput] = useState("");
  const [statusNoteInput, setStatusNoteInput] = useState("");

  if (isLoading && !atlas) {
    return (
      <div className="py-24 text-center text-sm text-ink-secondary">
        正在展开愿望档案……
      </div>
    );
  }

  const wish = atlas?.wishes.find((w) => w.id === wishId);
  const linkedMemories =
    atlas?.memories.filter((m) => m.linkedWishId === wishId) || [];

  if (!wish) {
    return (
      <div className="py-20 text-center space-y-4">
        <p className="font-serif text-xl text-ink">未找到该愿望记录</p>
        <p className="text-xs text-ink-muted">
          它可能已被移除，或链接地址有误。
        </p>
        <Link
          href="/my-list"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs rounded bg-accent-moss text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>返回我的清单</span>
        </Link>
      </div>
    );
  }

  const categoryLabel = resolveCategoryName(
    wish.category,
    atlas?.profile.customCategories
  );

  async function handleQuickAddPrep(e: React.FormEvent) {
    e.preventDefault();
    const clean = newPrepInput.trim();
    if (!clean || !wish) return;
    await updateWish(wish.id, {
      preparations: [
        ...wish.preparations,
        { id: generateId("prep"), text: clean, done: false },
      ],
    });
    setNewPrepInput("");
  }

  async function handleRemovePrep(prepId: string) {
    if (!wish) return;
    await updateWish(wish.id, {
      preparations: wish.preparations.filter((p) => p.id !== prepId),
    });
  }

  async function handleStatusChange(nextStatus: WishStatus) {
    if (!wish || nextStatus === wish.status) return;
    await updateWish(wish.id, { status: nextStatus }, statusNoteInput);
    setStatusNoteInput("");
    notify(
      `状态已更新为「${WISH_STATUS_MAP[nextStatus].label}」`,
      "default"
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 sm:space-y-10 animate-atlas-in">
      {/* 顶部返回与编辑动作栏 */}
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/my-list"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-ink-secondary hover:text-ink transition-colors py-1"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>返回我的清单</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOpenEditModal(true)}
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 sm:py-1.5 text-xs rounded border border-hairline bg-surface hover:bg-subtle text-ink transition-colors"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>编辑</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              if (window.confirm(`确定要从清单中删除「${wish.title}」吗？`)) {
                await deleteWish(wish.id);
                router.push("/my-list");
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs rounded border border-hairline bg-surface hover:bg-subtle text-ink-muted hover:text-red-700 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>删除</span>
          </button>
        </div>
      </div>

      {/* 1. 封面和标题 */}
      <header className="bg-surface border border-hairline rounded-[8px] overflow-hidden shadow-paper">
        <EditorialCover
          src={wish.coverImage}
          alt={wish.title}
          category={wish.category}
          aspectClassName="aspect-[16/10] sm:aspect-[21/9]"
        />
        <div className="p-5 sm:p-8 space-y-3.5 sm:space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <WishStatusBadge status={wish.status} />
            <span className="px-2.5 py-0.5 rounded-[4px] bg-subtle text-ink-secondary">
              {categoryLabel}
            </span>
            <span className="px-2.5 py-0.5 rounded-[4px] bg-canvas border border-hairline text-ink-secondary">
              向往度：{WISH_PRIORITY_MAP[wish.priority]?.label}
            </span>
            <span className="text-ink-muted sm:ml-auto">
              收录于 {formatEditorialDate(wish.createdAt)}
            </span>
          </div>

          <h1 className="font-serif text-xl sm:text-3xl font-medium text-ink leading-snug">
            {wish.title}
          </h1>

          {wish.description && (
            <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
              {wish.description}
            </p>
          )}

          {wish.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {wish.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-xs px-2.5 py-0.5 bg-canvas border border-hairline rounded text-ink-muted"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* 9. 完成记录入口 */}
      <section className="p-5 sm:p-6 bg-surface border border-hairline rounded-[8px] shadow-paper flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium tracking-widest uppercase text-accent-moss flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5" />
            <span>从愿望到真实人生</span>
          </p>
          <h2 className="text-sm sm:text-base font-medium text-ink">
            {linkedMemories.length > 0
              ? `已关联 ${linkedMemories.length} 篇人生经历档案`
              : "当你真正经历了这件事，为它留下一份永久的人生档案吧"}
          </h2>
          <p className="text-xs text-ink-secondary">
            记录那天的照片、地点、故事与内心感受，还可生成专属「人生记忆卡」。
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOpenRecordMemoryModal(true)}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs sm:text-sm rounded-[6px] bg-accent-moss text-white hover:opacity-95 shrink-0 transition-opacity"
        >
          <Sparkles className="w-4 h-4" />
          <span>记录这段人生经历</span>
        </button>
      </section>

      {/* 已关联的人生档案回溯 */}
      {linkedMemories.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            已留存的关联人生档案
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {linkedMemories.map((mem) => (
              <Link
                key={mem.id}
                href={`/memories/detail?id=${encodeURIComponent(mem.id)}`}
                className="group p-4 bg-surface border border-hairline rounded-[6px] hover:border-accent-moss transition-colors space-y-2"
              >
                <div className="flex items-center justify-between text-xs text-ink-muted font-serif">
                  <span>
                    {mem.archiveNo} · {formatEditorialDate(mem.occurredAt)}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 group-hover:text-accent-moss" />
                </div>
                <p className="text-sm font-medium text-ink group-hover:text-accent-moss">
                  {mem.title}
                </p>
                <p className="text-xs text-ink-secondary line-clamp-2">
                  {mem.story}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 2 ~ 7. 内心追问与轻行动规划 */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6">
        <div className="md:col-span-7 space-y-5 sm:space-y-6">
          <section className="p-5 sm:p-6 bg-surface border border-hairline rounded-[8px] space-y-2">
            <h2 className="text-xs font-medium tracking-widest uppercase text-accent-moss">
              01 · 为什么想做这件事
            </h2>
            {wish.whyWantToDo ? (
              <p className="text-sm text-ink leading-relaxed whitespace-pre-line">
                {wish.whyWantToDo}
              </p>
            ) : (
              <p className="text-xs text-ink-muted italic">
                尚未填写初心动机。点击右上角「编辑」随时补充。
              </p>
            )}
          </section>

          <section className="p-5 sm:p-6 bg-surface border border-hairline rounded-[8px] space-y-2">
            <h2 className="text-xs font-medium tracking-widest uppercase text-accent-slate">
              02 · 期待获得什么体验
            </h2>
            {wish.expectedExperience ? (
              <p className="text-sm text-ink leading-relaxed whitespace-pre-line">
                {wish.expectedExperience}
              </p>
            ) : (
              <p className="text-xs text-ink-muted italic">
                不必设限，想象当自己身处其中时最期待感受到的气息或心境。
              </p>
            )}
          </section>

          <section className="p-5 sm:p-6 bg-surface border border-hairline rounded-[8px] space-y-5">
            <div className="space-y-2">
              <h2 className="text-xs font-medium tracking-widest uppercase text-ink-muted">
                03 · 下一步轻行动（非强制）
              </h2>
              {wish.nextAction ? (
                <p className="text-sm text-ink bg-canvas p-3.5 rounded border border-hairline leading-relaxed">
                  {wish.nextAction}
                </p>
              ) : (
                <p className="text-xs text-ink-muted">
                  暂无具体行动计划，安静收藏着也很好。
                </p>
              )}
            </div>

            <div className="space-y-3 border-t border-hairline pt-4">
              <h3 className="text-xs font-medium tracking-widest uppercase text-ink-muted">
                04 · 准备事项备忘
              </h3>

              {wish.preparations.length > 0 ? (
                <ul className="space-y-2">
                  {wish.preparations.map((prep) => (
                    <li
                      key={prep.id}
                      className="flex items-center justify-between gap-2 p-2.5 bg-canvas rounded border border-hairline"
                    >
                      <button
                        type="button"
                        onClick={() => toggleWishPreparation(wish.id, prep.id)}
                        className="flex items-center gap-2.5 text-left flex-1 py-0.5"
                      >
                        {prep.done ? (
                          <CheckSquare className="w-4 h-4 text-accent-moss shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-ink-muted shrink-0" />
                        )}
                        <span
                          className={`text-sm ${
                            prep.done
                              ? "line-through text-ink-muted"
                              : "text-ink"
                          }`}
                        >
                          {prep.text}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemovePrep(prep.id)}
                        className="text-ink-muted hover:text-ink p-1.5"
                        aria-label="删除准备项"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-ink-muted">
                  无需繁琐拆解任务，想到需要带什么或查什么时随手记在这里即可。
                </p>
              )}

              <form onSubmit={handleQuickAddPrep} className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={newPrepInput}
                  onChange={(e) => setNewPrepInput(e.target.value)}
                  placeholder="随手增加一项准备备忘…"
                  className="flex-1 px-3 py-2 text-xs bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3.5 py-2 text-xs rounded border border-hairline bg-canvas hover:bg-subtle text-ink-secondary shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>添加</span>
                </button>
              </form>
            </div>
          </section>

          <section className="p-5 sm:p-6 bg-surface border border-hairline rounded-[8px] space-y-2">
            <h2 className="text-xs font-medium tracking-widest uppercase text-ink-muted">
              05 · 个人私密备注
            </h2>
            {wish.personalNotes ? (
              <p className="text-sm text-ink-secondary leading-relaxed whitespace-pre-line">
                {wish.personalNotes}
              </p>
            ) : (
              <p className="text-xs text-ink-muted italic">暂无额外个人备注。</p>
            )}
          </section>
        </div>

        {/* 右栏：预计时间、预算与状态流转 */}
        <div className="md:col-span-5 space-y-5 sm:space-y-6">
          <section className="p-5 sm:p-6 bg-surface border border-hairline rounded-[8px] space-y-4">
            <h2 className="text-xs font-medium tracking-widest uppercase text-ink-muted">
              时间与预算参考
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <Calendar className="w-4 h-4 text-ink-muted mt-0.5 shrink-0" />
                <div>
                  <span className="text-xs text-ink-muted block">
                    预计什么时候实现
                  </span>
                  <span className="text-ink">
                    {wish.targetTime || "随缘不设限（未设强制日期）"}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Wallet className="w-4 h-4 text-ink-muted mt-0.5 shrink-0" />
                <div>
                  <span className="text-xs text-ink-muted block">预算范围</span>
                  <span className="text-ink">{wish.budget || "暂未设定"}</span>
                </div>
              </div>
            </div>
          </section>

          <section className="p-5 sm:p-6 bg-surface border border-hairline rounded-[8px] space-y-4">
            <div>
              <h2 className="text-xs font-medium tracking-widest uppercase text-ink-muted mb-1">
                状态修改
              </h2>
              <p className="text-xs text-ink-secondary">
                {WISH_STATUS_MAP[wish.status]?.gentleHint}
              </p>
            </div>

            <input
              type="text"
              value={statusNoteInput}
              onChange={(e) => setStatusNoteInput(e.target.value)}
              placeholder="可选：写一句状态变更时的心境批注…"
              className="w-full px-3 py-2 text-xs bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss"
            />

            <div className="grid grid-cols-2 gap-2">
              {WISH_STATUS_LIST.map((st) => {
                const active = wish.status === st.key;
                return (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => handleStatusChange(st.key)}
                    className={`px-3 py-2.5 text-xs rounded border text-left transition-colors ${
                      active
                        ? "border-accent-moss bg-accent-moss-soft text-accent-moss font-medium"
                        : "border-hairline bg-canvas hover:bg-subtle text-ink-secondary"
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>

            {wish.statusHistory.length > 0 && (
              <div className="pt-4 border-t border-hairline space-y-2.5">
                <p className="text-[11px] font-serif uppercase tracking-widest text-ink-muted">
                  心意流转轨迹
                </p>
                <ol className="space-y-2 text-xs">
                  {[...wish.statusHistory].reverse().map((log, idx) => (
                    <li
                      key={`${log.changedAt}-${idx}`}
                      className="text-ink-secondary border-l border-hairline pl-3 py-0.5"
                    >
                      <div className="flex items-center justify-between text-[11px] text-ink-muted">
                        <span>
                          {log.from
                            ? `${WISH_STATUS_MAP[log.from]?.label} → ${
                                WISH_STATUS_MAP[log.to]?.label
                              }`
                            : `收录为「${WISH_STATUS_MAP[log.to]?.label}」`}
                        </span>
                        <span>{formatEditorialDate(log.changedAt)}</span>
                      </div>
                      {log.note && (
                        <p className="text-xs text-ink mt-0.5">{log.note}</p>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </section>
        </div>
      </div>

      <WishFormModal
        open={openEditModal}
        onClose={() => setOpenEditModal(false)}
        existingWish={wish}
      />

      <MemoryFormModal
        open={openRecordMemoryModal}
        onClose={() => setOpenRecordMemoryModal(false)}
        preselectedWish={wish}
        onSaved={(memId) =>
          router.push(`/memories/detail?id=${encodeURIComponent(memId)}`)
        }
      />
    </div>
  );
}
