"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  MapPin,
  Pencil,
  Share2,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { MemoryCardGeneratorModal } from "@/components/memories/MemoryCardGeneratorModal";
import { MemoryFormModal } from "@/components/memories/MemoryFormModal";
import { EditorialCover } from "@/components/ui/EditorialCover";
import { useAtlas } from "@/context/AtlasContext";
import { formatEditorialDate } from "@/lib/utils";

export function MemoryDetailView({ memoryId }: { memoryId: string }) {
  const router = useRouter();
  const { atlas, isLoading, deleteMemory } = useAtlas();

  const [openEditModal, setOpenEditModal] = useState(false);
  const [openCardModal, setOpenCardModal] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  if (isLoading && !atlas) {
    return (
      <div className="py-24 text-center text-sm text-ink-secondary">
        正在展开这段人生记忆……
      </div>
    );
  }

  const memory = atlas?.memories.find((m) => m.id === memoryId);
  const linkedWish = memory?.linkedWishId
    ? atlas?.wishes.find((w) => w.id === memory.linkedWishId)
    : null;

  if (!memory) {
    return (
      <div className="py-20 text-center space-y-4">
        <p className="font-serif text-xl text-ink">未找到该经历档案</p>
        <Link
          href="/memories"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs rounded bg-accent-moss text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>返回人生档案</span>
        </Link>
      </div>
    );
  }

  const activePhoto =
    memory.photos[activePhotoIndex] || memory.photos[0] || null;

  return (
    <div className="max-w-4xl mx-auto space-y-8 sm:space-y-10 animate-atlas-in">
      {/* 顶部动作栏 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/memories"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-ink-secondary hover:text-ink py-1"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>返回人生档案</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOpenCardModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-1.5 text-xs rounded bg-accent-moss text-white hover:opacity-95 transition-opacity"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>生成记忆卡</span>
          </button>
          <button
            type="button"
            onClick={() => setOpenEditModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs rounded border border-hairline bg-surface hover:bg-subtle text-ink"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>编辑</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              if (
                window.confirm(`确认删除人生档案《${memory.title}》吗？`)
              ) {
                await deleteMemory(memory.id);
                router.push("/memories");
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs rounded border border-hairline bg-surface hover:bg-subtle text-ink-muted hover:text-red-700"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>删除</span>
          </button>
        </div>
      </div>

      {/* 私人数字档案馆装帧内页 */}
      <article className="bg-surface border border-hairline rounded-[8px] shadow-paper overflow-hidden">
        <div className="px-5 sm:px-12 pt-6 sm:pt-10 pb-5 sm:pb-6 border-b border-hairline space-y-3.5 sm:space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-ink-muted font-serif tracking-[0.18em] uppercase">
            <span>ARCHIVE RECORD · {memory.archiveNo}</span>
            <span>PRIVATE COLLECTION</span>
          </div>

          <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-medium text-ink leading-snug">
            {memory.title}
          </h1>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-secondary pt-1">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-ink-muted" />
              {formatEditorialDate(memory.occurredAt)}
            </span>
            {memory.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-ink-muted" />
                {memory.location}
              </span>
            )}
            {memory.companions && (
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-ink-muted" />
                {memory.companions}
              </span>
            )}
            {memory.seasonNote && (
              <span className="text-ink-muted">· {memory.seasonNote}</span>
            )}
          </div>
        </div>

        {/* 私人相册画幅展示 */}
        {activePhoto && (
          <div className="px-4 sm:px-12 pt-6 sm:pt-8 space-y-3">
            <div className="p-2 sm:p-3 bg-canvas border border-hairline rounded-[6px]">
              <EditorialCover
                src={activePhoto.url}
                alt={activePhoto.caption || memory.title}
                catalogCode={memory.archiveNo}
                aspectClassName="aspect-[4/3] sm:aspect-[16/10]"
                className="rounded-[4px]"
              />
              {activePhoto.caption && (
                <p className="text-xs text-ink-muted text-center pt-2.5 pb-0.5 font-serif">
                  ▲ {activePhoto.caption}
                </p>
              )}
            </div>

            {memory.photos.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                {memory.photos.map((ph, idx) => (
                  <button
                    key={ph.id}
                    type="button"
                    onClick={() => setActivePhotoIndex(idx)}
                    className={`w-20 sm:w-24 shrink-0 rounded overflow-hidden border transition-all ${
                      idx === activePhotoIndex
                        ? "border-accent-moss ring-1 ring-accent-moss"
                        : "border-hairline opacity-70 hover:opacity-100"
                    }`}
                  >
                    <EditorialCover
                      src={ph.url}
                      alt={ph.caption || `图片 ${idx + 1}`}
                      aspectClassName="aspect-[4/3]"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 经历叙事与内心感受 */}
        <div className="px-5 sm:px-12 py-6 sm:py-10 space-y-7 sm:space-y-8">
          <div className="space-y-3">
            <h2 className="text-xs font-medium tracking-widest uppercase text-ink-muted">
              经历纪实
            </h2>
            <div className="text-sm sm:text-base text-ink leading-[1.95] whitespace-pre-line">
              {memory.story}
            </div>
          </div>

          {memory.feelings && (
            <div className="p-5 sm:p-6 bg-canvas border-l-2 border-accent-moss rounded-r-[6px] space-y-2">
              <p className="text-xs font-medium tracking-widest uppercase text-accent-moss">
                当时的内心感受
              </p>
              <p className="font-serif text-base sm:text-lg text-ink leading-relaxed whitespace-pre-line">
                「{memory.feelings}」
              </p>
            </div>
          )}

          {memory.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-2">
              {memory.tags.map((t) => (
                <span
                  key={t}
                  className="text-xs px-2.5 py-0.5 bg-canvas border border-hairline rounded text-ink-muted"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}

          <div className="pt-6 border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {linkedWish ? (
              <Link
                href={`/my-list/detail?id=${encodeURIComponent(linkedWish.id)}`}
                className="inline-flex items-center gap-2 text-xs sm:text-sm text-accent-moss hover:underline"
              >
                <span>回溯最初的心愿：{linkedWish.title}</span>
                <ArrowUpRight className="w-4 h-4 shrink-0" />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                <Sparkles className="w-3.5 h-3.5 text-accent-ochre shrink-0" />
                <span>这段经历并非来自预设清单，而是生活馈赠的意外美好。</span>
              </span>
            )}

            <button
              type="button"
              onClick={() => setOpenCardModal(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 text-xs rounded border border-hairline bg-canvas hover:bg-subtle text-ink"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>制作高清人生记忆卡 →</span>
            </button>
          </div>
        </div>
      </article>

      <MemoryFormModal
        open={openEditModal}
        onClose={() => setOpenEditModal(false)}
        existingMemory={memory}
      />

      <MemoryCardGeneratorModal
        memory={memory}
        open={openCardModal}
        onClose={() => setOpenCardModal(false)}
      />
    </div>
  );
}
