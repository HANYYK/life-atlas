"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { EDITORIAL_COVER_PRESETS } from "@/lib/constants";
import { generateId } from "@/lib/utils";
import {
  AtlasTheme,
  CustomCategory,
  FutureHorizonData,
  FutureLetter,
  InspirationItem,
  LifeVersionSnapshot,
  MemoryItem,
  UserAtlasDatabase,
  UserProfileData,
  WishItem,
  WishPriority,
  WishStatus,
} from "@/types/atlas";

const LOCAL_MIRROR_KEY = "life-atlas-mirror-v1";
const SPACE_ID_STORAGE_KEY = "life-atlas-space-id-v1";

/** 获取或创建当前设备的私人空间同步密钥（用于云端多用户隔离与跨设备同步） */
function getOrCreateSpaceId(): string {
  if (typeof window === "undefined") return "default";
  let existing = localStorage.getItem(SPACE_ID_STORAGE_KEY);
  if (!existing || existing.trim().length < 6) {
    const rand =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID().replace(/-/g, "").slice(0, 14)
        : Math.random().toString(36).slice(2, 16);
    existing = `la-${rand}`;
    localStorage.setItem(SPACE_ID_STORAGE_KEY, existing);
  }
  return existing;
}

export interface CreateWishInput {
  sourceInspirationId?: string;
  title: string;
  description?: string;
  coverImage?: string;
  category?: string;
  status?: WishStatus;
  priority?: WishPriority;
  tags?: string[];
  whyWantToDo?: string;
  expectedExperience?: string;
  targetTime?: string;
  budget?: string;
  nextAction?: string;
  preparations?: { id: string; text: string; done: boolean }[];
  personalNotes?: string;
}

export interface CreateMemoryInput {
  title: string;
  occurredAt: string;
  location?: string;
  photos?: { id: string; url: string; caption?: string }[];
  story: string;
  feelings?: string;
  linkedWishId?: string;
  tags?: string[];
  companions?: string;
  seasonNote?: string;
}

interface ToastState {
  id: string;
  text: string;
  tone: "default" | "success" | "warn";
}

interface AtlasContextValue {
  atlas: UserAtlasDatabase | null;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  storageMode: string;
  spaceId: string;
  switchSpaceId: (nextKey: string) => Promise<boolean>;
  toast: ToastState | null;
  dismissToast: () => void;
  notify: (text: string, tone?: "default" | "success" | "warn") => void;

  // 愿望清单业务方法
  addWish: (input: CreateWishInput) => Promise<WishItem | null>;
  collectInspiration: (
    insp: InspirationItem,
    overrides?: Partial<CreateWishInput>
  ) => Promise<{ wish: WishItem | null; alreadyExists: boolean }>;
  updateWish: (
    id: string,
    patch: Partial<WishItem>,
    statusChangeNote?: string
  ) => Promise<void>;
  deleteWish: (id: string) => Promise<void>;
  toggleWishPreparation: (wishId: string, prepId: string) => Promise<void>;

  // 灵感库轻交互
  toggleBookmarkInspiration: (inspId: string) => Promise<void>;
  skipInspiration: (inspId: string) => Promise<void>;
  restoreSkippedInspiration: (inspId: string) => Promise<void>;
  restoreAllSkippedInspirations: () => Promise<void>;

  // 人生档案业务方法
  addMemory: (
    input: CreateMemoryInput,
    markWishAsExperienced?: boolean
  ) => Promise<MemoryItem | null>;
  updateMemory: (id: string, patch: Partial<MemoryItem>) => Promise<void>;
  deleteMemory: (id: string) => Promise<void>;

  // 未来的自己与人生版本业务方法
  updateFutureHorizons: (patch: Partial<FutureHorizonData>) => Promise<void>;
  addImportantQuestion: (
    question: string,
    currentThought?: string
  ) => Promise<void>;
  updateImportantQuestion: (
    id: string,
    question: string,
    currentThought: string
  ) => Promise<void>;
  deleteImportantQuestion: (id: string) => Promise<void>;
  createFutureLetter: (input: {
    title: string;
    content: string;
    moodWhenWritten: string;
    unlockDate: string;
  }) => Promise<FutureLetter | null>;
  openFutureLetter: (id: string) => Promise<void>;
  deleteFutureLetter: (id: string) => Promise<void>;
  createLifeVersion: (
    input: Omit<LifeVersionSnapshot, "id" | "createdAt">
  ) => Promise<void>;
  deleteLifeVersion: (id: string) => Promise<void>;

  // 个人资料、主题、分类与备份恢复
  updateProfile: (patch: Partial<UserProfileData>) => Promise<void>;
  setTheme: (theme: AtlasTheme) => Promise<void>;
  addCustomCategory: (
    input: Omit<CustomCategory, "id">
  ) => Promise<CustomCategory | null>;
  deleteCustomCategory: (id: string) => Promise<void>;
  resetAtlas: (mode: "blank" | "demo") => Promise<void>;
  importAtlasBackup: (payload: unknown) => Promise<boolean>;
}

const AtlasContext = createContext<AtlasContextValue | undefined>(undefined);

export function AtlasProvider({ children }: { children: React.ReactNode }) {
  const [atlas, setAtlas] = useState<UserAtlasDatabase | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [storageMode, setStorageMode] = useState<string>("local");
  const [spaceId, setSpaceId] = useState<string>("");
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestAtlasRef = useRef<UserAtlasDatabase | null>(null);
  const spaceIdRef = useRef<string>("");

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  const notify = useCallback(
    (text: string, tone: "default" | "success" | "warn" = "default") => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToast({ id: generateId("toast"), text, tone });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, 3400);
    },
    []
  );

  // 同步 HTML 根节点主题属性，实现无闪烁编辑部配色切换
  useEffect(() => {
    const activeTheme = atlas?.profile.theme || "warm-paper";
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", activeTheme);
    }
  }, [atlas?.profile.theme]);

  // 加载指定私人同步空间档案
  const loadAtlasForSpace = useCallback(async (targetSpaceId: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/atlas", {
        cache: "no-store",
        headers: { "X-Atlas-Space": targetSpaceId },
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "加载档案失败");
      }
      setAtlas(json.data);
      latestAtlasRef.current = json.data;
      if (json.storageMode) setStorageMode(String(json.storageMode));
      try {
        localStorage.setItem(LOCAL_MIRROR_KEY, JSON.stringify(json.data));
      } catch {
        // 忽略本地容量限制
      }
      return true;
    } catch (err) {
      console.error("加载服务端档案异常，尝试读取浏览器镜像:", err);
      try {
        const cached = localStorage.getItem(LOCAL_MIRROR_KEY);
        if (cached) {
          const parsed = JSON.parse(cached) as UserAtlasDatabase;
          setAtlas(parsed);
          latestAtlasRef.current = parsed;
          setError("当前处于浏览器离线镜像模式，请检查网络连接。");
          return false;
        }
        setError("无法读取档案数据，请刷新页面重试。");
      } catch {
        setError("读取档案时发生错误。");
      }
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 初次加载：读取本机私人空间标识并拉取数据
  useEffect(() => {
    const initialSpace = getOrCreateSpaceId();
    spaceIdRef.current = initialSpace;
    setSpaceId(initialSpace);
    loadAtlasForSpace(initialSpace);
  }, [loadAtlasForSpace]);

  // 切换跨设备私人同步密钥（用于在手机与电脑间同步同一份云端私人图鉴）
  const switchSpaceId = useCallback(
    async (nextKey: string): Promise<boolean> => {
      const clean = nextKey.trim().replace(/[^a-zA-Z0-9_-]/g, "");
      if (clean.length < 6 || clean.length > 48) {
        notify("同步密钥需为 6 至 48 位字母、数字或短横线组合", "warn");
        return false;
      }
      localStorage.setItem(SPACE_ID_STORAGE_KEY, clean);
      spaceIdRef.current = clean;
      setSpaceId(clean);
      const ok = await loadAtlasForSpace(clean);
      if (ok) {
        notify("已切换并同步至该私人空间档案", "success");
      }
      return ok;
    },
    [loadAtlasForSpace, notify]
  );

  /**
   * 统一持久化提交器（乐观更新状态 + 服务端原子写入 + 本地镜像备份）
   */
  const commitAtlas = useCallback(
    async (
      updater: (prev: UserAtlasDatabase) => UserAtlasDatabase
    ): Promise<UserAtlasDatabase | null> => {
      const current = latestAtlasRef.current;
      if (!current) return null;

      const nextData: UserAtlasDatabase = {
        ...updater(current),
        updatedAt: new Date().toISOString(),
      };

      latestAtlasRef.current = nextData;
      setAtlas(nextData);
      setIsSaving(true);

      try {
        localStorage.setItem(LOCAL_MIRROR_KEY, JSON.stringify(nextData));
      } catch {
        // 忽略本地镜像异常
      }

      try {
        const res = await fetch("/api/atlas", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-Atlas-Space": spaceIdRef.current || getOrCreateSpaceId(),
          },
          body: JSON.stringify(nextData),
        });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          throw new Error(json.error || "保存失败");
        }
        setError(null);
        return json.data as UserAtlasDatabase;
      } catch (err) {
        console.error("保存至服务端失败:", err);
        notify("更改已暂存至浏览器本地，服务端同步异常", "warn");
        return nextData;
      } finally {
        setIsSaving(false);
      }
    },
    [notify]
  );

  // ==================== 1. 愿望清单方法 ====================

  const addWish = useCallback(
    async (input: CreateWishInput): Promise<WishItem | null> => {
      const cleanTitle = input.title.trim();
      if (!cleanTitle) {
        notify("请填写愿望标题", "warn");
        return null;
      }
      const nowIso = new Date().toISOString();
      const initialStatus: WishStatus = input.status || "saved";
      const newWish: WishItem = {
        id: generateId("wish"),
        sourceInspirationId: input.sourceInspirationId,
        title: cleanTitle,
        description: input.description?.trim() || "",
        coverImage:
          input.coverImage?.trim() || EDITORIAL_COVER_PRESETS[0].url,
        category: input.category || "experience-life",
        status: initialStatus,
        priority: input.priority || "warm",
        tags: input.tags || [],
        whyWantToDo: input.whyWantToDo?.trim() || "",
        expectedExperience: input.expectedExperience?.trim() || "",
        targetTime: input.targetTime?.trim() || "",
        budget: input.budget?.trim() || "",
        nextAction: input.nextAction?.trim() || "",
        preparations: input.preparations || [],
        personalNotes: input.personalNotes?.trim() || "",
        statusHistory: [
          {
            from: null,
            to: initialStatus,
            changedAt: nowIso,
          },
        ],
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      await commitAtlas((prev) => ({
        ...prev,
        wishes: [newWish, ...prev.wishes],
      }));
      notify("已收入你的私人清单", "success");
      return newWish;
    },
    [commitAtlas, notify]
  );

  const collectInspiration = useCallback(
    async (
      insp: InspirationItem,
      overrides?: Partial<CreateWishInput>
    ): Promise<{ wish: WishItem | null; alreadyExists: boolean }> => {
      const current = latestAtlasRef.current;
      if (!current) return { wish: null, alreadyExists: false };

      // 若没有自定义标题且清单中已有同一灵感来源愿望，提示已存在
      if (!overrides) {
        const existing = current.wishes.find(
          (w) => w.sourceInspirationId === insp.id
        );
        if (existing) {
          notify("这则灵感已经在你的个人清单中了", "default");
          return { wish: existing, alreadyExists: true };
        }
      }

      const nowIso = new Date().toISOString();
      const status: WishStatus = overrides?.status || "saved";
      const created: WishItem = {
        id: generateId("wish"),
        sourceInspirationId: insp.id,
        title: overrides?.title?.trim() || insp.title,
        description: overrides?.description?.trim() ?? insp.description,
        coverImage: overrides?.coverImage?.trim() || insp.coverImage,
        category: overrides?.category || insp.category,
        status,
        priority: overrides?.priority || "warm",
        tags: overrides?.tags ?? [...insp.tags],
        whyWantToDo: overrides?.whyWantToDo?.trim() ?? insp.whyWorthIt,
        expectedExperience: overrides?.expectedExperience?.trim() || "",
        targetTime: overrides?.targetTime?.trim() || insp.timeCommitment,
        budget: overrides?.budget?.trim() || insp.budgetRange,
        nextAction: overrides?.nextAction?.trim() ?? insp.howToStart,
        preparations: overrides?.preparations || [],
        personalNotes: overrides?.personalNotes?.trim() || "",
        statusHistory: [{ from: null, to: status, changedAt: nowIso }],
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      await commitAtlas((prev) => {
        const nextBookmarks = prev.profile.bookmarkedInspirationIds.includes(
          insp.id
        )
          ? prev.profile.bookmarkedInspirationIds
          : [insp.id, ...prev.profile.bookmarkedInspirationIds];
        return {
          ...prev,
          profile: {
            ...prev.profile,
            bookmarkedInspirationIds: nextBookmarks,
            skippedInspirationIds: prev.profile.skippedInspirationIds.filter(
              (id) => id !== insp.id
            ),
          },
          wishes: [created, ...prev.wishes],
        };
      });

      notify(`已将「${created.title}」收入我的清单`, "success");
      return { wish: created, alreadyExists: false };
    },
    [commitAtlas, notify]
  );

  const updateWish = useCallback(
    async (
      id: string,
      patch: Partial<WishItem>,
      statusChangeNote?: string
    ) => {
      const nowIso = new Date().toISOString();
      await commitAtlas((prev) => ({
        ...prev,
        wishes: prev.wishes.map((w) => {
          if (w.id !== id) return w;
          const statusChanged =
            patch.status !== undefined && patch.status !== w.status;
          const nextHistory = statusChanged
            ? [
                ...w.statusHistory,
                {
                  from: w.status,
                  to: patch.status!,
                  changedAt: nowIso,
                  note: statusChangeNote?.trim() || undefined,
                },
              ]
            : w.statusHistory;
          return {
            ...w,
            ...patch,
            statusHistory: nextHistory,
            updatedAt: nowIso,
          };
        }),
      }));
    },
    [commitAtlas]
  );

  const deleteWish = useCallback(
    async (id: string) => {
      await commitAtlas((prev) => ({
        ...prev,
        wishes: prev.wishes.filter((w) => w.id !== id),
        memories: prev.memories.map((m) =>
          m.linkedWishId === id ? { ...m, linkedWishId: undefined } : m
        ),
      }));
      notify("已从个人清单移除该愿望", "default");
    },
    [commitAtlas, notify]
  );

  const toggleWishPreparation = useCallback(
    async (wishId: string, prepId: string) => {
      const nowIso = new Date().toISOString();
      await commitAtlas((prev) => ({
        ...prev,
        wishes: prev.wishes.map((w) => {
          if (w.id !== wishId) return w;
          return {
            ...w,
            preparations: w.preparations.map((p) =>
              p.id === prepId ? { ...p, done: !p.done } : p
            ),
            updatedAt: nowIso,
          };
        }),
      }));
    },
    [commitAtlas]
  );

  // ==================== 2. 灵感库书签与跳过 ====================

  const toggleBookmarkInspiration = useCallback(
    async (inspId: string) => {
      let added = false;
      await commitAtlas((prev) => {
        const exists = prev.profile.bookmarkedInspirationIds.includes(inspId);
        added = !exists;
        return {
          ...prev,
          profile: {
            ...prev.profile,
            bookmarkedInspirationIds: exists
              ? prev.profile.bookmarkedInspirationIds.filter(
                  (id) => id !== inspId
                )
              : [inspId, ...prev.profile.bookmarkedInspirationIds],
          },
        };
      });
      notify(added ? "已加入灵感收藏夹" : "已取消灵感收藏", "default");
    },
    [commitAtlas, notify]
  );

  const skipInspiration = useCallback(
    async (inspId: string) => {
      await commitAtlas((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          skippedInspirationIds: prev.profile.skippedInspirationIds.includes(
            inspId
          )
            ? prev.profile.skippedInspirationIds
            : [inspId, ...prev.profile.skippedInspirationIds],
        },
      }));
      notify("已跳过，可随时在个人中心恢复", "default");
    },
    [commitAtlas, notify]
  );

  const restoreSkippedInspiration = useCallback(
    async (inspId: string) => {
      await commitAtlas((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          skippedInspirationIds: prev.profile.skippedInspirationIds.filter(
            (id) => id !== inspId
          ),
        },
      }));
      notify("已恢复该灵感条目", "default");
    },
    [commitAtlas, notify]
  );

  const restoreAllSkippedInspirations = useCallback(async () => {
    await commitAtlas((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        skippedInspirationIds: [],
      },
    }));
    notify("已恢复全部曾跳过的灵感", "success");
  }, [commitAtlas, notify]);

  // ==================== 3. 人生经历档案方法 ====================

  const addMemory = useCallback(
    async (
      input: CreateMemoryInput,
      markWishAsExperienced = true
    ): Promise<MemoryItem | null> => {
      const cleanTitle = input.title.trim();
      const cleanStory = input.story.trim();
      if (!cleanTitle || !cleanStory) {
        notify("请填写经历标题与经历记录正文", "warn");
        return null;
      }

      const current = latestAtlasRef.current;
      const year = input.occurredAt.slice(0, 4) || String(new Date().getFullYear());
      const nextSerial = String((current?.memories.length || 0) + 1).padStart(
        3,
        "0"
      );
      const nowIso = new Date().toISOString();

      const newMemory: MemoryItem = {
        id: generateId("mem"),
        archiveNo: `LA-${year}-${nextSerial}`,
        title: cleanTitle,
        occurredAt: input.occurredAt,
        location: input.location?.trim() || "",
        photos:
          input.photos && input.photos.length > 0
            ? input.photos
            : [
                {
                  id: generateId("ph"),
                  url: EDITORIAL_COVER_PRESETS[4].url,
                  caption: cleanTitle,
                },
              ],
        story: cleanStory,
        feelings: input.feelings?.trim() || "",
        linkedWishId: input.linkedWishId || undefined,
        tags: input.tags || [],
        companions: input.companions?.trim() || "",
        seasonNote: input.seasonNote?.trim() || "",
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      await commitAtlas((prev) => ({
        ...prev,
        memories: [newMemory, ...prev.memories],
        wishes:
          markWishAsExperienced && input.linkedWishId
            ? prev.wishes.map((w) => {
                if (w.id !== input.linkedWishId || w.status === "experienced") {
                  return w;
                }
                return {
                  ...w,
                  status: "experienced",
                  statusHistory: [
                    ...w.statusHistory,
                    {
                      from: w.status,
                      to: "experienced",
                      changedAt: nowIso,
                      note: `已转化为人生档案《${cleanTitle}》`,
                    },
                  ],
                  updatedAt: nowIso,
                };
              })
            : prev.wishes,
      }));

      notify(`已永久归入人生档案（编号 ${newMemory.archiveNo}）`, "success");
      return newMemory;
    },
    [commitAtlas, notify]
  );

  const updateMemory = useCallback(
    async (id: string, patch: Partial<MemoryItem>) => {
      const nowIso = new Date().toISOString();
      await commitAtlas((prev) => ({
        ...prev,
        memories: prev.memories.map((m) =>
          m.id === id ? { ...m, ...patch, updatedAt: nowIso } : m
        ),
      }));
      notify("人生档案已更新", "success");
    },
    [commitAtlas, notify]
  );

  const deleteMemory = useCallback(
    async (id: string) => {
      await commitAtlas((prev) => ({
        ...prev,
        memories: prev.memories.filter((m) => m.id !== id),
      }));
      notify("已删除该条经历档案", "default");
    },
    [commitAtlas, notify]
  );

  // ==================== 4. 未来的自己与人生版本 ====================

  const updateFutureHorizons = useCallback(
    async (patch: Partial<FutureHorizonData>) => {
      const nowIso = new Date().toISOString();
      await commitAtlas((prev) => ({
        ...prev,
        futureHorizons: {
          ...prev.futureHorizons,
          ...patch,
          updatedAt: nowIso,
        },
      }));
      notify("思考手记已妥善保存", "success");
    },
    [commitAtlas, notify]
  );

  const addImportantQuestion = useCallback(
    async (question: string, currentThought = "") => {
      if (!question.trim()) return;
      const nowIso = new Date().toISOString();
      await commitAtlas((prev) => ({
        ...prev,
        futureHorizons: {
          ...prev.futureHorizons,
          importantQuestions: [
            {
              id: generateId("iq"),
              question: question.trim(),
              currentThought: currentThought.trim(),
              createdAt: nowIso,
            },
            ...prev.futureHorizons.importantQuestions,
          ],
          updatedAt: nowIso,
        },
      }));
      notify("已收录至重要人生问题", "success");
    },
    [commitAtlas, notify]
  );

  const updateImportantQuestion = useCallback(
    async (id: string, question: string, currentThought: string) => {
      const nowIso = new Date().toISOString();
      await commitAtlas((prev) => ({
        ...prev,
        futureHorizons: {
          ...prev.futureHorizons,
          importantQuestions: prev.futureHorizons.importantQuestions.map((q) =>
            q.id === id
              ? {
                  ...q,
                  question: question.trim(),
                  currentThought: currentThought.trim(),
                }
              : q
          ),
          updatedAt: nowIso,
        },
      }));
      notify("问题笔记已更新", "success");
    },
    [commitAtlas, notify]
  );

  const deleteImportantQuestion = useCallback(
    async (id: string) => {
      const nowIso = new Date().toISOString();
      await commitAtlas((prev) => ({
        ...prev,
        futureHorizons: {
          ...prev.futureHorizons,
          importantQuestions: prev.futureHorizons.importantQuestions.filter(
            (q) => q.id !== id
          ),
          updatedAt: nowIso,
        },
      }));
    },
    [commitAtlas]
  );

  const createFutureLetter = useCallback(
    async (input: {
      title: string;
      content: string;
      moodWhenWritten: string;
      unlockDate: string;
    }): Promise<FutureLetter | null> => {
      if (!input.title.trim() || !input.content.trim() || !input.unlockDate) {
        notify("请填写信件标题、开启日期与正文内容", "warn");
        return null;
      }
      const letter: FutureLetter = {
        id: generateId("letter"),
        title: input.title.trim(),
        content: input.content.trim(),
        moodWhenWritten: input.moodWhenWritten.trim() || "平静落笔",
        createdAt: new Date().toISOString(),
        unlockDate: input.unlockDate,
        isOpened: false,
      };
      await commitAtlas((prev) => ({
        ...prev,
        letters: [letter, ...prev.letters],
      }));
      notify(`信件已封缄，将于 ${input.unlockDate} 允许开启`, "success");
      return letter;
    },
    [commitAtlas, notify]
  );

  const openFutureLetter = useCallback(
    async (id: string) => {
      const nowIso = new Date().toISOString();
      await commitAtlas((prev) => ({
        ...prev,
        letters: prev.letters.map((lt) =>
          lt.id === id
            ? { ...lt, isOpened: true, openedAt: lt.openedAt || nowIso }
            : lt
        ),
      }));
    },
    [commitAtlas]
  );

  const deleteFutureLetter = useCallback(
    async (id: string) => {
      await commitAtlas((prev) => ({
        ...prev,
        letters: prev.letters.filter((lt) => lt.id !== id),
      }));
      notify("已移除该封信件", "default");
    },
    [commitAtlas, notify]
  );

  const createLifeVersion = useCallback(
    async (input: Omit<LifeVersionSnapshot, "id" | "createdAt">) => {
      if (!input.versionName.trim()) {
        notify("请为当前人生版本取一个名字", "warn");
        return;
      }
      const snapshot: LifeVersionSnapshot = {
        ...input,
        id: generateId("ver"),
        createdAt: new Date().toISOString(),
      };
      await commitAtlas((prev) => ({
        ...prev,
        lifeVersions: [snapshot, ...prev.lifeVersions],
      }));
      notify(`人生版本「${snapshot.versionName}」已存档`, "success");
    },
    [commitAtlas, notify]
  );

  const deleteLifeVersion = useCallback(
    async (id: string) => {
      await commitAtlas((prev) => ({
        ...prev,
        lifeVersions: prev.lifeVersions.filter((v) => v.id !== id),
      }));
      notify("已删除该人生版本快照", "default");
    },
    [commitAtlas, notify]
  );

  // ==================== 5. 个人资料、主题、分类与备份 ====================

  const updateProfile = useCallback(
    async (patch: Partial<UserProfileData>) => {
      await commitAtlas((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
      }));
      notify("个人档案设置已保存", "success");
    },
    [commitAtlas, notify]
  );

  const setTheme = useCallback(
    async (theme: AtlasTheme) => {
      if (typeof document !== "undefined") {
        document.documentElement.setAttribute("data-theme", theme);
      }
      await commitAtlas((prev) => ({
        ...prev,
        profile: { ...prev.profile, theme },
      }));
      notify("已切换图鉴主题配色", "default");
    },
    [commitAtlas, notify]
  );

  const addCustomCategory = useCallback(
    async (
      input: Omit<CustomCategory, "id">
    ): Promise<CustomCategory | null> => {
      const cleanName = input.name.trim();
      if (!cleanName) {
        notify("请输入自定义分类名称", "warn");
        return null;
      }
      const created: CustomCategory = {
        id: generateId("cat"),
        name: cleanName,
        description: input.description.trim(),
        tone: input.tone || "moss",
      };
      await commitAtlas((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          customCategories: [...prev.profile.customCategories, created],
        },
      }));
      notify(`已创建分类「${cleanName}」`, "success");
      return created;
    },
    [commitAtlas, notify]
  );

  const deleteCustomCategory = useCallback(
    async (id: string) => {
      await commitAtlas((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          customCategories: prev.profile.customCategories.filter(
            (c) => c.id !== id
          ),
        },
        wishes: prev.wishes.map((w) =>
          w.category === id ? { ...w, category: "experience-life" } : w
        ),
      }));
      notify("已删除该自定义分类", "default");
    },
    [commitAtlas, notify]
  );

  const resetAtlas = useCallback(
    async (mode: "blank" | "demo") => {
      setIsSaving(true);
      try {
        const res = await fetch("/api/atlas", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Atlas-Space": spaceIdRef.current || getOrCreateSpaceId(),
          },
          body: JSON.stringify({
            action: mode === "blank" ? "reset-blank" : "reset-demo",
          }),
        });
        const json = await res.json();
        if (res.ok && json.ok) {
          latestAtlasRef.current = json.data;
          setAtlas(json.data);
          localStorage.setItem(LOCAL_MIRROR_KEY, JSON.stringify(json.data));
          notify(
            mode === "blank"
              ? "已重置为纯净空白图鉴"
              : "已恢复初始示例档案",
            "success"
          );
        }
      } catch {
        notify("重置操作失败，请重试", "warn");
      } finally {
        setIsSaving(false);
      }
    },
    [notify]
  );

  const importAtlasBackup = useCallback(
    async (payload: unknown): Promise<boolean> => {
      setIsSaving(true);
      try {
        const res = await fetch("/api/atlas", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Atlas-Space": spaceIdRef.current || getOrCreateSpaceId(),
          },
          body: JSON.stringify({ action: "import", payload }),
        });
        const json = await res.json();
        if (res.ok && json.ok) {
          latestAtlasRef.current = json.data;
          setAtlas(json.data);
          localStorage.setItem(LOCAL_MIRROR_KEY, JSON.stringify(json.data));
          notify("备份档案导入成功！", "success");
          return true;
        }
        notify(json.error || "备份文件格式不兼容", "warn");
        return false;
      } catch {
        notify("导入备份失败，请检查 JSON 文件", "warn");
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [notify]
  );

  return (
    <AtlasContext.Provider
      value={{
        atlas,
        isLoading,
        isSaving,
        error,
        storageMode,
        spaceId,
        switchSpaceId,
        toast,
        dismissToast,
        notify,
        addWish,
        collectInspiration,
        updateWish,
        deleteWish,
        toggleWishPreparation,
        toggleBookmarkInspiration,
        skipInspiration,
        restoreSkippedInspiration,
        restoreAllSkippedInspirations,
        addMemory,
        updateMemory,
        deleteMemory,
        updateFutureHorizons,
        addImportantQuestion,
        updateImportantQuestion,
        deleteImportantQuestion,
        createFutureLetter,
        openFutureLetter,
        deleteFutureLetter,
        createLifeVersion,
        deleteLifeVersion,
        updateProfile,
        setTheme,
        addCustomCategory,
        deleteCustomCategory,
        resetAtlas,
        importAtlasBackup,
      }}
    >
      {children}
    </AtlasContext.Provider>
  );
}

export function useAtlas() {
  const ctx = useContext(AtlasContext);
  if (!ctx) {
    throw new Error("useAtlas 必须在 AtlasProvider 内部调用");
  }
  return ctx;
}
