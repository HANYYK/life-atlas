import { promises as fs } from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";

const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const MAX_FILE_SIZE = 8 * 1024 * 1024; // 8MB 上限

/**
 * POST /api/upload
 * 本地图片上传与持久化接口，将照片安全存放在 public/uploads/ 目录
 */
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "请选择需要上传的图片文件" },
        { status: 400 }
      );
    }

    const ext = ALLOWED_MIME_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { ok: false, error: "仅支持 JPG、PNG、WebP 或 GIF 格式的图片" },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { ok: false, error: "单张图片大小请控制在 8MB 以内" },
        { status: 400 }
      );
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });

    const safeId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const fileName = `atlas-${safeId}${ext}`;
    const targetPath = path.join(uploadDir, fileName);

    const arrayBuffer = await file.arrayBuffer();
    await fs.writeFile(targetPath, Buffer.from(arrayBuffer));

    return NextResponse.json({
      ok: true,
      url: `/uploads/${fileName}`,
      name: file.name,
    });
  } catch (error) {
    console.error("[POST /api/upload] 上传图片失败:", error);
    return NextResponse.json(
      { ok: false, error: "图片保存失败，请稍后重试" },
      { status: 500 }
    );
  }
}
