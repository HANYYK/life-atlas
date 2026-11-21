import { NextRequest, NextResponse } from "next/server";
import { createDefaultUserAtlas } from "@/data/default-user-atlas";
import {
  readUserAtlasFromDisk,
  sanitizeAtlasDatabase,
  writeUserAtlasToDisk,
} from "@/lib/server/atlas-store";

export const dynamic = "force-dynamic";

function extractSpaceId(request: NextRequest): string {
  const raw = request.headers.get("X-Atlas-Space") || "";
  const clean = raw.trim().replace(/[^a-zA-Z0-9_-]/g, "");
  return clean.length >= 4 ? clean.slice(0, 64) : "";
}

/** GET /api/atlas 获取当前登录账号或当前设备的私人图鉴全量数据 */
export async function GET(request: NextRequest) {
  try {
    const spaceId = extractSpaceId(request);
    const data = await readUserAtlasFromDisk(spaceId);
    return NextResponse.json({
      ok: true,
      storageMode: process.env.NEXT_PUBLIC_STORAGE_MODE || "local",
      data,
    });
  } catch (error) {
    console.error("[GET /api/atlas] 读取失败:", error);
    return NextResponse.json(
      { ok: false, error: "读取本地人生档案失败" },
      { status: 500 }
    );
  }
}

/** PUT /api/atlas 更新并持久化当前账号的私人图鉴数据 */
export async function PUT(request: NextRequest) {
  try {
    const spaceId = extractSpaceId(request);
    const body = await request.json();
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { ok: false, error: "无效的档案数据格式" },
        { status: 400 }
      );
    }
    const cleanData = sanitizeAtlasDatabase(body);
    const saved = await writeUserAtlasToDisk(cleanData, spaceId);
    return NextResponse.json({ ok: true, data: saved });
  } catch (error) {
    console.error("[PUT /api/atlas] 保存失败:", error);
    return NextResponse.json(
      { ok: false, error: "保存人生档案时发生错误" },
      { status: 500 }
    );
  }
}

/** POST /api/atlas 执行特殊档案管理动作：reset-blank | reset-demo | import */
export async function POST(request: NextRequest) {
  try {
    const spaceId = extractSpaceId(request);
    const body = await request.json();
    const action = body?.action;

    if (action === "reset-blank") {
      const blank = createDefaultUserAtlas(true);
      const saved = await writeUserAtlasToDisk(blank, spaceId);
      return NextResponse.json({ ok: true, data: saved });
    }

    if (action === "reset-demo") {
      const demo = createDefaultUserAtlas(false);
      const saved = await writeUserAtlasToDisk(demo, spaceId);
      return NextResponse.json({ ok: true, data: saved });
    }

    if (action === "import" && body?.payload) {
      const imported = sanitizeAtlasDatabase(body.payload);
      const saved = await writeUserAtlasToDisk(imported, spaceId);
      return NextResponse.json({ ok: true, data: saved });
    }

    return NextResponse.json(
      { ok: false, error: "未知的操作指令" },
      { status: 400 }
    );
  } catch (error) {
    console.error("[POST /api/atlas] 操作失败:", error);
    return NextResponse.json(
      { ok: false, error: "执行档案管理操作失败" },
      { status: 500 }
    );
  }
}
