"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { AudioTrackMeta } from "@/types/atlas";
import { useAtlas } from "@/context/AtlasContext";

const PREF_STORAGE_KEY = "life-atlas-audio-pref-v1";

interface SavedAudioPref {
  trackId?: string;
  volume?: number;
  loopMode?: "list" | "single";
}

interface AmbientAudioContextValue {
  tracks: AudioTrackMeta[];
  loadingTracks: boolean;
  currentIndex: number;
  currentTrack: AudioTrackMeta | null;
  isPlaying: boolean;
  volume: number;
  muted: boolean;
  loopMode: "list" | "single";
  uploading: boolean;
  fetchTracks: (preferredId?: string) => Promise<void>;
  playTrackAt: (index: number) => Promise<void>;
  togglePlay: () => Promise<void>;
  nextTrack: () => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleLoopMode: () => void;
  uploadAudioFiles: (files: FileList | null) => Promise<void>;
  deleteCustomTrack: (track: AudioTrackMeta) => Promise<void>;
}

const AmbientAudioContext = createContext<AmbientAudioContextValue | undefined>(
  undefined
);

/**
 * 全局唯一的馆藏音频上下文：确保桌面端侧栏与移动端顶栏共享同一个 <audio> 实例，
 * 切换页面不断流，缩放视口绝不出现双轨重音。
 */
export function AmbientAudioProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { notify } = useAtlas();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [tracks, setTracks] = useState<AudioTrackMeta[]>([]);
  const [loadingTracks, setLoadingTracks] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolumeState] = useState(0.35);
  const [muted, setMuted] = useState(false);
  const [loopMode, setLoopMode] = useState<"list" | "single">("list");
  const [uploading, setUploading] = useState(false);

  const currentTrack = tracks[currentIndex] || null;

  const savePref = useCallback((patch: SavedAudioPref) => {
    try {
      const prevRaw = localStorage.getItem(PREF_STORAGE_KEY);
      const prev = prevRaw ? (JSON.parse(prevRaw) as SavedAudioPref) : {};
      localStorage.setItem(
        PREF_STORAGE_KEY,
        JSON.stringify({ ...prev, ...patch })
      );
    } catch {
      // 忽略本地存储异常
    }
  }, []);

  const fetchTracks = useCallback(async (preferredId?: string) => {
    setLoadingTracks(true);
    try {
      const res = await fetch("/api/audio", { cache: "no-store" });
      const json = await res.json();
      if (res.ok && json.ok && Array.isArray(json.tracks)) {
        const list: AudioTrackMeta[] = json.tracks;
        setTracks(list);

        if (list.length > 0) {
          let targetId = preferredId;
          if (!targetId) {
            try {
              const savedRaw = localStorage.getItem(PREF_STORAGE_KEY);
              if (savedRaw) {
                const parsed = JSON.parse(savedRaw) as SavedAudioPref;
                targetId = parsed.trackId;
                if (typeof parsed.volume === "number") {
                  setVolumeState(parsed.volume);
                }
                if (parsed.loopMode) setLoopMode(parsed.loopMode);
              }
            } catch {
              // 忽略
            }
          }
          if (targetId) {
            const idx = list.findIndex((t) => t.id === targetId);
            if (idx >= 0) setCurrentIndex(idx);
          }
        }
      }
    } catch (err) {
      console.error("加载馆藏音轨失败:", err);
    } finally {
      setLoadingTracks(false);
    }
  }, []);

  useEffect(() => {
    fetchTracks();
  }, [fetchTracks]);

  const clearFade = useCallback(() => {
    if (fadeTimerRef.current) {
      clearInterval(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
  }, []);

  const fadeAudioTo = useCallback(
    (targetVol: number, durationMs = 420, onDone?: () => void) => {
      const el = audioRef.current;
      if (!el) {
        onDone?.();
        return;
      }
      clearFade();
      const startVol = el.volume;
      const steps = 14;
      const stepTime = Math.max(16, Math.floor(durationMs / steps));
      let step = 0;

      fadeTimerRef.current = setInterval(() => {
        step += 1;
        const progress = Math.min(1, step / steps);
        const nextVol = startVol + (targetVol - startVol) * progress;
        el.volume = Math.max(0, Math.min(1, nextVol));
        if (progress >= 1) {
          clearFade();
          onDone?.();
        }
      }, stepTime);
    },
    [clearFade]
  );

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !isPlaying) return;
    clearFade();
    el.volume = muted ? 0 : volume;
  }, [volume, muted, isPlaying, clearFade]);

  useEffect(() => {
    return () => clearFade();
  }, [clearFade]);

  const playTrackAt = useCallback(
    async (index: number) => {
      const track = tracks[index];
      const el = audioRef.current;
      if (!track || !el) return;

      setCurrentIndex(index);
      savePref({ trackId: track.id });

      const currentPathname = (() => {
        try {
          return new URL(el.src).pathname;
        } catch {
          return "";
        }
      })();

      if (currentPathname !== track.url) {
        el.src = track.url;
        el.load();
      }

      try {
        el.volume = 0;
        await el.play();
        setIsPlaying(true);
        fadeAudioTo(muted ? 0 : volume, 480);
      } catch (err) {
        console.error("播放音频失败:", err);
        setIsPlaying(false);
        notify("音频播放启动失败，请重试点击播放", "warn");
      }
    },
    [tracks, muted, volume, fadeAudioTo, savePref, notify]
  );

  const togglePlay = useCallback(async () => {
    const el = audioRef.current;
    if (!el || !currentTrack) return;

    if (isPlaying) {
      fadeAudioTo(0, 300, () => {
        el.pause();
        setIsPlaying(false);
      });
    } else {
      await playTrackAt(currentIndex);
    }
  }, [currentTrack, isPlaying, fadeAudioTo, playTrackAt, currentIndex]);

  const nextTrack = useCallback(() => {
    if (tracks.length <= 1) return;
    const nextIdx = (currentIndex + 1) % tracks.length;
    if (isPlaying) {
      playTrackAt(nextIdx);
    } else {
      setCurrentIndex(nextIdx);
      savePref({ trackId: tracks[nextIdx].id });
    }
  }, [tracks, currentIndex, isPlaying, playTrackAt, savePref]);

  const handleEnded = useCallback(() => {
    if (loopMode === "single" || tracks.length <= 1) {
      playTrackAt(currentIndex);
    } else {
      playTrackAt((currentIndex + 1) % tracks.length);
    }
  }, [loopMode, tracks.length, currentIndex, playTrackAt]);

  const setVolume = useCallback(
    (vol: number) => {
      setMuted(false);
      setVolumeState(vol);
      savePref({ volume: vol });
    },
    [savePref]
  );

  const toggleMute = useCallback(() => {
    setMuted((m) => !m);
  }, []);

  const toggleLoopMode = useCallback(() => {
    setLoopMode((prev) => {
      const next = prev === "list" ? "single" : "list";
      savePref({ loopMode: next });
      return next;
    });
  }, [savePref]);

  const uploadAudioFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return;
      setUploading(true);
      try {
        let lastId: string | undefined;
        for (let i = 0; i < files.length; i++) {
          const fd = new FormData();
          fd.append("file", files[i]);
          const res = await fetch("/api/audio", { method: "POST", body: fd });
          const json = await res.json();
          if (!res.ok || !json.ok) {
            throw new Error(json.error || "音频上传失败");
          }
          lastId = json.track?.id;
        }
        await fetchTracks(lastId);
        notify(`已成功导入 ${files.length} 首音频至馆藏歌单`, "success");
      } catch (err) {
        notify(err instanceof Error ? err.message : "上传音频失败", "warn");
      } finally {
        setUploading(false);
      }
    },
    [fetchTracks, notify]
  );

  const deleteCustomTrack = useCallback(
    async (track: AudioTrackMeta) => {
      if (track.isBuiltin) return;
      if (!window.confirm(`确定移除自定义配乐《${track.title}》吗？`)) return;

      if (currentTrack?.id === track.id && audioRef.current) {
        audioRef.current.pause();
        setIsPlaying(false);
      }
      try {
        const res = await fetch(
          `/api/audio?fileName=${encodeURIComponent(track.fileName)}`,
          { method: "DELETE" }
        );
        if (res.ok) {
          setCurrentIndex(0);
          await fetchTracks();
          notify(`已移除《${track.title}》`, "default");
        }
      } catch {
        notify("移除音轨失败", "warn");
      }
    },
    [currentTrack?.id, fetchTracks, notify]
  );

  return (
    <AmbientAudioContext.Provider
      value={{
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
      }}
    >
      <audio ref={audioRef} preload="none" onEnded={handleEnded} />
      {children}
    </AmbientAudioContext.Provider>
  );
}

export function useAmbientAudio() {
  const ctx = useContext(AmbientAudioContext);
  if (!ctx) {
    throw new Error("useAmbientAudio 必须在 AmbientAudioProvider 内部调用");
  }
  return ctx;
}
