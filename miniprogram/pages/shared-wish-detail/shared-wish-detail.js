"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const api_1 = require("../../services/api");
const config_1 = require("../../services/config");
const VOTE_LABEL_MAP = {
    interested: "♥ 也心动了",
    approve: "✦ 约定成行",
    suggest_change: "✎ 想聊聊细节",
};
function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
Page({
    data: {
        wishId: "",
        loading: true,
        errorMsg: "",
        wish: null,
        statuses: config_1.SHARED_WISH_STATUSES,
        familyTypes: config_1.FAMILY_EXPERIENCE_TYPES,
        votes: [],
        comments: [],
        planNotes: "",
        commentType: "comment",
        commentText: "",
        showAchieveModal: false,
        showEditModal: false,
        editForm: {
            title: "",
            description: "",
            targetTime: "",
            budget: "",
        },
        expForm: {
            experienceType: "shared_event",
            occurredAt: todayStr(),
            location: "",
            summary: "",
            myReflection: "",
        },
        // 方案 C：共同愿望详情页 0.8 秒蓄力盖章台 + 归档后轻补录感受
        sealPressing: false,
        sealDeg: 0,
        sealPercent: 0,
        sealStamped: false,
        sealStampDate: "",
        showPostSealSheet: false,
        sealedExpId: "",
        sealedArchiveNo: "",
        postSealReflection: "",
        postSealMood: "",
        savingPostSeal: false,
    },
    async onLoad(options) {
        const id = options?.id || "";
        this.setData({ wishId: id });
        if (!id) {
            this.setData({ loading: false, errorMsg: "缺少共同愿望 ID" });
            return;
        }
        await this.loadDetail();
    },
    async onPullDownRefresh() {
        if (this.data.wishId) {
            await this.loadDetail();
        }
        wx.stopPullDownRefresh();
    },
    async loadDetail() {
        this.setData({ loading: true, errorMsg: "" });
        try {
            await (0, api_1.ensureSession)();
            const res = await (0, api_1.fetchSharedWishDetail)(this.data.wishId);
            const w = res.wish;
            const votes = (w.votes || []).map((v) => ({
                ...v,
                voteLabel: VOTE_LABEL_MAP[v.vote_type] || v.vote_type,
            }));
            const comments = (w.comments || []).map((c) => ({
                ...c,
                shortTime: (c.created_at || "").slice(5, 16).replace("T", " "),
            }));
            this.setData({
                wish: w,
                votes,
                comments,
                planNotes: w.plan_notes || "",
            });
        }
        catch (err) {
            this.setData({ errorMsg: err?.message || "加载失败" });
        }
        finally {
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
    /** 方案 C：共同愿望长按 0.8 秒蓄力盖章，转入共同经历 */
    onSealTouchStart(e) {
        if (this._sealInFlight || this.data.sealStamped || !this.data.wish)
            return;
        if (this.data.wish.status === "已经实现") {
            wx.showToast({ title: "已盖章封存，可点左侧再补写一份共同经历", icon: "none" });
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
    onSealTouchMove(e) {
        if (!this.data.sealPressing || !e.touches || !e.touches.length)
            return;
        const dx = Math.abs(e.touches[0].clientX - this._sealTouchX);
        const dy = Math.abs(e.touches[0].clientY - this._sealTouchY);
        if (dx > 20 || dy > 20) {
            this._sealCancelledByScroll = true;
            this.cancelDetailSeal(false);
        }
    },
    onSealTouchEnd() {
        if (!this.data.sealPressing)
            return;
        const elapsed = Date.now() - (this._sealStartAt || 0);
        this.cancelDetailSeal(!this._sealCancelledByScroll && elapsed < 760);
    },
    onSealTouchCancel() {
        this.cancelDetailSeal(false);
    },
    cancelDetailSeal(showHint) {
        if (this._sealTimer) {
            clearInterval(this._sealTimer);
            this._sealTimer = null;
        }
        if (this.data.sealPressing) {
            this.setData({ sealPressing: false, sealDeg: 0, sealPercent: 0 });
        }
        if (showHint) {
            wx.showToast({ title: "按住印章满 0.8 秒，即可盖章转入共同经历", icon: "none" });
        }
    },
    async completeDetailSeal() {
        if (this._sealInFlight || !this.data.wish)
            return;
        this._sealInFlight = true;
        const w = this.data.wish;
        const today = todayStr();
        this.setData({
            sealPressing: false,
            sealDeg: 360,
            sealPercent: 100,
            sealStamped: true,
            sealStampDate: today.replace(/-/g, "."),
        });
        try {
            const defaultSummary = (w.description || "").trim() ||
                (this.data.planNotes || "").trim() ||
                `在 ${today} 一起实现了这份共同愿望，盖章留存进我们的共同图鉴。`;
            const res = await (0, api_1.createSharedExperience)(w.space_id, {
                linkedSharedWishId: this.data.wishId,
                title: w.title,
                experienceType: "shared_event",
                occurredAt: today,
                location: "",
                summary: defaultSummary,
                myReflection: "",
                mediaUrls: w.cover_image ? [w.cover_image] : [],
            });
            this.setData({
                "wish.status": "已经实现",
                sealedExpId: res.id || "",
                sealedArchiveNo: res.archiveNo || "",
                postSealReflection: "",
                postSealMood: "",
            });
            setTimeout(() => {
                this.setData({ showPostSealSheet: true });
                this._sealInFlight = false;
            }, 650);
        }
        catch (err) {
            this._sealInFlight = false;
            this.setData({ sealStamped: false, sealDeg: 0, sealPercent: 0 });
            wx.showToast({ title: err?.message || "封存失败，请重试", icon: "none" });
        }
    },
    onPostSealReflectionInput(e) {
        this.setData({ postSealReflection: e.detail.value });
    },
    onPostSealMoodInput(e) {
        this.setData({ postSealMood: e.detail.value });
    },
    async savePostSealAndView() {
        const expId = this.data.sealedExpId;
        if (!expId) {
            this.setData({ showPostSealSheet: false });
            return;
        }
        const refl = (this.data.postSealReflection || "").trim();
        const mood = (this.data.postSealMood || "").trim();
        if (refl) {
            this.setData({ savingPostSeal: true });
            try {
                await (0, api_1.saveSharedExperienceReflection)(expId, refl, mood);
            }
            catch {
                // 即使补充失败，共同经历也已安全入档
            }
            finally {
                this.setData({ savingPostSeal: false });
            }
        }
        this.setData({ showPostSealSheet: false });
        wx.navigateTo({
            url: `/pages/memory-detail/memory-detail?id=${expId}&kind=shared&spaceId=${this.data.wish.space_id}&justSealed=1`,
        });
    },
    closePostSealSheet() {
        this.setData({ showPostSealSheet: false });
    },
    goBack() {
        wx.navigateBack({ delta: 1 });
    },
    async onChangeStatus(e) {
        const status = e.currentTarget.dataset.status;
        if (!this.data.wish || this.data.wish.status === status)
            return;
        try {
            await (0, api_1.updateSharedWish)(this.data.wishId, { status });
            this.setData({ "wish.status": status });
            if (status === "已经实现") {
                wx.showModal({
                    title: "已标记为「已经实现」",
                    content: "要现在封存为共同经历，让大家各自写下回忆吗？",
                    confirmText: "立即封存",
                    cancelText: "稍后再写",
                    success: (res) => {
                        if (res.confirm)
                            this.openAchieveModal();
                    },
                });
            }
            else {
                wx.showToast({ title: `进展已更新：${status}`, icon: "none" });
            }
        }
        catch (err) {
            wx.showToast({ title: err?.message || "状态更新失败", icon: "none" });
        }
    },
    async onVote(e) {
        const voteType = e.currentTarget.dataset.vote;
        try {
            await (0, api_1.voteSharedWish)(this.data.wishId, voteType);
            wx.showToast({ title: `已表态：${VOTE_LABEL_MAP[voteType]}`, icon: "success" });
            await this.loadDetail();
        }
        catch (err) {
            wx.showToast({ title: err?.message || "投票失败", icon: "none" });
        }
    },
    onPlanNotesInput(e) {
        this.setData({ planNotes: e.detail.value });
    },
    async savePlanNotes() {
        try {
            await (0, api_1.updateSharedWish)(this.data.wishId, { planNotes: this.data.planNotes });
            wx.showToast({ title: "共同计划已保存", icon: "success" });
        }
        catch (err) {
            wx.showToast({ title: err?.message || "保存失败", icon: "none" });
        }
    },
    onSelectCommentType(e) {
        this.setData({ commentType: e.currentTarget.dataset.type });
    },
    onCommentInput(e) {
        this.setData({ commentText: e.detail.value });
    },
    async submitComment() {
        const content = this.data.commentText.trim();
        if (!content) {
            wx.showToast({ title: "请输入备注内容", icon: "none" });
            return;
        }
        try {
            await (0, api_1.commentSharedWish)(this.data.wishId, content, this.data.commentType);
            this.setData({ commentText: "" });
            wx.showToast({ title: "已添加备注", icon: "success" });
            await this.loadDetail();
        }
        catch (err) {
            wx.showToast({ title: err?.message || "添加失败", icon: "none" });
        }
    },
    openEditModal() {
        const w = this.data.wish;
        if (!w)
            return;
        this.setData({
            showEditModal: true,
            editForm: {
                title: w.title || "",
                description: w.description || "",
                targetTime: w.target_time || "",
                budget: w.budget || "",
            },
        });
    },
    onEditInput(e) {
        this.setData({ [`editForm.${e.currentTarget.dataset.field}`]: e.detail.value });
    },
    async submitEditWish() {
        const f = this.data.editForm;
        if (!f.title.trim()) {
            wx.showToast({ title: "愿望标题不能为空", icon: "none" });
            return;
        }
        try {
            await (0, api_1.updateSharedWish)(this.data.wishId, {
                title: f.title.trim(),
                description: f.description.trim(),
                targetTime: f.targetTime.trim(),
                budget: f.budget.trim(),
            });
            this.closeModal();
            wx.showToast({ title: "已保存修改", icon: "success" });
            await this.loadDetail();
        }
        catch (err) {
            wx.showToast({ title: err?.message || "保存失败", icon: "none" });
        }
    },
    openAchieveModal() {
        this.setData({
            showAchieveModal: true,
            expForm: {
                experienceType: "shared_event",
                occurredAt: todayStr(),
                location: "",
                summary: "",
                myReflection: "",
            },
        });
    },
    closeModal() {
        this.setData({ showAchieveModal: false, showEditModal: false });
    },
    noop() { },
    onSelectExpType(e) {
        this.setData({ "expForm.experienceType": e.currentTarget.dataset.type });
    },
    onExpDateChange(e) {
        this.setData({ "expForm.occurredAt": e.detail.value });
    },
    onExpInput(e) {
        this.setData({ [`expForm.${e.currentTarget.dataset.field}`]: e.detail.value });
    },
    async submitAchieveExp() {
        const f = this.data.expForm;
        if (!f.summary.trim()) {
            wx.showToast({ title: "请填写共同事件经过", icon: "none" });
            return;
        }
        try {
            const res = await (0, api_1.createSharedExperience)(this.data.wish.space_id, {
                linkedSharedWishId: this.data.wishId,
                title: this.data.wish.title,
                experienceType: f.experienceType,
                occurredAt: f.occurredAt,
                location: f.location.trim(),
                summary: f.summary.trim(),
                myReflection: f.myReflection.trim(),
            });
            this.closeModal();
            wx.showToast({ title: `已盖章封存 ${res.archiveNo}`, icon: "success" });
            await this.loadDetail();
            wx.navigateTo({
                url: `/pages/memory-detail/memory-detail?id=${res.id}&kind=shared&spaceId=${this.data.wish.space_id}&justSealed=1`,
            });
        }
        catch (err) {
            wx.showToast({ title: err?.message || "封存失败", icon: "none" });
        }
    },
    onDeleteSharedWish() {
        wx.showModal({
            title: "删除这条共同愿望？",
            content: "仅发起人、图鉴创建者或管理员可以删除这条共同愿望。",
            confirmColor: "#9E3B33",
            success: async (res) => {
                if (!res.confirm)
                    return;
                try {
                    await (0, api_1.deleteSharedWish)(this.data.wishId);
                    wx.showToast({ title: "已删除共同愿望", icon: "success" });
                    setTimeout(() => wx.navigateBack({ delta: 1 }), 450);
                }
                catch (err) {
                    wx.showModal({
                        title: "暂无删除权限",
                        content: err?.message || "无权删除此共同愿望",
                        showCancel: false,
                    });
                }
            },
        });
    },
});
