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
import { AtlasSubTabs } from "@/components/atlas/AtlasSubTabs";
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
    <div className="space-y-14 animate-atlas-in">
      <AtlasSubTabs />

      {/* ==================== 1. 刊头宣言 ==================== */}
      <header className="border-b border-hairline pb-7 space-y-2 max-w-3xl">
        <p className="font-serif text-[11px] uppercase tracking-[0.24em] text-ink-muted">
          MY ATLAS · 未来
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-ink">
          我的未来
        </h1>
        <p className="text-sm text-ink-secondary leading-relaxed">
          这不是一份用来考核自己的刚性计划书，而是一处安静的望远镜。把你对当下、未来与远方的诚实想象留在这里，允许它们随着时间自然生长或改变。
        </p>
      </header>

      {/* ==================== 2. 三个时间维度思考 ==================== */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-medium text-ink">三个人生时间维度</h2>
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
              className={`py-2 text-xs rounded-[4px] transition-colors ${
                activeMobileHorizon === tab.key
                  ? "bg-accent-moss text-white font-medium"
                  : "text-ink-secondary hover:bg-subtle"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 维度一：现在 */}
          <div
            className={`${
              activeMobileHorizon === "now" ? "flex" : "hidden lg:flex"
            } p-5 sm:p-6 bg-surface border border-hairline rounded-[8px] shadow-paper flex-col space-y-3`}
          >
            <div className="space-y-1">
              <span className="font-serif text-[11px] tracking-[0.2em] uppercase text-accent-moss">
                HORIZON I · PRESENT
              </span>
              <h3 className="text-base font-medium text-ink">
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
              className="w-full flex-1 p-3.5 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss leading-relaxed"
            />
          </div>

          {/* 维度二：下一阶段 1-3年 */}
          <div
            className={`${
              activeMobileHorizon === "next" ? "flex" : "hidden lg:flex"
            } p-5 sm:p-6 bg-surface border border-hairline rounded-[8px] shadow-paper flex-col space-y-3`}
          >
            <div className="space-y-1">
              <span className="font-serif text-[11px] tracking-[0.2em] uppercase text-accent-slate">
                HORIZON II · NEXT 1–3 YEARS
              </span>
              <h3 className="text-base font-medium text-ink">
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
              className="w-full flex-1 p-3.5 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss leading-relaxed"
            />
          </div>

          {/* 维度三：更远的未来 */}
          <div
            className={`${
              activeMobileHorizon === "distant" ? "flex" : "hidden lg:flex"
            } p-5 sm:p-6 bg-surface border border-hairline rounded-[8px] shadow-paper flex-col space-y-3`}
          >
            <div className="space-y-1">
              <span className="font-serif text-[11px] tracking-[0.2em] uppercase text-accent-ochre">
                HORIZON III · UNBOUNDED
              </span>
              <h3 className="text-base font-medium text-ink">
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
              className="w-full flex-1 p-3.5 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss leading-relaxed"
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
            <h2 className="text-xl font-medium text-ink">写给未来的自己</h2>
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {letters.map((lt) => {
              const daysLeft = getDaysUntil(lt.unlockDate);
              const isLocked = daysLeft > 0;

              return (
                <div
                  key={lt.id}
                  className="p-6 bg-surface border border-hairline rounded-[8px] shadow-paper flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      {isLocked ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-accent-ochre-soft text-accent-ochre font-medium">
                          <Lock className="w-3 h-3" />
                          <span>封存中 · 还有 {daysLeft} 天开启</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-accent-moss-soft text-accent-moss font-medium">
                          <MailOpen className="w-3.5 h-3.5" />
                          <span>已到开启日 · 可拆阅</span>
                        </span>
                      )}
                      <span className="text-ink-muted">
                        写于 {formatEditorialDate(lt.createdAt)}
                      </span>
                    </div>

                    <h3 className="font-serif text-lg font-medium text-ink">
                      《{lt.title}》
                    </h3>

                    {lt.moodWhenWritten && (
                      <p className="text-xs text-ink-muted">
                        落笔时的心境：{lt.moodWhenWritten}
                      </p>
                    )}

                    {isLocked ? (
                      <div className="p-4 bg-canvas border border-dashed border-hairline rounded text-xs text-ink-muted leading-relaxed">
                        信件正文已封缄保护。请耐心等待至{" "}
                        <strong className="text-ink-secondary">
                          {formatEditorialDate(lt.unlockDate)}
                        </strong>{" "}
                        再来亲手拆开它。
                      </div>
                    ) : (
                      <p className="text-xs sm:text-sm text-ink-secondary line-clamp-2 leading-relaxed">
                        {lt.content}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-hairline text-xs">
                    <span className="text-ink-muted">
                      约定开启：{formatEditorialDate(lt.unlockDate)}
                    </span>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            window.confirm(`确定要移除信件《${lt.title}》吗？`)
                          ) {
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
                          onClick={async () => {
                            await openFutureLetter(lt.id);
                            setReadingLetter(lt);
                          }}
                          className="px-3.5 py-1.5 rounded bg-accent-moss text-white hover:opacity-95"
                        >
                          拆信阅读 →
                        </button>
                      )}
                    </div>
                  </div>
                </div>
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
