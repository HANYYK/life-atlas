"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * 好奇心地形雷达：七个人生维度围成一圈，向外生长的区域代表你常驻的精神家园。
 * 等高环做底，墨线描出边界后再填色；悬停维度高亮。
 */
export function CuriosityRadar({
  axes,
  className,
}: {
  axes: { key: string; name: string; value: number; color: string; note: string }[];
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<string | null>(null);
  const n = axes.length;
  const C = 160;
  const R = 120;
  const pt = (i: number, r: number) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    return [C + Math.cos(a) * r, C + Math.sin(a) * r] as const;
  };
  // 至少 8% 让空白维度仍可见一点点
  const shape = axes.map((ax, i) => pt(i, R * Math.max(0.08, ax.value)));
  const d = shape.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ") + "Z";

  return (
    <div className={cn("grid grid-cols-1 md:grid-cols-12 gap-6 items-center", className)}>
      <svg viewBox="0 0 320 320" className="md:col-span-6 w-full max-w-[380px] mx-auto overflow-visible">
        {[0.25, 0.5, 0.75, 1].map((k) => (
          <polygon
            key={k}
            points={axes.map((_, i) => pt(i, R * k).join(",")).join(" ")}
            fill="none"
            style={{ stroke: "var(--border-hairline)" }}
            strokeDasharray={k === 1 ? undefined : "2 4"}
          />
        ))}
        {axes.map((ax, i) => {
          const [x, y] = pt(i, R);
          return (
            <line key={ax.key} x1={C} y1={C} x2={x} y2={y} style={{ stroke: "var(--border-hairline)" }} />
          );
        })}

        <motion.path
          d={d}
          style={{ fill: "var(--accent-moss)", stroke: "var(--accent-moss)" }}
          fillOpacity={0.14}
          strokeWidth={1.4}
          strokeLinejoin="round"
          initial={reduce ? false : { pathLength: 0, fillOpacity: 0 }}
          whileInView={{ pathLength: 1, fillOpacity: 0.14 }}
          viewport={{ once: true }}
          transition={{ duration: 1.8, ease: [0.65, 0, 0.35, 1] }}
        />

        {shape.map(([x, y], i) => {
          const ax = axes[i];
          const on = hover === ax.key;
          return (
            <motion.circle
              key={ax.key}
              cx={x}
              cy={y}
              r={on ? 6 : 4}
              style={{ fill: ax.color, stroke: "var(--bg-surface)" }}
              strokeWidth={2}
              initial={reduce ? false : { scale: 0 }}
              whileInView={{ scale: 1 }}
              viewport={{ once: true }}
              transition={{ type: "spring", stiffness: 300, damping: 15, delay: 1 + i * 0.08 }}
            />
          );
        })}

        {axes.map((ax, i) => {
          const [x, y] = pt(i, R + 22);
          const anchor = Math.abs(x - C) < 8 ? "middle" : x > C ? "start" : "end";
          return (
            <text
              key={ax.key}
              x={x}
              y={y}
              textAnchor={anchor}
              dominantBaseline="middle"
              fontSize="11"
              style={{ fill: hover === ax.key ? "var(--accent-moss)" : "var(--ink-secondary)" }}
            >
              {ax.name}
            </text>
          );
        })}
      </svg>

      <ul className="md:col-span-6 divide-y divide-hairline border-y border-hairline">
        {axes.map((ax) => (
          <li
            key={ax.key}
            onPointerEnter={() => setHover(ax.key)}
            onPointerLeave={() => setHover(null)}
            className="flex items-center gap-3 py-2.5 text-sm cursor-default"
          >
            <span className="w-2 h-2 rotate-45 shrink-0" style={{ background: ax.color }} />
            <span className={cn("flex-1 transition-colors", hover === ax.key ? "text-accent-moss" : "text-ink")}>{ax.name}</span>
            <span className="text-[11px] text-ink-muted">{ax.note}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
