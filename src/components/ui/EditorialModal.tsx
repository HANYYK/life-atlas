"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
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

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="editorial-modal"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* 暖墨色遮罩：不用纯黑，保留纸本温度 */}
          <div className="absolute inset-0 bg-[#1c1b18]/55" />
          <motion.div
            className={cn(
              "paper-card relative w-full shadow-elevated rounded-t-[20px] sm:rounded-[14px] max-h-[90dvh] sm:max-h-[90vh] flex flex-col overflow-hidden",
              maxWidthClass
            )}
            onClick={(e) => e.stopPropagation()}
            initial={{ y: 60, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 260, damping: 28, mass: 0.9 }}
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
              <span className="w-10 h-1 rounded-full bg-hairline" />
            </div>

            <div className="flex items-start justify-between gap-4 px-5 sm:px-7 pt-3 sm:pt-6 pb-4 border-b border-hairline shrink-0">
              <div className="min-w-0">
                {subtitle && (
                  <p className="font-serif text-[10px] sm:text-[11px] uppercase tracking-[0.24em] text-ink-muted mb-1 truncate">
                    {subtitle}
                  </p>
                )}
                <h2 className="font-serif text-lg sm:text-2xl font-medium text-ink tracking-wide leading-snug">
                  {title}
                </h2>
              </div>
              <motion.button
                type="button"
                onClick={onClose}
                whileHover={{ rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                transition={{ type: "spring", stiffness: 300, damping: 18 }}
                className="p-2 -mr-1 text-ink-muted hover:text-ink rounded-full border border-transparent hover:border-hairline transition-colors shrink-0"
                aria-label="关闭窗口"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            <div className="px-5 sm:px-7 py-4 sm:py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] overflow-y-auto flex-1">
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
