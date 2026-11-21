"use client";

import React from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * 35mm 胶片条：经历照片作为底片在纸面上横向流动
 * - 上下齿孔、片基编号、片边「KODAK-like」刻字（自拟：LIFE ATLAS 400）
 * - 无限循环滚动 + 随页面滚动加速偏移
 */
export function FilmStrip({
  frames,
  className,
  speed = 60,
}: {
  frames: { id: string; src?: string; label: string }[];
  className?: string;
  speed?: number;
}) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const skew = useTransform(scrollY, [0, 600], [0, -160]);

  // 帧太少时重复填满
  const filled = frames.length === 0 ? [] : Array.from({ length: Math.max(8, frames.length) }, (_, i) => frames[i % frames.length]);

  const Sprockets = () => (
    <div className="flex gap-[14px] px-2 py-[7px]">
      {Array.from({ length: 64 }).map((_, i) => (
        <span key={i} className="shrink-0 w-[10px] h-[7px] rounded-[2px] bg-[#f1ebdd]/85" />
      ))}
    </div>
  );

  const Strip = ({ ariaHidden }: { ariaHidden?: boolean }) => (
    <div aria-hidden={ariaHidden} className="flex shrink-0 gap-2 pr-2">
      {filled.map((f, i) => (
        <div key={`${f.id}-${i}`} className="relative shrink-0 w-[220px] sm:w-[280px]">
          <div className="relative aspect-[3/2] overflow-hidden rounded-[2px] bg-[#2a2620]">
            {f.src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={f.src}
                alt=""
                draggable={false}
                className="absolute inset-0 h-full w-full object-cover sepia-[30%] contrast-[1.05] saturate-[0.85]"
              />
            ) : (
              <span className="absolute inset-0 flex items-center justify-center font-serif italic text-[#f1ebdd]/40 text-sm px-4 text-center">
                {f.label}
              </span>
            )}
            {/* 胶片暗角 */}
            <span className="absolute inset-0 shadow-[inset_0_0_40px_rgba(0,0,0,0.45)]" />
          </div>
          <div className="flex justify-between pt-1 text-[9px] tracking-[0.2em] text-[#e2bb86]/80 font-mono">
            <span>{String(i + 1).padStart(2, "0")}A</span>
            <span className="truncate max-w-[70%]">LIFE ATLAS 400 · {f.label}</span>
          </div>
        </div>
      ))}
    </div>
  );

  if (filled.length === 0) return null;

  return (
    <motion.div
      style={{ x: reduce ? 0 : skew, rotate: -2, scale: 1.04 }}
      className={cn("relative bg-[#16140f] text-[#f1ebdd] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.6)]", className)}
    >
      <div className="overflow-hidden"><Sprockets /></div>
      <div className="flex overflow-hidden py-1">
        {[0, 1].map((k) => (
          <div
            key={k}
            className="flex shrink-0 animate-marquee"
            style={{ animationDuration: `${speed}s` }}
          >
            <Strip ariaHidden={k === 1} />
          </div>
        ))}
      </div>
      <div className="overflow-hidden"><Sprockets /></div>
    </motion.div>
  );
}
