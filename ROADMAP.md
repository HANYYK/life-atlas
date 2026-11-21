# ROADMAP.md — Life Atlas｜人生图鉴 微信小程序 + Cloudflare 全栈研发进度

## 当前开发阶段追踪

- [x] **准备阶段：环境核查与架构定型**
  - [x] 核查工作区、Node v24.15.0、TypeScript 与 Cloudflare 账号 (`a1125843139.workers.dev`)
  - [x] 完成四份核心长期维护文档：`PRODUCT.md`、`DESIGN.md`、`ARCHITECTURE.md`、`ROADMAP.md`
  - [x] 在 Cloudflare D1 (`life-atlas-db`, APAC) 落地完整 19 张结构化数据表 (`cloudflare/d1-schema-v2.sql`)，并在本地挂载 1:1 SQLite 镜像 (`src/lib/server/local-d1.ts` + `/api/mp/*`)
- [x] **第一阶段：微信小程序基础框架、用户身份体系与个人图鉴 (`My Atlas`)**
  - [x] 搭建原生 TypeScript 微信小程序工程 (`miniprogram/`)、5 入口底栏、10 枚 PNG 图标、`project.config.json`、`sitemap.json` 与编辑部设计系统
  - [x] 同步并增强 108 条体验知识库 (`miniprogram/data/experiences.js`，每条完整覆盖 10 项字段)
  - [x] 实现用户身份认证体系（真实多用户隔离切换联调 + 预留微信 `wx.login` 服务端接口，未配密钥时透明提示）
  - [x] 实现首页 (`pages/home`)、探索页 (`pages/discover`)、图鉴页 (`pages/atlas` My Atlas)、愿望详情页 (`pages/wish-detail`) 与个人经历记录
- [x] **第二阶段：共同图鉴 (`Our Atlas`)、协同投票与家庭记忆档案**
  - [x] 实现服务端严格 RBAC 权限校验 API（创建/加入共同图鉴、成员角色管理、移除/退出/删除保护）
  - [x] 实现 `Our Atlas` 列表与共同图鉴详情页 (`pages/space-detail`)：微信原生分享邀请卡片 (`onShareAppMessage`) + 受邀一键落地加入 + 邀请码复制加入
  - [x] 实现共同愿望清单（6 状态）、投票与评论/修改建议详情页 (`pages/shared-wish-detail`)
  - [x] 实现共同经历多成员各自感受面板、多人照片上传、6 类家庭记忆档案、共同时间线/照片墙 (`pages/archive`) 与原生 Canvas 2D 纸本记忆卡 (`pages/memory-detail`)
- [x] **第三阶段：Personal Life Model 与 AI 人生探索引擎**
  - [x] 实现「我的」页面 (`pages/me`)：个人资料、兴趣图谱与单标签共同 AI 授权开关、个人生命模型（清晰标注 `用户明确表达` / `实际行为记录` / `AI 温和推测`，支持查看/编辑/删除）、温和通知中心、隐私边界控制与个人数据导出
  - [x] 实现 AI 人生探索引擎页 (`pages/ai-advisor`) 与服务端 Mock AI 适配层（明确标注模拟状态）：四题人生访谈、四类带理由推荐（兴趣延伸/未知探索/现实行动/共同探索，严格遵守隐私授权红线）、推荐反馈与人生阶段回顾
- [x] **第四阶段：Cloudflare 公网部署、全链路权限测试与交付文档**
  - [x] 将全栈 Worker (`cloudflare/worker.mjs` + `cloudflare/mp-api.mjs`) 部署至 `https://life-atlas.a1125843139.workers.dev` 并绑定 D1 (`life-atlas-db`)
  - [x] 通过 TypeScript 零报错编译 (`npm run build:mp` & `npx tsc --noEmit`) 与全链路自动化验收（10 页工程结构、108 条知识库、跨用户 403、非成员 403、普通成员越权删除 403、双视角经历、真实图片上传回读、AI 隐私审计与退出隔离）
  - [x] 输出完整的微信小程序导入、多用户实测、云端域名备案与提审指南 (`miniprogram/README.md` & `README.md`)

## 后续正式发布待办（需用户补充微信平台实名资质）
- [ ] 在微信小程序后台获取正式 `AppID` 与 `AppSecret`，填入 `miniprogram/project.config.json` 与后端 Secrets (`WECHAT_APP_ID` / `WECHAT_APP_SECRET`)
- [ ] 绑定国内已完成 ICP 备案的 HTTPS 域名指向 Cloudflare Workers，并在微信公众平台配置 `request` / `uploadFile` / `downloadFile` 合法域名
- [ ] 如需启用真实大模型，在服务端配置 `AI_PROVIDER_API_KEY`（绝不写入小程序前端代码）
