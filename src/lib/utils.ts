import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * 合并 Tailwind CSS 类名工具函数
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * 生成短且唯一的客户端/服务端通用 ID
 */
export function generateId(prefix = "la"): string {
  const randomPart = Math.random().toString(36).substring(2, 9);
  const timePart = Date.now().toString(36).slice(-5);
  return `${prefix}-${timePart}-${randomPart}`;
}

/**
 * 格式化日期为温润的中文编辑部样式（如：2026 年 11 月 20 日）
 */
export function formatEditorialDate(dateStr?: string): string {
  if (!dateStr) return "未设定日期";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  const year = parsed.getFullYear();
  const month = parsed.getMonth() + 1;
  const day = parsed.getDate();
  return `${year} 年 ${month} 月 ${day} 日`;
}

/**
 * 计算目标日期与今日的天数差（用于「写给未来的信」封存状态判断）
 */
export function getDaysUntil(unlockDateStr: string): number {
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const parts = unlockDateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 0;
  const targetMidnight = new Date(parts[0], parts[1] - 1, parts[2]);
  const diffMs = targetMidnight.getTime() - todayMidnight.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * 获取今日 YYYY-MM-DD 字符串
 */
export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
