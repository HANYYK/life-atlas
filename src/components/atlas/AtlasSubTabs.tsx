"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/**
 * 我的图鉴（My Atlas）轻量级二级标签栏
 * 将「愿望 / 经历 / 未来」自然收拢在同一一级入口「我的图鉴」下
 */
const SUB_TABS = [
  { href: "/my-list", label: "愿望", en: "Wishes" },
  { href: "/memories", label: "经历", en: "Memories" },
  { href: "/future", label: "未来", en: "Future" },
];

export function AtlasSubTabs() {
  const pathname = usePathname();

  return (
    <div className="border-b border-hairline">
      <div className="flex items-center gap-8">
        {SUB_TABS.map((tab) => {
          const active =
            pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "relative pb-3.5 text-sm sm:text-base tracking-wide transition-colors",
                active
                  ? "text-ink font-medium"
                  : "text-ink-muted hover:text-ink-secondary"
              )}
            >
              <span>{tab.label}</span>
              {active && (
                <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-accent-moss rounded-full" />
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
