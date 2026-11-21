"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import type { WishItem, WishStatus } from "@/types/atlas";

/**
 * 愿望星图：每一个愿望是一颗星
 * - 位置由愿望 id 稳定散列决定（不会每次刷新跳动）
 * - 亮度/大小 = 向往程度；颜色 = 状态（已经历=金色、进行中=苔绿、搁置/放下=暗淡）
 * - 按创建时间依次连成「人生星座」
 * - 背景是缓慢闪烁的细碎星尘
 */

const W = 640;
const H = 380;

function hash(str: string, seed = 0) {
  let h = 2166136261 ^ seed;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

/** 夜空面板固定用深墨底，颜色直接写死（SVG 属性里的 CSS 变量并不可靠） */
export const NIGHT_BG = "#1c1b18";
const STATUS_STYLE: Record<WishStatus, { fill: string; label: string; glow: number }> = {
  experienced: { fill: "#e2bb86", label: "已经历", glow: 1 },
  in_progress: { fill: "#a9cdb6", label: "进行中", glow: 0.95 },
  preparing: { fill: "#a9cdb6", label: "准备中", glow: 0.8 },
  saved: { fill: "#f3eee3", label: "收藏中", glow: 0.7 },
  paused: { fill: "#7c776d", label: "暂时搁置", glow: 0.3 },
  released: { fill: "#5f5b53", label: "已放下", glow: 0.15 },
};

const PRIORITY_R = { gentle: 5, warm: 7, essential: 9.5 } as const;

export function WishConstellation({
  wishes,
  className,
}: {
  wishes: WishItem[];
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<string | null>(null);

  const stars = useMemo(() => {
    const sorted = [...wishes].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return sorted.map((w, i) => {
      // 让星星沿一条缓慢的对角弧分布，再加散列抖动，避免全挤在一起
      const t = sorted.length <= 1 ? 0.5 : i / (sorted.length - 1);
      const baseX = 70 + t * (W - 140);
      const baseY = H * 0.62 - Math.sin(t * Math.PI) * H * 0.3;
      const x = Math.min(W - 30, Math.max(30, baseX + (hash(w.id, 1) - 0.5) * 150));
      const y = Math.min(H - 30, Math.max(30, baseY + (hash(w.id, 2) - 0.5) * 140));
      return {
        wish: w,
        x,
        y,
        r: PRIORITY_R[w.priority] ?? 4,
        style: STATUS_STYLE[w.status] ?? STATUS_STYLE.saved,
      };
    });
  }, [wishes]);

  const dust = useMemo(
    () =>
      Array.from({ length: 90 }, (_, i) => ({
        x: hash(`d${i}`, 3) * W,
        y: hash(`d${i}`, 4) * H,
        r: 0.4 + hash(`d${i}`, 5) * 1.1,
        d: 2 + hash(`d${i}`, 6) * 4,
      })),
    []
  );

  const active = stars.find((s) => s.wish.id === hover);

  return (
    <div className={cn("relative w-full", className)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto overflow-visible">
        <defs>
          <radialGradient id="star-glow">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.55" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* 星尘 */}
        {dust.map((d, i) => (
          <motion.circle
            key={i}
            cx={d.x}
            cy={d.y}
            r={d.r}
            style={{ fill: "#ece8df" }}
            initial={{ opacity: 0.15 }}
            animate={reduce ? undefined : { opacity: [0.08, 0.5, 0.08] }}
            transition={{ duration: d.d, repeat: Infinity, delay: (i % 10) * 0.4, ease: "easeInOut" }}
          />
        ))}

        {/* 经纬参考线 */}
        <g style={{ stroke: "rgba(236,232,223,0.13)" }} strokeWidth="0.6" fill="none">
          <ellipse cx={W / 2} cy={H / 2} rx={W * 0.46} ry={H * 0.42} strokeDasharray="2 5" />
          <ellipse cx={W / 2} cy={H / 2} rx={W * 0.3} ry={H * 0.27} strokeDasharray="2 5" />
          <line x1={W / 2} y1={10} x2={W / 2} y2={H - 10} strokeDasharray="1 6" />
          <line x1={10} y1={H / 2} x2={W - 10} y2={H / 2} strokeDasharray="1 6" />
        </g>

        {/* 星座连线：按时间依次描出 */}
        {stars.length > 1 && (
          <motion.path
            d={stars.map((s, i) => `${i === 0 ? "M" : "L"}${s.x} ${s.y}`).join(" ")}
            fill="none"
            style={{ stroke: "#e2bb86" }}
            strokeOpacity={0.7}
            strokeWidth={1.1}
            strokeDasharray="3 4"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: reduce ? 0 : 2.6, ease: [0.65, 0, 0.35, 1], delay: 0.4 }}
          />
        )}

        {/* 星 */}
        {stars.map((s, i) => {
          const on = hover === s.wish.id;
          return (
            <motion.g
              key={s.wish.id}
              style={{ color: s.style.fill, cursor: "pointer" }}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.5 + i * 0.12 }}
              onPointerEnter={() => setHover(s.wish.id)}
              onPointerLeave={() => setHover((h) => (h === s.wish.id ? null : h))}
            >
              <Link href={`/my-list/detail?id=${encodeURIComponent(s.wish.id)}`} aria-label={s.wish.title}>
                <motion.circle
                  cx={s.x}
                  cy={s.y}
                  r={s.r * 5}
                  fill="url(#star-glow)"
                  animate={reduce ? undefined : { opacity: [s.style.glow * 0.5, s.style.glow, s.style.glow * 0.5], scale: on ? 1.4 : 1 }}
                  transition={{ duration: 3 + (i % 4), repeat: Infinity, ease: "easeInOut" }}
                  style={{ transformOrigin: `${s.x}px ${s.y}px` }}
                />
                {/* 四芒星 */}
                <motion.path
                  d={`M${s.x} ${s.y - s.r * 2.2} Q${s.x} ${s.y} ${s.x + s.r * 2.2} ${s.y} Q${s.x} ${s.y} ${s.x} ${s.y + s.r * 2.2} Q${s.x} ${s.y} ${s.x - s.r * 2.2} ${s.y} Q${s.x} ${s.y} ${s.x} ${s.y - s.r * 2.2}Z`}
                  fill="currentColor"
                  animate={{ rotate: on ? 45 : 0, scale: on ? 1.35 : 1 }}
                  transition={{ type: "spring", stiffness: 300, damping: 15 }}
                  style={{ transformOrigin: `${s.x}px ${s.y}px` }}
                />
                <circle cx={s.x} cy={s.y} r={s.r * 0.32} style={{ fill: NIGHT_BG }} />
                <circle cx={s.x} cy={s.y} r={14} fill="transparent" />
              </Link>
            </motion.g>
          );
        })}
        {/* 偶尔划过的流星 */}
        {!reduce && (
          <motion.line
            x1={0}
            y1={0}
            x2={46}
            y2={18}
            style={{ stroke: "#f3eee3" }}
            strokeWidth={1.2}
            strokeLinecap="round"
            initial={{ x: W * 0.15, y: 20, opacity: 0 }}
            animate={{ x: [W * 0.15, W * 0.55], y: [20, 170], opacity: [0, 0.9, 0] }}
            transition={{ duration: 1.3, repeat: Infinity, repeatDelay: 7, ease: "easeOut", delay: 3 }}
          />
        )}
      </svg>

      {/* 悬停星签 */}
      <AnimatePresence>
        {active && (
          <motion.div
            key={active.wish.id}
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full px-3.5 py-2 rounded-[8px] bg-[#f3eee3] text-[#1c1b18] shadow-elevated max-w-[220px]"
            style={{ left: `${(active.x / W) * 100}%`, top: `calc(${(active.y / H) * 100}% - 18px)` }}
          >
            <p className="text-[10px] tracking-[0.2em] opacity-70">{active.style.label}</p>
            <p className="font-serif text-sm leading-snug">{active.wish.title}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {wishes.length === 0 && (
        <p className="absolute inset-0 flex items-center justify-center font-serif italic text-lg text-[#ece8df]/60">
          你的夜空还在等待第一颗星。
        </p>
      )}
    </div>
  );
}

export function ConstellationLegend() {
  const items: { k: WishStatus; t: string }[] = [
    { k: "experienced", t: "已经历" },
    { k: "in_progress", t: "进行中 / 准备中" },
    { k: "saved", t: "收藏中" },
    { k: "paused", t: "搁置 / 放下" },
  ];
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-[#ece8df]/55">
      {items.map((it) => (
        <span key={it.k} className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rotate-45" style={{ background: STATUS_STYLE[it.k].fill }} />
          {it.t}
        </span>
      ))}
      <span className="inline-flex items-center gap-1.5">
        <span className="w-4 border-t border-dashed border-[#e2bb86]" />
        按心动的先后连成星座
      </span>
    </div>
  );
}
