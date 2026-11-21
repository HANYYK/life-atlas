"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const api_1 = require("../../services/api");
Page({
    data: {
        mode: "login",
        agreed: true,
        showPwd: false,
        submitting: false,
        showTermsModal: false,
        loginForm: {
            username: "",
            password: "",
        },
        regForm: {
            username: "",
            nickname: "",
            password: "",
            confirmPassword: "",
            securityQuestion: "",
            securityAnswer: "",
        },
        resetForm: {
            username: "",
            loadedQuestion: "",
            securityAnswer: "",
            newPassword: "",
        },
    },
    switchMode(e) {
        this.setData({ mode: e.currentTarget.dataset.mode });
    },
    toggleAgreed() {
        this.setData({ agreed: !this.data.agreed });
    },
    toggleShowPwd() {
        this.setData({ showPwd: !this.data.showPwd });
    },
    openTermsModal() {
        this.setData({ showTermsModal: true });
    },
    closeTermsModal() {
        this.setData({ showTermsModal: false });
    },
    acceptTermsFromModal() {
        this.setData({ agreed: true, showTermsModal: false });
    },
    noop() { },
    promptAgreeFirst() {
        wx.showToast({
            title: "请先勾选同意《用户服务协议与隐私保护指引》",
            icon: "none",
        });
    },
    finishAuthAndReturn() {
        const pages = getCurrentPages();
        if (pages.length > 1) {
            wx.navigateBack({ delta: 1 });
        }
        else {
            wx.switchTab({ url: "/pages/home/home" });
        }
    },
    browseFirst() {
        wx.switchTab({ url: "/pages/discover/discover" });
    },
    /** 微信一键登录 */
    onWechatOneTapLogin() {
        if (!this.data.agreed) {
            this.promptAgreeFirst();
            return;
        }
        this.setData({ submitting: true });
        wx.login({
            success: async (res) => {
                if (!res?.code) {
                    this.setData({ submitting: false });
                    wx.showToast({ title: "未获取到微信登录授权", icon: "none" });
                    return;
                }
                try {
                    await (0, api_1.loginWithWechatCode)(res.code);
                    wx.showToast({ title: "微信登录成功", icon: "success" });
                    setTimeout(() => this.finishAuthAndReturn(), 400);
                }
                catch (err) {
                    if (err?.wechatConfigPending) {
                        wx.showModal({
                            title: "微信一键登录即将开放",
                            content: "当前环境暂未开通微信快捷授权，你可以直接使用下方的手机号或账号密码注册并登录，图鉴数据同样安全保存。",
                            showCancel: false,
                        });
                    }
                    else {
                        wx.showToast({ title: err?.message || "微信登录失败", icon: "none" });
                    }
                }
                finally {
                    this.setData({ submitting: false });
                }
            },
            fail: () => {
                this.setData({ submitting: false });
                wx.showToast({ title: "未能唤起微信授权，请稍后重试", icon: "none" });
            },
        });
    },
    onLoginInput(e) {
        this.setData({ [`loginForm.${e.currentTarget.dataset.field}`]: e.detail.value });
    },
    onRegInput(e) {
        this.setData({ [`regForm.${e.currentTarget.dataset.field}`]: e.detail.value });
    },
    onResetInput(e) {
        this.setData({ [`resetForm.${e.currentTarget.dataset.field}`]: e.detail.value });
    },
    async submitLogin() {
        if (!this.data.agreed) {
            this.promptAgreeFirst();
            return;
        }
        const { username, password } = this.data.loginForm;
        if (!username.trim() || !password) {
            wx.showToast({ title: "请输入账号和密码", icon: "none" });
            return;
        }
        this.setData({ submitting: true });
        try {
            const res = await (0, api_1.loginWithPassword)(username.trim(), password);
            wx.showToast({
                title: `欢迎回来，${res.user?.nickname || "旅人"}`,
                icon: "success",
            });
            setTimeout(() => this.finishAuthAndReturn(), 450);
        }
        catch (err) {
            wx.showToast({ title: err?.message || "登录失败", icon: "none" });
        }
        finally {
            this.setData({ submitting: false });
        }
    },
    async submitRegister() {
        if (!this.data.agreed) {
            this.promptAgreeFirst();
            return;
        }
        const f = this.data.regForm;
        if (!f.username.trim()) {
            wx.showToast({ title: "请输入注册账号或手机号", icon: "none" });
            return;
        }
        if (f.password.length < 8) {
            wx.showToast({ title: "密码长度至少需要 8 位", icon: "none" });
            return;
        }
        if (f.password !== f.confirmPassword) {
            wx.showToast({ title: "两次输入的密码不一致", icon: "none" });
            return;
        }
        this.setData({ submitting: true });
        try {
            await (0, api_1.registerWithPassword)({
                username: f.username.trim(),
                password: f.password,
                nickname: f.nickname.trim(),
                securityQuestion: f.securityQuestion.trim(),
                securityAnswer: f.securityAnswer.trim(),
            });
            wx.showToast({ title: "注册成功，开启图鉴", icon: "success" });
            setTimeout(() => this.finishAuthAndReturn(), 450);
        }
        catch (err) {
            wx.showToast({ title: err?.message || "注册失败", icon: "none" });
        }
        finally {
            this.setData({ submitting: false });
        }
    },
    async loadRecoveryQuestion() {
        const username = this.data.resetForm.username.trim();
        if (!username) {
            wx.showToast({ title: "请先输入账号或手机号", icon: "none" });
            return;
        }
        try {
            const res = await (0, api_1.fetchRecoveryQuestion)(username);
            this.setData({ "resetForm.loadedQuestion": res.securityQuestion || "" });
        }
        catch (err) {
            this.setData({ "resetForm.loadedQuestion": "" });
            wx.showModal({
                title: "无法查询密保问题",
                content: err?.message || "未找到该账号或未设置密保",
                showCancel: false,
            });
        }
    },
    async submitResetPassword() {
        const f = this.data.resetForm;
        if (!f.securityAnswer.trim() || f.newPassword.length < 8) {
            wx.showToast({ title: "请填写密保答案和至少 8 位新密码", icon: "none" });
            return;
        }
        this.setData({ submitting: true });
        try {
            const res = await (0, api_1.resetPasswordBySecurityAnswer)({
                username: f.username.trim(),
                securityAnswer: f.securityAnswer.trim(),
                newPassword: f.newPassword,
            });
            wx.showModal({
                title: "密码重置成功",
                content: res.message || "请使用新密码登录。",
                showCancel: false,
                success: () => {
                    this.setData({
                        mode: "login",
                        "loginForm.username": f.username.trim(),
                        "loginForm.password": "",
                        resetForm: {
                            username: "",
                            loadedQuestion: "",
                            securityAnswer: "",
                            newPassword: "",
                        },
                    });
                },
            });
        }
        catch (err) {
            wx.showToast({ title: err?.message || "重置失败", icon: "none" });
        }
        finally {
            this.setData({ submitting: false });
        }
    },
});
