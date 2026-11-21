"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const api_1 = require("../../services/api");
const config_1 = require("../../services/config");
const DIMENSION_LABEL_MAP = {
    ...config_1.LIFE_MODEL_DIMENSIONS.reduce((acc, d) => {
        acc[d.key] = d.label;
        return acc;
    }, {}),
    ai_observation: "AI 观察记录",
};
Page({
    data: {
        isLoggedIn: false,
        user: {
            username: "",
            phoneMasked: "",
            hasPassword: false,
            hasSecurityQuestion: false,
            securityQuestion: "",
            hasWechatBound: false,
            nickname: "",
            motto: "",
            bio: "",
            lifeStage: "",
            privacyPrivateByDefault: true,
            allowSharedAiRecommendation: false,
        },
        avatarInitial: "旅",
        counts: {
            personalWishes: 0,
            personalMemories: 0,
            sharedSpaces: 0,
            unreadNotifications: 0,
        },
        lifeModels: [],
        filteredLifeModels: [],
        modelFilter: "all",
        interests: [],
        mySpaces: [],
        notifications: [],
        sessions: [],
        dimensions: config_1.LIFE_MODEL_DIMENSIONS,
        interestCategories: config_1.EXPERIENCE_CATEGORIES.filter((c) => c.key !== "all"),
        showProfileModal: false,
        showPwdModal: false,
        showBindCredModal: false,
        showSecQModal: false,
        showSessionsModal: false,
        showDeleteAccountModal: false,
        showModelModal: false,
        showInterestModal: false,
        profileForm: { nickname: "", motto: "", bio: "", lifeStage: "" },
        pwdForm: { currentPassword: "", newPassword: "", confirmPassword: "" },
        bindCredForm: { username: "", password: "" },
        secQForm: { currentPassword: "", securityQuestion: "", securityAnswer: "" },
        deleteForm: { currentPassword: "", confirmText: "" },
        editingModelId: "",
        modelForm: { dimension: "preference", content: "" },
        interestForm: { categoryKey: "experience-life", tag: "", sharedForCoAi: false },
    },
    async onShow() {
        if (!(0, api_1.hasAuthSession)()) {
            this.setData({ isLoggedIn: false });
            return;
        }
        await this.loadAll();
    },
    goAuthPage() {
        (0, api_1.navigateToAuthPage)();
    },
    onFilterModels(e) {
        this.setData({ modelFilter: e.currentTarget.dataset.src });
        this.applyModelFilter();
    },
    applyModelFilter() {
        const f = this.data.modelFilter;
        const list = f === "all"
            ? this.data.lifeModels
            : this.data.lifeModels.filter((m) => m.source_type === f);
        this.setData({ filteredLifeModels: list });
    },
    async loadAll() {
        try {
            const [meRes, notifRes, spRes] = await Promise.all([
                (0, api_1.fetchMe)(),
                (0, api_1.fetchNotifications)(),
                (0, api_1.fetchMySpaces)(),
            ]);
            const u = meRes.user || {};
            const lifeModels = (meRes.lifeModels || []).map((m) => ({
                ...m,
                dimensionLabel: DIMENSION_LABEL_MAP[m.dimension] || m.dimension,
                sourceLabel: m.source_type === "ai_inferred"
                    ? "温和观察"
                    : m.source_type === "behavior"
                        ? "行为轨迹"
                        : "我的自述",
                sourceBadgeClass: m.source_type === "ai_inferred"
                    ? "badge-gold"
                    : m.source_type === "behavior"
                        ? "badge-slate"
                        : "badge-moss",
            }));
            const interests = (meRes.interests || []).map((i) => ({
                ...i,
                categoryLabel: config_1.CATEGORY_NAME_MAP[i.category_key] || "生活体验",
            }));
            const mySpaces = (spRes.spaces || []).map((s) => ({
                ...s,
                typeLabel: config_1.SPACE_TYPE_MAP[s.space_type] || "共同图鉴",
            }));
            const notifications = (notifRes.notifications || []).slice(0, 6).map((n) => ({
                ...n,
                shortTime: (n.created_at || "").slice(5, 16).replace("T", " "),
            }));
            this.setData({
                isLoggedIn: true,
                user: u,
                avatarInitial: (u.nickname || "旅").slice(0, 1),
                counts: meRes.counts || this.data.counts,
                lifeModels,
                interests,
                mySpaces,
                notifications,
            });
            this.applyModelFilter();
        }
        catch (err) {
            if (err?.code === "AUTH_REQUIRED") {
                this.setData({ isLoggedIn: false });
            }
            else {
                wx.showToast({ title: err?.message || "加载个人中心失败", icon: "none" });
            }
        }
    },
    /** 个人主体免费原生：通过 wx.login() 绑定微信一键登录 */
    onBindWechatOpenId() {
        wx.login({
            success: async (res) => {
                if (!res?.code) {
                    wx.showToast({ title: "未获取到微信凭证", icon: "none" });
                    return;
                }
                wx.showLoading({ title: "正在绑定微信..." });
                try {
                    await (0, api_1.bindWechatOpenId)(res.code);
                    wx.hideLoading();
                    wx.showToast({ title: "已绑定微信一键登录", icon: "success" });
                    await this.loadAll();
                }
                catch (err) {
                    wx.hideLoading();
                    wx.showModal({
                        title: "微信绑定说明",
                        content: err?.message || "绑定失败",
                        showCancel: false,
                    });
                }
            },
            fail() {
                wx.showToast({ title: "未能唤起微信授权，请稍后重试", icon: "none" });
            },
        });
    },
    openBindCredModal() {
        this.setData({
            showBindCredModal: true,
            bindCredForm: { username: "", password: "" },
        });
    },
    onBindCredInput(e) {
        this.setData({ [`bindCredForm.${e.currentTarget.dataset.field}`]: e.detail.value });
    },
    async submitBindCred() {
        const f = this.data.bindCredForm;
        if (!f.username.trim() || f.password.length < 8) {
            wx.showToast({ title: "请输入手机号/账号和至少 8 位密码", icon: "none" });
            return;
        }
        try {
            await (0, api_1.bindAccountCredentials)(f.username.trim(), f.password);
            this.closeModals();
            wx.showToast({ title: "绑定成功，网页版可互通登录", icon: "success" });
            await this.loadAll();
        }
        catch (err) {
            wx.showToast({ title: err?.message || "绑定失败", icon: "none" });
        }
    },
    openPwdModal() {
        this.setData({
            showPwdModal: true,
            pwdForm: { currentPassword: "", newPassword: "", confirmPassword: "" },
        });
    },
    onPwdInput(e) {
        this.setData({ [`pwdForm.${e.currentTarget.dataset.field}`]: e.detail.value });
    },
    async submitChangePassword() {
        const f = this.data.pwdForm;
        if (this.data.user.hasPassword && !f.currentPassword) {
            wx.showToast({ title: "请输入当前原密码", icon: "none" });
            return;
        }
        if (f.newPassword.length < 8) {
            wx.showToast({ title: "新密码至少需要 8 位", icon: "none" });
            return;
        }
        if (f.newPassword !== f.confirmPassword) {
            wx.showToast({ title: "两次输入的新密码不一致", icon: "none" });
            return;
        }
        try {
            const res = await (0, api_1.changeMyPassword)(f.currentPassword, f.newPassword);
            this.closeModals();
            wx.showToast({ title: res.message || "密码已更新", icon: "success" });
            await this.loadAll();
        }
        catch (err) {
            wx.showToast({ title: err?.message || "修改失败", icon: "none" });
        }
    },
    openSecQModal() {
        this.setData({
            showSecQModal: true,
            secQForm: {
                currentPassword: "",
                securityQuestion: this.data.user.securityQuestion || "",
                securityAnswer: "",
            },
        });
    },
    onSecQInput(e) {
        this.setData({ [`secQForm.${e.currentTarget.dataset.field}`]: e.detail.value });
    },
    async submitSecQ() {
        const f = this.data.secQForm;
        if (!f.securityQuestion.trim() || f.securityAnswer.trim().length < 2) {
            wx.showToast({ title: "请填写完整密保问题和答案", icon: "none" });
            return;
        }
        try {
            await (0, api_1.updateSecurityQuestion)({
                securityQuestion: f.securityQuestion.trim(),
                securityAnswer: f.securityAnswer.trim(),
                currentPassword: f.currentPassword,
            });
            this.closeModals();
            wx.showToast({ title: "密保问题已保存", icon: "success" });
            await this.loadAll();
        }
        catch (err) {
            wx.showToast({ title: err?.message || "保存失败", icon: "none" });
        }
    },
    async openSessionsModal() {
        try {
            const res = await (0, api_1.fetchActiveSessions)();
            const sessions = (res.sessions || []).map((s) => ({
                ...s,
                shortLastUsed: (s.lastUsedAt || "").slice(0, 16).replace("T", " "),
                shortExpires: (s.expiresAt || "").slice(0, 10),
            }));
            this.setData({ sessions, showSessionsModal: true });
        }
        catch (err) {
            wx.showToast({ title: err?.message || "获取会话失败", icon: "none" });
        }
    },
    async onLogoutOthers() {
        try {
            await (0, api_1.logoutOtherSessions)();
            wx.showToast({ title: "其他设备已全部下线", icon: "success" });
            await this.openSessionsModal();
        }
        catch (err) {
            wx.showToast({ title: err?.message || "操作失败", icon: "none" });
        }
    },
    onLogout() {
        wx.showModal({
            title: "退出当前登录？",
            content: "退出后重新登录即可继续查看你的个人图鉴与共同图鉴。",
            success: async (res) => {
                if (!res.confirm)
                    return;
                await (0, api_1.logoutCurrentSession)();
                this.setData({ isLoggedIn: false });
                wx.showToast({ title: "已安全退出", icon: "success" });
                (0, api_1.navigateToAuthPage)();
            },
        });
    },
    openDeleteAccountModal() {
        this.setData({
            showDeleteAccountModal: true,
            deleteForm: { currentPassword: "", confirmText: "" },
        });
    },
    onDeleteAccInput(e) {
        this.setData({ [`deleteForm.${e.currentTarget.dataset.field}`]: e.detail.value });
    },
    async submitDeleteAccount() {
        const f = this.data.deleteForm;
        try {
            await (0, api_1.deleteMyAccount)({
                currentPassword: f.currentPassword,
                confirmText: f.confirmText.trim(),
            });
            this.closeModals();
            this.setData({ isLoggedIn: false });
            wx.showToast({ title: "账号已永久注销", icon: "success" });
            setTimeout(() => (0, api_1.navigateToAuthPage)(), 500);
        }
        catch (err) {
            wx.showToast({ title: err?.message || "注销失败", icon: "none" });
        }
    },
    goOurAtlas() {
        const app = getApp();
        if (app?.globalData)
            app.globalData.targetAtlasTab = "our";
        wx.switchTab({ url: "/pages/atlas/atlas" });
    },
    goSpaceDetail(e) {
        wx.navigateTo({
            url: `/pages/space-detail/space-detail?id=${e.currentTarget.dataset.id}`,
        });
    },
    goAiAdvisor() {
        wx.navigateTo({ url: "/pages/ai-advisor/ai-advisor" });
    },
    openProfileModal() {
        const u = this.data.user;
        this.setData({
            showProfileModal: true,
            profileForm: {
                nickname: u.nickname || "",
                motto: u.motto || "",
                bio: u.bio || "",
                lifeStage: u.lifeStage || "",
            },
        });
    },
    openAddModelModal() {
        this.setData({
            showModelModal: true,
            editingModelId: "",
            modelForm: { dimension: "preference", content: "" },
        });
    },
    openEditModelModal(e) {
        const id = e.currentTarget.dataset.id;
        const target = this.data.lifeModels.find((m) => m.id === id);
        if (!target)
            return;
        this.setData({
            showModelModal: true,
            editingModelId: id,
            modelForm: { dimension: target.dimension, content: target.content },
        });
    },
    openAddInterestModal() {
        this.setData({
            showInterestModal: true,
            interestForm: {
                categoryKey: "experience-life",
                tag: "",
                sharedForCoAi: false,
            },
        });
    },
    closeModals() {
        this.setData({
            showProfileModal: false,
            showPwdModal: false,
            showBindCredModal: false,
            showSecQModal: false,
            showSessionsModal: false,
            showDeleteAccountModal: false,
            showModelModal: false,
            showInterestModal: false,
        });
    },
    noop() { },
    onProfileInput(e) {
        const field = e.currentTarget.dataset.field;
        this.setData({ [`profileForm.${field}`]: e.detail.value });
    },
    async submitProfile() {
        try {
            await (0, api_1.updateProfile)(this.data.profileForm);
            this.closeModals();
            wx.showToast({ title: "资料已保存", icon: "success" });
            await this.loadAll();
        }
        catch (err) {
            wx.showToast({ title: err?.message || "保存失败", icon: "none" });
        }
    },
    onSelectDimension(e) {
        this.setData({ "modelForm.dimension": e.currentTarget.dataset.key });
    },
    onModelContentInput(e) {
        this.setData({ "modelForm.content": e.detail.value });
    },
    async submitModel() {
        const { editingModelId, modelForm } = this.data;
        if (!modelForm.content.trim()) {
            wx.showToast({ title: "请填写内容", icon: "none" });
            return;
        }
        try {
            if (editingModelId) {
                await (0, api_1.updateLifeModel)(editingModelId, modelForm.content.trim(), true);
            }
            else {
                await (0, api_1.createLifeModel)({
                    dimension: modelForm.dimension,
                    content: modelForm.content.trim(),
                    sourceType: "explicit",
                });
            }
            this.closeModals();
            wx.showToast({ title: "生命模型已更新", icon: "success" });
            await this.loadAll();
        }
        catch (err) {
            wx.showToast({ title: err?.message || "操作失败", icon: "none" });
        }
    },
    onDeleteModel(e) {
        const id = e.currentTarget.dataset.id;
        wx.showModal({
            title: "删除这条生命模型记录？",
            content: "删除后将立即从你的个人画像和推荐依据中移除。",
            confirmColor: "#9E3B33",
            success: async (res) => {
                if (!res.confirm)
                    return;
                try {
                    await (0, api_1.deleteLifeModel)(id);
                    wx.showToast({ title: "已删除", icon: "success" });
                    await this.loadAll();
                }
                catch (err) {
                    wx.showToast({ title: err?.message || "删除失败", icon: "none" });
                }
            },
        });
    },
    onSelectInterestCat(e) {
        this.setData({ "interestForm.categoryKey": e.currentTarget.dataset.key });
    },
    onInterestTagInput(e) {
        this.setData({ "interestForm.tag": e.detail.value });
    },
    onInterestShareChange(e) {
        this.setData({ "interestForm.sharedForCoAi": Boolean(e.detail.value) });
    },
    async submitInterest() {
        const f = this.data.interestForm;
        if (!f.tag.trim()) {
            wx.showToast({ title: "请填写兴趣关键词", icon: "none" });
            return;
        }
        try {
            await (0, api_1.addInterest)({
                categoryKey: f.categoryKey,
                tag: f.tag.trim(),
                sharedForCoAi: f.sharedForCoAi,
            });
            this.closeModals();
            wx.showToast({ title: "已添加兴趣", icon: "success" });
            await this.loadAll();
        }
        catch (err) {
            wx.showToast({ title: err?.message || "添加失败", icon: "none" });
        }
    },
    async onToggleInterestShare(e) {
        const id = e.currentTarget.dataset.id;
        const shared = Boolean(e.detail.value);
        try {
            await (0, api_1.toggleInterestShared)(id, shared);
            wx.showToast({
                title: shared ? "已授权共同推荐" : "已改为仅自己可见",
                icon: "none",
            });
            await this.loadAll();
        }
        catch (err) {
            wx.showToast({ title: err?.message || "更新失败", icon: "none" });
            await this.loadAll();
        }
    },
    async onDeleteInterest(e) {
        const id = e.currentTarget.dataset.id;
        try {
            await (0, api_1.deleteInterest)(id);
            wx.showToast({ title: "已移除", icon: "success" });
            await this.loadAll();
        }
        catch (err) {
            wx.showToast({ title: err?.message || "删除失败", icon: "none" });
        }
    },
    async onMarkAllRead() {
        try {
            await (0, api_1.markNotificationsRead)();
            wx.showToast({ title: "已全部标为已读", icon: "success" });
            await this.loadAll();
        }
        catch (err) {
            wx.showToast({ title: err?.message || "操作失败", icon: "none" });
        }
    },
    async onToggleDefaultPrivate(e) {
        try {
            await (0, api_1.updateProfile)({ privacyPrivateByDefault: Boolean(e.detail.value) });
            this.setData({ "user.privacyPrivateByDefault": Boolean(e.detail.value) });
            wx.showToast({ title: "隐私设置已保存", icon: "none" });
        }
        catch (err) {
            wx.showToast({ title: err?.message || "更新失败", icon: "none" });
        }
    },
    async onToggleGlobalSharedAi(e) {
        try {
            await (0, api_1.updateProfile)({
                allowSharedAiRecommendation: Boolean(e.detail.value),
            });
            this.setData({
                "user.allowSharedAiRecommendation": Boolean(e.detail.value),
            });
            wx.showToast({ title: "授权设置已更新", icon: "none" });
        }
        catch (err) {
            wx.showToast({ title: err?.message || "更新失败", icon: "none" });
        }
    },
    async onExportData() {
        wx.showLoading({ title: "正在打包数据..." });
        try {
            const res = await (0, api_1.exportMyPersonalData)();
            const jsonStr = JSON.stringify(res, null, 2);
            wx.hideLoading();
            wx.setClipboardData({
                data: jsonStr,
                success() {
                    const d = res.data || {};
                    wx.showModal({
                        title: "个人数据已复制至剪贴板",
                        content: `已导出个人愿望 ${d.personalWishes?.length || 0} 条、个人档案 ${d.personalMemories?.length || 0} 份、生命模型 ${d.personalLifeModels?.length || 0} 条与兴趣 ${d.interests?.length || 0} 项（仅含本人私密数据）。`,
                        showCancel: false,
                        confirmText: "好的",
                    });
                },
            });
        }
        catch (err) {
            wx.hideLoading();
            wx.showToast({ title: err?.message || "导出失败", icon: "none" });
        }
    },
});
