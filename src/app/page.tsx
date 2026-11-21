"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Compass,
  Plus,
  RefreshCw,
} from "lucide-react";
import { InspirationDetailModal } from "@/components/discover/InspirationDetailModal";
import { EditorialCover } from "@/components/ui/EditorialCover";
import { WishFormModal } from "@/components/wishes/WishFormModal";
import { useAtlas } from "@/context/AtlasContext";
import { useAuth } from "@/context/AuthContext";
import { getDailyInspiration } from "@/data/inspirations";
import { CORE_CATEGORY_MAP } from "@/lib/constants";
import { formatEditorialDate, getTodayDateString } from "@/lib/utils";
import { InspirationItem } from "@/types/atlas";

/**
 * 极简生活杂志封面式首页
 * 严格遵循八段留白叙事节奏：
 * 1. 品牌与个人入口
 * 2. 主标题「你想怎样度过今天？」与产品理念
 * 3. 一张高质量人生体验摄影大图
 * 4. 今日灵感推荐
 * 5. 明确的探索入口
 * 6. 我的图鉴概览（My Atlas）
 * 7. 我们的共同图鉴概览（Our Atlas）
 * 8. 最近的人生经历
 */
export default function HomePage() {
  const { atlas, isLoading, error, collectInspiration } = useAtlas();
  const { user } = useAuth();

  const [dailyOffset, setDailyOffset] = useState(0);
  const [selectedInspiration, setSelectedInspiration] =
    useState<InspirationItem | null>(null);
  const [customizeTarget, setCustomizeTarget] =
    useState<InspirationItem | null>(null);

  const todayKey = useMemo(() => getTodayDateString(), []);

  const dailyInspiration = useMemo(() => {
    return getDailyInspiration(
      todayKey,
      dailyOffset,
      atlas?.profile.skippedInspirationIds || []
    );
  }, [todayKey, dailyOffset, atlas?.profile.skippedInspirationIds]);

  if (isLoading && !atlas) {
    return (
      <div className="py-28 text-center space-y-3">
        <p className="font-serif text-xs tracking-[0.26em] uppercase text-ink-muted">
          LIFE ATLAS
        </p>
        <p className="text-sm text-ink-secondary">正在翻开你的人生图鉴……</p>
      </div>
    );
  }

  const wishes = atlas?.wishes || [];
  const memories = atlas?.memories || [];
  const activeWishes = wishes.filter((w) => w.status !== "released");
  const previewWishes = [...activeWishes]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3);
  const recentMemories = [...memories]
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
    .slice(0, 2);

  const dailyInList = wishes.find(
    (w) => w.sourceInspirationId === dailyInspiration.id
  );
  const displayName = user?.nickname || atlas?.profile.nickname || "旅人";
  const avatarInitial = displayName.slice(0, 1);

  return (
    <div className="max-w-4xl mx-auto space-y-14 sm:space-y-16 animate-atlas-in">
      {error && (
        <div className="px-4 py-3 text-xs rounded border border-accent-ochre bg-accent-ochre-soft text-ink">
          {error}
        </div>
      )}

      {/* ==================== 1 & 2. 品牌个人入口 + 主标题扉页 ==================== */}
      <section className="space-y-5 pt-2">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-[11px] tracking-[0.22em] uppercase text-ink-muted font-serif">
            <span>LIFE ATLAS</span>
            <span>·</span>
            <span>{formatEditorialDate(todayKey)}</span>
          </div>

          <Link
            href={user ? "/profile" : "/auth"}
            className="inline-flex items-center gap-2.5 group"
            aria-label="进入个人中心"
          >
            <span className="text-xs text-ink-secondary group-hover:text-ink transition-colors">
              {user ? displayName : "登录 / 开启个人图鉴"}
            </span>
            <span className="w-8 h-8 rounded-full bg-accent-moss text-canvas font-serif text-xs flex items-center justify-center">
              {avatarInitial}
            </span>
          </Link>
        </div>

        <div className="space-y-3 pt-1">
          <h1 className="font-serif text-[32px] sm:text-5xl font-medium text-ink tracking-wide leading-[1.22]">
            你想怎样度过今天？
          </h1>
          <p className="text-sm sm:text-base text-ink-secondary leading-[1.85] max-w-2xl">
            一个人可以探索世界，两个人可以创造回忆，一家人可以留下属于彼此的共同人生。
          </p>
        </div>
      </section>

      {/* ==================== 3 & 4. 人生体验摄影大图 + 今日灵感推荐 ==================== */}
      <section className="space-y-6">
        <div
          onClick={() => setSelectedInspiration(dailyInspiration)}
          className="group cursor-pointer rounded-[10px] overflow-hidden border border-hairline bg-surface"
        >
          <EditorialCover
            src={dailyInspiration.coverImage}
            alt={dailyInspiration.title}
            category={dailyInspiration.category}
            catalogCode={dailyInspiration.id.toUpperCase()}
            aspectClassName="aspect-[16/9]"
          />
        </div>

        <div className="space-y-4 px-1">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <span className="font-serif tracking-[0.2em] uppercase text-ink-muted">
                TODAY&apos;S INSPIRATION
              </span>
              <span className="text-hairline">|</span>
              <span className="text-accent-moss font-medium">
                {CORE_CATEGORY_MAP[dailyInspiration.category].name}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setDailyOffset((n) => n + 1)}
              className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>换一则灵感</span>
            </button>
          </div>

          <h2
            onClick={() => setSelectedInspiration(dailyInspiration)}
            className="font-serif text-2xl sm:text-3xl font-medium text-ink leading-snug cursor-pointer hover:text-accent-moss transition-colors"
          >
            {dailyInspiration.title}
          </h2>

          <p className="text-sm sm:text-base text-ink-secondary leading-[1.85]">
            {dailyInspiration.description}
          </p>

          <p className="text-xs sm:text-sm text-ink-muted border-l-2 border-accent-moss/40 pl-3.5 leading-relaxed">
            {dailyInspiration.whyWorthIt}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {dailyInList ? (
              <Link
                href={`/my-list/detail?id=${encodeURIComponent(dailyInList.id)}`}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm rounded-[6px] bg-accent-moss-soft text-accent-moss font-medium"
              >
                <Check className="w-4 h-4" />
                <span>已在我的图鉴中</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => collectInspiration(dailyInspiration)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm rounded-[6px] bg-accent-moss text-canvas hover:opacity-95 transition-opacity"
              >
                <Plus className="w-4 h-4" />
                <span>收入我的图鉴</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSelectedInspiration(dailyInspiration)}
              className="px-4 py-2.5 text-xs sm:text-sm rounded-[6px] border border-hairline bg-surface hover:bg-subtle text-ink-secondary transition-colors"
            >
              阅读完整体验
            </button>
          </div>
        </div>
      </section>

      {/* ==================== 5. 明确的探索入口 ==================== */}
      <section className="border-t border-hairline pt-12">
        <Link
          href="/discover"
          className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-7 rounded-[10px] bg-surface border border-hairline hover:border-accent-moss/60 transition-colors"
        >
          <div className="space-y-1.5">
            <p className="font-serif text-[11px] uppercase tracking-[0.22em] text-accent-moss">
              EXPLORE LIFE
            </p>
            <h3 className="font-serif text-xl sm:text-2xl text-ink group-hover:text-accent-moss transition-colors">
              翻阅完整的人生体验库
            </h3>
            <p className="text-xs sm:text-sm text-ink-secondary">
              按心境分类漫游、随机遇见灵感，发现那些值得亲身经历的小事与远方。
            </p>
          </div>
          <span className="inline-flex items-center gap-2 text-sm font-medium text-accent-moss shrink-0">
            <Compass className="w-4 h-4" />
            <span>去探索</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      </section>

      {/* ==================== 6 & 7. 我的图鉴概览 & 我们的共同图鉴概览 ==================== */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* My Atlas 个人图鉴概览 */}
        <div className="p-6 sm:p-7 rounded-[10px] bg-surface border border-hairline flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-serif text-[11px] tracking-[0.22em] uppercase text-accent-moss">
                MY ATLAS · 我的人生
              </span>
              <span className="text-xs text-ink-muted">默认私密</span>
            </div>
            <h3 className="font-serif text-xl text-ink">我的图鉴</h3>
            <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
              安静收藏你的愿望、真实走过的经历，以及写给未来自己的信。
            </p>

            {previewWishes.length > 0 ? (
              <ul className="pt-2 space-y-2 border-t border-hairline">
                {previewWishes.map((w) => (
                  <li key={w.id}>
                    <Link
                      href={`/my-list/detail?id=${encodeURIComponent(w.id)}`}
                      className="flex items-center justify-between gap-2 text-sm text-ink hover:text-accent-moss transition-colors py-0.5"
                    >
                      <span className="truncate">{w.title}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="pt-2 border-t border-hairline text-xs text-ink-muted">
                从一则心动的小体验开始，建立属于你自己的私人人生地图。
              </p>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-hairline text-xs">
            <div className="flex items-center gap-4 text-ink-secondary">
              <Link href="/my-list" className="hover:text-accent-moss">
                愿望
              </Link>
              <Link href="/memories" className="hover:text-accent-moss">
                经历
              </Link>
              <Link href="/future" className="hover:text-accent-moss">
                未来
              </Link>
            </div>
            <Link
              href="/my-list"
              className="inline-flex items-center gap-1 text-accent-moss font-medium"
            >
              <span>打开图鉴</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Our Atlas 共同图鉴概览 */}
        <div className="p-6 sm:p-7 rounded-[10px] bg-surface border border-hairline flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-serif text-[11px] tracking-[0.22em] uppercase text-accent-slate">
                OUR ATLAS · 共同人生
              </span>
              <span className="text-xs text-ink-muted">双人 · 家庭</span>
            </div>
            <h3 className="font-serif text-xl text-ink">我们的共同图鉴</h3>
            <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
              与伴侣或家人一起种下共同愿望、商量下次出发的计划，在同一段经历下各自写下属于自己的那一面回忆。
            </p>
            <div className="pt-2 border-t border-hairline text-xs text-ink-muted leading-relaxed">
              个人图鉴与共同图鉴天然隔离：只有你主动分享或共同创建的内容，才会出现在我们的图鉴里。
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-hairline text-xs">
            <span className="text-ink-muted">小程序端支持微信邀请共创</span>
            <Link
              href="/discover"
              className="inline-flex items-center gap-1 text-accent-slate font-medium hover:underline"
            >
              <span>寻找共创灵感</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* ==================== 8. 最近的人生经历 ==================== */}
      <section className="border-t border-hairline pt-12 space-y-6">
        <div className="flex items-baseline justify-between">
          <div>
            <p className="font-serif text-[11px] uppercase tracking-[0.22em] text-ink-muted">
              RECENT MEMORIES
            </p>
            <h2 className="font-serif text-2xl text-ink mt-1">最近的人生经历</h2>
          </div>
          <Link
            href="/memories"
            className="text-xs text-ink-secondary hover:text-accent-moss inline-flex items-center gap-1"
          >
            <span>查看全部经历</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentMemories.length === 0 ? (
          <div className="p-8 rounded-[10px] bg-surface border border-hairline text-center space-y-3">
            <p className="text-sm text-ink-secondary">
              你的人生档案册刚刚翻开第一页。
            </p>
            <Link
              href="/memories"
              className="inline-block text-xs text-accent-moss font-medium hover:underline"
            >
              记下第一段真实经历 →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {recentMemories.map((mem) => (
              <Link
                key={mem.id}
                href={`/memories/detail?id=${encodeURIComponent(mem.id)}`}
                className="group block rounded-[10px] bg-surface border border-hairline overflow-hidden hover:border-ink-muted/60 transition-colors"
              >
                {mem.photos[0]?.url && (
                  <EditorialCover
                    src={mem.photos[0].url}
                    alt={mem.title}
                    catalogCode={mem.archiveNo}
                    aspectClassName="aspect-[16/10]"
                  />
                )}
                <div className="p-5 sm:p-6 space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-ink-muted font-serif">
                    <span>{formatEditorialDate(mem.occurredAt)}</span>
                    {mem.location && (
                      <span className="truncate max-w-[140px]">
                        {mem.location}
                      </span>
                    )}
                  </div>
                  <h3 className="font-serif text-lg text-ink group-hover:text-accent-moss transition-colors leading-snug">
                    {mem.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-ink-secondary line-clamp-2 leading-relaxed">
                    {mem.story}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 体验详情与改写收藏弹窗 */}
      <InspirationDetailModal
        inspiration={selectedInspiration}
        open={Boolean(selectedInspiration)}
        onClose={() => setSelectedInspiration(null)}
        onCustomizeCollect={(insp) => setCustomizeTarget(insp)}
      />

      <WishFormModal
        open={Boolean(customizeTarget)}
        onClose={() => setCustomizeTarget(null)}
        fromInspiration={customizeTarget}
      />
    </div>
  );
}
