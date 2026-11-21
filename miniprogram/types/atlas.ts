/**
 * Life Atlas｜人生图鉴 微信小程序核心 TypeScript 类型定义
 */

export type CategoryKey =
  | "explore-world"
  | "experience-life"
  | "know-yourself"
  | "create-work"
  | "relationships"
  | "challenge-breakthrough"
  | "life-freedom";

export interface ExperienceItem {
  id: string;
  title: string;
  coverImage: string;
  description: string;
  whyWorthIt: string;
  implementationWays: string[];
  timeCommitment: string;
  budgetRange: string;
  difficulty: string;
  startAdvice: string;
  category: CategoryKey;
  tags: string[];
  adjacentThemes?: string[];
}

export interface UserSummary {
  id: string;
  authProvider: string;
  nickname: string;
  avatarUrl: string;
  motto: string;
  bio: string;
  lifeStage: string;
  theme: string;
  privacyPrivateByDefault: boolean;
  allowSharedAiRecommendation: boolean;
}

export interface LifeModelItem {
  id: string;
  user_id: string;
  dimension: string;
  content: string;
  source_type: "explicit" | "behavior" | "ai_inferred";
  confidence: number;
  created_at: string;
  updated_at: string;
}

export interface LifeInterestItem {
  id: string;
  user_id: string;
  category_key: string;
  tag: string;
  weight: number;
  shared_for_co_ai: number;
  created_at: string;
}

export interface PersonalWish {
  id: string;
  user_id: string;
  source_experience_id?: string | null;
  title: string;
  description: string;
  cover_image: string;
  category_key: string;
  status: "saved" | "preparing" | "in_progress" | "experienced" | "paused" | "released";
  priority: "gentle" | "warm" | "essential";
  tags: string[];
  why_want_to_do: string;
  expected_experience: string;
  target_time: string;
  budget: string;
  next_action: string;
  preparations: { id: string; text: string; done: boolean }[];
  personal_notes: string;
  created_at: string;
  updated_at: string;
}

export interface PersonalMemory {
  id: string;
  user_id: string;
  linked_wish_id?: string | null;
  archive_no: string;
  title: string;
  category_key: string;
  occurred_at: string;
  location: string;
  story: string;
  feelings: string;
  photos: string[];
  tags: string[];
  created_at: string;
}

export interface AtlasSpaceSummary {
  id: string;
  name: string;
  space_type: "couple" | "family" | "custom";
  description: string;
  cover_image: string;
  invite_code: string;
  creator_id: string;
  my_role: "owner" | "admin" | "member";
  my_relation_label: string;
  my_ai_consent: number;
  member_count: number;
  wish_count: number;
  experience_count: number;
  created_at: string;
  updated_at: string;
}

export interface SpaceMember {
  user_id: string;
  role: "owner" | "admin" | "member";
  relation_label: string;
  share_interests_for_ai: number;
  joined_at: string;
  nickname: string;
  avatar_url: string;
}

export interface SharedWishVote {
  id: string;
  shared_wish_id: string;
  user_id: string;
  nickname: string;
  vote_type: "interested" | "approve" | "suggest_change";
  created_at: string;
}

export interface SharedWishComment {
  id: string;
  shared_wish_id: string;
  user_id: string;
  nickname: string;
  comment_type: "comment" | "suggestion";
  content: string;
  created_at: string;
}

export interface SharedWish {
  id: string;
  space_id: string;
  proposer_id: string;
  proposer_name?: string;
  source_experience_id?: string | null;
  title: string;
  description: string;
  cover_image: string;
  target_time: string;
  budget: string;
  plan_notes: string;
  participants: string[];
  status: "收藏中" | "讨论中" | "准备中" | "进行中" | "已经实现" | "暂时搁置";
  votes: SharedWishVote[];
  myVote: "interested" | "approve" | "suggest_change" | null;
  comments: SharedWishComment[];
  canEdit: boolean;
  created_at: string;
  updated_at: string;
}

export interface ExperienceReflection {
  id: string;
  shared_experience_id: string;
  user_id: string;
  nickname: string;
  personal_reflection: string;
  mood: string;
  updated_at: string;
}

export interface SharedExperience {
  id: string;
  space_id: string;
  space_name?: string;
  space_type?: string;
  linked_shared_wish_id?: string | null;
  creator_id: string;
  creator_name?: string;
  archive_no: string;
  title: string;
  experience_type:
    | "shared_event"
    | "family_trip"
    | "milestone"
    | "anniversary"
    | "elder_story"
    | "family_tradition";
  occurred_at: string;
  location: string;
  summary: string;
  tags: string[];
  reflections: ExperienceReflection[];
  media: { id: string; media_url: string; caption: string; uploader_id: string; uploader_name?: string }[];
  created_at: string;
}

export interface AiRecommendation {
  id: string;
  rec_type: "interest_extension" | "unknown_discovery" | "practical_action" | "co_exploration";
  experience_id?: string;
  title: string;
  reason: string;
  provider_mode: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  space_id?: string | null;
  notif_type: string;
  title: string;
  body: string;
  is_read: number;
  created_at: string;
}
