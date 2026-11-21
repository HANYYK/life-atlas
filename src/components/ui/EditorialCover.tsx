"use client";

import React, { useState } from "react";
import { CORE_CATEGORY_MAP } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { CoreCategoryKey } from "@/types/atlas";

interface EditorialCoverProps {
  src?: string;
  alt: string;
  category?: string;
  catalogCode?: string;
  className?: string;
  aspectClassName?: string;
  overlayGradient?: boolean;
}

/**
 * 编辑部摄影封面组件
 * - 正常加载精选高质量摄影或用户上传的本地图片
 * - 当离线、网络受限或未设置图片时，自动呈现带有等高线肌理与馆藏编号的艺术纸本扉页，绝不出现破图图标
 */
export function EditorialCover({
  src,
  alt,
  category,
  catalogCode,
  className,
  aspectClassName = "aspect-[16/10]",
  overlayGradient = false,
}: EditorialCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  const catMeta =
    category && category in CORE_CATEGORY_MAP
      ? CORE_CATEGORY_MAP[category as CoreCategoryKey]
      : null;

  const tintColor = catMeta?.colorHex || "#384B42";
  const showFallbackArt = !src || imgFailed;

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-subtle select-none",
        aspectClassName,
        className
      )}
    >
      {/* 艺术纸本底板：加载前或离线回退时均保持高雅杂志插页质感 */}
      <div
        className="absolute inset-0 flex flex-col justify-between p-5"
        style={{
          background: `linear-gradient(145deg, ${tintColor}18 0%, ${tintColor}34 100%)`,
        }}
      >
        {/* 极简地理等高线几何纹理 */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 260"
          className="absolute inset-0 h-full w-full opacity-25 pointer-events-none"
          fill="none"
        >
          <circle
            cx="320"
            cy="50"
            r="140"
            stroke="currentColor"
            strokeWidth="0.75"
          />
          <circle
            cx="320"
            cy="50"
            r="98"
            stroke="currentColor"
            strokeWidth="0.75"
          />
          <circle
            cx="320"
            cy="50"
            r="58"
            stroke="currentColor"
            strokeWidth="0.75"
          />
          <path
            d="M-20 220 C 90 160, 210 240, 420 150"
            stroke="currentColor"
            strokeWidth="0.8"
          />
          <path
            d="M-20 248 C 110 190, 230 260, 420 185"
            stroke="currentColor"
            strokeWidth="0.6"
          />
        </svg>

        <div
          className={cn(
            "relative z-10 flex items-center justify-between text-[11px] tracking-[0.18em] uppercase text-ink-muted font-serif transition-opacity duration-500",
            !showFallbackArt && imgLoaded && "opacity-0"
          )}
        >
          <span>{catMeta?.englishLabel || "LIFE ATLAS ARCHIVE"}</span>
          {catalogCode && <span>{catalogCode}</span>}
        </div>

        {showFallbackArt && (
          <div className="relative z-10 max-w-[85%]">
            <p className="font-serif text-sm text-ink-secondary line-clamp-2 leading-snug">
              {alt}
            </p>
          </div>
        )}
      </div>

      {/* 真实摄影图层 */}
      {!showFallbackArt && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgFailed(true)}
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-all duration-500",
            imgLoaded ? "opacity-100 scale-100" : "opacity-0 scale-[1.01]"
          )}
        />
      )}

      {overlayGradient && (
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent pointer-events-none" />
      )}
    </div>
  );
}
