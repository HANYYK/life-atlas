"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadImageFile = exports.hasAuthSession = exports.exportMyPersonalData = exports.markNotificationsRead = exports.fetchNotifications = exports.requestAiLifeReview = exports.submitAiFeedback = exports.requestAiRecommendations = exports.submitAiInterview = exports.attachSharedExperienceMedia = exports.saveSharedExperienceReflection = exports.deleteSharedExperience = exports.updateSharedExperience = exports.createSharedExperience = exports.commentSharedWish = exports.voteSharedWish = exports.deleteSharedWish = exports.updateSharedWish = exports.fetchSharedWishDetail = exports.createSharedWish = exports.toggleSpaceSpark = exports.fetchSpaceSparks = exports.updateSpaceAiConsent = exports.removeSpaceMember = exports.leaveAtlasSpace = exports.deleteAtlasSpace = exports.fetchSpaceDetail = exports.joinAtlasSpaceByCode = exports.createAtlasSpace = exports.fetchMySpaces = exports.fetchAllArchives = exports.deletePersonalMemory = exports.updatePersonalMemory = exports.fetchPersonalMemoryDetail = exports.createPersonalMemory = exports.deletePersonalWish = exports.updatePersonalWish = exports.createPersonalWish = exports.fetchPersonalWishDetail = exports.fetchPersonalWishes = exports.deleteInterest = exports.toggleInterestShared = exports.addInterest = exports.deleteLifeModel = exports.updateLifeModel = exports.createLifeModel = exports.updateProfile = exports.fetchMe = exports.updateSecurityQuestion = exports.fetchActiveSessions = void 0;
exports.navigateToAuthPage = navigateToAuthPage;
exports.ensureSession = ensureSession;
exports.registerWithPassword = registerWithPassword;
exports.loginWithPassword = loginWithPassword;
exports.loginWithWechatPhone = loginWithWechatPhone;
exports.bindWechatPhone = bindWechatPhone;
exports.bindWechatOpenId = bindWechatOpenId;
exports.bindAccountCredentials = bindAccountCredentials;
exports.fetchRecoveryQuestion = fetchRecoveryQuestion;
exports.resetPasswordBySecurityAnswer = resetPasswordBySecurityAnswer;
exports.logoutCurrentSession = logoutCurrentSession;
exports.logoutOtherSessions = logoutOtherSessions;
exports.changeMyPassword = changeMyPassword;
exports.deleteMyAccount = deleteMyAccount;
exports.loginDemoAccount = loginDemoAccount;
exports.loginWithWechatCode = loginWithWechatCode;
const request_1 = require("./request");
Object.defineProperty(exports, "hasAuthSession", { enumerable: true, get: function () { return request_1.hasAuthSession; } });
Object.defineProperty(exports, "uploadImageFile", { enumerable: true, get: function () { return request_1.uploadImageFile; } });
/**
 * Life Atlas｜人生图鉴 微信小程序业务服务层
 * 所有页面组件禁止直接拼装 URL 或处理权限逻辑，统一通过本服务层调用真实服务端 API。
 */
/** 获取当前设备标签（用于多设备会话管理展示） */
function getDeviceLabel() {
    try {
        const info = wx.getSystemInfoSync?.() || {};
        const brand = info.brand || info.platform || "微信";
        const model = info.model ? ` ${info.model}` : "";
        return `微信小程序 (${brand}${model})`.slice(0, 44);
    }
    catch {
        return "微信小程序";
    }
}
/** 跳转登录页（带防重入锁） */
function navigateToAuthPage() {
    const app = getApp?.();
    if (app?.globalData?.authRedirecting)
        return;
    if (app?.globalData)
        app.globalData.authRedirecting = true;
    wx.navigateTo({
        url: "/pages/auth/auth",
        complete() {
            setTimeout(() => {
                if (app?.globalData)
                    app.globalData.authRedirecting = false;
            }, 600);
        },
    });
}
/**
 * 校验当前是否存在有效登录态。
 * 若未登录：不再静默创建假体验账号，而是按需跳转至真实登录/注册页，并抛出 AUTH_REQUIRED 错误。
 */
async function ensureSession(redirectIfMissing = true) {
    const existing = (0, request_1.getAuthToken)();
    if (existing)
        return existing;
    if (redirectIfMissing) {
        navigateToAuthPage();
    }
    throw (0, request_1.createAppError)("请先登录账号", "AUTH_REQUIRED");
}
// ==================== 1. 生产级认证：账号密码 + 微信一键获取手机号 + 账号安全 ====================
async function registerWithPassword(payload) {
    const res = await (0, request_1.requestApi)("/api/mp/auth/register", "POST", { ...payload, deviceLabel: getDeviceLabel() }, true);
    (0, request_1.setAuthSession)(res.token, payload.username);
    return res;
}
async function loginWithPassword(username, password) {
    const res = await (0, request_1.requestApi)("/api/mp/auth/login", "POST", { mode: "password", username, password, deviceLabel: getDeviceLabel() }, true);
    (0, request_1.setAuthSession)(res.token, username);
    return res;
}
async function loginWithWechatPhone(phoneCode, loginCode = "") {
    const res = await (0, request_1.requestApi)("/api/mp/auth/wechat-phone", "POST", { phoneCode, loginCode, deviceLabel: getDeviceLabel() }, true);
    (0, request_1.setAuthSession)(res.token, res.phoneMasked || "wechat_phone");
    return res;
}
async function bindWechatPhone(phoneCode) {
    return (0, request_1.requestApi)("/api/mp/auth/bind-wechat-phone", "POST", { phoneCode });
}
/** 个人主体免费原生能力：已登录账号通过 wx.login() 绑定微信一键登录 */
async function bindWechatOpenId(code) {
    return (0, request_1.requestApi)("/api/mp/auth/bind-wechat", "POST", { code });
}
/** 微信登录用户补充绑定手机号/账号与密码，实现小程序与网页版同一账号互通 */
async function bindAccountCredentials(username, password) {
    return (0, request_1.requestApi)("/api/mp/auth/bind-credentials", "PUT", {
        username,
        password,
    });
}
async function fetchRecoveryQuestion(username) {
    return (0, request_1.requestApi)("/api/mp/auth/recovery-question", "POST", { username }, true);
}
async function resetPasswordBySecurityAnswer(payload) {
    return (0, request_1.requestApi)("/api/mp/auth/reset-password", "POST", payload, true);
}
async function logoutCurrentSession() {
    try {
        await (0, request_1.requestApi)("/api/mp/auth/logout", "POST", {});
    }
    finally {
        (0, request_1.clearAuthSession)();
    }
}
async function logoutOtherSessions() {
    return (0, request_1.requestApi)("/api/mp/auth/logout-all", "POST", { keepCurrent: true });
}
const fetchActiveSessions = () => (0, request_1.requestApi)("/api/mp/auth/sessions", "GET");
exports.fetchActiveSessions = fetchActiveSessions;
async function changeMyPassword(currentPassword, newPassword) {
    const res = await (0, request_1.requestApi)("/api/mp/auth/password", "PUT", {
        currentPassword,
        newPassword,
        deviceLabel: getDeviceLabel(),
    });
    if (res.token) {
        (0, request_1.setAuthToken)(res.token);
    }
    return res;
}
const updateSecurityQuestion = (payload) => (0, request_1.requestApi)("/api/mp/auth/security-question", "PUT", payload);
exports.updateSecurityQuestion = updateSecurityQuestion;
async function deleteMyAccount(payload) {
    const res = await (0, request_1.requestApi)("/api/mp/auth/account", "DELETE", payload);
    (0, request_1.clearAuthSession)();
    return res;
}
/** 开发者联调体验身份切换（仅测试多用户协同与 RBAC 权限隔离使用） */
async function loginDemoAccount(accountKey, nickname) {
    const res = await (0, request_1.requestApi)("/api/mp/auth/login", "POST", { mode: "demo", accountKey, nickname }, true);
    (0, request_1.setAuthSession)(res.token, accountKey);
    return res;
}
async function loginWithWechatCode(code) {
    const res = await (0, request_1.requestApi)("/api/mp/auth/login", "POST", { mode: "wechat", code }, true);
    (0, request_1.setAuthSession)(res.token, "wechat_user");
    return res;
}
// ==================== 用户资料、生命模型与兴趣 ====================
const fetchMe = () => (0, request_1.requestApi)("/api/mp/me", "GET");
exports.fetchMe = fetchMe;
const updateProfile = (payload) => (0, request_1.requestApi)("/api/mp/profile", "PUT", payload);
exports.updateProfile = updateProfile;
const createLifeModel = (payload) => (0, request_1.requestApi)("/api/mp/life-model", "POST", payload);
exports.createLifeModel = createLifeModel;
const updateLifeModel = (id, content, confirmExplicit = true) => (0, request_1.requestApi)(`/api/mp/life-model/${id}`, "PUT", {
    content,
    confirmExplicit,
});
exports.updateLifeModel = updateLifeModel;
const deleteLifeModel = (id) => (0, request_1.requestApi)(`/api/mp/life-model/${id}`, "DELETE");
exports.deleteLifeModel = deleteLifeModel;
const addInterest = (payload) => (0, request_1.requestApi)("/api/mp/interests", "POST", payload);
exports.addInterest = addInterest;
const toggleInterestShared = (id, sharedForCoAi) => (0, request_1.requestApi)(`/api/mp/interests/${id}`, "PUT", { sharedForCoAi });
exports.toggleInterestShared = toggleInterestShared;
const deleteInterest = (id) => (0, request_1.requestApi)(`/api/mp/interests/${id}`, "DELETE");
exports.deleteInterest = deleteInterest;
// ==================== My Atlas 个人愿望与个人经历 ====================
const fetchPersonalWishes = () => (0, request_1.requestApi)("/api/mp/wishes", "GET");
exports.fetchPersonalWishes = fetchPersonalWishes;
const fetchPersonalWishDetail = (id) => (0, request_1.requestApi)(`/api/mp/wishes/${id}`, "GET");
exports.fetchPersonalWishDetail = fetchPersonalWishDetail;
const createPersonalWish = (payload) => (0, request_1.requestApi)("/api/mp/wishes", "POST", payload);
exports.createPersonalWish = createPersonalWish;
const updatePersonalWish = (id, payload) => (0, request_1.requestApi)(`/api/mp/wishes/${id}`, "PUT", payload);
exports.updatePersonalWish = updatePersonalWish;
const deletePersonalWish = (id) => (0, request_1.requestApi)(`/api/mp/wishes/${id}`, "DELETE");
exports.deletePersonalWish = deletePersonalWish;
const createPersonalMemory = (payload) => (0, request_1.requestApi)("/api/mp/memories", "POST", payload);
exports.createPersonalMemory = createPersonalMemory;
const fetchPersonalMemoryDetail = (id) => (0, request_1.requestApi)(`/api/mp/memories/${id}`, "GET");
exports.fetchPersonalMemoryDetail = fetchPersonalMemoryDetail;
const updatePersonalMemory = (id, payload) => (0, request_1.requestApi)(`/api/mp/memories/${id}`, "PUT", payload);
exports.updatePersonalMemory = updatePersonalMemory;
const deletePersonalMemory = (id) => (0, request_1.requestApi)(`/api/mp/memories/${id}`, "DELETE");
exports.deletePersonalMemory = deletePersonalMemory;
const fetchAllArchives = () => (0, request_1.requestApi)("/api/mp/archive/all", "GET");
exports.fetchAllArchives = fetchAllArchives;
// ==================== Our Atlas 共同清单、成员、表态、备注与共同经历 ====================
const fetchMySpaces = () => (0, request_1.requestApi)("/api/mp/spaces", "GET");
exports.fetchMySpaces = fetchMySpaces;
const createAtlasSpace = (payload) => (0, request_1.requestApi)("/api/mp/spaces", "POST", payload);
exports.createAtlasSpace = createAtlasSpace;
const joinAtlasSpaceByCode = (inviteCode, relationLabel) => (0, request_1.requestApi)("/api/mp/spaces/join", "POST", {
    inviteCode,
    relationLabel,
});
exports.joinAtlasSpaceByCode = joinAtlasSpaceByCode;
const fetchSpaceDetail = (spaceId) => (0, request_1.requestApi)(`/api/mp/spaces/${spaceId}`, "GET");
exports.fetchSpaceDetail = fetchSpaceDetail;
const deleteAtlasSpace = (spaceId) => (0, request_1.requestApi)(`/api/mp/spaces/${spaceId}`, "DELETE");
exports.deleteAtlasSpace = deleteAtlasSpace;
const leaveAtlasSpace = (spaceId) => (0, request_1.requestApi)(`/api/mp/spaces/${spaceId}/leave`, "POST");
exports.leaveAtlasSpace = leaveAtlasSpace;
const removeSpaceMember = (spaceId, targetUserId) => (0, request_1.requestApi)(`/api/mp/spaces/${spaceId}/members/remove`, "POST", {
    targetUserId,
});
exports.removeSpaceMember = removeSpaceMember;
const updateSpaceAiConsent = (spaceId, shareInterestsForAi) => (0, request_1.requestApi)(`/api/mp/spaces/${spaceId}/ai-consent`, "PUT", {
    shareInterestsForAi,
});
exports.updateSpaceAiConsent = updateSpaceAiConsent;
/** 默契盲盒：查询自己悄悄点亮与双方撞上的默契 */
const fetchSpaceSparks = (spaceId) => (0, request_1.requestApi)(`/api/mp/spaces/${spaceId}/sparks`, "GET");
exports.fetchSpaceSparks = fetchSpaceSparks;
/** 默契盲盒：悄悄点亮或取消点亮（撞上时自动写入共同清单） */
const toggleSpaceSpark = (spaceId, payload) => (0, request_1.requestApi)(`/api/mp/spaces/${spaceId}/sparks/toggle`, "POST", payload);
exports.toggleSpaceSpark = toggleSpaceSpark;
const createSharedWish = (spaceId, payload) => (0, request_1.requestApi)(`/api/mp/spaces/${spaceId}/wishes`, "POST", payload);
exports.createSharedWish = createSharedWish;
const fetchSharedWishDetail = (wishId) => (0, request_1.requestApi)(`/api/mp/shared-wishes/${wishId}`, "GET");
exports.fetchSharedWishDetail = fetchSharedWishDetail;
const updateSharedWish = (wishId, payload) => (0, request_1.requestApi)(`/api/mp/shared-wishes/${wishId}`, "PUT", payload);
exports.updateSharedWish = updateSharedWish;
const deleteSharedWish = (wishId) => (0, request_1.requestApi)(`/api/mp/shared-wishes/${wishId}`, "DELETE");
exports.deleteSharedWish = deleteSharedWish;
const voteSharedWish = (wishId, voteType) => (0, request_1.requestApi)(`/api/mp/shared-wishes/${wishId}/vote`, "POST", { voteType });
exports.voteSharedWish = voteSharedWish;
const commentSharedWish = (wishId, content, commentType = "comment") => (0, request_1.requestApi)(`/api/mp/shared-wishes/${wishId}/comments`, "POST", {
    content,
    commentType,
});
exports.commentSharedWish = commentSharedWish;
const createSharedExperience = (spaceId, payload) => (0, request_1.requestApi)(`/api/mp/spaces/${spaceId}/experiences`, "POST", payload);
exports.createSharedExperience = createSharedExperience;
const updateSharedExperience = (expId, payload) => (0, request_1.requestApi)(`/api/mp/shared-experiences/${expId}`, "PUT", payload);
exports.updateSharedExperience = updateSharedExperience;
const deleteSharedExperience = (expId) => (0, request_1.requestApi)(`/api/mp/shared-experiences/${expId}`, "DELETE");
exports.deleteSharedExperience = deleteSharedExperience;
const saveSharedExperienceReflection = (expId, personalReflection, mood) => (0, request_1.requestApi)(`/api/mp/shared-experiences/${expId}/reflection`, "PUT", {
    personalReflection,
    mood,
});
exports.saveSharedExperienceReflection = saveSharedExperienceReflection;
const attachSharedExperienceMedia = (expId, mediaUrl, caption) => (0, request_1.requestApi)(`/api/mp/shared-experiences/${expId}/media`, "POST", {
    mediaUrl,
    caption,
});
exports.attachSharedExperienceMedia = attachSharedExperienceMedia;
// ==================== AI 人生顾问、通知与数据导出 ====================
const submitAiInterview = (answers) => (0, request_1.requestApi)("/api/mp/ai/interview", "POST", { answers });
exports.submitAiInterview = submitAiInterview;
const requestAiRecommendations = (payload) => (0, request_1.requestApi)("/api/mp/ai/recommend", "POST", payload);
exports.requestAiRecommendations = requestAiRecommendations;
const submitAiFeedback = (recommendationId, feedbackType) => (0, request_1.requestApi)("/api/mp/ai/feedback", "POST", {
    recommendationId,
    feedbackType,
});
exports.submitAiFeedback = submitAiFeedback;
const requestAiLifeReview = () => (0, request_1.requestApi)("/api/mp/ai/review", "POST", {});
exports.requestAiLifeReview = requestAiLifeReview;
const fetchNotifications = () => (0, request_1.requestApi)("/api/mp/notifications", "GET");
exports.fetchNotifications = fetchNotifications;
const markNotificationsRead = () => (0, request_1.requestApi)("/api/mp/notifications/read", "POST", {});
exports.markNotificationsRead = markNotificationsRead;
const exportMyPersonalData = () => (0, request_1.requestApi)("/api/mp/export", "GET");
exports.exportMyPersonalData = exportMyPersonalData;
