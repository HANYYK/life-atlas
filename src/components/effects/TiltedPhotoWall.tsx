"use client";

import React, { useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * 3D 倾斜照片墙（灵感来自 21st.dev「Tilted Grid Hero / 3D Marquee」）
 * 多列照片在倾斜平面上交错上下无限滚动，像俯瞰一张铺满人生瞬间的长桌。
 */
export function TiltedPhotoWall({
  images,
  columns = 5,
  className,
  onPick,
}: {
  images: { id: string; src: string; title: string }[];
  columns?: number;
  className?: string;
  onPick?: (id: string) => void;
}) {
  const reduce = useReducedMotion();

  const cols = useMemo(() => {
    const out: (typeof images)[] = Array.from({ length: columns }, () => []);
    images.forEach((img, i) => out[i % columns].push(img));
    return out;
  }, [images, columns]);

  return (
    <div className={cn("relative h-full w-full overflow-hidden [perspective:1400px]", className)}>
      <div
        className="absolute left-1/2 top-1/2 w-[170%] sm:w-[130%] grid gap-4 sm:gap-5"
        style={{
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
          transform: "translate(-50%, -50%) rotateX(52deg) rotateZ(-38deg) scale(1.05)",
          transformStyle: "preserve-3d",
        }}
      >
        {cols.map((col, ci) => {
          const dir = ci % 2 === 0 ? 1 : -1;
          const doubled = [...col, ...col];
          return (
            <motion.div
              key={ci}
              className="flex flex-col gap-4 sm:gap-5"
              animate={reduce ? undefined : { y: dir > 0 ? ["0%", "-50%"] : ["-50%", "0%"] }}
              transition={{ duration: 46 + ci * 7, repeat: Infinity, ease: "linear" }}
            >
              {doubled.map((img, i) => (
                <button
                  type="button"
                  key={`${img.id}-${i}`}
                  onClick={() => onPick?.(img.id)}
                  tabIndex={-1}
                  className="group/tile relative aspect-[4/5] w-full overflow-hidden rounded-[6px] bg-subtle shadow-[0_30px_40px_-24px_rgba(28,27,24,0.55)] transition-transform duration-500 ease-editorial hover:-translate-y-2"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.src}
                    alt=""
                    loading="eager"
                    decoding="async"
                    draggable={false}
                    className="absolute inset-0 h-full w-full object-cover grayscale-[35%] sepia-[12%] transition-all duration-700 ease-editorial group-hover/tile:grayscale-0 group-hover/tile:sepia-0 group-hover/tile:scale-105"
                  />
                  <span className="absolute inset-x-0 bottom-0 p-2.5 text-left text-[11px] leading-snug text-white bg-gradient-to-t from-black/60 to-transparent opacity-0 transition-opacity duration-500 group-hover/tile:opacity-100 line-clamp-2">
                    {img.title}
                  </span>
                </button>
              ))}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
