import {
  createPersonalWish,
  createSharedWish,
  ensureSession,
  fetchAllArchives,
  fetchMe,
  fetchMySpaces,
  fetchPersonalWishes,
  hasAuthSession,
  navigateToAuthPage,
} from "../../services/api";
import { API_BASE_URL, CATEGORY_NAME_MAP } from "../../services/config";

declare const Page: any;
declare const getApp: any;
declare const wx: any;
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { LIFE_EXPERIENCES } = require("../../data/experiences.js");

function resolveUrl(url: string): string {
  if (!url) return "";
  return url.startsWith("/") ? `${API_BASE_URL}${url}` : url;
}

Page({
  data: {
    isLoggedIn: false,
    avatarInitial: "旅",
    user: {} as any,
    counts: { personalWishes: 0, personalMemories: 0, sharedSpaces: 0 },
    dailyOffset: 0,
    dailyExperience: null as any,
    dailyCategoryName: "",
    dailyCollected: false,
    collectedIds: {} as Record<string, boolean>,
    spaces: [] as any[],
    primarySpace: null as any,
    recentMemories: [] as any[],
  },

  onLoad() {
    this.pickDailyExperience(0);
  },

  async onShow() {
    // 若游客点击收藏后刚完成登录，自动续接保存那条体验
    const app = getApp();
    if (hasAuthSession() && app?.globalData?.pendingCollectExperience) {
      const pending = app.globalData.pendingCollectExperience;
      app.globalData.pendingCollectExperience = null;
      try {
        await createPersonalWish({
          sourceExperienceId: pending.id,
          title: pending.title,
          description: pending.description,
          coverImage: pending.coverImage,
          categoryKey: pending.category,
          tags: pending.tags,
          whyWantToDo: pending.whyWorthIt,
          targetTime: pending.timeCommitment,
          budget: pending.budgetRange,
          nextAction: pending.startAdvice,
        });
        wx.showToast({ title: "已自动收入我的图鉴", icon: "success" });
      } catch {
        // 忽略静默续接失败
      }
    }
    await this.loadOverview();
  },

  async onPullDownRefresh() {
    await this.loadOverview();
    wx.stopPullDownRefresh();
  },

  pickDailyExperience(offset: number) {
    const today = new Date();
    const seed =
      today.getFullYear() * 372 + (today.getMonth() + 1) * 31 + today.getDate();
    const idx = (seed + offset * 7) % LIFE_EXPERIENCES.length;
    const picked = LIFE_EXPERIENCES[idx];
    this.setData({
      dailyOffset: offset,
      dailyExperience: picked,
      dailyCategoryName: CATEGORY_NAME_MAP[picked.category] || "生活体验",
      dailyCollected: Boolean(this.data.collectedIds[picked.id]),
    });
  },

  onNextDaily() {
    this.pickDailyExperience(this.data.dailyOffset + 1);
  },

  openDailyDetail() {
    const exp = this.data.dailyExperience;
    if (!exp) return;
    const app = getApp();
    if (app?.globalData) {
      app.globalData.openExperienceId = exp.id;
    }
    wx.switchTab({ url: "/pages/discover/discover" });
  },

  async loadOverview() {
    if (!hasAuthSession()) {
      this.setData({
        isLoggedIn: false,
        user: {},
        avatarInitial: "旅",
        counts: { personalWishes: 0, personalMemories: 0, sharedSpaces: 0 },
        collectedIds: {},
        dailyCollected: false,
        spaces: [],
        primarySpace: null,
        recentMemories: [],
      });
      return;
    }

    try {
      await ensureSession(false);
      const [meRes, spacesRes, archRes, wishRes] = await Promise.all([
        fetchMe(),
        fetchMySpaces(),
        fetchAllArchives(),
        fetchPersonalWishes(),
      ]);

      const collectedIds: Record<string, boolean> = {};
      (wishRes.wishes || []).forEach((w: any) => {
        if (w.source_experience_id) collectedIds[w.source_experience_id] = true;
      });
      const currentDailyId = this.data.dailyExperience?.id || "";

      const spaces = spacesRes.spaces || [];
      const mergedMemories = [
        ...(archRes.personalMemories || []).map((m: any) => ({
          id: m.id,
          kind: "personal",
          occurred_at: m.occurred_at || "",
          title: m.title,
          excerpt: (m.story || "").slice(0, 46),
          coverPhoto: resolveUrl((m.photos || [])[0] || ""),
        })),
        ...(archRes.sharedExperiences || []).map((s: any) => ({
          id: s.id,
          kind: "shared",
          occurred_at: s.occurred_at || "",
          title: s.title,
          excerpt: (s.summary || "").slice(0, 46),
          coverPhoto: resolveUrl((s.media || [])[0]?.media_url || ""),
        })),
      ]
        .sort((a, b) => String(b.occurred_at).localeCompare(String(a.occurred_at)))
        .slice(0, 2);

      const u = meRes.user || {};
      this.setData({
        isLoggedIn: true,
        user: u,
        avatarInitial: (u.nickname || "旅").slice(0, 1),
        counts: meRes.counts || {
          personalWishes: 0,
          personalMemories: 0,
          sharedSpaces: 0,
        },
        collectedIds,
        dailyCollected: Boolean(currentDailyId && collectedIds[currentDailyId]),
        spaces,
        primarySpace: spaces[0] || null,
        recentMemories: mergedMemories,
      });
    } catch (err: any) {
      if (err?.code === "AUTH_REQUIRED") {
        this.setData({ isLoggedIn: false, user: {} });
      }
    }
  },

  goAuthPage() {
    navigateToAuthPage();
  },

  goMePage() {
    wx.switchTab({ url: "/pages/me/me" });
  },

  goDiscover() {
    wx.switchTab({ url: "/pages/discover/discover" });
  },

  goAiAdvisor() {
    wx.navigateTo({ url: "/pages/ai-advisor/ai-advisor" });
  },

  goMyAtlas() {
    const app = getApp();
    if (app?.globalData) {
      app.globalData.targetAtlasTab = "my";
      app.globalData.targetMySubTab = "wishes";
    }
    wx.switchTab({ url: "/pages/atlas/atlas" });
  },

  goMyMemories() {
    const app = getApp();
    if (app?.globalData) {
      app.globalData.targetAtlasTab = "my";
      app.globalData.targetMySubTab = "memories";
    }
    wx.switchTab({ url: "/pages/atlas/atlas" });
  },

  goOurAtlas() {
    const app = getApp();
    if (app?.globalData) {
      app.globalData.targetAtlasTab = "our";
    }
    wx.switchTab({ url: "/pages/atlas/atlas" });
  },

  goMemoryDetail(e: any) {
    const { id, kind } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/memory-detail/memory-detail?id=${id}&kind=${kind}`,
    });
  },

  async onCollectDailyToPersonal() {
    const exp = this.data.dailyExperience;
    if (!exp) return;
    if (!hasAuthSession()) {
      const app = getApp();
      if (app?.globalData) app.globalData.pendingCollectExperience = exp;
      navigateToAuthPage();
      return;
    }
    if (this.data.dailyCollected) {
      this.goMyAtlas();
      return;
    }
    try {
      await createPersonalWish({
        sourceExperienceId: exp.id,
        title: exp.title,
        description: exp.description,
        coverImage: exp.coverImage,
        categoryKey: exp.category,
        tags: exp.tags,
        whyWantToDo: exp.whyWorthIt,
        targetTime: exp.timeCommitment,
        budget: exp.budgetRange,
        nextAction: exp.startAdvice,
      });
      wx.showToast({ title: "已收入我的图鉴", icon: "success" });
      await this.loadOverview();
    } catch (err: any) {
      if (err?.code !== "AUTH_REQUIRED") {
        wx.showToast({ title: err?.message || "收藏失败，请稍后重试", icon: "none" });
      }
    }
  },

  onAddDailyToSpace() {
    if (!hasAuthSession()) {
      navigateToAuthPage();
      return;
    }
    const exp = this.data.dailyExperience;
    const spaces = this.data.spaces;
    if (!exp) return;
    if (!spaces.length) {
      wx.showModal({
        title: "先开启一本共同图鉴",
        content: "前往「我的图鉴 → Our Atlas」为你们建一本双人或家庭图鉴吧。",
        confirmText: "去开启",
        success: (res: any) => {
          if (res.confirm) this.goOurAtlas();
        },
      });
      return;
    }
    wx.showActionSheet({
      itemList: spaces.map((s: any) => `提议到《${s.name}》`),
      success: async (res: any) => {
        const chosen = spaces[res.tapIndex];
        if (!chosen) return;
        try {
          await createSharedWish(chosen.id, {
            sourceExperienceId: exp.id,
            title: exp.title,
            description: exp.description,
            coverImage: exp.coverImage,
            targetTime: exp.timeCommitment,
            budget: exp.budgetRange,
            planNotes: exp.startAdvice,
            status: "讨论中",
          });
          wx.showToast({ title: "已提议到共同图鉴", icon: "success" });
          await this.loadOverview();
        } catch (err: any) {
          wx.showToast({ title: err?.message || "添加失败", icon: "none" });
        }
      },
    });
  },
});
