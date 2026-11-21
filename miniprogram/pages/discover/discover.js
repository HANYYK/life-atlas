"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const api_1 = require("../../services/api");
const config_1 = require("../../services/config");
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { LIFE_EXPERIENCES } = require("../../data/experiences.js");
const PAGE_STEP = 12;
const SKIPPED_STORAGE_KEY = "life_atlas_mp_skipped_ids";
Page({
    data: {
        viewMode: "feed",
        categories: config_1.EXPERIENCE_CATEGORIES,
        activeCategory: "all",
        keyword: "",
        totalCount: LIFE_EXPERIENCES.length,
        filteredCount: LIFE_EXPERIENCES.length,
        visibleList: [],
        hasMore: false,
        limit: PAGE_STEP,
        unknownSeed: 0,
        unknownPicks: [],
        detailItem: null,
        mySpaces: [],
        collectedIds: {},
        skippedIds: {},
        skippedCount: 0,
        showCustomCollect: false,
        customForm: { title: "", whyWantToDo: "", targetTime: "" },
        // 单手划卡漫游状态
        deckQueue: [],
        deckIndex: 0,
        deckCurrent: null,
        deckNext: null,
        deckDx: 0,
        deckDy: 0,
        deckRot: 0,
        deckOpacity: 1,
        deckStampOpacity: 0,
        deckAnimating: false,
    },
    _touchStartX: 0,
    _touchStartY: 0,
    _touchMoved: false,
    _deckBusy: false,
    onLoad() {
        let savedSkipped = {};
        try {
            const arr = wx.getStorageSync(SKIPPED_STORAGE_KEY) || [];
            if (Array.isArray(arr)) {
                arr.forEach((id) => {
                    savedSkipped[id] = true;
                });
            }
        }
        catch {
            savedSkipped = {};
        }
        this.setData({
            skippedIds: savedSkipped,
            skippedCount: Object.keys(savedSkipped).length,
        });
        this.applyFilter(PAGE_STEP);
        this.refreshUnknownStrip();
        this.resetDeck();
    },
    async onShow() {
        const app = getApp();
        // 游客点击收藏后完成登录返回时自动续接收藏
        if ((0, api_1.hasAuthSession)() && app?.globalData?.pendingCollectExperience) {
            const pending = app.globalData.pendingCollectExperience;
            app.globalData.pendingCollectExperience = null;
            try {
                await (0, api_1.createPersonalWish)({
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
            }
            catch {
                // 忽略续接异常
            }
        }
        if (!(0, api_1.hasAuthSession)()) {
            this.setData({ mySpaces: [], collectedIds: {} });
            this.applyFilter(this.data.limit);
        }
        else {
            try {
                const [spRes, wRes] = await Promise.all([
                    (0, api_1.fetchMySpaces)(),
                    (0, api_1.fetchPersonalWishes)(),
                ]);
                const map = {};
                (wRes.wishes || []).forEach((w) => {
                    if (w.source_experience_id)
                        map[w.source_experience_id] = true;
                });
                this.setData({ mySpaces: spRes.spaces || [], collectedIds: map });
                this.applyFilter(this.data.limit);
                this.syncDeckCardState();
            }
            catch {
                // 忽略静默拉取失败
            }
        }
        // 支持从首页点击「今日灵感」大图/标题直达体验详情抽屉
        const targetExpId = app?.globalData?.openExperienceId || "";
        if (targetExpId) {
            app.globalData.openExperienceId = "";
            const found = LIFE_EXPERIENCES.find((item) => item.id === targetExpId);
            if (found) {
                this.setData({
                    detailItem: this.formatItem(found),
                    showCustomCollect: false,
                    customForm: {
                        title: found.title,
                        whyWantToDo: found.whyWorthIt,
                        targetTime: "",
                    },
                });
            }
        }
    },
    formatItem(raw) {
        return {
            ...raw,
            categoryLabel: config_1.CATEGORY_NAME_MAP[raw.category] || "生活体验",
            isCollected: Boolean(this.data.collectedIds[raw.id]),
        };
    },
    refreshUnknownStrip() {
        const nextSeed = this.data.unknownSeed + 1;
        const picks = [];
        for (let i = 0; i < 4; i++) {
            const idx = (nextSeed * 11 + i * 23) % LIFE_EXPERIENCES.length;
            picks.push(this.formatItem(LIFE_EXPERIENCES[idx]));
        }
        this.setData({ unknownSeed: nextSeed, unknownPicks: picks });
    },
    applyFilter(nextLimit) {
        const cat = this.data.activeCategory;
        const q = (this.data.keyword || "").trim().toLowerCase();
        const skipped = this.data.skippedIds || {};
        const matched = LIFE_EXPERIENCES.filter((item) => {
            if (skipped[item.id])
                return false;
            if (cat !== "all" && item.category !== cat)
                return false;
            if (q) {
                const text = [
                    item.title,
                    item.description,
                    item.whyWorthIt,
                    ...(item.tags || []),
                ]
                    .join(" ")
                    .toLowerCase();
                if (!text.includes(q))
                    return false;
            }
            return true;
        });
        const sliced = matched.slice(0, nextLimit).map((i) => this.formatItem(i));
        this.setData({
            limit: nextLimit,
            filteredCount: matched.length,
            visibleList: sliced,
            hasMore: matched.length > nextLimit,
        });
    },
    switchViewMode(e) {
        const mode = e.currentTarget.dataset.mode;
        if (mode === this.data.viewMode)
            return;
        this.setData({ viewMode: mode });
        if (mode === "deck" && !this.data.deckCurrent) {
            this.resetDeck();
        }
    },
    resetDeck() {
        const skipped = this.data.skippedIds || {};
        const pool = LIFE_EXPERIENCES.filter((i) => !skipped[i.id]);
        // 温和洗牌：优先把未收藏条目放前
        const shuffled = [...pool].sort(() => Math.random() - 0.5);
        this.setData({ deckQueue: shuffled, deckIndex: 0 });
        this.syncDeckCardState();
    },
    syncDeckCardState() {
        const q = this.data.deckQueue || [];
        const idx = this.data.deckIndex || 0;
        const cur = q[idx] ? this.formatItem(q[idx]) : null;
        const nxt = q[idx + 1] ? this.formatItem(q[idx + 1]) : null;
        this.setData({
            deckCurrent: cur,
            deckNext: nxt,
            deckDx: 0,
            deckDy: 0,
            deckRot: 0,
            deckOpacity: 1,
            deckStampOpacity: 0,
            deckAnimating: false,
        });
    },
    onDeckTouchStart(e) {
        if (this._deckBusy || !e.touches?.length)
            return;
        this._touchStartX = e.touches[0].clientX;
        this._touchStartY = e.touches[0].clientY;
        this._touchMoved = false;
        this.setData({ deckAnimating: false });
    },
    onDeckTouchMove(e) {
        if (this._deckBusy || !e.touches?.length)
            return;
        const dx = e.touches[0].clientX - this._touchStartX;
        const dy = e.touches[0].clientY - this._touchStartY;
        if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
            this._touchMoved = true;
        }
        const rot = Math.max(-14, Math.min(14, dx / 16));
        const stampOpacity = Math.min(1, Math.abs(dx) / 90);
        this.setData({
            deckDx: dx,
            deckDy: dy * 0.35,
            deckRot: rot,
            deckStampOpacity: stampOpacity,
        });
    },
    onDeckTouchEnd() {
        if (this._deckBusy)
            return;
        const dx = this.data.deckDx;
        const dy = this.data.deckDy;
        if (dx > 72) {
            this.onDeckCollect();
        }
        else if (dx < -72) {
            this.onDeckPass();
        }
        else if (dy < -42 && Math.abs(dx) < 40) {
            this.setData({ deckAnimating: true, deckDx: 0, deckDy: 0, deckRot: 0, deckStampOpacity: 0 });
            this.openDeckCurrentDetail();
        }
        else {
            this.setData({
                deckAnimating: true,
                deckDx: 0,
                deckDy: 0,
                deckRot: 0,
                deckStampOpacity: 0,
            });
        }
    },
    openDeckCurrentDetail() {
        if (this._touchMoved) {
            this._touchMoved = false;
            return;
        }
        const cur = this.data.deckCurrent;
        if (!cur)
            return;
        this.setData({
            detailItem: cur,
            showCustomCollect: false,
            customForm: {
                title: cur.title,
                whyWantToDo: cur.whyWorthIt,
                targetTime: "",
            },
        });
    },
    onDeckPass() {
        if (this._deckBusy || !this.data.deckCurrent)
            return;
        this._deckBusy = true;
        this.setData({
            deckAnimating: true,
            deckDx: -420,
            deckRot: -14,
            deckOpacity: 0,
            deckStampOpacity: 1,
        });
        setTimeout(() => {
            this._deckBusy = false;
            this.setData({ deckIndex: this.data.deckIndex + 1 });
            this.syncDeckCardState();
        }, 230);
    },
    async onDeckCollect() {
        const cur = this.data.deckCurrent;
        if (this._deckBusy || !cur)
            return;
        if (!(0, api_1.hasAuthSession)()) {
            this.setData({ deckAnimating: true, deckDx: 0, deckDy: 0, deckRot: 0, deckStampOpacity: 0 });
            const app = getApp();
            if (app?.globalData)
                app.globalData.pendingCollectExperience = cur;
            await (0, api_1.ensureSession)().catch(() => { });
            return;
        }
        this._deckBusy = true;
        this.setData({
            deckAnimating: true,
            deckDx: 420,
            deckRot: 14,
            deckOpacity: 0,
            deckStampOpacity: 1,
        });
        if (!cur.isCollected) {
            (0, api_1.createPersonalWish)({
                sourceExperienceId: cur.id,
                title: cur.title,
                description: cur.description,
                coverImage: cur.coverImage,
                categoryKey: cur.category,
                tags: cur.tags,
                whyWantToDo: cur.whyWorthIt,
                targetTime: cur.timeCommitment,
                budget: cur.budgetRange,
                nextAction: cur.startAdvice,
            })
                .then(() => {
                const nextMap = { ...this.data.collectedIds, [cur.id]: true };
                this.setData({ collectedIds: nextMap });
                this.applyFilter(this.data.limit);
                wx.showToast({ title: "已收入我的图鉴", icon: "success" });
            })
                .catch(() => { });
        }
        else {
            wx.showToast({ title: "已在你的图鉴中", icon: "none" });
        }
        setTimeout(() => {
            this._deckBusy = false;
            this.setData({ deckIndex: this.data.deckIndex + 1 });
            this.syncDeckCardState();
        }, 230);
    },
    onSelectCategory(e) {
        this.setData({ activeCategory: e.currentTarget.dataset.key });
        this.applyFilter(PAGE_STEP);
    },
    onSearchInput(e) {
        this.setData({ keyword: e.detail.value });
        this.applyFilter(PAGE_STEP);
    },
    onResetFilter() {
        this.setData({ activeCategory: "all", keyword: "" });
        this.applyFilter(PAGE_STEP);
    },
    onSkipItem(e) {
        const id = e.currentTarget.dataset.id;
        const next = { ...this.data.skippedIds, [id]: true };
        const keys = Object.keys(next);
        wx.setStorageSync(SKIPPED_STORAGE_KEY, keys);
        this.setData({ skippedIds: next, skippedCount: keys.length, detailItem: null });
        this.applyFilter(this.data.limit);
        wx.showToast({ title: "已跳过，随时可恢复", icon: "none" });
    },
    onRestoreSkipped() {
        wx.removeStorageSync(SKIPPED_STORAGE_KEY);
        this.setData({ skippedIds: {}, skippedCount: 0 });
        this.applyFilter(PAGE_STEP);
        wx.showToast({ title: "已恢复全部跳过条目", icon: "success" });
    },
    onLoadMore() {
        this.applyFilter(this.data.limit + PAGE_STEP);
    },
    onRandomDiscover() {
        const pick = LIFE_EXPERIENCES[Math.floor(Math.random() * LIFE_EXPERIENCES.length)];
        this.setData({
            detailItem: this.formatItem(pick),
            showCustomCollect: false,
            customForm: {
                title: pick.title,
                whyWantToDo: pick.whyWorthIt,
                targetTime: "",
            },
        });
    },
    openDetailById(e) {
        const id = e.currentTarget.dataset.id;
        const found = LIFE_EXPERIENCES.find((item) => item.id === id);
        if (found) {
            this.setData({
                detailItem: this.formatItem(found),
                showCustomCollect: false,
                customForm: {
                    title: found.title,
                    whyWantToDo: found.whyWorthIt,
                    targetTime: "",
                },
            });
        }
    },
    closeDetail() {
        this.setData({ detailItem: null, showCustomCollect: false });
    },
    noop() { },
    toggleCustomCollect() {
        this.setData({ showCustomCollect: !this.data.showCustomCollect });
    },
    onCustomInput(e) {
        this.setData({ [`customForm.${e.currentTarget.dataset.field}`]: e.detail.value });
    },
    async submitCustomCollect() {
        const exp = this.data.detailItem;
        const f = this.data.customForm;
        if (!exp || !f.title.trim()) {
            wx.showToast({ title: "请填写改写后的标题", icon: "none" });
            return;
        }
        try {
            await (0, api_1.ensureSession)();
            await (0, api_1.createPersonalWish)({
                sourceExperienceId: exp.id,
                title: f.title.trim(),
                description: exp.description,
                coverImage: exp.coverImage,
                categoryKey: exp.category,
                tags: exp.tags,
                whyWantToDo: f.whyWantToDo.trim(),
                targetTime: f.targetTime.trim() || exp.timeCommitment,
                budget: exp.budgetRange,
                nextAction: exp.startAdvice,
            });
            const nextMap = { ...this.data.collectedIds, [exp.id]: true };
            this.setData({ collectedIds: nextMap, detailItem: null, showCustomCollect: false });
            this.applyFilter(this.data.limit);
            wx.showToast({ title: "已按你的方式收藏", icon: "success" });
        }
        catch (err) {
            if (err?.code !== "AUTH_REQUIRED") {
                wx.showToast({ title: err?.message || "收藏失败", icon: "none" });
            }
        }
    },
    async onCollectPersonal(e) {
        const id = e.currentTarget.dataset.id;
        const exp = LIFE_EXPERIENCES.find((item) => item.id === id);
        if (!exp)
            return;
        if (this.data.collectedIds[exp.id]) {
            this.setData({ detailItem: null });
            const app = getApp();
            if (app?.globalData) {
                app.globalData.targetAtlasTab = "my";
                app.globalData.targetMySubTab = "wishes";
            }
            wx.switchTab({ url: "/pages/atlas/atlas" });
            return;
        }
        if (!(0, api_1.hasAuthSession)()) {
            const app = getApp();
            if (app?.globalData)
                app.globalData.pendingCollectExperience = exp;
            this.setData({ detailItem: null });
            await (0, api_1.ensureSession)().catch(() => { });
            return;
        }
        wx.showLoading({ title: "收藏中…" });
        try {
            await (0, api_1.ensureSession)();
            await (0, api_1.createPersonalWish)({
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
            wx.hideLoading();
            const nextMap = { ...this.data.collectedIds, [exp.id]: true };
            this.setData({ collectedIds: nextMap, detailItem: null });
            this.applyFilter(this.data.limit);
            this.syncDeckCardState();
            wx.showToast({ title: "已收入个人图鉴", icon: "success" });
        }
        catch (err) {
            wx.hideLoading();
            if (err?.code !== "AUTH_REQUIRED") {
                wx.showToast({ title: err?.message || "收藏失败", icon: "none" });
            }
        }
    },
    async onAddToSharedSpace(e) {
        const id = e.currentTarget.dataset.id;
        const exp = LIFE_EXPERIENCES.find((item) => item.id === id);
        if (!exp)
            return;
        try {
            await (0, api_1.ensureSession)();
        }
        catch {
            return;
        }
        const res = await (0, api_1.fetchMySpaces)().catch(() => ({ spaces: [] }));
        const spaces = res.spaces || [];
        this.setData({ mySpaces: spaces });
        if (!spaces.length) {
            wx.showModal({
                title: "尚未加入共同图鉴",
                content: "请先在「图鉴 → Our Atlas」创建双人或家庭共同图鉴，再将喜欢的体验加入共创。",
                confirmText: "去创建",
                success: (r) => {
                    if (r.confirm) {
                        getApp().globalData.targetAtlasTab = "our";
                        wx.switchTab({ url: "/pages/atlas/atlas" });
                    }
                },
            });
            return;
        }
        wx.showActionSheet({
            itemList: spaces.map((s) => `提议到《${s.name}》`),
            success: async (r) => {
                const chosen = spaces[r.tapIndex];
                if (!chosen)
                    return;
                wx.showLoading({ title: "添加中…" });
                try {
                    await (0, api_1.createSharedWish)(chosen.id, {
                        sourceExperienceId: exp.id,
                        title: exp.title,
                        description: exp.description,
                        coverImage: exp.coverImage,
                        targetTime: exp.timeCommitment,
                        budget: exp.budgetRange,
                        planNotes: exp.startAdvice,
                        status: "讨论中",
                    });
                    wx.hideLoading();
                    wx.showToast({ title: "已提议到共同图鉴", icon: "success" });
                    this.setData({ detailItem: null });
                }
                catch (err) {
                    wx.hideLoading();
                    wx.showToast({ title: err?.message || "添加失败", icon: "none" });
                }
            },
        });
    },
    goAiAdvisor() {
        wx.navigateTo({ url: "/pages/ai-advisor/ai-advisor" });
    },
});
