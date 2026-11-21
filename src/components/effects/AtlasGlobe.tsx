"use client";

import React, { useEffect, useRef, useState } from "react";
import createGlobe, { type Arc, type Marker } from "cobe";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";

export interface AtlasPlace {
  id: string;
  name: string;
  en: string;
  note: string;
  location: [number, number]; // [lat, lng]
}

/** 「人生航线」默认坐标：从家出发，去往值得经历的地方 */
export const HOME_PLACE: AtlasPlace = {
  id: "home",
  name: "家",
  en: "Hangzhou · Home",
  note: "所有远行的起点",
  location: [30.27, 120.15],
};

export const ATLAS_PLACES: AtlasPlace[] = [
  { id: "kyoto", name: "京都", en: "Kyoto", note: "在清晨的寺院听一场雨", location: [35.01, 135.77] },
  { id: "lhasa", name: "拉萨", en: "Lhasa", note: "海拔三千六百米的慢呼吸", location: [29.65, 91.1] },
  { id: "iceland", name: "雷克雅未克", en: "Reykjavík", note: "等一场极光，也等一个答案", location: [64.15, -21.94] },
  { id: "lisbon", name: "里斯本", en: "Lisbon", note: "坐 28 路电车穿过黄昏", location: [38.72, -9.14] },
  { id: "marrakech", name: "马拉喀什", en: "Marrakech", note: "迷路在香料与颜色里", location: [31.63, -7.99] },
  { id: "patagonia", name: "巴塔哥尼亚", en: "Patagonia", note: "走到世界的尽头看冰川", location: [-50.34, -72.26] },
  { id: "newzealand", name: "皇后镇", en: "Queenstown", note: "给勇气一次纵身一跃", location: [-45.03, 168.66] },
];

const toAngles = (lat: number, lng: number): [number, number] => [
  Math.PI - ((lng * Math.PI) / 180 - Math.PI / 2),
  (lat * Math.PI) / 180,
];

function hexToRgb01(hex: string, fallback: [number, number, number]): [number, number, number] {
  const m = hex.trim().match(/^#([0-9a-f]{6})$/i);
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function AtlasGlobe({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<AtlasPlace>(ATLAS_PLACES[0]);
  const focusRef = useRef<[number, number] | null>(null);
  const pointer = useRef<{ x: number; phi: number } | null>(null);
  const [ready, setReady] = useState(false);

  // 主题切换时重建地球配色
  const [themeKey, setThemeKey] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setThemeKey(document.documentElement.getAttribute("data-theme"));
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);

  // 自动巡游：每 4.5 秒飞往下一个地点
  const [autoplay, setAutoplay] = useState(true);
  useEffect(() => {
    if (!autoplay) return;
    const id = window.setInterval(() => {
      setActive((cur) => {
        const i = ATLAS_PLACES.findIndex((p) => p.id === cur.id);
        return ATLAS_PLACES[(i + 1) % ATLAS_PLACES.length];
      });
    }, 4500);
    return () => window.clearInterval(id);
  }, [autoplay]);

  useEffect(() => {
    focusRef.current = toAngles(active.location[0], active.location[1]);
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap || themeKey === null) return;

    const css = getComputedStyle(document.documentElement);
    const isDark = themeKey === "night-ink";
    const accent = hexToRgb01(css.getPropertyValue("--accent-moss"), [0.17, 0.26, 0.21]);
    const gold = hexToRgb01(css.getPropertyValue("--accent-ochre"), [0.55, 0.42, 0.28]);

    let width = wrap.offsetWidth;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const markers: Marker[] = [
      { location: HOME_PLACE.location, size: 0.09, color: gold },
      ...ATLAS_PLACES.map((p) => ({ location: p.location, size: 0.05 })),
    ];
    const arcs: Arc[] = ATLAS_PLACES.map((p) => ({
      from: HOME_PLACE.location,
      to: p.location,
    }));

    let phi = focusRef.current?.[0] ?? toAngles(ATLAS_PLACES[0].location[0], ATLAS_PLACES[0].location[1])[0];
    let theta = 0.3;
    const globe = createGlobe(canvas, {
      devicePixelRatio: dpr,
      width: width * dpr,
      height: width * dpr,
      phi,
      theta,
      dark: 0,
      diffuse: 1.15,
      mapSamples: 22000,
      mapBrightness: isDark ? 3.2 : 1.6,
      mapBaseBrightness: 0.02,
      baseColor: isDark ? [0.16, 0.16, 0.14] : [0.99, 0.98, 0.955],
      markerColor: accent,
      glowColor: isDark ? [0.12, 0.12, 0.1] : [0.96, 0.94, 0.9],
      markers,
      arcs,
      arcColor: gold,
      arcWidth: 0.55,
      arcHeight: 0.32,
      markerElevation: 0.02,
      opacity: 0.92,
    });

    let raf = 0;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);

    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      const focus = focusRef.current;
      if (pointer.current) {
        // 拖拽中：不做自动对焦
      } else if (focus) {
        const [fPhi, fTheta] = focus;
        const twoPi = Math.PI * 2;
        // 走最短路径转过去
        let dPhi = ((fPhi - phi) % twoPi + twoPi * 1.5) % twoPi - Math.PI;
        phi += dPhi * 0.045;
        theta += (fTheta * 0.6 - theta) * 0.045;
        if (Math.abs(dPhi) < 0.002) dPhi = 0;
      }
      globe.update({ phi, theta, width: width * dpr, height: width * dpr });
    };
    loop();
    setReady(true);

    const onResize = () => (width = wrap.offsetWidth);
    window.addEventListener("resize", onResize);

    const onDown = (e: PointerEvent) => {
      pointer.current = { x: e.clientX, phi };
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = "grabbing";
      setAutoplay(false);
    };
    const onMove = (e: PointerEvent) => {
      if (!pointer.current) return;
      phi = pointer.current.phi + (e.clientX - pointer.current.x) / 180;
    };
    const onUp = () => {
      pointer.current = null;
      focusRef.current = null;
      canvas.style.cursor = "grab";
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      globe.destroy();
      window.removeEventListener("resize", onResize);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
    };
  }, [themeKey]);

  const pick = (p: AtlasPlace) => {
    setAutoplay(false);
    setActive(p);
    focusRef.current = toAngles(p.location[0], p.location[1]);
  };

  return (
    <div className={cn("grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center", className)}>
      <div ref={wrapRef} className="relative lg:col-span-7 aspect-square w-full max-w-[620px] mx-auto">
        {/* 经纬刻度环 */}
        <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute inset-[-4%] w-[108%] h-[108%] text-ink/25 animate-[spin_120s_linear_infinite]">
          <circle cx="50" cy="50" r="49.5" fill="none" stroke="currentColor" strokeWidth="0.15" />
          {Array.from({ length: 72 }).map((_, i) => (
            <line
              key={i}
              x1="50" y1="0.5" x2="50" y2={i % 6 === 0 ? 2.4 : 1.4}
              stroke="currentColor" strokeWidth={i % 6 === 0 ? 0.25 : 0.12}
              transform={`rotate(${i * 5} 50 50)`}
            />
          ))}
        </svg>
        <canvas
          ref={canvasRef}
          className={cn(
            "h-full w-full cursor-grab transition-opacity duration-[1.6s] ease-editorial [contain:layout_paint_size]",
            ready ? "opacity-100" : "opacity-0"
          )}
        />
        {/* 当前地点浮标 */}
        <div className="pointer-events-none absolute left-1/2 bottom-[6%] -translate-x-1/2">
          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="px-4 py-2 rounded-full bg-surface/90 border border-hairline shadow-paper text-center whitespace-nowrap"
            >
              <span className="font-serif italic text-sm text-ink">{active.en}</span>
              <span className="mx-2 text-ink-muted">·</span>
              <span className="text-xs text-ink-secondary">{active.location[0].toFixed(2)}°, {active.location[1].toFixed(2)}°</span>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="lg:col-span-5">
        <ol className="divide-y divide-hairline border-y border-hairline">
          {ATLAS_PLACES.map((p, i) => {
            const on = p.id === active.id;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => pick(p)}
                  className="group relative w-full flex items-baseline gap-4 py-3.5 text-left"
                >
                  {on && (
                    <motion.span
                      layoutId="globe-place-bar"
                      className="absolute left-0 top-0 bottom-0 w-full bg-accent-moss-soft -z-0"
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  <span className="relative font-serif italic text-xs text-ink-muted w-6 pl-2">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="relative flex-1 min-w-0">
                    <span className={cn("block font-serif text-xl transition-colors", on ? "text-accent-moss" : "text-ink group-hover:text-accent-moss")}>
                      {p.name}
                      <span className="ml-2 font-serif italic text-sm text-ink-muted">{p.en}</span>
                    </span>
                    <AnimatePresence initial={false}>
                      {on && (
                        <motion.span
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                          className="block overflow-hidden text-sm text-ink-secondary"
                        >
                          <span className="block pt-1">{p.note}</span>
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                  <span className={cn("relative pr-2 text-[10px] tracking-[0.2em] transition-opacity", on ? "opacity-100 text-accent-ochre" : "opacity-0")}>
                    EN ROUTE
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-4 text-xs text-ink-muted">拖动地球自由旋转 · 点击地名飞往那里</p>
      </div>
    </div>
  );
}
