"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const api_1 = require("../../services/api");
const config_1 = require("../../services/config");
const curated_1 = require("../../services/curated");
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { LIFE_EXPERIENCES } = require("../../data/experiences.js");
const COUPLE_PROMPT_CHIPS = [
    "一起看一次海边日出",
    "挑个周末去陌生小城慢走两天",
    "在家一起复刻一顿拿手晚餐",
    "拍一组不赶景点的胶片合照",
];
const FAMILY_PROMPT_CHIPS = [
    "给爸妈拍一张认真的家庭合影",
    "录下长辈讲年轻时候的故事",
    "全家去近郊住一晚慢旅行",
    "把家里的拿手菜写成家庭食谱",
];
const FUTURE_DIM_LABELS = {
    life_stage: "当下阶段",
    goal_change: "未来 1–3 年",
    lifestyle: "理想生活方式",
};
function resolveUrl(url) {
    if (!url)
        return "";
    return url.startsWith("/") ? `${config_1.API_BASE_URL}${url}` : url;
}
function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
Page({
    data: {
        isLoggedIn: false,
        initialLoading: true,
        activeTab: "my",
        mySubTab: "wishes",
        ourSubTab: "wishes",
        personalStatuses: config_1.PERSONAL_WISH_STATUSES,
        familyTypes: config_1.FAMILY_EXPERIENCE_TYPES,
        wishStatusFilter: "all",
        wishKeyword: "",
        memoryKeyword: "",
        quickWishTitle: "",
        quickAdding: false,
        wishes: [],
        filteredWishes: [],
        personalMemories: [],
        filteredMemories: [],
        memoryYearGroups: [],
        futureNotes: [],
        editingFutureId: "",
        spaces: [],
        selectedSpaceId: "",
        currentSpace: null,
        currentSpaceTypeLabel: "共同清单",
        currentSpaceMaxMembers: 2,
        isSpaceFull: false,
        spaceMembers: [],
        ourWishesList: [],
        ourPlansList: [],
        ourExpsList: [],
        ourFamilyList: [],
        tailoredSparks: [],
        sharedWishChips: COUPLE_PROMPT_CHIPS,
        // 默契盲盒状态
        showBlindBoxModal: false,
        mySparkIds: {},
        mySparkCount: 0,
        partnerSecretCount: 0,
        sparkMatches: [],
        blindBoxDeck: [],
        latestMatchTitle: "",
        // 方案 C：长按 0.8 秒蓄力盖章转移至经历
        sealingWishId: "",
        sealingKind: "personal",
        sealDeg: 0,
        stampedWishId: "",
        stampedDate: "",
        collapsingWishId: "",
        myMemPlusOne: 0,
        ourExpPlusOne: 0,
        sealedBanner: null,
        coSparks: curated_1.CO_EXPERIENCE_SPARKS.filter((s) => s.spaceType !== "custom").map((s) => ({
            ...s,
            spaceBadge: s.spaceType === "family" ? "家人共创" : "情侣共创",
        })),
        showWishModal: false,
        showMemoryModal: false,
        showFutureModal: false,
        showSharedWishModal: false,
        showCreateSpaceModal: false,
        showJoinModal: false,
        submitting: false,
        uploading: false,
        wishForm: { title: "", whyWantToDo: "", targetTime: "", budget: "" },
        memoryForm: {
            kind: "personal",
            experienceType: "shared_event",
            title: "",
            occurredAt: todayStr(),
            location: "",
            story: "",
            feelings: "",
            photos: [],
        },
        futureForm: { dimension: "goal_change", content: "" },
        sharedWishForm: {
            title: "",
            description: "",
            targetTime: "",
            budget: "",
            status: "讨论中",
        },
        spaceForm: {
            spaceType: "couple",
            name: "",
            description: "",
            relationLabel: "发起人",
        },
        joinCode: "",
        joinRelation: "同行人",
    },
    async onShow() {
        const app = getApp();
        if (app?.globalData?.targetAtlasTab) {
            this.setData({ activeTab: app.globalData.targetAtlasTab });
            app.globalData.targetAtlasTab = "";
        }
        if (app?.globalData?.targetMySubTab) {
            this.setData({ mySubTab: app.globalData.targetMySubTab });
            app.globalData.targetMySubTab = "";
        }
        if (app?.globalData?.pendingInviteCode) {
            this.setData({
                activeTab: "our",
                joinCode: app.globalData.pendingInviteCode,
                showJoinModal: true,
            });
            app.globalData.pendingInviteCode = "";
        }
        if (!(0, api_1.hasAuthSession)()) {
            this.setData({ isLoggedIn: false, initialLoading: false });
            return;
        }
        await this.loadData();
    },
    async onPullDownRefresh() {
        if ((0, api_1.hasAuthSession)()) {
            await this.loadData();
        }
        wx.stopPullDownRefresh();
    },
    goAuthPage() {
        (0, api_1.navigateToAuthPage)();
    },
    goAiAdvisor() {
        wx.navigateTo({ url: "/pages/ai-advisor/ai-advisor" });
    },
    goArchiveWall() {
        wx.navigateTo({ url: "/pages/archive/archive" });
    },
    /** 在「共同人生」直接一键微信分享邀请好友加入当前共同图鉴 */
    onShareAppMessage() {
        const sp = this.data.currentSpace;
        if (this.data.activeTab === "our" && sp) {
            return {
                title: `邀请你加入共同图鉴《${sp.name}》· 一起种下愿望与回忆`,
                path: `/pages/space-detail/space-detail?id=${sp.id}&inviteCode=${sp.invite_code}&spaceName=${encodeURIComponent(sp.name)}`,
            };
        }
        return {
            title: "Life Atlas｜人生图鉴 · 一个人探索世界，和重要的人创造回忆",
            path: "/pages/home/home",
        };
    },
    copyCurrentInviteCode() {
        const code = this.data.currentSpace?.invite_code || "";
        if (!code)
            return;
        wx.setClipboardData({
            data: code,
            success() {
                wx.showToast({ title: `邀请码 ${code} 已复制`, icon: "success" });
            },
        });
    },
    async loadData() {
        try {
            await (0, api_1.ensureSession)(false);
            const [wRes, sRes, archRes, meRes] = await Promise.all([
                (0, api_1.fetchPersonalWishes)(),
                (0, api_1.fetchMySpaces)(),
                (0, api_1.fetchAllArchives)(),
                (0, api_1.fetchMe)(),
            ]);
            const wishes = (wRes.wishes || []).map((w) => ({
                ...w,
                categoryLabel: config_1.CATEGORY_NAME_MAP[w.category_key] || "生活体验",
                statusLabel: config_1.PERSONAL_STATUS_LABEL[w.status] || w.status,
                canSeal: w.status !== "experienced" && w.status !== "released",
            }));
            const personalMemories = (archRes.personalMemories || []).map((m) => {
                const photos = (m.photos || []).map(resolveUrl);
                return {
                    ...m,
                    coverPhoto: photos[0] || "",
                    excerpt: (m.story || m.feelings || "").slice(0, 52),
                };
            });
            const futureNotes = (meRes.lifeModels || [])
                .filter((m) => ["life_stage", "goal_change", "lifestyle"].includes(m.dimension) &&
                m.source_type === "explicit")
                .map((m) => ({
                ...m,
                dimensionLabel: FUTURE_DIM_LABELS[m.dimension] || "未来期许",
                shortDate: (m.updated_at || "").slice(0, 10),
            }));
            const spaces = sRes.spaces || [];
            let selectedSpaceId = this.data.selectedSpaceId;
            if (!selectedSpaceId || !spaces.some((s) => s.id === selectedSpaceId)) {
                selectedSpaceId = spaces[0]?.id || "";
            }
            this.setData({
                isLoggedIn: true,
                initialLoading: false,
                wishes,
                personalMemories,
                futureNotes,
                spaces,
                selectedSpaceId,
            });
            this.filterWishes();
            this.filterMemories();
            if (selectedSpaceId) {
                await this.loadSelectedSpace(selectedSpaceId);
            }
            else {
                this.setData({
                    currentSpace: null,
                    spaceMembers: [],
                    ourWishesList: [],
                    ourPlansList: [],
                    ourExpsList: [],
                    ourFamilyList: [],
                });
            }
        }
        catch (err) {
            this.setData({ initialLoading: false });
            if (err?.code === "AUTH_REQUIRED") {
                this.setData({ isLoggedIn: false });
            }
            else {
                wx.showToast({ title: err?.message || "加载图鉴失败", icon: "none" });
            }
        }
    },
    async loadSelectedSpace(spaceId) {
        try {
            const [detail, sparkRes] = await Promise.all([
                (0, api_1.fetchSpaceDetail)(spaceId),
                (0, api_1.fetchSpaceSparks)(spaceId).catch(() => ({
                    mySparkIds: [],
                    partnerSecretCount: 0,
                    matches: [],
                })),
            ]);
            const sp = detail.space;
            const allWishes = (detail.wishes || []).map((w) => {
                const votes = w.votes || [];
                const heartVotes = votes.filter((v) => v.vote_type === "interested" || v.vote_type === "approve");
                const heartedNames = heartVotes
                    .map((v) => v.nickname || "成员")
                    .slice(0, 3)
                    .join("、");
                return {
                    ...w,
                    interestedCount: votes.filter((v) => v.vote_type === "interested").length,
                    approveCount: votes.filter((v) => v.vote_type === "approve").length,
                    isHeartedByMe: w.myVote === "interested" || w.myVote === "approve",
                    heartedNames,
                    heartedTotal: heartVotes.length,
                    canSeal: w.status !== "已经实现" && w.status !== "暂时搁置",
                };
            });
            const ourWishesList = allWishes.filter((w) => !["准备中", "进行中", "已经实现"].includes(w.status));
            const ourPlansList = allWishes.filter((w) => ["准备中", "进行中"].includes(w.status));
            const allExps = (detail.experiences || []).map((e) => {
                const media = (e.media || []).map((md) => ({
                    ...md,
                    media_url: resolveUrl(md.media_url),
                }));
                return {
                    ...e,
                    coverPhoto: media[0]?.media_url || "",
                    typeLabel: config_1.FAMILY_EXP_TYPE_LABEL[e.experience_type] || "共同体验",
                };
            });
            const ourFamilyList = allExps.filter((e) => ["family_trip", "milestone", "anniversary", "elder_story", "family_tradition"].includes(e.experience_type));
            const maxMembers = Number(sp.max_members) || config_1.SPACE_MAX_MEMBERS[sp.space_type] || 6;
            const membersList = detail.members || [];
            const mySparkMap = {};
            (sparkRes.mySparkIds || []).forEach((eid) => {
                mySparkMap[eid] = true;
            });
            const matches = sparkRes.matches || [];
            const matchSet = new Set(matches.map((m) => m.experienceId));
            const curatedPool = [
                ...(0, curated_1.getSparksForSpaceType)(sp.space_type || "couple").map((s) => ({
                    id: s.id,
                    title: s.title,
                    coverImage: s.coverImage,
                    tag: s.tag,
                    categoryKey: "relationships",
                    description: `${s.subtitle}。${s.whyTogether}`,
                    targetTime: s.targetTime,
                    budget: s.budget,
                })),
                ...LIFE_EXPERIENCES.slice(0, 10).map((e) => ({
                    id: e.id,
                    title: e.title,
                    coverImage: e.coverImage,
                    tag: config_1.CATEGORY_NAME_MAP[e.category] || "生活体验",
                    categoryKey: e.category,
                    description: e.whyWorthIt,
                    targetTime: e.timeCommitment,
                    budget: e.budgetRange,
                })),
            ];
            const blindBoxDeck = curatedPool.map((item) => ({
                ...item,
                pickedByMe: Boolean(mySparkMap[item.id]),
                matched: matchSet.has(item.id),
            }));
            this.setData({
                selectedSpaceId: spaceId,
                currentSpace: sp,
                currentSpaceTypeLabel: config_1.SPACE_TYPE_MAP[sp.space_type] || "共同清单",
                currentSpaceMaxMembers: maxMembers,
                isSpaceFull: membersList.length >= maxMembers,
                spaceMembers: membersList,
                ourWishesList,
                ourPlansList,
                ourExpsList: allExps,
                ourFamilyList,
                tailoredSparks: (0, curated_1.getSparksForSpaceType)(sp.space_type || "couple"),
                sharedWishChips: sp.space_type === "family" ? FAMILY_PROMPT_CHIPS : COUPLE_PROMPT_CHIPS,
                mySparkIds: mySparkMap,
                mySparkCount: (sparkRes.mySparkIds || []).length,
                partnerSecretCount: Number(sparkRes.partnerSecretCount || 0),
                sparkMatches: matches,
                blindBoxDeck,
            });
        }
        catch {
            // 忽略单空间切换异常
        }
    },
    filterWishes() {
        const f = this.data.wishStatusFilter;
        const kw = (this.data.wishKeyword || "").trim().toLowerCase();
        const list = this.data.wishes.filter((w) => {
            if (f !== "all" && w.status !== f)
                return false;
            if (kw) {
                const text = `${w.title || ""} ${w.why_want_to_do || ""} ${w.target_time || ""} ${w.categoryLabel || ""}`.toLowerCase();
                if (!text.includes(kw))
                    return false;
            }
            return true;
        });
        this.setData({ filteredWishes: list });
    },
    filterMemories() {
        const kw = (this.data.memoryKeyword || "").trim().toLowerCase();
        const list = this.data.personalMemories.filter((m) => {
            if (!kw)
                return true;
            const text = `${m.title || ""} ${m.location || ""} ${m.occurred_at || ""} ${m.story || ""} ${m.feelings || ""}`.toLowerCase();
            return text.includes(kw);
        });
        const groups = [];
        for (const item of list) {
            const year = (item.occurred_at || "").slice(0, 4) || "未记年";
            const last = groups[groups.length - 1];
            if (last && last.year === year) {
                last.items.push(item);
            }
            else {
                groups.push({ year, items: [item] });
            }
        }
        this.setData({ filteredMemories: list, memoryYearGroups: groups });
    },
    onWishSearchInput(e) {
        this.setData({ wishKeyword: e.detail.value });
        this.filterWishes();
    },
    clearWishSearch() {
        this.setData({ wishKeyword: "" });
        this.filterWishes();
    },
    onMemorySearchInput(e) {
        this.setData({ memoryKeyword: e.detail.value });
        this.filterMemories();
    },
    clearMemorySearch() {
        this.setData({ memoryKeyword: "" });
        this.filterMemories();
    },
    onHide() {
        this.clearSealTimers();
    },
    onUnload() {
        this.clearSealTimers();
    },
    clearSealTimers() {
        if (this._sealTimer) {
            clearInterval(this._sealTimer);
            this._sealTimer = null;
        }
        if (this._sealBannerTimer) {
            clearTimeout(this._sealBannerTimer);
            this._sealBannerTimer = null;
        }
        if (this.data.sealingWishId) {
            this.setData({ sealingWishId: "", sealDeg: 0 });
        }
    },
    switchMainTab(e) {
        const tab = e.currentTarget.dataset.tab;
        this.setData({ activeTab: tab });
    },
    switchMySubTab(e) {
        const sub = e.currentTarget.dataset.sub;
        const patch = { mySubTab: sub };
        if (sub === "memories")
            patch.myMemPlusOne = 0;
        this.setData(patch);
    },
    switchOurSubTab(e) {
        const sub = e.currentTarget.dataset.sub;
        const patch = { ourSubTab: sub };
        if (sub === "experiences")
            patch.ourExpPlusOne = 0;
        this.setData(patch);
    },
    /** 方案 C：列表项长按 0.8 秒蓄力盖章，压印归档进经历 */
    onSealTouchStart(e) {
        const id = e.currentTarget.dataset.id;
        const kind = e.currentTarget.dataset.kind === "shared" ? "shared" : "personal";
        if (!id || this._sealInFlight || this.data.stampedWishId)
            return;
        if (this._sealTimer) {
            clearInterval(this._sealTimer);
            this._sealTimer = null;
        }
        const t = e.touches && e.touches[0];
        this._sealStartAt = Date.now();
        this._sealTouchX = t ? t.clientX : 0;
        this._sealTouchY = t ? t.clientY : 0;
        this._sealCancelledByScroll = false;
        this.setData({
            sealingWishId: id,
            sealingKind: kind,
            sealDeg: 10,
        });
        const HOLD_MS = 800;
        this._sealTimer = setInterval(() => {
            const elapsed = Date.now() - this._sealStartAt;
            const deg = Math.min(360, Math.round((elapsed / HOLD_MS) * 360));
            this.setData({ sealDeg: deg });
            if (elapsed >= HOLD_MS) {
                clearInterval(this._sealTimer);
                this._sealTimer = null;
                this.completeListSeal(id, kind);
            }
        }, 20);
    },
    onSealTouchMove(e) {
        if (!this.data.sealingWishId || !e.touches || !e.touches.length)
            return;
        const dx = Math.abs(e.touches[0].clientX - this._sealTouchX);
        const dy = Math.abs(e.touches[0].clientY - this._sealTouchY);
        if (dx > 18 || dy > 18) {
            this._sealCancelledByScroll = true;
            this.cancelListSeal(false);
        }
    },
    onSealTouchEnd() {
        if (!this.data.sealingWishId)
            return;
        const elapsed = Date.now() - (this._sealStartAt || 0);
        this.cancelListSeal(!this._sealCancelledByScroll && elapsed < 760);
    },
    onSealTouchCancel() {
        this.cancelListSeal(false);
    },
    cancelListSeal(showHint) {
        if (this._sealTimer) {
            clearInterval(this._sealTimer);
            this._sealTimer = null;
        }
        if (this.data.sealingWishId) {
            this.setData({ sealingWishId: "", sealDeg: 0 });
        }
        if (showHint) {
            wx.showToast({ title: "长按 0.8 秒盖章，即可转入经历", icon: "none" });
        }
    },
    async completeListSeal(wishId, kind) {
        if (this._sealInFlight)
            return;
        const targetWish = kind === "personal"
            ? this.data.wishes.find((w) => w.id === wishId)
            : [...this.data.ourWishesList, ...this.data.ourPlansList].find((w) => w.id === wishId);
        if (!targetWish) {
            this.setData({ sealingWishId: "", sealDeg: 0 });
            return;
        }
        this._sealInFlight = true;
        const today = todayStr();
        const stampDate = today.replace(/-/g, ".");
        // 1. 蓄力满 0.8 秒瞬间：盖章落墨 + 暖金微光扫过卡片
        this.setData({
            sealingWishId: "",
            sealDeg: 0,
            stampedWishId: wishId,
            stampedDate: stampDate,
        });
        try {
            let res;
            if (kind === "personal") {
                const defaultStory = (targetWish.why_want_to_do || "").trim() ||
                    (targetWish.description || "").trim() ||
                    `在 ${today} 亲手实现了这份愿望，盖章封存进我的人生图鉴。`;
                res = await (0, api_1.createPersonalMemory)({
                    linkedWishId: targetWish.id,
                    title: targetWish.title,
                    categoryKey: targetWish.category_key || "experience-life",
                    occurredAt: today,
                    location: "",
                    story: defaultStory,
                    feelings: "",
                    photos: targetWish.cover_image ? [targetWish.cover_image] : [],
                    markWishExperienced: true,
                });
            }
            else {
                const defaultSummary = (targetWish.description || "").trim() ||
                    (targetWish.plan_notes || "").trim() ||
                    `在 ${today} 一起完成了这份共同愿望，盖章留存进我们的共同图鉴。`;
                res = await (0, api_1.createSharedExperience)(this.data.selectedSpaceId, {
                    linkedSharedWishId: targetWish.id,
                    title: targetWish.title,
                    experienceType: this.data.currentSpace?.space_type === "family"
                        ? "family_trip"
                        : "shared_event",
                    occurredAt: today,
                    location: "",
                    summary: defaultSummary,
                    myReflection: "",
                    mediaUrls: targetWish.cover_image ? [targetWish.cover_image] : [],
                });
            }
            // 2. 让印章与微光停留 520ms 后，卡片温柔折叠收起
            setTimeout(() => {
                this.setData({ collapsingWishId: wishId });
            }, 520);
            // 3. 刷新列表、点亮「经历」+1 角标、弹出底部轻补录条
            setTimeout(async () => {
                if (kind === "personal") {
                    await this.loadData();
                }
                else if (this.data.selectedSpaceId) {
                    await this.loadSelectedSpace(this.data.selectedSpaceId);
                }
                const banner = {
                    kind,
                    memoryId: res?.id || "",
                    spaceId: kind === "shared" ? this.data.selectedSpaceId : "",
                    archiveNo: res?.archiveNo || "",
                    title: targetWish.title,
                };
                this.setData({
                    stampedWishId: "",
                    collapsingWishId: "",
                    myMemPlusOne: kind === "personal"
                        ? this.data.myMemPlusOne + 1
                        : this.data.myMemPlusOne,
                    ourExpPlusOne: kind === "shared"
                        ? this.data.ourExpPlusOne + 1
                        : this.data.ourExpPlusOne,
                    sealedBanner: banner,
                });
                if (this._sealBannerTimer)
                    clearTimeout(this._sealBannerTimer);
                this._sealBannerTimer = setTimeout(() => {
                    this.setData({ sealedBanner: null });
                }, 9000);
                this._sealInFlight = false;
            }, 820);
        }
        catch (err) {
            this._sealInFlight = false;
            this.setData({ stampedWishId: "", collapsingWishId: "" });
            wx.showToast({ title: err?.message || "归档失败，请重试", icon: "none" });
        }
    },
    openSealedBannerDetail() {
        const b = this.data.sealedBanner;
        if (!b || !b.memoryId)
            return;
        if (this._sealBannerTimer) {
            clearTimeout(this._sealBannerTimer);
            this._sealBannerTimer = null;
        }
        this.setData({ sealedBanner: null });
        const extra = b.kind === "shared" && b.spaceId ? `&spaceId=${b.spaceId}` : "";
        wx.navigateTo({
            url: `/pages/memory-detail/memory-detail?id=${b.memoryId}&kind=${b.kind}${extra}&justSealed=1`,
        });
    },
    dismissSealedBanner() {
        if (this._sealBannerTimer) {
            clearTimeout(this._sealBannerTimer);
            this._sealBannerTimer = null;
        }
        this.setData({ sealedBanner: null });
    },
    /** 顶部一行极简速记个人愿望（免弹大抽屉） */
    onQuickWishInput(e) {
        this.setData({ quickWishTitle: e.detail.value });
    },
    async onQuickAddWish() {
        const title = (this.data.quickWishTitle || "").trim();
        if (!title || this.data.quickAdding)
            return;
        this.setData({ quickAdding: true });
        try {
            await (0, api_1.createPersonalWish)({ title });
            this.setData({ quickWishTitle: "" });
            wx.showToast({ title: "已记入愿望", icon: "success" });
            await this.loadData();
        }
        catch (err) {
            wx.showToast({ title: err?.message || "记入失败", icon: "none" });
        }
        finally {
            this.setData({ quickAdding: false });
        }
    },
    /** 共同愿望列表直接「一步点亮心动」（免进二级页） */
    async onQuickHeartSharedWish(e) {
        const wishId = e.currentTarget.dataset.id;
        if (!wishId)
            return;
        try {
            await (0, api_1.voteSharedWish)(wishId, "interested");
            wx.showToast({ title: "♥ 已表达心动", icon: "none" });
            await this.loadSelectedSpace(this.data.selectedSpaceId);
        }
        catch (err) {
            wx.showToast({ title: err?.message || "操作失败", icon: "none" });
        }
    },
    /** 打开/关闭默契盲盒抽屉 */
    openBlindBox() {
        this.setData({ showBlindBoxModal: true, latestMatchTitle: "" });
    },
    /** 默契盲盒：悄悄点亮或取消 */
    async onToggleBlindBoxItem(e) {
        const idx = Number(e.currentTarget.dataset.idx);
        const item = this.data.blindBoxDeck[idx];
        if (!item || !this.data.selectedSpaceId)
            return;
        try {
            const res = await (0, api_1.toggleSpaceSpark)(this.data.selectedSpaceId, {
                experienceId: item.id,
                title: item.title,
                coverImage: item.coverImage,
                categoryKey: item.categoryKey,
                description: item.description,
                targetTime: item.targetTime,
                budget: item.budget,
            });
            if (res.matched) {
                this.setData({ latestMatchTitle: item.title });
                wx.showToast({ title: "🎉 默契达成！已加入清单", icon: "none" });
            }
            else {
                wx.showToast({
                    title: res.active ? "已悄悄点亮，撞上才揭晓" : "已取消点亮",
                    icon: "none",
                });
            }
            await this.loadSelectedSpace(this.data.selectedSpaceId);
        }
        catch (err) {
            wx.showToast({ title: err?.message || "操作失败", icon: "none" });
        }
    },
    /** 新建共同愿望时点选「一句灵感芯片」直接填入 */
    onPickSharedWishChip(e) {
        this.setData({ "sharedWishForm.title": e.currentTarget.dataset.text || "" });
    },
    async onSelectSpace(e) {
        const id = e.currentTarget.dataset.id;
        if (id === this.data.selectedSpaceId)
            return;
        await this.loadSelectedSpace(id);
    },
    onFilterWishStatus(e) {
        this.setData({ wishStatusFilter: e.currentTarget.dataset.status });
        this.filterWishes();
    },
    openCreateWish() {
        this.setData({
            showWishModal: true,
            wishForm: { title: "", whyWantToDo: "", targetTime: "", budget: "" },
        });
    },
    openCreateMemory() {
        this.setData({
            showMemoryModal: true,
            memoryForm: {
                kind: "personal",
                experienceType: "shared_event",
                title: "",
                occurredAt: todayStr(),
                location: "",
                story: "",
                feelings: "",
                photos: [],
            },
        });
    },
    openCreateSharedExp() {
        this.setData({
            showMemoryModal: true,
            memoryForm: {
                kind: "shared",
                experienceType: "shared_event",
                title: "",
                occurredAt: todayStr(),
                location: "",
                story: "",
                feelings: "",
                photos: [],
            },
        });
    },
    openCreateFamilyExp() {
        this.setData({
            showMemoryModal: true,
            memoryForm: {
                kind: "shared",
                experienceType: "family_trip",
                title: "",
                occurredAt: todayStr(),
                location: "",
                story: "",
                feelings: "",
                photos: [],
            },
        });
    },
    openFutureModal() {
        this.setData({
            showFutureModal: true,
            editingFutureId: "",
            futureForm: { dimension: "goal_change", content: "" },
        });
    },
    openEditFuture(e) {
        const id = e.currentTarget.dataset.id;
        const target = this.data.futureNotes.find((n) => n.id === id);
        if (!target)
            return;
        this.setData({
            showFutureModal: true,
            editingFutureId: id,
            futureForm: {
                dimension: target.dimension || "goal_change",
                content: target.content || "",
            },
        });
    },
    onDeleteFuture(e) {
        const id = e.currentTarget.dataset.id;
        wx.showModal({
            title: "删除这条未来期许？",
            content: "删除后将从你的图鉴中移除。",
            confirmColor: "#9E3B33",
            success: async (res) => {
                if (!res.confirm)
                    return;
                try {
                    await (0, api_1.deleteLifeModel)(id);
                    wx.showToast({ title: "已删除", icon: "success" });
                    await this.loadData();
                }
                catch (err) {
                    wx.showToast({ title: err?.message || "删除失败", icon: "none" });
                }
            },
        });
    },
    openCreateSharedWish() {
        this.setData({
            showSharedWishModal: true,
            sharedWishForm: {
                title: "",
                description: "",
                targetTime: "",
                budget: "",
                status: this.data.ourSubTab === "plans" ? "准备中" : "讨论中",
            },
        });
    },
    openCreateSpace() {
        this.setData({
            showCreateSpaceModal: true,
            spaceForm: {
                spaceType: "couple",
                name: "",
                description: "",
                relationLabel: "发起人",
            },
        });
    },
    openJoinSpace() {
        this.setData({ showJoinModal: true, joinCode: "", joinRelation: "同行人" });
    },
    closeModals() {
        this.setData({
            showWishModal: false,
            showMemoryModal: false,
            showFutureModal: false,
            showSharedWishModal: false,
            showCreateSpaceModal: false,
            showJoinModal: false,
            showBlindBoxModal: false,
        });
    },
    noop() { },
    onWishFormInput(e) {
        this.setData({ [`wishForm.${e.currentTarget.dataset.field}`]: e.detail.value });
    },
    onSelectMemExpType(e) {
        this.setData({ "memoryForm.experienceType": e.currentTarget.dataset.type });
    },
    onMemoryDateChange(e) {
        this.setData({ "memoryForm.occurredAt": e.detail.value });
    },
    onMemoryInput(e) {
        this.setData({ [`memoryForm.${e.currentTarget.dataset.field}`]: e.detail.value });
    },
    chooseMemoryPhoto() {
        if (this.data.uploading)
            return;
        wx.chooseMedia({
            count: 4 - this.data.memoryForm.photos.length,
            mediaType: ["image"],
            sizeType: ["compressed"],
            success: async (res) => {
                const files = res.tempFiles || [];
                if (!files.length)
                    return;
                this.setData({ uploading: true });
                try {
                    const urls = [...this.data.memoryForm.photos];
                    for (const f of files)
                        urls.push(await (0, api_1.uploadImageFile)(f.tempFilePath));
                    this.setData({ "memoryForm.photos": urls });
                }
                catch (err) {
                    wx.showToast({ title: err?.message || "上传失败", icon: "none" });
                }
                finally {
                    this.setData({ uploading: false });
                }
            },
        });
    },
    removeMemoryPhoto(e) {
        const idx = Number(e.currentTarget.dataset.idx);
        const next = this.data.memoryForm.photos.filter((_, i) => i !== idx);
        this.setData({ "memoryForm.photos": next });
    },
    async submitMemory() {
        const f = this.data.memoryForm;
        if (!f.title.trim() || !f.story.trim()) {
            wx.showToast({ title: "请填写经历标题与内容", icon: "none" });
            return;
        }
        this.setData({ submitting: true });
        try {
            let createdId = "";
            const kind = f.kind;
            if (f.kind === "personal") {
                const res = await (0, api_1.createPersonalMemory)({
                    title: f.title.trim(),
                    occurredAt: f.occurredAt,
                    location: f.location.trim(),
                    story: f.story.trim(),
                    feelings: f.feelings.trim(),
                    photos: f.photos,
                });
                createdId = res.id || "";
            }
            else {
                const res = await (0, api_1.createSharedExperience)(this.data.selectedSpaceId, {
                    experienceType: f.experienceType,
                    title: f.title.trim(),
                    occurredAt: f.occurredAt,
                    location: f.location.trim(),
                    summary: f.story.trim(),
                    myReflection: f.feelings.trim(),
                    mediaUrls: f.photos,
                });
                createdId = res.id || "";
            }
            this.closeModals();
            wx.showToast({ title: "已盖章封存进图鉴", icon: "success" });
            await this.loadData();
            if (createdId) {
                const extra = kind === "shared" && this.data.selectedSpaceId
                    ? `&spaceId=${this.data.selectedSpaceId}`
                    : "";
                wx.navigateTo({
                    url: `/pages/memory-detail/memory-detail?id=${createdId}&kind=${kind}${extra}&justSealed=1`,
                });
            }
        }
        catch (err) {
            wx.showToast({ title: err?.message || "保存失败", icon: "none" });
        }
        finally {
            this.setData({ submitting: false });
        }
    },
    onSelectFutureDim(e) {
        this.setData({ "futureForm.dimension": e.currentTarget.dataset.dim });
    },
    onFutureContentInput(e) {
        this.setData({ "futureForm.content": e.detail.value });
    },
    async submitFutureNote() {
        const f = this.data.futureForm;
        if (!f.content.trim()) {
            wx.showToast({ title: "请写下给未来的期许", icon: "none" });
            return;
        }
        try {
            if (this.data.editingFutureId) {
                await (0, api_1.updateLifeModel)(this.data.editingFutureId, f.content.trim(), true);
            }
            else {
                await (0, api_1.createLifeModel)({
                    dimension: f.dimension,
                    content: f.content.trim(),
                    sourceType: "explicit",
                });
            }
            this.closeModals();
            wx.showToast({ title: this.data.editingFutureId ? "已保存修改" : "已封存期许", icon: "success" });
            await this.loadData();
        }
        catch (err) {
            wx.showToast({ title: err?.message || "保存失败", icon: "none" });
        }
    },
    onSharedWishInput(e) {
        this.setData({ [`sharedWishForm.${e.currentTarget.dataset.field}`]: e.detail.value });
    },
    async submitSharedWish() {
        const f = this.data.sharedWishForm;
        if (!f.title.trim()) {
            wx.showToast({ title: "请填写想一起做的事", icon: "none" });
            return;
        }
        try {
            await (0, api_1.createSharedWish)(this.data.selectedSpaceId, {
                title: f.title.trim(),
                description: f.description.trim(),
                targetTime: f.targetTime.trim(),
                budget: f.budget.trim(),
                status: f.status,
            });
            this.closeModals();
            wx.showToast({ title: "已发布到共同图鉴", icon: "success" });
            await this.loadSelectedSpace(this.data.selectedSpaceId);
        }
        catch (err) {
            wx.showToast({ title: err?.message || "发布失败", icon: "none" });
        }
    },
    onSelectSpaceType(e) {
        this.setData({ "spaceForm.spaceType": e.currentTarget.dataset.type });
    },
    onSpaceFormInput(e) {
        this.setData({ [`spaceForm.${e.currentTarget.dataset.field}`]: e.detail.value });
    },
    onJoinCodeInput(e) {
        this.setData({ joinCode: e.detail.value });
    },
    onJoinRelationInput(e) {
        this.setData({ joinRelation: e.detail.value });
    },
    async onAdoptSpark(e) {
        const sparkId = e.currentTarget.dataset.id;
        const spark = curated_1.CO_EXPERIENCE_SPARKS.find((s) => s.id === sparkId);
        if (!spark)
            return;
        if (!this.data.selectedSpaceId) {
            const targetType = spark.spaceType === "family" ? "family" : "couple";
            this.setData({
                showCreateSpaceModal: true,
                spaceForm: {
                    spaceType: targetType,
                    name: targetType === "family" ? "我们家的共同清单" : "我们的情侣清单",
                    description: `从「${spark.title.slice(0, 18)}…」开始`,
                    relationLabel: targetType === "family" ? "家人" : "伴侣",
                },
            });
            return;
        }
        try {
            await (0, api_1.createSharedWish)(this.data.selectedSpaceId, {
                title: spark.title,
                description: `${spark.subtitle}。${spark.whyTogether}`,
                coverImage: spark.coverImage,
                targetTime: spark.targetTime,
                budget: spark.budget,
                planNotes: spark.planNotes,
                status: "讨论中",
            });
            wx.showToast({ title: "已提议到共同愿望", icon: "success" });
            this.setData({ ourSubTab: "wishes" });
            await this.loadSelectedSpace(this.data.selectedSpaceId);
        }
        catch (err) {
            wx.showToast({ title: err?.message || "添加失败", icon: "none" });
        }
    },
    async submitCreateWish() {
        const f = this.data.wishForm;
        if (!f.title.trim()) {
            wx.showToast({ title: "请填写愿望标题", icon: "none" });
            return;
        }
        this.setData({ submitting: true });
        try {
            await (0, api_1.createPersonalWish)({
                title: f.title.trim(),
                whyWantToDo: f.whyWantToDo,
                targetTime: f.targetTime,
                budget: f.budget,
            });
            this.closeModals();
            wx.showToast({ title: "已收入我的图鉴", icon: "success" });
            await this.loadData();
        }
        catch (err) {
            wx.showToast({ title: err?.message || "创建失败", icon: "none" });
        }
        finally {
            this.setData({ submitting: false });
        }
    },
    async submitCreateSpace() {
        const f = this.data.spaceForm;
        if (!f.name.trim()) {
            wx.showToast({ title: "请填写共同图鉴名称", icon: "none" });
            return;
        }
        this.setData({ submitting: true });
        try {
            const res = await (0, api_1.createAtlasSpace)({
                name: f.name.trim(),
                spaceType: f.spaceType,
                description: f.description,
                relationLabel: f.relationLabel,
            });
            this.closeModals();
            wx.showToast({ title: "共同清单已开启", icon: "success" });
            await this.loadData();
            this.setData({ activeTab: "our", selectedSpaceId: res.id });
            await this.loadSelectedSpace(res.id);
        }
        catch (err) {
            wx.showToast({ title: err?.message || "创建失败", icon: "none" });
        }
        finally {
            this.setData({ submitting: false });
        }
    },
    async submitJoinSpace() {
        const code = this.data.joinCode.trim();
        if (!code) {
            wx.showToast({ title: "请输入邀请码", icon: "none" });
            return;
        }
        this.setData({ submitting: true });
        try {
            const res = await (0, api_1.joinAtlasSpaceByCode)(code, this.data.joinRelation);
            this.closeModals();
            wx.showToast({
                title: res.alreadyMember
                    ? `你已在《${res.spaceName}》中`
                    : `已加入《${res.spaceName}》`,
                icon: "success",
            });
            await this.loadData();
            wx.navigateTo({
                url: `/pages/space-detail/space-detail?id=${res.spaceId}`,
            });
        }
        catch (err) {
            wx.showToast({ title: err?.message || "加入失败", icon: "none" });
        }
        finally {
            this.setData({ submitting: false });
        }
    },
    goWishDetail(e) {
        wx.navigateTo({
            url: `/pages/wish-detail/wish-detail?id=${e.currentTarget.dataset.id}`,
        });
    },
    goSpaceDetail(e) {
        wx.navigateTo({
            url: `/pages/space-detail/space-detail?id=${e.currentTarget.dataset.id}`,
        });
    },
    goSharedWishDetail(e) {
        wx.navigateTo({
            url: `/pages/shared-wish-detail/shared-wish-detail?id=${e.currentTarget.dataset.id}`,
        });
    },
    goMemoryDetail(e) {
        const { id, kind } = e.currentTarget.dataset;
        const extra = kind === "shared" && this.data.selectedSpaceId ? `&spaceId=${this.data.selectedSpaceId}` : "";
        wx.navigateTo({
            url: `/pages/memory-detail/memory-detail?id=${id}&kind=${kind}${extra}`,
        });
    },
});
