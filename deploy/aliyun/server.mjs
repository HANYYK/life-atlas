/**
 * Life Atlas｜人生图鉴 — 阿里云 ECS 2核2G 极轻生产级独立服务端
 *
 * 特点：
 * - 零第三方依赖（仅需 Node.js >= 22.13 / 24），内存占用约 40MB，极适合 2核2G ECS 长期稳跑
 * - 直接复用 cloudflare/mp-api.mjs 全套 21 表业务、账号密码、微信一键登录、内容安全与情侣(2人)/家人(6人)共同编辑
 * - 自动初始化并开启 SQLite WAL 模式，支持照片二进制上传与下载
 *
 * 启动方式：
 *   node deploy/aliyun/server.mjs
 */

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { handleMiniProgramApi } from "../../cloudflare/mp-api.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..", "..");

/** 轻量加载 .env 文件（不依赖 dotenv） */
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key && process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(__dirname, ".env"));
loadEnvFile(path.join(ROOT_DIR, ".env.local"));
loadEnvFile(path.join(ROOT_DIR, ".env"));

const PORT = Number(process.env.PORT || 3080);
const HOST = process.env.HOST || "127.0.0.1";
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(ROOT_DIR, "data");
const SQLITE_PATH = path.join(DATA_DIR, "life-atlas-mp.sqlite");
const SCHEMA_PATH = path.join(ROOT_DIR, "cloudflare", "d1-schema-v2.sql");

function ensureAuthColumnsAndIndexes(db) {
  const cols = db
    .prepare("PRAGMA table_info(users)")
    .all()
    .map((c) => c.name);

  const additions = [
    ["username", "TEXT"],
    ["phone", "TEXT"],
    ["password_hash", "TEXT DEFAULT ''"],
    ["password_updated_at", "TEXT DEFAULT ''"],
    ["security_question", "TEXT DEFAULT ''"],
    ["security_answer_hash", "TEXT DEFAULT ''"],
    ["last_login_at", "TEXT DEFAULT ''"],
  ];

  for (const [col, def] of additions) {
    if (!cols.includes(col)) {
      db.exec(`ALTER TABLE users ADD COLUMN ${col} ${def};`);
    }
  }

  db.exec(
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users(username) WHERE username IS NOT NULL AND username != '';"
  );
  db.exec(
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone ON users(phone) WHERE phone IS NOT NULL AND phone != '';"
  );
}

/** 初始化 SQLite（WAL 模式 + 5 秒锁等待，适合生产并发读写） */
function createSqliteD1Adapter() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(SQLITE_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA synchronous = NORMAL;");
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA foreign_keys = ON;");

  const schemaSql = fs.readFileSync(SCHEMA_PATH, "utf8");
  db.exec(schemaSql);
  ensureAuthColumnsAndIndexes(db);

  const adapter = {
    prepare(sql) {
      const stmt = db.prepare(sql);
      const makeRunner = (params) => ({
        async first() {
          const row = stmt.get(...params);
          return row === undefined ? null : row;
        },
        async all() {
          const results = stmt.all(...params);
          return { results, success: true };
        },
        async run() {
          const info = stmt.run(...params);
          return { success: true, meta: info };
        },
      });
      return {
        bind(...params) {
          return makeRunner(params);
        },
        ...makeRunner([]),
      };
    },
    close() {
      db.close();
    },
  };

  return adapter;
}

const DB = createSqliteD1Adapter();

const runtimeEnv = {
  DB,
  WECHAT_APP_ID: process.env.WECHAT_APP_ID || "",
  WECHAT_APP_SECRET: process.env.WECHAT_APP_SECRET || "",
  AI_PROVIDER_API_KEY: process.env.AI_PROVIDER_API_KEY || "",
};

const MAX_BODY_BYTES = 4 * 1024 * 1024; // 单次请求最大 4MB（图片限制 1.5MB）

/** 读取原始请求体 Buffer */
function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error("BODY_TOO_LARGE"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const method = req.method || "GET";
    const hostHeader = req.headers.host || `${HOST}:${PORT}`;
    const proto = req.headers["x-forwarded-proto"] || "http";
    const fullUrl = `${proto}://${hostHeader}${req.url || "/"}`;
    const parsed = new URL(fullUrl);

    // 健康检查端点（方便 Caddy / 监控 / 备案后核验）
    if (parsed.pathname === "/health" || parsed.pathname === "/") {
      const payload = JSON.stringify({
        ok: true,
        service: "life-atlas-mp-api",
        wechatConfigured: Boolean(
          runtimeEnv.WECHAT_APP_ID && runtimeEnv.WECHAT_APP_SECRET
        ),
        time: new Date().toISOString(),
      });
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(payload);
      return;
    }

    if (!parsed.pathname.startsWith("/api/mp")) {
      res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: false, error: "Not Found" }));
      return;
    }

    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (v === undefined) continue;
      if (Array.isArray(v)) headers.set(k, v.join(", "));
      else headers.set(k, v);
    }

    let bodyBuffer = undefined;
    if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
      bodyBuffer = await readRawBody(req);
    }

    const webRequest = new Request(fullUrl, {
      method,
      headers,
      body: bodyBuffer && bodyBuffer.length > 0 ? bodyBuffer : undefined,
    });

    const webResponse = await handleMiniProgramApi(webRequest, runtimeEnv);
    const outHeaders = {};
    webResponse.headers.forEach((val, key) => {
      outHeaders[key] = val;
    });

    const arrBuf = await webResponse.arrayBuffer();
    res.writeHead(webResponse.status, outHeaders);
    res.end(Buffer.from(arrBuf));
  } catch (err) {
    if (err?.message === "BODY_TOO_LARGE") {
      res.writeHead(413, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: false, error: "请求体积超过限制" }));
      return;
    }
    console.error("[life-atlas-ecs] error:", err);
    res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: false, error: "服务暂时繁忙，请稍后重试" }));
  }
});

server.listen(PORT, HOST, () => {
  console.log(
    `[Life Atlas ECS] 服务已启动 -> http://${HOST}:${PORT} (SQLite: ${SQLITE_PATH})`
  );
  console.log(
    `[Life Atlas ECS] 微信一键登录与内容安全状态: ${
      runtimeEnv.WECHAT_APP_ID && runtimeEnv.WECHAT_APP_SECRET
        ? "已配置正式密钥"
        : "待配置 WECHAT_APP_ID / WECHAT_APP_SECRET"
    }`
  );
});

for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    server.close(() => {
      DB.close();
      process.exit(0);
    });
  });
}
