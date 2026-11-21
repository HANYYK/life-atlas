"use strict";
/**
 * Life Atlas｜人生图鉴 微信小程序环境与字典配置
 *
 * 双环境无缝切换说明：
 * 1. 本地联调默认使用 http://localhost:3000（本地 Node SQLite 1:1 仿真 19 张 D1 表，
 *    国内零代理延迟、微信开发者工具勾选「不校验合法域名」开箱即跑）。
 * 2. 云端 Cloudflare Workers + D1 地址：https://life-atlas.a1125843139.workers.dev
 *    （注意：国内直连 *.workers.dev 存在网络波动或拦截，上线微信正式版请绑定国内已 ICP 备案域名）。
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEMO_ACCOUNTS = exports.SOURCE_TYPE_LABEL = exports.LIFE_MODEL_DIMENSIONS = exports.FAMILY_EXP_TYPE_LABEL = exports.FAMILY_EXPERIENCE_TYPES = exports.SPACE_MAX_MEMBERS = exports.SPACE_TYPE_MAP = exports.SHARED_WISH_STATUSES = exports.PERSONAL_STATUS_LABEL = exports.PERSONAL_WISH_STATUSES = exports.CATEGORY_NAME_MAP = exports.EXPERIENCE_CATEGORIES = exports.ACCOUNT_STORAGE_KEY = exports.TOKEN_STORAGE_KEY = exports.API_BASE_URL = exports.CLOUDFLARE_API_URL = exports.LOCAL_DEV_API_URL = void 0;
exports.LOCAL_DEV_API_URL = "http://localhost:3000";
exports.CLOUDFLARE_API_URL = "https://life-atlas.a1125843139.workers.dev";
// 开发联调默认走本地同源后端；如需切至 Cloudflare 云端或备案域名，仅改此行即可
exports.API_BASE_URL = exports.LOCAL_DEV_API_URL;
exports.TOKEN_STORAGE_KEY = "life_atlas_mp_token_v2";
exports.ACCOUNT_STORAGE_KEY = "life_atlas_mp_account_v2";
/** 七大人生体验分类字典（与服务端及知识库完全对齐） */
exports.EXPERIENCE_CATEGORIES = [
    { key: "all", name: "全部", en: "ALL" },
    { key: "explore-world", name: "世界探索", en: "WORLD" },
    { key: "experience-life", name: "生活体验", en: "SENSORY" },
    { key: "know-yourself", name: "自我成长", en: "GROWTH" },
    { key: "create-work", name: "创造事业", en: "CREATION" },
    { key: "relationships", name: "人际关系", en: "BONDS" },
    { key: "challenge-breakthrough", name: "人生挑战", en: "COURAGE" },
    { key: "life-freedom", name: "生活方式", en: "LIFESTYLE" },
];
exports.CATEGORY_NAME_MAP = exports.EXPERIENCE_CATEGORIES.reduce((acc, item) => {
    acc[item.key] = item.name;
    return acc;
}, {});
exports.PERSONAL_WISH_STATUSES = [
    { key: "saved", label: "收藏中" },
    { key: "preparing", label: "准备中" },
    { key: "in_progress", label: "进行中" },
    { key: "experienced", label: "已经历" },
    { key: "paused", label: "暂时搁置" },
    { key: "released", label: "已不再向往" },
];
exports.PERSONAL_STATUS_LABEL = {
    saved: "收藏中",
    preparing: "准备中",
    in_progress: "进行中",
    experienced: "已经历",
    paused: "暂时搁置",
    released: "已不再向往",
};
exports.SHARED_WISH_STATUSES = [
    "收藏中",
    "讨论中",
    "准备中",
    "进行中",
    "已经实现",
    "暂时搁置",
];
exports.SPACE_TYPE_MAP = {
    couple: "情侣清单",
    family: "家庭清单",
    custom: "共同清单",
};
exports.SPACE_MAX_MEMBERS = {
    couple: 2,
    family: 6,
    custom: 6,
};
exports.FAMILY_EXPERIENCE_TYPES = [
    { key: "shared_event", label: "共同体验" },
    { key: "family_trip", label: "家庭旅行" },
    { key: "milestone", label: "重要事件" },
    { key: "anniversary", label: "节日纪念日" },
    { key: "elder_story", label: "长辈人生故事" },
    { key: "family_tradition", label: "家庭传统" },
];
exports.FAMILY_EXP_TYPE_LABEL = exports.FAMILY_EXPERIENCE_TYPES.reduce((acc, item) => {
    acc[item.key] = item.label;
    return acc;
}, {});
exports.LIFE_MODEL_DIMENSIONS = [
    { key: "interest", label: "核心兴趣" },
    { key: "ability", label: "擅长能力" },
    { key: "preference", label: "体验偏好" },
    { key: "lifestyle", label: "理想生活方式" },
    { key: "life_stage", label: "当下人生阶段" },
    { key: "goal_change", label: "心境与目标变化" },
];
exports.SOURCE_TYPE_LABEL = {
    explicit: "用户明确表达",
    behavior: "实际行为记录",
    ai_inferred: "AI 温和推测（可改删）",
};
/** 体验多身份测试预设账号（方便在微信开发者工具与真机测试真实双人/家庭协同与 RBAC 权限） */
exports.DEMO_ACCOUNTS = [
    { key: "member_linxia", nickname: "林夏", roleHint: "发起人视角" },
    { key: "member_chenyu", nickname: "陈屿", roleHint: "伴侣 / 好友视角" },
    { key: "member_mama", nickname: "妈妈", roleHint: "家庭长辈视角" },
];
