-- ============================================================================
-- Life Atlas｜人生图鉴 — 完整 19 实体结构化数据库 Schema (Cloudflare D1 / SQLite)
-- 严格实现：个人数据与共同数据物理分表隔离、成员角色权限校验、AI 推荐与隐私授权控制
-- ============================================================================

-- 1. 用户主表（支持账号密码、微信一键手机号与微信 OpenID 多模统一身份）
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  openid TEXT UNIQUE,
  username TEXT,
  phone TEXT,
  password_hash TEXT DEFAULT '',
  password_updated_at TEXT DEFAULT '',
  security_question TEXT DEFAULT '',
  security_answer_hash TEXT DEFAULT '',
  auth_provider TEXT NOT NULL DEFAULT 'password',
  session_token TEXT UNIQUE NOT NULL,
  last_login_at TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

-- 2. 用户资料与隐私授权表
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  nickname TEXT NOT NULL,
  avatar_url TEXT DEFAULT '',
  motto TEXT DEFAULT '',
  bio TEXT DEFAULT '',
  life_stage TEXT DEFAULT '',
  theme TEXT NOT NULL DEFAULT 'warm-paper',
  privacy_private_by_default INTEGER NOT NULL DEFAULT 1,
  allow_shared_ai_recommendation INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

-- 3. 个人生命模型表（严格区分 explicit 用户明确表达 / behavior 实际行为 / ai_inferred AI 推测）
CREATE TABLE IF NOT EXISTS personal_life_models (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  dimension TEXT NOT NULL,
  content TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK(source_type IN ('explicit', 'behavior', 'ai_inferred')),
  confidence REAL NOT NULL DEFAULT 1.0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_plm_user ON personal_life_models(user_id);

-- 4. 个人兴趣标签表（仅 shared_for_co_ai = 1 才可参与共同图鉴 AI 推荐）
CREATE TABLE IF NOT EXISTS life_interests (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_key TEXT NOT NULL,
  tag TEXT NOT NULL,
  weight INTEGER NOT NULL DEFAULT 1,
  shared_for_co_ai INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_interests_user ON life_interests(user_id);

-- 5. 体验分类字典表
CREATE TABLE IF NOT EXISTS experience_categories (
  key TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  english_label TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- 6. 公共人生体验知识库表（可扩展）
CREATE TABLE IF NOT EXISTS life_experiences (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  cover_image TEXT NOT NULL,
  description TEXT NOT NULL,
  why_worth_it TEXT NOT NULL,
  implementation_ways TEXT NOT NULL,
  time_commitment TEXT NOT NULL,
  budget_range TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  start_advice TEXT NOT NULL,
  category_key TEXT NOT NULL REFERENCES experience_categories(key),
  tags_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL
);

-- 7. 个人愿望表（My Atlas，严格按 user_id 隔离）
CREATE TABLE IF NOT EXISTS life_wishes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source_experience_id TEXT,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  cover_image TEXT DEFAULT '',
  category_key TEXT NOT NULL DEFAULT 'experience-life',
  status TEXT NOT NULL DEFAULT 'saved',
  priority TEXT NOT NULL DEFAULT 'warm',
  tags_json TEXT NOT NULL DEFAULT '[]',
  why_want_to_do TEXT DEFAULT '',
  expected_experience TEXT DEFAULT '',
  target_time TEXT DEFAULT '',
  budget TEXT DEFAULT '',
  next_action TEXT DEFAULT '',
  preparations_json TEXT NOT NULL DEFAULT '[]',
  personal_notes TEXT DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_life_wishes_user ON life_wishes(user_id);

-- 8. 共同图鉴空间表（Our Atlas：couple 双人 / family 家庭 / custom 自定义）
CREATE TABLE IF NOT EXISTS atlas_spaces (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  space_type TEXT NOT NULL CHECK(space_type IN ('couple', 'family', 'custom')),
  description TEXT DEFAULT '',
  cover_image TEXT DEFAULT '',
  invite_code TEXT UNIQUE NOT NULL,
  creator_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 9. 共同图鉴成员关系与角色权限表（服务端 RBAC 鉴权核心）
CREATE TABLE IF NOT EXISTS atlas_members (
  space_id TEXT NOT NULL REFERENCES atlas_spaces(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK(role IN ('owner', 'admin', 'member')),
  relation_label TEXT DEFAULT '同行人',
  share_interests_for_ai INTEGER NOT NULL DEFAULT 0,
  joined_at TEXT NOT NULL,
  PRIMARY KEY (space_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_atlas_members_user ON atlas_members(user_id);

-- 10. 共同愿望清单表
CREATE TABLE IF NOT EXISTS shared_wishes (
  id TEXT PRIMARY KEY,
  space_id TEXT NOT NULL REFERENCES atlas_spaces(id) ON DELETE CASCADE,
  proposer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source_experience_id TEXT,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  cover_image TEXT DEFAULT '',
  target_time TEXT DEFAULT '',
  budget TEXT DEFAULT '',
  plan_notes TEXT DEFAULT '',
  participants_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT '收藏中' CHECK(status IN ('收藏中', '讨论中', '准备中', '进行中', '已经实现', '暂时搁置')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_shared_wishes_space ON shared_wishes(space_id);

-- 11. 共同愿望投票与兴趣表达表
CREATE TABLE IF NOT EXISTS wish_votes (
  id TEXT PRIMARY KEY,
  shared_wish_id TEXT NOT NULL REFERENCES shared_wishes(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vote_type TEXT NOT NULL CHECK(vote_type IN ('interested', 'approve', 'suggest_change')),
  created_at TEXT NOT NULL,
  UNIQUE(shared_wish_id, user_id)
);

-- 12. 共同愿望评论与修改建议表
CREATE TABLE IF NOT EXISTS wish_comments (
  id TEXT PRIMARY KEY,
  shared_wish_id TEXT NOT NULL REFERENCES shared_wishes(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  comment_type TEXT NOT NULL DEFAULT 'comment' CHECK(comment_type IN ('comment', 'suggestion')),
  content TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_wish_comments_wish ON wish_comments(shared_wish_id);

-- 13. 共同经历与家庭记忆档案表
CREATE TABLE IF NOT EXISTS shared_experiences (
  id TEXT PRIMARY KEY,
  space_id TEXT NOT NULL REFERENCES atlas_spaces(id) ON DELETE CASCADE,
  linked_shared_wish_id TEXT,
  creator_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  archive_no TEXT NOT NULL,
  title TEXT NOT NULL,
  experience_type TEXT NOT NULL DEFAULT 'shared_event' CHECK(experience_type IN ('shared_event', 'family_trip', 'milestone', 'anniversary', 'elder_story', 'family_tradition')),
  occurred_at TEXT NOT NULL,
  location TEXT DEFAULT '',
  summary TEXT NOT NULL,
  tags_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_shared_exp_space ON shared_experiences(space_id);

-- 14. 共同经历参与成员各自感受表（同一事件，各自珍藏独立回忆）
CREATE TABLE IF NOT EXISTS experience_participants (
  id TEXT PRIMARY KEY,
  shared_experience_id TEXT NOT NULL REFERENCES shared_experiences(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  personal_reflection TEXT NOT NULL,
  mood TEXT DEFAULT '',
  updated_at TEXT NOT NULL,
  UNIQUE(shared_experience_id, user_id)
);

-- 15. 经历多媒体照片表（同时服务个人经历与共同经历的多人传图）
CREATE TABLE IF NOT EXISTS experience_media (
  id TEXT PRIMARY KEY,
  owner_type TEXT NOT NULL CHECK(owner_type IN ('personal', 'shared')),
  experience_id TEXT NOT NULL,
  uploader_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  media_url TEXT NOT NULL,
  caption TEXT DEFAULT '',
  mime_type TEXT DEFAULT 'image/jpeg',
  data_base64 TEXT DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_exp_media_exp ON experience_media(experience_id);

-- 16. 个人经历档案表（My Atlas，严格按 user_id 隔离）
CREATE TABLE IF NOT EXISTS personal_memories (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  linked_wish_id TEXT,
  archive_no TEXT NOT NULL,
  title TEXT NOT NULL,
  category_key TEXT DEFAULT 'experience-life',
  occurred_at TEXT NOT NULL,
  location TEXT DEFAULT '',
  story TEXT NOT NULL,
  feelings TEXT DEFAULT '',
  photos_json TEXT NOT NULL DEFAULT '[]',
  tags_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_personal_mem_user ON personal_memories(user_id);

-- 17. AI 个性化与共同探索推荐表
CREATE TABLE IF NOT EXISTS ai_recommendations (
  id TEXT PRIMARY KEY,
  target_type TEXT NOT NULL CHECK(target_type IN ('personal', 'space')),
  target_id TEXT NOT NULL,
  rec_type TEXT NOT NULL CHECK(rec_type IN ('interest_extension', 'unknown_discovery', 'practical_action', 'co_exploration')),
  experience_id TEXT,
  title TEXT NOT NULL,
  reason TEXT NOT NULL,
  provider_mode TEXT NOT NULL DEFAULT 'mock-ai-adapter',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ai_rec_target ON ai_recommendations(target_type, target_id);

-- 18. AI 推荐反馈表
CREATE TABLE IF NOT EXISTS recommendation_feedback (
  id TEXT PRIMARY KEY,
  recommendation_id TEXT NOT NULL REFERENCES ai_recommendations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  feedback_type TEXT NOT NULL CHECK(feedback_type IN ('interested', 'saved', 'dismissed', 'not_relevant')),
  note TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

-- 19. 通知中心表
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  space_id TEXT,
  notif_type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);

-- 20. 多设备持久化会话表（仅保存 Bearer Token 的 SHA-256 摘要，支持过期与随时吊销）
CREATE TABLE IF NOT EXISTS user_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_label TEXT NOT NULL DEFAULT '微信小程序',
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_used_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user ON user_sessions(user_id);

-- 21. 登录防爆破限流表（连续输错密码自动临时锁定）
CREATE TABLE IF NOT EXISTS auth_login_attempts (
  identifier TEXT PRIMARY KEY,
  failed_count INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT DEFAULT '',
  updated_at TEXT NOT NULL
);

-- 22. 默契盲盒表（情侣/家人各自悄悄点亮，双方撞上才揭晓并自动加入共同清单）
CREATE TABLE IF NOT EXISTS space_sparks (
  id TEXT PRIMARY KEY,
  space_id TEXT NOT NULL REFERENCES atlas_spaces(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  experience_id TEXT NOT NULL,
  title TEXT NOT NULL,
  cover_image TEXT DEFAULT '',
  category_key TEXT DEFAULT 'experience-life',
  created_at TEXT NOT NULL,
  UNIQUE(space_id, user_id, experience_id)
);
CREATE INDEX IF NOT EXISTS idx_space_sparks_space ON space_sparks(space_id);
