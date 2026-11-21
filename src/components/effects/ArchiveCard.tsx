"use client";

import React, { useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * 人生图鉴借阅证：跟随指针 3D 倾斜 + 金箔流光 + 火漆印章
 * 灵感来自 21st.dev「Admit One 3D Holographic Ticket」「Card Tilt Depth」
 */
export function ArchiveCard({
  name,
  stage,
  motto,
  archiveNo,
  since,
  stats,
  className,
}: {
  name: string;
  stage?: string;
  motto?: string;
  archiveNo: string;
  since: string;
  stats: { label: string; value: number }[];
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rx = useSpring(useTransform(py, [0, 1], [10, -10]), { stiffness: 150, damping: 18 });
  const ry = useSpring(useTransform(px, [0, 1], [-14, 14]), { stiffness: 150, damping: 18 });
  const foilX = useTransform(px, [0, 1], ["0%", "100%"]);
  const foilY = useTransform(py, [0, 1], ["0%", "100%"]);
  const foil = useTransform(
    [foilX, foilY],
    ([x, y]) =>
      `radial-gradient(circle at ${x} ${y}, rgba(255,240,210,0.55), transparent 45%), linear-gradient(115deg, transparent 20%, rgba(226,187,134,0.22) 40%, rgba(169,205,182,0.18) 50%, rgba(226,187,134,0.22) 60%, transparent 80%)`
  );
  const foilPos = useTransform(px, [0, 1], ["0% 0%", "100% 0%"]);

  const onMove = (e: React.PointerEvent) => {
    if (!ref.current) return;
    const r = ref.current.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  };
  const onLeave = () => {
    px.set(0.5);
    py.set(0.5);
  };

  return (
    <div className={cn("[perspective:1200px]", className)}>
      <motion.div
        ref={ref}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        initial={{ opacity: 0, y: 40, rotateZ: -4 }}
        animate={{ opacity: 1, y: 0, rotateZ: -2 }}
        transition={{ type: "spring", stiffness: 90, damping: 16, delay: 0.2 }}
        className="relative aspect-[1.6/1] w-full max-w-[520px] mx-auto rounded-[22px] bg-[#1f2a24] text-[#f3eee3] shadow-[0_40px_80px_-30px_rgba(20,30,25,0.65)] overflow-hidden select-none"
      >
        {/* 等高线底纹 */}
        <svg aria-hidden="true" viewBox="0 0 400 250" className="absolute inset-0 h-full w-full opacity-[0.16]" fill="none">
          {Array.from({ length: 9 }).map((_, i) => (
            <ellipse key={i} cx="330" cy="40" rx={30 + i * 26} ry={22 + i * 19} stroke="#f3eee3" strokeWidth="0.7" />
          ))}
          {Array.from({ length: 5 }).map((_, i) => (
            <path key={`p${i}`} d={`M-20 ${200 + i * 12} C 80 ${150 + i * 10}, 200 ${250 + i * 6}, 420 ${170 + i * 12}`} stroke="#f3eee3" strokeWidth="0.6" />
          ))}
        </svg>

        {/* 金箔流光 */}
        <motion.div
          aria-hidden="true"
          className="absolute inset-0 mix-blend-screen"
          style={{ backgroundImage: foil, backgroundSize: "200% 100%", backgroundPosition: foilPos }}
        />

        <div className="relative h-full flex flex-col justify-between p-6 sm:p-8" style={{ transform: "translateZ(40px)" }}>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[9px] sm:text-[10px] tracking-[0.34em] uppercase text-[#e2bb86]">Life Atlas · Reader&apos;s Card</p>
              <p className="font-serif italic text-xs text-[#f3eee3]/60 mt-1">人生图鉴 · 私人馆藏借阅证</p>
            </div>
            {/* 火漆印 */}
            <motion.div
              className="relative w-14 h-14 sm:w-16 sm:h-16 shrink-0"
              animate={{ rotate: 360 }}
              transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
            >
              <svg viewBox="0 0 100 100" className="absolute inset-0">
                <defs>
                  <path id="seal-circle" d="M50 50 m -36 0 a 36 36 0 1 1 72 0 a 36 36 0 1 1 -72 0" />
                </defs>
                <circle cx="50" cy="50" r="46" fill="#9a5b3c" />
                <circle cx="50" cy="50" r="40" fill="none" stroke="#f3d9b5" strokeOpacity="0.5" strokeWidth="0.8" />
                <text fontSize="8.5" letterSpacing="2.4" fill="#f3d9b5" fillOpacity="0.85">
                  <textPath href="#seal-circle">PERSONAL · ARCHIVE · SINCE ·</textPath>
                </text>
              </svg>
              <span className="absolute inset-0 flex items-center justify-center font-serif italic text-lg text-[#f3d9b5]">LA</span>
            </motion.div>
          </div>

          <div>
            <p className="font-serif text-3xl sm:text-4xl tracking-tight leading-none">{name}</p>
            {stage && <p className="mt-2 text-xs sm:text-sm text-[#f3eee3]/70 truncate">{stage}</p>}
            {motto && <p className="mt-1 font-serif italic text-xs text-[#e2bb86]/90 truncate">“{motto}”</p>}
          </div>

          <div className="flex items-end justify-between gap-4">
            <div className="flex gap-5 sm:gap-7">
              {stats.map((s) => (
                <div key={s.label}>
                  <p className="font-serif text-2xl leading-none tabular-nums">{String(s.value).padStart(2, "0")}</p>
                  <p className="text-[9px] tracking-[0.2em] text-[#f3eee3]/55 mt-1">{s.label}</p>
                </div>
              ))}
            </div>
            <div className="text-right font-mono text-[10px] leading-relaxed text-[#f3eee3]/60">
              <p>{archiveNo}</p>
              <p>SINCE {since}</p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
