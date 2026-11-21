"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { EditorialModal } from "@/components/ui/EditorialModal";
import { useAtlas } from "@/context/AtlasContext";
import { formatEditorialDate } from "@/lib/utils";
import { MemoryItem } from "@/types/atlas";

type CardStyleVariant = "paper" | "ink" | "gallery";

interface MemoryCardGeneratorModalProps {
  memory: MemoryItem | null;
  open: boolean;
  onClose: () => void;
}

/**
 * Canvas 自动换行文本绘制工具（支持中英文混排断行）
 */
function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const chars = Array.from(text.replace(/\r/g, ""));
  let line = "";
  let lineCount = 0;
  let cursorY = y;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === "\n") {
      ctx.fillText(line, x, cursorY);
      line = "";
      lineCount++;
      cursorY += lineHeight;
      if (lineCount >= maxLines) return cursorY;
      continue;
    }
    const testLine = line + ch;
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && line.length > 0) {
      if (lineCount === maxLines - 1) {
        ctx.fillText(line.slice(0, -1) + "……", x, cursorY);
        return cursorY + lineHeight;
      }
      ctx.fillText(line, x, cursorY);
      line = ch;
      lineCount++;
      cursorY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line && lineCount < maxLines) {
    ctx.fillText(line, x, cursorY);
    cursorY += lineHeight;
  }
  return cursorY;
}

/**
 * 差异化核心功能 #4：人生记忆卡（Life Memory Card）视觉生成与导出工作室
 * 所有导出与分享完全由用户主动选择触发，默认完全私密。
 */
export function MemoryCardGeneratorModal({
  memory,
  open,
  onClose,
}: MemoryCardGeneratorModalProps) {
  const { atlas, notify } = useAtlas();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [variant, setVariant] = useState<CardStyleVariant>("paper");
  const [includeSignature, setIncludeSignature] = useState(
    atlas?.profile.showSignatureOnCard ?? true
  );
  const [copiedText, setCopiedText] = useState(false);

  const renderCardToCanvas = useCallback(async () => {
    if (!memory || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 900;
    const H = 1240;
    canvas.width = W;
    canvas.height = H;

    // 配色方案
    const palette =
      variant === "ink"
        ? {
            bg: "#181816",
            card: "#21201D",
            ink: "#EFECE4",
            sub: "#B0AA9E",
            muted: "#7D786E",
            accent: "#8FB09D",
            rule: "#36342F",
          }
        : variant === "gallery"
        ? {
            bg: "#ECE7DD",
            card: "#FAF8F3",
            ink: "#1C1B18",
            sub: "#57534C",
            muted: "#8A847A",
            accent: "#4B5E6D",
            rule: "#DCD5C7",
          }
        : {
            bg: "#F6F3EC",
            card: "#FCFBF8",
            ink: "#1C1B18",
            sub: "#57534C",
            muted: "#8A847A",
            accent: "#2B4236",
            rule: "#E2DCD0",
          };

    // 1. 背景底纸与内框装帧线
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = palette.card;
    ctx.fillRect(42, 42, W - 84, H - 84);
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 42, W - 84, H - 84);

    // 2. 顶部馆藏刊眉
    ctx.fillStyle = palette.muted;
    ctx.font = '500 18px Georgia, "Songti SC", serif';
    ctx.fillText("LIFE ATLAS · 人生图鉴记忆卡", 92, 108);

    ctx.textAlign = "right";
    ctx.fillText(memory.archiveNo, W - 92, 108);
    ctx.textAlign = "left";

    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(92, 130);
    ctx.lineTo(W - 92, 130);
    ctx.stroke();

    // 3. 绘制摄影画幅（含跨域安全降级艺术插页，保证 100% 可导出不报 Tainted 错误）
    const imgX = 92;
    const imgY = 160;
    const imgW = W - 184;
    const imgH = 440;

    // 先绘制艺术几何底衬
    ctx.fillStyle = variant === "ink" ? "#2A2925" : "#EAE4D8";
    ctx.fillRect(imgX, imgY, imgW, imgH);

    ctx.save();
    ctx.beginPath();
    ctx.rect(imgX, imgY, imgW, imgH);
    ctx.clip();

    const coverUrl = memory.photos[0]?.url;
    let drewPhoto = false;

    if (coverUrl) {
      try {
        const img = new Image();
        img.crossOrigin = "anonymous";
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error("load failed"));
          img.src = coverUrl;
        });

        const scale = Math.max(imgW / img.width, imgH / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const dx = imgX + (imgW - drawW) / 2;
        const dy = imgY + (imgH - drawH) / 2;
        ctx.drawImage(img, dx, dy, drawW, drawH);
        drewPhoto = true;
      } catch {
        drewPhoto = false;
      }
    }

    if (!drewPhoto) {
      // 若离线或外部图片无 CORS 头，绘制高雅等高线馆藏版画插页
      ctx.strokeStyle = palette.accent;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 1.5;
      for (let r = 60; r <= 320; r += 52) {
        ctx.beginPath();
        ctx.arc(imgX + imgW * 0.78, imgY + imgH * 0.3, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = palette.muted;
      ctx.font = 'italic 22px Georgia, "Songti SC", serif';
      ctx.fillText("ARCHIVE EDITION · A LIVED MOMENT", imgX + 36, imgY + imgH - 38);
    }
    ctx.restore();

    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(imgX, imgY, imgW, imgH);

    // 4. 日期与地点坐标
    let cursorY = imgY + imgH + 54;
    ctx.fillStyle = palette.accent;
    ctx.font = '500 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    const metaLine = [
      formatEditorialDate(memory.occurredAt),
      memory.location || null,
      memory.seasonNote || null,
    ]
      .filter(Boolean)
      .join("  ·  ");
    ctx.fillText(metaLine, 92, cursorY);

    // 5. 标题
    cursorY += 54;
    ctx.fillStyle = palette.ink;
    ctx.font = '600 36px "Songti SC", "Noto Serif SC", "PingFang SC", serif';
    cursorY = drawWrappedText(
      ctx,
      memory.title,
      92,
      cursorY,
      W - 184,
      50,
      2
    );

    // 6. 经历正文摘录
    cursorY += 22;
    ctx.fillStyle = palette.sub;
    ctx.font = '400 23px "PingFang SC", "Microsoft YaHei", sans-serif';
    cursorY = drawWrappedText(
      ctx,
      memory.story,
      92,
      cursorY,
      W - 184,
      38,
      5
    );

    // 7. 当时的内心感受引文框
    if (memory.feelings) {
      cursorY += 22;
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(92, cursorY - 20);
      ctx.lineTo(92, cursorY + 56);
      ctx.stroke();

      ctx.fillStyle = palette.ink;
      ctx.font = 'italic 22px Georgia, "Songti SC", "PingFang SC", serif';
      drawWrappedText(
        ctx,
        `「${memory.feelings}」`,
        114,
        cursorY + 6,
        W - 206,
        35,
        2
      );
    }

    // 8. 底部印鉴落款
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(92, H - 125);
    ctx.lineTo(W - 92, H - 125);
    ctx.stroke();

    ctx.fillStyle = palette.muted;
    ctx.font = '400 18px "PingFang SC", sans-serif';
    const authorText = includeSignature
      ? `记录人：${atlas?.profile.nickname || "旅人"}`
      : "私人生活档案留存";
    ctx.fillText(authorText, 92, H - 82);

    ctx.textAlign = "right";
    ctx.font = 'italic 18px Georgia, "Songti SC", serif';
    ctx.fillText("一张不断生长的人生地图", W - 92, H - 82);
    ctx.textAlign = "left";
  }, [memory, variant, includeSignature, atlas?.profile.nickname]);

  useEffect(() => {
    if (open && memory) {
      renderCardToCanvas();
    }
  }, [open, memory, renderCardToCanvas]);

  if (!memory) return null;

  const handleDownloadPng = () => {
    if (!canvasRef.current) return;
    try {
      const dataUrl = canvasRef.current.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `人生记忆卡-${memory.archiveNo}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      notify("高清人生记忆卡已导出至本地", "success");
    } catch {
      notify("生成图片失败，请更换本地上传照片后重试", "warn");
    }
  };

  const handleCopyShareText = async () => {
    const summary = `【人生记忆卡 · ${memory.archiveNo}】\n${memory.title}\n${formatEditorialDate(
      memory.occurredAt
    )}${memory.location ? ` · ${memory.location}` : ""}\n\n${memory.story}${
      memory.feelings ? `\n\n「${memory.feelings}」` : ""
    }\n—— 记录于 人生图鉴 Life Atlas`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
      notify("记忆卡片文字已复制，可自由选择是否分享", "success");
    } catch {
      notify("复制失败，请手动选择复制", "warn");
    }
  };

  return (
    <EditorialModal
      open={open}
      onClose={onClose}
      title="生成人生记忆卡"
      subtitle="LIFE MEMORY VISUAL CARD"
      maxWidthClass="max-w-3xl"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* 左侧实时画幅预览 */}
        <div className="md:col-span-7 bg-canvas p-4 rounded border border-hairline flex justify-center">
          <canvas
            ref={canvasRef}
            className="w-full max-w-[340px] h-auto shadow-elevated rounded-[3px]"
          />
        </div>

        {/* 右侧版式控制与主动导出面板 */}
        <div className="md:col-span-5 space-y-5">
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-ink-secondary mb-2.5">
              选择典藏装帧版式
            </h3>
            <div className="space-y-2">
              {[
                {
                  key: "paper" as CardStyleVariant,
                  name: "暖白棉浆相纸",
                  desc: "温润米白底纸配深松林绿印记",
                },
                {
                  key: "ink" as CardStyleVariant,
                  name: "深墨暗房典藏",
                  desc: "静谧深墨黑卡配微光苔绿字迹",
                },
                {
                  key: "gallery" as CardStyleVariant,
                  name: "画廊亚麻衬纸",
                  desc: "展览级象牙衬底配雾霭灰蓝索引",
                },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setVariant(opt.key)}
                  className={`w-full text-left px-3.5 py-2.5 rounded border transition-colors ${
                    variant === opt.key
                      ? "border-accent-moss bg-accent-moss-soft"
                      : "border-hairline bg-canvas hover:bg-subtle"
                  }`}
                >
                  <p className="text-sm font-medium text-ink">{opt.name}</p>
                  <p className="text-xs text-ink-muted">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-ink-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={includeSignature}
              onChange={(e) => setIncludeSignature(e.target.checked)}
              className="rounded border-hairline"
            />
            <span>在记忆卡底部显示我的昵称署名</span>
          </label>

          <div className="pt-2 space-y-2.5">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm rounded bg-accent-moss text-white hover:opacity-95 transition-opacity"
            >
              <Download className="w-4 h-4" />
              <span>导出高清 PNG 记忆卡图片</span>
            </button>

            <button
              type="button"
              onClick={handleCopyShareText}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm rounded border border-hairline bg-canvas hover:bg-subtle text-ink transition-colors"
            >
              {copiedText ? (
                <Check className="w-4 h-4 text-accent-moss" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              <span>{copiedText ? "已复制文字摘要" : "复制文字版卡片内容"}</span>
            </button>
          </div>

          <p className="text-[11px] text-ink-muted leading-relaxed border-t border-hairline pt-3">
            隐私承诺：记忆卡完全在你的浏览器本地渲染生成，不会自动上传或公开到任何外部平台。是否保存或分享给重要的人，完全由你决定。
          </p>
        </div>
      </div>
    </EditorialModal>
  );
}
