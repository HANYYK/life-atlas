"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Wallet,
} from "lucide-react";
import { CinematicHero, ReadingProgress, heroPill } from "@/components/effects/CinematicHero";
import { JourneyPaths } from "@/components/effects/JourneyPaths";
import { MemoryFormModal } from "@/components/memories/MemoryFormModal";
import { Magnetic, Reveal, SplitText } from "@/components/motion/primitives";
import { EditorialCover } from "@/components/ui/EditorialCover";
import { WishFormModal } from "@/components/wishes/WishFormModal";
import { useAtlas } from "@/context/AtlasContext";
import {
  resolveCategoryName,
  WISH_PRIORITY_MAP,
  WISH_STATUS_MAP,
} from "@/lib/constants";
import { cn, formatEditorialDate, generateId } from "@/lib/utils";
import { WishStatus } from "@/types/atlas";

/** 旅程主线：从收藏到亲历；搁置 / 放下是主线之外的「岔路」 */
const JOURNEY: { key: WishStatus; en: string }[] = [
  { key: "saved", en: "Saved" },
  { key: "preparing", en: "Preparing" },
  { key: "in_progress", en: "En Route" },
  { key: "experienced", en: "Arrived" },
];
const DETOURS: { key: WishStatus; en: string }[] = [
  { key: "paused", en: "Paused" },
  { key: "released", en: "Let Go" },
];

export function WishDetailView({ wishId }: { wishId: string }) {
  const router = useRouter();
  const { atlas, isLoading, updateWish, deleteWish, toggleWishPreparation, notify } = useAtlas();

  const [openEditModal, setOpenEditModal] = useState(false);
  const [openRecordMemoryModal, setOpenRecordMemoryModal] = useState(false);
  const [newPrepInput, setNewPrepInput] = useState("");
  const [statusNoteInput, setStatusNoteInput] = useState("");

  if (isLoading && !atlas) {
    return <div className="py-24 text-center text-sm text-ink-secondary">正在展开愿望档案……</div>;
  }

  const wish = atlas?.wishes.find((w) => w.id === wishId);
  const linkedMemories = atlas?.memories.filter((m) => m.linkedWishId === wishId) || [];

  if (!wish) {
    return (
      <div className="py-20 text-center space-y-4">
        <p className="font-serif text-xl text-ink">未找到该愿望记录</p>
        <p className="text-xs text-ink-muted">它可能已被移除，或链接地址有误。</p>
        <Link href="/my-list" className="inline-flex items-center gap-1.5 px-4 py-2 text-xs rounded-full bg-accent-moss text-white">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>返回我的清单</span>
        </Link>
      </div>
    );
  }

  const categoryLabel = resolveCategoryName(wish.category, atlas?.profile.customCategories);
  const journeyIndex = JOURNEY.findIndex((j) => j.key === wish.status);
  const onDetour = journeyIndex === -1;
  const doneCount = wish.preparations.filter((p) => p.done).length;

  async function handleQuickAddPrep(e: React.FormEvent) {
    e.preventDefault();
    const clean = newPrepInput.trim();
    if (!clean || !wish) return;
    await updateWish(wish.id, {
      preparations: [...wish.preparations, { id: generateId("prep"), text: clean, done: false }],
    });
    setNewPrepInput("");
  }

  async function handleRemovePrep(prepId: string) {
    if (!wish) return;
    await updateWish(wish.id, { preparations: wish.preparations.filter((p) => p.id !== prepId) });
  }

  async function handleStatusChange(nextStatus: WishStatus) {
    if (!wish || nextStatus === wish.status) return;
    await updateWish(wish.id, { status: nextStatus }, statusNoteInput);
    setStatusNoteInput("");
    notify(`状态已更新为「${WISH_STATUS_MAP[nextStatus].label}」`, "default");
  }

  const handleDelete = async () => {
    if (window.confirm(`确定要从清单中删除「${wish.title}」吗？`)) {
      await deleteWish(wish.id);
      router.push("/my-list");
    }
  };


  return (
    <div className="max-w-4xl mx-auto">
      <ReadingProgress />

      {/* ==================== 首屏 ==================== */}
      <CinematicHero
        src={wish.coverImage}
        fallback={<EditorialCover alt={wish.title} category={wish.category} aspectClassName="h-full w-full" />}
        topBar={
          <div className="flex items-center justify-between gap-3">
            <Link href="/my-list" className={heroPill}>
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>我的星图</span>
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
          <div className="flex flex-wrap items-center gap-2 text-[11px] tracking-[0.18em]">
            <span className="px-3 py-1 rounded-full bg-[#e2bb86] text-[#1c1b18] font-medium">{WISH_STATUS_MAP[wish.status]?.label}</span>
            <span className="px-3 py-1 rounded-full border border-[#f3eee3]/40">{categoryLabel}</span>
            <span className="px-3 py-1 rounded-full border border-[#f3eee3]/40">{WISH_PRIORITY_MAP[wish.priority]?.label}</span>
          </div>
          <h1 className="font-serif text-[34px] sm:text-6xl leading-[1.12] tracking-tight">
            <SplitText text={wish.title} delay={0.2} stagger={0.03} />
          </h1>
          {wish.description && (
            <motion.p
              className="text-sm sm:text-base text-[#f3eee3]/80 leading-relaxed max-w-2xl"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.7 }}
            >
              {wish.description}
            </motion.p>
          )}
          <p className="font-serif italic text-xs text-[#f3eee3]/60">收录于 {formatEditorialDate(wish.createdAt)}</p>
        </div>
      </CinematicHero>

      <div className="pt-14 sm:pt-20 space-y-16 sm:space-y-20">
        {/* ==================== 旅程轨道 ==================== */}
        <Reveal className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] tracking-[0.3em] uppercase text-ink-muted">The Journey</p>
              <h2 className="font-serif text-3xl sm:text-4xl text-ink mt-1">
                这颗星，<span className="display-italic text-accent-moss">走到了哪里</span>
              </h2>
            </div>
            <p className="text-xs text-ink-secondary max-w-xs">{WISH_STATUS_MAP[wish.status]?.gentleHint}</p>
          </div>

          <div className="relative pt-4 pb-2">
            {/* 轨道底线与已走过的金线 */}
            <div className="absolute left-[12.5%] right-[12.5%] top-[34px] h-px bg-hairline" />
            <motion.div
              className="absolute left-[12.5%] top-[34px] h-[2px] bg-accent-ochre origin-left"
              initial={false}
              animate={{ width: onDetour ? "0%" : `${(journeyIndex / (JOURNEY.length - 1)) * 75}%` }}
              transition={{ type: "spring", stiffness: 80, damping: 18 }}
            />
            <div className="relative grid grid-cols-4">
              {JOURNEY.map((j, i) => {
                const on = wish.status === j.key;
                const passed = !onDetour && i <= journeyIndex;
                return (
                  <button
                    key={j.key}
                    type="button"
                    onClick={() => handleStatusChange(j.key)}
                    className="group flex flex-col items-center gap-3 text-center"
                  >
                    <span className="relative flex items-center justify-center w-9 h-9">
                      {on && (
                        <motion.span
                          layoutId="journey-traveler"
                          className="absolute inset-0 rounded-full bg-accent-moss shadow-[0_0_0_6px_var(--accent-moss-soft)]"
                          transition={{ type: "spring", stiffness: 260, damping: 22 }}
                        />
                      )}
                      <span
                        className={cn(
                          "relative w-2.5 h-2.5 rounded-full transition-colors duration-500",
                          on ? "bg-canvas" : passed ? "bg-accent-ochre" : "bg-hairline group-hover:bg-ink-muted"
                        )}
                      />
                    </span>
                    <span className={cn("text-sm transition-colors", on ? "text-ink font-medium" : "text-ink-secondary group-hover:text-ink")}>
                      {WISH_STATUS_MAP[j.key].label}
                    </span>
                    <span className="font-serif italic text-[11px] text-ink-muted -mt-2">{j.en}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-ink-muted tracking-widest">岔路</span>
              {DETOURS.map((d) => {
                const on = wish.status === d.key;
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => handleStatusChange(d.key)}
                    className={cn(
                      "relative px-3.5 py-1.5 text-xs rounded-full border transition-colors",
                      on ? "text-canvas border-transparent" : "border-hairline text-ink-secondary hover:text-ink hover:border-ink-muted"
                    )}
                  >
                    {on && (
                      <motion.span layoutId="journey-traveler" className="absolute inset-0 rounded-full bg-ink-muted" transition={{ type: "spring", stiffness: 260, damping: 22 }} />
                    )}
                    <span className="relative">
                      {WISH_STATUS_MAP[d.key].label} <span className="font-serif italic opacity-70">{d.en}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={statusNoteInput}
              onChange={(e) => setStatusNoteInput(e.target.value)}
              placeholder="可选：换站时写一句心境批注…"
              className="flex-1 px-4 py-2 text-xs bg-transparent border-b border-hairline text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss transition-colors"
            />
          </div>
        </Reveal>

        {/* ==================== 从愿望到真实人生 ==================== */}
        <Reveal>
          <div className="relative overflow-hidden rounded-[20px] bg-[#1c1b18] text-[#ece8df] min-h-[260px]">
            <JourneyPaths count={20} />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_25%_50%,rgba(28,27,24,0.85),transparent_65%)]" />
            <div className="relative p-7 sm:p-10 flex flex-col sm:flex-row sm:items-end justify-between gap-8 min-h-[260px]">
              <div className="space-y-3 max-w-md">
                <p className="text-[10px] tracking-[0.3em] uppercase text-[#e2bb86]">From Wish to Life</p>
                <h3 className="font-serif text-3xl sm:text-4xl leading-tight">
                  {linkedMemories.length > 0 ? (
                    <>已有 <span className="display-italic text-[#e2bb86]">{linkedMemories.length}</span> 段真实经历</>
                  ) : (
                    <>当它真的发生，<br />为它冲洗一份档案</>
                  )}
                </h3>
                <p className="text-sm text-[#ece8df]/65">记录那天的照片、地点、故事与内心感受，还可生成专属人生记忆卡。</p>
              </div>
              <Magnetic>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setOpenRecordMemoryModal(true)}
                  className="group/btn relative overflow-hidden inline-flex items-center gap-2 pl-5 pr-6 py-3 text-sm rounded-full bg-[#f3eee3] text-[#1c1b18]"
                >
                  <span className="absolute inset-0 bg-[#e2bb86] translate-y-full transition-transform duration-500 ease-editorial group-hover/btn:translate-y-0" />
                  <Sparkles className="relative w-4 h-4" />
                  <span className="relative">记录这段人生经历</span>
                </motion.button>
              </Magnetic>
            </div>
          </div>

          {linkedMemories.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
              {linkedMemories.map((mem) => (
                <Link
                  key={mem.id}
                  href={`/memories/detail?id=${encodeURIComponent(mem.id)}`}
                  className="group flex gap-4 p-3 paper-card rounded-[14px] hover:shadow-elevated transition-shadow duration-500"
                >
                  <div className="w-24 shrink-0 overflow-hidden rounded-[8px]">
                    <EditorialCover
                      src={mem.photos[0]?.url}
                      alt={mem.title}
                      aspectClassName="aspect-[4/3]"
                      className="transition-transform duration-700 group-hover:scale-110"
                    />
                  </div>
                  <div className="min-w-0 py-1 space-y-1">
                    <p className="font-mono text-[10px] text-ink-muted">{mem.archiveNo} · {formatEditorialDate(mem.occurredAt)}</p>
                    <p className="font-serif text-base text-ink group-hover:text-accent-moss transition-colors line-clamp-2">{mem.title}</p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-ink-muted shrink-0 transition-transform duration-500 group-hover:rotate-45 group-hover:text-accent-moss" />
                </Link>
              ))}
            </div>
          )}
        </Reveal>

        {/* ==================== 内心追问 + 侧栏 ==================== */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-8">
            <Section no="01" title="为什么想做这件事" tone="text-accent-moss">
              {wish.whyWantToDo ? (
                <p className="font-serif text-lg sm:text-xl text-ink leading-[1.8] whitespace-pre-line">{wish.whyWantToDo}</p>
              ) : (
                <p className="text-sm text-ink-muted italic">尚未填写初心动机。点击上方「编辑」随时补充。</p>
              )}
            </Section>

            <Section no="02" title="期待获得什么体验" tone="text-accent-slate">
              {wish.expectedExperience ? (
                <p className="text-[15px] text-ink leading-[1.9] whitespace-pre-line">{wish.expectedExperience}</p>
              ) : (
                <p className="text-sm text-ink-muted italic">不必设限，想象当自己身处其中时最期待感受到的气息或心境。</p>
              )}
            </Section>

            <Section no="03" title="下一步轻行动（非强制）" tone="text-accent-ochre">
              {wish.nextAction ? (
                <p className="text-[15px] text-ink leading-relaxed pl-4 border-l-2 border-accent-ochre">{wish.nextAction}</p>
              ) : (
                <p className="text-sm text-ink-muted">暂无具体行动计划，安静收藏着也很好。</p>
              )}
            </Section>

            <Section no="04" title={wish.preparations.length ? `准备事项备忘 · 已备好 ${doneCount} 项` : "准备事项备忘"}>
              <ul className="space-y-1">
                <AnimatePresence initial={false}>
                  {wish.preparations.map((prep) => (
                    <motion.li
                      key={prep.id}
                      layout
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="group/prep flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => toggleWishPreparation(wish.id, prep.id)}
                        className="flex items-center gap-3 text-left flex-1 py-2"
                      >
                        <span className={cn("relative w-5 h-5 shrink-0 rounded-[6px] border transition-colors duration-300", prep.done ? "bg-accent-moss border-accent-moss" : "border-ink-muted/60")}>
                          <svg viewBox="0 0 20 20" className="absolute inset-0">
                            <motion.path
                              d="M5 10.5 L8.5 14 L15 6.5"
                              fill="none"
                              stroke="white"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              initial={false}
                              animate={{ pathLength: prep.done ? 1 : 0 }}
                              transition={{ duration: 0.35, ease: "easeOut" }}
                            />
                          </svg>
                        </span>
                        <span className="relative text-sm text-ink">
                          <span className={cn("transition-colors duration-300", prep.done && "text-ink-muted")}>{prep.text}</span>
                          <motion.span
                            className="absolute left-0 top-1/2 h-px bg-ink-muted origin-left"
                            initial={false}
                            animate={{ width: prep.done ? "100%" : "0%" }}
                            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                          />
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemovePrep(prep.id)}
                        className="text-ink-muted hover:text-ink p-1.5 opacity-0 group-hover/prep:opacity-100 transition-opacity"
                        aria-label="删除准备项"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
              {wish.preparations.length === 0 && (
                <p className="text-sm text-ink-muted">无需繁琐拆解任务，想到需要带什么或查什么时随手记在这里即可。</p>
              )}
              <form onSubmit={handleQuickAddPrep} className="flex items-center gap-2 pt-2">
                <input
                  type="text"
                  value={newPrepInput}
                  onChange={(e) => setNewPrepInput(e.target.value)}
                  placeholder="随手增加一项准备备忘…"
                  className="flex-1 px-1 py-2 text-sm bg-transparent border-b border-hairline text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss transition-colors"
                />
                <button type="submit" className="inline-flex items-center gap-1 px-4 py-2 text-xs rounded-full bg-ink text-canvas shrink-0">
                  <Plus className="w-3.5 h-3.5" />
                  <span>添加</span>
                </button>
              </form>
            </Section>

            <Section no="05" title="个人私密备注">
              {wish.personalNotes ? (
                <p className="text-[15px] text-ink-secondary leading-relaxed whitespace-pre-line">{wish.personalNotes}</p>
              ) : (
                <p className="text-sm text-ink-muted italic">暂无额外个人备注。</p>
              )}
            </Section>
          </div>

          <aside className="md:col-span-4 space-y-6 md:sticky md:top-8 self-start">
            <Reveal className="paper-card rounded-[18px] shadow-print p-6 space-y-5">
              <p className="text-[10px] tracking-[0.3em] uppercase text-ink-muted">Field Notes</p>
              <div className="flex items-start gap-3">
                <Calendar className="w-4 h-4 text-accent-moss mt-1 shrink-0" />
                <div>
                  <p className="text-[11px] text-ink-muted">预计什么时候实现</p>
                  <p className="font-serif text-lg text-ink">{wish.targetTime || "随缘，不设限"}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Wallet className="w-4 h-4 text-accent-moss mt-1 shrink-0" />
                <div>
                  <p className="text-[11px] text-ink-muted">预算范围</p>
                  <p className="font-serif text-lg text-ink">{wish.budget || "暂未设定"}</p>
                </div>
              </div>
              {wish.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-4 border-t border-hairline">
                  {wish.tags.map((tag) => (
                    <span key={tag} className="text-xs px-2.5 py-0.5 rounded-full border border-hairline text-ink-muted">#{tag}</span>
                  ))}
                </div>
              )}
            </Reveal>

            {wish.statusHistory.length > 0 && (
              <Reveal delay={0.1} className="paper-card rounded-[18px] shadow-print p-6 space-y-4">
                <p className="text-[10px] tracking-[0.3em] uppercase text-ink-muted">心意流转轨迹</p>
                <ol className="relative space-y-4 pl-5">
                  <span className="absolute left-[3px] top-1 bottom-1 w-px bg-hairline" />
                  {[...wish.statusHistory].reverse().map((log, idx) => (
                    <li key={`${log.changedAt}-${idx}`} className="relative">
                      <span className={cn("absolute -left-5 top-1.5 w-[7px] h-[7px] rounded-full", idx === 0 ? "bg-accent-ochre" : "bg-hairline")} />
                      <p className="text-xs text-ink">
                        {log.from
                          ? `${WISH_STATUS_MAP[log.from]?.label} → ${WISH_STATUS_MAP[log.to]?.label}`
                          : `收录为「${WISH_STATUS_MAP[log.to]?.label}」`}
                      </p>
                      <p className="font-serif italic text-[11px] text-ink-muted">{formatEditorialDate(log.changedAt)}</p>
                      {log.note && <p className="text-xs text-ink-secondary mt-1">“{log.note}”</p>}
                    </li>
                  ))}
                </ol>
              </Reveal>
            )}
          </aside>
        </div>
      </div>

      <WishFormModal open={openEditModal} onClose={() => setOpenEditModal(false)} existingWish={wish} />
      <MemoryFormModal
        open={openRecordMemoryModal}
        onClose={() => setOpenRecordMemoryModal(false)}
        preselectedWish={wish}
        onSaved={(memId) => router.push(`/memories/detail?id=${encodeURIComponent(memId)}`)}
      />
    </div>
  );
}

function Section({
  no,
  title,
  tone = "text-ink-muted",
  children,
}: {
  no: string;
  title: string;
  tone?: string;
  children: React.ReactNode;
}) {
  return (
    <Reveal className="grid grid-cols-[3.5rem_1fr] sm:grid-cols-[5rem_1fr] gap-4 py-7 border-t border-hairline">
      <span className={cn("font-serif italic text-4xl sm:text-5xl leading-none", tone)}>{no}</span>
      <div className="space-y-3">
        <h2 className="text-[11px] tracking-[0.26em] uppercase text-ink-muted">{title}</h2>
        {children}
      </div>
    </Reveal>
  );
}
