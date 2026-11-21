"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useAtlas } from "@/context/AtlasContext";

const WEB_TOKEN_KEY = "life_atlas_web_auth_token_v1";
const GUEST_SPACE_BACKUP_KEY = "life_atlas_web_guest_space_v1";

export interface AuthUser {
  id: string;
  username: string;
  phoneMasked: string;
  nickname: string;
  hasPassword: boolean;
  hasSecurityQuestion: boolean;
  securityQuestion: string;
  hasWechatBound: boolean;
  authProvider: string;
}

export interface SessionDevice {
  id: string;
  deviceLabel: string;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  isChecking: boolean;
  token: string;
  refreshMe: () => Promise<void>;
  register: (payload: {
    username: string;
    password: string;
    nickname?: string;
    securityQuestion?: string;
    securityAnswer?: string;
  }) => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<string>;
  updateSecurityQuestion: (payload: {
    currentPassword?: string;
    securityQuestion: string;
    securityAnswer: string;
  }) => Promise<void>;
  fetchSessions: () => Promise<SessionDevice[]>;
  logoutOtherDevices: () => Promise<void>;
  deleteAccount: (payload: {
    currentPassword?: string;
    confirmText?: string;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function getWebDeviceLabel(): string {
  if (typeof navigator === "undefined") return "Web 浏览器";
  const ua = navigator.userAgent;
  if (/iPhone|iPad/i.test(ua)) return "Web · iOS 浏览器";
  if (/Android/i.test(ua)) return "Web · Android 浏览器";
  if (/Windows/i.test(ua)) return "Web · Windows 浏览器";
  if (/Mac/i.test(ua)) return "Web · macOS 浏览器";
  return "Web 浏览器";
}

async function callAuthApi(
  path: string,
  method: "GET" | "POST" | "PUT" | "DELETE" = "GET",
  body?: unknown,
  token?: string
) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.ok === false) {
    throw new Error(json.error || `请求失败 (${res.status})`);
  }
  return json;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { spaceId, switchSpaceId, notify } = useAtlas();
  const [token, setToken] = useState("");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isChecking, setIsChecking] = useState(true);

  const bindAccountSpace = useCallback(
    async (userId: string) => {
      if (typeof window !== "undefined" && spaceId && !spaceId.startsWith("acct_")) {
        localStorage.setItem(GUEST_SPACE_BACKUP_KEY, spaceId);
      }
      const targetSpace = `acct_${userId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
      if (spaceId !== targetSpace) {
        await switchSpaceId(targetSpace);
      }
    },
    [spaceId, switchSpaceId]
  );

  const refreshMe = useCallback(async () => {
    if (typeof window === "undefined") return;
    const saved = localStorage.getItem(WEB_TOKEN_KEY) || "";
    if (!saved) {
      setToken("");
      setUser(null);
      setIsChecking(false);
      return;
    }

    try {
      const res = await callAuthApi("/api/mp/me", "GET", undefined, saved);
      setToken(saved);
      setUser(res.user);
      await bindAccountSpace(res.user.id);
    } catch {
      localStorage.removeItem(WEB_TOKEN_KEY);
      setToken("");
      setUser(null);
    } finally {
      setIsChecking(false);
    }
  }, [bindAccountSpace]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const register = useCallback(
    async (payload: {
      username: string;
      password: string;
      nickname?: string;
      securityQuestion?: string;
      securityAnswer?: string;
    }) => {
      const res = await callAuthApi("/api/mp/auth/register", "POST", {
        ...payload,
        deviceLabel: getWebDeviceLabel(),
      });
      localStorage.setItem(WEB_TOKEN_KEY, res.token);
      setToken(res.token);
      const meRes = await callAuthApi("/api/mp/me", "GET", undefined, res.token);
      setUser(meRes.user);
      await bindAccountSpace(meRes.user.id);
      notify(`注册成功，欢迎来到 Life Atlas，${meRes.user.nickname}`, "success");
    },
    [bindAccountSpace, notify]
  );

  const login = useCallback(
    async (username: string, password: string) => {
      const res = await callAuthApi("/api/mp/auth/login", "POST", {
        mode: "password",
        username,
        password,
        deviceLabel: getWebDeviceLabel(),
      });
      localStorage.setItem(WEB_TOKEN_KEY, res.token);
      setToken(res.token);
      const meRes = await callAuthApi("/api/mp/me", "GET", undefined, res.token);
      setUser(meRes.user);
      await bindAccountSpace(meRes.user.id);
      notify(`欢迎回来，${meRes.user.nickname}`, "success");
    },
    [bindAccountSpace, notify]
  );

  const logout = useCallback(async () => {
    const cur = token || localStorage.getItem(WEB_TOKEN_KEY) || "";
    if (cur) {
      await callAuthApi("/api/mp/auth/logout", "POST", {}, cur).catch(() => {});
    }
    localStorage.removeItem(WEB_TOKEN_KEY);
    setToken("");
    setUser(null);
    const guestSpace = localStorage.getItem(GUEST_SPACE_BACKUP_KEY) || "";
    if (guestSpace && !guestSpace.startsWith("acct_")) {
      await switchSpaceId(guestSpace);
    }
    notify("已安全退出当前账号");
  }, [token, switchSpaceId, notify]);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const res = await callAuthApi(
        "/api/mp/auth/password",
        "PUT",
        {
          currentPassword,
          newPassword,
          deviceLabel: getWebDeviceLabel(),
        },
        token
      );
      if (res.token) {
        localStorage.setItem(WEB_TOKEN_KEY, res.token);
        setToken(res.token);
      }
      await refreshMe();
      return res.message || "密码已更新，其他设备已自动下线";
    },
    [token, refreshMe]
  );

  const updateSecurityQuestion = useCallback(
    async (payload: {
      currentPassword?: string;
      securityQuestion: string;
      securityAnswer: string;
    }) => {
      await callAuthApi("/api/mp/auth/security-question", "PUT", payload, token);
      await refreshMe();
    },
    [token, refreshMe]
  );

  const fetchSessions = useCallback(async () => {
    const res = await callAuthApi("/api/mp/auth/sessions", "GET", undefined, token);
    return (res.sessions || []) as SessionDevice[];
  }, [token]);

  const logoutOtherDevices = useCallback(async () => {
    await callAuthApi("/api/mp/auth/logout-all", "POST", { keepCurrent: true }, token);
  }, [token]);

  const deleteAccount = useCallback(
    async (payload: { currentPassword?: string; confirmText?: string }) => {
      await callAuthApi("/api/mp/auth/account", "DELETE", payload, token);
      localStorage.removeItem(WEB_TOKEN_KEY);
      setToken("");
      setUser(null);
      notify("账号及名下私密数据已永久注销");
    },
    [token, notify]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isChecking,
        token,
        refreshMe,
        register,
        login,
        logout,
        changePassword,
        updateSecurityQuestion,
        fetchSessions,
        logoutOtherDevices,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth 必须在 AuthProvider 内部使用");
  }
  return ctx;
}
