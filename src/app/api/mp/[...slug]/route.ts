import { NextRequest } from "next/server";
import { getLocalD1Adapter } from "@/lib/server/local-d1";
// 直接复用与 Cloudflare Workers 线上完全一致的小程序 19 实体业务与 RBAC 鉴权模块
import { handleMiniProgramApi } from "../../../../../cloudflare/mp-api.mjs";

export const dynamic = "force-dynamic";

async function dispatch(request: NextRequest) {
  const env = {
    DB: getLocalD1Adapter(),
    WECHAT_APP_ID: process.env.WECHAT_APP_ID || "",
    WECHAT_APP_SECRET: process.env.WECHAT_APP_SECRET || "",
    AI_PROVIDER_API_KEY: process.env.AI_PROVIDER_API_KEY || "",
  };
  return handleMiniProgramApi(request, env);
}

export async function GET(request: NextRequest) {
  return dispatch(request);
}
export async function POST(request: NextRequest) {
  return dispatch(request);
}
export async function PUT(request: NextRequest) {
  return dispatch(request);
}
export async function DELETE(request: NextRequest) {
  return dispatch(request);
}
export async function OPTIONS(request: NextRequest) {
  return dispatch(request);
}
