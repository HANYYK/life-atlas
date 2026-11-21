import { API_BASE_URL, ACCOUNT_STORAGE_KEY, TOKEN_STORAGE_KEY } from "./config";

declare const wx: any;

export interface ApiResponse<T = any> {
  ok: boolean;
  error?: string;
  [key: string]: any;
  data?: T;
}

/** 读取当前登录 Token */
export function getAuthToken(): string {
  try {
    return wx.getStorageSync(TOKEN_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function hasAuthSession(): boolean {
  return Boolean(getAuthToken());
}

export function setAuthSession(token: string, accountKey = "") {
  wx.setStorageSync(TOKEN_STORAGE_KEY, token);
  if (accountKey) {
    wx.setStorageSync(ACCOUNT_STORAGE_KEY, accountKey);
  }
}

export function setAuthToken(token: string) {
  wx.setStorageSync(TOKEN_STORAGE_KEY, token);
}

export function clearAuthSession() {
  try {
    wx.removeStorageSync(TOKEN_STORAGE_KEY);
    wx.removeStorageSync(ACCOUNT_STORAGE_KEY);
  } catch {
    // 忽略本地清理异常
  }
}

export function getCurrentAccountKey(): string {
  try {
    return wx.getStorageSync(ACCOUNT_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

/** 创建带 code 标记的业务错误（便于静默识别 AUTH_REQUIRED） */
export function createAppError(message: string, code = "API_ERROR", extra?: any) {
  const err: any = new Error(message);
  err.code = code;
  if (extra) Object.assign(err, extra);
  return err;
}

/** 统一底层请求封装（自动携带 Bearer Token、401 清理失效态与清晰错误提示） */
export function requestApi<T = any>(
  path: string,
  method: "GET" | "POST" | "PUT" | "DELETE" = "GET",
  data?: any,
  skipAuth = false
): Promise<T> {
  return new Promise((resolve, reject) => {
    const header: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (!skipAuth) {
      const token = getAuthToken();
      if (token) header.Authorization = `Bearer ${token}`;
    }

    wx.request({
      url: `${API_BASE_URL}${path}`,
      method,
      data,
      header,
      timeout: 15000,
      success(res: any) {
        const body = res.data || {};
        if (res.statusCode >= 200 && res.statusCode < 300 && body.ok !== false) {
          resolve(body as T);
        } else {
          if (res.statusCode === 401 && !skipAuth) {
            clearAuthSession();
          }
          const msg =
            body.error ||
            (res.statusCode === 403
              ? "无权执行该操作（服务端权限拦截）"
              : res.statusCode === 401
              ? "登录态已失效，请重新登录"
              : `请求失败 (${res.statusCode})`);
          reject(
            createAppError(
              msg,
              res.statusCode === 401 && !skipAuth ? "AUTH_REQUIRED" : "API_ERROR",
              { statusCode: res.statusCode, wechatConfigPending: body.wechatConfigPending }
            )
          );
        }
      },
      fail(err: any) {
        reject(
          createAppError(
            err?.errMsg?.includes("domain")
              ? "请在微信开发者工具开启「不校验合法域名」或配置已备案域名"
              : "网络连接异常，请检查网络后重试",
            "NETWORK_ERROR"
          )
        );
      },
    });
  });
}

/** 统一图片上传封装（支持个人经历与共同经历多人传图） */
export function uploadImageFile(tempFilePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const token = getAuthToken();
    wx.uploadFile({
      url: `${API_BASE_URL}/api/mp/media/upload`,
      filePath: tempFilePath,
      name: "file",
      header: token ? { Authorization: `Bearer ${token}` } : {},
      success(res: any) {
        try {
          const body = JSON.parse(res.data || "{}");
          if (res.statusCode >= 200 && res.statusCode < 300 && body.ok && body.url) {
            const fullUrl = body.url.startsWith("http")
              ? body.url
              : `${API_BASE_URL}${body.url}`;
            resolve(fullUrl);
          } else {
            reject(new Error(body.error || "图片上传失败"));
          }
        } catch {
          reject(new Error("上传响应解析失败"));
        }
      },
      fail() {
        reject(new Error("图片上传网络异常"));
      },
    });
  });
}
