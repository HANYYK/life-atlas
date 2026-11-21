import {
  createPersonalMemory,
  createSharedWish,
  deletePersonalWish,
  ensureSession,
  fetchMySpaces,
  fetchPersonalWishDetail,
  updatePersonalMemory,
  updatePersonalWish,
  uploadImageFile,
} from "../../services/api";
import {
  CATEGORY_NAME_MAP,
  PERSONAL_STATUS_LABEL,
  PERSONAL_WISH_STATUSES,
} from "../../services/config";

declare const Page: any;
declare const getApp: any;
declare const wx: any;

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

Page({
  data: {
    wishId: "",
    loading: true,
    errorMsg: "",
    saving: false,
    uploading: false,
    wish: null as any,
    categoryLabel: "",
    statusLabel: "",
    statuses: PERSONAL_WISH_STATUSES,
    preparations: [] as { id: string; text: string; done: boolean }[],
    newPrepText: "",
    spaces: [] as any[],

    editForm: {
      title: "",
      description: "",
      whyWantToDo: "",
      expectedExperience: "",
      targetTime: "",
      budget: "",
      nextAction: "",
      personalNotes: "",
    },

    showCompleteModal: false,
    showShareModal: false,
    memForm: {
      occurredAt: todayStr(),
      location: "",
      story: "",
      feelings: "",
      photos: [] as string[],
    },

    // 方案 C：详情页 0.8 秒长按蓄力盖章台 + 归档后轻补录
    sealPressing: false,
    sealDeg: 0,
    sealPercent: 0,
    sealStamped: false,
    sealStampDate: "",
    showPostSealSheet: false,
    sealedMemoryId: "",
    sealedArchiveNo: "",
    postSealFeelings: "",
    postSealPhotos: [] as string[],
    savingPostSeal: false,
  },

  async onLoad(options: any) {
    const id = options?.id || "";
    this.setData({ wishId: id });
    if (!id) {
      this.setData({ loading: false, errorMsg: "缺少愿望编号" });
      return;
    }
    await this.loadDetail();
  },

  async loadDetail() {
    this.setData({ loading: true, errorMsg: "" });
    try {
      await ensureSession();
      const [wRes, sRes] = await Promise.all([
        fetchPersonalWishDetail(this.data.wishId),
        fetchMySpaces(),
      ]);
      const w = wRes.wish;
      this.setData({
        wish: w,
        spaces: sRes.spaces || [],
        categoryLabel: CATEGORY_NAME_MAP[w.category_key] || "生活体验",
        statusLabel: PERSONAL_STATUS_LABEL[w.status] || w.status,
        preparations: Array.isArray(w.preparations) ? w.preparations : [],
        editForm: {
          title: w.title || "",
          description: w.description || "",
          whyWantToDo: w.why_want_to_do || "",
          expectedExperience: w.expected_experience || "",
          targetTime: w.target_time || "",
          budget: w.budget || "",
          nextAction: w.next_action || "",
          personalNotes: w.personal_notes || "",
        },
      });
    } catch (err: any) {
      this.setData({ errorMsg: err?.message || "读取失败或无权访问" });
    } finally {
      this.setData({ loading: false });
    }
  },

  onHide() {
    this.clearSealTimer();
  },

  onUnload() {
    this.clearSealTimer();
  },

  clearSealTimer() {
    if (this._sealTimer) {
      clearInterval(this._sealTimer);
      this._sealTimer = null;
    }
    if (this.data.sealPressing) {
      this.setData({ sealPressing: false, sealDeg: 0, sealPercent: 0 });
    }
  },

  /** 方案 C：长按 0.8 秒蓄力盖章，压印归档进经历 */
  onSealTouchStart(e: any) {
    if (this._sealInFlight || this.data.sealStamped || !this.data.wish) return;
    if (this.data.wish.status === "experienced") {
      wx.showToast({ title: "已盖章归档，可点左侧再补写一份经历", icon: "none" });
      return;
    }
    if (this._sealTimer) {
      clearInterval(this._sealTimer);
      this._sealTimer = null;
    }
    const t = e.touches && e.touches[0];
    this._sealStartAt = Date.now();
    this._sealTouchX = t ? t.clientX : 0;
    this._sealTouchY = t ? t.clientY : 0;
    this._sealCancelledByScroll = false;

    this.setData({ sealPressing: true, sealDeg: 10, sealPercent: 3 });

    const HOLD_MS = 800;
    this._sealTimer = setInterval(() => {
      const elapsed = Date.now() - this._sealStartAt;
      const pct = Math.min(100, Math.round((elapsed / HOLD_MS) * 100));
      const deg = Math.min(360, Math.round((elapsed / HOLD_MS) * 360));
      this.setData({ sealDeg: deg, sealPercent: pct });
      if (elapsed >= HOLD_MS) {
        clearInterval(this._sealTimer);
        this._sealTimer = null;
        this.completeDetailSeal();
      }
    }, 20);
  },

  onSealTouchMove(e: any) {
    if (!this.data.sealPressing || !e.touches || !e.touches.length) return;
    const dx = Math.abs(e.touches[0].clientX - this._sealTouchX);
    const dy = Math.abs(e.touches[0].clientY - this._sealTouchY);
    if (dx > 20 || dy > 20) {
      this._sealCancelledByScroll = true;
      this.cancelDetailSeal(false);
    }
  },

  onSealTouchEnd() {
    if (!this.data.sealPressing) return;
    const elapsed = Date.now() - (this._sealStartAt || 0);
    this.cancelDetailSeal(!this._sealCancelledByScroll && elapsed < 760);
  },

  onSealTouchCancel() {
    this.cancelDetailSeal(false);
  },

  cancelDetailSeal(showHint: boolean) {
    if (this._sealTimer) {
      clearInterval(this._sealTimer);
      this._sealTimer = null;
    }
    if (this.data.sealPressing) {
      this.setData({ sealPressing: false, sealDeg: 0, sealPercent: 0 });
    }
    if (showHint) {
      wx.showToast({ title: "按住印章满 0.8 秒，即可盖章转入经历", icon: "none" });
    }
  },

  async completeDetailSeal() {
    if (this._sealInFlight || !this.data.wish) return;
    this._sealInFlight = true;
    const w = this.data.wish;
    const today = todayStr();

    // 落墨盖章 + 暖金微光扫过
    this.setData({
      sealPressing: false,
      sealDeg: 360,
      sealPercent: 100,
      sealStamped: true,
      sealStampDate: today.replace(/-/g, "."),
    });

    try {
      const defaultStory =
        (this.data.editForm.whyWantToDo || "").trim() ||
        (this.data.editForm.description || "").trim() ||
        `在 ${today} 亲手实现了这份愿望，盖章封存进我的人生图鉴。`;
      const res = await createPersonalMemory({
        linkedWishId: this.data.wishId,
        title: (this.data.editForm.title || w.title || "").trim(),
        categoryKey: w.category_key || "experience-life",
        occurredAt: today,
        location: "",
        story: defaultStory,
        feelings: "",
        photos: w.cover_image ? [w.cover_image] : [],
        markWishExperienced: true,
      });

      this.setData({
        "wish.status": "experienced",
        statusLabel: PERSONAL_STATUS_LABEL.experienced || "已经历",
        sealedMemoryId: res.id || "",
        sealedArchiveNo: res.archiveNo || "",
        postSealFeelings: "",
        postSealPhotos: [],
      });

      // 留出 650ms 欣赏印章落墨与微光，再弹出可选轻补录卡
      setTimeout(() => {
        this.setData({ showPostSealSheet: true });
        this._sealInFlight = false;
      }, 650);
    } catch (err: any) {
      this._sealInFlight = false;
      this.setData({ sealStamped: false, sealDeg: 0, sealPercent: 0 });
      wx.showToast({ title: err?.message || "归档失败，请重试", icon: "none" });
    }
  },

  onPostSealFeelingsInput(e: any) {
    this.setData({ postSealFeelings: e.detail.value });
  },

  choosePostSealPhoto() {
    wx.chooseMedia({
      count: 3,
      mediaType: ["image"],
      sourceType: ["album", "camera"],
      success: async (res: any) => {
        const files = res.tempFiles || [];
        if (!files.length) return;
        this.setData({ uploading: true });
        try {
          const urls = [...this.data.postSealPhotos];
          for (const f of files) {
            urls.push(await uploadImageFile(f.tempFilePath));
          }
          this.setData({ postSealPhotos: urls });
        } catch (err: any) {
          wx.showToast({ title: err?.message || "上传失败", icon: "none" });
        } finally {
          this.setData({ uploading: false });
        }
      },
    });
  },

  async savePostSealAndView() {
    const memId = this.data.sealedMemoryId;
    if (!memId) {
      this.setData({ showPostSealSheet: false });
      return;
    }
    const feelings = (this.data.postSealFeelings || "").trim();
    const extraPhotos = this.data.postSealPhotos || [];
    if (feelings || extraPhotos.length > 0) {
      this.setData({ savingPostSeal: true });
      try {
        const payload: Record<string, any> = {};
        if (feelings) payload.feelings = feelings;
        if (extraPhotos.length > 0) {
          const existingCover = this.data.wish?.cover_image
            ? [this.data.wish.cover_image]
            : [];
          payload.photos = [...extraPhotos, ...existingCover];
        }
        await updatePersonalMemory(memId, payload);
      } catch {
        // 即使补充失败，主经历也已安全入档
      } finally {
        this.setData({ savingPostSeal: false });
      }
    }
    this.setData({ showPostSealSheet: false });
    wx.navigateTo({
      url: `/pages/memory-detail/memory-detail?id=${memId}&kind=personal&justSealed=1`,
    });
  },

  closePostSealSheet() {
    this.setData({ showPostSealSheet: false });
  },

  goBack() {
    wx.navigateBack({ delta: 1 });
  },

  async onChangeStatus(e: any) {
    const status = e.currentTarget.dataset.status;
    if (!this.data.wish || this.data.wish.status === status) return;
    try {
      await updatePersonalWish(this.data.wishId, { status });
      this.setData({
        "wish.status": status,
        statusLabel: PERSONAL_STATUS_LABEL[status] || status,
      });
      if (status === "experienced") {
        wx.showModal({
          title: "已标记为「已经历」",
          content: "要现在写下这段经历并添加照片，封存到你的人生档案吗？",
          confirmText: "立即记录",
          cancelText: "稍后再写",
          success: (res: any) => {
            if (res.confirm) this.openCompleteModal();
          },
        });
      } else {
        wx.showToast({ title: `已改为「${PERSONAL_STATUS_LABEL[status]}」`, icon: "none" });
      }
    } catch (err: any) {
      wx.showToast({ title: err?.message || "更新状态失败", icon: "none" });
    }
  },

  onEditInput(e: any) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [`editForm.${field}`]: e.detail.value });
  },

  async saveDetails() {
    if (!this.data.editForm.title.trim()) {
      wx.showToast({ title: "愿望标题不能为空", icon: "none" });
      return;
    }
    this.setData({ saving: true });
    try {
      const payload = {
        ...this.data.editForm,
        title: this.data.editForm.title.trim(),
      };
      await updatePersonalWish(this.data.wishId, payload);
      this.setData({
        "wish.title": payload.title,
        "wish.description": payload.description,
      });
      wx.showToast({ title: "已保存修改", icon: "success" });
    } catch (err: any) {
      wx.showToast({ title: err?.message || "保存失败", icon: "none" });
    } finally {
      this.setData({ saving: false });
    }
  },

  onNewPrepInput(e: any) {
    this.setData({ newPrepText: e.detail.value });
  },

  async addPrep() {
    const text = this.data.newPrepText.trim();
    if (!text) return;
    const next = [
      ...this.data.preparations,
      { id: `pr_${Date.now()}`, text, done: false },
    ];
    await this.syncPreps(next);
    this.setData({ newPrepText: "" });
  },

  async togglePrep(e: any) {
    const id = e.currentTarget.dataset.id;
    const next = this.data.preparations.map((p) =>
      p.id === id ? { ...p, done: !p.done } : p
    );
    await this.syncPreps(next);
  },

  async removePrep(e: any) {
    const id = e.currentTarget.dataset.id;
    const next = this.data.preparations.filter((p) => p.id !== id);
    await this.syncPreps(next);
  },

  async syncPreps(next: { id: string; text: string; done: boolean }[]) {
    try {
      await updatePersonalWish(this.data.wishId, { preparations: next });
      this.setData({ preparations: next });
    } catch (err: any) {
      wx.showToast({ title: err?.message || "保存准备事项失败", icon: "none" });
    }
  },

  openCompleteModal() {
    this.setData({
      showCompleteModal: true,
      memForm: {
        occurredAt: todayStr(),
        location: "",
        story: "",
        feelings: "",
        photos: [],
      },
    });
  },

  openShareToSpaceModal() {
    this.setData({ showShareModal: true });
  },

  closeModals() {
    this.setData({ showCompleteModal: false, showShareModal: false });
  },

  noop() {},

  onMemDateChange(e: any) {
    this.setData({ "memForm.occurredAt": e.detail.value });
  },

  onMemInput(e: any) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [`memForm.${field}`]: e.detail.value });
  },

  chooseMemPhoto() {
    if (this.data.uploading) return;
    wx.chooseMedia({
      count: 4 - this.data.memForm.photos.length,
      mediaType: ["image"],
      sizeType: ["compressed"],
      success: async (res: any) => {
        const files = res.tempFiles || [];
        if (!files.length) return;
        this.setData({ uploading: true });
        try {
          const urls = [...this.data.memForm.photos];
          for (const f of files) {
            urls.push(await uploadImageFile(f.tempFilePath));
          }
          this.setData({ "memForm.photos": urls });
        } catch (err: any) {
          wx.showToast({ title: err?.message || "上传失败", icon: "none" });
        } finally {
          this.setData({ uploading: false });
        }
      },
    });
  },

  removeMemPhoto(e: any) {
    const idx = Number(e.currentTarget.dataset.idx);
    const next = this.data.memForm.photos.filter((_: string, i: number) => i !== idx);
    this.setData({ "memForm.photos": next });
  },

  async submitCompleteMemory() {
    const f = this.data.memForm;
    if (!f.story.trim()) {
      wx.showToast({ title: "请写下这段经历的故事", icon: "none" });
      return;
    }
    try {
      const res = await createPersonalMemory({
        linkedWishId: this.data.wishId,
        title: this.data.wish.title,
        categoryKey: this.data.wish.category_key,
        occurredAt: f.occurredAt,
        location: f.location.trim(),
        story: f.story.trim(),
        feelings: f.feelings.trim(),
        photos: f.photos,
        markWishExperienced: true,
      });
      this.closeModals();
      wx.showToast({ title: `已盖章封存 ${res.archiveNo}`, icon: "success" });
      await this.loadDetail();
      wx.navigateTo({
        url: `/pages/memory-detail/memory-detail?id=${res.id}&kind=personal&justSealed=1`,
      });
    } catch (err: any) {
      wx.showToast({ title: err?.message || "封存失败", icon: "none" });
    }
  },

  async confirmShareToSpace(e: any) {
    const { id: spaceId, name: spaceName } = e.currentTarget.dataset;
    const w = this.data.wish;
    try {
      await createSharedWish(spaceId, {
        sourceExperienceId: w.source_experience_id || null,
        title: w.title,
        description: w.description || w.why_want_to_do || "",
        coverImage: w.cover_image || "",
        targetTime: this.data.editForm.targetTime || w.target_time || "",
        budget: this.data.editForm.budget || w.budget || "",
        planNotes: this.data.editForm.nextAction || "",
        status: "讨论中",
      });
      this.closeModals();
      wx.showToast({ title: `已提议到《${spaceName}》`, icon: "success" });
    } catch (err: any) {
      wx.showToast({ title: err?.message || "分享失败", icon: "none" });
    }
  },

  goCreateSpace() {
    this.closeModals();
    const app = getApp();
    if (app?.globalData) app.globalData.targetAtlasTab = "our";
    wx.switchTab({ url: "/pages/atlas/atlas" });
  },

  onDeleteWish() {
    wx.showModal({
      title: "删除这条个人愿望？",
      content: "删除后不可恢复；如果你只是暂时不想做，也可以选择「暂时搁置」或「已不再向往」。",
      confirmColor: "#9E3B33",
      success: async (res: any) => {
        if (!res.confirm) return;
        try {
          await deletePersonalWish(this.data.wishId);
          wx.showToast({ title: "已删除", icon: "success" });
          setTimeout(() => wx.navigateBack({ delta: 1 }), 400);
        } catch (err: any) {
          wx.showToast({ title: err?.message || "删除失败", icon: "none" });
        }
      },
    });
  },
});
