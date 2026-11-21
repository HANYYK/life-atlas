"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  Check,
  Copy,
  Database,
  Download,
  FileText,
  FolderPlus,
  KeyRound,
  Lock,
  Palette,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { WebAccountCard } from "@/components/auth/WebAccountCard";
import { ArchiveCard } from "@/components/effects/ArchiveCard";
import { CuriosityRadar } from "@/components/effects/CuriosityRadar";
import { SplitText } from "@/components/motion/primitives";
import { InspirationDetailModal } from "@/components/discover/InspirationDetailModal";
import { WishFormModal } from "@/components/wishes/WishFormModal";
import { useAtlas } from "@/context/AtlasContext";
import { INSPIRATION_MAP } from "@/data/inspirations";
import {
  ATLAS_THEMES,
  CORE_CATEGORIES,
} from "@/lib/constants";
import { exportAtlasAsJson, exportAtlasAsMarkdown } from "@/lib/export-utils";
import { formatEditorialDate } from "@/lib/utils";
import { InspirationItem } from "@/types/atlas";

export default function ProfilePage() {
  const {
    atlas,
    isLoading,
    spaceId,
    switchSpaceId,
    notify,
    updateProfile,
    setTheme,
    addCustomCategory,
    deleteCustomCategory,
    collectInspiration,
    toggleBookmarkInspiration,
    restoreSkippedInspiration,
    restoreAllSkippedInspirations,
    resetAtlas,
    importAtlasBackup,
  } = useAtlas();

  const backupInputRef = useRef<HTMLInputElement | null>(null);

  // 个人资料表单
  const [nickname, setNickname] = useState("");
  const [motto, setMotto] = useState("");
  const [stageLabel, setStageLabel] = useState("");
  const [bio, setBio] = useState("");
  const [profileDirty, setProfileDirty] = useState(false);

  // 自定义分类表单
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");

  // 收藏灵感详情弹窗
  const [selectedInspiration, setSelectedInspiration] =
    useState<InspirationItem | null>(null);
  const [customizeInspiration, setCustomizeInspiration] =
    useState<InspirationItem | null>(null);

  // 跨设备私人同步密钥输入
  const [syncKeyInput, setSyncKeyInput] = useState("");
  const [copiedSpaceKey, setCopiedSpaceKey] = useState(false);

  useEffect(() => {
    if (!atlas) return;
    setNickname(atlas.profile.nickname || "");
    setMotto(atlas.profile.motto || "");
    setStageLabel(atlas.profile.stageLabel || "");
    setBio(atlas.profile.bio || "");
    setProfileDirty(false);
  }, [
    atlas?.profile.nickname,
    atlas?.profile.motto,
    atlas?.profile.stageLabel,
    atlas?.profile.bio,
    atlas,
  ]);

  // 七大领域兴趣地图计算
  const interestAtlasStats = useMemo(() => {
    const map = CORE_CATEGORIES.map((cat) => ({
      ...cat,
      wishCount: 0,
      bookmarkCount: 0,
      livedCount: 0,
      totalWeight: 0,
    }));
    const indexByKey = Object.fromEntries(map.map((m, i) => [m.key, i]));

    atlas?.wishes.forEach((w) => {
      if (w.status === "released") return;
      const idx = indexByKey[w.category];
      if (idx !== undefined) {
        map[idx].wishCount += 1;
        map[idx].totalWeight += 2;
        if (w.status === "experienced") map[idx].livedCount += 1;
      }
    });

    atlas?.profile.bookmarkedInspirationIds.forEach((id) => {
      const insp = INSPIRATION_MAP[id];
      if (!insp) return;
      const idx = indexByKey[insp.category];
      if (idx !== undefined) {
        map[idx].bookmarkCount += 1;
        map[idx].totalWeight += 1;
      }
    });

    const maxWeight = Math.max(1, ...map.map((m) => m.totalWeight));
    return map.map((m) => ({
      ...m,
      ratioPercent: Math.round((m.totalWeight / maxWeight) * 100),
    }));
  }, [atlas?.wishes, atlas?.profile.bookmarkedInspirationIds]);

  const bookmarkedInspirations = useMemo(() => {
    return (atlas?.profile.bookmarkedInspirationIds || [])
      .map((id) => INSPIRATION_MAP[id])
      .filter(Boolean) as InspirationItem[];
  }, [atlas?.profile.bookmarkedInspirationIds]);

  const skippedInspirations = useMemo(() => {
    return (atlas?.profile.skippedInspirationIds || [])
      .map((id) => INSPIRATION_MAP[id])
      .filter(Boolean) as InspirationItem[];
  }, [atlas?.profile.skippedInspirationIds]);

  if (isLoading && !atlas) {
    return (
      <div className="py-24 text-center text-sm text-ink-secondary">
        正在读取个人档案中心……
      </div>
    );
  }

  if (!atlas) return null;

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    await updateProfile({
      nickname: nickname.trim() || "旅人",
      motto: motto.trim(),
      stageLabel: stageLabel.trim(),
      bio: bio.trim(),
    });
    setProfileDirty(false);
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!catName.trim()) return;
    const created = await addCustomCategory({
      name: catName,
      description: catDesc,
      tone: "moss",
    });
    if (created) {
      setCatName("");
      setCatDesc("");
    }
  }

  async function handleImportBackupFile(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await importAtlasBackup(parsed);
    } catch {
      window.alert("无法解析该 JSON 备份文件，请确认文件格式完整无误。");
    } finally {
      if (backupInputRef.current) backupInputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-12">
      {/* ==================== 1. 首屏：人生图鉴借阅证 ==================== */}
      <header className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-5 space-y-6">
          <p className="text-[11px] tracking-[0.3em] uppercase text-accent-moss">Chapter IV · Profile</p>
          <h1 className="font-serif font-medium text-ink tracking-tight leading-[1.02] text-[52px] sm:text-[80px]">
            <SplitText text="我的" delay={0.1} />
            <span className="display-italic text-accent-moss">
              <SplitText text="档案" delay={0.25} stagger={0.08} />
            </span>
          </h1>
          <p className="text-sm sm:text-[15px] text-ink-secondary leading-[1.9] max-w-md">
            这是你在这座私人档案馆的借阅证。管理个人资料、兴趣、阅读主题以及数据备份——所有内容默认只属于你。
          </p>
          <p className="hidden lg:block text-xs text-ink-muted">把鼠标移到卡片上，看看它的金箔。</p>
        </div>
        <div className="lg:col-span-7">
          <ArchiveCard
            name={atlas.profile.nickname || "旅人"}
            stage={atlas.profile.stageLabel}
            motto={atlas.profile.motto}
            archiveNo={`LA-${(atlas.profile.createdAt || "").slice(0, 4)}-${(atlas.profile.createdAt || "").slice(5, 7)}${(atlas.profile.createdAt || "").slice(8, 10)}`}
            since={(atlas.profile.createdAt || "").slice(0, 10).replace(/-/g, ".")}
            stats={[
              { label: "愿望", value: atlas.wishes.length },
              { label: "经历", value: atlas.memories.length },
              { label: "信件", value: atlas.letters.length },
            ]}
          />
        </div>
      </header>

      {/* ==================== 1.5 账号登录与安全中心 ==================== */}
      <WebAccountCard />

      {/* ==================== 2. 个人资料 ==================== */}
      <section>
        {/* 个人资料编辑 */}
        <form
          onSubmit={handleSaveProfile}
          className="p-6 sm:p-7 paper-card rounded-[16px] shadow-print space-y-4"
        >
          <div className="flex items-center justify-between border-b border-hairline pb-3">
            <h2 className="text-base font-medium text-ink">个人资料</h2>
            <span className="text-xs text-ink-muted">
              建档于 {formatEditorialDate(atlas.profile.createdAt)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">
                图鉴署名 / 昵称
              </label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => {
                  setNickname(e.target.value);
                  setProfileDirty(true);
                }}
                className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink focus:outline-none focus:border-accent-moss"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">
                当下所处阶段注脚
              </label>
              <input
                type="text"
                value={stageLabel}
                onChange={(e) => {
                  setStageLabel(e.target.value);
                  setProfileDirty(true);
                }}
                placeholder="如：二十八岁 · 慢下来重新认识世界"
                className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink focus:outline-none focus:border-accent-moss"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1">
              个人人生宣言（展示在首页扉页）
            </label>
            <input
              type="text"
              value={motto}
              onChange={(e) => {
                setMotto(e.target.value);
                setProfileDirty(true);
              }}
              className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink focus:outline-none focus:border-accent-moss"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1">
              关于我（私密小传）
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => {
                setBio(e.target.value);
                setProfileDirty(true);
              }}
              className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink focus:outline-none focus:border-accent-moss leading-relaxed"
            />
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs rounded transition-colors ${
                profileDirty
                  ? "bg-accent-moss text-white"
                  : "border border-hairline bg-canvas text-ink-secondary hover:bg-subtle"
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              <span>保存个人资料</span>
            </button>
          </div>
        </form>
      </section>

      {/* ==================== 3. 兴趣地图（Interest Atlas） ==================== */}
      <section className="p-6 sm:p-10 paper-card rounded-[20px] shadow-print space-y-6">
        <div className="space-y-1">
          <p className="font-serif text-[11px] uppercase tracking-[0.2em] text-ink-muted">
            PERSONAL CURIOSITY TOPOGRAPHY
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-ink">我的<span className="display-italic text-accent-moss">兴趣地图</span></h2>
          <p className="text-xs text-ink-secondary">
            根据你收入清单的愿望与收藏灵感自然绘制的好奇心版图。深色区域是你常驻的精神家园，留白处则是尚未踏足的未知大陆。
          </p>
        </div>

        <CuriosityRadar
          className="pt-2"
          axes={interestAtlasStats.map((stat) => ({
            key: stat.key,
            name: stat.name,
            value: stat.ratioPercent / 100,
            color: stat.colorHex,
            note:
              stat.totalWeight === 0
                ? "尚未涉足"
                : stat.livedCount > 0
                ? `已亲历 ${stat.livedCount} 次 · ${stat.wishCount} 愿望`
                : `${stat.wishCount} 愿望 · ${stat.bookmarkCount} 收藏`,
          }))}
        />
      </section>

      {/* ==================== 4. 我的分类 & 收藏灵感管理 ==================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* 我的分类 */}
        <div className="lg:col-span-5 p-6 paper-card rounded-[16px] shadow-print space-y-4">
          <div className="flex items-center gap-2 border-b border-hairline pb-3">
            <FolderPlus className="w-4 h-4 text-accent-moss" />
            <h2 className="text-base font-medium text-ink">我的自定义分类</h2>
          </div>

          <form onSubmit={handleAddCategory} className="space-y-2.5">
            <input
              type="text"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="新增私人分类名称（如：三十岁前、周末小逃离）"
              className="w-full px-3 py-2 text-xs sm:text-sm bg-canvas border border-hairline rounded text-ink"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="分类说明（选填）"
                className="flex-1 px-3 py-1.5 text-xs bg-canvas border border-hairline rounded text-ink"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs rounded bg-accent-moss text-white shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>添加</span>
              </button>
            </div>
          </form>

          {atlas.profile.customCategories.length === 0 ? (
            <p className="text-xs text-ink-muted py-3">
              暂无自定义分类。除了默认的七大探索维度，你可以按自己的生命节奏自由建立分类。
            </p>
          ) : (
            <ul className="space-y-2 pt-1">
              {atlas.profile.customCategories.map((cc) => (
                <li
                  key={cc.id}
                  className="flex items-center justify-between p-3 bg-canvas rounded border border-hairline"
                >
                  <div>
                    <p className="text-sm font-medium text-ink">{cc.name}</p>
                    {cc.description && (
                      <p className="text-xs text-ink-muted">{cc.description}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteCustomCategory(cc.id)}
                    className="text-ink-muted hover:text-red-700 p-1"
                    title="删除该分类"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* 收藏内容与跳过内容管理 */}
        <div className="lg:col-span-7 p-6 paper-card rounded-[16px] shadow-print space-y-5">
          <div className="flex items-center justify-between border-b border-hairline pb-3">
            <div className="flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-accent-ochre" />
              <h2 className="text-base font-medium text-ink">
                我收藏的公共灵感（{bookmarkedInspirations.length}）
              </h2>
            </div>
          </div>

          {bookmarkedInspirations.length === 0 ? (
            <p className="text-xs text-ink-muted py-4">
              在「探索人生」页面点击书签图标收藏的灵感会出现在这里，方便稍后决定是否收入正式清单。
            </p>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {bookmarkedInspirations.map((insp) => {
                const alreadyInList = atlas.wishes.some(
                  (w) => w.sourceInspirationId === insp.id
                );
                return (
                  <div
                    key={insp.id}
                    className="flex items-center justify-between gap-3 p-3 bg-canvas rounded border border-hairline"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedInspiration(insp)}
                      className="text-left min-w-0 flex-1"
                    >
                      <p className="text-sm font-medium text-ink hover:text-accent-moss truncate">
                        {insp.title}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {insp.timeCommitment} · {insp.budgetRange}
                      </p>
                    </button>
                    <div className="flex items-center gap-2 shrink-0 text-xs">
                      {alreadyInList ? (
                        <span className="text-accent-moss inline-flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> 已在清单
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => collectInspiration(insp)}
                          className="px-2.5 py-1 rounded bg-accent-moss text-white"
                        >
                          收入清单
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleBookmarkInspiration(insp.id)}
                        className="text-ink-muted hover:text-ink px-1.5"
                      >
                        移除
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 已跳过的灵感恢复区 */}
          {skippedInspirations.length > 0 && (
            <div className="pt-4 border-t border-hairline space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-ink-muted">
                  已跳过的灵感（{skippedInspirations.length} 条）
                </span>
                <button
                  type="button"
                  onClick={restoreAllSkippedInspirations}
                  className="inline-flex items-center gap-1 text-accent-moss hover:underline"
                >
                  <RotateCcw className="w-3 h-3" /> 全部恢复显示
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {skippedInspirations.map((sk) => (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={() => restoreSkippedInspiration(sk.id)}
                    className="text-xs px-2.5 py-1 rounded bg-canvas border border-hairline text-ink-secondary hover:text-ink"
                    title="点击恢复到探索列表"
                  >
                    恢复：{sk.title.slice(0, 14)}…
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ==================== 5. 主题设置 ==================== */}
      <section className="p-6 sm:p-7 paper-card rounded-[16px] shadow-print space-y-4">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-accent-moss" />
          <h2 className="text-base font-medium text-ink">阅读主题设置</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {ATLAS_THEMES.map((t) => {
            const active = atlas.profile.theme === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTheme(t.key)}
                className={`p-4 rounded-[6px] border text-left transition-all ${
                  active
                    ? "border-accent-moss ring-1 ring-accent-moss bg-canvas"
                    : "border-hairline bg-canvas hover:border-ink-muted"
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-5 h-5 rounded-full border border-black/15"
                      style={{ backgroundColor: t.previewBg }}
                    />
                    <span
                      className="w-5 h-5 rounded-full border border-black/15"
                      style={{ backgroundColor: t.previewInk }}
                    />
                    <span
                      className="w-5 h-5 rounded-full border border-black/15"
                      style={{ backgroundColor: t.previewAccent }}
                    />
                  </div>
                  {active && (
                    <span className="text-[11px] text-accent-moss font-medium">
                      当前使用
                    </span>
                  )}
                </div>
                <p className="text-sm font-medium text-ink">{t.name}</p>
                <p className="text-xs text-ink-muted mt-0.5">{t.subtitle}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* ==================== 6. 数据导出、数据备份与隐私设置 ==================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* 数据导出与备份恢复 */}
        <div className="lg:col-span-7 p-6 sm:p-7 paper-card rounded-[16px] shadow-print space-y-5">
          <div className="flex items-center gap-2 border-b border-hairline pb-3">
            <Database className="w-4 h-4 text-accent-moss" />
            <h2 className="text-base font-medium text-ink">
              数据导出与备份迁移
            </h2>
          </div>

          <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
            你的人生清单与经历档案完全属于你。随时可导出文字手册留存，或导出完整档案数据包用于个人备份与迁移。
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => exportAtlasAsMarkdown(atlas)}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 text-xs sm:text-sm rounded-[6px] bg-accent-moss text-white hover:opacity-95"
            >
              <FileText className="w-4 h-4" />
              <span>导出人生文字手册</span>
            </button>

            <button
              type="button"
              onClick={() => exportAtlasAsJson(atlas)}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 text-xs sm:text-sm rounded-[6px] border border-hairline bg-canvas hover:bg-subtle text-ink"
            >
              <Download className="w-4 h-4" />
              <span>导出完整数据备份</span>
            </button>
          </div>

          <div className="pt-4 border-t border-hairline flex flex-wrap items-center justify-between gap-3">
            <div>
              <input
                ref={backupInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={handleImportBackupFile}
              />
              <button
                type="button"
                onClick={() => backupInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs rounded border border-hairline bg-canvas hover:bg-subtle text-ink"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>从备份文件恢复数据</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      "确定恢复为初始演示档案吗？当前未导出的修改将被覆盖。"
                    )
                  ) {
                    resetAtlas("demo");
                  }
                }}
                className="px-3 py-2 text-xs rounded border border-hairline text-ink-secondary hover:bg-subtle"
              >
                恢复示例档案
              </button>
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      "确定清空全部示例与当前条目，从零开始空白图鉴吗？建议先导出备份。"
                    )
                  ) {
                    resetAtlas("blank");
                  }
                }}
                className="px-3 py-2 text-xs rounded border border-red-300 text-red-700 hover:bg-red-50/50"
              >
                清空为空白图鉴
              </button>
            </div>
          </div>
        </div>

        {/* 隐私设置与存储架构说明 */}
        <div className="lg:col-span-5 p-6 sm:p-7 paper-card rounded-[16px] shadow-print space-y-4">
          <div className="flex items-center gap-2 border-b border-hairline pb-3">
            <ShieldCheck className="w-4 h-4 text-accent-moss" />
            <h2 className="text-base font-medium text-ink">隐私与存储说明</h2>
          </div>

          <div className="space-y-3 text-xs sm:text-sm">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={atlas.profile.privacyPrivateByDefault}
                onChange={(e) =>
                  updateProfile({
                    privacyPrivateByDefault: e.target.checked,
                  })
                }
                className="mt-1 rounded border-hairline"
              />
              <div>
                <span className="font-medium text-ink block">
                  个人内容默认完全私密
                </span>
                <span className="text-xs text-ink-muted">
                  你的愿望、经历与未来信件默认仅自己可见，绝不自动公开。
                </span>
              </div>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={atlas.profile.showSignatureOnCard}
                onChange={(e) =>
                  updateProfile({
                    showSignatureOnCard: e.target.checked,
                  })
                }
                className="mt-1 rounded border-hairline"
              />
              <div>
                <span className="font-medium text-ink block">
                  生成人生记忆卡时默认附带昵称署名
                </span>
                <span className="text-xs text-ink-muted">
                  可在每次导出记忆卡时单独开关。
                </span>
              </div>
            </label>
          </div>

          <div className="p-3.5 bg-canvas rounded border border-hairline space-y-2.5 text-xs text-ink-secondary">
            <p className="font-medium text-ink flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-accent-moss" />
              <span>跨设备私人同步密钥（手机 ↔ 电脑同步）</span>
            </p>
            <p className="text-ink-muted leading-relaxed">
              每位访问者默认拥有独立的私密档案空间，互不可见。复制下方密钥粘贴到另一台设备（如手机端），即可同步同一份人生图鉴。
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 px-2.5 py-1.5 bg-surface border border-hairline rounded text-ink font-mono text-[11px] truncate">
                {spaceId || "正在生成…"}
              </code>
              <button
                type="button"
                onClick={async () => {
                  if (!spaceId) return;
                  try {
                    await navigator.clipboard.writeText(spaceId);
                    setCopiedSpaceKey(true);
                    setTimeout(() => setCopiedSpaceKey(false), 1800);
                    notify("已复制私人同步密钥", "success");
                  } catch {
                    notify("复制失败，请长按手动选中复制", "warn");
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-hairline bg-surface hover:bg-subtle text-ink shrink-0"
              >
                {copiedSpaceKey ? (
                  <Check className="w-3.5 h-3.5 text-accent-moss" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedSpaceKey ? "已复制" : "复制"}</span>
              </button>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={syncKeyInput}
                onChange={(e) => setSyncKeyInput(e.target.value)}
                placeholder="输入另一台设备的同步密钥…"
                className="flex-1 px-2.5 py-1.5 text-xs bg-surface border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!syncKeyInput.trim()) return;
                  const ok = await switchSpaceId(syncKeyInput);
                  if (ok) setSyncKeyInput("");
                }}
                className="px-3 py-1.5 rounded bg-accent-moss text-white shrink-0"
              >
                切换同步
              </button>
            </div>
          </div>

          <div className="p-3.5 bg-canvas rounded border border-hairline space-y-1.5 text-xs text-ink-secondary">
            <p className="font-medium text-ink flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-accent-moss" />
              <span>私人档案独立存储保护</span>
            </p>
            <p className="text-ink-muted leading-relaxed">
              你的个人愿望、人生经历与照片均按账号独立私密保存，与公共灵感库分离，随时可以完整导出或删除。
            </p>
          </div>

          <div className="p-3.5 bg-canvas rounded border border-hairline space-y-1 text-[11px] text-ink-muted leading-relaxed">
            <p className="font-medium text-ink-secondary">
              内置馆藏配乐版权署名（Music Credits）
            </p>
            <p>
              &ldquo;Gymnopédie No. 1&rdquo;, &ldquo;Windswept&rdquo; — Kevin
              MacLeod (incompetech.com)
            </p>
            <p>
              Licensed under Creative Commons: By Attribution 4.0 License —{" "}
              <a
                href="http://creativecommons.org/licenses/by/4.0/"
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-ink"
              >
                creativecommons.org/licenses/by/4.0
              </a>
            </p>
          </div>
        </div>
      </section>

      {/* 收藏灵感查看弹窗 */}
      <InspirationDetailModal
        inspiration={selectedInspiration}
        open={Boolean(selectedInspiration)}
        onClose={() => setSelectedInspiration(null)}
        onCustomizeCollect={(insp) => setCustomizeInspiration(insp)}
      />

      <WishFormModal
        open={Boolean(customizeInspiration)}
        onClose={() => setCustomizeInspiration(null)}
        fromInspiration={customizeInspiration}
      />
    </div>
  );
}
