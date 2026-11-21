-- ============================================================================
-- 人生图鉴 Life Atlas — Cloudflare D1 (Serverless SQLite 免费层) 表结构
-- 已预创建数据库：life-atlas-db (APAC 亚太区域，免费额度 5GB 存储 / 每日 500万读 / 10万写)
-- ============================================================================

CREATE TABLE IF NOT EXISTS atlas_spaces (
  space_id TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS atlas_media (
  id TEXT PRIMARY KEY,
  space_id TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  data_base64 TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_atlas_media_space ON atlas_media(space_id);
