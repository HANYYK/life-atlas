"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  MapPin,
  Pencil,
  Share2,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { CinematicHero, ReadingProgress, heroPill } from "@/components/effects/CinematicHero";
import { MemoryCardGeneratorModal } from "@/components/memories/MemoryCardGeneratorModal";
import { MemoryFormModal } from "@/components/memories/MemoryFormModal";
import { Magnetic, Reveal, SplitText } from "@/components/motion/primitives";
import { EditorialCover } from "@/components/ui/EditorialCover";
import { useAtlas } from "@/context/AtlasContext";
import { formatEditorialDate } from "@/lib/utils";

export function MemoryDetailView({ memoryId }: { memoryId: string }) {
  const router = useRouter();
  const { atlas, isLoading, deleteMemory } = useAtlas();

  const [openEditModal, setOpenEditModal] = useState(false);
  const [openCardModal, setOpenCardModal] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  if (isLoading && !atlas) {
    return (
      <div className="py-24 text-center text-sm text-ink-secondary">
        正在展开这段人生记忆……
      </div>
    );
  }

  const memory = atlas?.memories.find((m) => m.id === memoryId);
  const linkedWish = memory?.linkedWishId
    ? atlas?.wishes.find((w) => w.id === memory.linkedWishId)
    : null;

  if (!memory) {
    return (
      <div className="py-20 text-center space-y-4">
        <p className="font-serif text-xl text-ink">未找到该经历档案</p>
        <Link
          href="/memories"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs rounded-full bg-accent-moss text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>返回人生档案</span>
        </Link>
      </div>
    );
  }

  const activePhoto = memory.photos[activePhotoIndex] || memory.photos[0] || null;
  const handleDelete = async () => {
    if (window.confirm(`确认删除人生档案《${memory.title}》吗？`)) {
      await deleteMemory(memory.id);
      router.push("/memories");
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <ReadingProgress />

      {/* ==================== 电影感首屏 ==================== */}
      <CinematicHero
        src={activePhoto?.url}
        imageKey={activePhoto?.id}
        fallback={
          <EditorialCover alt={memory.title} catalogCode={memory.archiveNo} aspectClassName="h-full w-full" />
        }
        topBar={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href="/memories" className={heroPill}>
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>人生档案</span>
            </Link>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setOpenEditModal(true)} className={heroPill}>
                <Pencil className="w-3.5 h-3.5" />
                <span>编辑</span>
              </button>
              <button type="button" onClick={handleDelete} className={`${heroPill} hover:text-red-700`}>
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">删除</span>
              </button>
            </div>
          </div>
        }
      >
        <div className="max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center gap-3 text-[10px] sm:text-[11px] tracking-[0.28em] uppercase text-[#f3eee3]/75">
            <span className="px-2.5 py-1 rounded-full border border-[#f3eee3]/40">Archive · {memory.archiveNo}</span>
            <span>Private Collection</span>
          </div>
          <h1 className="font-serif text-[34px] sm:text-6xl leading-[1.12] tracking-tight">
            <SplitText text={memory.title} delay={0.2} stagger={0.03} />
          </h1>
          <motion.div
            className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-[#f3eee3]/85"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.7 }}
          >
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              {formatEditorialDate(memory.occurredAt)}
            </span>
            {memory.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                {memory.location}
              </span>
            )}
            {memory.companions && (
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                {memory.companions}
              </span>
            )}
            {memory.seasonNote && <span className="font-serif italic text-[#e2bb86]">{memory.seasonNote}</span>}
          </motion.div>
        </div>
      </CinematicHero>

      {/* ==================== 胶片缩略条 ==================== */}
      {memory.photos.length > 1 && (
        <div className="bleed bg-[#16140f] px-4 sm:px-8 py-4">
          <div className="max-w-6xl mx-auto flex gap-3 overflow-x-auto no-scrollbar">
            {memory.photos.map((ph, idx) => {
              const on = idx === activePhotoIndex;
              return (
                <button
                  key={ph.id}
                  type="button"
                  onClick={() => setActivePhotoIndex(idx)}
                  className="relative shrink-0 w-28 sm:w-36 text-left group"
                >
                  <div className={`relative aspect-[3/2] overflow-hidden rounded-[2px] transition-all duration-500 ${on ? "opacity-100" : "opacity-45 group-hover:opacity-80"}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ph.url} alt={ph.caption || `图片 ${idx + 1}`} className="h-full w-full object-cover" />
                  </div>
                  <span className="block pt-1.5 font-mono text-[9px] tracking-[0.2em] text-[#e2bb86]/80">
                    {String(idx + 1).padStart(2, "0")}A {ph.caption ? `· ${ph.caption}` : ""}
                  </span>
                  {on && (
                    <motion.span
                      layoutId="memory-frame"
                      className="absolute -inset-1 rounded-[3px] border border-[#e2bb86]"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== 正文 ==================== */}
      <article className="pt-14 sm:pt-20 space-y-14 sm:space-y-20">
        {activePhoto?.caption && (
          <p className="text-center font-serif italic text-sm text-ink-muted -mt-6">▲ {activePhoto.caption}</p>
        )}

        <Reveal className="grid grid-cols-1 sm:grid-cols-12 gap-6">
          <div className="sm:col-span-3 space-y-2">
            <p className="text-[10px] tracking-[0.3em] uppercase text-ink-muted">The Record</p>
            <p className="font-serif italic text-5xl text-accent-ochre leading-none">01</p>
            <p className="text-xs text-ink-muted">经历纪实</p>
          </div>
          <div className="sm:col-span-9 text-[15px] sm:text-[17px] text-ink leading-[2.05] whitespace-pre-line first-letter:font-serif first-letter:text-[64px] first-letter:float-left first-letter:mr-3 first-letter:mt-2 first-letter:leading-[0.85] first-letter:text-accent-moss">
            {memory.story}
          </div>
        </Reveal>

        {memory.feelings && (
          <Reveal className="bleed relative py-16 sm:py-24 bg-subtle/60 border-y border-hairline overflow-hidden">
            <span aria-hidden="true" className="absolute left-1/2 -translate-x-1/2 -top-10 font-serif text-[260px] leading-none text-accent-ochre/15 select-none">
              “
            </span>
            <div className="relative max-w-3xl mx-auto px-6 text-center space-y-6">
              <p className="text-[10px] tracking-[0.3em] uppercase text-accent-moss">当时的内心感受</p>
              <p className="font-serif text-2xl sm:text-4xl text-ink leading-[1.5] whitespace-pre-line">
                {memory.feelings}
              </p>
              <p className="font-serif italic text-sm text-ink-muted">— {formatEditorialDate(memory.occurredAt)}</p>
            </div>
          </Reveal>
        )}

        {memory.tags.length > 0 && (
          <Reveal className="flex flex-wrap justify-center gap-2">
            {memory.tags.map((t) => (
              <span key={t} className="text-xs px-3 py-1 rounded-full border border-hairline text-ink-secondary">
                #{t}
              </span>
            ))}
          </Reveal>
        )}

        <Reveal className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6">
          {linkedWish ? (
            <Link
              href={`/my-list/detail?id=${encodeURIComponent(linkedWish.id)}`}
              className="group paper-card rounded-[18px] shadow-print p-7 flex flex-col justify-between gap-6 hover:shadow-elevated transition-shadow duration-500"
            >
              <p className="text-[10px] tracking-[0.3em] uppercase text-accent-moss">回溯最初的心愿</p>
              <p className="font-serif text-2xl text-ink leading-snug group-hover:text-accent-moss transition-colors">
                {linkedWish.title}
              </p>
              <span className="inline-flex items-center gap-1.5 text-sm text-accent-moss">
                <span className="ink-link">它曾经是夜空里的一颗星</span>
                <ArrowUpRight className="w-4 h-4 transition-transform duration-500 group-hover:rotate-45" />
              </span>
            </Link>
          ) : (
            <div className="paper-card rounded-[18px] shadow-print p-7 flex flex-col justify-between gap-6">
              <p className="text-[10px] tracking-[0.3em] uppercase text-accent-ochre inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Serendipity
              </p>
              <p className="font-serif text-2xl text-ink leading-snug">
                这段经历并非来自预设清单，而是生活馈赠的<span className="display-italic text-accent-ochre">意外美好</span>。
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => setOpenCardModal(true)}
            className="group relative overflow-hidden rounded-[18px] bg-[#1c1b18] text-[#f3eee3] p-7 text-left flex flex-col justify-between gap-6"
          >
            <span className="absolute -right-10 -bottom-10 w-48 h-48 rounded-full bg-[radial-gradient(circle,rgba(226,187,134,0.35),transparent_65%)] transition-transform duration-700 ease-editorial group-hover:scale-150" />
            <p className="relative text-[10px] tracking-[0.3em] uppercase text-[#e2bb86]">Memory Card</p>
            <p className="relative font-serif text-2xl leading-snug">把这一页，冲印成一张高清人生记忆卡</p>
            <Magnetic className="relative self-start">
              <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#f3eee3] text-[#1c1b18] text-sm">
                <Share2 className="w-4 h-4" /> 生成记忆卡
              </span>
            </Magnetic>
          </button>
        </Reveal>
      </article>

      <MemoryFormModal open={openEditModal} onClose={() => setOpenEditModal(false)} existingMemory={memory} />
      <MemoryCardGeneratorModal memory={memory} open={openCardModal} onClose={() => setOpenCardModal(false)} />
    </div>
  );
}
