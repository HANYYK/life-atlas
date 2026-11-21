import { promises as fs } from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import type { AudioTrackMeta } from "@/types/atlas";

export const dynamic = "force-dynamic";

const AUDIO_DIR = path.join(process.cwd(), "public", "audio");

const ALLOWED_EXTENSIONS = new Set([".mp3", ".m4a", ".ogg", ".wav", ".flac"]);
const MAX_AUDIO_SIZE = 30 * 1024 * 1024; // 30MB 上限

export type { AudioTrackMeta };

/** 预置精选曲目元数据（支持与用户后续放入 public/audio/ 的任意 MP3 自动合并） */
const BUILTIN_TRACK_META: Record<
  string,
  { title: string; subtitle: string; artist: string; order: number }
> = {
  "gymnopedie-no-1.mp3": {
    title: "Gymnopédie No. 1",
    subtitle: "纸本钢琴 · 静读与翻页",
    artist: "Erik Satie / Kevin MacLeod (CC BY 4.0)",
    order: 1,
  },
  "windswept.mp3": {
    title: "Windswept",
    subtitle: "原声吉他与弦乐 · 山野与远行",
    artist: "Kevin MacLeod (CC BY 4.0)",
    order: 2,
  },
};

/**
 * GET /api/audio
 * 自动扫描 public/audio/ 目录下的全部音频文件，返回可供馆藏播放器使用的曲目列表。
 * 用户只要把新找的 MP3 拖入 public/audio/ 或在页面上传，无需修改代码即可自动识别。
 */
export async function GET() {
  try {
    await fs.mkdir(AUDIO_DIR, { recursive: true });
    const entries = await fs.readdir(AUDIO_DIR, { withFileTypes: true });

    const tracks: (AudioTrackMeta & { _order: number })[] = [];

    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext)) continue;

      const builtin = BUILTIN_TRACK_META[entry.name];
      const baseName = path.basename(entry.name, ext);

      tracks.push({
        id: entry.name,
        fileName: entry.name,
        title: builtin?.title || baseName,
        subtitle: builtin?.subtitle || "私人馆藏配乐",
        artist: builtin?.artist || "本地音频文件",
        url: `/audio/${encodeURIComponent(entry.name)}`,
        isBuiltin: Boolean(builtin),
        _order: builtin ? builtin.order : 100,
      });
    }

    tracks.sort((a, b) => {
      if (a._order !== b._order) return a._order - b._order;
      return a.title.localeCompare(b.title, "zh-CN");
    });

    const cleanTracks: AudioTrackMeta[] = tracks.map(
      ({ _order: _unused, ...rest }) => rest
    );

    return NextResponse.json({ ok: true, tracks: cleanTracks });
  } catch (error) {
    console.error("[GET /api/audio] 扫描音频目录失败:", error);
    return NextResponse.json(
      { ok: false, error: "读取馆藏音轨目录失败" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/audio
 * 支持用户直接在前端上传本地 MP3/M4A/OGG/WAV 到 public/audio/ 目录
 */
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "请选择需要添加的音频文件" },
        { status: 400 }
      );
    }

    const originalName = path.basename(file.name);
    const ext = path.extname(originalName).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        { ok: false, error: "仅支持 MP3、M4A、OGG、WAV 或 FLAC 音频文件" },
        { status: 400 }
      );
    }

    if (file.size > MAX_AUDIO_SIZE) {
      return NextResponse.json(
        { ok: false, error: "单个音频文件请控制在 30MB 以内" },
        { status: 400 }
      );
    }

    await fs.mkdir(AUDIO_DIR, { recursive: true });

    // 保留可读中文/英文原曲名，过滤路径非法字符
    const rawBase = path.basename(originalName, ext);
    const safeBase = rawBase.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").trim() || `track-${Date.now()}`;
    let targetFileName = `${safeBase}${ext}`;

    // 若同名已存在（且非内置曲目），附加短时间戳避免静默覆盖
    try {
      await fs.access(path.join(AUDIO_DIR, targetFileName));
      targetFileName = `${safeBase}-${String(Date.now()).slice(-4)}${ext}`;
    } catch {
      // 文件不存在，可直接使用原名
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(path.join(AUDIO_DIR, targetFileName), buffer);

    const newTrack: AudioTrackMeta = {
      id: targetFileName,
      fileName: targetFileName,
      title: path.basename(targetFileName, ext),
      subtitle: "私人馆藏配乐",
      artist: "本地音频文件",
      url: `/audio/${encodeURIComponent(targetFileName)}`,
      isBuiltin: false,
    };

    return NextResponse.json({ ok: true, track: newTrack });
  } catch (error) {
    console.error("[POST /api/audio] 上传音频失败:", error);
    return NextResponse.json(
      { ok: false, error: "保存音频文件失败" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/audio?fileName=xxx
 * 允许用户移除自己上传的自定义音轨（保护目录遍历）
 */
export async function DELETE(request: NextRequest) {
  try {
    const fileName = request.nextUrl.searchParams.get("fileName");
    if (!fileName) {
      return NextResponse.json(
        { ok: false, error: "缺少音频文件名参数" },
        { status: 400 }
      );
    }

    const safeName = path.basename(fileName);
    if (safeName !== fileName) {
      return NextResponse.json(
        { ok: false, error: "非法文件名" },
        { status: 400 }
      );
    }

    const targetPath = path.join(AUDIO_DIR, safeName);
    await fs.unlink(targetPath);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[DELETE /api/audio] 删除音频失败:", error);
    return NextResponse.json(
      { ok: false, error: "删除音频文件失败" },
      { status: 500 }
    );
  }
}
