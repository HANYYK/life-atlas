"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAuthToken = getAuthToken;
exports.hasAuthSession = hasAuthSession;
exports.setAuthSession = setAuthSession;
exports.setAuthToken = setAuthToken;
exports.clearAuthSession = clearAuthSession;
exports.getCurrentAccountKey = getCurrentAccountKey;
exports.createAppError = createAppError;
exports.requestApi = requestApi;
exports.uploadImageFile = uploadImageFile;
const config_1 = require("./config");
/** 读取当前登录 Token */
function getAuthToken() {
    try {
        return wx.getStorageSync(config_1.TOKEN_STORAGE_KEY) || "";
    }
    catch {
        return "";
    }
}
function hasAuthSession() {
    return Boolean(getAuthToken());
}
function setAuthSession(token, accountKey = "") {
    wx.setStorageSync(config_1.TOKEN_STORAGE_KEY, token);
    if (accountKey) {
        wx.setStorageSync(config_1.ACCOUNT_STORAGE_KEY, accountKey);
    }
}
function setAuthToken(token) {
    wx.setStorageSync(config_1.TOKEN_STORAGE_KEY, token);
}
function clearAuthSession() {
    try {
        wx.removeStorageSync(config_1.TOKEN_STORAGE_KEY);
        wx.removeStorageSync(config_1.ACCOUNT_STORAGE_KEY);
    }
    catch {
        // 忽略本地清理异常
    }
}
function getCurrentAccountKey() {
    try {
        return wx.getStorageSync(config_1.ACCOUNT_STORAGE_KEY) || "";
    }
    catch {
        return "";
    }
}
/** 创建带 code 标记的业务错误（便于静默识别 AUTH_REQUIRED） */
function createAppError(message, code = "API_ERROR", extra) {
    const err = new Error(message);
    err.code = code;
    if (extra)
        Object.assign(err, extra);
    return err;
}
/** 统一底层请求封装（自动携带 Bearer Token、401 清理失效态与清晰错误提示） */
function requestApi(path, method = "GET", data, skipAuth = false) {
    return new Promise((resolve, reject) => {
        const header = {
            "Content-Type": "application/json",
        };
        if (!skipAuth) {
            const token = getAuthToken();
            if (token)
                header.Authorization = `Bearer ${token}`;
        }
        wx.request({
            url: `${config_1.API_BASE_URL}${path}`,
            method,
            data,
            header,
            timeout: 15000,
            success(res) {
                const body = res.data || {};
                if (res.statusCode >= 200 && res.statusCode < 300 && body.ok !== false) {
                    resolve(body);
                }
                else {
                    if (res.statusCode === 401 && !skipAuth) {
                        clearAuthSession();
                    }
                    const msg = body.error ||
                        (res.statusCode === 403
                            ? "无权执行该操作（服务端权限拦截）"
                            : res.statusCode === 401
                                ? "登录态已失效，请重新登录"
                                : `请求失败 (${res.statusCode})`);
                    reject(createAppError(msg, res.statusCode === 401 && !skipAuth ? "AUTH_REQUIRED" : "API_ERROR", { statusCode: res.statusCode, wechatConfigPending: body.wechatConfigPending }));
                }
            },
            fail(err) {
                reject(createAppError(err?.errMsg?.includes("domain")
                    ? "请在微信开发者工具开启「不校验合法域名」或配置已备案域名"
                    : "网络连接异常，请检查网络后重试", "NETWORK_ERROR"));
            },
        });
    });
}
/** 统一图片上传封装（支持个人经历与共同经历多人传图） */
function uploadImageFile(tempFilePath) {
    return new Promise((resolve, reject) => {
        const token = getAuthToken();
        wx.uploadFile({
            url: `${config_1.API_BASE_URL}/api/mp/media/upload`,
            filePath: tempFilePath,
            name: "file",
            header: token ? { Authorization: `Bearer ${token}` } : {},
            success(res) {
                try {
                    const body = JSON.parse(res.data || "{}");
                    if (res.statusCode >= 200 && res.statusCode < 300 && body.ok && body.url) {
                        const fullUrl = body.url.startsWith("http")
                            ? body.url
                            : `${config_1.API_BASE_URL}${body.url}`;
                        resolve(fullUrl);
                    }
                    else {
                        reject(new Error(body.error || "图片上传失败"));
                    }
                }
                catch {
                    reject(new Error("上传响应解析失败"));
                }
            },
            fail() {
                reject(new Error("图片上传网络异常"));
            },
        });
    });
}
