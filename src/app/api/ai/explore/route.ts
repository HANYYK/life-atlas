import { NextRequest, NextResponse } from "next/server";
import {
  getAdjacentExplorations,
  getSerendipityExplorations,
} from "@/data/inspirations";
import { readUserAtlasFromDisk } from "@/lib/server/atlas-store";

/**
 * POST /api/ai/explore
 * 为未来接入大语言模型（LLM）预留的服务端安全接口。
 * - 密钥仅从服务端环境变量 AI_PROVIDER_API_KEY 读取，绝不暴露到前端。
 * - 当未配置外部 AI 密钥时，诚实标注 provider: "local-curatorial-engine"，绝不伪造已连接外部大模型。
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const seed = typeof body?.seed === "number" ? body.seed : 0;
    const atlas = await readUserAtlasFromDisk();

    const hasExternalAiKey = Boolean(process.env.AI_PROVIDER_API_KEY?.trim());

    const serendipity = getSerendipityExplorations(
      atlas.wishes,
      atlas.profile.bookmarkedInspirationIds,
      atlas.profile.skippedInspirationIds,
      seed,
      4
    );

    const adjacent = getAdjacentExplorations(
      atlas.wishes,
      atlas.profile.bookmarkedInspirationIds,
      atlas.profile.skippedInspirationIds,
      4
    );

    return NextResponse.json({
      ok: true,
      provider: hasExternalAiKey
        ? "configured-ai-ready"
        : "local-curatorial-engine",
      message: hasExternalAiKey
        ? "已检测到服务端 AI 密钥配置，当前结合图鉴策展引擎输出推荐。"
        : "当前使用内置跨界策展引擎运行（未配置外部 AI 密钥，零隐私外传）。",
      serendipity,
      adjacent,
    });
  } catch (error) {
    console.error("[POST /api/ai/explore] 推荐计算异常:", error);
    return NextResponse.json(
      { ok: false, error: "生成探索启发失败" },
      { status: 500 }
    );
  }
}
