# ARCHITECTURE.md — Life Atlas｜人生图鉴 技术架构与 19 实体数据模型

> **核心选型**：微信小程序原生开发（TypeScript + WXML + WXSS） + Cloudflare Workers 边缘全栈服务（Free Plan） + Cloudflare D1（Serverless SQLite 5GB 免费层）  
> **在线测试后端域名**：`https://life-atlas.a1125843139.workers.dev`

---

## 一、微信小程序技术选型分析

### 为什么选择「原生小程序 + TypeScript + 独立边缘后端（Cloudflare Workers + D1）」？
1. **原生微信小程序 vs Taro / uni-app 评估**：
   - 原生开发零运行时框架包体积负担，启动速度最快，**100% 无缝支持微信原生能力**（`onShareAppMessage` 双人/家人邀请卡片、`wx.login`、Canvas 2D 高清记忆卡、相册授权、`wx.chooseMedia`、隐私保护指引弹窗），且避免跨端框架在 Node 24/Windows 下的编译插件兼容陷阱。
   - 配合 TypeScript 严格类型检查与 `miniprogram/tsconfig.json` 编译管线，兼具代码可维护性与微信开发者工具零门槛导入体验。
2. **后端与数据存储选型**：
   - 统一采用 **Cloudflare Workers + D1** 作为当前免费小规模上线后端（已绑定 `life-atlas-db` 亚太区 D1 数据库），后续可无缝切换微信云开发 CloudBase 或国内备案域名反代（业务层与存储层完全解耦，前端零重写）。
   - **关键安全原则**：所有成员鉴权、角色权限校验、隐私边界拦截与 AI 接口调用全部在**服务端**完成，前端绝不信任本地角色字段，也绝不暴露任何 AI API Key 或 AppSecret。

---

## 二、完整 19 张核心数据模型设计（D1 SQLite 结构化 Schema）

所有表已在 [cloudflare/d1-schema-v2.sql](file:///d:/project/手表/cloudflare/d1-schema-v2.sql) 中严格定义并在 `life-atlas-db` 初始化：

### A. 身份与个人生命系统（严格按 `user_id` 隔离，默认完全私密）
1. **`users`**：用户主表（`id`, `openid`, `auth_provider`, `session_token`, `created_at`）。
2. **`user_profiles`**：用户扩展资料与隐私设置（`user_id`, `nickname`, `avatar_url`, `motto`, `bio`, `life_stage`, `theme`, `privacy_private_by_default`, `allow_shared_ai_recommendation`, `updated_at`）。
3. **`personal_life_models`**：个人生命模型（`id`, `user_id`, `dimension` — `interest`/`ability`/`preference`/`lifestyle`/`life_stage`/`goal_change`, `content`, `source_type` — 严格区分 `explicit` 用户明确表达 / `behavior` 实际行为记录 / `ai_inferred` AI 温和推测, `confidence`, `editable`, `updated_at`）。
4. **`life_interests`**：个人兴趣标签（`id`, `user_id`, `category_key`, `tag`, `weight`, `shared_for_co_ai` — 仅用户主动勾选共享的兴趣才可参与共同图鉴 AI 推荐）。
5. **`experience_categories`**：七大人生体验分类字典（世界探索、生活体验、自我成长、创造事业、人际关系、人生挑战、生活方式）。
6. **`life_experiences`**：公共人生体验知识库（支持持续扩展，与用户私人数据物理隔离；108 条预置体验含标题、封面、介绍、为什么值得尝试、不同实现方式、时间投入、预算参考、难度参考、开始建议、分类标签）。
7. **`life_wishes`**：个人图鉴愿望表（`My Atlas`，仅 `user_id` 本人可读写）。
8. **`personal_memories`**：个人经历档案表（`My Atlas`，仅 `user_id` 本人可读写，可关联 `life_wishes` 或独立记录意外美好）。

### B. 共同图鉴与协同决策系统（`Our Atlas`，严格按 `atlas_members` 服务端鉴权）
9. **`atlas_spaces`**：共同图鉴空间表（`id`, `name`, `space_type` — `couple` 双人 / `family` 家庭 / `custom` 自定义, `description`, `cover_image`, `invite_code`, `creator_id`, `created_at`）。
10. **`atlas_members`**：共同图鉴成员关系与角色表（`space_id`, `user_id`, `role` — `owner` 创建者 / `admin` 管理员 / `member` 普通成员, `relation_label` 如「伴侣/妈妈/挚友」, `share_interests_for_ai`, `joined_at`）。
11. **`shared_wishes`**：共同愿望清单表（`id`, `space_id`, `proposer_id`, `title`, `description`, `cover_image`, `target_time`, `budget`, `plan_notes`, `status` — `收藏中`/`讨论中`/`准备中`/`进行中`/`已经实现`/`暂时搁置`, `created_at`, `updated_at`）。
12. **`wish_votes`**：共同愿望投票与兴趣表达表（`id`, `shared_wish_id`, `user_id`, `vote_type` — `interested` 感兴趣 / `approve` 赞成计划 / `suggest_change` 建议微调, `created_at`，唯一约束防止刷票）。
13. **`wish_comments`**：共同愿望讨论评论表（`id`, `shared_wish_id`, `user_id`, `content`, `comment_type` — `comment` 评论 / `suggestion` 修改建议, `created_at`）。
14. **`shared_experiences`**：共同经历与家庭记忆档案表（`id`, `space_id`, `linked_shared_wish_id`, `creator_id`, `archive_no`, `title`, `experience_type` — `shared_event`/`family_trip`/`milestone`/`anniversary`/`elder_story`/`family_tradition`, `occurred_at`, `location`, `summary`, `created_at`）。
15. **`experience_participants`**：共同经历多成员各自感受表（`id`, `shared_experience_id`, `user_id`, `personal_reflection` — **同一件事，每位成员保留自己独立而真实的感受**，`mood`, `updated_at`）。
16. **`experience_media`**：经历多图媒体关联表（`id`, `owner_type` — `personal`/`shared`, `experience_id`, `uploader_id`, `media_url`, `caption`, `mime_type`, `data_base64`, `created_at`）。

### C. AI 探索引擎与通知体系
17. **`ai_recommendations`**：个性化与共同探索推荐记录（`id`, `target_type` — `personal`/`space`, `target_id`, `rec_type` — `interest_extension` 兴趣延伸 / `unknown_discovery` 未知探索 / `practical_action` 现实行动 / `co_exploration` 共同探索, `experience_id`, `title`, `reason` 推荐理由, `provider_mode` — 明确标明 `mock-ai-adapter` 或真实 LLM, `created_at`）。
18. **`recommendation_feedback`**：用户对推荐的反馈（`interested` / `saved` / `dismissed` / `not_relevant`），用于持续校准模型。
19. **`notifications`**：站内温和通知表（新成员加入共同图鉴、新增共同愿望、收到投票或评论、新共同经历待补充你的感受）。

---

## 三、服务端强制权限矩阵（RBAC + 隐私红线）

> **绝不只在前端隐藏按钮**：以下所有规则均在 `cloudflare/worker.mjs` 服务端 API 层强制验证，越权调用一律返回 `HTTP 403 Forbidden`。

| 操作 | 非成员 | 普通成员 (`member`) | 管理员 (`admin`) | 创建者 (`owner`) |
| :--- | :---: | :---: | :---: | :---: |
| 查看共同图鉴内容 / 愿望 / 档案 | 403 拒绝 | 允许 | 允许 | 允许 |
| 添加共同愿望 / 评论 / 投票 / 上传共同经历与个人感受 | 403 拒绝 | 允许 | 允许 | 允许 |
| 编辑 / 删除自己创建的共同愿望 | 403 拒绝 | 允许（仅限本人创建） | 允许 | 允许 |
| 编辑 / 删除他人创建的共同愿望 | 403 拒绝 | **403 拒绝** | 允许 | 允许 |
| 重置邀请码 / 移除普通成员 | 403 拒绝 | **403 拒绝** | 允许 | 允许 |
| 主动退出共同图鉴（保留个人私密数据） | 403 拒绝 | 允许 | 允许 | 需先移交或删除 |
| 删除整个共同图鉴（需二次强确认） | 403 拒绝 | **403 拒绝** | **403 拒绝** | 允许 |
| 读取他人 `My Atlas` 个人愿望、私密备注、个人生命模型 | **403 拒绝** | **403 拒绝** | **403 拒绝** | **403 拒绝** |

### 隐私与 AI 红线
1. 加入共同图鉴**绝不自动公开**个人图鉴任何数据；退出共同图鉴后，所有个人数据完整保留。
2. 共同探索 AI 推荐**仅读取已显式授权 `share_interests_for_ai = 1` 的成员兴趣标签与共同图鉴内的共享愿望**，严禁读取个人私密愿望、备注或推测隐私暴露给他人。

---

## 四、微信平台合规与待配置项（透明标注）

| 项目 | 当前状态 | 正式上线前配置方式 |
| :--- | :--- | :--- |
| 小程序 AppID | `touristappid`（开发者工具游客预览） | 替换为已在微信公众平台注册的真实 `AppID` |
| 微信 `wx.login` 换取 `openid` | 接口 `/api/mp/auth/wechat` 已就绪；未配 `WECHAT_APP_SECRET` 时诚实走「体验账号切换模式」 | 在 Cloudflare Worker Secrets 写入 `WECHAT_APP_ID` 与 `WECHAT_APP_SECRET` |
| 真实大模型 AI 引擎 | 当前运行于 **Mock AI 服务端适配层**（界面明确标注“模拟引擎”） | 在 Cloudflare Worker Secrets 写入 `AI_PROVIDER_API_KEY` 即可无缝切换真实 LLM |
| 小程序合法服务器域名 | 开发阶段勾选“不校验合法域名”直连 `https://life-atlas.a1125843139.workers.dev` | 正式提审前需配置一个**国内已 ICP 备案的 HTTPS 域名**（指向或反代后端 API） |
| 微信隐私保护指引 | 小程序相册/选图已声明用途 | 提审前在微信公众平台「用户隐私保护指引」勾选相册与剪贴板声明 |
