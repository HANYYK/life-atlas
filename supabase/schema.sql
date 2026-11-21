-- ============================================================================
-- 人生图鉴 Life Atlas — Supabase 云端迁移数据库 Schema 与 RLS 安全隔离策略
-- 说明：本地运行默认使用 ./data/user-atlas.json 持久化。
-- 当需要部署多用户云端版本时，在 Supabase SQL Editor 执行本脚本即可建表并开启严格用户隔离。
-- ============================================================================

-- 1. 用户资料扩展表
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null default '旅人',
  motto text default '',
  bio text default '',
  stage_label text default '',
  theme text not null default 'warm-paper',
  privacy_private_by_default boolean not null default true,
  show_signature_on_card boolean not null default true,
  custom_categories jsonb not null default '[]'::jsonb,
  bookmarked_inspiration_ids text[] not null default '{}',
  skipped_inspiration_ids text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. 个人愿望清单表
create table if not exists public.wishes (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  source_inspiration_id text,
  title text not null,
  description text default '',
  cover_image text default '',
  category text not null,
  status text not null default 'saved',
  priority text not null default 'warm',
  tags text[] not null default '{}',
  why_want_to_do text default '',
  expected_experience text default '',
  target_time text default '',
  budget text default '',
  next_action text default '',
  preparations jsonb not null default '[]'::jsonb,
  personal_notes text default '',
  status_history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. 人生经历档案表
create table if not exists public.memories (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  archive_no text not null,
  title text not null,
  occurred_at date not null,
  location text default '',
  photos jsonb not null default '[]'::jsonb,
  story text not null,
  feelings text default '',
  linked_wish_id text references public.wishes(id) on delete set null,
  tags text[] not null default '{}',
  companions text default '',
  season_note text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. 未来的自己（三维度思考、给未来的信、人生版本快照）
create table if not exists public.future_horizons (
  user_id uuid primary key references auth.users(id) on delete cascade,
  now_text text default '',
  next_stage_text text default '',
  distant_future_text text default '',
  important_questions jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.future_letters (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  content text not null,
  mood_when_written text default '',
  unlock_date date not null,
  is_opened boolean not null default false,
  opened_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.life_versions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  version_name text not null,
  most_wanted text default '',
  changed_wishes text default '',
  realized_things text default '',
  new_interests text default '',
  reflection_note text default '',
  created_at timestamptz not null default now()
);

-- 5. 开启全表行级安全策略（RLS），确保默认完全私有、用户数据严格隔离
alter table public.profiles enable row level security;
alter table public.wishes enable row level security;
alter table public.memories enable row level security;
alter table public.future_horizons enable row level security;
alter table public.future_letters enable row level security;
alter table public.life_versions enable row level security;

create policy "Users manage own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "Users manage own wishes" on public.wishes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own memories" on public.memories
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own horizons" on public.future_horizons
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own letters" on public.future_letters
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own life versions" on public.life_versions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
