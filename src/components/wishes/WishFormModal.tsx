"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { EditorialModal } from "@/components/ui/EditorialModal";
import { ImagePickerField } from "@/components/ui/ImagePickerField";
import { CreateWishInput, useAtlas } from "@/context/AtlasContext";
import {
  CORE_CATEGORIES,
  EDITORIAL_COVER_PRESETS,
  WISH_PRIORITY_LIST,
  WISH_STATUS_LIST,
} from "@/lib/constants";
import { generateId } from "@/lib/utils";
import {
  InspirationItem,
  PreparationStep,
  WishItem,
  WishPriority,
  WishStatus,
} from "@/types/atlas";

interface WishFormModalProps {
  open: boolean;
  onClose: () => void;
  /** 若传入 existingWish，则为编辑模式 */
  existingWish?: WishItem | null;
  /** 若传入 fromInspiration，则为“自定义修改后收藏”模式 */
  fromInspiration?: InspirationItem | null;
  /** 快捷创建的初始标题 */
  initialTitle?: string;
  onSaved?: (wishId: string) => void;
}

export function WishFormModal({
  open,
  onClose,
  existingWish,
  fromInspiration,
  initialTitle = "",
  onSaved,
}: WishFormModalProps) {
  const { atlas, addWish, updateWish, collectInspiration } = useAtlas();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [coverImage, setCoverImage] = useState(EDITORIAL_COVER_PRESETS[0].url);
  const [category, setCategory] = useState<string>("experience-life");
  const [status, setStatus] = useState<WishStatus>("saved");
  const [priority, setPriority] = useState<WishPriority>("warm");
  const [tagsText, setTagsText] = useState("");
  const [whyWantToDo, setWhyWantToDo] = useState("");
  const [expectedExperience, setExpectedExperience] = useState("");
  const [targetTime, setTargetTime] = useState("");
  const [budget, setBudget] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [preparations, setPreparations] = useState<PreparationStep[]>([]);
  const [newPrepText, setNewPrepText] = useState("");
  const [personalNotes, setPersonalNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // 打开弹窗时初始化表单数据
  useEffect(() => {
    if (!open) return;
    setFormError(null);

    if (existingWish) {
      setTitle(existingWish.title);
      setDescription(existingWish.description);
      setCoverImage(existingWish.coverImage);
      setCategory(existingWish.category);
      setStatus(existingWish.status);
      setPriority(existingWish.priority);
      setTagsText(existingWish.tags.join("，"));
      setWhyWantToDo(existingWish.whyWantToDo);
      setExpectedExperience(existingWish.expectedExperience);
      setTargetTime(existingWish.targetTime);
      setBudget(existingWish.budget);
      setNextAction(existingWish.nextAction);
      setPreparations(existingWish.preparations || []);
      setPersonalNotes(existingWish.personalNotes);
    } else if (fromInspiration) {
      setTitle(fromInspiration.title);
      setDescription(fromInspiration.description);
      setCoverImage(fromInspiration.coverImage);
      setCategory(fromInspiration.category);
      setStatus("saved");
      setPriority("warm");
      setTagsText(fromInspiration.tags.join("，"));
      setWhyWantToDo(fromInspiration.whyWorthIt);
      setExpectedExperience("");
      setTargetTime(fromInspiration.timeCommitment);
      setBudget(fromInspiration.budgetRange);
      setNextAction(fromInspiration.howToStart);
      setPreparations([]);
      setPersonalNotes("");
    } else {
      setTitle(initialTitle);
      setDescription("");
      setCoverImage(EDITORIAL_COVER_PRESETS[0].url);
      setCategory("experience-life");
      setStatus("saved");
      setPriority("warm");
      setTagsText("");
      setWhyWantToDo("");
      setExpectedExperience("");
      setTargetTime("");
      setBudget("");
      setNextAction("");
      setPreparations([]);
      setPersonalNotes("");
    }
    setNewPrepText("");
  }, [open, existingWish, fromInspiration, initialTitle]);

  const customCategories = atlas?.profile.customCategories || [];

  const handleAddPrep = () => {
    const text = newPrepText.trim();
    if (!text) return;
    setPreparations((prev) => [
      ...prev,
      { id: generateId("prep"), text, done: false },
    ]);
    setNewPrepText("");
  };

  const handleRemovePrep = (id: string) => {
    setPreparations((prev) => prev.filter((p) => p.id !== id));
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError("请至少填写一个让你心动的愿望标题。");
      return;
    }
    if (cleanTitle.length > 80) {
      setFormError("愿望标题请控制在 80 个字以内，细节可以写在描述中。");
      return;
    }

    const parsedTags = tagsText
      .split(/[,，、\s]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 8);

    setSubmitting(true);
    setFormError(null);

    try {
      const payload: CreateWishInput = {
        title: cleanTitle,
        description,
        coverImage,
        category,
        status,
        priority,
        tags: parsedTags,
        whyWantToDo,
        expectedExperience,
        targetTime,
        budget,
        nextAction,
        preparations,
        personalNotes,
      };

      if (existingWish) {
        await updateWish(existingWish.id, {
          ...payload,
          title: cleanTitle,
          tags: parsedTags,
          preparations,
        });
        onSaved?.(existingWish.id);
      } else if (fromInspiration) {
        const res = await collectInspiration(fromInspiration, payload);
        if (res.wish) onSaved?.(res.wish.id);
      } else {
        const created = await addWish(payload);
        if (created) onSaved?.(created.id);
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  const modalTitle = existingWish
    ? "编辑个人愿望"
    : fromInspiration
    ? "按自己的方式改写并收藏"
    : "记下一件想体验的人生愿望";

  return (
    <EditorialModal
      open={open}
      onClose={onClose}
      title={modalTitle}
      subtitle="PRIVATE WISH CURATION"
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {formError && (
          <div className="p-3 text-xs rounded border border-accent-ochre bg-accent-ochre-soft text-ink">
            {formError}
          </div>
        )}

        {/* 标题 */}
        <div>
          <label className="block text-xs font-medium text-ink-secondary mb-1.5">
            愿望标题 <span className="text-accent-ochre">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="例如：独自坐一趟绿皮慢火车，在窗边读完一本书"
            className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss"
          />
        </div>

        {/* 封面图选择 */}
        <ImagePickerField
          value={coverImage}
          onChange={setCoverImage}
          label="愿望封面（支持本地上传或编辑部精选）"
        />

        {/* 分类 + 状态 + 优先级 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1.5">
              所属领域 / 自定义分类
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink focus:outline-none focus:border-accent-moss"
            >
              <optgroup label="核心人生维度">
                {CORE_CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
              {customCategories.length > 0 && (
                <optgroup label="我的私人分类">
                  {customCategories.map((cc) => (
                    <option key={cc.id} value={cc.id}>
                      {cc.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1.5">
              当前状态
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as WishStatus)}
              className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink focus:outline-none focus:border-accent-moss"
            >
              {WISH_STATUS_LIST.map((st) => (
                <option key={st.key} value={st.key}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1.5">
              向往程度
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as WishPriority)}
              className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink focus:outline-none focus:border-accent-moss"
            >
              {WISH_PRIORITY_LIST.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}（{p.desc}）
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 愿望描述 */}
        <div>
          <label className="block text-xs font-medium text-ink-secondary mb-1.5">
            具体设想描述（选填）
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="用你自己的话描述这件想做的事……"
            className="w-full px-3.5 py-2 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss"
          />
        </div>

        {/* 为什么想做 & 期待体验 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1.5">
              为什么想做这件事（选填）
            </label>
            <textarea
              rows={2}
              value={whyWantToDo}
              onChange={(e) => setWhyWantToDo(e.target.value)}
              placeholder="它触动了你心里的哪一点？"
              className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1.5">
              期待获得什么体验（选填）
            </label>
            <textarea
              rows={2}
              value={expectedExperience}
              onChange={(e) => setExpectedExperience(e.target.value)}
              placeholder="想象完成那一刻的画面或心境……"
              className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss"
            />
          </div>
        </div>

        {/* 预计时间 & 预算 & 标签（全部非强制，允许留空） */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1.5">
              预计实现时机（非强制）
            </label>
            <input
              type="text"
              value={targetTime}
              onChange={(e) => setTargetTime(e.target.value)}
              placeholder="如：某个深秋 / 30岁前"
              className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1.5">
              预算参考（选填）
            </label>
            <input
              type="text"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="如：免费 / ¥500以内"
              className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1.5">
              标签（逗号分隔）
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="独处，慢旅行，阅读"
              className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss"
            />
          </div>
        </div>

        {/* 下一步轻行动 */}
        <div>
          <label className="block text-xs font-medium text-ink-secondary mb-1.5">
            一个毫无压力的「下一步小行动」（选填）
          </label>
          <input
            type="text"
            value={nextAction}
            onChange={(e) => setNextAction(e.target.value)}
            placeholder="无需复杂拆解，只需写出最微小的第一步线索……"
            className="w-full px-3.5 py-2 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss"
          />
        </div>

        {/* 准备事项（可选轻清单） */}
        <div>
          <label className="block text-xs font-medium text-ink-secondary mb-1.5">
            准备事项（选填，不强制拆解）
          </label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              value={newPrepText}
              onChange={(e) => setNewPrepText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddPrep();
                }
              }}
              placeholder="输入准备小项，回车添加"
              className="flex-1 px-3 py-1.5 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss"
            />
            <button
              type="button"
              onClick={handleAddPrep}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded border border-hairline bg-canvas hover:bg-subtle text-ink-secondary"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>添加</span>
            </button>
          </div>
          {preparations.length > 0 && (
            <ul className="space-y-1.5">
              {preparations.map((prep) => (
                <li
                  key={prep.id}
                  className="flex items-center justify-between px-3 py-1.5 text-xs bg-canvas rounded border border-hairline"
                >
                  <span className="text-ink-secondary">{prep.text}</span>
                  <button
                    type="button"
                    onClick={() => handleRemovePrep(prep.id)}
                    className="text-ink-muted hover:text-ink p-0.5"
                    aria-label="移除准备项"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* 个人私密备注 */}
        <div>
          <label className="block text-xs font-medium text-ink-secondary mb-1.5">
            个人私密备注（选填）
          </label>
          <textarea
            rows={2}
            value={personalNotes}
            onChange={(e) => setPersonalNotes(e.target.value)}
            placeholder="留给自己的悄悄话或参考链接……"
            className="w-full px-3.5 py-2 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss"
          />
        </div>

        {/* 底部操作栏 */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-hairline">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm rounded border border-hairline text-ink-secondary hover:bg-subtle transition-colors"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 text-sm rounded bg-accent-moss text-white hover:opacity-95 transition-opacity disabled:opacity-50"
          >
            {submitting
              ? "保存中…"
              : existingWish
              ? "保存修改"
              : "收入我的清单"}
          </button>
        </div>
      </form>
    </EditorialModal>
  );
}
