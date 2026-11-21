import fs from "node:fs";
import path from "node:path";
// Node 24 原生内置 SQLite，用于本地 1:1 仿真 Cloudflare D1 运行环境
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require("node:sqlite");

const DATA_DIR = path.join(process.cwd(), "data");
const SQLITE_PATH = path.join(DATA_DIR, "life-atlas-mp.sqlite");
const SCHEMA_PATH = path.join(process.cwd(), "cloudflare", "d1-schema-v2.sql");

let cachedDb: any = null;

/** 对已有本地库执行幂等字段升级（确保零数据丢失升级账号密码与微信手机号体系） */
function ensureAuthColumnsAndIndexes(db: any) {
  const cols = db
    .prepare("PRAGMA table_info(users)")
    .all()
    .map((c: any) => c.name);

  const additions: [string, string][] = [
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

/**
 * 创建与 Cloudflare D1 API 完全一致的本地 SQLite 适配器，
 * 使本地 Next.js 开发环境直接复用 cloudflare/mp-api.mjs 同一套结构化后端代码与权限校验。
 */
export function getLocalD1Adapter() {
  if (!cachedDb) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const db = new DatabaseSync(SQLITE_PATH);
    db.exec("PRAGMA foreign_keys = ON;");
    const schemaSql = fs.readFileSync(SCHEMA_PATH, "utf-8");
    db.exec(schemaSql);
    ensureAuthColumnsAndIndexes(db);
    cachedDb = db;
  }

  return {
    prepare(sql: string) {
      const stmt = cachedDb.prepare(sql);
      const makeRunner = (params: unknown[]) => ({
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
        bind(...params: unknown[]) {
          return makeRunner(params);
        },
        ...makeRunner([]),
      };
    },
  };
}
