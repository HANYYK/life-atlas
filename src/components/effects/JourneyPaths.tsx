"use client";

import React, { useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * 流动的人生航线（灵感来自 21st.dev「Background Paths」）
 * 一束从左下方出发、向右上方散开的曲线，像从同一个起点出发的许多种人生。
 * 每条线以不同速度被「书写」，循环流动。
 */
export function JourneyPaths({ className, count = 28 }: { className?: string; count?: number }) {
  const reduce = useReducedMotion();

  const paths = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const t = i / (count - 1);
        // 起点汇聚在左下，终点在右侧从上到下散开
        const sx = -40;
        const sy = 360 - t * 40;
        const ex = 1240;
        const ey = 30 + t * 340;
        const c1x = 300 + t * 120;
        const c1y = 420 - t * 30;
        const c2x = 760 - t * 160;
        const c2y = -60 + t * 260;
        return {
          id: i,
          d: `M${sx} ${sy} C${c1x} ${c1y} ${c2x} ${c2y} ${ex} ${ey}`,
          width: 0.6 + (i % 5) * 0.25,
          gold: i % 4 === 0,
          dur: 9 + ((i * 7) % 11),
          delay: (i * 0.37) % 4,
        };
      }),
    [count]
  );

  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", className)}>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1200 400" preserveAspectRatio="none" fill="none">
        {/* 静态底线：整张路线图的骨架 */}
        {paths.map((p) => (
          <path
            key={`base-${p.id}`}
            d={p.d}
            stroke={p.gold ? "#c7a27c" : "#ece8df"}
            strokeOpacity={p.gold ? 0.22 : 0.08}
            strokeWidth={p.width}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {/* 流动的笔触 */}
        {paths.map((p) => (
          <motion.path
            key={p.id}
            d={p.d}
            stroke={p.gold ? "#c7a27c" : "#ece8df"}
            strokeOpacity={p.gold ? 0.95 : 0.55}
            strokeWidth={p.width + 0.4}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: 0.12, pathOffset: 0 }}
            animate={reduce ? { pathLength: 0.12, pathOffset: 0.5 } : { pathOffset: [0, 1] }}
            transition={{ duration: p.dur, delay: p.delay, repeat: Infinity, ease: "linear" }}
          />
        ))}
      </svg>
    </div>
  );
}
