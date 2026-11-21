import { handleMiniProgramApi } from "./mp-api.mjs";

/**
 * 人生图鉴 Life Atlas — Cloudflare Workers 边缘全栈入口（Free Plan 零费用架构）
 *
 * 架构亮点：
 * - 所有页面与 MP3 音频由 Cloudflare Workers Static Assets 边缘托管（0ms CPU、不限次免费）
 * - 本 Worker 仅接管 /api/* 请求（执行耗时 < 2ms，远低于免费层 10ms CPU 上限）
 * - 用户数据按 X-Atlas-Space 私密密钥隔离存储于 Cloudflare D1 (5GB 免费 SQLite)
 */

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

/** 校验并提取用户私人同步空间 ID */
function resolveSpaceId(request) {
  const raw = request.headers.get("X-Atlas-Space") || "default-space";
  const clean = raw.trim().replace(/[^a-zA-Z0-9_-]/g, "");
  if (clean.length < 4 || clean.length > 64) return "default-space";
  return clean;
}

/** 创建新访客的初始图鉴档案（支持空白模板或温润示例） */
function createInitialAtlas(blank = false) {
  const nowIso = new Date().toISOString();
  if (blank) {
    return {
      schemaVersion: 1,
      profile: {
        nickname: "旅人",
        motto: "按照自己的步调，把好奇心活成真实的人生。",
        bio: "正在绘制属于自己的人生地图。",
        stageLabel: "当下 · 自由探索期",
        createdAt: nowIso,
        theme: "warm-paper",
        privacyPrivateByDefault: true,
        showSignatureOnCard: true,
        customCategories: [],
        bookmarkedInspirationIds: [],
        skippedInspirationIds: [],
      },
      wishes: [],
      memories: [],
      futureHorizons: {
        now: "",
        nextStage: "",
        distantFuture: "",
        importantQuestions: [],
        updatedAt: nowIso,
      },
      letters: [],
      lifeVersions: [],
      updatedAt: nowIso,
    };
  }

  return {
    schemaVersion: 1,
    profile: {
      nickname: "林间漫游者",
      motto: "不追赶别人的时钟，只收集真正让自己眼睛发亮的瞬间。",
      bio: "喜欢慢火车、独立书店、旧器物与山野的风。把这座私人档案馆当作写给时间的情书。",
      stageLabel: "当下 · 重建生活秩序与好奇心",
      createdAt: nowIso,
      theme: "warm-paper",
      privacyPrivateByDefault: true,
      showSignatureOnCard: true,
      customCategories: [
        {
          id: "custom-slow-ten-years",
          name: "十年慢事",
          description: "不设期限，打算用十年时间慢慢收集的生命长线",
          tone: "moss",
        },
      ],
      bookmarkedInspirationIds: ["insp-004", "insp-017", "insp-048"],
      skippedInspirationIds: [],
    },
    wishes: [
      {
        id: "wish-seed-01",
        sourceInspirationId: "insp-063",
        title: "把父母当作独立的传记主角，为他们做一次完整的口述历史录音",
        description:
          "趁一个回家的长周末，放下日常琐碎的寒暄，认真听爸妈讲讲他们二十岁时的梦想、遗憾与年轻往事。",
        coverImage:
          "https://images.unsplash.com/photo-1511895426328-dc8714191300?auto=format&fit=crop&w=1000&q=80",
        category: "relationships",
        status: "preparing",
        priority: "essential",
        tags: ["父母口述史", "家庭珍藏", "代际倾听"],
        whyWantToDo:
          "上次翻老相册时突然意识到，我几乎不知道爸爸妈妈在成为我父母之前，曾做过怎样的少年梦。",
        expectedExperience:
          "留下一份带着故乡方言温度的真实录音，以后还能排版印成几本家庭小册子。",
        targetTime: "今年冬至回家时",
        budget: "¥150（小册子印刷费）",
        nextAction: "在备忘录里列出 10 个不生硬、从老照片切入的聊天问题",
        preparations: [
          { id: "prep-1", text: "翻出家里那盒九十年代的老照片扫描存档", done: true },
          { id: "prep-2", text: "准备十个具体的年代提问提纲", done: false },
        ],
        personalNotes: "一边剥橘子晒太阳一边自然聊起来。",
        statusHistory: [{ from: null, to: "preparing", changedAt: nowIso }],
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: "wish-seed-02",
        sourceInspirationId: "insp-004",
        title: "去一次暗夜保护区，亲眼辨认横跨天际的银河核心",
        description: "远离城市光污染，在没有月光干扰的晴夜仰望苍穹。",
        coverImage:
          "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1000&q=80",
        category: "explore-world",
        status: "saved",
        priority: "warm",
        tags: ["观星", "荒野自然", "敬畏感"],
        whyWantToDo: "在城市屏幕前待久了，很想让眼睛重新看看几万光年外传来的真实星光。",
        expectedExperience: "躺在防潮垫上听风声，完整看一场星空流转。",
        targetTime: "明年盛夏的新月周",
        budget: "¥1,500 左右",
        nextAction: "收藏暗夜星空地图，留意夏季银心升起月份",
        preparations: [],
        personalNotes: "用肉眼记住那份震撼更重要。",
        statusHistory: [{ from: null, to: "saved", changedAt: nowIso }],
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: "wish-seed-03",
        sourceInspirationId: "insp-002",
        title: "独自坐一趟绿皮慢火车，在车窗边读完一本中篇小说",
        description: "避开匆忙的高铁，听铁轨咔哒声穿过山谷隧道。",
        coverImage:
          "https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=1000&q=80",
        category: "explore-world",
        status: "experienced",
        priority: "warm",
        tags: ["铁道旅行", "独处", "深度阅读"],
        whyWantToDo: "想体验一段不被效率裹挟、合法“浪费”在路上的缓慢时光。",
        expectedExperience: "合上书本最后一页时，刚好看见窗外山谷亮起傍晚的炊烟。",
        targetTime: "2026 年深秋",
        budget: "¥180",
        nextAction: "已圆满体验并归入人生档案",
        preparations: [],
        personalNotes: "慢下来的四个半小时，比平时一整个周末还要充实绵长。",
        statusHistory: [{ from: null, to: "experienced", changedAt: nowIso }],
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ],
    memories: [
      {
        id: "mem-seed-01",
        archiveNo: "LA-2026-001",
        title: "在穿行秋日山谷的绿皮慢车上，读完了整本小书",
        occurredAt: "2026-11-08",
        location: "金温铁路 · 溪口至丽水段",
        photos: [
          {
            id: "ph-01",
            url: "https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=1200&q=80",
            caption: "下午三点半，阳光斜斜照进 04 号车厢的墨绿窗框",
          },
        ],
        story:
          "周日清晨临时买了一张二十几块钱的普快硬座票。火车沿着瓯江支流慢慢拐弯，每次钻出隧道，漫山遍野的乌桕红叶和芦苇荡就扑面而来。索性彻底关了网，就着热茶一页页把搁置半年的书读到了尾页。",
        feelings:
          "对面老伯下车前塞给我两个软糯的红柿子。那一刻明白，只要把赶路的心放慢下来，风和善意都会主动走近你。",
        linkedWishId: "wish-seed-03",
        tags: ["铁道旅行", "独处", "阅读"],
        companions: "独自一人",
        seasonNote: "立冬次日 · 晴朗微凉 17℃",
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ],
    futureHorizons: {
      now: "正在学着从“必须时刻高效”的惯性里松绑。每周留出一个不安排社交与工作的半天，重新找回对真实季节与人的感知力。",
      nextStage:
        "未来 1 到 3 年，希望能完成父母口述史小册子的印制；学会一门用双手创造实物的手艺；去喜欢的南方小城旅居一个月。",
      distantFuture:
        "住在一间推窗见树、步行十分钟能到菜市场和独立书店的安静屋子里。上午专注写作或做喜欢的小产品，下午打理花草、招待老友。",
      importantQuestions: [
        {
          id: "iq-01",
          question: "有哪些事情，哪怕没有任何外在掌声与回报，我也愿意在周日下午安静地做上三小时？",
          currentThought: "整理影像档案、给在乎的人做顿热饭、在陌生街巷散步观察建筑细节。",
          createdAt: nowIso,
        },
      ],
      updatedAt: nowIso,
    },
    letters: [
      {
        id: "letter-seed-unlocked",
        title: "致刚推开人生图鉴大门的你",
        content:
          "你好呀。\n\n不必着急把清单填满，也不必为某件事“不再向往”而愧疚。愿这座安静的私人档案馆，陪你记下每一次久违的心动，也妥善珍藏每一段真实的经历。",
        moodWhenWritten: "平静而怀抱好奇",
        createdAt: nowIso,
        unlockDate: "2026-11-01",
        isOpened: false,
      },
    ],
    lifeVersions: [
      {
        id: "ver-seed-01",
        versionName: "Chapter 2026 · 初冬版",
        createdAt: nowIso,
        mostWanted: "为父母录制口述历史，并在明年夏天去暗夜保护区看银河。",
        changedWishes: "学会区分外界制造的焦虑与自己真正热爱的体验。",
        realizedThings: "独自坐了一趟穿行秋日山谷的绿皮慢火车。",
        newInterests: "开始对田野录音、金缮修复和地方菜市场风物产生好奇。",
        reflectionNote: "按自己的步调慢慢生长。",
      },
    ],
    updatedAt: nowIso,
  };
}

function sanitizeAtlas(raw) {
  const fallback = createInitialAtlas(true);
  if (!raw || typeof raw !== "object") return createInitialAtlas(false);
  return {
    schemaVersion: typeof raw.schemaVersion === "number" ? raw.schemaVersion : 1,
    profile: {
      ...fallback.profile,
      ...(raw.profile || {}),
      customCategories: Array.isArray(raw.profile?.customCategories)
        ? raw.profile.customCategories
        : [],
      bookmarkedInspirationIds: Array.isArray(raw.profile?.bookmarkedInspirationIds)
        ? raw.profile.bookmarkedInspirationIds
        : [],
      skippedInspirationIds: Array.isArray(raw.profile?.skippedInspirationIds)
        ? raw.profile.skippedInspirationIds
        : [],
    },
    wishes: Array.isArray(raw.wishes) ? raw.wishes : [],
    memories: Array.isArray(raw.memories) ? raw.memories : [],
    futureHorizons: {
      ...fallback.futureHorizons,
      ...(raw.futureHorizons || {}),
      importantQuestions: Array.isArray(raw.futureHorizons?.importantQuestions)
        ? raw.futureHorizons.importantQuestions
        : [],
    },
    letters: Array.isArray(raw.letters) ? raw.letters : [],
    lifeVersions: Array.isArray(raw.lifeVersions) ? raw.lifeVersions : [],
    updatedAt: new Date().toISOString(),
  };
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToUint8Array(base64) {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

const workerHandler = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;

    // ==================== 0. 健康检查接口 ====================
    if (pathname === "/api/health") {
      return jsonResponse({
        ok: true,
        service: "Life Atlas｜人生图鉴 Edge API",
        d1Bound: Boolean(env.DB),
        aiMode: env.AI_PROVIDER_API_KEY ? "live-llm-configured" : "mock-ai-adapter",
        timestamp: new Date().toISOString(),
      });
    }

    // ==================== 0.5 微信小程序完整 19 实体 API (/api/mp/*) ====================
    if (pathname.startsWith("/api/mp/")) {
      return handleMiniProgramApi(request, env);
    }

    // ==================== 1. /api/atlas（Web 版 D1 私密档案读写） ====================
    if (pathname === "/api/atlas") {
      const spaceId = resolveSpaceId(request);
      if (!env.DB) {
        return jsonResponse({ ok: false, error: "D1 数据库尚未绑定" }, 500);
      }

      if (request.method === "GET") {
        const row = await env.DB.prepare(
          "SELECT payload FROM web_atlas_snapshots WHERE space_id = ?"
        )
          .bind(spaceId)
          .first();

        if (row && row.payload) {
          return jsonResponse({
            ok: true,
            storageMode: "cloudflare-d1",
            data: sanitizeAtlas(JSON.parse(row.payload)),
          });
        }

        const initial = createInitialAtlas(false);
        await env.DB.prepare(
          "INSERT INTO web_atlas_snapshots (space_id, payload, updated_at) VALUES (?, ?, ?) ON CONFLICT(space_id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at"
        )
          .bind(spaceId, JSON.stringify(initial), initial.updatedAt)
          .run();

        return jsonResponse({
          ok: true,
          storageMode: "cloudflare-d1",
          data: initial,
        });
      }

      if (request.method === "PUT") {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object") {
          return jsonResponse({ ok: false, error: "无效的数据格式" }, 400);
        }
        const clean = sanitizeAtlas(body);
        await env.DB.prepare(
          "INSERT INTO web_atlas_snapshots (space_id, payload, updated_at) VALUES (?, ?, ?) ON CONFLICT(space_id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at"
        )
          .bind(spaceId, JSON.stringify(clean), clean.updatedAt)
          .run();
        return jsonResponse({ ok: true, data: clean });
      }

      if (request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        let nextData = null;
        if (body?.action === "reset-blank") {
          nextData = createInitialAtlas(true);
        } else if (body?.action === "reset-demo") {
          nextData = createInitialAtlas(false);
        } else if (body?.action === "import" && body?.payload) {
          nextData = sanitizeAtlas(body.payload);
        } else {
          return jsonResponse({ ok: false, error: "未知的操作指令" }, 400);
        }

        await env.DB.prepare(
          "INSERT INTO web_atlas_snapshots (space_id, payload, updated_at) VALUES (?, ?, ?) ON CONFLICT(space_id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at"
        )
          .bind(spaceId, JSON.stringify(nextData), nextData.updatedAt)
          .run();
        return jsonResponse({ ok: true, data: nextData });
      }

      return jsonResponse({ ok: false, error: "不支持的请求方法" }, 405);
    }

    // ==================== 2. /api/upload（D1 免费层图片持久化） ====================
    if (pathname === "/api/upload" && request.method === "POST") {
      if (!env.DB) {
        return jsonResponse({ ok: false, error: "存储服务尚未就绪" }, 500);
      }
      const spaceId = resolveSpaceId(request);
      const formData = await request.formData().catch(() => null);
      const file = formData?.get("file");

      if (!file || typeof file === "string") {
        return jsonResponse({ ok: false, error: "请选择需要上传的图片" }, 400);
      }

      const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
      if (!allowed.includes(file.type)) {
        return jsonResponse(
          { ok: false, error: "仅支持 JPG、PNG、WebP 或 GIF 图片" },
          400
        );
      }

      // D1 单行安全上限限制为 1.5MB（客户端会自动将手机大图压缩至 200-400KB）
      if (file.size > 1.5 * 1024 * 1024) {
        return jsonResponse(
          { ok: false, error: "云端免费层单张图片请控制在 1.5MB 以内" },
          400
        );
      }

      const id = `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const base64 = arrayBufferToBase64(await file.arrayBuffer());
      await env.DB.prepare(
        "INSERT INTO atlas_media (id, space_id, mime_type, data_base64, created_at) VALUES (?, ?, ?, ?, ?)"
      )
        .bind(id, spaceId, file.type, base64, new Date().toISOString())
        .run();

      return jsonResponse({
        ok: true,
        url: `/api/media/${id}`,
        name: file.name,
      });
    }

    // ==================== 3. /api/media/:id（读取已上传图片） ====================
    if (pathname.startsWith("/api/media/") && request.method === "GET") {
      const id = pathname.slice("/api/media/".length);
      if (!id || !env.DB) {
        return new Response("Not Found", { status: 404 });
      }
      const row = await env.DB.prepare(
        "SELECT mime_type, data_base64 FROM atlas_media WHERE id = ?"
      )
        .bind(id)
        .first();
      if (!row) {
        return new Response("Not Found", { status: 404 });
      }
      const bytes = base64ToUint8Array(row.data_base64);
      return new Response(bytes, {
        status: 200,
        headers: {
          "Content-Type": row.mime_type,
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }

    // ==================== 4. /api/audio（边缘静态托管馆藏配乐清单） ====================
    if (pathname === "/api/audio") {
      if (request.method === "GET") {
        // 读取构建时自动扫描 public/audio/ 生成的 manifest.json
        if (env.ASSETS) {
          const manifestReq = new Request(
            new URL("/audio/manifest.json", url.origin)
          );
          const manifestRes = await env.ASSETS.fetch(manifestReq);
          if (manifestRes.ok) {
            const tracks = await manifestRes.json();
            return jsonResponse({ ok: true, tracks });
          }
        }
        return jsonResponse({
          ok: true,
          tracks: [
            {
              id: "gymnopedie-no-1.mp3",
              fileName: "gymnopedie-no-1.mp3",
              title: "Gymnopédie No. 1",
              subtitle: "纸本钢琴 · 静读与翻页",
              artist: "Erik Satie / Kevin MacLeod (CC BY 4.0)",
              url: "/audio/gymnopedie-no-1.mp3",
              isBuiltin: true,
            },
            {
              id: "windswept.mp3",
              fileName: "windswept.mp3",
              title: "Windswept",
              subtitle: "原声吉他与弦乐 · 山野与远行",
              artist: "Kevin MacLeod (CC BY 4.0)",
              url: "/audio/windswept.mp3",
              isBuiltin: true,
            },
          ],
        });
      }

      return jsonResponse(
        {
          ok: false,
          error:
            "线上免费静态托管模式暂不支持网页端直传大体积 MP3；请将新 MP3 放入项目 public/audio/ 目录后重新发布即可永久托管。",
        },
        400
      );
    }

    // ==================== 5. /api/ai/explore（服务端 AI 预留接口） ====================
    if (pathname === "/api/ai/explore" && request.method === "POST") {
      return jsonResponse({
        ok: true,
        provider: env.AI_PROVIDER_API_KEY
          ? "configured-ai-ready"
          : "local-curatorial-engine",
        message: "当前使用内置跨界策展引擎运行（零隐私外传）。",
      });
    }

    // ==================== 6. 静态页面与资源由 Workers Static Assets 直接零开销响应 ====================
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    if (pathname === "/" || pathname === "/index.html") {
      return new Response(
        `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>Life Atlas｜人生图鉴 API 服务运行中</title><style>body{margin:0;background:#F6F3EC;color:#1C1B18;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px}.card{max-width:520px;background:#FCFBF8;border:1px solid #E2DCD0;border-radius:10px;padding:32px;line-height:1.75}h1{font-family:Georgia,serif;font-weight:500;margin:0 0 8px}code{background:#EDE8DF;padding:2px 6px;border-radius:4px;font-size:13px}.tag{display:inline-block;font-size:12px;color:#2B4236;background:rgba(43,66,54,.09);padding:2px 10px;border-radius:4px;margin-bottom:12px}</style></head><body><div class="card"><span class="tag">CLOUDFLARE WORKERS + D1 ONLINE</span><h1>Life Atlas · 人生图鉴</h1><p>边缘后端与 19 实体 D1 数据库已成功上线，当前已为微信小程序提供完整身份鉴权、共同图鉴权限控制与 AI 探索适配服务。</p><p>健康检查：<code>GET /api/health</code><br/>小程序 API 前缀：<code>/api/mp/*</code></p></div></body></html>`,
        {
          status: 200,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        }
      );
    }

    return new Response("Not Found", { status: 404 });
  },
};

export default workerHandler;
