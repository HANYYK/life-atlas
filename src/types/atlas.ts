/**
 * 人生图鉴 (Life Atlas) 核心类型定义
 * 严格分离公共灵感种子模型与个人私有档案模型
 */

/** 七大核心人生探索分类标识 */
export type CoreCategoryKey =
  | "explore-world"          // 探索世界：旅行、城市、自然、文化
  | "experience-life"        // 体验生活：兴趣、运动、艺术、娱乐、新鲜体验
  | "know-yourself"          // 认识自己：知识、技能、思想、个人成长
  | "create-work"            // 创造与事业：创作、项目、职业、创业、作品
  | "relationships"          // 人与关系：家人、朋友、陪伴、重要关系
  | "challenge-breakthrough" // 挑战与突破：尝试困难的事情、走出舒适区
  | "life-freedom";          // 生活与自由：理想生活、时间自由、生活方式

/** 难度参考枚举（仅供用户自我判断，不作为能力评判） */
export type InspirationDifficulty =
  | "轻松尝试"
  | "需要准备"
  | "深度投入"
  | "长期探索";

/** 公共灵感条目（只读公共启发库） */
export interface InspirationItem {
  /** 灵感唯一编号，如 insp-001 */
  id: string;
  /** 灵感标题 */
  title: string;
  /** 封面摄影图片地址 */
  coverImage: string;
  /** 内容描述 */
  description: string;
  /** 所属核心分类 */
  category: CoreCategoryKey;
  /** 为什么值得尝试 */
  whyWorthIt: string;
  /** 可以如何实现（温和可落地的第一步建议） */
  howToStart: string;
  /** 大致时间投入 */
  timeCommitment: string;
  /** 预算范围（适用时） */
  budgetRange: string;
  /** 难度参考 */
  difficulty: InspirationDifficulty;
  /** 相关标签 */
  tags: string[];
  /** 相邻探索与跨界启发关联词 */
  adjacentThemes?: string[];
}

/** 个人愿望状态（尊重暂停与释怀，不制造打卡焦虑） */
export type WishStatus =
  | "saved"       // 收藏中
  | "preparing"   // 准备中
  | "in_progress" // 进行中
  | "experienced" // 已经历
  | "paused"      // 暂时搁置
  | "released";   // 已不再向往

/** 愿望心意程度（非紧迫度考核，仅表达内心向往程度） */
export type WishPriority =
  | "gentle"    // 随缘淡然
  | "warm"      // 心向往之
  | "essential"; // 此生必赴

/** 轻量准备事项（非强制勾选清单） */
export interface PreparationStep {
  id: string;
  text: string;
  done: boolean;
}

/** 愿望状态流转日志（用于「人生版本记录」回溯心境变化） */
export interface WishStatusLog {
  from: WishStatus | null;
  to: WishStatus;
  changedAt: string;
  note?: string;
}

/** 个人清单中的愿望条目 */
export interface WishItem {
  /** 唯一标识 */
  id: string;
  /** 若源自公共灵感库，记录原灵感 ID */
  sourceInspirationId?: string;
  /** 愿望标题 */
  title: string;
  /** 愿望描述 */
  description: string;
  /** 封面图片 URL 或本地上传路径 */
  coverImage: string;
  /** 分类标识（支持内置 7 类或用户自定义分类 ID） */
  category: string;
  /** 当前状态 */
  status: WishStatus;
  /** 向往优先级 */
  priority: WishPriority;
  /** 标签列表 */
  tags: string[];
  /** 为什么想做这件事 */
  whyWantToDo: string;
  /** 期待获得什么体验 */
  expectedExperience: string;
  /** 预计什么时候实现（支持模糊时间，如“三十五岁前”、“某个初夏”，非强制） */
  targetTime: string;
  /** 预算参考 */
  budget: string;
  /** 下一步行动（轻量单步，非强制） */
  nextAction: string;
  /** 准备事项列表 */
  preparations: PreparationStep[];
  /** 个人私密备注 */
  personalNotes: string;
  /** 状态变更轨迹 */
  statusHistory: WishStatusLog[];
  /** 创建时间 ISO 字符串 */
  createdAt: string;
  /** 更新时间 ISO 字符串 */
  updatedAt: string;
}

/** 经历档案照片 */
export interface MemoryPhoto {
  id: string;
  url: string;
  caption?: string;
}

/** 人生档案（真实经历记录） */
export interface MemoryItem {
  /** 唯一标识 */
  id: string;
  /** 馆藏编号，例如 LA-2026-001 */
  archiveNo: string;
  /** 经历标题 */
  title: string;
  /** 发生日期 YYYY-MM-DD */
  occurredAt: string;
  /** 发生地点 */
  location: string;
  /** 照片集（第一张默认作为主画幅封面） */
  photos: MemoryPhoto[];
  /** 经历过程记录 */
  story: string;
  /** 当时的内心感受 */
  feelings: string;
  /** 关联的原愿望 ID（可选，允许直接记录意外发生的美好经历） */
  linkedWishId?: string;
  /** 相关标签 */
  tags: string[];
  /** 同行人或独处注脚 */
  companions?: string;
  /** 季节或天气微记 */
  seasonNote?: string;
  /** 创建时间 */
  createdAt: string;
  /** 更新时间 */
  updatedAt: string;
}

/** 保存的重要人生问题 */
export interface ImportantQuestion {
  id: string;
  question: string;
  currentThought: string;
  createdAt: string;
}

/** 未来的自己：三个人生时间维度思考 */
export interface FutureHorizonData {
  /** 现在：我正在经历什么？ */
  now: string;
  /** 下一阶段：未来1至3年，我希望发生什么变化？ */
  nextStage: string;
  /** 更远的未来：如果不受眼前条件限制，我想怎样生活？ */
  distantFuture: string;
  /** 长期保存的重要问题 */
  importantQuestions: ImportantQuestion[];
  /** 最近更新时间 */
  updatedAt: string;
}

/** 写给未来的自己（时间胶囊信件） */
export interface FutureLetter {
  id: string;
  /** 信件标题 */
  title: string;
  /** 信件正文 */
  content: string;
  /** 写信时的心境短句 */
  moodWhenWritten: string;
  /** 写信日期 ISO */
  createdAt: string;
  /** 设定开启日期 YYYY-MM-DD */
  unlockDate: string;
  /** 是否已被用户主动拆阅 */
  isOpened: boolean;
  /** 首次拆阅时间 */
  openedAt?: string;
}

/** 人生版本记录快照（定期回顾自我的生长轨迹） */
export interface LifeVersionSnapshot {
  id: string;
  /** 版本名称，如「2026 · 初冬版」 */
  versionName: string;
  createdAt: string;
  /** 曾经/当下最想完成什么？ */
  mostWanted: string;
  /** 哪些愿望发生了变化？ */
  changedWishes: string;
  /** 哪些事情已经实现？ */
  realizedThings: string;
  /** 最近发现了什么新的兴趣？ */
  newInterests: string;
  /** 这一版本的总体人生注脚 */
  reflectionNote: string;
}

/** 用户自定义愿望分类 */
export interface CustomCategory {
  id: string;
  name: string;
  description: string;
  /** 低饱和色调标识：moss | slate | ochre | plum | clay */
  tone: "moss" | "slate" | "ochre" | "plum" | "clay";
}

/** 编辑部主题枚举 */
export type AtlasTheme = "warm-paper" | "ivory-archive" | "night-ink";

/** 用户个人资料与偏好设置 */
export interface UserProfileData {
  /** 昵称 */
  nickname: string;
  /** 个人人生注脚 */
  motto: string;
  /** 个人简介 */
  bio: string;
  /** 所在城市或当下人生阶段描述 */
  stageLabel: string;
  /** 建档日期 */
  createdAt: string;
  /** 界面视觉主题 */
  theme: AtlasTheme;
  /** 隐私偏好（默认完全私密） */
  privacyPrivateByDefault: boolean;
  /** 分享记忆卡时是否显示署名 */
  showSignatureOnCard: boolean;
  /** 自定义分类列表 */
  customCategories: CustomCategory[];
  /** 已收藏的公共灵感 ID 列表 */
  bookmarkedInspirationIds: string[];
  /** 已跳过的公共灵感 ID 列表（可随时恢复） */
  skippedInspirationIds: string[];
}

/** 馆藏背景配乐音轨元信息 */
export interface AudioTrackMeta {
  id: string;
  fileName: string;
  title: string;
  subtitle: string;
  artist: string;
  url: string;
  isBuiltin: boolean;
}

/** 用户完整私人图鉴数据库结构 */
export interface UserAtlasDatabase {
  schemaVersion: number;
  profile: UserProfileData;
  wishes: WishItem[];
  memories: MemoryItem[];
  futureHorizons: FutureHorizonData;
  letters: FutureLetter[];
  lifeVersions: LifeVersionSnapshot[];
  updatedAt: string;
}
