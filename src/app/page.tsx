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
import { motion } from "motion/react";
import {
  Counter,
  Magnetic,
  Marquee,
  ParallaxMedia,
  Reveal,
  SpotlightCard,
  SplitText,
  Stagger,
  StaggerItem,
} from "@/components/motion/primitives";
import { AtlasGlobe } from "@/components/effects/AtlasGlobe";
import { JourneyPaths } from "@/components/effects/JourneyPaths";
import { PhotoFan } from "@/components/effects/PhotoFan";
import { TerrainContour } from "@/components/effects/TerrainContour";
import { InspirationDetailModal } from "@/components/discover/InspirationDetailModal";
import { EditorialCover } from "@/components/ui/EditorialCover";
import { WishFormModal } from "@/components/wishes/WishFormModal";
import { useAtlas } from "@/context/AtlasContext";
import { useAuth } from "@/context/AuthContext";
import { ALL_INSPIRATIONS, getDailyInspiration } from "@/data/inspirations";
import { CORE_CATEGORIES, CORE_CATEGORY_MAP } from "@/lib/constants";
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
      <div className="py-32 flex flex-col items-center gap-5">
        <motion.span
          className="block h-px bg-ink"
          initial={{ width: 0 }}
          animate={{ width: 120 }}
          transition={{ duration: 1.2, ease: [0.65, 0, 0.35, 1], repeat: Infinity, repeatType: "reverse" }}
        />
        <p className="font-serif italic text-2xl text-ink">Life Atlas</p>
        <p className="text-xs tracking-[0.3em] text-ink-muted">正在翻开你的人生图鉴</p>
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
  const today = new Date(todayKey);
  const dayOfYear = Math.floor(
    (today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000
  );
  const weekday = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"][today.getDay()];
  const dailyCat = CORE_CATEGORY_MAP[dailyInspiration.category];

  // 首屏扇形相片：今日灵感 + 每个分类各取一张，共 5 张
  const fanPhotos = [dailyInspiration, ...CORE_CATEGORIES.map((c) =>
    ALL_INSPIRATIONS.find((x) => x.category === c.key && x.id !== dailyInspiration.id && x.coverImage)
  )]
    .filter((x): x is InspirationItem => Boolean(x && x.coverImage))
    .slice(0, 5)
    .map((x) => ({
      id: x.id,
      src: x.coverImage!.replace("w=1000", "w=700"),
      title: x.title.length > 12 ? `${x.title.slice(0, 12)}…` : x.title,
      caption: CORE_CATEGORY_MAP[x.category].name,
    }));

  const categoryReel = CORE_CATEGORIES.map((cat) => ({
    cat,
    img: (ALL_INSPIRATIONS.find((x) => x.category === cat.key && x.coverImage)?.coverImage || "").replace("w=1000", "w=240"),
  }));

  return (
    <div className="max-w-5xl mx-auto space-y-20 sm:space-y-28">
      {error && (
        <div className="px-4 py-3 text-xs rounded border border-accent-ochre bg-accent-ochre-soft text-ink">
          {error}
        </div>
      )}

      {/* ==================== 1 & 2. 首屏：等高线地形 × 扇形相片 ==================== */}
      <section className="bleed relative -mt-5 sm:-mt-10 min-h-[calc(100svh-3.5rem)] lg:min-h-screen overflow-hidden flex flex-col">
        <div className="absolute inset-0">
          <TerrainContour />
        </div>
        {/* 文字区柔光：让标题从地形中浮出来 */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_50%_at_22%_48%,var(--bg-canvas)_15%,transparent_100%)] opacity-90" />

        <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 pt-6 sm:pt-10 flex-1 flex flex-col">
          <motion.div
            className="flex items-center justify-between gap-4 pb-4 border-b border-ink/70"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.1 }}
          >
            <div className="flex items-center gap-3 text-[10px] sm:text-[11px] tracking-[0.26em] uppercase text-ink-secondary">
              <span className="font-semibold text-ink">Vol. {today.getFullYear()}</span>
              <span className="w-6 h-px bg-ink-muted" />
              <span>No. {String(dayOfYear).padStart(3, "0")}</span>
              <span className="hidden sm:inline w-6 h-px bg-ink-muted" />
              <span className="hidden sm:inline">{weekday}</span>
            </div>
            <Link href={user ? "/profile" : "/auth"} className="inline-flex items-center gap-2.5 group" aria-label="进入个人中心">
              <span className="hidden sm:inline ink-link text-xs text-ink-secondary group-hover:text-ink transition-colors">
                {user ? displayName : "登录 / 开启个人图鉴"}
              </span>
              <motion.span
                whileHover={{ rotate: -8, scale: 1.06 }}
                className="w-9 h-9 rounded-full bg-accent-moss text-canvas font-serif text-sm flex items-center justify-center ring-1 ring-offset-2 ring-offset-canvas ring-accent-moss/30"
              >
                {avatarInitial}
              </motion.span>
            </Link>
          </motion.div>

          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-10 lg:py-6">
            <div className="lg:col-span-7 space-y-8">
              <p className="inline-flex items-center gap-2 text-[11px] tracking-[0.3em] uppercase text-accent-moss">
                <span className="relative flex w-2 h-2">
                  <span className="absolute inset-0 rounded-full bg-accent-moss animate-ink-pulse" />
                  <span className="relative w-2 h-2 rounded-full bg-accent-moss" />
                </span>
                A Living Map of Your Life
              </p>
              <h1 className="font-serif font-medium text-ink tracking-tight leading-[1.02] text-[54px] sm:text-[88px] xl:text-[104px]">
                <SplitText text="你想怎样" delay={0.15} />
                <br />
                <SplitText text="度过" delay={0.35} />
                <span className="display-italic text-accent-moss">
                  <SplitText text="今天" delay={0.5} stagger={0.08} />
                </span>
                <SplitText text="？" delay={0.7} />
              </h1>
              <motion.p
                className="max-w-md text-[15px] sm:text-base text-ink-secondary leading-[1.95]"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1, delay: 0.85, ease: [0.22, 1, 0.36, 1] }}
              >
                一个人可以探索世界，两个人可以创造回忆，一家人可以留下属于彼此的共同人生。
              </motion.p>
              <motion.div
                className="flex flex-wrap items-center gap-4"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1, delay: 1.05, ease: [0.22, 1, 0.36, 1] }}
              >
                <Magnetic>
                  <Link
                    href="/discover"
                    className="group/btn relative overflow-hidden inline-flex items-center gap-2.5 pl-6 pr-2 py-2 text-sm rounded-full bg-ink text-canvas"
                  >
                    <span className="absolute inset-0 bg-accent-moss translate-y-full transition-transform duration-500 ease-editorial group-hover/btn:translate-y-0" />
                    <span className="relative">开始探索人生</span>
                    <span className="relative w-9 h-9 rounded-full bg-canvas text-ink flex items-center justify-center transition-transform duration-500 ease-editorial group-hover/btn:rotate-[-45deg]">
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </Link>
                </Magnetic>
                <Link href="/my-list" className="group/rd inline-flex items-center gap-2 text-sm text-ink">
                  <span className="ink-link">打开我的图鉴</span>
                  <ArrowUpRight className="w-4 h-4 transition-transform duration-500 ease-editorial group-hover/rd:rotate-45" />
                </Link>
              </motion.div>
            </div>

            <motion.div
              className="lg:col-span-5 h-[420px] sm:h-[520px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              <PhotoFan
                photos={fanPhotos}
                onSelect={(id) => {
                  const hit = ALL_INSPIRATIONS.find((x) => x.id === id);
                  if (hit) setSelectedInspiration(hit);
                }}
              />
            </motion.div>
          </div>

          <div className="flex items-center justify-between pb-6 text-[10px] tracking-[0.28em] uppercase text-ink-muted">
            <span className="font-serif italic normal-case tracking-normal text-sm">N 30°16′ · E 120°09′</span>
            <span className="flex items-center gap-3">
              <span>Scroll</span>
              <span className="relative block w-px h-10 overflow-hidden bg-ink/15">
                <motion.span
                  className="absolute inset-x-0 top-0 h-1/2 bg-ink"
                  animate={{ y: ["-100%", "200%"] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: [0.65, 0, 0.35, 1] }}
                />
              </span>
            </span>
            <span className="hidden sm:inline">{today.getMonth() + 1} / {today.getDate()} · {today.getFullYear()}</span>
          </div>
        </div>
      </section>

      {/* ==================== 3 & 4. 摄影大图 + 今日灵感 ==================== */}
      <section className="space-y-10">
        <div
          onClick={() => setSelectedInspiration(dailyInspiration)}
          className="group relative cursor-pointer"
          data-cursor="阅读"
        >
          <ParallaxMedia className="rounded-[4px] aspect-[4/5] sm:aspect-[16/9] bg-subtle">
            <EditorialCover
              src={dailyInspiration.coverImage}
              alt={dailyInspiration.title}
              category={dailyInspiration.category}
              aspectClassName="h-full w-full"
              className="transition-transform duration-[1.6s] ease-editorial group-hover:scale-[1.03]"
              overlayGradient
            />
          </ParallaxMedia>

          {/* 杂志式图注 */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5 sm:p-8 flex items-end justify-between gap-4 text-white">
            <div className="space-y-1.5">
              <p className="text-[10px] tracking-[0.3em] uppercase opacity-80">
                Today&apos;s Inspiration · {dailyCat.englishLabel}
              </p>
              <p className="font-serif text-2xl sm:text-4xl leading-tight max-w-xl drop-shadow-sm">
                {dailyInspiration.title}
              </p>
            </div>
            <span className="hidden sm:flex shrink-0 w-14 h-14 rounded-full border border-white/60 items-center justify-center transition-all duration-500 ease-editorial group-hover:bg-white group-hover:text-ink group-hover:rotate-45">
              <ArrowUpRight className="w-5 h-5" />
            </span>
          </div>
          <span className="pointer-events-none absolute top-4 left-4 sm:top-6 sm:left-6 text-[10px] tracking-[0.28em] uppercase text-white/85 font-sans">
            Plate {dailyInspiration.id.toUpperCase()}
          </span>
        </div>

        <div className="grid grid-cols-12 gap-x-6 gap-y-6">
          <Reveal className="col-span-12 sm:col-span-3 flex sm:flex-col items-baseline sm:items-start justify-between gap-3">
            <span className="font-serif italic text-[64px] sm:text-[88px] leading-none text-accent-moss/90">
              01
            </span>
            <div className="space-y-2 text-right sm:text-left">
              <span className="block text-[11px] tracking-[0.2em] text-accent-moss font-medium">
                {dailyCat.name}
              </span>
              <button
                type="button"
                onClick={() => setDailyOffset((n) => n + 1)}
                className="group/re inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5 transition-transform duration-700 ease-editorial group-hover/re:-rotate-180" />
                <span className="ink-link">换一则灵感</span>
              </button>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="col-span-12 sm:col-span-9 space-y-5">
            <p className="text-base sm:text-lg text-ink leading-[1.95] first-letter:font-serif first-letter:text-5xl first-letter:float-left first-letter:mr-2 first-letter:mt-1 first-letter:leading-[0.9] first-letter:text-accent-moss">
              {dailyInspiration.description}
            </p>

            <blockquote className="relative pl-6 py-1 text-sm sm:text-[15px] text-ink-secondary leading-relaxed">
              <span className="absolute left-0 top-0 font-serif text-4xl leading-none text-accent-ochre">“</span>
              {dailyInspiration.whyWorthIt}
            </blockquote>

            <div className="flex flex-wrap items-center gap-3 pt-3">
              {dailyInList ? (
                <Link
                  href={`/my-list/detail?id=${encodeURIComponent(dailyInList.id)}`}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm rounded-full bg-accent-moss-soft text-accent-moss font-medium"
                >
                  <Check className="w-4 h-4" />
                  <span>已在我的图鉴中</span>
                </Link>
              ) : (
                <Magnetic>
                  <motion.button
                    type="button"
                    onClick={() => collectInspiration(dailyInspiration)}
                    whileTap={{ scale: 0.96 }}
                    className="group/btn relative overflow-hidden inline-flex items-center gap-2 pl-5 pr-6 py-3 text-sm rounded-full bg-ink text-canvas"
                  >
                    <span className="absolute inset-0 bg-accent-moss translate-y-full transition-transform duration-500 ease-editorial group-hover/btn:translate-y-0 rounded-full" />
                    <Plus className="relative w-4 h-4 transition-transform duration-500 ease-editorial group-hover/btn:rotate-90" />
                    <span className="relative">收入我的图鉴</span>
                  </motion.button>
                </Magnetic>
              )}

              <button
                type="button"
                onClick={() => setSelectedInspiration(dailyInspiration)}
                className="group/rd inline-flex items-center gap-2 px-2 py-3 text-sm text-ink"
              >
                <span className="ink-link">阅读完整体验</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-500 ease-editorial group-hover/rd:translate-x-1.5" />
              </button>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ==================== 分类索引跑马灯（带影像） ==================== */}
      <section className="bleed overflow-hidden border-y border-hairline py-6 sm:py-8">
        <Marquee
          speed={52}
          items={categoryReel.map(({ cat, img }) => (
            <Link key={cat.key} href="/discover" className="group/mq flex items-center gap-6 whitespace-nowrap">
              <span className="relative w-14 h-14 sm:w-20 sm:h-20 rounded-full overflow-hidden ring-1 ring-hairline">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img} alt="" className="h-full w-full object-cover grayscale transition-all duration-700 ease-editorial group-hover/mq:grayscale-0 group-hover/mq:scale-110" />
              </span>
              <span className="font-serif text-3xl sm:text-5xl text-ink transition-colors duration-300 group-hover/mq:text-accent-moss">
                {cat.name}
              </span>
              <span className="font-serif italic text-lg sm:text-2xl text-ink-muted">{cat.englishLabel.toLowerCase()}</span>
              <span className="text-accent-ochre text-xl pl-4">✦</span>
            </Link>
          ))}
        />
      </section>

      {/* ==================== 人生航线：可交互地球 ==================== */}
      <section className="space-y-10">
        <Reveal className="grid grid-cols-12 gap-4 items-end border-b border-ink/80 pb-5">
          <div className="col-span-12 sm:col-span-8">
            <p className="text-[10px] tracking-[0.3em] uppercase text-ink-muted">Chapter I · Life Routes</p>
            <h2 className="font-serif text-4xl sm:text-6xl text-ink mt-2 tracking-tight leading-[1.05]">
              从家出发的<span className="display-italic text-accent-moss">人生航线</span>
            </h2>
          </div>
          <p className="col-span-12 sm:col-span-4 text-sm text-ink-secondary leading-relaxed sm:text-right">
            每一条金色弧线，都是一段还没出发、或已经走过的旅程。
          </p>
        </Reveal>
        <Reveal delay={0.1}>
          <AtlasGlobe />
        </Reveal>
      </section>

      {/* ==================== 5. 探索入口：深墨夜图 × 流动航线 ==================== */}
      <Reveal as="section">
        <Link href="/discover" className="group relative block overflow-hidden rounded-[18px] bg-[#1c1b18] text-[#ece8df] min-h-[340px] sm:min-h-[400px]">
          <JourneyPaths className="transition-transform duration-[2s] ease-editorial group-hover:scale-105" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_60%,rgba(28,27,24,0.75),transparent_60%)]" />
          <div className="relative h-full min-h-[340px] sm:min-h-[400px] flex flex-col justify-between p-7 sm:p-12">
            <div className="flex items-center justify-between text-[10px] tracking-[0.3em] uppercase text-[#ece8df]/60">
              <span>Chapter II · Explore Life</span>
              <span>{ALL_INSPIRATIONS.length} Experiences</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-8">
              <div className="space-y-4 max-w-xl">
                <h3 className="font-serif text-4xl sm:text-6xl leading-[1.05] tracking-tight">
                  翻阅完整的
                  <br />
                  <span className="display-italic text-[#c7a27c]">人生体验库</span>
                </h3>
                <p className="text-sm text-[#ece8df]/65 max-w-md leading-relaxed">
                  按心境分类漫游、随机遇见灵感，发现那些值得亲身经历的小事与远方。
                </p>
              </div>
              <span className="relative w-20 h-20 sm:w-28 sm:h-28 rounded-full border border-[#ece8df]/40 flex items-center justify-center shrink-0 overflow-hidden">
                <span className="absolute inset-0 bg-[#c7a27c] scale-0 rounded-full transition-transform duration-700 ease-editorial group-hover:scale-100" />
                <Compass className="relative w-7 h-7 sm:w-9 sm:h-9 transition-all duration-[1.2s] ease-editorial group-hover:rotate-[360deg] group-hover:text-[#1c1b18]" />
              </span>
            </div>
          </div>
        </Link>
      </Reveal>


      {/* ==================== 6 & 7. 我的图鉴 & 共同图鉴 ==================== */}
      <Stagger className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <StaggerItem>
          <SpotlightCard className="paper-card h-full rounded-[14px] p-7 sm:p-8 flex flex-col justify-between gap-8 shadow-print">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] tracking-[0.28em] uppercase text-accent-moss">
                  My Atlas
                </span>
                <span className="text-[11px] text-ink-muted inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent-moss" /> 默认私密
                </span>
              </div>
              <h3 className="font-serif text-3xl text-ink">
                我的<span className="display-italic text-accent-moss">图鉴</span>
              </h3>

              <div className="grid grid-cols-2 gap-4 py-4 border-y border-hairline">
                <div>
                  <Counter value={activeWishes.length} className="font-serif text-4xl text-ink tabular-nums" />
                  <p className="text-[11px] text-ink-muted mt-1 tracking-widest">正在期待</p>
                </div>
                <div>
                  <Counter value={memories.length} className="font-serif text-4xl text-ink tabular-nums" />
                  <p className="text-[11px] text-ink-muted mt-1 tracking-widest">真实走过</p>
                </div>
              </div>

              {previewWishes.length > 0 ? (
                <ul className="space-y-1">
                  {previewWishes.map((w, i) => (
                    <li key={w.id}>
                      <Link
                        href={`/my-list/detail?id=${encodeURIComponent(w.id)}`}
                        className="group/row flex items-center gap-3 text-sm text-ink py-1.5"
                      >
                        <span className="font-serif italic text-xs text-ink-muted w-5">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="truncate flex-1 transition-transform duration-500 ease-editorial group-hover/row:translate-x-1 group-hover/row:text-accent-moss">
                          {w.title}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-ink-muted shrink-0 transition-all duration-500 ease-editorial group-hover/row:rotate-45 group-hover/row:text-accent-moss" />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-muted leading-relaxed">
                  从一则心动的小体验开始，建立属于你自己的私人人生地图。
                </p>
              )}
            </div>

            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-4 text-ink-secondary">
                <Link href="/my-list" className="ink-link hover:text-accent-moss">愿望</Link>
                <Link href="/memories" className="ink-link hover:text-accent-moss">经历</Link>
                <Link href="/future" className="ink-link hover:text-accent-moss">未来</Link>
              </div>
              <Link href="/my-list" className="group/op inline-flex items-center gap-1.5 text-accent-moss font-medium">
                <span>打开图鉴</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-500 ease-editorial group-hover/op:translate-x-1" />
              </Link>
            </div>
          </SpotlightCard>
        </StaggerItem>

        <StaggerItem>
          <SpotlightCard className="paper-card h-full rounded-[14px] p-7 sm:p-8 flex flex-col justify-between gap-8 shadow-print overflow-hidden">
            {/* 双环符号：我 × 你 */}
            <svg aria-hidden="true" viewBox="0 0 200 120" className="absolute -right-10 -top-6 w-56 text-accent-slate/25">
              <motion.circle
                cx="75" cy="60" r="48" fill="none" stroke="currentColor" strokeWidth="1"
                initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }}
                transition={{ duration: 2, ease: [0.65, 0, 0.35, 1] }}
              />
              <motion.circle
                cx="125" cy="60" r="48" fill="none" stroke="currentColor" strokeWidth="1"
                initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }}
                transition={{ duration: 2, delay: 0.3, ease: [0.65, 0, 0.35, 1] }}
              />
            </svg>
            <div className="relative space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] tracking-[0.28em] uppercase text-accent-slate">
                  Our Atlas
                </span>
                <span className="text-[11px] text-ink-muted">双人 · 家庭</span>
              </div>
              <h3 className="font-serif text-3xl text-ink">
                我们的<span className="display-italic text-accent-slate">共同图鉴</span>
              </h3>
              <p className="text-sm text-ink-secondary leading-[1.9]">
                与伴侣或家人一起种下共同愿望、商量下次出发的计划，在同一段经历下各自写下属于自己的那一面回忆。
              </p>
              <p className="pt-4 border-t border-hairline text-xs text-ink-muted leading-relaxed">
                个人图鉴与共同图鉴天然隔离：只有你主动分享或共同创建的内容，才会出现在我们的图鉴里。
              </p>
            </div>

            <div className="relative flex items-center justify-between text-xs">
              <span className="text-ink-muted">小程序端支持微信邀请共创</span>
              <Link href="/discover" className="group/op inline-flex items-center gap-1.5 text-accent-slate font-medium">
                <span className="ink-link">寻找共创灵感</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-500 ease-editorial group-hover/op:translate-x-1" />
              </Link>
            </div>
          </SpotlightCard>
        </StaggerItem>
      </Stagger>

      {/* ==================== 8. 最近的人生经历：相纸 ==================== */}
      <section className="space-y-10">
        <Reveal className="flex items-end justify-between gap-4 border-b border-ink/80 pb-4">
          <div>
            <p className="text-[10px] tracking-[0.3em] uppercase text-ink-muted">
              Chapter III · Recent Memories
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl text-ink mt-2 tracking-tight">
              最近的<span className="display-italic">人生经历</span>
            </h2>
          </div>
          <Link href="/memories" className="group/all text-xs text-ink-secondary hover:text-ink inline-flex items-center gap-1.5 shrink-0">
            <span className="ink-link">查看全部</span>
            <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-500 ease-editorial group-hover/all:rotate-45" />
          </Link>
        </Reveal>

        {recentMemories.length === 0 ? (
          <Reveal className="py-14 text-center space-y-4">
            <p className="font-serif italic text-2xl text-ink-secondary">
              你的人生档案册，刚刚翻开第一页。
            </p>
            <Link href="/memories" className="inline-flex items-center gap-2 text-sm text-accent-moss font-medium">
              <span className="ink-link">记下第一段真实经历</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </Reveal>
        ) : (
          <Stagger className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-12 px-2" stagger={0.14}>
            {recentMemories.map((mem, i) => (
              <StaggerItem key={mem.id}>
                <motion.div
                  initial={{ rotate: i % 2 === 0 ? -1.6 : 1.4 }}
                  whileHover={{ rotate: 0, y: -6, scale: 1.01 }}
                  transition={{ type: "spring", stiffness: 200, damping: 18 }}
                >
                  <Link
                    href={`/memories/detail?id=${encodeURIComponent(mem.id)}`}
                    className="group photo-mat block rounded-[3px]"
                  >
                    <div className="overflow-hidden">
                      <EditorialCover
                        src={mem.photos[0]?.url}
                        alt={mem.title}
                        catalogCode={mem.archiveNo}
                        aspectClassName="aspect-[4/3]"
                        className="transition-transform duration-[1.4s] ease-editorial group-hover:scale-105"
                      />
                    </div>
                    <div className="pt-5 px-1 space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-ink-muted tracking-wider">
                        <span className="font-serif italic">{formatEditorialDate(mem.occurredAt)}</span>
                        {mem.location && <span className="truncate max-w-[140px]">{mem.location}</span>}
                      </div>
                      <h3 className="font-serif text-xl text-ink leading-snug">
                        <span className="ink-link">{mem.title}</span>
                      </h3>
                      <p className="text-sm text-ink-secondary line-clamp-2 leading-relaxed">
                        {mem.story}
                      </p>
                    </div>
                  </Link>
                </motion.div>
              </StaggerItem>
            ))}
          </Stagger>
        )}
      </section>

      {/* 刊尾 */}
      <footer className="pt-6 pb-2 flex items-center justify-between text-[10px] tracking-[0.3em] uppercase text-ink-muted border-t border-hairline">
        <span>Life Atlas · Personal Archive</span>
        <span className="font-serif italic normal-case tracking-normal text-sm">fin.</span>
      </footer>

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
