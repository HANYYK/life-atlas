"use client";

import React, { useState } from "react";
import { BookOpen, Plus, Sparkles, X } from "lucide-react";
import { MemoryFormModal } from "@/components/memories/MemoryFormModal";
import { WishFormModal } from "@/components/wishes/WishFormModal";

/**
 * 移动端专属悬浮速记按钮（拇指黄金热区）
 * 让手机端用户随时一键记下闪现的人生心愿，或拍下眼前意外发生的美好经历。
 */
export function MobileQuickCaptureFab() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openWishModal, setOpenWishModal] = useState(false);
  const [openMemoryModal, setOpenMemoryModal] = useState(false);

  return (
    <>
      <div className="lg:hidden fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 flex flex-col items-end gap-2.5">
        {menuOpen && (
          <div className="flex flex-col items-end gap-2 animate-atlas-in">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setOpenMemoryModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-full bg-surface text-ink border border-hairline shadow-elevated active:scale-95 transition-transform"
            >
              <BookOpen className="w-3.5 h-3.5 text-accent-ochre" />
              <span>记录此刻经历</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setOpenWishModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-full bg-surface text-ink border border-hairline shadow-elevated active:scale-95 transition-transform"
            >
              <Sparkles className="w-3.5 h-3.5 text-accent-moss" />
              <span>记下一个心愿</span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label={menuOpen ? "收起快捷记录" : "快速记录心愿或经历"}
          className="w-12 h-12 rounded-full bg-accent-moss text-white shadow-elevated flex items-center justify-center active:scale-95 transition-transform border border-white/15"
        >
          {menuOpen ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
        </button>
      </div>

      {/* 展开菜单时的轻遮罩，点击空白收起 */}
      {menuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-20 bg-black/20"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <WishFormModal
        open={openWishModal}
        onClose={() => setOpenWishModal(false)}
      />

      <MemoryFormModal
        open={openMemoryModal}
        onClose={() => setOpenMemoryModal(false)}
      />
    </>
  );
}
