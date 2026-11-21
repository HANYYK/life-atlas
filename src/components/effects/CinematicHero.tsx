"use client";

import React, { useRef } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { cn } from "@/lib/utils";

/**
 * 电影感详情首屏：整宽大图 + 滚动视差 + 底部压暗，标题与元信息压在图上。
 * - imageKey 变化时交叉淡入（用于相册切换）
 * - 滚动时图片缓慢下沉放大、文字上浮淡出
 */
export function CinematicHero({
  src,
  imageKey,
  topBar,
  children,
  className,
  fallback,
}: {
  src?: string;
  imageKey?: string;
  topBar?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  fallback?: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", "22%"]);
  const imgScale = useTransform(scrollYProgress, [0, 1], [1.06, 1.18]);
  const textY = useTransform(scrollYProgress, [0, 1], ["0%", "-40%"]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  return (
    <section
      ref={ref}
      className={cn(
        "bleed relative -mt-5 sm:-mt-10 h-[78svh] min-h-[520px] overflow-hidden bg-[#1c1b18] text-[#f3eee3]",
        className
      )}
    >
      <motion.div className="absolute inset-0" style={reduce ? undefined : { y: imgY, scale: imgScale }}>
        <AnimatePresence initial={false}>
          <motion.div
            key={imageKey || src || "fallback"}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          >
            {src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt="" className="h-full w-full object-cover" draggable={false} />
            ) : (
              fallback
            )}
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {/* 压暗：顶部淡、底部深，保证白字可读 */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(20,19,16,0.55)_0%,rgba(20,19,16,0.05)_30%,rgba(20,19,16,0.25)_55%,rgba(20,19,16,0.88)_100%)]" />

      {topBar && (
        <div className="absolute inset-x-0 top-0 z-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 pt-5 sm:pt-8">{topBar}</div>
        </div>
      )}

      <motion.div
        className="absolute inset-x-0 bottom-0 z-10"
        style={reduce ? undefined : { y: textY, opacity: textOpacity }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 pb-10 sm:pb-14">{children}</div>
      </motion.div>
    </section>
  );
}

/** 顶部阅读进度墨线 */
export function ReadingProgress() {
  const { scrollYProgress } = useScroll();
  const x = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX: x }}
      className="fixed left-0 right-0 top-0 z-[45] h-[2px] origin-left bg-accent-ochre"
    />
  );
}

/** 压在大图上的纸色胶囊按钮 */
export const heroPill =
  "inline-flex items-center gap-1.5 px-3.5 py-2 text-xs rounded-full bg-[#f3eee3]/90 text-[#1c1b18] hover:bg-[#f3eee3] transition-colors shadow-[0_6px_18px_-8px_rgba(0,0,0,0.5)]";
