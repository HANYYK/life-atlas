"use client";

import React, { useRef, useState } from "react";
import {
  ChevronUp,
  Loader2,
  Music2,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  Repeat1,
  SkipForward,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useAmbientAudio } from "@/context/AudioContext";
import { cn } from "@/lib/utils";

interface AmbientAudioPlayerProps {
  /** 桌面侧边栏模式 vs 移动顶部精简入口模式 */
  variant?: "sidebar" | "mobile";
}

/**
 * 馆藏背景音播放器 UI 组件（桌面侧栏 & 移动顶栏共享同一音频实例）
 */
export function AmbientAudioPlayer({
  variant = "sidebar",
}: AmbientAudioPlayerProps) {
  const {
    tracks,
    loadingTracks,
    currentIndex,
    currentTrack,
    isPlaying,
    volume,
    muted,
    loopMode,
    uploading,
    fetchTracks,
    playTrackAt,
    togglePlay,
    nextTrack,
    setVolume,
    toggleMute,
    toggleLoopMode,
    uploadAudioFiles,
    deleteCustomTrack,
  } = useAmbientAudio();

  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);

  const renderPopoverContent = () => (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between border-b border-hairline pb-2.5">
        <div>
          <p className="font-serif text-[10px] uppercase tracking-[0.2em] text-ink-muted">
            AMBIENT ARCHIVE
          </p>
          <p className="text-xs font-medium text-ink">
            馆藏配乐（{tracks.length} 首）
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => fetchTracks(currentTrack?.id)}
            title="扫描 public/audio/ 目录新放入的 MP3"
            className="p-1.5 rounded text-ink-muted hover:text-ink hover:bg-subtle transition-colors"
            aria-label="刷新音轨列表"
          >
            <RefreshCw
              className={cn("w-3.5 h-3.5", loadingTracks && "animate-spin")}
            />
          </button>
          <button
            type="button"
            onClick={() => setPanelOpen(false)}
            className="p-1.5 rounded text-ink-muted hover:text-ink hover:bg-subtle transition-colors"
            aria-label="关闭配乐面板"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 曲目列表 */}
      <div className="space-y-1 max-h-52 overflow-y-auto pr-0.5">
        {tracks.length === 0 ? (
          <p className="text-xs text-ink-muted py-3 text-center">
            暂无音频文件，请点击下方上传 MP3。
          </p>
        ) : (
          tracks.map((track, idx) => {
            const active = idx === currentIndex;
            return (
              <div
                key={track.id}
                className={cn(
                  "group flex items-center justify-between gap-2 px-2.5 py-2 rounded-[5px] border transition-colors",
                  active
                    ? "bg-accent-moss-soft border-accent-moss/30"
                    : "bg-canvas/60 border-transparent hover:bg-subtle/70"
                )}
              >
                <button
                  type="button"
                  onClick={() => playTrackAt(idx)}
                  className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                >
                  <span
                    className={cn(
                      "w-5 h-5 rounded-full flex items-center justify-center shrink-0 border",
                      active && isPlaying
                        ? "bg-accent-moss text-white border-accent-moss"
                        : "bg-surface text-ink-secondary border-hairline"
                    )}
                  >
                    {active && isPlaying ? (
                      <Pause className="w-2.5 h-2.5" />
                    ) : (
                      <Play className="w-2.5 h-2.5 ml-0.5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "text-xs truncate",
                        active
                          ? "text-accent-moss font-medium"
                          : "text-ink font-normal"
                      )}
                    >
                      {track.title}
                    </p>
                    <p className="text-[10px] text-ink-muted truncate">
                      {track.subtitle}
                    </p>
                  </div>
                </button>

                {!track.isBuiltin && (
                  <button
                    type="button"
                    onClick={() => deleteCustomTrack(track)}
                    title="移除该首自定义配乐"
                    className="opacity-0 group-hover:opacity-100 p-1 text-ink-muted hover:text-red-700 transition-opacity"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* 音量与循环控制 */}
      <div className="flex items-center gap-2.5 pt-2 border-t border-hairline">
        <button
          type="button"
          onClick={toggleMute}
          className="text-ink-secondary hover:text-ink p-1"
          aria-label={muted ? "取消静音" : "静音"}
        >
          {muted || volume === 0 ? (
            <VolumeX className="w-3.5 h-3.5" />
          ) : (
            <Volume2 className="w-3.5 h-3.5" />
          )}
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.02}
          value={muted ? 0 : volume}
          onChange={(e) => setVolume(parseFloat(e.target.value))}
          aria-label="背景音量"
          className="flex-1 h-1 accent-[var(--accent-moss)] cursor-pointer"
        />
        <button
          type="button"
          onClick={toggleLoopMode}
          title={loopMode === "single" ? "单曲循环" : "列表顺序循环"}
          className="p-1 text-ink-secondary hover:text-ink rounded hover:bg-subtle"
        >
          {loopMode === "single" ? (
            <Repeat1 className="w-3.5 h-3.5 text-accent-moss" />
          ) : (
            <Repeat className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* 一键上传本地 MP3 */}
      <div className="pt-1 space-y-1.5">
        <input
          ref={uploadInputRef}
          type="file"
          multiple
          accept=".mp3,.m4a,.ogg,.wav,.flac,audio/*"
          className="hidden"
          onChange={async (e) => {
            await uploadAudioFiles(e.target.files);
            if (uploadInputRef.current) uploadInputRef.current.value = "";
          }}
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => uploadInputRef.current?.click()}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-[11px] rounded-[5px] border border-dashed border-hairline bg-canvas hover:bg-subtle text-ink-secondary transition-colors"
        >
          {uploading ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Upload className="w-3 h-3" />
          )}
          <span>{uploading ? "正在导入音频…" : "添加本地 MP3 到馆藏歌单"}</span>
        </button>
        <p className="text-[10px] text-ink-muted leading-snug">
          也可直接将 MP3 放入{" "}
          <code className="px-1 bg-subtle rounded">public/audio/</code>{" "}
          后点右上角刷新。预置曲目：Kevin MacLeod (CC BY 4.0)。
        </p>
      </div>
    </div>
  );

  // ==================== 移动端顶部紧凑入口 ====================
  if (variant === "mobile") {
    return (
      <div className="relative">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={togglePlay}
            disabled={!currentTrack}
            className={cn(
              "inline-flex items-center gap-1 px-2 py-1.5 rounded border text-xs transition-colors",
              isPlaying
                ? "border-accent-moss bg-accent-moss-soft text-accent-moss"
                : "border-hairline text-ink-secondary"
            )}
            aria-label={isPlaying ? "暂停背景配乐" : "播放背景配乐"}
          >
            {isPlaying ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Music2 className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setPanelOpen((v) => !v)}
            className="px-1.5 py-1.5 rounded border border-hairline text-ink-muted hover:text-ink"
            aria-label="展开配乐清单"
          >
            <ChevronUp
              className={cn(
                "w-3.5 h-3.5 transition-transform",
                panelOpen ? "rotate-0" : "rotate-180"
              )}
            />
          </button>
        </div>

        {panelOpen && (
          <div className="fixed right-3 top-14 z-50 w-72 p-4 bg-surface border border-hairline rounded-[8px] shadow-elevated animate-atlas-in">
            {renderPopoverContent()}
          </div>
        )}
      </div>
    );
  }

  // ==================== 桌面端左侧栏优雅播放条 ====================
  return (
    <div className="relative px-4 pb-3">
      {panelOpen && (
        <div className="absolute left-4 right-4 bottom-full mb-2 p-4 bg-surface border border-hairline rounded-[8px] shadow-elevated z-40 animate-atlas-in">
          {renderPopoverContent()}
        </div>
      )}

      <div className="p-2.5 bg-canvas/85 border border-hairline rounded-[6px]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            disabled={!currentTrack}
            title={isPlaying ? "暂停背景音乐" : "轻声播放馆藏配乐"}
            className={cn(
              "w-7 h-7 rounded-[5px] flex items-center justify-center shrink-0 transition-colors border",
              isPlaying
                ? "bg-accent-moss text-white border-accent-moss"
                : "bg-surface text-ink-secondary border-hairline hover:text-ink hover:bg-subtle"
            )}
            aria-label={isPlaying ? "暂停背景音乐" : "播放背景音乐"}
          >
            {isPlaying ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5 ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setPanelOpen((v) => !v)}
            className="min-w-0 flex-1 text-left group"
          >
            <div className="flex items-center gap-1.5">
              {isPlaying && (
                <span className="w-1.5 h-1.5 rounded-full bg-accent-moss animate-pulse shrink-0" />
              )}
              <p className="text-xs font-medium text-ink truncate group-hover:text-accent-moss transition-colors">
                {currentTrack
                  ? currentTrack.title
                  : loadingTracks
                  ? "加载音轨…"
                  : "暂无配乐"}
              </p>
            </div>
            <p className="text-[10px] text-ink-muted truncate">
              {currentTrack
                ? isPlaying
                  ? currentTrack.subtitle
                  : "点击轻声伴读 · 展开选曲"
                : "点击上传 MP3"}
            </p>
          </button>

          <div className="flex items-center gap-0.5 shrink-0">
            {tracks.length > 1 && (
              <button
                type="button"
                onClick={nextTrack}
                title="切换下一首"
                className="p-1 text-ink-muted hover:text-ink rounded hover:bg-subtle transition-colors"
                aria-label="切换下一首"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setPanelOpen((v) => !v)}
              title="打开馆藏配乐列表与上传"
              className="p-1 text-ink-muted hover:text-ink rounded hover:bg-subtle transition-colors"
              aria-label="展开配乐清单"
            >
              <ChevronUp
                className={cn(
                  "w-3.5 h-3.5 transition-transform",
                  panelOpen ? "rotate-180" : "rotate-0"
                )}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
