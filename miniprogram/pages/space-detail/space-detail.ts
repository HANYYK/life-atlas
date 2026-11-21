import {
  createSharedWish,
  deleteAtlasSpace,
  ensureSession,
  fetchSpaceDetail,
  joinAtlasSpaceByCode,
  leaveAtlasSpace,
  removeSpaceMember,
  requestAiRecommendations,
  updateSpaceAiConsent,
} from "../../services/api";
import { SPACE_MAX_MEMBERS, SPACE_TYPE_MAP } from "../../services/config";

declare const Page: any;
declare const getApp: any;
declare const wx: any;

const ROLE_MAP: Record<string, string> = {
  owner: "创建者",
  admin: "管理员",
  member: "成员",
};

Page({
  data: {
    spaceId: "",
    pendingInviteCode: "",
    invitedSpaceName: "",
    joinRelation: "伴侣",
    needJoinByInvite: false,

    loading: true,
    errorMsg: "",

    space: null as any,
    spaceTypeLabel: "共同清单",
    maxMembers: 2,
    isFull: false,
    remainSlots: 1,
    myRole: "member",
    myAiConsent: false,
    canManageMembers: false,

    members: [] as any[],
    wishCount: 0,
    expCount: 0,

    aiLoading: false,
    aiPrivacyAudit: "",
    coRecs: [] as any[],
  },

  async onLoad(options: any) {
    const id = options?.id || "";
    const inviteCode = options?.inviteCode || "";
    const spaceName = options?.spaceName
      ? decodeURIComponent(options.spaceName)
      : "";
    this.setData({
      spaceId: id,
      pendingInviteCode: inviteCode,
      invitedSpaceName: spaceName,
    });
  },

  async onShow() {
    if (this.data.spaceId) {
      await this.loadSpace();
    } else if (this.data.pendingInviteCode) {
      this.setData({ loading: false, needJoinByInvite: true });
    } else {
      this.setData({ loading: false, errorMsg: "缺少共同清单标识" });
    }
  },

  async onPullDownRefresh() {
    if (this.data.spaceId) {
      await this.loadSpace();
    }
    wx.stopPullDownRefresh();
  },

  /** 微信原生转发卡片邀请共同编辑 */
  onShareAppMessage() {
    const sp = this.data.space;
    if (!sp) {
      return {
        title: "Life Atlas｜人生图鉴 · 一起共同编辑清单与回忆",
        path: "/pages/home/home",
      };
    }
    return {
      title: `邀请你共同编辑《${sp.name}》· 一起种下愿望与回忆`,
      path: `/pages/space-detail/space-detail?id=${sp.id}&inviteCode=${sp.invite_code}&spaceName=${encodeURIComponent(
        sp.name
      )}`,
    };
  },

  async loadSpace() {
    this.setData({ loading: true, errorMsg: "", needJoinByInvite: false });
    try {
      await ensureSession();
      const res = await fetchSpaceDetail(this.data.spaceId);
      const sp = res.space;

      const members = (res.members || []).map((m: any) => ({
        ...m,
        initial: (m.nickname || "友").slice(0, 1),
        roleLabel: ROLE_MAP[m.role] || "成员",
      }));
      const maxMembers =
        Number(sp.max_members) || SPACE_MAX_MEMBERS[sp.space_type] || 6;

      this.setData({
        space: sp,
        spaceTypeLabel: SPACE_TYPE_MAP[sp.space_type] || "共同清单",
        maxMembers,
        isFull: members.length >= maxMembers,
        remainSlots: Math.max(0, maxMembers - members.length),
        myRole: res.myRole,
        myAiConsent: Boolean(res.myAiConsent),
        canManageMembers: res.myRole === "owner" || res.myRole === "admin",
        members,
        wishCount: (res.wishes || []).length,
        expCount: (res.experiences || []).length,
      });
      wx.setNavigationBarTitle({ title: sp.name || "成员与设置" });
    } catch (err: any) {
      if (err?.code === "AUTH_REQUIRED") return;
      if (this.data.pendingInviteCode) {
        this.setData({ needJoinByInvite: true });
      } else {
        this.setData({ errorMsg: err?.message || "无法读取共同清单" });
      }
    } finally {
      this.setData({ loading: false });
    }
  },

  onJoinRelationInput(e: any) {
    this.setData({ joinRelation: e.detail.value });
  },

  async confirmAcceptInvite() {
    try {
      await ensureSession();
      const res = await joinAtlasSpaceByCode(
        this.data.pendingInviteCode,
        this.data.joinRelation.trim() || "成员"
      );
      this.setData({
        spaceId: res.spaceId,
        needJoinByInvite: false,
      });
      wx.showToast({ title: `已加入《${res.spaceName}》`, icon: "success" });
      await this.loadSpace();
    } catch (err: any) {
      wx.showToast({ title: err?.message || "加入失败", icon: "none" });
    }
  },

  copyInviteCode() {
    const code = this.data.space?.invite_code || "";
    if (!code) return;
    wx.setClipboardData({
      data: code,
      success() {
        wx.showToast({ title: `邀请码 ${code} 已复制`, icon: "success" });
      },
    });
  },

  goOurAtlas() {
    const app = getApp();
    if (app?.globalData) app.globalData.targetAtlasTab = "our";
    wx.switchTab({ url: "/pages/atlas/atlas" });
  },

  goBack() {
    wx.navigateBack({ delta: 1 });
  },

  async onToggleSpaceAiConsent(e: any) {
    const next = Boolean(e.detail.value);
    try {
      await updateSpaceAiConsent(this.data.spaceId, next);
      this.setData({ myAiConsent: next });
      wx.showToast({
        title: next ? "已授权公开兴趣参与共同推荐" : "已撤回共同推荐授权",
        icon: "none",
      });
      await this.loadSpace();
    } catch (err: any) {
      wx.showToast({ title: err?.message || "更新失败", icon: "none" });
    }
  },

  async generateCoRecommendations() {
    this.setData({ aiLoading: true });
    try {
      const res = await requestAiRecommendations({
        targetType: "space",
        spaceId: this.data.spaceId,
      });
      this.setData({
        aiPrivacyAudit: res.privacyAudit || "",
        coRecs: res.recommendations || [],
      });
    } catch (err: any) {
      wx.showToast({ title: err?.message || "推荐生成失败", icon: "none" });
    } finally {
      this.setData({ aiLoading: false });
    }
  },

  async adoptRecToSharedWish(e: any) {
    const { title, reason, expid } = e.currentTarget.dataset;
    try {
      await createSharedWish(this.data.spaceId, {
        sourceExperienceId: expid || null,
        title,
        description: reason,
        status: "讨论中",
      });
      wx.showToast({ title: "已加入共同清单", icon: "success" });
      await this.loadSpace();
    } catch (err: any) {
      wx.showToast({ title: err?.message || "添加失败", icon: "none" });
    }
  },

  onRemoveMember(e: any) {
    const { uid, name } = e.currentTarget.dataset;
    wx.showModal({
      title: `移除成员「${name || "该成员"}」？`,
      content: "移除后对方将不再访问本共同清单，但对方自己的个人图鉴完全不受影响。",
      confirmColor: "#9E3B33",
      success: async (res: any) => {
        if (!res.confirm) return;
        try {
          await removeSpaceMember(this.data.spaceId, uid);
          wx.showToast({ title: "已移除该成员", icon: "success" });
          await this.loadSpace();
        } catch (err: any) {
          wx.showToast({ title: err?.message || "移除失败", icon: "none" });
        }
      },
    });
  },

  onLeaveSpace() {
    wx.showModal({
      title: "确认退出此共同清单？",
      content: "退出后你将无法继续查看本清单，但你的个人图鉴与个人档案丝毫不受影响。",
      confirmColor: "#9E3B33",
      success: async (res: any) => {
        if (!res.confirm) return;
        try {
          await leaveAtlasSpace(this.data.spaceId);
          wx.showToast({ title: "已退出共同清单", icon: "success" });
          setTimeout(() => wx.navigateBack({ delta: 1 }), 450);
        } catch (err: any) {
          wx.showModal({
            title: "无法退出",
            content: err?.message || "操作未完成",
            showCancel: false,
          });
        }
      },
    });
  },

  onDeleteSpace() {
    wx.showModal({
      title: "永久删除整个共同清单？",
      content: `即将删除《${this.data.space?.name}》及其中的共同愿望与共同经历（成员各自私密的个人图鉴不受影响）。此操作不可撤销！`,
      confirmText: "确认删除",
      confirmColor: "#9E3B33",
      success: async (res: any) => {
        if (!res.confirm) return;
        try {
          await deleteAtlasSpace(this.data.spaceId);
          wx.showToast({ title: "共同清单已删除", icon: "success" });
          setTimeout(() => wx.navigateBack({ delta: 1 }), 450);
        } catch (err: any) {
          wx.showToast({ title: err?.message || "删除失败", icon: "none" });
        }
      },
    });
  },
});
