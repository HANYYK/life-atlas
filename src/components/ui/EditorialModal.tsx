"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface EditorialModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

/**
 * 统一编辑部弹窗组件
 * - 桌面端：居中纸本模态框
 * - 移动端：原生底部抽屉（Bottom Sheet）视觉，含顶部拉手条、90dvh 防键盘遮挡与 iOS 安全区底部留白
 */
export function EditorialModal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = "max-w-2xl",
}: EditorialModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-6 transition-opacity"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={cn(
          "relative w-full bg-surface border-t sm:border border-hairline shadow-elevated rounded-t-2xl sm:rounded-lg max-h-[90dvh] sm:max-h-[90vh] flex flex-col animate-atlas-in",
          maxWidthClass
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 移动端底部抽屉顶部握柄指示条 */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <span className="w-10 h-1 rounded-full bg-hairline" />
        </div>

        {/* 头部刊眉 */}
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-3 sm:pt-5 pb-4 border-b border-hairline shrink-0">
          <div className="min-w-0">
            {subtitle && (
              <p className="font-serif text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-ink-muted mb-0.5 truncate">
                {subtitle}
              </p>
            )}
            <h2 className="text-base sm:text-xl font-medium text-ink tracking-wide leading-snug">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-1 text-ink-muted hover:text-ink hover:bg-subtle rounded-md transition-colors shrink-0"
            aria-label="关闭窗口"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 内容滚动区（含移动端底部安全区） */}
        <div className="px-5 sm:px-6 py-4 sm:py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] overflow-y-auto flex-1">
          {children}
        </div>
      </div>
    </div>
  );
}
