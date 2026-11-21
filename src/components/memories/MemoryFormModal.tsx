"use client";

import React, { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Sparkles, Trash2 } from "lucide-react";
import { EditorialCover } from "@/components/ui/EditorialCover";
import { EditorialModal } from "@/components/ui/EditorialModal";
import { useAtlas } from "@/context/AtlasContext";
import { EDITORIAL_COVER_PRESETS } from "@/lib/constants";
import {
  compressImageForUpload,
  getAtlasSpaceHeader,
} from "@/lib/image-compress";
import { generateId, getTodayDateString } from "@/lib/utils";
import { MemoryItem, MemoryPhoto, WishItem } from "@/types/atlas";

interface MemoryFormModalProps {
  open: boolean;
  onClose: () => void;
  existingMemory?: MemoryItem | null;
  /** 若从愿望详情页跳转“记录完成经历”，可自动带入关联愿望 */
  preselectedWish?: WishItem | null;
  onSaved?: (memoryId: string) => void;
}

export function MemoryFormModal({
  open,
  onClose,
  existingMemory,
  preselectedWish,
  onSaved,
}: MemoryFormModalProps) {
  const { atlas, addMemory, updateMemory } = useAtlas();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState("");
  const [occurredAt, setOccurredAt] = useState(getTodayDateString());
  const [location, setLocation] = useState("");
  const [companions, setCompanions] = useState("");
  const [seasonNote, setSeasonNote] = useState("");
  const [story, setStory] = useState("");
  const [feelings, setFeelings] = useState("");
  const [linkedWishId, setLinkedWishId] = useState<string>("");
  const [markWishDone, setMarkWishDone] = useState(true);
  const [tagsText, setTagsText] = useState("");
  const [photos, setPhotos] = useState<MemoryPhoto[]>([]);
  const [uploading, setUploading] = useState(false);
  const [showPresetPicker, setShowPresetPicker] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFormError(null);

    if (existingMemory) {
      setTitle(existingMemory.title);
      setOccurredAt(existingMemory.occurredAt);
      setLocation(existingMemory.location);
      setCompanions(existingMemory.companions || "");
      setSeasonNote(existingMemory.seasonNote || "");
      setStory(existingMemory.story);
      setFeelings(existingMemory.feelings);
      setLinkedWishId(existingMemory.linkedWishId || "");
      setTagsText(existingMemory.tags.join("，"));
      setPhotos(existingMemory.photos || []);
      setMarkWishDone(false);
    } else if (preselectedWish) {
      setTitle(preselectedWish.title);
      setOccurredAt(getTodayDateString());
      setLocation("");
      setCompanions("");
      setSeasonNote("");
      setStory("");
      setFeelings("");
      setLinkedWishId(preselectedWish.id);
      setTagsText(preselectedWish.tags.join("，"));
      setPhotos(
        preselectedWish.coverImage
          ? [
              {
                id: generateId("ph"),
                url: preselectedWish.coverImage,
                caption: preselectedWish.title,
              },
            ]
          : []
      );
      setMarkWishDone(true);
    } else {
      setTitle("");
      setOccurredAt(getTodayDateString());
      setLocation("");
      setCompanions("");
      setSeasonNote("");
      setStory("");
      setFeelings("");
      setLinkedWishId("");
      setTagsText("");
      setPhotos([
        {
          id: generateId("ph"),
          url: EDITORIAL_COVER_PRESETS[2].url,
          caption: "",
        },
      ]);
      setMarkWishDone(true);
    }
  }, [open, existingMemory, preselectedWish]);

  async function handleUploadFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    setFormError(null);

    try {
      const uploadedList: MemoryPhoto[] = [];
      for (let i = 0; i < files.length; i++) {
        const optimized = await compressImageForUpload(files[i]);
        const formData = new FormData();
        formData.append("file", optimized);
        const res = await fetch("/api/upload", {
          method: "POST",
          headers: getAtlasSpaceHeader(),
          body: formData,
        });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          throw new Error(json.error || "部分照片上传失败");
        }
        uploadedList.push({
          id: generateId("ph"),
          url: json.url,
          caption: "",
        });
      }
      setPhotos((prev) => [...uploadedList, ...prev]);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "上传照片失败");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleAddPresetPhoto(url: string, label: string) {
    setPhotos((prev) => [
      ...prev,
      { id: generateId("ph"), url, caption: label },
    ]);
    setShowPresetPicker(false);
  }

  function handleUpdatePhotoCaption(id: string, caption: string) {
    setPhotos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, caption } : p))
    );
  }

  function handleRemovePhoto(id: string) {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanStory = story.trim();

    if (!cleanTitle) {
      setFormError("请为这段珍贵的人生经历写一个标题。");
      return;
    }
    if (!occurredAt) {
      setFormError("请选择或填写发生日期。");
      return;
    }
    if (!cleanStory) {
      setFormError("请写下这段经历发生了什么，哪怕只有几句真诚的记录。");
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
      if (existingMemory) {
        await updateMemory(existingMemory.id, {
          title: cleanTitle,
          occurredAt,
          location: location.trim(),
          companions: companions.trim(),
          seasonNote: seasonNote.trim(),
          story: cleanStory,
          feelings: feelings.trim(),
          linkedWishId: linkedWishId || undefined,
          tags: parsedTags,
          photos:
            photos.length > 0
              ? photos
              : [
                  {
                    id: generateId("ph"),
                    url: EDITORIAL_COVER_PRESETS[2].url,
                  },
                ],
        });
        onSaved?.(existingMemory.id);
      } else {
        const created = await addMemory(
          {
            title: cleanTitle,
            occurredAt,
            location,
            companions,
            seasonNote,
            story: cleanStory,
            feelings,
            linkedWishId: linkedWishId || undefined,
            tags: parsedTags,
            photos,
          },
          markWishDone
        );
        if (created) onSaved?.(created.id);
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  const availableWishes = atlas?.wishes || [];

  return (
    <EditorialModal
      open={open}
      onClose={onClose}
      title={existingMemory ? "编辑人生经历档案" : "留存一份人生经历档案"}
      subtitle="LIFE MEMORY ARCHIVE"
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {formError && (
          <div className="p-3 text-xs rounded border border-accent-ochre bg-accent-ochre-soft text-ink">
            {formError}
          </div>
        )}

        {/* 经历标题 */}
        <div>
          <label className="block text-xs font-medium text-ink-secondary mb-1.5">
            经历标题 <span className="text-accent-ochre">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="例如：大雨突至的傍晚，在旧书店屋檐下听了一个小时雨声"
            className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss"
          />
        </div>

        {/* 日期 + 地点 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1.5">
              发生日期 <span className="text-accent-ochre">*</span>
            </label>
            <input
              type="date"
              value={occurredAt}
              onChange={(e) => setOccurredAt(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink focus:outline-none focus:border-accent-moss"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1.5">
              发生地点（选填）
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="如：大理沙溪古镇 / 楼下街角花店"
              className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss"
            />
          </div>
        </div>

        {/* 照片上传与管理 */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-medium text-ink-secondary">
              影像档案（支持上传多张本地照片或选用画幅）
            </label>
            <div className="flex items-center gap-2 text-xs">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={handleUploadFiles}
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-hairline bg-canvas hover:bg-subtle text-ink-secondary"
              >
                {uploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ImagePlus className="w-3.5 h-3.5" />
                )}
                <span>{uploading ? "上传中…" : "上传照片"}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPresetPicker((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-hairline bg-canvas hover:bg-subtle text-ink-secondary"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>精选画幅</span>
              </button>
            </div>
          </div>

          {showPresetPicker && (
            <div className="grid grid-cols-5 gap-2 p-2.5 bg-canvas rounded border border-hairline">
              {EDITORIAL_COVER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleAddPresetPhoto(preset.url, preset.label)}
                  className="rounded overflow-hidden border border-hairline hover:border-accent-moss text-left"
                >
                  <EditorialCover
                    src={preset.url}
                    alt={preset.label}
                    aspectClassName="aspect-[4/3]"
                  />
                  <span className="block text-[10px] px-1 py-0.5 truncate bg-surface text-ink-secondary">
                    {preset.label}
                  </span>
                </button>
              ))}
            </div>
          )}

          {photos.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {photos.map((photo, index) => (
                <div
                  key={photo.id}
                  className="p-2 bg-canvas rounded border border-hairline space-y-2"
                >
                  <div className="relative">
                    <EditorialCover
                      src={photo.url}
                      alt={photo.caption || `照片 ${index + 1}`}
                      aspectClassName="aspect-[16/10]"
                      className="rounded-[4px]"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(photo.id)}
                      className="absolute top-2 right-2 p-1 rounded bg-black/60 text-white hover:bg-black/80"
                      aria-label="移除该张照片"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    {index === 0 && (
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 text-[10px] rounded bg-black/60 text-white">
                        主封面
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={photo.caption || ""}
                    onChange={(e) =>
                      handleUpdatePhotoCaption(photo.id, e.target.value)
                    }
                    placeholder="为这张照片添加一句图注（选填）"
                    className="w-full px-2.5 py-1 text-xs bg-surface border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 撰写经历正文 */}
        <div>
          <label className="block text-xs font-medium text-ink-secondary mb-1.5">
            经历记录 <span className="text-accent-ochre">*</span>
          </label>
          <textarea
            rows={4}
            value={story}
            onChange={(e) => setStory(e.target.value)}
            placeholder="那天发生了什么？遇到了怎样的风景、人或细节？"
            className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss leading-relaxed"
          />
        </div>

        {/* 当时的感受 */}
        <div>
          <label className="block text-xs font-medium text-ink-secondary mb-1.5">
            写下当时的感受与回响（选填）
          </label>
          <textarea
            rows={2}
            value={feelings}
            onChange={(e) => setFeelings(e.target.value)}
            placeholder="那个瞬间心里闪过了什么念头？多年后回看，最想记住哪种感觉？"
            className="w-full px-3.5 py-2 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss leading-relaxed"
          />
        </div>

        {/* 关联原来的愿望（完全可选：支持意外发生的美好经历） */}
        <div className="p-3.5 bg-canvas rounded border border-hairline space-y-2.5">
          <label className="block text-xs font-medium text-ink-secondary">
            关联清单中的愿望（选填 · 意外发生的美好经历可直接留空）
          </label>
          <select
            value={linkedWishId}
            onChange={(e) => setLinkedWishId(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-surface border border-hairline rounded text-ink focus:outline-none focus:border-accent-moss"
          >
            <option value="">✨ 不关联清单（这是一段意外发生的美好经历）</option>
            {availableWishes.map((w) => (
              <option key={w.id} value={w.id}>
                {w.title}
              </option>
            ))}
          </select>

          {!existingMemory && linkedWishId && (
            <label className="flex items-center gap-2 text-xs text-ink-secondary cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={markWishDone}
                onChange={(e) => setMarkWishDone(e.target.checked)}
                className="rounded border-hairline"
              />
              <span>同时将该愿望的状态标记为「已经历」</span>
            </label>
          )}
        </div>

        {/* 同行人 + 时令注脚 + 标签 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1">
              同行人 / 独处（选填）
            </label>
            <input
              type="text"
              value={companions}
              onChange={(e) => setCompanions(e.target.value)}
              placeholder="如：独处 / 与父母"
              className="w-full px-3 py-1.5 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1">
              天气或时令（选填）
            </label>
            <input
              type="text"
              value={seasonNote}
              onChange={(e) => setSeasonNote(e.target.value)}
              placeholder="如：小雪 · 微风晴朗"
              className="w-full px-3 py-1.5 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1">
              标签（逗号分隔）
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="慢火车，阅读，秋天"
              className="w-full px-3 py-1.5 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-hairline">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm rounded border border-hairline text-ink-secondary hover:bg-subtle"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 text-sm rounded bg-accent-moss text-white hover:opacity-95 disabled:opacity-50"
          >
            {submitting
              ? "归档中…"
              : existingMemory
              ? "保存档案修改"
              : "封存入人生档案"}
          </button>
        </div>
      </form>
    </EditorialModal>
  );
}
