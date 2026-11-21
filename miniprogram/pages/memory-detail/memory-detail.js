"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const api_1 = require("../../services/api");
const config_1 = require("../../services/config");
function resolveUrl(url) {
    if (!url)
        return "";
    return url.startsWith("/") ? `${config_1.API_BASE_URL}${url}` : url;
}
/** Canvas 文本自动折行辅助函数 */
function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const chars = Array.from(text || "");
    let line = "";
    let lineCount = 0;
    let curY = y;
    for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        if (ch === "\n") {
            ctx.fillText(line, x, curY);
            line = "";
            curY += lineHeight;
            lineCount++;
            if (lineCount >= maxLines)
                return curY;
            continue;
        }
        const testLine = line + ch;
        if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
            if (lineCount + 1 >= maxLines) {
                ctx.fillText(line.slice(0, -1) + "…", x, curY);
                return curY + lineHeight;
            }
            ctx.fillText(line, x, curY);
            line = ch;
            curY += lineHeight;
            lineCount++;
        }
        else {
            line = testLine;
        }
    }
    if (line) {
        ctx.fillText(line, x, curY);
        curY += lineHeight;
    }
    return curY;
}
Page({
    data: {
        memoryId: "",
        kind: "personal",
        spaceId: "",
        justSealed: false,
        loading: true,
        errorMsg: "",
        currentUserId: "",
        currentNickname: "",
        record: null,
        familyTypes: config_1.FAMILY_EXPERIENCE_TYPES,
        myMood: "",
        myReflection: "",
        savingReflection: false,
        uploading: false,
        showEditModal: false,
        savingEdit: false,
        editForm: {
            title: "",
            experienceType: "shared_event",
            occurredAt: "",
            location: "",
            story: "",
            feelings: "",
            photos: [],
        },
        generatingCard: false,
        cardImagePath: "",
    },
    async onLoad(options) {
        const justSealed = options?.justSealed === "1";
        this.setData({
            memoryId: options?.id || "",
            kind: options?.kind === "shared" ? "shared" : "personal",
            spaceId: options?.spaceId || "",
            justSealed,
        });
        if (!this.data.memoryId) {
            this.setData({ loading: false, errorMsg: "缺少档案编号" });
            return;
        }
        await this.loadRecord();
    },
    onShareAppMessage() {
        const r = this.data.record;
        return {
            title: r
                ? `Life Atlas 档案 · ${r.title} (${r.occurredAt})`
                : "Life Atlas｜人生图鉴 · 留存真实的人生经历",
            path: this.data.kind === "shared" && this.data.spaceId
                ? `/pages/space-detail/space-detail?id=${this.data.spaceId}`
                : "/pages/home/home",
        };
    },
    async loadRecord() {
        this.setData({ loading: true, errorMsg: "" });
        try {
            await (0, api_1.ensureSession)();
            const meRes = await (0, api_1.fetchMe)();
            const currentUserId = meRes.user?.id || "";
            const currentNickname = meRes.user?.nickname || "旅人";
            this.setData({ currentUserId, currentNickname });
            if (this.data.kind === "personal") {
                const res = await (0, api_1.fetchPersonalMemoryDetail)(this.data.memoryId);
                const m = res.memory;
                this.setData({
                    record: {
                        id: m.id,
                        archiveNo: m.archive_no,
                        title: m.title,
                        occurredAt: m.occurred_at,
                        stampDate: String(m.occurred_at || "").replace(/-/g, "."),
                        location: m.location || "",
                        story: m.story || "",
                        feelings: m.feelings || "",
                        rawPhotos: m.photos || [],
                        photos: (m.photos || []).map(resolveUrl),
                        reflections: [],
                        spaceName: "我的人生",
                        typeLabel: "个人经历",
                        experienceType: "personal",
                        canDelete: true,
                    },
                });
            }
            else {
                let target = null;
                let spaceName = "共同图鉴";
                if (this.data.spaceId) {
                    const spRes = await (0, api_1.fetchSpaceDetail)(this.data.spaceId);
                    spaceName = spRes.space?.name || "共同图鉴";
                    target = (spRes.experiences || []).find((e) => e.id === this.data.memoryId);
                }
                if (!target) {
                    const archRes = await (0, api_1.fetchAllArchives)();
                    target = (archRes.sharedExperiences || []).find((e) => e.id === this.data.memoryId);
                    if (target?.space_name)
                        spaceName = target.space_name;
                    if (target?.space_id)
                        this.setData({ spaceId: target.space_id });
                }
                if (!target) {
                    this.setData({ errorMsg: "未找到该共同经历或你已不在该图鉴中" });
                    return;
                }
                const reflections = target.reflections || [];
                const mine = reflections.find((r) => r.user_id === currentUserId);
                this.setData({
                    record: {
                        id: target.id,
                        archiveNo: target.archive_no,
                        title: target.title,
                        occurredAt: target.occurred_at,
                        stampDate: String(target.occurred_at || "").replace(/-/g, "."),
                        location: target.location || "",
                        story: target.summary || "",
                        feelings: "",
                        rawPhotos: [],
                        photos: (target.media || []).map((md) => resolveUrl(md.media_url)),
                        reflections,
                        spaceName,
                        typeLabel: config_1.FAMILY_EXP_TYPE_LABEL[target.experience_type] || "共同体验",
                        experienceType: target.experience_type || "shared_event",
                        canDelete: Boolean(target.canDelete),
                    },
                    myReflection: mine?.personal_reflection || "",
                    myMood: mine?.mood || "",
                });
            }
        }
        catch (err) {
            this.setData({ errorMsg: err?.message || "读取档案失败" });
        }
        finally {
            this.setData({ loading: false });
        }
    },
    goBack() {
        wx.navigateBack({ delta: 1 });
    },
    noop() { },
    openEditModal() {
        const r = this.data.record;
        if (!r)
            return;
        this.setData({
            showEditModal: true,
            editForm: {
                title: r.title || "",
                experienceType: r.experienceType || "shared_event",
                occurredAt: r.occurredAt || "",
                location: r.location || "",
                story: r.story || "",
                feelings: r.feelings || "",
                photos: [...(r.rawPhotos || [])],
            },
        });
    },
    closeEditModal() {
        this.setData({ showEditModal: false });
    },
    onEditInput(e) {
        this.setData({ [`editForm.${e.currentTarget.dataset.field}`]: e.detail.value });
    },
    onEditDateChange(e) {
        this.setData({ "editForm.occurredAt": e.detail.value });
    },
    onSelectEditExpType(e) {
        this.setData({ "editForm.experienceType": e.currentTarget.dataset.type });
    },
    chooseEditPhoto() {
        if (this.data.uploading)
            return;
        wx.chooseMedia({
            count: Math.max(1, 6 - this.data.editForm.photos.length),
            mediaType: ["image"],
            sizeType: ["compressed"],
            success: async (res) => {
                const files = res.tempFiles || [];
                if (!files.length)
                    return;
                this.setData({ uploading: true });
                try {
                    const urls = [...this.data.editForm.photos];
                    for (const f of files) {
                        urls.push(await (0, api_1.uploadImageFile)(f.tempFilePath));
                    }
                    this.setData({ "editForm.photos": urls });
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
    removeEditPhoto(e) {
        const idx = Number(e.currentTarget.dataset.idx);
        const next = this.data.editForm.photos.filter((_, i) => i !== idx);
        this.setData({ "editForm.photos": next });
    },
    async submitEditRecord() {
        const f = this.data.editForm;
        if (!f.title.trim() || !f.story.trim()) {
            wx.showToast({ title: "标题和经历内容不能为空", icon: "none" });
            return;
        }
        this.setData({ savingEdit: true });
        try {
            if (this.data.kind === "personal") {
                await (0, api_1.updatePersonalMemory)(this.data.memoryId, {
                    title: f.title.trim(),
                    occurredAt: f.occurredAt,
                    location: f.location.trim(),
                    story: f.story.trim(),
                    feelings: f.feelings.trim(),
                    photos: f.photos,
                });
            }
            else {
                await (0, api_1.updateSharedExperience)(this.data.memoryId, {
                    title: f.title.trim(),
                    experienceType: f.experienceType,
                    occurredAt: f.occurredAt,
                    location: f.location.trim(),
                    summary: f.story.trim(),
                });
            }
            this.setData({ showEditModal: false });
            wx.showToast({ title: "已保存修改", icon: "success" });
            await this.loadRecord();
        }
        catch (err) {
            wx.showToast({ title: err?.message || "保存失败", icon: "none" });
        }
        finally {
            this.setData({ savingEdit: false });
        }
    },
    onDeleteSharedExperience() {
        wx.showModal({
            title: "删除这份共同经历？",
            content: "仅记录发起人、创建者或管理员可删除，删除后不可恢复。",
            confirmColor: "#9E3B33",
            success: async (res) => {
                if (!res.confirm)
                    return;
                try {
                    await (0, api_1.deleteSharedExperience)(this.data.memoryId);
                    wx.showToast({ title: "已删除", icon: "success" });
                    setTimeout(() => wx.navigateBack({ delta: 1 }), 450);
                }
                catch (err) {
                    wx.showToast({ title: err?.message || "暂无删除权限", icon: "none" });
                }
            },
        });
    },
    previewPhoto(e) {
        const current = e.currentTarget.dataset.url;
        wx.previewImage({
            current,
            urls: this.data.record?.photos || [current],
        });
    },
    onMoodInput(e) {
        this.setData({ myMood: e.detail.value });
    },
    onReflectionInput(e) {
        this.setData({ myReflection: e.detail.value });
    },
    async saveMyReflection() {
        if (!this.data.myReflection.trim()) {
            wx.showToast({ title: "请写下你的感受", icon: "none" });
            return;
        }
        this.setData({ savingReflection: true });
        try {
            await (0, api_1.saveSharedExperienceReflection)(this.data.memoryId, this.data.myReflection.trim(), this.data.myMood.trim());
            wx.showToast({ title: "已记录你的这一面回忆", icon: "success" });
            await this.loadRecord();
        }
        catch (err) {
            wx.showToast({ title: err?.message || "保存失败", icon: "none" });
        }
        finally {
            this.setData({ savingReflection: false });
        }
    },
    uploadSharedPhoto() {
        if (this.data.uploading)
            return;
        wx.chooseMedia({
            count: 3,
            mediaType: ["image"],
            sizeType: ["compressed"],
            success: async (res) => {
                const files = res.tempFiles || [];
                if (!files.length)
                    return;
                this.setData({ uploading: true });
                try {
                    for (const f of files) {
                        const url = await (0, api_1.uploadImageFile)(f.tempFilePath);
                        await (0, api_1.attachSharedExperienceMedia)(this.data.memoryId, url, "");
                    }
                    wx.showToast({ title: "已补充到共同影像墙", icon: "success" });
                    await this.loadRecord();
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
    /** 使用微信小程序原生 Canvas 2D 绘制温暖纸本记忆明信片 */
    generateMemoryCard() {
        if (this.data.generatingCard || !this.data.record)
            return;
        this.setData({ generatingCard: true });
        const rec = this.data.record;
        const query = wx.createSelectorQuery();
        query
            .select("#memoryCardCanvas")
            .fields({ node: true, size: true })
            .exec((res) => {
            const canvas = res?.[0]?.node;
            if (!canvas) {
                this.setData({ generatingCard: false });
                wx.showToast({ title: "画布初始化失败", icon: "none" });
                return;
            }
            const dpr = 2;
            const W = 680;
            const H = 920;
            canvas.width = W * dpr;
            canvas.height = H * dpr;
            const ctx = canvas.getContext("2d");
            ctx.scale(dpr, dpr);
            // 1. 温暖米白纸底
            ctx.fillStyle = "#F6F3EC";
            ctx.fillRect(0, 0, W, H);
            // 2. 内页象牙白画框
            ctx.fillStyle = "#FCFBF8";
            ctx.fillRect(34, 34, W - 68, H - 68);
            ctx.strokeStyle = "#DED7CA";
            ctx.lineWidth = 2;
            ctx.strokeRect(34, 34, W - 68, H - 68);
            // 3. 刊头文字 + 右上角纸本邮戳圆印
            ctx.fillStyle = "#2B4236";
            ctx.font = "600 18px Georgia, serif";
            ctx.fillText(this.data.kind === "shared" ? "OUR ATLAS · 共同人生记忆卡" : "LIFE ATLAS · 人生图鉴记忆卡", 68, 92);
            ctx.fillStyle = "#8A847A";
            ctx.font = "16px Georgia, serif";
            ctx.fillText(`NO. ${rec.archiveNo || "LA-ARCHIVE"}`, 68, 122);
            // 绘制复古圆形邮戳
            ctx.save();
            ctx.translate(W - 118, 108);
            ctx.rotate(-0.16);
            ctx.strokeStyle = this.data.kind === "shared" ? "rgba(75,94,109,0.72)" : "rgba(43,66,54,0.72)";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(0, 0, 48, 0, Math.PI * 2);
            ctx.stroke();
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(0, 0, 41, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = this.data.kind === "shared" ? "#4B5E6D" : "#2B4236";
            ctx.textAlign = "center";
            ctx.font = "600 17px Georgia, sans-serif";
            ctx.fillText(this.data.kind === "shared" ? "共同珍藏" : "已亲历", 0, 4);
            ctx.font = "12px sans-serif";
            ctx.fillText(rec.stampDate || rec.occurredAt || "", 0, 23);
            ctx.restore();
            ctx.textAlign = "left";
            // 细分割线
            ctx.strokeStyle = "#E2DCD0";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(68, 152);
            ctx.lineTo(W - 68, 152);
            ctx.stroke();
            // 4. 经历主标题
            ctx.fillStyle = "#1C1B18";
            ctx.font = "bold 32px Georgia, sans-serif";
            let y = drawWrappedText(ctx, rec.title, 68, 208, W - 136, 46, 2);
            // 5. 时间与地点元信息
            ctx.fillStyle = "#8C6B48";
            ctx.font = "21px sans-serif";
            const meta = `${rec.occurredAt}${rec.location ? "  ·  " + rec.location : ""}  ·  ${this.data.kind === "shared" ? rec.spaceName : "我的人生"}`;
            ctx.fillText(meta, 68, y + 14);
            y += 58;
            // 6. 正文故事摘要
            ctx.fillStyle = "#3A3732";
            ctx.font = "23px sans-serif";
            const storyMaxLines = this.data.kind === "shared" && rec.reflections.length >= 2 ? 4 : 6;
            y = drawWrappedText(ctx, rec.story, 68, y, W - 136, 36, storyMaxLines);
            // 7. 情感引文区：双人/家庭 >= 2 份独立感受时，自动绘制「双视角并排信笺」
            const quoteBoxY = Math.max(y + 24, 520);
            if (this.data.kind === "shared" && rec.reflections.length >= 2) {
                const r1 = rec.reflections[0];
                const r2 = rec.reflections[1];
                const colGap = 20;
                const colW = (W - 136 - colGap) / 2;
                const boxH = 240;
                // 左栏：第一位成员视角
                ctx.fillStyle = "#F3EFE6";
                ctx.fillRect(68, quoteBoxY, colW, boxH);
                ctx.fillStyle = "#2B4236";
                ctx.fillRect(68, quoteBoxY, colW, 5);
                ctx.fillStyle = "#2B4236";
                ctx.font = "600 19px sans-serif";
                ctx.fillText(`${r1.nickname || "TA"} 记住的一刻${r1.mood ? " · " + r1.mood : ""}`, 84, quoteBoxY + 38);
                ctx.fillStyle = "#3A3732";
                ctx.font = "20px sans-serif";
                drawWrappedText(ctx, `「${r1.personal_reflection}」`, 84, quoteBoxY + 74, colW - 32, 32, 4);
                // 右栏：第二位成员视角
                const rightX = 68 + colW + colGap;
                ctx.fillStyle = "#F0F2F4";
                ctx.fillRect(rightX, quoteBoxY, colW, boxH);
                ctx.fillStyle = "#4B5E6D";
                ctx.fillRect(rightX, quoteBoxY, colW, 5);
                ctx.fillStyle = "#4B5E6D";
                ctx.font = "600 19px sans-serif";
                ctx.fillText(`${r2.nickname || "我"} 记住的一刻${r2.mood ? " · " + r2.mood : ""}`, rightX + 16, quoteBoxY + 38);
                ctx.fillStyle = "#3A3732";
                ctx.font = "20px sans-serif";
                drawWrappedText(ctx, `「${r2.personal_reflection}」`, rightX + 16, quoteBoxY + 74, colW - 32, 32, 4);
            }
            else {
                const quoteText = this.data.kind === "shared"
                    ? rec.reflections[0]
                        ? `${rec.reflections[0].nickname || "成员"}：「${rec.reflections[0].personal_reflection}」`
                        : "同一段经历，值得被不同人的眼睛各自记住。"
                    : rec.feelings || "把此刻真实地留存在人生图鉴里。";
                ctx.fillStyle = "#F3EFE6";
                ctx.fillRect(68, quoteBoxY, W - 136, 148);
                ctx.fillStyle = "#2B4236";
                ctx.fillRect(68, quoteBoxY, 6, 148);
                ctx.fillStyle = "#2B4236";
                ctx.font = "22px sans-serif";
                drawWrappedText(ctx, quoteText, 92, quoteBoxY + 46, W - 180, 36, 3);
            }
            // 8. 底部双人/个人落款
            ctx.strokeStyle = "#E2DCD0";
            ctx.beginPath();
            ctx.moveTo(68, H - 104);
            ctx.lineTo(W - 68, H - 104);
            ctx.stroke();
            const footerLeft = this.data.kind === "shared" && rec.reflections.length >= 2
                ? `共同记录：${rec.reflections[0].nickname || "TA"} & ${rec.reflections[1].nickname || "我"}`
                : `记录者：${this.data.currentNickname}`;
            ctx.fillStyle = "#57534C";
            ctx.font = "20px sans-serif";
            ctx.fillText(footerLeft, 68, H - 66);
            ctx.fillStyle = "#8A847A";
            ctx.font = "italic 17px Georgia, serif";
            ctx.textAlign = "right";
            ctx.fillText(this.data.kind === "shared" ? "两个人创造回忆，一家人留下共同人生" : "一个人探索世界", W - 68, H - 66);
            ctx.textAlign = "left";
            wx.canvasToTempFilePath({
                canvas,
                fileType: "png",
                quality: 1,
                success: (fileRes) => {
                    this.setData({
                        cardImagePath: fileRes.tempFilePath,
                        generatingCard: false,
                    });
                    wx.showToast({ title: "记忆卡片已生成", icon: "success" });
                },
                fail: () => {
                    this.setData({ generatingCard: false });
                    wx.showToast({ title: "导出记忆卡失败", icon: "none" });
                },
            });
        });
    },
    previewCardImage() {
        if (!this.data.cardImagePath)
            return;
        wx.previewImage({
            current: this.data.cardImagePath,
            urls: [this.data.cardImagePath],
        });
    },
    saveCardToAlbum() {
        if (!this.data.cardImagePath)
            return;
        wx.saveImageToPhotosAlbum({
            filePath: this.data.cardImagePath,
            success() {
                wx.showToast({ title: "已保存到手机相册", icon: "success" });
            },
            fail(err) {
                if (err?.errMsg?.includes("auth deny")) {
                    wx.showModal({
                        title: "需要相册保存权限",
                        content: "请在设置中允许保存到相册，以便珍藏你的人生记忆卡。",
                        confirmText: "去设置",
                        success(r) {
                            if (r.confirm)
                                wx.openSetting();
                        },
                    });
                }
                else {
                    wx.showToast({ title: "保存未完成", icon: "none" });
                }
            },
        });
    },
    onDeletePersonalMemory() {
        wx.showModal({
            title: "删除这份个人人生档案？",
            content: "删除后将无法恢复，请确认是否移除。",
            confirmColor: "#9E3B33",
            success: async (res) => {
                if (!res.confirm)
                    return;
                try {
                    await (0, api_1.deletePersonalMemory)(this.data.memoryId);
                    wx.showToast({ title: "已删除", icon: "success" });
                    setTimeout(() => wx.navigateBack({ delta: 1 }), 450);
                }
                catch (err) {
                    wx.showToast({ title: err?.message || "删除失败", icon: "none" });
                }
            },
        });
    },
});
