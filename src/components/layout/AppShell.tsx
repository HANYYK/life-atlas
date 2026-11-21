"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Compass,
  Home,
  Lock,
  LogIn,
  LogOut,
  Moon,
  Sun,
  User,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { AmbientAudioPlayer } from "@/components/layout/AmbientAudioPlayer";
import { MobileQuickCaptureFab } from "@/components/layout/MobileQuickCaptureFab";
import { AmbientAudioProvider } from "@/context/AudioContext";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { useAtlas } from "@/context/AtlasContext";
import { cn } from "@/lib/utils";

/**
 * 四大极简一级导航：首页 / 探索 / 我的图鉴 / 我的
 */
const NAV_ITEMS = [
  {
    href: "/",
    label: "首页",
    mobileLabel: "首页",
    en: "01 · HOME",
    icon: Home,
    matchPrefixes: ["/"],
  },
  {
    href: "/discover",
    label: "探索",
    mobileLabel: "探索",
    en: "02 · EXPLORE",
    icon: Compass,
    matchPrefixes: ["/discover"],
  },
  {
    href: "/my-list",
    label: "我的图鉴",
    mobileLabel: "我的图鉴",
    en: "03 · ATLAS",
    icon: BookOpen,
    matchPrefixes: ["/my-list", "/memories", "/future"],
  },
  {
    href: "/profile",
    label: "我的",
    mobileLabel: "我的",
    en: "04 · PROFILE",
    icon: User,
    matchPrefixes: ["/profile", "/auth"],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AppShellInner>{children}</AppShellInner>
    </AuthProvider>
  );
}

function AppShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { atlas, isSaving, toast, dismissToast, setTheme } = useAtlas();
  const { user, logout } = useAuth();

  const isRouteActive = (item: (typeof NAV_ITEMS)[number]) => {
    return item.matchPrefixes.some((prefix) => {
      if (prefix === "/") return pathname === "/";
      return pathname === prefix || pathname.startsWith(`${prefix}/`);
    });
  };

  const activeNavItem =
    NAV_ITEMS.find((item) => isRouteActive(item)) || NAV_ITEMS[0];

  const currentTheme = atlas?.profile.theme || "warm-paper";

  const handleCycleTheme = () => {
    const next =
      currentTheme === "warm-paper"
        ? "night-ink"
        : currentTheme === "night-ink"
        ? "ivory-archive"
        : "warm-paper";
    setTheme(next);
  };

  return (
    <AmbientAudioProvider>
    <div className="min-h-screen flex flex-col lg:flex-row bg-canvas text-ink">
      {/* ==================== 桌面端左侧杂志目录导航栏 ==================== */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 bg-surface border-r border-hairline z-30">
        {/* 刊头标志 */}
        <div className="px-7 pt-8 pb-6 border-b border-hairline">
          <Link href="/" className="block group">
            <p className="font-serif text-[11px] tracking-[0.26em] uppercase text-ink-muted mb-1">
              Personal Archive
            </p>
            <div className="flex items-baseline gap-2">
              <span className="font-serif text-[28px] font-medium tracking-tight text-ink leading-none">
                Life <span className="display-italic text-accent-moss">Atlas</span>
              </span>
            </div>
            <p className="text-sm text-ink-secondary mt-0.5 tracking-widest">
              人生图鉴
            </p>
          </Link>
          <p className="text-xs text-ink-muted mt-3 leading-relaxed">
            一个人可以探索世界，两个人可以创造回忆，一家人可以留下属于彼此的共同人生。
          </p>
        </div>

        {/* 主目录导航 */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const active = isRouteActive(item);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group relative flex items-center justify-between px-3.5 py-2.5 rounded-[6px] transition-colors",
                  active
                    ? "text-accent-moss font-medium"
                    : "text-ink-secondary hover:text-ink"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="desk-nav-pill"
                    className="absolute inset-0 rounded-[6px] bg-accent-moss-soft"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  >
                    <span className="absolute left-0 top-2 bottom-2 w-[2.5px] bg-accent-moss rounded-r" />
                  </motion.span>
                )}
                <div className="relative flex items-center gap-3 transition-transform duration-500 ease-editorial group-hover:translate-x-1">
                  <Icon
                    className={cn(
                      "w-4 h-4 transition-colors",
                      active
                        ? "text-accent-moss"
                        : "text-ink-muted group-hover:text-ink"
                    )}
                  />
                  <span className="text-sm tracking-wide">{item.label}</span>
                </div>
                <span className="relative font-serif italic text-[11px] tracking-[0.1em] text-ink-muted/80">
                  {item.en.slice(0, 2)}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* 馆藏伴读背景配乐播放器 */}
        <AmbientAudioPlayer variant="sidebar" />

        {/* 底部私人馆藏印记、账号入口与主题快速切换 */}
        <div className="px-6 py-4 border-t border-hairline space-y-3 text-xs text-ink-muted">
          {user ? (
            <div className="p-2.5 rounded-[8px] bg-canvas border border-hairline flex items-center justify-between gap-2">
              <Link href="/profile" className="min-w-0 flex-1">
                <p className="text-xs font-medium text-ink truncate">
                  {user.nickname}
                </p>
                <p className="text-[11px] text-ink-muted truncate">
                  {user.phoneMasked || user.username}
                </p>
              </Link>
              <button
                type="button"
                onClick={logout}
                title="退出当前账号"
                className="p-1.5 rounded hover:bg-subtle text-ink-muted hover:text-ink transition-colors"
                aria-label="退出登录"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="w-full py-2 px-3 rounded-[8px] bg-accent-moss text-canvas text-xs font-medium flex items-center justify-center gap-1.5 hover:opacity-95 transition-opacity"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>登录 / 注册</span>
            </Link>
          )}
          <div className="flex items-center justify-between pt-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
              <Lock className="w-3 h-3" />
              <span>
                {isSaving
                  ? "正在保存…"
                  : "私人图鉴 · 默认私密"}
              </span>
            </span>
            <button
              type="button"
              onClick={handleCycleTheme}
              title="切换纸本/深墨阅读主题"
              className="p-1.5 rounded border border-hairline hover:bg-subtle text-ink-secondary transition-colors"
              aria-label="切换阅读主题"
            >
              {currentTheme === "night-ink" ? (
                <Sun className="w-3.5 h-3.5" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* ==================== 移动端顶部精简刊眉 ==================== */}
      <header className="lg:hidden sticky top-0 z-30 pt-safe bg-surface/95 backdrop-blur-md border-b border-hairline">
        <div className="flex items-center justify-between px-4 h-14">
          <Link href="/" className="flex items-baseline gap-2 min-w-0">
            <span className="font-serif text-lg font-semibold tracking-wide text-ink shrink-0">
              Life Atlas
            </span>
            <span className="text-[11px] px-2 py-0.5 rounded bg-subtle text-ink-secondary truncate">
              {activeNavItem.label}
            </span>
          </Link>
          <div className="flex items-center gap-1.5 shrink-0">
            {isSaving && (
              <span className="text-[10px] text-ink-muted mr-0.5">保存中</span>
            )}
            <Link
              href={user ? "/profile" : "/auth"}
              className={cn(
                "px-2.5 py-1.5 rounded-[6px] text-[11px] font-medium transition-opacity",
                user
                  ? "bg-subtle text-ink border border-hairline"
                  : "bg-accent-moss text-canvas"
              )}
            >
              {user ? user.nickname.slice(0, 4) : "登录"}
            </Link>
            <AmbientAudioPlayer variant="mobile" />
            <button
              type="button"
              onClick={handleCycleTheme}
              className="p-2 rounded border border-hairline text-ink-secondary active:scale-95 transition-transform"
              aria-label="切换阅读主题"
            >
              {currentTheme === "night-ink" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ==================== 中央主内容阅读区 ==================== */}
      <main className="flex-1 min-w-0 lg:pl-64 pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 py-5 sm:py-10">
          {children}
        </div>
      </main>

      {/* ==================== 移动端拇指热区悬浮速记按钮 ==================== */}
      <MobileQuickCaptureFab />

      {/* ==================== 移动端底部触控导航栏（固定四大一级入口） ==================== */}
      <nav
        aria-label="移动端主导航"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/96 backdrop-blur-md border-t border-hairline grid grid-cols-4 px-2 pt-1 pb-safe"
      >
        {NAV_ITEMS.map((item) => {
          const active = isRouteActive(item);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex flex-col items-center justify-center min-h-[50px] py-1 rounded transition-all active:scale-95",
                active ? "text-accent-moss font-medium" : "text-ink-muted"
              )}
            >
              {active && (
                <motion.span
                  layoutId="mobile-nav-ink"
                  className="absolute top-0 left-5 right-5 h-[2px] bg-accent-moss rounded-b"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <motion.span
                animate={{ y: active ? -1 : 0, scale: active ? 1.08 : 1 }}
                transition={{ type: "spring", stiffness: 400, damping: 22 }}
                className="mb-0.5"
              >
                <Icon className="w-[18px] h-[18px]" />
              </motion.span>
              <span className="text-[11px] leading-tight">
                {item.mobileLabel}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* ==================== 全局温和通知签条 ==================== */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.text}
            role="status"
            onClick={dismissToast}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            className={cn(
              "fixed bottom-[calc(5.2rem+env(safe-area-inset-bottom))] lg:bottom-7 left-4 right-4 sm:left-auto lg:right-8 z-50 sm:max-w-sm px-4 py-3 rounded-[10px] border shadow-elevated text-xs sm:text-sm cursor-pointer flex items-center gap-3",
              toast.tone === "warn"
                ? "bg-surface border-accent-ochre text-ink"
                : "bg-ink text-canvas border-ink"
            )}
          >
            <span className="relative flex w-2 h-2 shrink-0">
              <span className="absolute inset-0 rounded-full bg-accent-ochre animate-ink-pulse" />
              <span className="relative w-2 h-2 rounded-full bg-accent-ochre" />
            </span>
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    </AmbientAudioProvider>
  );
}
