"use client";

import React, { useEffect } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { cn } from "@/lib/utils";

/**
 * 三重地平线：现在 / 1–3 年 / 更远的未来
 * 三层山脊由近及远，越远越淡；一轮太阳从最远的地平线后缓缓升起。
 * 鼠标移动产生景深视差，页面滚动时山脊下沉、太阳继续上升。
 */
const RIDGES = [
  {
    label: "更远的未来",
    en: "Unbounded",
    d: "M0 250 C 120 200, 210 170, 330 205 S 560 150, 700 190 S 920 160, 1000 185 L1000 400 L0 400Z",
    depth: 6,
    opacity: 0.18,
  },
  {
    label: "1–3 年",
    en: "Next Horizon",
    d: "M0 285 C 140 245, 260 290, 400 255 S 640 230, 760 270 S 930 250, 1000 262 L1000 400 L0 400Z",
    depth: 14,
    opacity: 0.38,
  },
  {
    label: "现在",
    en: "Present",
    d: "M0 330 C 160 300, 300 340, 470 310 S 760 300, 860 325 S 960 318, 1000 322 L1000 400 L0 400Z",
    depth: 26,
    opacity: 0.85,
  },
];

export function HorizonScene({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const smx = useSpring(mx, { stiffness: 60, damping: 18 });
  const { scrollY } = useScroll();
  const sunY = useTransform(scrollY, [0, 500], [0, -60]);
  const sink = useTransform(scrollY, [0, 500], [0, 40]);

  useEffect(() => {
    if (reduce) return;
    const onMove = (e: PointerEvent) => mx.set(e.clientX / window.innerWidth - 0.5);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [mx, reduce]);

  const x0 = useTransform(smx, (v) => v * -RIDGES[0].depth);
  const x1 = useTransform(smx, (v) => v * -RIDGES[1].depth);
  const x2 = useTransform(smx, (v) => v * -RIDGES[2].depth);
  const xs = [x0, x1, x2];

  return (
    <div className={cn("relative overflow-hidden", className)}>
      <svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
        <defs>
          <radialGradient id="sun-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#e2bb86" stopOpacity="0.55" />
            <stop offset="60%" stopColor="#e2bb86" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#e2bb86" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sun-body" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f0cf9c" />
            <stop offset="100%" stopColor="#c98f55" />
          </linearGradient>
          <clipPath id="sun-stripes">
            {Array.from({ length: 14 }).map((_, i) => (
              <rect key={i} x="0" y={i * 14} width="1000" height={14 - Math.max(0, i - 6) * 1.6} />
            ))}
          </clipPath>
        </defs>

        {/* 纬线 */}
        <g style={{ stroke: "var(--border-hairline)" }} strokeWidth="1">
          {Array.from({ length: 9 }).map((_, i) => (
            <line key={i} x1="0" x2="1000" y1={40 + i * 26} y2={40 + i * 26} strokeDasharray="2 8" />
          ))}
        </g>

        {/* 太阳 */}
        <motion.g style={reduce ? undefined : { y: sunY }}>
          <motion.g
            initial={reduce ? false : { y: 120 }}
            animate={{ y: 0 }}
            transition={{ duration: 2.4, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
          >
            <circle cx="620" cy="170" r="170" fill="url(#sun-glow)" />
            <g transform="translate(560 110)">
              <circle cx="60" cy="60" r="60" fill="url(#sun-body)" clipPath="url(#sun-stripes)" />
            </g>
          </motion.g>
        </motion.g>

        {/* 山脊 */}
        {RIDGES.map((r, i) => (
          <motion.g key={r.label} style={reduce ? undefined : { x: xs[i], y: sink }}>
            <motion.path
              d={r.d}
              style={{ fill: "var(--accent-moss)", fillOpacity: r.opacity }}
              initial={reduce ? false : { y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1], delay: 0.5 + (2 - i) * 0.18 }}
            />
            <motion.path
              d={r.d.split(" L1000")[0]}
              fill="none"
              style={{ stroke: "var(--ink-primary)" }}
              strokeOpacity={0.25 + i * 0.2}
              strokeWidth={0.8}
              initial={reduce ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 2.2, ease: [0.65, 0, 0.35, 1], delay: 0.4 + (2 - i) * 0.2 }}
            />
          </motion.g>
        ))}
      </svg>

      {/* 地平线标签 */}
      <div className="pointer-events-none absolute inset-0">
        {[
          { top: "52%", left: "8%", r: RIDGES[0] },
          { top: "64%", left: "38%", r: RIDGES[1] },
          { top: "80%", left: "70%", r: RIDGES[2] },
        ].map(({ top, left, r }, i) => (
          <motion.div
            key={r.label}
            className="absolute flex items-center gap-2 px-2.5 py-1 rounded-full bg-canvas/85 border border-hairline shadow-paper"
            style={{ top, left }}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.6 + i * 0.15, duration: 0.8 }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-accent-ochre" />
            <span className="text-[11px] tracking-[0.18em] text-ink">{r.label}</span>
            <span className="font-serif italic text-xs text-ink-muted">{r.en}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
