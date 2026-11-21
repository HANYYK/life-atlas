import {
  resolveCategoryName,
  WISH_PRIORITY_MAP,
  WISH_STATUS_MAP,
} from "@/lib/constants";
import { getDaysUntil, getTodayDateString } from "@/lib/utils";
import { UserAtlasDatabase } from "@/types/atlas";

/**
 * 触发浏览器文件下载通用函数
 */
function triggerBrowserDownload(
  content: string,
  filename: string,
  mimeType: string
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

/**
 * 导出完整 JSON 数据备份（可用于跨设备恢复或留档）
 */
export function exportAtlasAsJson(atlas: UserAtlasDatabase) {
  const dateStr = getTodayDateString();
  const content = JSON.stringify(atlas, null, 2);
  triggerBrowserDownload(
    content,
    `life-atlas-backup-${dateStr}.json`,
    "application/json;charset=utf-8"
  );
}

/**
 * 导出排版优美的 Markdown 私人清单与人生档案手册
 */
export function exportAtlasAsMarkdown(atlas: UserAtlasDatabase) {
  const dateStr = getTodayDateString();
  const { profile, wishes, memories, futureHorizons, letters, lifeVersions } =
    atlas;

  const lines: string[] = [];
  lines.push(`# 人生图鉴 · Life Atlas — ${profile.nickname} 的私人生活档案`);
  lines.push("");
  lines.push(`> 「${profile.motto || "你想怎样度过这一生？"}」`);
  lines.push(`> 导出日期：${dateStr} · 人生阶段：${profile.stageLabel || "自由探索中"}`);
  lines.push("");
  lines.push("---");
  lines.push("");

  // 一、我的个人清单
  lines.push(`## 一、我的人生清单（共 ${wishes.length} 项）`);
  lines.push("");
  if (wishes.length === 0) {
    lines.push("_暂无记录的愿望。_");
    lines.push("");
  } else {
    wishes.forEach((w, idx) => {
      const statusLabel = WISH_STATUS_MAP[w.status]?.label || w.status;
      const catLabel = resolveCategoryName(
        w.category,
        profile.customCategories
      );
      const priorityLabel = WISH_PRIORITY_MAP[w.priority]?.label || w.priority;
      lines.push(`### ${idx + 1}. ${w.title}`);
      lines.push(
        `- **状态**：${statusLabel} ｜ **分类**：${catLabel} ｜ **心意**：${priorityLabel}`
      );
      if (w.targetTime) lines.push(`- **预计时间**：${w.targetTime}`);
      if (w.budget) lines.push(`- **预算参考**：${w.budget}`);
      if (w.whyWantToDo) lines.push(`- **为什么想做**：${w.whyWantToDo}`);
      if (w.expectedExperience)
        lines.push(`- **期待体验**：${w.expectedExperience}`);
      if (w.nextAction) lines.push(`- **下一步行动**：${w.nextAction}`);
      if (w.personalNotes) lines.push(`- **个人备注**：${w.personalNotes}`);
      lines.push("");
    });
  }

  lines.push("---");
  lines.push("");

  // 二、人生经历档案
  lines.push(`## 二、人生经历档案（共 ${memories.length} 篇）`);
  lines.push("");
  if (memories.length === 0) {
    lines.push("_暂无记录的人生经历。_");
    lines.push("");
  } else {
    memories.forEach((m) => {
      lines.push(`### 【${m.archiveNo}】${m.title}`);
      lines.push(
        `- **发生日期**：${m.occurredAt} ｜ **地点**：${m.location || "未注明"}${
          m.seasonNote ? ` ｜ **时令**：${m.seasonNote}` : ""
        }`
      );
      lines.push("");
      lines.push(m.story);
      lines.push("");
      if (m.feelings) {
        lines.push(`> **当时的感受**：${m.feelings}`);
        lines.push("");
      }
    });
  }

  lines.push("---");
  lines.push("");

  // 三、未来的自己
  lines.push(`## 三、未来的自己`);
  lines.push("");
  if (futureHorizons.now) {
    lines.push(`### 现在：我正在经历什么？`);
    lines.push(futureHorizons.now);
    lines.push("");
  }
  if (futureHorizons.nextStage) {
    lines.push(`### 下一阶段（1 - 3 年）：我希望发生什么变化？`);
    lines.push(futureHorizons.nextStage);
    lines.push("");
  }
  if (futureHorizons.distantFuture) {
    lines.push(`### 更远的未来：如果不受眼前条件限制，我想怎样生活？`);
    lines.push(futureHorizons.distantFuture);
    lines.push("");
  }

  // 已解锁信件才导出正文，未到期封存信件严格保护惊喜感
  if (letters.length > 0) {
    lines.push(`### 写给未来的信件（共 ${letters.length} 封）`);
    letters.forEach((lt) => {
      const daysLeft = getDaysUntil(lt.unlockDate);
      if (daysLeft > 0) {
        lines.push(
          `- 🔒 **《${lt.title}》**（封存中 · 将于 ${lt.unlockDate} 开启）`
        );
      } else {
        lines.push(`- ✉️ **《${lt.title}》**（开启日：${lt.unlockDate}）`);
        lines.push(`  > ${lt.content.replace(/\n/g, "\n  > ")}`);
      }
    });
    lines.push("");
  }

  // 四、人生版本记录
  if (lifeVersions.length > 0) {
    lines.push("---");
    lines.push("");
    lines.push(`## 四、人生版本记录`);
    lines.push("");
    lifeVersions.forEach((ver) => {
      lines.push(`### ${ver.versionName}`);
      if (ver.mostWanted) lines.push(`- **最想完成**：${ver.mostWanted}`);
      if (ver.changedWishes)
        lines.push(`- **心意变化**：${ver.changedWishes}`);
      if (ver.realizedThings)
        lines.push(`- **已经实现**：${ver.realizedThings}`);
      if (ver.newInterests) lines.push(`- **新近兴趣**：${ver.newInterests}`);
      if (ver.reflectionNote)
        lines.push(`- **版本注脚**：${ver.reflectionNote}`);
      lines.push("");
    });
  }

  triggerBrowserDownload(
    lines.join("\n"),
    `人生图鉴-私人档案-${dateStr}.md`,
    "text/markdown;charset=utf-8"
  );
}
