# 人生图鉴 · Life Atlas

> **「你想怎样度过这一生？」**  
> **「一张不断生长的人生地图。」**

**Life Atlas（人生图鉴）** 是一个集**人生灵感发现、个人愿望管理、轻行动规划、经历档案留存与跨时空自我对话**于一体的私人生活探索 Web 平台。

它不是催人焦虑的 Todo List，不是强制连胜的习惯打卡软件，也不是流水账日记。它的存在，是为了帮助你看见“原来人生还有这么多可能，而我可以按照自己的方式去体验它们”。

> 🎉 **微信小程序原生版（含 My Atlas 个人图鉴 + Our Atlas 双人/家庭共同图鉴 + 个人生命模型 + AI 探索引擎）已就绪！**
> - 小程序完整源码位于 [`miniprogram/`](./miniprogram/)，详细导入、真机测试、多用户 RBAC 验权与微信提审指南请见 **[`miniprogram/README.md`](./miniprogram/README.md)**。
> - 产品战略、视觉规范、19 表架构与研发进度请见 [`PRODUCT.md`](./PRODUCT.md)、[`DESIGN.md`](./DESIGN.md)、[`ARCHITECTURE.md`](./ARCHITECTURE.md) 与 [`ROADMAP.md`](./ROADMAP.md)。

---

## 一、核心功能与模块概览

1. **首页 Home (`/`)**
   - 编辑部杂志扉页排版：品牌宣言「你想怎样度过这一生？」、今日人生灵感跨页卡片、克制的清单与经历计数、一行式快速添加愿望、最近添加的愿望与最近完成的经历。
2. **人生探索 Discover (`/discover`)**
   - 预置 **108 条** 覆盖七大领域（探索世界、体验生活、认识自己、创造与事业、人与关系、挑战与突破、生活与自由）的原创高质量生活提案。
   - 支持分类浏览、关键词搜索、投入度筛选、随机发现抽签、换一批、跳过与恢复、直接收入清单、**按自己方式自定义改写后收藏**。
   - 内置两大反信息茧房策展视角：**「原来人生还可以这样（破茧跨界）」** 与 **「相邻探索」**。
3. **我的清单 My List (`/my-list` & `/my-list/[id]`)**
   - 支持愿望增删改查、自定义分类、封面设置、优先级与标签筛选、画册网格/目录列表双视图。
   - 六种尊重真实心境变化的状态：`收藏中`、`准备中`、`进行中`、`已经历`、`暂时搁置`、`已不再向往`。
   - 独立愿望详情页涵盖 9 大核心要素，支持非强制的准备事项勾选、心意流转历史回溯，以及一键将完成愿望转化为人生档案。
4. **人生档案 Memories (`/memories` & `/memories/[id]`)**
   - 时间线编年史与私人画册双视图，支持本地多张照片上传持久化。
   - 既支持从愿望清单转化，也支持直接记录**“意外发生的美好经历”**。
   - 内置 **「人生记忆卡（Life Memory Card）」** 工作室：支持三种编辑部版式（暖白相纸 / 深墨暗房 / 画廊亚麻）实时 Canvas 渲染与高清 PNG 图片导出。
5. **未来的自己 Future Me (`/future`)**
   - 三大时间维度思考（现在 / 未来 1-3 年 / 不受条件限制的远方）。
   - **「写给未来的自己」** 时间胶囊信件：设定开启日期，未到期严格火漆封存，到期后方可拆封阅读。
   - **「人生版本记录（Life Versions）」** 与长期保存的重要人生问题。
6. **个人中心 Profile (`/profile`)**
   - 个人资料、七维**兴趣地图**、自定义分类管理、收藏与跳过灵感恢复、三套编辑部配色主题实时切换（暖白纸本 / 经典象牙 / 夜读深墨）。
   - 完整数据主权：支持导出 `.md` 人生档案长卷、导出 `.json` 全量备份包、从备份文件一键恢复，以及清空为空白图鉴。

---

## 二、技术栈与项目目录

- **核心框架**：Next.js 14 (App Router) + React 18 + TypeScript
- **样式与视觉**：Tailwind CSS + CSS 变量多主题编辑部设计系统 + Lucide Icons
- **数据存储**：
  - 默认开箱即用：Next.js 服务端原子化文件持久化（`data/user-atlas.json`）+ 本地照片上传存储（`public/uploads/`）+ 浏览器离线镜像兜底。
  - 云端迁移就绪：随附完整 PostgreSQL 表结构与 RLS 用户隔离安全脚本（`supabase/schema.sql`）。

```text
├── PRODUCT.md                  # 产品理念、定位、功能边界与数据模型文档
├── DESIGN.md                   # 编辑部视觉规范、色彩排版与交互原则
├── ROADMAP.md                  # 研发路线与阶段进度追踪
├── .env.example                # 环境变量配置模板（严禁前端暴露敏感密钥）
├── supabase/
│   └── schema.sql              # Supabase 云端数据库表结构与 RLS 隔离策略
├── data/
│   └── user-atlas.json         # 运行时自动生成的用户私人档案数据库（Git 忽略）
├── public/
│   └── uploads/                # 用户本地上传的封面与经历照片持久化目录
└── src/
    ├── types/atlas.ts          # 完整 TypeScript 领域类型定义
    ├── data/
    │   ├── inspirations-part1.ts # 公共人生灵感库（卷一：62 条）
    │   ├── inspirations-part2.ts # 公共人生灵感库（卷二：46 条）
    │   ├── inspirations.ts       # 灵感聚合、相邻探索与破茧跨界推荐引擎
    │   └── default-user-atlas.ts # 首次启动示例档案与空白模板生成器
    ├── lib/
    │   ├── constants.ts        # 分类、状态、主题与精选画幅常量
    │   ├── utils.ts            # 日期计算与工具方法
    │   ├── export-utils.ts     # JSON 备份与 Markdown 手册导出工具
    │   └── server/atlas-store.ts # 服务端原子化 JSON 存储仓库
    ├── context/AtlasContext.tsx # 客户端状态同步与领域业务层
    ├── components/
    │   ├── layout/AppShell.tsx # 桌面左侧栏 + 移动底部栏响应式壳层
    │   ├── ui/                 # EditorialCover、EditorialModal、ImagePickerField 等组件
    │   ├── discover/           # 灵感详情抽屉组件
    │   ├── wishes/             # 愿望创建、编辑与改写收藏表单组件
    │   └── memories/           # 经历记录表单与 Canvas 人生记忆卡生成器
    └── app/
        ├── page.tsx            # 01 首页 Home
        ├── discover/page.tsx   # 02 探索人生 Discover
        ├── my-list/            # 03 我的清单 & [id] 独立详情页
        ├── memories/           # 04 人生档案 & [id] 独立详情页
        ├── future/page.tsx     # 05 未来的自己 Future Me
        ├── profile/page.tsx    # 06 个人中心 Profile
        └── api/                # /api/atlas、/api/upload、/api/ai/explore 服务端接口
```

---

## 三、本地运行指南

### 1. 环境要求
- Node.js `>= 18.17`（推荐 Node 20 / 22 / 24）
- npm `>= 9`

### 2. 安装与启动
```bash
# 1. 安装依赖
npm install

# 2. （可选）复制环境变量说明文件
cp .env.example .env.local

# 3. 启动开发服务器
npm run dev
```
在浏览器打开 `http://localhost:3000` 即可开始体验。

### 3. 生产构建验证
```bash
npm run build
npm run start
```

---

## 四、环境变量配置说明

复制 `.env.example` 为 `.env.local`：

| 变量名 | 作用域 | 必填 | 说明 |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_STORAGE_MODE` | 客户端/服务端 | 否 | 默认 `local`（本地文件持久化）；迁移云端时设为 `supabase` |
| `NEXT_PUBLIC_SUPABASE_URL` | 客户端/服务端 | 否 | Supabase 项目 URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 客户端/服务端 | 否 | Supabase 匿名公开公钥（配合 RLS 安全使用） |
| `SUPABASE_SERVICE_ROLE_KEY` | **仅服务端** | 否 | 管理密钥，严禁添加 `NEXT_PUBLIC_` 前缀 |
| `AI_PROVIDER_API_KEY` | **仅服务端** | 否 | 预留给 `/api/ai/explore` 的大模型密钥，未配置时自动使用内置跨界策展引擎 |

---

## 五、后续部署与云端迁移说明

### 1. Cloudflare 免费全栈上线方案（推荐：零费用、免绑卡、适合小规模上线）
本项目已内置针对 **Cloudflare Workers Free Plan + Workers Static Assets + Cloudflare D1** 的边缘架构：
- **静态页面与 MP3 音轨**：通过 Workers Static Assets 托管，**无限次免费请求、0ms Worker CPU 消耗**（单文件上限 25 MiB）。
- **边缘 API 与私密隔离存储**：`cloudflare/worker.mjs` 仅接管 `/api/*`（单次执行 < 2ms，远低于免费层 10ms 上限），按用户私有同步码 `X-Atlas-Space` 隔离存储在 **Cloudflare D1（5GB 免费 SQLite）**，手机与电脑可通过个人中心的「跨设备同步密钥」互通。
- **构建命令**：执行 `npm run build:cf` 自动扫描 `public/audio/` 并产出 `dist-cf/assets/` 边缘静态资产包。

### 2. 单人自托管部署（VPS / Docker / 本地 NAS）
- 执行 `npm run build && npm run start`，将 `./data` 与 `./public/uploads`、`./public/audio` 挂载为持久化数据卷即可永久保存私人数据与照片音频。

### 3. 多用户 Supabase 云端部署（进阶扩展）
- 在 Supabase 控制台新建项目，打开 SQL Editor 执行 `supabase/schema.sql` 创建全部数据表与 Row-Level Security（RLS）用户隔离策略。
- 创建私有或签名访问的 Storage Bucket（如 `atlas-media`）接管 `/api/upload` 图片上传。
- 在环境变量中填入 `NEXT_PUBLIC_SUPABASE_URL` 与 `NEXT_PUBLIC_SUPABASE_ANON_KEY` 即可接入。
