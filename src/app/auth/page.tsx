"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

type AuthMode = "login" | "register" | "reset";

export default function WebAuthPage() {
  const router = useRouter();
  const { user, login, register, logout } = useAuth();

  const [mode, setMode] = useState<AuthMode>("login");
  const [showPwd, setShowPwd] = useState(false);
  const [agreed, setAgreed] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // 登录表单
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // 注册表单
  const [regPhone, setRegPhone] = useState("");
  const [regNickname, setRegNickname] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirm, setRegConfirm] = useState("");
  const [regQuestion, setRegQuestion] = useState("");
  const [regAnswer, setRegAnswer] = useState("");

  // 找回密码表单
  const [resetUsername, setResetUsername] = useState("");
  const [loadedQuestion, setLoadedQuestion] = useState("");
  const [resetAnswer, setResetAnswer] = useState("");
  const [resetNewPwd, setResetNewPwd] = useState("");

  const resetMessages = () => {
    setErrorMsg("");
    setSuccessMsg("");
  };

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    resetMessages();
    if (!agreed) {
      setErrorMsg("请先阅读并勾选《用户服务协议与隐私保护指引》");
      return;
    }
    if (!loginUsername.trim() || !loginPassword) {
      setErrorMsg("请输入手机号/账号与登录密码");
      return;
    }
    setSubmitting(true);
    try {
      await login(loginUsername.trim(), loginPassword);
      router.push("/");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "登录失败");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    resetMessages();
    if (!agreed) {
      setErrorMsg("请先阅读并勾选《用户服务协议与隐私保护指引》");
      return;
    }
    if (!regPhone.trim()) {
      setErrorMsg("请输入 11 位手机号（或邮箱/用户名）");
      return;
    }
    if (regPassword.length < 8) {
      setErrorMsg("密码至少需要 8 位，且同时包含字母与数字");
      return;
    }
    if (regPassword !== regConfirm) {
      setErrorMsg("两次输入的密码不一致");
      return;
    }
    setSubmitting(true);
    try {
      await register({
        username: regPhone.trim(),
        password: regPassword,
        nickname: regNickname.trim(),
        securityQuestion: regQuestion.trim(),
        securityAnswer: regAnswer.trim(),
      });
      router.push("/");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "注册失败");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQueryQuestion() {
    resetMessages();
    if (!resetUsername.trim()) {
      setErrorMsg("请先输入需要找回的手机号或账号");
      return;
    }
    try {
      const res = await fetch("/api/mp/auth/recovery-question", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: resetUsername.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setLoadedQuestion("");
        setErrorMsg(json.error || "未查询到密保问题");
        return;
      }
      setLoadedQuestion(json.securityQuestion || "");
    } catch {
      setErrorMsg("查询失败，请检查网络连接");
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    resetMessages();
    if (!resetAnswer.trim() || resetNewPwd.length < 8) {
      setErrorMsg("请填写密保答案和至少 8 位新密码（含字母和数字）");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/mp/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: resetUsername.trim(),
          securityAnswer: resetAnswer.trim(),
          newPassword: resetNewPwd,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || "重置失败");
        return;
      }
      setSuccessMsg(json.message || "密码重置成功，请使用新密码登录。");
      setLoginUsername(resetUsername.trim());
      setLoginPassword("");
      setMode("login");
    } catch {
      setErrorMsg("网络异常，请重试");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto py-4 sm:py-8 space-y-6 animate-atlas-in">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          返回首页继续浏览
        </Link>
        <p className="font-serif text-[11px] tracking-[0.24em] uppercase text-ink-muted mt-4">
          LIFE ATLAS
        </p>
        <h1 className="font-serif text-3xl text-ink mt-1">
          推开你的人生图鉴
        </h1>
        <p className="text-sm text-ink-secondary mt-2 leading-relaxed">
          一个人可以探索世界，两个人可以创造回忆，一家人可以留下属于彼此的共同人生。每个账号的个人图鉴默认严格私密。
        </p>
      </div>

      {/* 已登录提示卡 */}
      {user && (
        <div className="p-5 rounded-[10px] bg-accent-moss-soft border border-accent-moss/25 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-accent-moss font-medium">当前已登录</p>
            <p className="font-serif text-lg text-ink mt-0.5">
              {user.nickname}
              {user.phoneMasked ? `（${user.phoneMasked}）` : user.username ? `（${user.username}）` : ""}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/profile"
              className="px-3 py-1.5 rounded-[6px] text-xs bg-surface border border-hairline text-ink hover:bg-subtle"
            >
              账号安全
            </Link>
            <button
              type="button"
              onClick={logout}
              className="px-3 py-1.5 rounded-[6px] text-xs bg-ink text-canvas hover:opacity-90"
            >
              退出
            </button>
          </div>
        </div>
      )}

      {/* 主表单纸本卡片 */}
      <div className="bg-surface border border-hairline rounded-[12px] p-6 sm:p-7 shadow-paper space-y-5">
        {/* 模式切换 */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-[8px] bg-subtle border border-hairline">
          {[
            { key: "login", label: "手机号登录" },
            { key: "register", label: "手机号注册" },
            { key: "reset", label: "找回密码" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setMode(tab.key as AuthMode);
                resetMessages();
              }}
              className={cn(
                "py-2 text-xs sm:text-sm rounded-[6px] transition-colors",
                mode === tab.key
                  ? "bg-surface text-ink font-medium shadow-sm"
                  : "text-ink-secondary hover:text-ink"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 提示信息 */}
        {errorMsg && (
          <div className="p-3 rounded-[8px] bg-red-50/90 border border-red-200 text-xs text-red-700 leading-relaxed">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="p-3 rounded-[8px] bg-accent-moss-soft border border-accent-moss/30 text-xs text-accent-moss flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* 1. 登录表单 */}
        {mode === "login" && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                手机号 / 邮箱 / 用户名
              </label>
              <div className="relative">
                <Smartphone className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="请输入 11 位手机号或注册账号"
                  className="w-full pl-9 pr-3 py-2.5 rounded-[8px] bg-canvas border border-hairline text-sm text-ink focus:outline-none focus:border-accent-moss"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                登录密码
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPwd ? "text" : "password"}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="请输入登录密码（连错 5 次将保护锁定）"
                  className="w-full pl-9 pr-10 py-2.5 rounded-[8px] bg-canvas border border-hairline text-sm text-ink focus:outline-none focus:border-accent-moss"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                  aria-label="切换密码显示"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-[8px] bg-accent-moss text-canvas text-sm font-medium hover:opacity-95 disabled:opacity-60 transition-opacity"
            >
              {submitting ? "正在验证身份…" : "登录我的人生图鉴"}
            </button>
          </form>
        )}

        {/* 2. 注册表单 */}
        {mode === "register" && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                手机号（或邮箱 / 用户名）*
              </label>
              <input
                type="text"
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                placeholder="例如：13800138000"
                className="w-full px-3.5 py-2.5 rounded-[8px] bg-canvas border border-hairline text-sm text-ink focus:outline-none focus:border-accent-moss"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                昵称（选填）
              </label>
              <input
                type="text"
                value={regNickname}
                onChange={(e) => setRegNickname(e.target.value)}
                placeholder="例如：林夏"
                className="w-full px-3.5 py-2.5 rounded-[8px] bg-canvas border border-hairline text-sm text-ink focus:outline-none focus:border-accent-moss"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                设置密码（≥8 位，须同时含字母和数字）*
              </label>
              <input
                type={showPwd ? "text" : "password"}
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="例如：Atlas2026"
                className="w-full px-3.5 py-2.5 rounded-[8px] bg-canvas border border-hairline text-sm text-ink focus:outline-none focus:border-accent-moss"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                确认密码 *
              </label>
              <input
                type={showPwd ? "text" : "password"}
                value={regConfirm}
                onChange={(e) => setRegConfirm(e.target.value)}
                placeholder="请再次输入密码"
                className="w-full px-3.5 py-2.5 rounded-[8px] bg-canvas border border-hairline text-sm text-ink focus:outline-none focus:border-accent-moss"
              />
            </div>

            <div className="p-3.5 rounded-[8px] bg-canvas border border-hairline space-y-2.5">
              <p className="text-xs font-medium text-ink">
                可选：设置密保问题（忘记密码时可自助找回）
              </p>
              <input
                type="text"
                value={regQuestion}
                onChange={(e) => setRegQuestion(e.target.value)}
                placeholder="密保问题，如：我最喜欢的海边城市？"
                className="w-full px-3 py-2 rounded-[6px] bg-surface border border-hairline text-xs text-ink focus:outline-none focus:border-accent-moss"
              />
              <input
                type="text"
                value={regAnswer}
                onChange={(e) => setRegAnswer(e.target.value)}
                placeholder="密保答案（仅用于找回密码验证）"
                className="w-full px-3 py-2 rounded-[6px] bg-surface border border-hairline text-xs text-ink focus:outline-none focus:border-accent-moss"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-[8px] bg-accent-moss text-canvas text-sm font-medium hover:opacity-95 disabled:opacity-60 transition-opacity"
            >
              {submitting ? "正在创建加密档案…" : "完成注册并登录"}
            </button>
          </form>
        )}

        {/* 3. 找回密码表单 */}
        {mode === "reset" && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                输入注册手机号或账号
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={resetUsername}
                  onChange={(e) => setResetUsername(e.target.value)}
                  placeholder="输入手机号或用户名"
                  className="flex-1 px-3.5 py-2.5 rounded-[8px] bg-canvas border border-hairline text-sm text-ink focus:outline-none focus:border-accent-moss"
                />
                <button
                  type="button"
                  onClick={handleQueryQuestion}
                  className="px-4 py-2.5 rounded-[8px] border border-hairline bg-surface text-xs font-medium text-ink hover:bg-subtle shrink-0"
                >
                  查询密保
                </button>
              </div>
            </div>

            {loadedQuestion && (
              <>
                <div className="p-3 rounded-[8px] bg-subtle border border-hairline">
                  <p className="text-[11px] text-ink-muted">你设置的密保问题</p>
                  <p className="text-sm font-medium text-ink mt-0.5">
                    {loadedQuestion}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                    密保答案 *
                  </label>
                  <input
                    type="text"
                    value={resetAnswer}
                    onChange={(e) => setResetAnswer(e.target.value)}
                    placeholder="输入你当时设置的答案"
                    className="w-full px-3.5 py-2.5 rounded-[8px] bg-canvas border border-hairline text-sm text-ink focus:outline-none focus:border-accent-moss"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                    设置新密码（≥8 位，含字母和数字）*
                  </label>
                  <input
                    type="password"
                    value={resetNewPwd}
                    onChange={(e) => setResetNewPwd(e.target.value)}
                    placeholder="重置后旧设备将自动下线"
                    className="w-full px-3.5 py-2.5 rounded-[8px] bg-canvas border border-hairline text-sm text-ink focus:outline-none focus:border-accent-moss"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-[8px] bg-accent-moss text-canvas text-sm font-medium hover:opacity-95 disabled:opacity-60"
                >
                  {submitting ? "正在安全重置…" : "验证并重置密码"}
                </button>
              </>
            )}
          </form>
        )}

        {/* 协议勾选 */}
        <label className="flex items-start gap-2.5 pt-2 border-t border-hairline cursor-pointer text-xs text-ink-secondary leading-relaxed">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 accent-[#2B4236]"
          />
          <span>
            我已阅读并同意隐私说明：个人图鉴默认仅自己可见，支持随时导出备份与永久注销账号。
          </span>
        </label>
      </div>

      {/* 双端互通说明 */}
      <div className="p-4 rounded-[10px] bg-subtle border border-hairline text-xs text-ink-secondary space-y-1.5 leading-relaxed">
        <div className="flex items-center gap-1.5 font-medium text-ink">
          <ShieldCheck className="w-4 h-4 text-accent-moss" />
          <span>小程序与网页版同一账号同步</span>
        </div>
        <p>
          在微信小程序内支持微信一键登录；在「我的」中绑定同一手机号与密码后，即可在手机与电脑端随时翻阅同一本人生图鉴。
        </p>
      </div>
    </div>
  );
}
