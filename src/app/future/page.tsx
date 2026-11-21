"use client";

import React, { useEffect, useState } from "react";
import {
  BookMarked,
  HelpCircle,
  History,
  Lock,
  Mail,
  MailOpen,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { motion } from "motion/react";
import { AtlasSubTabs } from "@/components/atlas/AtlasSubTabs";
import { HorizonScene } from "@/components/effects/HorizonScene";
import { SplitText } from "@/components/motion/primitives";
import { EditorialModal } from "@/components/ui/EditorialModal";
import { useAtlas } from "@/context/AtlasContext";
import {
  formatEditorialDate,
  getDaysUntil,
  getTodayDateString,
} from "@/lib/utils";
import { FutureLetter } from "@/types/atlas";

export default function FutureMePage() {
  const {
    atlas,
    isLoading,
    updateFutureHorizons,
    addImportantQuestion,
    updateImportantQuestion,
    deleteImportantQuestion,
    createFutureLetter,
    openFutureLetter,
    deleteFutureLetter,
    createLifeVersion,
    deleteLifeVersion,
  } = useAtlas();

  // 三大时间维度本地编辑状态
  const [activeMobileHorizon, setActiveMobileHorizon] = useState<
    "now" | "next" | "distant"
  >("now");
  const [nowText, setNowText] = useState("");
  const [nextStageText, setNextStageText] = useState("");
  const [distantFutureText, setDistantFutureText] = useState("");
  const [horizonDirty, setHorizonDirty] = useState(false);

  // 重要人生问题表单
  const [newQuestion, setNewQuestion] = useState("");
  const [newQuestionThought, setNewQuestionThought] = useState("");
  const [editingQId, setEditingQId] = useState<string | null>(null);
  const [editQText, setEditQText] = useState("");
  const [editQThought, setEditQThought] = useState("");

  // 写给未来的信弹窗
  const [openLetterComposer, setOpenLetterComposer] = useState(false);
  const [letterTitle, setLetterTitle] = useState("");
  const [letterMood, setLetterMood] = useState("");
  const [letterUnlockDate, setLetterUnlockDate] = useState("");
  const [letterContent, setLetterContent] = useState("");
  const [readingLetter, setReadingLetter] = useState<FutureLetter | null>(null);

  // 人生版本记录弹窗
  const [openVersionModal, setOpenVersionModal] = useState(false);
  const [verName, setVerName] = useState("");
  const [verMostWanted, setVerMostWanted] = useState("");
  const [verChanged, setVerChanged] = useState("");
  const [verRealized, setVerRealized] = useState("");
  const [verNewInterests, setVerNewInterests] = useState("");
  const [verNote, setVerNote] = useState("");

  useEffect(() => {
    if (!atlas) return;
    setNowText(atlas.futureHorizons.now || "");
    setNextStageText(atlas.futureHorizons.nextStage || "");
    setDistantFutureText(atlas.futureHorizons.distantFuture || "");
    setHorizonDirty(false);
  }, [
    atlas?.futureHorizons.now,
    atlas?.futureHorizons.nextStage,
    atlas?.futureHorizons.distantFuture,
    atlas,
  ]);

  if (isLoading && !atlas) {
    return (
      <div className="py-24 text-center text-sm text-ink-secondary">
        正在展开跨时间维度的思考手稿……
      </div>
    );
  }

  async function handleSaveHorizons() {
    await updateFutureHorizons({
      now: nowText,
      nextStage: nextStageText,
      distantFuture: distantFutureText,
    });
    setHorizonDirty(false);
  }

  async function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!newQuestion.trim()) return;
    await addImportantQuestion(newQuestion, newQuestionThought);
    setNewQuestion("");
    setNewQuestionThought("");
  }

  async function handleSubmitLetter(e: React.FormEvent) {
    e.preventDefault();
    const created = await createFutureLetter({
      title: letterTitle,
      moodWhenWritten: letterMood,
      unlockDate: letterUnlockDate,
      content: letterContent,
    });
    if (created) {
      setLetterTitle("");
      setLetterMood("");
      setLetterUnlockDate("");
      setLetterContent("");
      setOpenLetterComposer(false);
    }
  }

  // 打开新建人生版本时，自动根据当前清单与档案提供温和草稿线索
  function handleOpenVersionComposer() {
    const today = getTodayDateString();
    const yearMonth = today.slice(0, 7);
    setVerName(`Chapter ${yearMonth}`);

    const essentialWishes =
      atlas?.wishes
        .filter((w) => w.priority === "essential" && w.status !== "released")
        .map((w) => w.title)
        .slice(0, 2) || [];
    const changedWishes =
      atlas?.wishes
        .filter((w) => w.status === "released" || w.status === "paused")
        .map((w) => `${w.title}（${w.status === "released" ? "已释怀放下" : "暂时搁置"}）`)
        .slice(0, 2) || [];
    const realizedMemories =
      atlas?.memories.map((m) => m.title).slice(0, 2) || [];

    setVerMostWanted(essentialWishes.join("；"));
    setVerChanged(changedWishes.join("；"));
    setVerRealized(realizedMemories.join("；"));
    setVerNewInterests("");
    setVerNote("");
    setOpenVersionModal(true);
  }

  async function handleSubmitVersion(e: React.FormEvent) {
    e.preventDefault();
    if (!verName.trim()) return;
    await createLifeVersion({
      versionName: verName.trim(),
      mostWanted: verMostWanted.trim(),
      changedWishes: verChanged.trim(),
      realizedThings: verRealized.trim(),
      newInterests: verNewInterests.trim(),
      reflectionNote: verNote.trim(),
    });
    setOpenVersionModal(false);
  }

  const questions = atlas?.futureHorizons.importantQuestions || [];
  const letters = atlas?.letters || [];
  const lifeVersions = atlas?.lifeVersions || [];

  return (
    <div className="space-y-14">
      <AtlasSubTabs />

      {/* ==================== 1. 首屏：三重地平线 ==================== */}
      <header className="relative">
        <div className="relative z-10 max-w-2xl space-y-6 pt-2">
          <p className="text-[11px] tracking-[0.3em] uppercase text-accent-moss">My Atlas · Future</p>
          <h1 className="font-serif font-medium text-ink tracking-tight leading-[1.02] text-[52px] sm:text-[80px]">
            <SplitText text="望向" delay={0.1} />
            <span className="display-italic text-accent-ochre">
              <SplitText text="地平线" delay={0.25} stagger={0.08} />
            </span>
          </h1>
          <p className="text-sm sm:text-[15px] text-ink-secondary leading-[1.9] max-w-lg">
            这不是一份用来考核自己的计划书，而是一处安静的望远镜。近处是现在，再远是一到三年，最远处是不受限制的人生。
          </p>
        </div>
        <div className="bleed -mt-16 sm:-mt-28">
          <HorizonScene className="h-[300px] sm:h-[420px]" />
        </div>
      </header>

      {/* ==================== 2. 三个时间维度思考 ==================== */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] tracking-[0.3em] uppercase text-ink-muted">Chapter I · Three Horizons</p>
            <h2 className="font-serif text-3xl sm:text-4xl text-ink mt-1">三个人生<span className="display-italic">时间维度</span></h2>
            <p className="text-xs text-ink-muted">
              随时修订你的阶段思考，最近保存于{" "}
              {formatEditorialDate(atlas?.futureHorizons.updatedAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSaveHorizons}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm rounded-[6px] transition-all ${
              horizonDirty
                ? "bg-accent-moss text-white shadow-paper"
                : "border border-hairline bg-surface text-ink-secondary hover:bg-subtle"
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            <span>{horizonDirty ? "保存刚刚写下的思考" : "保存思考手稿"}</span>
          </button>
        </div>

        {/* 移动端三维度快捷切换栏（避免手机端竖向堆叠三个大输入框造成滚动疲劳） */}
        <div className="lg:hidden grid grid-cols-3 gap-1.5 p-1 bg-surface border border-hairline rounded-[6px]">
          {[
            { key: "now" as const, label: "现在" },
            { key: "next" as const, label: "1–3 年" },
            { key: "distant" as const, label: "更远未来" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveMobileHorizon(tab.key)}
              className={`relative py-2 text-xs rounded-[4px] transition-colors ${
                activeMobileHorizon === tab.key ? "text-white font-medium" : "text-ink-secondary"
              }`}
            >
              {activeMobileHorizon === tab.key && (
                <motion.span layoutId="horizon-tab" className="absolute inset-0 rounded-[4px] bg-accent-moss" transition={{ type: "spring", stiffness: 400, damping: 32 }} />
              )}
              <span className="relative">{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 维度一：现在 */}
          <div
            className={`${
              activeMobileHorizon === "now" ? "flex" : "hidden lg:flex"
            } relative p-6 sm:p-7 paper-card rounded-[16px] shadow-print flex-col space-y-4 overflow-hidden transition-shadow duration-500 hover:shadow-elevated focus-within:shadow-elevated`}
          >
            <div className="space-y-1">
              <span className="font-serif text-[11px] tracking-[0.2em] uppercase text-accent-moss">
                HORIZON I · PRESENT
              </span>
              <span aria-hidden="true" className="absolute -right-2 -top-6 font-serif italic text-[110px] leading-none text-accent-moss/10 select-none">I</span>
              <h3 className="font-serif text-xl text-ink leading-snug">
                现在：我正在经历什么？
              </h3>
              <p className="text-xs text-ink-muted">
                记录当下的生活节律、正在面对的课题与珍视的日常。
              </p>
            </div>
            <textarea
              rows={6}
              value={nowText}
              onChange={(e) => {
                setNowText(e.target.value);
                setHorizonDirty(true);
              }}
              placeholder="此刻我正处于怎样的人生季节？每天最占据我心神和最滋养我的是什么……"
              className="relative w-full flex-1 p-4 text-sm bg-canvas/60 border border-hairline rounded-[10px] text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss focus:bg-canvas leading-[1.9] transition-colors bg-[linear-gradient(transparent_calc(1.9em-1px),var(--border-hairline)_calc(1.9em-1px),var(--border-hairline)_1.9em,transparent_1.9em)] bg-[length:100%_1.9em] bg-local"
            />
          </div>

          {/* 维度二：下一阶段 1-3年 */}
          <div
            className={`${
              activeMobileHorizon === "next" ? "flex" : "hidden lg:flex"
            } relative p-6 sm:p-7 paper-card rounded-[16px] shadow-print flex-col space-y-4 overflow-hidden transition-shadow duration-500 hover:shadow-elevated focus-within:shadow-elevated`}
          >
            <div className="space-y-1">
              <span className="font-serif text-[11px] tracking-[0.2em] uppercase text-accent-slate">
                HORIZON II · NEXT 1–3 YEARS
              </span>
              <span aria-hidden="true" className="absolute -right-2 -top-6 font-serif italic text-[110px] leading-none text-accent-slate/10 select-none">II</span>
              <h3 className="font-serif text-xl text-ink leading-snug">
                下一阶段：未来 1 至 3 年，我希望发生什么变化？
              </h3>
              <p className="text-xs text-ink-muted">
                不是死板的业绩指标，而是希望自己长出怎样的能力与状态。
              </p>
            </div>
            <textarea
              rows={6}
              value={nextStageText}
              onChange={(e) => {
                setNextStageText(e.target.value);
                setHorizonDirty(true);
              }}
              placeholder="未来一到三年，我希望在居住环境、创作、关系或内心秩序上发生哪些温和的转变……"
              className="relative w-full flex-1 p-4 text-sm bg-canvas/60 border border-hairline rounded-[10px] text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss focus:bg-canvas leading-[1.9] transition-colors bg-[linear-gradient(transparent_calc(1.9em-1px),var(--border-hairline)_calc(1.9em-1px),var(--border-hairline)_1.9em,transparent_1.9em)] bg-[length:100%_1.9em] bg-local"
            />
          </div>

          {/* 维度三：更远的未来 */}
          <div
            className={`${
              activeMobileHorizon === "distant" ? "flex" : "hidden lg:flex"
            } relative p-6 sm:p-7 paper-card rounded-[16px] shadow-print flex-col space-y-4 overflow-hidden transition-shadow duration-500 hover:shadow-elevated focus-within:shadow-elevated`}
          >
            <div className="space-y-1">
              <span className="font-serif text-[11px] tracking-[0.2em] uppercase text-accent-ochre">
                HORIZON III · UNBOUNDED
              </span>
              <span aria-hidden="true" className="absolute -right-2 -top-6 font-serif italic text-[110px] leading-none text-accent-ochre/10 select-none">III</span>
              <h3 className="font-serif text-xl text-ink leading-snug">
                更远的未来：如果不受眼前条件限制，我想怎样生活？
              </h3>
              <p className="text-xs text-ink-muted">
                暂时卸下现实顾虑，描绘理想中普通一天的清晨与傍晚。
              </p>
            </div>
            <textarea
              rows={6}
              value={distantFutureText}
              onChange={(e) => {
                setDistantFutureText(e.target.value);
                setHorizonDirty(true);
              }}
              placeholder="如果不用迎合任何世俗模板，我理想中的栖居地、日常劳作与陪伴关系会是什么模样……"
              className="relative w-full flex-1 p-4 text-sm bg-canvas/60 border border-hairline rounded-[10px] text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss focus:bg-canvas leading-[1.9] transition-colors bg-[linear-gradient(transparent_calc(1.9em-1px),var(--border-hairline)_calc(1.9em-1px),var(--border-hairline)_1.9em,transparent_1.9em)] bg-[length:100%_1.9em] bg-local"
            />
          </div>
        </div>
      </section>

      {/* ==================== 3. 写给未来的自己（时间胶囊信件） ==================== */}
      <section className="space-y-5 border-t border-hairline pt-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="font-serif text-[11px] uppercase tracking-[0.2em] text-ink-muted">
              TIME CAPSULE LETTERS
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-ink">写给<span className="display-italic text-accent-ochre">未来</span>的自己</h2>
            <p className="text-xs sm:text-sm text-ink-secondary">
              写一封设定开启日期的信。在开启日到来前，信件将保持火漆封存状态；到期后方可拆封阅读。
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const nextYear = new Date();
              nextYear.setFullYear(nextYear.getFullYear() + 1);
              setLetterUnlockDate(nextYear.toISOString().slice(0, 10));
              setOpenLetterComposer(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm rounded-[6px] bg-accent-moss text-white hover:opacity-95 shrink-0 self-start sm:self-auto"
          >
            <Mail className="w-4 h-4" />
            <span>写一封给未来的信</span>
          </button>
        </div>

        {letters.length === 0 ? (
          <div className="p-8 bg-surface border border-hairline rounded-[8px] text-center text-sm text-ink-secondary">
            还没有封存的未来信件。写下此刻的心境，送给半年或三年后的自己吧。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-12 pt-4">
            {letters.map((lt, idx) => {
              const daysLeft = getDaysUntil(lt.unlockDate);
              const isLocked = daysLeft > 0;
              const openLetter = async () => {
                if (isLocked) return;
                await openFutureLetter(lt.id);
                setReadingLetter(lt);
              };

              return (
                <motion.div
                  key={lt.id}
                  initial={{ opacity: 0, y: 40, rotate: idx % 2 ? 1.5 : -1.5 }}
                  whileInView={{ opacity: 1, y: 0, rotate: idx % 2 ? 0.8 : -0.8 }}
                  viewport={{ once: true }}
                  transition={{ type: "spring", stiffness: 120, damping: 16 }}
                  className="space-y-4"
                >
                  <motion.div
                    initial="rest"
                    animate="rest"
                    whileHover="hover"
                    onClick={openLetter}
                    className={`relative aspect-[1.6/1] [perspective:1200px] ${isLocked ? "cursor-default" : "cursor-pointer"}`}
                  >
                    {/* 信封背面 */}
                    <div className="absolute inset-0 rounded-[10px] bg-[#e9dfcb] shadow-[0_30px_50px_-30px_rgba(60,45,25,0.55)]" />

                    {/* 信纸：已到期可抽出一截 */}
                    <motion.div
                      variants={{ rest: { y: 0 }, hover: { y: isLocked ? -4 : "-38%" } }}
                      transition={{ type: "spring", stiffness: 180, damping: 18, delay: isLocked ? 0 : 0.15 }}
                      className="absolute inset-x-[7%] top-[8%] bottom-[10%] rounded-[4px] bg-[#fbf8f1] p-4 sm:p-5 shadow-sm text-[#1c1b18] bg-[linear-gradient(transparent_23px,#e7dfcf_24px)] bg-[length:100%_24px]"
                      style={{ zIndex: 10 }}
                    >
                      <p className="font-serif text-base sm:text-lg leading-snug">《{lt.title}》</p>
                      <p className="mt-2 text-xs leading-[24px] text-[#57534c] line-clamp-3">
                        {isLocked ? "此信已封缄，等到约定的那一天再读。" : lt.content}
                      </p>
                    </motion.div>

                    {/* 信封前袋 */}
                    <svg viewBox="0 0 160 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full rounded-[10px]" style={{ zIndex: 20 }}>
                      <path d="M0 100 L0 1 L80 66 L160 1 L160 100 Z" fill="#e3d6bd" />
                      <path d="M0 100 L80 60 L160 100" fill="none" stroke="#cdbd9e" strokeWidth="0.4" />
                    </svg>

                    {/* 封盖：已到期时悬停翻开 */}
                    <motion.div
                      variants={{
                        rest: { rotateX: 0, zIndex: 30 },
                        hover: { rotateX: isLocked ? 0 : 178, zIndex: isLocked ? 30 : 5 },
                      }}
                      transition={{ type: "spring", stiffness: 140, damping: 18 }}
                      className="absolute inset-x-0 top-0 h-[70%] origin-top [transform-style:preserve-3d]"
                    >
                      <svg viewBox="0 0 160 70" preserveAspectRatio="none" className="h-full w-full drop-shadow-[0_2px_2px_rgba(90,70,40,0.15)]">
                        <path d="M0 0 L160 0 L80 68 Z" fill="#dccdb0" />
                        <path d="M0 0 L80 68 L160 0" fill="none" stroke="#c7b591" strokeWidth="0.5" />
                      </svg>
                    </motion.div>

                    {/* 火漆印 */}
                    <motion.div
                      variants={{ rest: { scale: 1, rotate: 0, opacity: 1 }, hover: isLocked ? { scale: 1.06, rotate: -6 } : { scale: 0.6, opacity: 0 } }}
                      transition={{ type: "spring", stiffness: 260, damping: 14 }}
                      className="absolute left-1/2 top-[66%] -translate-x-1/2 -translate-y-1/2 w-14 h-14 sm:w-16 sm:h-16"
                      style={{ zIndex: 40 }}
                    >
                      <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-[0_4px_6px_rgba(90,40,20,0.35)]">
                        <path d="M50 4 C62 6 70 2 78 12 C90 18 92 30 96 42 C98 56 94 66 88 76 C80 88 68 94 54 96 C40 98 28 94 18 86 C8 76 2 64 4 50 C4 36 10 22 22 14 C30 8 40 2 50 4 Z" fill={isLocked ? "#9a3f2c" : "#6e7d5f"} />
                        <circle cx="50" cy="50" r="30" fill="none" stroke="#f3d9b5" strokeOpacity="0.45" strokeWidth="1.2" />
                      </svg>
                      <span className="absolute inset-0 flex items-center justify-center">
                        {isLocked ? <Lock className="w-5 h-5 text-[#f3d9b5]" /> : <MailOpen className="w-5 h-5 text-[#f3eee3]" />}
                      </span>
                    </motion.div>

                    {/* 邮戳 */}
                    <div className="absolute right-4 bottom-3 text-right font-mono text-[9px] leading-tight text-[#8a7350]" style={{ zIndex: 25 }}>
                      <p>POSTED {lt.createdAt.slice(0, 10)}</p>
                      <p>OPEN ON {lt.unlockDate}</p>
                    </div>
                  </motion.div>

                  <div className="flex items-center justify-between gap-3 px-1 text-xs">
                    <div className="min-w-0">
                      {isLocked ? (
                        <p className="inline-flex items-center gap-1.5 text-accent-ochre font-medium">
                          <span className="font-serif italic text-2xl leading-none tabular-nums">{daysLeft}</span>
                          <span>天后开启</span>
                        </p>
                      ) : (
                        <p className="inline-flex items-center gap-1.5 text-accent-moss font-medium">
                          <MailOpen className="w-3.5 h-3.5" /> 已到开启日 · 悬停信封抽出信纸
                        </p>
                      )}
                      {lt.moodWhenWritten && (
                        <p className="text-ink-muted truncate mt-0.5">落笔时的心境：{lt.moodWhenWritten}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`确定要移除信件《${lt.title}》吗？`)) {
                            deleteFutureLetter(lt.id);
                          }
                        }}
                        className="text-ink-muted hover:text-red-700"
                        title="删除信件"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      {!isLocked && (
                        <button
                          type="button"
                          onClick={openLetter}
                          className="px-3.5 py-1.5 rounded-full bg-accent-moss text-white hover:opacity-95"
                        >
                          拆信阅读
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* ==================== 4. 差异化功能 #3：人生版本记录（Life Versions） ==================== */}
      <section className="space-y-5 border-t border-hairline pt-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <p className="font-serif text-[11px] uppercase tracking-[0.2em] text-ink-muted">
              LIFE VERSION SNAPSHOTS
            </p>
            <h2 className="text-xl font-medium text-ink">人生版本记录</h2>
            <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
              每隔半年或一个季节，为自己留下一张精神快照：曾经最想完成什么？哪些愿望已经释怀改变？最近又长出了哪些新的好奇心？
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenVersionComposer}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm rounded-[6px] border border-hairline bg-surface hover:bg-subtle text-ink shadow-paper shrink-0 self-start sm:self-auto"
          >
            <History className="w-4 h-4 text-accent-moss" />
            <span>封存当前人生版本</span>
          </button>
        </div>

        {lifeVersions.length === 0 ? (
          <div className="p-8 bg-surface border border-hairline rounded-[8px] text-center text-sm text-ink-secondary">
            暂无人生版本记录。点击右上角「封存当前人生版本」，定格这一阶段的心愿版图。
          </div>
        ) : (
          <div className="space-y-5">
            {lifeVersions.map((ver) => (
              <article
                key={ver.id}
                className="p-6 sm:p-7 bg-surface border border-hairline rounded-[8px] shadow-paper space-y-5"
              >
                <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4">
                  <div>
                    <span className="font-serif text-xs text-ink-muted">
                      记录于 {formatEditorialDate(ver.createdAt)}
                    </span>
                    <h3 className="font-serif text-xl font-medium text-ink mt-0.5">
                      {ver.versionName}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        window.confirm(
                          `确定删除人生版本「${ver.versionName}」吗？`
                        )
                      ) {
                        deleteLifeVersion(ver.id);
                      }
                    }}
                    className="text-ink-muted hover:text-red-700 p-1"
                    aria-label="删除该版本"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  {ver.mostWanted && (
                    <div className="p-3.5 bg-canvas rounded border border-hairline space-y-1">
                      <span className="text-xs font-medium text-accent-moss block">
                        当时最想完成什么
                      </span>
                      <p className="text-ink-secondary leading-relaxed">
                        {ver.mostWanted}
                      </p>
                    </div>
                  )}
                  {ver.changedWishes && (
                    <div className="p-3.5 bg-canvas rounded border border-hairline space-y-1">
                      <span className="text-xs font-medium text-accent-slate block">
                        哪些愿望发生了变化
                      </span>
                      <p className="text-ink-secondary leading-relaxed">
                        {ver.changedWishes}
                      </p>
                    </div>
                  )}
                  {ver.realizedThings && (
                    <div className="p-3.5 bg-canvas rounded border border-hairline space-y-1">
                      <span className="text-xs font-medium text-ink block">
                        哪些事情已经实现
                      </span>
                      <p className="text-ink-secondary leading-relaxed">
                        {ver.realizedThings}
                      </p>
                    </div>
                  )}
                  {ver.newInterests && (
                    <div className="p-3.5 bg-canvas rounded border border-hairline space-y-1">
                      <span className="text-xs font-medium text-accent-ochre block">
                        最近发现了什么新的兴趣
                      </span>
                      <p className="text-ink-secondary leading-relaxed">
                        {ver.newInterests}
                      </p>
                    </div>
                  )}
                </div>

                {ver.reflectionNote && (
                  <p className="text-xs sm:text-sm italic text-ink-secondary border-l-2 border-accent-moss/50 pl-3">
                    版本注脚：{ver.reflectionNote}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* ==================== 5. 长期保存的重要问题 ==================== */}
      <section className="space-y-5 border-t border-hairline pt-12">
        <div className="space-y-1">
          <p className="font-serif text-[11px] uppercase tracking-[0.2em] text-ink-muted">
            ENDURING QUESTIONS
          </p>
          <h2 className="text-xl font-medium text-ink">保存的重要人生问题</h2>
          <p className="text-xs sm:text-sm text-ink-secondary">
            好问题不必急着求得标准答案。把牵动你心弦的问题放在这里，让生活慢慢替你作答。
          </p>
        </div>

        <form
          onSubmit={handleAddQuestion}
          className="p-5 bg-surface border border-hairline rounded-[8px] space-y-3 shadow-paper"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              placeholder="写下一个值得长期思考的重要问题……"
              className="px-3.5 py-2 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss"
            />
            <input
              type="text"
              value={newQuestionThought}
              onChange={(e) => setNewQuestionThought(e.target.value)}
              placeholder="当下的初步想法或线索（选填）"
              className="px-3.5 py-2 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs rounded bg-accent-moss text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>保存这个问题</span>
            </button>
          </div>
        </form>

        {questions.length > 0 && (
          <div className="space-y-3">
            {questions.map((item) => (
              <div
                key={item.id}
                className="p-5 bg-surface border border-hairline rounded-[8px] space-y-2"
              >
                {editingQId === item.id ? (
                  <div className="space-y-2.5">
                    <input
                      type="text"
                      value={editQText}
                      onChange={(e) => setEditQText(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm bg-canvas border border-hairline rounded text-ink"
                    />
                    <textarea
                      rows={2}
                      value={editQThought}
                      onChange={(e) => setEditQThought(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm bg-canvas border border-hairline rounded text-ink"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingQId(null)}
                        className="px-3 py-1 text-xs rounded border border-hairline text-ink-secondary"
                      >
                        取消
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await updateImportantQuestion(
                            item.id,
                            editQText,
                            editQThought
                          );
                          setEditingQId(null);
                        }}
                        className="px-3 py-1 text-xs rounded bg-accent-moss text-white"
                      >
                        保存更新
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-4">
                      <h3 className="text-sm sm:text-base font-medium text-ink flex items-start gap-2">
                        <HelpCircle className="w-4 h-4 text-accent-moss mt-1 shrink-0" />
                        <span>{item.question}</span>
                      </h3>
                      <div className="flex items-center gap-2 text-xs shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingQId(item.id);
                            setEditQText(item.question);
                            setEditQThought(item.currentThought);
                          }}
                          className="text-ink-muted hover:text-ink"
                        >
                          更新思考
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteImportantQuestion(item.id)}
                          className="text-ink-muted hover:text-red-700"
                          aria-label="删除问题"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {item.currentThought && (
                      <p className="text-xs sm:text-sm text-ink-secondary pl-6 leading-relaxed">
                        当下回应：{item.currentThought}
                      </p>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ==================== 写信弹窗 ==================== */}
      <EditorialModal
        open={openLetterComposer}
        onClose={() => setOpenLetterComposer(false)}
        title="写给未来的自己"
        subtitle="SEAL A LETTER IN TIME"
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSubmitLetter} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1.5">
              信件标题 <span className="text-accent-ochre">*</span>
            </label>
            <input
              type="text"
              required
              value={letterTitle}
              onChange={(e) => setLetterTitle(e.target.value)}
              placeholder="例如：致三十岁初秋的自己"
              className="w-full px-3.5 py-2 text-sm bg-canvas border border-hairline rounded text-ink"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                允许开启日期 <span className="text-accent-ochre">*</span>
              </label>
              <input
                type="date"
                required
                value={letterUnlockDate}
                onChange={(e) => setLetterUnlockDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                写信时的心境（选填）
              </label>
              <input
                type="text"
                value={letterMood}
                onChange={(e) => setLetterMood(e.target.value)}
                placeholder="如：雨夜安静，略带迷茫但充满期待"
                className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1.5">
              信件内容 <span className="text-accent-ochre">*</span>
            </label>
            <textarea
              rows={7}
              required
              value={letterContent}
              onChange={(e) => setLetterContent(e.target.value)}
              placeholder="亲爱的未来的我：此刻窗外……"
              className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-hairline rounded text-ink leading-relaxed"
            />
          </div>

          <p className="text-[11px] text-ink-muted">
            提示：若设置未来日期，在到达开启日之前信件将保持封缄状态；若设为今日日期，保存后可立即体验拆封阅读效果。
          </p>

          <div className="flex justify-end gap-2.5 pt-2 border-t border-hairline">
            <button
              type="button"
              onClick={() => setOpenLetterComposer(false)}
              className="px-4 py-2 text-xs rounded border border-hairline text-ink-secondary"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs rounded bg-accent-moss text-white"
            >
              火漆封存信件
            </button>
          </div>
        </form>
      </EditorialModal>

      {/* ==================== 拆阅信件弹窗 ==================== */}
      <EditorialModal
        open={Boolean(readingLetter)}
        onClose={() => setReadingLetter(null)}
        title={readingLetter ? `《${readingLetter.title}》` : "信件"}
        subtitle="UNSEALED LETTER FROM THE PAST"
        maxWidthClass="max-w-xl"
      >
        {readingLetter && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between text-xs text-ink-muted border-b border-hairline pb-3">
              <span>写信日期：{formatEditorialDate(readingLetter.createdAt)}</span>
              <span>开启日期：{formatEditorialDate(readingLetter.unlockDate)}</span>
            </div>
            <div className="p-6 bg-canvas border border-hairline rounded-[6px] font-serif text-base text-ink leading-[2] whitespace-pre-line">
              {readingLetter.content}
            </div>
            {readingLetter.moodWhenWritten && (
              <p className="text-xs text-ink-muted text-right">
                —— 当年落笔心境：{readingLetter.moodWhenWritten}
              </p>
            )}
          </div>
        )}
      </EditorialModal>

      {/* ==================== 创建人生版本快照弹窗 ==================== */}
      <EditorialModal
        open={openVersionModal}
        onClose={() => setOpenVersionModal(false)}
        title="记录新的人生版本快照"
        subtitle="LIFE VERSION CHECKPOINT"
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSubmitVersion} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1">
              版本命名 <span className="text-accent-ochre">*</span>
            </label>
            <input
              type="text"
              required
              value={verName}
              onChange={(e) => setVerName(e.target.value)}
              placeholder="如：Chapter 2026 · 冬至回望"
              className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1">
              1. 这一阶段最想完成什么？
            </label>
            <textarea
              rows={2}
              value={verMostWanted}
              onChange={(e) => setVerMostWanted(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1">
              2. 哪些愿望发生了变化（搁置或释怀放下）？
            </label>
            <textarea
              rows={2}
              value={verChanged}
              onChange={(e) => setVerChanged(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1">
              3. 哪些事情已经真实经历并实现？
            </label>
            <textarea
              rows={2}
              value={verRealized}
              onChange={(e) => setVerRealized(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1">
              4. 最近发现了什么新的兴趣？
            </label>
            <input
              type="text"
              value={verNewInterests}
              onChange={(e) => setVerNewInterests(e.target.value)}
              placeholder="如：植物蓝晒、早市漫游、口述史……"
              className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1">
              版本总注脚（选填）
            </label>
            <input
              type="text"
              value={verNote}
              onChange={(e) => setVerNote(e.target.value)}
              placeholder="给当下的自己留一句温柔总结"
              className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2 border-t border-hairline">
            <button
              type="button"
              onClick={() => setOpenVersionModal(false)}
              className="px-4 py-2 text-xs rounded border border-hairline text-ink-secondary"
            >
              取消
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs rounded bg-accent-moss text-white"
            >
              <BookMarked className="w-3.5 h-3.5" />
              <span>存档人生版本</span>
            </button>
          </div>
        </form>
      </EditorialModal>
    </div>
  );
}
