"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  KeyRound,
  LogIn,
  LogOut,
  MonitorSmartphone,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { SessionDevice, useAuth } from "@/context/AuthContext";
import { useAtlas } from "@/context/AtlasContext";

export function WebAccountCard() {
  const {
    user,
    logout,
    changePassword,
    updateSecurityQuestion,
    fetchSessions,
    logoutOtherDevices,
    deleteAccount,
  } = useAuth();
  const { notify } = useAtlas();

  const [panel, setPanel] = useState<"" | "pwd" | "secq" | "sessions" | "delete">("");
  const [busy, setBusy] = useState(false);

  const [oldPwd, setOldPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");

  const [secQ, setSecQ] = useState("");
  const [secA, setSecA] = useState("");
  const [secPwd, setSecPwd] = useState("");

  const [sessions, setSessions] = useState<SessionDevice[]>([]);
  const [delPwd, setDelPwd] = useState("");

  if (!user) {
    return (
      <section className="p-6 bg-surface border border-hairline rounded-[10px] shadow-paper flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs text-accent-moss font-medium">
            <ShieldCheck className="w-4 h-4" />
            <span>ACCOUNT & CLOUD SYNC</span>
          </div>
          <h2 className="font-serif text-xl text-ink">
            登录你的账号，随时同步私人图鉴
          </h2>
          <p className="text-xs text-ink-secondary leading-relaxed">
            每个账号拥有独立的私人图鉴空间；绑定同一手机号与密码后，可在小程序与网页版无缝同步。
          </p>
        </div>
        <Link
          href="/auth"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[8px] bg-accent-moss text-canvas text-sm font-medium hover:opacity-95 shrink-0"
        >
          <LogIn className="w-4 h-4" />
          <span>手机号登录 / 注册</span>
        </Link>
      </section>
    );
  }

  async function openSessions() {
    setPanel(panel === "sessions" ? "" : "sessions");
    try {
      const list = await fetchSessions();
      setSessions(list);
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : "加载设备失败", "warn");
    }
  }

  async function submitPwd(e: React.FormEvent) {
    e.preventDefault();
    if (newPwd.length < 8 || newPwd !== confirmPwd) {
      notify("请确保新密码 ≥ 8 位且两次输入一致", "warn");
      return;
    }
    setBusy(true);
    try {
      const msg = await changePassword(oldPwd, newPwd);
      notify(msg, "success");
      setOldPwd("");
      setNewPwd("");
      setConfirmPwd("");
      setPanel("");
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : "修改失败", "warn");
    } finally {
      setBusy(false);
    }
  }

  async function submitSecQ(e: React.FormEvent) {
    e.preventDefault();
    if (!secQ.trim() || secA.trim().length < 2) {
      notify("请填写完整密保问题和至少 2 位答案", "warn");
      return;
    }
    setBusy(true);
    try {
      await updateSecurityQuestion({
        currentPassword: secPwd,
        securityQuestion: secQ.trim(),
        securityAnswer: secA.trim(),
      });
      notify("密保问题已安全保存", "success");
      setSecA("");
      setSecPwd("");
      setPanel("");
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : "保存失败", "warn");
    } finally {
      setBusy(false);
    }
  }

  async function handleKickOthers() {
    setBusy(true);
    try {
      await logoutOtherDevices();
      const list = await fetchSessions();
      setSessions(list);
      notify("其他设备已全部安全下线", "success");
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : "操作失败", "warn");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await deleteAccount({ currentPassword: delPwd, confirmText: delPwd });
      setPanel("");
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : "注销失败", "warn");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="p-6 bg-surface border border-hairline rounded-[10px] shadow-paper space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs text-accent-moss font-medium">
            <ShieldCheck className="w-4 h-4" />
            <span>已登录账号 · 私密安全保护</span>
          </div>
          <h2 className="font-serif text-xl text-ink mt-1">
            {user.nickname}
            <span className="text-sm font-sans text-ink-secondary ml-2">
              {user.phoneMasked || user.username}
            </span>
          </h2>
          <p className="text-xs text-ink-muted mt-0.5">
            {user.hasWechatBound ? "已绑定小程序微信登录 · " : "尚未绑定微信登录（可在小程序「我的」中绑定） · "}
            {user.hasSecurityQuestion ? `已设密保：${user.securityQuestion}` : "建议设置密保用于找回密码"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPanel(panel === "pwd" ? "" : "pwd")}
            className="px-3 py-1.5 rounded-[6px] border border-hairline bg-canvas text-xs text-ink hover:bg-subtle inline-flex items-center gap-1"
          >
            <KeyRound className="w-3.5 h-3.5" />
            修改密码
          </button>
          <button
            type="button"
            onClick={() => {
              setSecQ(user.securityQuestion || "");
              setPanel(panel === "secq" ? "" : "secq");
            }}
            className="px-3 py-1.5 rounded-[6px] border border-hairline bg-canvas text-xs text-ink hover:bg-subtle"
          >
            密保设置
          </button>
          <button
            type="button"
            onClick={openSessions}
            className="px-3 py-1.5 rounded-[6px] border border-hairline bg-canvas text-xs text-ink hover:bg-subtle inline-flex items-center gap-1"
          >
            <MonitorSmartphone className="w-3.5 h-3.5" />
            登录设备
          </button>
          <button
            type="button"
            onClick={logout}
            className="px-3 py-1.5 rounded-[6px] bg-ink text-canvas text-xs hover:opacity-90 inline-flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" />
            退出登录
          </button>
          <button
            type="button"
            onClick={() => setPanel(panel === "delete" ? "" : "delete")}
            className="px-3 py-1.5 rounded-[6px] border border-red-200 text-xs text-red-700 hover:bg-red-50 inline-flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            注销
          </button>
        </div>
      </div>

      {/* 修改密码展开区 */}
      {panel === "pwd" && (
        <form
          onSubmit={submitPwd}
          className="p-4 rounded-[8px] bg-canvas border border-hairline grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          {user.hasPassword && (
            <input
              type="password"
              value={oldPwd}
              onChange={(e) => setOldPwd(e.target.value)}
              placeholder="输入当前原密码"
              className="px-3 py-2 rounded-[6px] bg-surface border border-hairline text-xs text-ink"
            />
          )}
          <input
            type="password"
            value={newPwd}
            onChange={(e) => setNewPwd(e.target.value)}
            placeholder="新密码（≥8位含字母数字）"
            className="px-3 py-2 rounded-[6px] bg-surface border border-hairline text-xs text-ink"
          />
          <div className="flex gap-2">
            <input
              type="password"
              value={confirmPwd}
              onChange={(e) => setConfirmPwd(e.target.value)}
              placeholder="确认新密码"
              className="flex-1 px-3 py-2 rounded-[6px] bg-surface border border-hairline text-xs text-ink"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-[6px] bg-accent-moss text-canvas text-xs font-medium shrink-0"
            >
              更新
            </button>
          </div>
        </form>
      )}

      {/* 密保问题展开区 */}
      {panel === "secq" && (
        <form
          onSubmit={submitSecQ}
          className="p-4 rounded-[8px] bg-canvas border border-hairline grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          {user.hasPassword && (
            <input
              type="password"
              value={secPwd}
              onChange={(e) => setSecPwd(e.target.value)}
              placeholder="验证当前登录密码"
              className="px-3 py-2 rounded-[6px] bg-surface border border-hairline text-xs text-ink"
            />
          )}
          <input
            type="text"
            value={secQ}
            onChange={(e) => setSecQ(e.target.value)}
            placeholder="密保问题"
            className="px-3 py-2 rounded-[6px] bg-surface border border-hairline text-xs text-ink"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={secA}
              onChange={(e) => setSecA(e.target.value)}
              placeholder="密保答案"
              className="flex-1 px-3 py-2 rounded-[6px] bg-surface border border-hairline text-xs text-ink"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-[6px] bg-accent-moss text-canvas text-xs font-medium shrink-0"
            >
              保存
            </button>
          </div>
        </form>
      )}

      {/* 登录设备展开区 */}
      {panel === "sessions" && (
        <div className="p-4 rounded-[8px] bg-canvas border border-hairline space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink">
              当前活跃登录设备（{sessions.length}）
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={handleKickOthers}
              className="text-xs text-red-700 hover:underline"
            >
              一键下线其他设备
            </button>
          </div>
          {sessions.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between text-xs py-1.5 border-t border-hairline/70"
            >
              <span className="text-ink">
                {s.deviceLabel}
                {s.isCurrent && (
                  <span className="ml-2 px-1.5 py-0.5 rounded bg-accent-moss-soft text-accent-moss text-[10px]">
                    当前设备
                  </span>
                )}
              </span>
              <span className="text-ink-muted">
                有效期至 {s.expiresAt.slice(0, 10)}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* 注销展开区 */}
      {panel === "delete" && (
        <form
          onSubmit={handleDelete}
          className="p-4 rounded-[8px] bg-red-50/70 border border-red-200 flex flex-col sm:flex-row gap-3 items-center"
        >
          <p className="text-xs text-red-800 flex-1">
            永久注销将级联删除账号及个人数据且不可恢复，请输入
            {user.hasPassword ? "当前登录密码" : "「确认注销」"}确认：
          </p>
          <input
            type={user.hasPassword ? "password" : "text"}
            value={delPwd}
            onChange={(e) => setDelPwd(e.target.value)}
            placeholder={user.hasPassword ? "输入登录密码" : "输入：确认注销"}
            className="px-3 py-2 rounded-[6px] bg-surface border border-red-200 text-xs text-ink w-full sm:w-48"
          />
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 rounded-[6px] bg-red-700 text-white text-xs font-medium shrink-0"
          >
            确认永久注销
          </button>
        </form>
      )}
    </section>
  );
}
