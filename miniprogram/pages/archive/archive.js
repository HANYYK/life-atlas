"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const api_1 = require("../../services/api");
const config_1 = require("../../services/config");
function resolveUrl(url) {
    if (!url)
        return "";
    return url.startsWith("/") ? `${config_1.API_BASE_URL}${url}` : url;
}
function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}
Page({
    data: {
        isLoggedIn: false,
        loading: true,
        viewMode: "timeline",
        sourceFilter: "all",
        familyTypeFilter: "all",
        keyword: "",
        familyTypes: config_1.FAMILY_EXPERIENCE_TYPES,
        allItems: [],
        filteredItems: [],
        photoTiles: [],
        spaces: [],
        allCount: 0,
        personalCount: 0,
        sharedCount: 0,
        showCreateModal: false,
        uploading: false,
        submitting: false,
        form: {
            kind: "personal",
            spaceId: "",
            experienceType: "shared_event",
            title: "",
            occurredAt: todayStr(),
            location: "",
            story: "",
            feelings: "",
            photos: [],
        },
    },
    async onShow() {
        if (!(0, api_1.hasAuthSession)()) {
            this.setData({ isLoggedIn: false, loading: false });
            return;
        }
        await this.loadArchives();
    },
    async onPullDownRefresh() {
        if ((0, api_1.hasAuthSession)()) {
            await this.loadArchives();
        }
        wx.stopPullDownRefresh();
    },
    goAuthPage() {
        (0, api_1.navigateToAuthPage)();
    },
    async loadArchives() {
        this.setData({ loading: true, isLoggedIn: true });
        try {
            await (0, api_1.ensureSession)(false);
            const [archRes, spaceRes] = await Promise.all([
                (0, api_1.fetchAllArchives)(),
                (0, api_1.fetchMySpaces)(),
            ]);
            const personalItems = (archRes.personalMemories || []).map((m) => {
                const photos = (m.photos || []).map(resolveUrl);
                return {
                    uid: `p_${m.id}`,
                    id: m.id,
                    kind: "personal",
                    archiveNo: m.archive_no || "LA-ARCHIVE",
                    title: m.title,
                    occurredAt: m.occurred_at || "",
                    location: m.location || "",
                    excerpt: m.story || m.feelings || "",
                    coverPhoto: photos[0] || "",
                    photos,
                    photoCount: photos.length,
                    spaceName: "My Atlas 个人档案",
                    typeLabel: "个人经历",
                    experienceType: "personal",
                    reflections: [],
                };
            });
            const sharedItems = (archRes.sharedExperiences || []).map((s) => {
                const photos = (s.media || []).map((md) => resolveUrl(md.media_url));
                return {
                    uid: `s_${s.id}`,
                    id: s.id,
                    kind: "shared",
                    archiveNo: s.archive_no || "OUR-ARCHIVE",
                    title: s.title,
                    occurredAt: s.occurred_at || "",
                    location: s.location || "",
                    excerpt: s.summary || "",
                    coverPhoto: photos[0] || "",
                    photos,
                    photoCount: photos.length,
                    spaceName: s.space_name || "共同图鉴",
                    typeLabel: config_1.FAMILY_EXP_TYPE_LABEL[s.experience_type] || "共同体验",
                    experienceType: s.experience_type || "shared_event",
                    reflections: s.reflections || [],
                };
            });
            const allItems = [...personalItems, ...sharedItems].sort((a, b) => (b.occurredAt || "").localeCompare(a.occurredAt || ""));
            const spaces = spaceRes.spaces || [];
            this.setData({
                allItems,
                spaces,
                allCount: allItems.length,
                personalCount: personalItems.length,
                sharedCount: sharedItems.length,
                "form.spaceId": this.data.form.spaceId || (spaces[0]?.id || ""),
            });
            this.applyFilters();
        }
        catch (err) {
            if (err?.code !== "AUTH_REQUIRED") {
                wx.showToast({ title: err?.message || "档案加载失败", icon: "none" });
            }
        }
        finally {
            this.setData({ loading: false });
        }
    },
    applyFilters() {
        const { allItems, sourceFilter, familyTypeFilter, keyword } = this.data;
        const kw = keyword.trim().toLowerCase();
        const filtered = allItems.filter((item) => {
            if (sourceFilter !== "all" && item.kind !== sourceFilter)
                return false;
            if (sourceFilter !== "personal" &&
                familyTypeFilter !== "all" &&
                item.experienceType !== familyTypeFilter) {
                return false;
            }
            if (kw) {
                const reflNames = (item.reflections || [])
                    .map((r) => `${r.nickname || ""} ${r.personal_reflection || ""}`)
                    .join(" ");
                const haystack = `${item.title} ${item.location} ${item.occurredAt} ${item.spaceName} ${item.excerpt} ${reflNames}`.toLowerCase();
                if (!haystack.includes(kw))
                    return false;
            }
            return true;
        });
        const photoTiles = [];
        for (const item of filtered) {
            (item.photos || []).forEach((url, idx) => {
                photoTiles.push({
                    key: `${item.uid}_${idx}`,
                    memoryId: item.id,
                    kind: item.kind,
                    url,
                    title: item.title,
                    occurredAt: item.occurredAt,
                    sourceLabel: item.kind === "personal" ? "个人档案" : `${item.spaceName} · ${item.typeLabel}`,
                });
            });
        }
        this.setData({ filteredItems: filtered, photoTiles });
    },
    switchViewMode(e) {
        this.setData({ viewMode: e.currentTarget.dataset.mode });
    },
    onSelectSource(e) {
        this.setData({
            sourceFilter: e.currentTarget.dataset.source,
            familyTypeFilter: "all",
        });
        this.applyFilters();
    },
    onSelectFamilyType(e) {
        this.setData({ familyTypeFilter: e.currentTarget.dataset.type });
        this.applyFilters();
    },
    onKeywordInput(e) {
        this.setData({ keyword: e.detail.value });
        this.applyFilters();
    },
    clearKeyword() {
        this.setData({ keyword: "" });
        this.applyFilters();
    },
    goMemoryDetail(e) {
        const { id, kind } = e.currentTarget.dataset;
        wx.navigateTo({
            url: `/pages/memory-detail/memory-detail?id=${id}&kind=${kind}`,
        });
    },
    openCreateModal() {
        if (!(0, api_1.hasAuthSession)()) {
            (0, api_1.navigateToAuthPage)();
            return;
        }
        this.setData({
            showCreateModal: true,
            form: {
                kind: "personal",
                spaceId: this.data.spaces[0]?.id || "",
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
    closeCreateModal() {
        this.setData({ showCreateModal: false });
    },
    noop() { },
    onSelectFormKind(e) {
        this.setData({ "form.kind": e.currentTarget.dataset.kind });
    },
    onSelectFormSpace(e) {
        this.setData({ "form.spaceId": e.currentTarget.dataset.id });
    },
    onSelectFormExpType(e) {
        this.setData({ "form.experienceType": e.currentTarget.dataset.type });
    },
    onDateChange(e) {
        this.setData({ "form.occurredAt": e.detail.value });
    },
    onFormInput(e) {
        const field = e.currentTarget.dataset.field;
        this.setData({ [`form.${field}`]: e.detail.value });
    },
    chooseAndUploadPhoto() {
        if (this.data.uploading)
            return;
        wx.chooseMedia({
            count: Math.max(1, 6 - this.data.form.photos.length),
            mediaType: ["image"],
            sizeType: ["compressed"],
            sourceType: ["album", "camera"],
            success: async (res) => {
                const files = res.tempFiles || [];
                if (!files.length)
                    return;
                this.setData({ uploading: true });
                try {
                    const uploadedUrls = [...this.data.form.photos];
                    for (const f of files) {
                        const url = await (0, api_1.uploadImageFile)(f.tempFilePath);
                        uploadedUrls.push(url);
                    }
                    this.setData({ "form.photos": uploadedUrls });
                    wx.showToast({ title: "照片已上传", icon: "success" });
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
    removePhoto(e) {
        const idx = Number(e.currentTarget.dataset.idx);
        const next = this.data.form.photos.filter((_, i) => i !== idx);
        this.setData({ "form.photos": next });
    },
    async submitArchive() {
        const f = this.data.form;
        if (!f.title.trim() || !f.story.trim()) {
            wx.showToast({ title: "请填写标题和经历内容", icon: "none" });
            return;
        }
        if (f.kind === "shared" && !f.spaceId) {
            wx.showToast({ title: "请先创建或加入一座共同图鉴", icon: "none" });
            return;
        }
        this.setData({ submitting: true });
        try {
            if (f.kind === "personal") {
                await (0, api_1.createPersonalMemory)({
                    title: f.title.trim(),
                    occurredAt: f.occurredAt,
                    location: f.location.trim(),
                    story: f.story.trim(),
                    feelings: f.feelings.trim(),
                    photos: f.photos,
                });
            }
            else {
                await (0, api_1.createSharedExperience)(f.spaceId, {
                    title: f.title.trim(),
                    experienceType: f.experienceType,
                    occurredAt: f.occurredAt,
                    location: f.location.trim(),
                    summary: f.story.trim(),
                    myReflection: f.feelings.trim(),
                    mediaUrls: f.photos,
                });
            }
            this.closeCreateModal();
            wx.showToast({ title: "已封存进人生档案", icon: "success" });
            await this.loadArchives();
        }
        catch (err) {
            wx.showToast({ title: err?.message || "保存失败", icon: "none" });
        }
        finally {
            this.setData({ submitting: false });
        }
    },
});
