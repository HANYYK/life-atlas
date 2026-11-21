"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const api_1 = require("../../services/api");
const REC_TYPE_META = {
    interest_extension: { label: "兴趣延伸", badge: "badge-moss" },
    unknown_discovery: { label: "未知探索", badge: "badge-slate" },
    practical_action: { label: "现实行动", badge: "badge-gold" },
    co_exploration: { label: "共同探索", badge: "badge-slate" },
};
Page({
    data: {
        activeTab: "recommend",
        timeHint: "",
        budgetHint: "",
        loadingRecs: false,
        recommendations: [],
        interview: {
            currentStage: "",
            curiosity: "",
            idealWeekend: "",
            budgetOrTime: "",
        },
        submittingInterview: false,
        interviewResult: null,
        loadingReview: false,
        review: null,
    },
    async onLoad() {
        await this.runRecommendations();
    },
    switchTab(e) {
        const tab = e.currentTarget.dataset.tab;
        this.setData({ activeTab: tab });
        if (tab === "review" && !this.data.review) {
            this.runLifeReview();
        }
    },
    onTimeInput(e) {
        this.setData({ timeHint: e.detail.value });
    },
    onBudgetInput(e) {
        this.setData({ budgetHint: e.detail.value });
    },
    async runRecommendations() {
        this.setData({ loadingRecs: true });
        try {
            await (0, api_1.ensureSession)();
            const res = await (0, api_1.requestAiRecommendations)({
                targetType: "personal",
                timeHint: this.data.timeHint,
                budgetHint: this.data.budgetHint,
            });
            const recs = (res.recommendations || []).map((r) => {
                const meta = REC_TYPE_META[r.rec_type] || {
                    label: "探索建议",
                    badge: "badge-moss",
                };
                return {
                    ...r,
                    typeLabel: meta.label,
                    badgeClass: meta.badge,
                    collected: false,
                };
            });
            this.setData({
                recommendations: recs,
            });
        }
        catch (err) {
            wx.showToast({ title: err?.message || "获取推荐失败", icon: "none" });
        }
        finally {
            this.setData({ loadingRecs: false });
        }
    },
    async collectRecToMyList(e) {
        const idx = Number(e.currentTarget.dataset.idx);
        const rec = this.data.recommendations[idx];
        if (!rec || rec.collected)
            return;
        try {
            await (0, api_1.createPersonalWish)({
                sourceExperienceId: rec.experience_id || null,
                title: rec.title,
                description: rec.reason,
                whyWantToDo: `来自 AI 探索推荐（${rec.typeLabel}）`,
                status: "saved",
            });
            await (0, api_1.submitAiFeedback)(rec.id, "saved").catch(() => { });
            this.setData({ [`recommendations[${idx}].collected`]: true });
            wx.showToast({ title: "已收入 My Atlas 清单", icon: "success" });
        }
        catch (err) {
            wx.showToast({ title: err?.message || "收藏失败", icon: "none" });
        }
    },
    async sendFeedback(e) {
        const { id, type } = e.currentTarget.dataset;
        try {
            await (0, api_1.submitAiFeedback)(id, type);
            wx.showToast({
                title: type === "interested" ? "已记住你的兴趣倾向" : "已记录，后续将减少此类推荐",
                icon: "none",
            });
        }
        catch (err) {
            wx.showToast({ title: err?.message || "反馈失败", icon: "none" });
        }
    },
    onInterviewInput(e) {
        const field = e.currentTarget.dataset.field;
        this.setData({ [`interview.${field}`]: e.detail.value });
    },
    async submitInterview() {
        const ans = this.data.interview;
        if (!ans.currentStage.trim() &&
            !ans.curiosity.trim() &&
            !ans.idealWeekend.trim() &&
            !ans.budgetOrTime.trim()) {
            wx.showToast({ title: "请至少填写其中一道问题", icon: "none" });
            return;
        }
        this.setData({ submittingInterview: true });
        try {
            await (0, api_1.ensureSession)();
            const res = await (0, api_1.submitAiInterview)(ans);
            this.setData({
                interviewResult: {
                    ...res,
                    notice: "你的回答与温和观察已保存，随时可在「我的 → 个人生命模型」编辑或删除。",
                },
            });
            wx.showToast({ title: "已写入个人生命模型", icon: "success" });
        }
        catch (err) {
            wx.showToast({ title: err?.message || "访谈提交失败", icon: "none" });
        }
        finally {
            this.setData({ submittingInterview: false });
        }
    },
    goMePage() {
        wx.switchTab({ url: "/pages/me/me" });
    },
    async runLifeReview() {
        this.setData({ loadingReview: true });
        try {
            await (0, api_1.ensureSession)();
            const res = await (0, api_1.requestAiLifeReview)();
            this.setData({
                review: res.review || null,
            });
        }
        catch (err) {
            wx.showToast({ title: err?.message || "回顾生成失败", icon: "none" });
        }
        finally {
            this.setData({ loadingReview: false });
        }
    },
});
