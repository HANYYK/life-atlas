import {
  clearAuthSession,
  createAppError,
  getAuthToken,
  hasAuthSession,
  requestApi,
  setAuthSession,
  setAuthToken,
  uploadImageFile,
} from "./request";

declare const wx: any;
declare const getApp: any;

/**
 * Life Atlas｜人生图鉴 微信小程序业务服务层
 * 所有页面组件禁止直接拼装 URL 或处理权限逻辑，统一通过本服务层调用真实服务端 API。
 */

/** 获取当前设备标签（用于多设备会话管理展示） */
function getDeviceLabel(): string {
  try {
    const info = wx.getSystemInfoSync?.() || {};
    const brand = info.brand || info.platform || "微信";
    const model = info.model ? ` ${info.model}` : "";
    return `微信小程序 (${brand}${model})`.slice(0, 44);
  } catch {
    return "微信小程序";
  }
}

/** 跳转登录页（带防重入锁） */
export function navigateToAuthPage() {
  const app = getApp?.();
  if (app?.globalData?.authRedirecting) return;
  if (app?.globalData) app.globalData.authRedirecting = true;
  wx.navigateTo({
    url: "/pages/auth/auth",
    complete() {
      setTimeout(() => {
        if (app?.globalData) app.globalData.authRedirecting = false;
      }, 600);
    },
  });
}

/**
 * 校验当前是否存在有效登录态。
 * 若未登录：不再静默创建假体验账号，而是按需跳转至真实登录/注册页，并抛出 AUTH_REQUIRED 错误。
 */
export async function ensureSession(redirectIfMissing = true): Promise<string> {
  const existing = getAuthToken();
  if (existing) return existing;
  if (redirectIfMissing) {
    navigateToAuthPage();
  }
  throw createAppError("请先登录账号", "AUTH_REQUIRED");
}

// ==================== 1. 生产级认证：账号密码 + 微信一键获取手机号 + 账号安全 ====================

export async function registerWithPassword(payload: {
  username: string;
  password: string;
  nickname?: string;
  securityQuestion?: string;
  securityAnswer?: string;
}) {
  const res = await requestApi<any>(
    "/api/mp/auth/register",
    "POST",
    { ...payload, deviceLabel: getDeviceLabel() },
    true
  );
  setAuthSession(res.token, payload.username);
  return res;
}

export async function loginWithPassword(username: string, password: string) {
  const res = await requestApi<any>(
    "/api/mp/auth/login",
    "POST",
    { mode: "password", username, password, deviceLabel: getDeviceLabel() },
    true
  );
  setAuthSession(res.token, username);
  return res;
}

export async function loginWithWechatPhone(phoneCode: string, loginCode = "") {
  const res = await requestApi<any>(
    "/api/mp/auth/wechat-phone",
    "POST",
    { phoneCode, loginCode, deviceLabel: getDeviceLabel() },
    true
  );
  setAuthSession(res.token, res.phoneMasked || "wechat_phone");
  return res;
}

export async function bindWechatPhone(phoneCode: string) {
  return requestApi<any>("/api/mp/auth/bind-wechat-phone", "POST", { phoneCode });
}

/** 个人主体免费原生能力：已登录账号通过 wx.login() 绑定微信一键登录 */
export async function bindWechatOpenId(code: string) {
  return requestApi<any>("/api/mp/auth/bind-wechat", "POST", { code });
}

/** 微信登录用户补充绑定手机号/账号与密码，实现小程序与网页版同一账号互通 */
export async function bindAccountCredentials(username: string, password: string) {
  return requestApi<any>("/api/mp/auth/bind-credentials", "PUT", {
    username,
    password,
  });
}

export async function fetchRecoveryQuestion(username: string) {
  return requestApi<any>(
    "/api/mp/auth/recovery-question",
    "POST",
    { username },
    true
  );
}

export async function resetPasswordBySecurityAnswer(payload: {
  username: string;
  securityAnswer: string;
  newPassword: string;
}) {
  return requestApi<any>("/api/mp/auth/reset-password", "POST", payload, true);
}

export async function logoutCurrentSession() {
  try {
    await requestApi<any>("/api/mp/auth/logout", "POST", {});
  } finally {
    clearAuthSession();
  }
}

export async function logoutOtherSessions() {
  return requestApi<any>("/api/mp/auth/logout-all", "POST", { keepCurrent: true });
}

export const fetchActiveSessions = () =>
  requestApi<any>("/api/mp/auth/sessions", "GET");

export async function changeMyPassword(
  currentPassword: string,
  newPassword: string
) {
  const res = await requestApi<any>("/api/mp/auth/password", "PUT", {
    currentPassword,
    newPassword,
    deviceLabel: getDeviceLabel(),
  });
  if (res.token) {
    setAuthToken(res.token);
  }
  return res;
}

export const updateSecurityQuestion = (payload: {
  securityQuestion: string;
  securityAnswer: string;
  currentPassword?: string;
}) => requestApi<any>("/api/mp/auth/security-question", "PUT", payload);

export async function deleteMyAccount(payload: {
  currentPassword?: string;
  confirmText?: string;
}) {
  const res = await requestApi<any>("/api/mp/auth/account", "DELETE", payload);
  clearAuthSession();
  return res;
}

/** 开发者联调体验身份切换（仅测试多用户协同与 RBAC 权限隔离使用） */
export async function loginDemoAccount(accountKey: string, nickname?: string) {
  const res = await requestApi<any>(
    "/api/mp/auth/login",
    "POST",
    { mode: "demo", accountKey, nickname },
    true
  );
  setAuthSession(res.token, accountKey);
  return res;
}

export async function loginWithWechatCode(code: string) {
  const res = await requestApi<any>(
    "/api/mp/auth/login",
    "POST",
    { mode: "wechat", code },
    true
  );
  setAuthSession(res.token, "wechat_user");
  return res;
}

// ==================== 用户资料、生命模型与兴趣 ====================
export const fetchMe = () => requestApi<any>("/api/mp/me", "GET");

export const updateProfile = (payload: Record<string, any>) =>
  requestApi<any>("/api/mp/profile", "PUT", payload);

export const createLifeModel = (payload: {
  dimension: string;
  content: string;
  sourceType?: string;
}) => requestApi<any>("/api/mp/life-model", "POST", payload);

export const updateLifeModel = (
  id: string,
  content: string,
  confirmExplicit = true
) =>
  requestApi<any>(`/api/mp/life-model/${id}`, "PUT", {
    content,
    confirmExplicit,
  });

export const deleteLifeModel = (id: string) =>
  requestApi<any>(`/api/mp/life-model/${id}`, "DELETE");

export const addInterest = (payload: {
  categoryKey: string;
  tag: string;
  sharedForCoAi?: boolean;
}) => requestApi<any>("/api/mp/interests", "POST", payload);

export const toggleInterestShared = (id: string, sharedForCoAi: boolean) =>
  requestApi<any>(`/api/mp/interests/${id}`, "PUT", { sharedForCoAi });

export const deleteInterest = (id: string) =>
  requestApi<any>(`/api/mp/interests/${id}`, "DELETE");

// ==================== My Atlas 个人愿望与个人经历 ====================
export const fetchPersonalWishes = () => requestApi<any>("/api/mp/wishes", "GET");

export const fetchPersonalWishDetail = (id: string) =>
  requestApi<any>(`/api/mp/wishes/${id}`, "GET");

export const createPersonalWish = (payload: Record<string, any>) =>
  requestApi<any>("/api/mp/wishes", "POST", payload);

export const updatePersonalWish = (id: string, payload: Record<string, any>) =>
  requestApi<any>(`/api/mp/wishes/${id}`, "PUT", payload);

export const deletePersonalWish = (id: string) =>
  requestApi<any>(`/api/mp/wishes/${id}`, "DELETE");

export const createPersonalMemory = (payload: Record<string, any>) =>
  requestApi<any>("/api/mp/memories", "POST", payload);

export const fetchPersonalMemoryDetail = (id: string) =>
  requestApi<any>(`/api/mp/memories/${id}`, "GET");

export const updatePersonalMemory = (id: string, payload: Record<string, any>) =>
  requestApi<any>(`/api/mp/memories/${id}`, "PUT", payload);

export const deletePersonalMemory = (id: string) =>
  requestApi<any>(`/api/mp/memories/${id}`, "DELETE");

export const fetchAllArchives = () =>
  requestApi<any>("/api/mp/archive/all", "GET");

// ==================== Our Atlas 共同清单、成员、表态、备注与共同经历 ====================
export const fetchMySpaces = () => requestApi<any>("/api/mp/spaces", "GET");

export const createAtlasSpace = (payload: {
  name: string;
  spaceType: "couple" | "family";
  description?: string;
  relationLabel?: string;
  shareInterestsForAi?: boolean;
}) => requestApi<any>("/api/mp/spaces", "POST", payload);

export const joinAtlasSpaceByCode = (
  inviteCode: string,
  relationLabel?: string
) =>
  requestApi<any>("/api/mp/spaces/join", "POST", {
    inviteCode,
    relationLabel,
  });

export const fetchSpaceDetail = (spaceId: string) =>
  requestApi<any>(`/api/mp/spaces/${spaceId}`, "GET");

export const deleteAtlasSpace = (spaceId: string) =>
  requestApi<any>(`/api/mp/spaces/${spaceId}`, "DELETE");

export const leaveAtlasSpace = (spaceId: string) =>
  requestApi<any>(`/api/mp/spaces/${spaceId}/leave`, "POST");

export const removeSpaceMember = (spaceId: string, targetUserId: string) =>
  requestApi<any>(`/api/mp/spaces/${spaceId}/members/remove`, "POST", {
    targetUserId,
  });

export const updateSpaceAiConsent = (
  spaceId: string,
  shareInterestsForAi: boolean
) =>
  requestApi<any>(`/api/mp/spaces/${spaceId}/ai-consent`, "PUT", {
    shareInterestsForAi,
  });

/** 默契盲盒：查询自己悄悄点亮与双方撞上的默契 */
export const fetchSpaceSparks = (spaceId: string) =>
  requestApi<any>(`/api/mp/spaces/${spaceId}/sparks`, "GET");

/** 默契盲盒：悄悄点亮或取消点亮（撞上时自动写入共同清单） */
export const toggleSpaceSpark = (
  spaceId: string,
  payload: {
    experienceId: string;
    title: string;
    coverImage?: string;
    categoryKey?: string;
    description?: string;
    targetTime?: string;
    budget?: string;
  }
) => requestApi<any>(`/api/mp/spaces/${spaceId}/sparks/toggle`, "POST", payload);

export const createSharedWish = (
  spaceId: string,
  payload: Record<string, any>
) => requestApi<any>(`/api/mp/spaces/${spaceId}/wishes`, "POST", payload);

export const fetchSharedWishDetail = (wishId: string) =>
  requestApi<any>(`/api/mp/shared-wishes/${wishId}`, "GET");

export const updateSharedWish = (
  wishId: string,
  payload: Record<string, any>
) => requestApi<any>(`/api/mp/shared-wishes/${wishId}`, "PUT", payload);

export const deleteSharedWish = (wishId: string) =>
  requestApi<any>(`/api/mp/shared-wishes/${wishId}`, "DELETE");

export const voteSharedWish = (
  wishId: string,
  voteType: "interested" | "approve" | "suggest_change"
) =>
  requestApi<any>(`/api/mp/shared-wishes/${wishId}/vote`, "POST", { voteType });

export const commentSharedWish = (
  wishId: string,
  content: string,
  commentType: "comment" | "suggestion" = "comment"
) =>
  requestApi<any>(`/api/mp/shared-wishes/${wishId}/comments`, "POST", {
    content,
    commentType,
  });

export const createSharedExperience = (
  spaceId: string,
  payload: Record<string, any>
) => requestApi<any>(`/api/mp/spaces/${spaceId}/experiences`, "POST", payload);

export const updateSharedExperience = (
  expId: string,
  payload: Record<string, any>
) => requestApi<any>(`/api/mp/shared-experiences/${expId}`, "PUT", payload);

export const deleteSharedExperience = (expId: string) =>
  requestApi<any>(`/api/mp/shared-experiences/${expId}`, "DELETE");

export const saveSharedExperienceReflection = (
  expId: string,
  personalReflection: string,
  mood?: string
) =>
  requestApi<any>(`/api/mp/shared-experiences/${expId}/reflection`, "PUT", {
    personalReflection,
    mood,
  });

export const attachSharedExperienceMedia = (
  expId: string,
  mediaUrl: string,
  caption?: string
) =>
  requestApi<any>(`/api/mp/shared-experiences/${expId}/media`, "POST", {
    mediaUrl,
    caption,
  });

// ==================== AI 人生顾问、通知与数据导出 ====================
export const submitAiInterview = (answers: Record<string, string>) =>
  requestApi<any>("/api/mp/ai/interview", "POST", { answers });

export const requestAiRecommendations = (payload: {
  targetType: "personal" | "space";
  spaceId?: string;
  timeHint?: string;
  budgetHint?: string;
}) => requestApi<any>("/api/mp/ai/recommend", "POST", payload);

export const submitAiFeedback = (
  recommendationId: string,
  feedbackType: "interested" | "saved" | "dismissed" | "not_relevant"
) =>
  requestApi<any>("/api/mp/ai/feedback", "POST", {
    recommendationId,
    feedbackType,
  });

export const requestAiLifeReview = () =>
  requestApi<any>("/api/mp/ai/review", "POST", {});

export const fetchNotifications = () =>
  requestApi<any>("/api/mp/notifications", "GET");

export const markNotificationsRead = () =>
  requestApi<any>("/api/mp/notifications/read", "POST", {});

export const exportMyPersonalData = () =>
  requestApi<any>("/api/mp/export", "GET");

export { hasAuthSession, uploadImageFile };
