"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bookmark,
  Check,
  Clock,
  EyeOff,
  PenLine,
  Plus,
  Sparkles,
  Wallet,
} from "lucide-react";
import { EditorialCover } from "@/components/ui/EditorialCover";
import { EditorialModal } from "@/components/ui/EditorialModal";
import { useAtlas } from "@/context/AtlasContext";
import { CORE_CATEGORY_MAP } from "@/lib/constants";
import { InspirationItem } from "@/types/atlas";

interface InspirationDetailModalProps {
  inspiration: InspirationItem | null;
  open: boolean;
  onClose: () => void;
  onCustomizeCollect: (insp: InspirationItem) => void;
}

/**
 * 人生灵感详情抽屉弹窗：杂志专题内页式阅读体验
 */
export function InspirationDetailModal({
  inspiration,
  open,
  onClose,
  onCustomizeCollect,
}: InspirationDetailModalProps) {
  const {
    atlas,
    collectInspiration,
    toggleBookmarkInspiration,
    skipInspiration,
  } = useAtlas();

  if (!inspiration) return null;

  const catMeta = CORE_CATEGORY_MAP[inspiration.category];
  const matchedWish = atlas?.wishes.find(
    (w) => w.sourceInspirationId === inspiration.id
  );
  const isBookmarked =
    atlas?.profile.bookmarkedInspirationIds.includes(inspiration.id) ?? false;

  return (
    <EditorialModal
      open={open}
      onClose={onClose}
      title={inspiration.title}
      subtitle={`${catMeta.englishLabel} · ${inspiration.id.toUpperCase()}`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-6">
        {/* 封面画幅 */}
        <EditorialCover
          src={inspiration.coverImage}
          alt={inspiration.title}
          category={inspiration.category}
          catalogCode={inspiration.id.toUpperCase()}
          aspectClassName="aspect-[16/9]"
          className="rounded-[6px] border border-hairline"
        />

        {/* 核心元信息条 */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-canvas rounded-[6px] border border-hairline text-xs">
          <div>
            <span className="text-ink-muted block mb-0.5">所属领域</span>
            <span className="font-medium text-ink">{catMeta.name}</span>
          </div>
          <div>
            <span className="text-ink-muted flex items-center gap-1 mb-0.5">
              <Clock className="w-3 h-3" /> 大致时间投入
            </span>
            <span className="font-medium text-ink">
              {inspiration.timeCommitment}
            </span>
          </div>
          <div>
            <span className="text-ink-muted flex items-center gap-1 mb-0.5">
              <Wallet className="w-3 h-3" /> 预算范围参考
            </span>
            <span className="font-medium text-ink">
              {inspiration.budgetRange}
            </span>
          </div>
          <div>
            <span className="text-ink-muted flex items-center gap-1 mb-0.5">
              <Sparkles className="w-3 h-3" /> 难度参考（自评）
            </span>
            <span className="font-medium text-ink">
              {inspiration.difficulty}
            </span>
          </div>
        </div>

        {/* 内容描述 */}
        <div>
          <p className="text-sm sm:text-base text-ink leading-relaxed">
            {inspiration.description}
          </p>
        </div>

        {/* 为什么值得尝试 & 可以如何实现 */}
        <div className="space-y-4 border-t border-b border-hairline py-5">
          <div>
            <h3 className="text-xs font-medium tracking-widest uppercase text-accent-moss mb-1.5">
              为什么值得尝试
            </h3>
            <p className="text-sm text-ink-secondary leading-relaxed">
              {inspiration.whyWorthIt}
            </p>
          </div>
          <div>
            <h3 className="text-xs font-medium tracking-widest uppercase text-accent-slate mb-1.5">
              可以如何实现（温和的第一步）
            </h3>
            <p className="text-sm text-ink-secondary leading-relaxed">
              {inspiration.howToStart}
            </p>
          </div>
        </div>

        {/* 相关标签与免责声明 */}
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {inspiration.tags.map((tag) => (
              <span
                key={tag}
                className="px-2.5 py-0.5 text-xs bg-subtle text-ink-secondary rounded-[4px]"
              >
                #{tag}
              </span>
            ))}
          </div>
          <p className="text-[11px] text-ink-muted">
            注：所有灵感均为开放式生活提案，并非“人生必做标准”。你随时可以按自己的条件改写或跳过。
          </p>
        </div>

        {/* 底部交互操作组 */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleBookmarkInspiration(inspiration.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs rounded border transition-colors ${
                isBookmarked
                  ? "border-accent-ochre bg-accent-ochre-soft text-accent-ochre"
                  : "border-hairline text-ink-secondary hover:bg-subtle"
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{isBookmarked ? "已收藏灵感" : "收藏备忘"}</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                await skipInspiration(inspiration.id);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs rounded border border-hairline text-ink-muted hover:text-ink hover:bg-subtle transition-colors"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>暂不考虑（跳过）</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onCustomizeCollect(inspiration);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm rounded border border-hairline bg-canvas hover:bg-subtle text-ink transition-colors"
            >
              <PenLine className="w-3.5 h-3.5" />
              <span>自定义修改后收藏</span>
            </button>

            {matchedWish ? (
              <Link
                href={`/my-list/detail?id=${encodeURIComponent(matchedWish.id)}`}
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm rounded bg-accent-moss-soft text-accent-moss border border-accent-moss/30 font-medium"
              >
                <Check className="w-4 h-4" />
                <span>已在清单 · 查看</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  await collectInspiration(inspiration);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm rounded bg-accent-moss text-white hover:opacity-95 transition-opacity"
              >
                <Plus className="w-4 h-4" />
                <span>收入我的清单</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </EditorialModal>
  );
}
