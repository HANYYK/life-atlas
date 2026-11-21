"use client";

import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface FanPhoto {
  id: string;
  src: string;
  title: string;
  caption: string;
}

/**
 * 扇形相片堆：像一叠刚冲洗出来的照片摊在桌上
 * - 悬停整叠时向两侧展开；悬停单张时抬起
 * - 每隔几秒最上面一张滑到最底，循环翻阅
 */
export function PhotoFan({
  photos,
  onSelect,
  className,
}: {
  photos: FanPhoto[];
  onSelect?: (id: string) => void;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [order, setOrder] = useState(() => photos.map((_, i) => i));
  const [spread, setSpread] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);

  useEffect(() => setOrder(photos.map((_, i) => i)), [photos]);

  useEffect(() => {
    if (reduce || spread || photos.length < 2) return;
    const id = window.setInterval(() => {
      setOrder((o) => [...o.slice(1), o[0]]);
    }, 3600);
    return () => window.clearInterval(id);
  }, [reduce, spread, photos.length]);

  const n = photos.length;

  return (
    <div
      className={cn("relative h-full w-full [perspective:1600px]", className)}
      onPointerEnter={(e) => e.pointerType === "mouse" && setSpread(true)}
      onPointerLeave={() => {
        setSpread(false);
        setHovered(null);
      }}
    >
      {order.map((photoIdx, depth) => {
        const p = photos[photoIdx];
        // depth 0 = 最上面
        const center = (n - 1) / 2;
        const slot = spread ? depth - center : 0;
        const rot = spread ? slot * 9 : [-3, 5, -8, 9, -12][depth] ?? 0;
        const x = spread ? slot * 26 : [0, 14, -18, 26, -30][depth] ?? 0;
        const y = spread ? Math.abs(slot) * 10 : depth * 6;
        const isHover = hovered === photoIdx;
        return (
          <motion.button
            key={p.id}
            type="button"
            onClick={() => onSelect?.(p.id)}
            onPointerEnter={() => setHovered(photoIdx)}
            className="absolute left-1/2 top-1/2 w-[62%] sm:w-[54%] aspect-[4/5] -ml-[31%] sm:-ml-[27%] -mt-[39%] sm:-mt-[34%] origin-[50%_110%] text-left"
            style={{ zIndex: isHover ? 50 : n - depth }}
            initial={reduce ? false : { opacity: 0, y: 120, rotate: 0 }}
            animate={{
              opacity: 1,
              x: `${x}%`,
              y: isHover ? y - 26 : y,
              rotate: isHover ? rot * 0.4 : rot,
              scale: isHover ? 1.04 : 1 - depth * 0.02,
            }}
            transition={{
              type: "spring",
              stiffness: 140,
              damping: 18,
              mass: 0.9,
              delay: reduce ? 0 : 0,
            }}
          >
            <div className="photo-mat h-full w-full rounded-[3px] flex flex-col">
              <div className="relative flex-1 overflow-hidden bg-subtle">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.src}
                  alt={p.title}
                  draggable={false}
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
              </div>
              <div className="pt-2.5 flex items-baseline justify-between gap-2">
                <span className="font-serif text-[13px] text-ink truncate">{p.title}</span>
                <span className="font-serif italic text-[10px] text-ink-muted shrink-0">{p.caption}</span>
              </div>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}
