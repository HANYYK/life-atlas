"use client";

import React, { useRef, useState } from "react";
import { ImagePlus, Link2, Loader2, Sparkles } from "lucide-react";
import { EDITORIAL_COVER_PRESETS } from "@/lib/constants";
import {
  compressImageForUpload,
  getAtlasSpaceHeader,
} from "@/lib/image-compress";
import { EditorialCover } from "./EditorialCover";

interface ImagePickerFieldProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
}

/**
 * 封面与照片选择器：支持本地真实图片上传、编辑部精选预设与外部图片 URL
 */
export function ImagePickerField({
  value,
  onChange,
  label = "封面画面",
}: ImagePickerFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showPresets, setShowPresets] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);

    try {
      const optimized = await compressImageForUpload(file);
      const formData = new FormData();
      formData.append("file", optimized);
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: getAtlasSpaceHeader(),
        body: formData,
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "图片上传失败");
      }
      onChange(json.url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "上传出错，请重试");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-medium text-ink-secondary tracking-wide">
          {label}
        </label>
        <div className="flex items-center gap-2 text-xs">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-hairline bg-canvas hover:bg-subtle text-ink-secondary transition-colors"
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ImagePlus className="w-3.5 h-3.5" />
            )}
            <span>{uploading ? "上传中…" : "上传本地图片"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowPresets((v) => !v);
              setShowUrlInput(false);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-hairline bg-canvas hover:bg-subtle text-ink-secondary transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>精选画幅</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowUrlInput((v) => !v);
              setShowPresets(false);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-hairline bg-canvas hover:bg-subtle text-ink-secondary transition-colors"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>链接</span>
          </button>
        </div>
      </div>

      {uploadError && (
        <p className="text-xs text-amber-700 bg-amber-50/80 px-3 py-1.5 rounded border border-amber-200">
          {uploadError}
        </p>
      )}

      {/* 当前预览 */}
      <EditorialCover
        src={value}
        alt="封面预览"
        aspectClassName="aspect-[21/9]"
        className="rounded-[6px] border border-hairline"
      />

      {/* 编辑部精选图库面板 */}
      {showPresets && (
        <div className="grid grid-cols-5 gap-2 p-2.5 bg-canvas rounded border border-hairline">
          {EDITORIAL_COVER_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                onChange(preset.url);
                setShowPresets(false);
              }}
              className={`group relative rounded overflow-hidden border transition-all ${
                value === preset.url
                  ? "border-accent-moss ring-1 ring-accent-moss"
                  : "border-hairline hover:border-ink-muted"
              }`}
              title={preset.label}
            >
              <EditorialCover
                src={preset.url}
                alt={preset.label}
                aspectClassName="aspect-[4/3]"
              />
              <span className="block text-[10px] py-1 px-1 truncate text-ink-secondary bg-surface">
                {preset.label}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* 外部链接输入 */}
      {showUrlInput && (
        <input
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="粘贴图片 https:// 地址或保留默认封面"
          className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent-moss"
        />
      )}
    </div>
  );
}
