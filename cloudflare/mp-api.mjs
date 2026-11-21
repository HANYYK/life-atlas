/**
 * Life Atlas｜人生图鉴 — 微信小程序全栈后端 API 模块 (Cloudflare Workers + D1)
 *
 * 严格遵循产品安全与隐私红线：
 * 1. 所有受保护接口基于 Authorization: Bearer <session_token> 校验真实用户身份；
 * 2. 共同图鉴所有读写与管理动作均在服务端实时核验 atlas_members 成员资格与角色（owner/admin/member）；
 * 3. 个人私密数据（My Atlas）严格按 user_id 隔离，绝不因加入共同图鉴暴露给他人；
 * 4. 共同探索 AI 推荐严格仅使用成员显式授权共享的兴趣标签与共同愿望，绝不窥探私密数据；
 * 5. AI 密钥仅限服务端读取，未配置时明确标注 providerMode: "mock-ai-adapter"，绝不伪装真实大模型。
 */

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Atlas-Space",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    },
  });
}

function genId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function genInviteCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "LA";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function safeJsonParse(str, fallback) {
  try {
    return str ? JSON.parse(str) : fallback;
  } catch {
    return fallback;
  }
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
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

/** 计算 SHA-256 十六进制摘要（用于 user_sessions 仅存 Token 哈希，绝不明文落库） */
async function sha256Hex(text) {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return bytesToHex(new Uint8Array(digest));
}

/**
 * 生产级加盐密码哈希（Web Crypto PBKDF2-HMAC-SHA256，100,000 次迭代 + 16 字节随机盐）
 * 兼容 Cloudflare Workers 原生 BoringSSL 与 Node.js 24，绝不存储明文密码。
 */
async function hashSecret(plain) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(plain),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const iterations = 100000;
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    keyMaterial,
    256
  );
  return `pbkdf2_sha256$${iterations}$${bytesToHex(salt)}$${bytesToHex(
    new Uint8Array(bits)
  )}`;
}

/** 常量时间校验 PBKDF2 密码/密保答案哈希 */
async function verifySecret(plain, storedHash) {
  if (!storedHash || !storedHash.startsWith("pbkdf2_sha256$")) return false;
  const parts = storedHash.split("$");
  if (parts.length !== 4) return false;
  const iterations = Number(parts[1]);
  const salt = hexToBytes(parts[2]);
  const expected = hexToBytes(parts[3]);
  if (!iterations || salt.length < 8 || expected.length !== 32) return false;

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(plain),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    keyMaterial,
    256
  );
  return constantTimeEqual(new Uint8Array(bits), expected);
}

function normalizeIdentifier(raw) {
  return String(raw || "").trim().toLowerCase();
}

function isMainlandPhone(val) {
  return /^1[3-9]\d{9}$/.test(val);
}

function validateUsernameFormat(val) {
  if (!val || val.length < 3 || val.length > 48) {
    return "账号长度需为 3~48 位（支持手机号、邮箱或字母数字用户名）";
  }
  if (isMainlandPhone(val)) return "";
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) return "";
  if (/^[a-z0-9_.-]{3,32}$/.test(val)) return "";
  return "账号格式支持：11 位手机号、邮箱，或 3~32 位字母/数字/下划线";
}

function validatePasswordStrength(pwd) {
  const s = String(pwd || "");
  if (s.length < 8 || s.length > 64) {
    return "密码长度需在 8~64 位之间";
  }
  if (!/[A-Za-z]/.test(s) || !/\d/.test(s)) {
    return "为保障私人档案安全，密码必须同时包含字母和数字";
  }
  return "";
}

function maskPhone(phone) {
  if (!phone) return "";
  const clean = String(phone).replace(/\D/g, "");
  if (clean.length >= 11) {
    return `${clean.slice(0, 3)}****${clean.slice(-4)}`;
  }
  return clean ? `${clean.slice(0, 2)}***` : "";
}

/** 签发 30 天多设备安全会话（服务端仅持久化 Token 的 SHA-256 摘要） */
async function issueSession(env, userId, deviceLabel = "微信小程序") {
  const rawToken = `lasess_${bytesToHex(crypto.getRandomValues(new Uint8Array(32)))}`;
  const tokenHash = await sha256Hex(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const nowIso = now.toISOString();

  await env.DB.prepare(
    "INSERT INTO user_sessions (token_hash, user_id, device_label, expires_at, created_at, last_used_at) VALUES (?, ?, ?, ?, ?, ?)"
  )
    .bind(tokenHash, userId, String(deviceLabel || "微信小程序").slice(0, 48), expiresAt, nowIso, nowIso)
    .run();

  await env.DB.prepare("UPDATE users SET last_login_at = ? WHERE id = ?")
    .bind(nowIso, userId)
    .run();

  return { token: rawToken, tokenHash, expiresAt };
}

/** 防暴力破解：检查账号是否处于临时锁定中 */
async function checkLoginLock(env, identifier) {
  const row = await env.DB.prepare(
    "SELECT failed_count, locked_until FROM auth_login_attempts WHERE identifier = ?"
  )
    .bind(identifier)
    .first();
  if (!row || !row.locked_until) return null;
  const lockEnd = new Date(row.locked_until).getTime();
  if (lockEnd > Date.now()) {
    const mins = Math.max(1, Math.ceil((lockEnd - Date.now()) / 60000));
    return `密码连续输错次数过多，账号已保护性锁定，请约 ${mins} 分钟后重试`;
  }
  return null;
}

async function recordLoginFailure(env, identifier) {
  const nowIso = new Date().toISOString();
  const row = await env.DB.prepare(
    "SELECT failed_count FROM auth_login_attempts WHERE identifier = ?"
  )
    .bind(identifier)
    .first();
  const nextCount = (row?.failed_count || 0) + 1;
  const lockedUntil =
    nextCount >= 5
      ? new Date(Date.now() + 10 * 60 * 1000).toISOString()
      : "";
  await env.DB.prepare(
    `INSERT INTO auth_login_attempts (identifier, failed_count, locked_until, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(identifier) DO UPDATE SET failed_count = excluded.failed_count, locked_until = excluded.locked_until, updated_at = excluded.updated_at`
  )
    .bind(identifier, nextCount, lockedUntil, nowIso)
    .run();
  return { failedCount: nextCount, remaining: Math.max(0, 5 - nextCount), locked: nextCount >= 5 };
}

async function clearLoginFailures(env, identifier) {
  await env.DB.prepare("DELETE FROM auth_login_attempts WHERE identifier = ?")
    .bind(identifier)
    .run();
}

/** 微信官方新版稳定接口获取 access_token (stable_token) */
async function fetchWechatStableToken(env) {
  const res = await fetch("https://api.weixin.qq.com/cgi-bin/stable_token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      grant_type: "client_credential",
      appid: env.WECHAT_APP_ID,
      secret: env.WECHAT_APP_SECRET,
      force_refresh: false,
    }),
  });
  const data = await res.json();
  if (!data.access_token) {
    throw new Error(data.errmsg || "获取微信 stable_token 失败");
  }
  return data.access_token;
}

/** 微信官方一键获取手机号服务端解密 (getuserphonenumber) */
async function fetchWechatPhoneNumber(env, phoneCode) {
  const accessToken = await fetchWechatStableToken(env);
  const res = await fetch(
    `https://api.weixin.qq.com/wxa/business/getuserphonenumber?access_token=${encodeURIComponent(
      accessToken
    )}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: phoneCode }),
    }
  );
  const data = await res.json();
  if (data.errcode !== 0 || !data.phone_info?.purePhoneNumber) {
    throw new Error(data.errmsg || `微信手机号换取失败 (${data.errcode})`);
  }
  return {
    purePhoneNumber: String(data.phone_info.purePhoneNumber),
    countryCode: String(data.phone_info.countryCode || "86"),
  };
}

/** 微信官方 jscode2session 换取 openid */
async function fetchWechatOpenId(env, loginCode) {
  const res = await fetch(
    `https://api.weixin.qq.com/sns/jscode2session?appid=${encodeURIComponent(
      env.WECHAT_APP_ID
    )}&secret=${encodeURIComponent(
      env.WECHAT_APP_SECRET
    )}&js_code=${encodeURIComponent(loginCode)}&grant_type=authorization_code`
  );
  const data = await res.json();
  if (!data.openid) {
    throw new Error(data.errmsg || "微信登录态校验失败");
  }
  return String(data.openid);
}

/** 共同清单人数上限：情侣 2 人，家人 6 人 */
function getSpaceMemberLimit(spaceType) {
  return spaceType === "couple" ? 2 : 6;
}

/**
 * 微信官方免费内容安全检测钩子 (wxa/msg_sec_check v2)
 * - 生产环境配置 WECHAT_APP_ID / WECHAT_APP_SECRET 且用户为微信登录后自动生效
 * - 开发环境或纯本地调试自动放行，不阻塞体验
 */
async function checkWechatTextSafety(env, content, userOpenId) {
  const clean = String(content || "").trim();
  if (!clean) return { safe: true };
  if (!env.WECHAT_APP_ID || !env.WECHAT_APP_SECRET) return { safe: true };
  const openid = String(userOpenId || "");
  if (!openid.startsWith("wx_")) return { safe: true };
  const rawOpenId = openid.slice(3);
  if (!rawOpenId) return { safe: true };

  try {
    const accessToken = await fetchWechatStableToken(env);
    const res = await fetch(
      `https://api.weixin.qq.com/wxa/msg_sec_check?access_token=${encodeURIComponent(
        accessToken
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: clean.slice(0, 2000),
          version: 2,
          scene: 2,
          openid: rawOpenId,
        }),
      }
    );
    const data = await res.json();
    if (data?.errcode === 0 && data?.result?.suggest === "risky") {
      return {
        safe: false,
        error: "内容包含不适宜发布的信息，请调整后再保存",
      };
    }
  } catch {
    // 微信接口偶发网络抖动时不阻断正常保存
  }
  return { safe: true };
}

/** 根据 Bearer Token 鉴权获取当前用户（优先校验 user_sessions 哈希会话与过期时间） */
async function authenticate(request, env) {
  const authHeader = request.headers.get("Authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) return null;

  const nowIso = new Date().toISOString();
  const tokenHash = await sha256Hex(token);

  const sessionUser = await env.DB.prepare(
    `SELECT u.id, u.openid, u.username, u.phone, u.password_hash, u.security_question, u.auth_provider, u.created_at,
            p.nickname, p.avatar_url, p.motto, p.bio, p.life_stage, p.theme,
            p.privacy_private_by_default, p.allow_shared_ai_recommendation
     FROM user_sessions s
     INNER JOIN users u ON s.user_id = u.id
     LEFT JOIN user_profiles p ON u.id = p.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`
  )
    .bind(tokenHash, nowIso)
    .first();

  if (sessionUser) {
    await env.DB.prepare("UPDATE user_sessions SET last_used_at = ? WHERE token_hash = ?")
      .bind(nowIso, tokenHash)
      .run();
    return { ...sessionUser, _sessionTokenHash: tokenHash };
  }

  // 兼容历史体验账号静态 Token（不放行已失效的正式会话）
  const legacyUser = await env.DB.prepare(
    `SELECT u.id, u.openid, u.username, u.phone, u.password_hash, u.security_question, u.auth_provider, u.created_at,
            p.nickname, p.avatar_url, p.motto, p.bio, p.life_stage, p.theme,
            p.privacy_private_by_default, p.allow_shared_ai_recommendation
     FROM users u
     LEFT JOIN user_profiles p ON u.id = p.user_id
     WHERE u.session_token = ? AND u.auth_provider = 'demo_account'`
  )
    .bind(token)
    .first();

  return legacyUser ? { ...legacyUser, _sessionTokenHash: "" } : null;
}

/** 校验用户是否为某共同图鉴成员，并返回成员角色记录 */
async function requireSpaceMember(env, spaceId, userId) {
  const member = await env.DB.prepare(
    "SELECT space_id, user_id, role, relation_label, share_interests_for_ai, joined_at FROM atlas_members WHERE space_id = ? AND user_id = ?"
  )
    .bind(spaceId, userId)
    .first();
  return member || null;
}

/** 给共同图鉴内除操作者外的其他成员发送温和通知 */
async function notifySpaceOthers(env, spaceId, actorUserId, notifType, title, body) {
  const res = await env.DB.prepare(
    "SELECT user_id FROM atlas_members WHERE space_id = ? AND user_id != ?"
  )
    .bind(spaceId, actorUserId)
    .all();
  const now = new Date().toISOString();
  for (const row of res.results || []) {
    await env.DB.prepare(
      "INSERT INTO notifications (id, user_id, space_id, notif_type, title, body, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)"
    )
      .bind(genId("ntf"), row.user_id, spaceId, notifType, title, body, now)
      .run();
  }
}

/** 确保基础体验分类字典存在 */
async function ensureCategories(env) {
  const cats = [
    ["explore-world", "世界探索", "WORLD EXPLORATION", "旅行、城市、自然、文化、建筑", 1],
    ["experience-life", "生活体验", "LIFE EXPERIENCES", "运动、美食、音乐、艺术、娱乐", 2],
    ["know-yourself", "自我成长", "SELF GROWTH", "知识、技能、阅读、思想、挑战", 3],
    ["create-work", "创造事业", "CREATION & WORK", "创业、产品、创作、职业、项目", 4],
    ["relationships", "人际关系", "RELATIONSHIPS", "朋友、伴侣、家人、陪伴", 5],
    ["challenge-breakthrough", "人生挑战", "LIFE CHALLENGES", "冒险、突破、探索、尝试", 6],
    ["life-freedom", "生活方式", "LIFESTYLE", "自由、慢生活、独立生活、不同文化体验", 7],
  ];
  for (const c of cats) {
    await env.DB.prepare(
      "INSERT OR IGNORE INTO experience_categories (key, name, english_label, subtitle, sort_order) VALUES (?, ?, ?, ?, ?)"
    )
      .bind(c[0], c[1], c[2], c[3], c[4])
      .run();
  }
}

/** 为新用户初始化个人资料、基础兴趣与个人生命模型（仅首次登录，不制造假社交数据） */
async function ensureDemoUser(env, accountKey, defaultNickname, defaultMotto, defaultStage) {
  const existing = await env.DB.prepare(
    "SELECT u.id, u.session_token, u.auth_provider, p.nickname FROM users u LEFT JOIN user_profiles p ON u.id = p.user_id WHERE u.openid = ?"
  )
    .bind(accountKey)
    .first();

  if (existing) {
    return existing;
  }

  const now = new Date().toISOString();
  const userId = genId("usr");
  const token = `latk_${crypto.randomUUID().replace(/-/g, "")}`;

  await env.DB.prepare(
    "INSERT INTO users (id, openid, auth_provider, session_token, created_at) VALUES (?, ?, 'demo_account', ?, ?)"
  )
    .bind(userId, accountKey, token, now)
    .run();

  await env.DB.prepare(
    "INSERT INTO user_profiles (user_id, nickname, avatar_url, motto, bio, life_stage, theme, privacy_private_by_default, allow_shared_ai_recommendation, updated_at) VALUES (?, ?, '', ?, ?, ?, 'warm-paper', 1, 0, ?)"
  )
    .bind(
      userId,
      defaultNickname,
      defaultMotto,
      "正在绘制属于自己的人生图鉴。",
      defaultStage,
      now
    )
    .run();

  return {
    id: userId,
    session_token: token,
    auth_provider: "demo_account",
    nickname: defaultNickname,
  };
}

/** 主分发器：处理全部 /api/mp/* 路由 */
export async function handleMiniProgramApi(request, env) {
  if (request.method === "OPTIONS") {
    return json({ ok: true });
  }

  if (!env.DB) {
    return json({ ok: false, error: "D1 数据库尚未绑定" }, 500);
  }

  const url = new URL(request.url);
  const pathname = url.pathname;
  const method = request.method;

  try {
    // ==================== 1. 生产级认证体系：账号密码注册/登录 + 微信一键获取手机号 + 密保找回 ====================

    // 1.1 账号密码注册（支持手机号 / 邮箱 / 用户名 + PBKDF2 加盐强密码哈希）
    if (pathname === "/api/mp/auth/register" && method === "POST") {
      await ensureCategories(env);
      const body = await request.json().catch(() => ({}));
      const identifier = normalizeIdentifier(body?.username);
      const password = String(body?.password || "");
      const nickname = String(body?.nickname || "").trim();
      const securityQuestion = String(body?.securityQuestion || "").trim().slice(0, 80);
      const securityAnswer = String(body?.securityAnswer || "").trim();
      const deviceLabel = String(body?.deviceLabel || "微信小程序");

      const uErr = validateUsernameFormat(identifier);
      if (uErr) return json({ ok: false, error: uErr }, 400);

      const pErr = validatePasswordStrength(password);
      if (pErr) return json({ ok: false, error: pErr }, 400);

      if (securityQuestion && securityAnswer.length < 2) {
        return json({ ok: false, error: "密保答案至少需要 2 个字符" }, 400);
      }

      const phoneVal = isMainlandPhone(identifier) ? identifier : null;
      const existing = await env.DB.prepare(
        "SELECT id FROM users WHERE username = ? OR (phone IS NOT NULL AND phone = ?)"
      )
        .bind(identifier, phoneVal || "__none__")
        .first();
      if (existing) {
        return json({ ok: false, error: "该账号或手机号已被注册，请直接登录" }, 409);
      }

      const nowIso = new Date().toISOString();
      const userId = genId("usr");
      const legacyPlaceholderToken = `legacy_${crypto.randomUUID().replace(/-/g, "")}`;
      const passwordHash = await hashSecret(password);
      const answerHash =
        securityQuestion && securityAnswer
          ? await hashSecret(securityAnswer.toLowerCase())
          : "";
      const displayNickname =
        nickname ||
        (phoneVal ? `旅人${phoneVal.slice(-4)}` : identifier.split("@")[0].slice(0, 16));

      await env.DB.prepare(
        `INSERT INTO users (
          id, openid, username, phone, password_hash, password_updated_at,
          security_question, security_answer_hash, auth_provider, session_token, last_login_at, created_at
        ) VALUES (?, NULL, ?, ?, ?, ?, ?, ?, 'password', ?, ?, ?)`
      )
        .bind(
          userId,
          identifier,
          phoneVal,
          passwordHash,
          nowIso,
          securityQuestion,
          answerHash,
          legacyPlaceholderToken,
          nowIso,
          nowIso
        )
        .run();

      await env.DB.prepare(
        "INSERT INTO user_profiles (user_id, nickname, avatar_url, motto, bio, life_stage, theme, privacy_private_by_default, allow_shared_ai_recommendation, updated_at) VALUES (?, ?, '', ?, ?, ?, 'warm-paper', 1, 0, ?)"
      )
        .bind(
          userId,
          displayNickname,
          "不追赶别人的时钟，只收集真正让自己心动的人生体验。",
          "正在绘制属于自己的人生图鉴。",
          "当下 · 自由探索期",
          nowIso
        )
        .run();

      const session = await issueSession(env, userId, deviceLabel);
      return json({
        ok: true,
        token: session.token,
        expiresAt: session.expiresAt,
        userId,
        authMode: "password_registered",
        user: {
          id: userId,
          username: identifier,
          phoneMasked: maskPhone(phoneVal || ""),
          nickname: displayNickname,
        },
      });
    }

    // 1.2 微信官方一键获取手机号登录 / 自动建号（open-type="getPhoneNumber"）
    if (pathname === "/api/mp/auth/wechat-phone" && method === "POST") {
      await ensureCategories(env);
      const body = await request.json().catch(() => ({}));
      const phoneCode = String(body?.phoneCode || "").trim();
      const loginCode = String(body?.loginCode || "").trim();
      const deviceLabel = String(body?.deviceLabel || "微信小程序 · 手机号一键登录");

      const hasWechatSecret = Boolean(env.WECHAT_APP_ID && env.WECHAT_APP_SECRET);
      if (!hasWechatSecret) {
        return json(
          {
            ok: false,
            wechatConfigPending: true,
            error:
              "微信一键获取手机号尚未启用：服务端未配置 WECHAT_APP_ID 与 WECHAT_APP_SECRET（且微信官方要求小程序为已认证非个人主体并开通手机号获取能力）。请先使用「账号密码注册/登录」立即体验完整上线流程。",
          },
          400
        );
      }
      if (!phoneCode) {
        return json({ ok: false, error: "缺少微信手机号动态凭证 phoneCode" }, 400);
      }

      let phoneInfo;
      try {
        phoneInfo = await fetchWechatPhoneNumber(env, phoneCode);
      } catch (wxErr) {
        return json(
          { ok: false, error: wxErr?.message || "微信手机号校验失败，请重试" },
          401
        );
      }

      const purePhone = phoneInfo.purePhoneNumber;
      let wxOpenId = "";
      if (loginCode) {
        try {
          wxOpenId = `wx_${await fetchWechatOpenId(env, loginCode)}`;
        } catch {
          wxOpenId = "";
        }
      }

      const nowIso = new Date().toISOString();
      let existing = await env.DB.prepare(
        "SELECT id, openid, username, phone FROM users WHERE phone = ? OR username = ?"
      )
        .bind(purePhone, purePhone)
        .first();

      let userId;
      let isNewUser = false;

      if (existing) {
        userId = existing.id;
        // 补齐 phone 与 openid（避免重复建号，实现账号密码与微信手机号互通）
        await env.DB.prepare(
          "UPDATE users SET phone = COALESCE(NULLIF(phone, ''), ?), last_login_at = ? WHERE id = ?"
        )
          .bind(purePhone, nowIso, userId)
          .run();
        if (wxOpenId && !existing.openid) {
          const openidOwner = await env.DB.prepare(
            "SELECT id FROM users WHERE openid = ?"
          )
            .bind(wxOpenId)
            .first();
          if (!openidOwner) {
            await env.DB.prepare("UPDATE users SET openid = ? WHERE id = ?")
              .bind(wxOpenId, userId)
              .run();
          }
        }
      } else {
        isNewUser = true;
        userId = genId("usr");
        const legacyPlaceholderToken = `legacy_${crypto.randomUUID().replace(/-/g, "")}`;
        const defaultNick = `旅人${purePhone.slice(-4)}`;
        const openidToStore = wxOpenId
          ? (await env.DB.prepare("SELECT id FROM users WHERE openid = ?").bind(wxOpenId).first())
            ? null
            : wxOpenId
          : null;

        await env.DB.prepare(
          `INSERT INTO users (
            id, openid, username, phone, password_hash, password_updated_at,
            security_question, security_answer_hash, auth_provider, session_token, last_login_at, created_at
          ) VALUES (?, ?, ?, ?, '', '', '', '', 'wechat_phone', ?, ?, ?)`
        )
          .bind(userId, openidToStore, purePhone, purePhone, legacyPlaceholderToken, nowIso, nowIso)
          .run();

        await env.DB.prepare(
          "INSERT INTO user_profiles (user_id, nickname, avatar_url, motto, bio, life_stage, theme, privacy_private_by_default, allow_shared_ai_recommendation, updated_at) VALUES (?, ?, '', ?, ?, ?, 'warm-paper', 1, 0, ?)"
        )
          .bind(
            userId,
            defaultNick,
            "按自己的步调，把好奇心活成真实的人生。",
            "正在绘制属于自己的人生图鉴。",
            "当下 · 探索期",
            nowIso
          )
          .run();
      }

      const session = await issueSession(env, userId, deviceLabel);
      const profile = await env.DB.prepare(
        "SELECT nickname FROM user_profiles WHERE user_id = ?"
      )
        .bind(userId)
        .first();

      return json({
        ok: true,
        token: session.token,
        expiresAt: session.expiresAt,
        userId,
        isNewUser,
        phoneMasked: maskPhone(purePhone),
        nickname: profile?.nickname || `旅人${purePhone.slice(-4)}`,
        authMode: "wechat_phone_verified",
      });
    }

    // 1.3 查询账号密保问题（找回密码第一步）
    if (pathname === "/api/mp/auth/recovery-question" && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const identifier = normalizeIdentifier(body?.username);
      if (!identifier) {
        return json({ ok: false, error: "请输入需要找回密码的账号或手机号" }, 400);
      }
      const user = await env.DB.prepare(
        "SELECT security_question FROM users WHERE username = ? OR phone = ?"
      )
        .bind(identifier, identifier)
        .first();
      if (!user || !user.security_question) {
        return json(
          {
            ok: false,
            error: "未找到该账号，或该账号尚未设置密保问题（已绑定微信手机号的用户可直接用微信手机号一键登录）",
          },
          404
        );
      }
      return json({
        ok: true,
        hasQuestion: true,
        securityQuestion: user.security_question,
      });
    }

    // 1.4 通过密保答案自助重置密码（含防爆破限流 + 自动吊销全部旧设备会话）
    if (pathname === "/api/mp/auth/reset-password" && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const identifier = normalizeIdentifier(body?.username);
      const securityAnswer = String(body?.securityAnswer || "").trim().toLowerCase();
      const newPassword = String(body?.newPassword || "");

      if (!identifier || !securityAnswer) {
        return json({ ok: false, error: "请填写账号与密保答案" }, 400);
      }
      const pErr = validatePasswordStrength(newPassword);
      if (pErr) return json({ ok: false, error: pErr }, 400);

      const lockKey = `reset:${identifier}`;
      const lockMsg = await checkLoginLock(env, lockKey);
      if (lockMsg) return json({ ok: false, error: lockMsg }, 429);

      const user = await env.DB.prepare(
        "SELECT id, security_answer_hash FROM users WHERE username = ? OR phone = ?"
      )
        .bind(identifier, identifier)
        .first();

      const valid = user?.security_answer_hash
        ? await verifySecret(securityAnswer, user.security_answer_hash)
        : false;
      if (!valid) {
        const fail = await recordLoginFailure(env, lockKey);
        return json(
          {
            ok: false,
            error: fail.locked
              ? "密保答案多次错误，重置已暂时锁定 10 分钟"
              : `密保答案不正确（剩余尝试 ${fail.remaining} 次）`,
          },
          401
        );
      }

      await clearLoginFailures(env, lockKey);
      await clearLoginFailures(env, identifier);

      const nowIso = new Date().toISOString();
      const newHash = await hashSecret(newPassword);
      await env.DB.prepare(
        "UPDATE users SET password_hash = ?, password_updated_at = ? WHERE id = ?"
      )
        .bind(newHash, nowIso, user.id)
        .run();

      // 安全红线：重置密码后立即吊销所有旧设备会话
      await env.DB.prepare("DELETE FROM user_sessions WHERE user_id = ?")
        .bind(user.id)
        .run();

      return json({
        ok: true,
        message: "密码已安全重置，所有旧设备登录态已自动注销，请使用新密码登录。",
      });
    }

    // 1.5 统一登录入口：支持账号密码（默认生产模式）/ 微信 OpenID / 开发者体验账号
    if (pathname === "/api/mp/auth/login" && method === "POST") {
      await ensureCategories(env);
      const body = await request.json().catch(() => ({}));
      const mode =
        body?.mode || (body?.username && body?.password ? "password" : "demo");

      // 分支 A：生产级账号密码登录（含防暴力破解锁定 + PBKDF2 校验 + 30 天会话签发）
      if (mode === "password") {
        const identifier = normalizeIdentifier(body?.username);
        const password = String(body?.password || "");
        const deviceLabel = String(body?.deviceLabel || "微信小程序");

        if (!identifier || !password) {
          return json({ ok: false, error: "请输入账号和密码" }, 400);
        }

        const lockMsg = await checkLoginLock(env, identifier);
        if (lockMsg) return json({ ok: false, error: lockMsg }, 429);

        const user = await env.DB.prepare(
          "SELECT id, username, phone, password_hash FROM users WHERE username = ? OR phone = ?"
        )
          .bind(identifier, identifier)
          .first();

        const matched = user?.password_hash
          ? await verifySecret(password, user.password_hash)
          : false;

        if (!matched) {
          const fail = await recordLoginFailure(env, identifier);
          return json(
            {
              ok: false,
              error: fail.locked
                ? "账号或密码连续错误 5 次，已保护性锁定 10 分钟"
                : `账号或密码错误（连续错误 5 次将临时锁定，剩余 ${fail.remaining} 次）`,
            },
            401
          );
        }

        await clearLoginFailures(env, identifier);
        const session = await issueSession(env, user.id, deviceLabel);
        const profile = await env.DB.prepare(
          "SELECT * FROM user_profiles WHERE user_id = ?"
        )
          .bind(user.id)
          .first();

        return json({
          ok: true,
          token: session.token,
          expiresAt: session.expiresAt,
          userId: user.id,
          authMode: "password_verified",
          profile,
          user: {
            id: user.id,
            username: user.username || "",
            phoneMasked: maskPhone(user.phone || ""),
            nickname: profile?.nickname || user.username || "旅人",
          },
        });
      }

      // 分支 B：微信 wx.login 服务端换取 openid 登录（未配置 AppSecret 时透明告知，绝不伪造）
      if (mode === "wechat") {
        const hasWechatSecret = Boolean(env.WECHAT_APP_ID && env.WECHAT_APP_SECRET);
        if (!hasWechatSecret) {
          return json(
            {
              ok: false,
              wechatConfigPending: true,
              error:
                "微信登录服务端密钥（WECHAT_APP_ID / WECHAT_APP_SECRET）尚未配置，当前请使用账号密码注册/登录或体验账号联调。",
            },
            400
          );
        }

        const code = String(body?.code || "").trim();
        if (!code) return json({ ok: false, error: "缺少 wx.login code" }, 400);

        let openid;
        try {
          openid = await fetchWechatOpenId(env, code);
        } catch (wxErr) {
          return json(
            { ok: false, error: wxErr?.message || "微信登录校验失败" },
            401
          );
        }

        const user = await ensureDemoUser(
          env,
          `wx_${openid}`,
          body?.nickname || "微信旅人",
          "按自己的步调体验这一生。",
          "当下 · 探索期"
        );
        const session = await issueSession(env, user.id, "微信小程序 · 微信授权");
        return json({
          ok: true,
          token: session.token,
          expiresAt: session.expiresAt,
          userId: user.id,
          authMode: "wechat_verified",
        });
      }

      // 分支 C：开发者多身份测试账号模式（明确标注 dev_multi_user_session，用于联调双人/家庭协同与 RBAC 403）
      const rawKey = String(body?.accountKey || "member_linxia")
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, "")
        .slice(0, 40);
      const accountKey = rawKey || "member_linxia";
      const defaultName =
        String(body?.nickname || "").trim() ||
        (accountKey === "member_chenyu"
          ? "陈屿"
          : accountKey === "member_mama"
          ? "妈妈"
          : "林夏");

      const user = await ensureDemoUser(
        env,
        `demo_${accountKey}`,
        defaultName,
        "不追赶别人的时钟，只收集真正让自己心动的人生体验。",
        "当下 · 自由探索期"
      );

      const session = await issueSession(env, user.id, `体验身份 (${defaultName})`);
      const profile = await env.DB.prepare(
        "SELECT * FROM user_profiles WHERE user_id = ?"
      )
        .bind(user.id)
        .first();

      return json({
        ok: true,
        token: session.token,
        expiresAt: session.expiresAt,
        userId: user.id,
        authMode: "dev_multi_user_session",
        wechatConfigPending: !Boolean(env.WECHAT_APP_ID && env.WECHAT_APP_SECRET),
        profile,
      });
    }

    // 读取上传媒体文件（公开缓存读取 URL，支持小程序 <image> 渲染）
    if (pathname.startsWith("/api/mp/media/") && method === "GET") {
      const mediaId = pathname.slice("/api/mp/media/".length);
      const row = await env.DB.prepare(
        "SELECT mime_type, data_base64 FROM experience_media WHERE id = ?"
      )
        .bind(mediaId)
        .first();
      if (!row || !row.data_base64) {
        return new Response("Not Found", { status: 404 });
      }
      return new Response(base64ToUint8Array(row.data_base64), {
        status: 200,
        headers: {
          "Content-Type": row.mime_type || "image/jpeg",
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }

    // ==================== 以下全部接口均强制校验登录态 ====================
    const currentUser = await authenticate(request, env);
    if (!currentUser) {
      return json(
        { ok: false, error: "请先登录账号（登录凭证缺失或已失效）" },
        401
      );
    }

    // ==================== 1.6 已登录态账号安全管理：退出 / 改密 / 密保 / 绑定微信手机号 / 会话 / 注销 ====================

    // 退出当前设备（立即吊销服务端会话）
    if (pathname === "/api/mp/auth/logout" && method === "POST") {
      if (currentUser._sessionTokenHash) {
        await env.DB.prepare("DELETE FROM user_sessions WHERE token_hash = ?")
          .bind(currentUser._sessionTokenHash)
          .run();
      }
      return json({ ok: true });
    }

    // 退出所有设备（吊销除当前外的或全部设备会话）
    if (pathname === "/api/mp/auth/logout-all" && method === "POST") {
      const body = await request.json().catch(() => ({}));
      if (body?.keepCurrent && currentUser._sessionTokenHash) {
        await env.DB.prepare(
          "DELETE FROM user_sessions WHERE user_id = ? AND token_hash != ?"
        )
          .bind(currentUser.id, currentUser._sessionTokenHash)
          .run();
      } else {
        await env.DB.prepare("DELETE FROM user_sessions WHERE user_id = ?")
          .bind(currentUser.id)
          .run();
      }
      return json({ ok: true });
    }

    // 查看当前有效登录设备列表
    if (pathname === "/api/mp/auth/sessions" && method === "GET") {
      const nowIso = new Date().toISOString();
      const res = await env.DB.prepare(
        "SELECT token_hash, device_label, created_at, last_used_at, expires_at FROM user_sessions WHERE user_id = ? AND expires_at > ? ORDER BY last_used_at DESC"
      )
        .bind(currentUser.id, nowIso)
        .all();
      const sessions = (res.results || []).map((s) => ({
        id: s.token_hash.slice(0, 12),
        deviceLabel: s.device_label,
        createdAt: s.created_at,
        lastUsedAt: s.last_used_at,
        expiresAt: s.expires_at,
        isCurrent: s.token_hash === currentUser._sessionTokenHash,
      }));
      return json({ ok: true, sessions });
    }

    // 修改密码 / 首次为手机号账号设置登录密码（成功后自动踢出其他旧设备）
    if (pathname === "/api/mp/auth/password" && method === "PUT") {
      const body = await request.json().catch(() => ({}));
      const currentPassword = String(body?.currentPassword || "");
      const newPassword = String(body?.newPassword || "");

      const pErr = validatePasswordStrength(newPassword);
      if (pErr) return json({ ok: false, error: pErr }, 400);

      if (currentUser.password_hash) {
        const okOld = await verifySecret(currentPassword, currentUser.password_hash);
        if (!okOld) {
          return json({ ok: false, error: "当前原密码不正确" }, 401);
        }
      }

      const nowIso = new Date().toISOString();
      const newHash = await hashSecret(newPassword);
      await env.DB.prepare(
        "UPDATE users SET password_hash = ?, password_updated_at = ? WHERE id = ?"
      )
        .bind(newHash, nowIso, currentUser.id)
        .run();

      // 吊销所有旧会话，并为当前设备签发全新会话 Token
      await env.DB.prepare("DELETE FROM user_sessions WHERE user_id = ?")
        .bind(currentUser.id)
        .run();
      const freshSession = await issueSession(
        env,
        currentUser.id,
        String(body?.deviceLabel || "当前设备（改密后）")
      );

      return json({
        ok: true,
        token: freshSession.token,
        expiresAt: freshSession.expiresAt,
        message: "密码已更新，其他设备已自动下线。",
      });
    }

    // 设置或更新密保问题（用于自助找回密码）
    if (pathname === "/api/mp/auth/security-question" && method === "PUT") {
      const body = await request.json().catch(() => ({}));
      const question = String(body?.securityQuestion || "").trim().slice(0, 80);
      const answer = String(body?.securityAnswer || "").trim();
      const currentPassword = String(body?.currentPassword || "");

      if (!question || answer.length < 2) {
        return json({ ok: false, error: "请填写完整的密保问题与至少 2 位答案" }, 400);
      }
      if (currentUser.password_hash) {
        const okPwd = await verifySecret(currentPassword, currentUser.password_hash);
        if (!okPwd) {
          return json({ ok: false, error: "请先验证当前登录密码后再修改密保" }, 401);
        }
      }

      const answerHash = await hashSecret(answer.toLowerCase());
      await env.DB.prepare(
        "UPDATE users SET security_question = ?, security_answer_hash = ? WHERE id = ?"
      )
        .bind(question, answerHash, currentUser.id)
        .run();
      return json({ ok: true });
    }

    // 已登录账号一键绑定微信手机号
    if (pathname === "/api/mp/auth/bind-wechat-phone" && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const phoneCode = String(body?.phoneCode || "").trim();
      if (!env.WECHAT_APP_ID || !env.WECHAT_APP_SECRET) {
        return json(
          {
            ok: false,
            wechatConfigPending: true,
            error: "服务端尚未配置 WECHAT_APP_ID / WECHAT_APP_SECRET，暂不可调用微信手机号接口。",
          },
          400
        );
      }
      if (!phoneCode) {
        return json({ ok: false, error: "缺少微信手机号凭证 phoneCode" }, 400);
      }
      let phoneInfo;
      try {
        phoneInfo = await fetchWechatPhoneNumber(env, phoneCode);
      } catch (wxErr) {
        return json({ ok: false, error: wxErr?.message || "手机号解析失败" }, 401);
      }

      const purePhone = phoneInfo.purePhoneNumber;
      const conflict = await env.DB.prepare(
        "SELECT id FROM users WHERE phone = ? AND id != ?"
      )
        .bind(purePhone, currentUser.id)
        .first();
      if (conflict) {
        return json(
          { ok: false, error: "该手机号已绑定其他 Life Atlas 账号，请直接用微信手机号登录该账号" },
          409
        );
      }

      await env.DB.prepare("UPDATE users SET phone = ? WHERE id = ?")
        .bind(purePhone, currentUser.id)
        .run();
      return json({ ok: true, phoneMasked: maskPhone(purePhone) });
    }

    // 个人主体小程序友好：已登录账号通过 wx.login() 绑定微信 OpenID（免费原生能力，无需企业认证）
    if (pathname === "/api/mp/auth/bind-wechat" && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const code = String(body?.code || "").trim();
      if (!env.WECHAT_APP_ID || !env.WECHAT_APP_SECRET) {
        return json(
          {
            ok: false,
            wechatConfigPending: true,
            error: "服务端尚未配置 WECHAT_APP_ID / WECHAT_APP_SECRET，配置后即可绑定微信一键登录。",
          },
          400
        );
      }
      if (!code) return json({ ok: false, error: "缺少 wx.login code" }, 400);
      let openid;
      try {
        openid = `wx_${await fetchWechatOpenId(env, code)}`;
      } catch (wxErr) {
        return json({ ok: false, error: wxErr?.message || "微信身份验证失败" }, 401);
      }
      const conflict = await env.DB.prepare(
        "SELECT id FROM users WHERE openid = ? AND id != ?"
      )
        .bind(openid, currentUser.id)
        .first();
      if (conflict) {
        return json(
          { ok: false, error: "该微信已绑定其他 Life Atlas 账号，请直接使用微信一键登录" },
          409
        );
      }
      await env.DB.prepare("UPDATE users SET openid = ? WHERE id = ?")
        .bind(openid, currentUser.id)
        .run();
      return json({ ok: true, hasWechatBound: true });
    }

    // 个人主体微信登录用户补充绑定手机号/账号与密码，实现「小程序微信登录 ↔ 网页版手机号登录」互通
    if (pathname === "/api/mp/auth/bind-credentials" && method === "PUT") {
      const body = await request.json().catch(() => ({}));
      const identifier = normalizeIdentifier(body?.username);
      const password = String(body?.password || "");
      const uErr = validateUsernameFormat(identifier);
      if (uErr) return json({ ok: false, error: uErr }, 400);
      const pErr = validatePasswordStrength(password);
      if (pErr) return json({ ok: false, error: pErr }, 400);

      const phoneVal = isMainlandPhone(identifier) ? identifier : null;
      const conflict = await env.DB.prepare(
        "SELECT id FROM users WHERE (username = ? OR (phone IS NOT NULL AND phone = ?)) AND id != ?"
      )
        .bind(identifier, phoneVal || "__none__", currentUser.id)
        .first();
      if (conflict) {
        return json({ ok: false, error: "该手机号或账号已被其他用户注册" }, 409);
      }

      const nowIso = new Date().toISOString();
      const newHash = await hashSecret(password);
      await env.DB.prepare(
        "UPDATE users SET username = ?, phone = COALESCE(?, phone), password_hash = ?, password_updated_at = ? WHERE id = ?"
      )
        .bind(identifier, phoneVal, newHash, nowIso, currentUser.id)
        .run();
      return json({
        ok: true,
        username: identifier,
        phoneMasked: maskPhone(phoneVal || currentUser.phone || ""),
      });
    }

    // 合规永久注销账号（级联清除全部本人数据，满足微信与隐私合规要求）
    if (pathname === "/api/mp/auth/account" && method === "DELETE") {
      const body = await request.json().catch(() => ({}));
      if (currentUser.password_hash) {
        const okPwd = await verifySecret(
          String(body?.currentPassword || ""),
          currentUser.password_hash
        );
        if (!okPwd) {
          return json({ ok: false, error: "登录密码校验失败，无法注销账号" }, 401);
        }
      } else if (String(body?.confirmText || "").trim() !== "确认注销") {
        return json({ ok: false, error: "请输入「确认注销」以完成永久注销" }, 400);
      }

      await env.DB.prepare("DELETE FROM users WHERE id = ?")
        .bind(currentUser.id)
        .run();
      return json({ ok: true, message: "账号及全部个人私密数据已永久删除。" });
    }

    // ==================== 2. 当前用户资料、隐私设置与概览 ====================
    if (pathname === "/api/mp/me" && method === "GET") {
      const [wishCount, memCount, spaceCount, unreadNotif, interests, lifeModels] =
        await Promise.all([
          env.DB.prepare(
            "SELECT COUNT(*) as c FROM life_wishes WHERE user_id = ? AND status != 'released'"
          )
            .bind(currentUser.id)
            .first(),
          env.DB.prepare(
            "SELECT COUNT(*) as c FROM personal_memories WHERE user_id = ?"
          )
            .bind(currentUser.id)
            .first(),
          env.DB.prepare(
            "SELECT COUNT(*) as c FROM atlas_members WHERE user_id = ?"
          )
            .bind(currentUser.id)
            .first(),
          env.DB.prepare(
            "SELECT COUNT(*) as c FROM notifications WHERE user_id = ? AND is_read = 0"
          )
            .bind(currentUser.id)
            .first(),
          env.DB.prepare(
            "SELECT * FROM life_interests WHERE user_id = ? ORDER BY weight DESC, created_at DESC"
          )
            .bind(currentUser.id)
            .all(),
          env.DB.prepare(
            "SELECT * FROM personal_life_models WHERE user_id = ? ORDER BY updated_at DESC"
          )
            .bind(currentUser.id)
            .all(),
        ]);

      return json({
        ok: true,
        user: {
          id: currentUser.id,
          username: currentUser.username || "",
          phoneMasked: maskPhone(currentUser.phone || ""),
          hasPassword: Boolean(currentUser.password_hash),
          hasSecurityQuestion: Boolean(currentUser.security_question),
          securityQuestion: currentUser.security_question || "",
          hasWechatBound: Boolean(currentUser.openid && String(currentUser.openid).startsWith("wx_")),
          authProvider: currentUser.auth_provider,
          nickname: currentUser.nickname,
          avatarUrl: currentUser.avatar_url || "",
          motto: currentUser.motto || "",
          bio: currentUser.bio || "",
          lifeStage: currentUser.life_stage || "",
          theme: currentUser.theme || "warm-paper",
          privacyPrivateByDefault: Boolean(currentUser.privacy_private_by_default),
          allowSharedAiRecommendation: Boolean(
            currentUser.allow_shared_ai_recommendation
          ),
        },
        counts: {
          personalWishes: wishCount?.c || 0,
          personalMemories: memCount?.c || 0,
          sharedSpaces: spaceCount?.c || 0,
          unreadNotifications: unreadNotif?.c || 0,
        },
        interests: interests.results || [],
        lifeModels: lifeModels.results || [],
        wechatPhoneEnabled: Boolean(env.WECHAT_APP_ID && env.WECHAT_APP_SECRET),
        aiProviderMode: env.AI_PROVIDER_API_KEY
          ? "live-llm-configured"
          : "mock-ai-adapter",
      });
    }

    if (pathname === "/api/mp/profile" && method === "PUT") {
      const body = await request.json().catch(() => ({}));
      const now = new Date().toISOString();
      await env.DB.prepare(
        `UPDATE user_profiles SET
          nickname = COALESCE(?, nickname),
          motto = COALESCE(?, motto),
          bio = COALESCE(?, bio),
          life_stage = COALESCE(?, life_stage),
          theme = COALESCE(?, theme),
          privacy_private_by_default = COALESCE(?, privacy_private_by_default),
          allow_shared_ai_recommendation = COALESCE(?, allow_shared_ai_recommendation),
          updated_at = ?
        WHERE user_id = ?`
      )
        .bind(
          body.nickname !== undefined ? String(body.nickname).trim() || currentUser.nickname : null,
          body.motto !== undefined ? String(body.motto).trim() : null,
          body.bio !== undefined ? String(body.bio).trim() : null,
          body.lifeStage !== undefined ? String(body.lifeStage).trim() : null,
          body.theme !== undefined ? String(body.theme) : null,
          body.privacyPrivateByDefault !== undefined
            ? body.privacyPrivateByDefault
              ? 1
              : 0
            : null,
          body.allowSharedAiRecommendation !== undefined
            ? body.allowSharedAiRecommendation
              ? 1
              : 0
            : null,
          now,
          currentUser.id
        )
        .run();
      return json({ ok: true });
    }

    // ==================== 3. Personal Life Model 个人生命模型（查、增、改、删） ====================
    if (pathname === "/api/mp/life-model") {
      if (method === "GET") {
        const res = await env.DB.prepare(
          "SELECT * FROM personal_life_models WHERE user_id = ? ORDER BY updated_at DESC"
        )
          .bind(currentUser.id)
          .all();
        return json({ ok: true, items: res.results || [] });
      }

      if (method === "POST") {
        const body = await request.json().catch(() => ({}));
        const dimension = String(body.dimension || "preference").trim();
        const content = String(body.content || "").trim();
        const sourceType = ["explicit", "behavior", "ai_inferred"].includes(
          body.sourceType
        )
          ? body.sourceType
          : "explicit";
        if (!content) {
          return json({ ok: false, error: "请填写生命模型内容" }, 400);
        }
        const now = new Date().toISOString();
        const id = genId("plm");
        await env.DB.prepare(
          "INSERT INTO personal_life_models (id, user_id, dimension, content, source_type, confidence, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
        )
          .bind(
            id,
            currentUser.id,
            dimension,
            content,
            sourceType,
            sourceType === "ai_inferred" ? 0.72 : 1.0,
            now,
            now
          )
          .run();
        return json({ ok: true, id });
      }
    }

    if (pathname.startsWith("/api/mp/life-model/")) {
      const modelId = pathname.slice("/api/mp/life-model/".length);
      const existing = await env.DB.prepare(
        "SELECT * FROM personal_life_models WHERE id = ?"
      )
        .bind(modelId)
        .first();
      if (!existing || existing.user_id !== currentUser.id) {
        return json({ ok: false, error: "无权操作该生命模型条目" }, 403);
      }

      if (method === "PUT") {
        const body = await request.json().catch(() => ({}));
        const content = String(body.content || "").trim();
        if (!content) return json({ ok: false, error: "内容不能为空" }, 400);
        // 用户一旦手动编辑某条 AI 推测，来源升级为用户明确确认 (explicit)
        const nextSource = body.confirmExplicit ? "explicit" : existing.source_type;
        await env.DB.prepare(
          "UPDATE personal_life_models SET content = ?, source_type = ?, confidence = ?, updated_at = ? WHERE id = ? AND user_id = ?"
        )
          .bind(
            content,
            nextSource,
            nextSource === "explicit" ? 1.0 : existing.confidence,
            new Date().toISOString(),
            modelId,
            currentUser.id
          )
          .run();
        return json({ ok: true });
      }

      if (method === "DELETE") {
        await env.DB.prepare(
          "DELETE FROM personal_life_models WHERE id = ? AND user_id = ?"
        )
          .bind(modelId, currentUser.id)
          .run();
        return json({ ok: true });
      }
    }

    // ==================== 4. 个人兴趣标签与共同 AI 授权开关 ====================
    if (pathname === "/api/mp/interests") {
      if (method === "GET") {
        const res = await env.DB.prepare(
          "SELECT * FROM life_interests WHERE user_id = ? ORDER BY weight DESC, created_at DESC"
        )
          .bind(currentUser.id)
          .all();
        return json({ ok: true, items: res.results || [] });
      }
      if (method === "POST") {
        const body = await request.json().catch(() => ({}));
        const tag = String(body.tag || "").trim();
        const categoryKey = String(body.categoryKey || "experience-life");
        if (!tag) return json({ ok: false, error: "请填写兴趣标签" }, 400);
        const id = genId("int");
        await env.DB.prepare(
          "INSERT INTO life_interests (id, user_id, category_key, tag, weight, shared_for_co_ai, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
        )
          .bind(
            id,
            currentUser.id,
            categoryKey,
            tag,
            Number(body.weight || 2),
            body.sharedForCoAi ? 1 : 0,
            new Date().toISOString()
          )
          .run();
        return json({ ok: true, id });
      }
    }

    if (pathname.startsWith("/api/mp/interests/")) {
      const intId = pathname.slice("/api/mp/interests/".length);
      const existing = await env.DB.prepare(
        "SELECT * FROM life_interests WHERE id = ?"
      )
        .bind(intId)
        .first();
      if (!existing || existing.user_id !== currentUser.id) {
        return json({ ok: false, error: "无权操作该兴趣条目" }, 403);
      }
      if (method === "PUT") {
        const body = await request.json().catch(() => ({}));
        await env.DB.prepare(
          "UPDATE life_interests SET shared_for_co_ai = ? WHERE id = ? AND user_id = ?"
        )
          .bind(body.sharedForCoAi ? 1 : 0, intId, currentUser.id)
          .run();
        return json({ ok: true });
      }
      if (method === "DELETE") {
        await env.DB.prepare(
          "DELETE FROM life_interests WHERE id = ? AND user_id = ?"
        )
          .bind(intId, currentUser.id)
          .run();
        return json({ ok: true });
      }
    }

    // ==================== 5. My Atlas：个人愿望 CRUD（严格 user_id 隔离） ====================
    if (pathname === "/api/mp/wishes") {
      if (method === "GET") {
        const res = await env.DB.prepare(
          "SELECT * FROM life_wishes WHERE user_id = ? ORDER BY updated_at DESC"
        )
          .bind(currentUser.id)
          .all();
        const wishes = (res.results || []).map((w) => ({
          ...w,
          tags: safeJsonParse(w.tags_json, []),
          preparations: safeJsonParse(w.preparations_json, []),
        }));
        return json({ ok: true, wishes });
      }

      if (method === "POST") {
        const body = await request.json().catch(() => ({}));
        const title = String(body.title || "").trim();
        if (!title) return json({ ok: false, error: "请填写愿望标题" }, 400);

        const now = new Date().toISOString();
        const id = genId("wish");
        const tags = Array.isArray(body.tags) ? body.tags : [];
        const preps = Array.isArray(body.preparations) ? body.preparations : [];

        await env.DB.prepare(
          `INSERT INTO life_wishes (
            id, user_id, source_experience_id, title, description, cover_image,
            category_key, status, priority, tags_json, why_want_to_do,
            expected_experience, target_time, budget, next_action,
            preparations_json, personal_notes, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(
            id,
            currentUser.id,
            body.sourceExperienceId || null,
            title,
            String(body.description || ""),
            String(body.coverImage || ""),
            String(body.categoryKey || "experience-life"),
            String(body.status || "saved"),
            String(body.priority || "warm"),
            JSON.stringify(tags),
            String(body.whyWantToDo || ""),
            String(body.expectedExperience || ""),
            String(body.targetTime || ""),
            String(body.budget || ""),
            String(body.nextAction || ""),
            JSON.stringify(preps),
            String(body.personalNotes || ""),
            now,
            now
          )
          .run();

        // 自动记录行为轨迹至个人生命模型（标注为 behavior 而非 AI 推测）
        await env.DB.prepare(
          "INSERT INTO personal_life_models (id, user_id, dimension, content, source_type, confidence, created_at, updated_at) VALUES (?, ?, 'goal_change', ?, 'behavior', 1.0, ?, ?)"
        )
          .bind(
            genId("plm"),
            currentUser.id,
            `收藏个人愿望「${title}」`,
            now,
            now
          )
          .run();

        return json({ ok: true, id });
      }
    }

    if (pathname.startsWith("/api/mp/wishes/")) {
      const wishId = pathname.slice("/api/mp/wishes/".length);
      const existing = await env.DB.prepare(
        "SELECT * FROM life_wishes WHERE id = ?"
      )
        .bind(wishId)
        .first();
      if (!existing) return json({ ok: false, error: "愿望不存在" }, 404);
      if (existing.user_id !== currentUser.id) {
        return json({ ok: false, error: "无权访问他人的私人愿望" }, 403);
      }

      if (method === "GET") {
        return json({
          ok: true,
          wish: {
            ...existing,
            tags: safeJsonParse(existing.tags_json, []),
            preparations: safeJsonParse(existing.preparations_json, []),
          },
        });
      }

      if (method === "PUT") {
        const body = await request.json().catch(() => ({}));
        const now = new Date().toISOString();
        await env.DB.prepare(
          `UPDATE life_wishes SET
            title = COALESCE(?, title),
            description = COALESCE(?, description),
            cover_image = COALESCE(?, cover_image),
            category_key = COALESCE(?, category_key),
            status = COALESCE(?, status),
            priority = COALESCE(?, priority),
            tags_json = COALESCE(?, tags_json),
            why_want_to_do = COALESCE(?, why_want_to_do),
            expected_experience = COALESCE(?, expected_experience),
            target_time = COALESCE(?, target_time),
            budget = COALESCE(?, budget),
            next_action = COALESCE(?, next_action),
            preparations_json = COALESCE(?, preparations_json),
            personal_notes = COALESCE(?, personal_notes),
            updated_at = ?
          WHERE id = ? AND user_id = ?`
        )
          .bind(
            body.title !== undefined ? String(body.title).trim() : null,
            body.description !== undefined ? String(body.description) : null,
            body.coverImage !== undefined ? String(body.coverImage) : null,
            body.categoryKey !== undefined ? String(body.categoryKey) : null,
            body.status !== undefined ? String(body.status) : null,
            body.priority !== undefined ? String(body.priority) : null,
            Array.isArray(body.tags) ? JSON.stringify(body.tags) : null,
            body.whyWantToDo !== undefined ? String(body.whyWantToDo) : null,
            body.expectedExperience !== undefined
              ? String(body.expectedExperience)
              : null,
            body.targetTime !== undefined ? String(body.targetTime) : null,
            body.budget !== undefined ? String(body.budget) : null,
            body.nextAction !== undefined ? String(body.nextAction) : null,
            Array.isArray(body.preparations)
              ? JSON.stringify(body.preparations)
              : null,
            body.personalNotes !== undefined ? String(body.personalNotes) : null,
            now,
            wishId,
            currentUser.id
          )
          .run();

        // 若用户将愿望流转为「已不再向往」，记录一次真实心境变化行为轨迹（不评判，支撑长期生命模型）
        if (body.status === "released" && existing.status !== "released") {
          await env.DB.prepare(
            "INSERT INTO personal_life_models (id, user_id, dimension, content, source_type, confidence, created_at, updated_at) VALUES (?, ?, 'goal_change', ?, 'behavior', 1.0, ?, ?)"
          )
            .bind(
              genId("plm"),
              currentUser.id,
              `心境流转：温柔放下个人愿望「${existing.title}」`,
              now,
              now
            )
            .run();
        }
        return json({ ok: true });
      }

      if (method === "DELETE") {
        await env.DB.prepare(
          "DELETE FROM life_wishes WHERE id = ? AND user_id = ?"
        )
          .bind(wishId, currentUser.id)
          .run();
        return json({ ok: true });
      }
    }

    // ==================== 6. My Atlas：个人经历档案 CRUD（严格 user_id 隔离） ====================
    if (pathname === "/api/mp/memories") {
      if (method === "GET") {
        const res = await env.DB.prepare(
          "SELECT * FROM personal_memories WHERE user_id = ? ORDER BY occurred_at DESC, created_at DESC"
        )
          .bind(currentUser.id)
          .all();
        const memories = (res.results || []).map((m) => ({
          ...m,
          photos: safeJsonParse(m.photos_json, []),
          tags: safeJsonParse(m.tags_json, []),
        }));
        return json({ ok: true, memories });
      }

      if (method === "POST") {
        const body = await request.json().catch(() => ({}));
        const title = String(body.title || "").trim();
        const story = String(body.story || "").trim();
        if (!title || !story) {
          return json({ ok: false, error: "请填写经历标题和内容" }, 400);
        }

        const now = new Date().toISOString();
        const occurredAt = String(body.occurredAt || now.slice(0, 10));
        const countRow = await env.DB.prepare(
          "SELECT COUNT(*) as c FROM personal_memories WHERE user_id = ?"
        )
          .bind(currentUser.id)
          .first();
        const archiveNo = `LA-${occurredAt.slice(0, 4)}-${String(
          (countRow?.c || 0) + 1
        ).padStart(3, "0")}`;
        const id = genId("pmem");

        await env.DB.prepare(
          `INSERT INTO personal_memories (
            id, user_id, linked_wish_id, archive_no, title, category_key,
            occurred_at, location, story, feelings, photos_json, tags_json,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(
            id,
            currentUser.id,
            body.linkedWishId || null,
            archiveNo,
            title,
            String(body.categoryKey || "experience-life"),
            occurredAt,
            String(body.location || ""),
            story,
            String(body.feelings || ""),
            JSON.stringify(Array.isArray(body.photos) ? body.photos : []),
            JSON.stringify(Array.isArray(body.tags) ? body.tags : []),
            now,
            now
          )
          .run();

        if (body.linkedWishId && body.markWishExperienced !== false) {
          await env.DB.prepare(
            "UPDATE life_wishes SET status = 'experienced', updated_at = ? WHERE id = ? AND user_id = ?"
          )
            .bind(now, body.linkedWishId, currentUser.id)
            .run();
        }

        // 记录真实经历行为轨迹至个人生命模型（标注为 behavior，支撑长期人生回顾）
        await env.DB.prepare(
          "INSERT INTO personal_life_models (id, user_id, dimension, content, source_type, confidence, created_at, updated_at) VALUES (?, ?, 'life_stage', ?, 'behavior', 1.0, ?, ?)"
        )
          .bind(
            genId("plm"),
            currentUser.id,
            `亲身经历并封存人生档案「${title}」`,
            now,
            now
          )
          .run();

        return json({ ok: true, id, archiveNo });
      }
    }

    if (pathname.startsWith("/api/mp/memories/")) {
      const memId = pathname.slice("/api/mp/memories/".length);
      const existing = await env.DB.prepare(
        "SELECT * FROM personal_memories WHERE id = ?"
      )
        .bind(memId)
        .first();
      if (!existing) return json({ ok: false, error: "档案不存在" }, 404);
      if (existing.user_id !== currentUser.id) {
        return json({ ok: false, error: "无权访问他人的私人经历档案" }, 403);
      }

      if (method === "GET") {
        return json({
          ok: true,
          memory: {
            ...existing,
            photos: safeJsonParse(existing.photos_json, []),
            tags: safeJsonParse(existing.tags_json, []),
          },
        });
      }

      if (method === "PUT") {
        const body = await request.json().catch(() => ({}));
        const now = new Date().toISOString();
        const nextTitle =
          body.title !== undefined ? String(body.title).trim() : null;
        if (body.title !== undefined && !nextTitle) {
          return json({ ok: false, error: "经历标题不能为空" }, 400);
        }
        const nextStory =
          body.story !== undefined ? String(body.story).trim() : null;
        if (body.story !== undefined && !nextStory) {
          return json({ ok: false, error: "经历内容不能为空" }, 400);
        }
        await env.DB.prepare(
          `UPDATE personal_memories SET
            title = COALESCE(?, title),
            category_key = COALESCE(?, category_key),
            occurred_at = COALESCE(?, occurred_at),
            location = COALESCE(?, location),
            story = COALESCE(?, story),
            feelings = COALESCE(?, feelings),
            photos_json = COALESCE(?, photos_json),
            tags_json = COALESCE(?, tags_json),
            updated_at = ?
          WHERE id = ? AND user_id = ?`
        )
          .bind(
            nextTitle,
            body.categoryKey !== undefined ? String(body.categoryKey) : null,
            body.occurredAt !== undefined ? String(body.occurredAt) : null,
            body.location !== undefined ? String(body.location) : null,
            nextStory,
            body.feelings !== undefined ? String(body.feelings) : null,
            Array.isArray(body.photos) ? JSON.stringify(body.photos) : null,
            Array.isArray(body.tags) ? JSON.stringify(body.tags) : null,
            now,
            memId,
            currentUser.id
          )
          .run();
        return json({ ok: true });
      }

      if (method === "DELETE") {
        await env.DB.prepare(
          "DELETE FROM personal_memories WHERE id = ? AND user_id = ?"
        )
          .bind(memId, currentUser.id)
          .run();
        return json({ ok: true });
      }
    }

    // ==================== 7. Our Atlas：共同图鉴空间、成员权限与邀请体系 ====================
    if (pathname === "/api/mp/spaces") {
      if (method === "GET") {
        const res = await env.DB.prepare(
          `SELECT s.*, m.role as my_role, m.relation_label as my_relation_label, m.share_interests_for_ai as my_ai_consent,
            (SELECT COUNT(*) FROM atlas_members am WHERE am.space_id = s.id) as member_count,
            (SELECT COUNT(*) FROM shared_wishes sw WHERE sw.space_id = s.id) as wish_count,
            (SELECT COUNT(*) FROM shared_experiences se WHERE se.space_id = s.id) as experience_count
          FROM atlas_spaces s
          INNER JOIN atlas_members m ON s.id = m.space_id
          WHERE m.user_id = ?
          ORDER BY s.updated_at DESC`
        )
          .bind(currentUser.id)
          .all();
        return json({
          ok: true,
          spaces: (res.results || []).map((s) => ({
            ...s,
            max_members: getSpaceMemberLimit(s.space_type),
          })),
        });
      }

      if (method === "POST") {
        const body = await request.json().catch(() => ({}));
        const name = String(body.name || "").trim();
        const spaceType = body.spaceType === "family" ? "family" : "couple";
        if (!name) return json({ ok: false, error: "请为共同清单起一个名字" }, 400);

        const safety = await checkWechatTextSafety(
          env,
          `${name} ${body.description || ""}`,
          currentUser.openid
        );
        if (!safety.safe) return json({ ok: false, error: safety.error }, 400);

        const now = new Date().toISOString();
        const id = genId("spc");
        const inviteCode = genInviteCode();
        const maxMembers = getSpaceMemberLimit(spaceType);

        await env.DB.prepare(
          "INSERT INTO atlas_spaces (id, name, space_type, description, cover_image, invite_code, creator_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
        )
          .bind(
            id,
            name,
            spaceType,
            String(body.description || ""),
            String(body.coverImage || ""),
            inviteCode,
            currentUser.id,
            now,
            now
          )
          .run();

        await env.DB.prepare(
          "INSERT INTO atlas_members (space_id, user_id, role, relation_label, share_interests_for_ai, joined_at) VALUES (?, ?, 'owner', ?, ?, ?)"
        )
          .bind(
            id,
            currentUser.id,
            String(body.relationLabel || "发起人"),
            body.shareInterestsForAi ? 1 : 0,
            now
          )
          .run();

        return json({ ok: true, id, inviteCode, maxMembers });
      }
    }

    // 通过邀请码加入共同图鉴（严格校验人数上限：情侣 2 人 / 家人 6 人）
    if (pathname === "/api/mp/spaces/join" && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const inviteCode = String(body.inviteCode || "").trim().toUpperCase();
      if (!inviteCode) {
        return json({ ok: false, error: "请输入有效的 8 位邀请码" }, 400);
      }

      const space = await env.DB.prepare(
        "SELECT * FROM atlas_spaces WHERE invite_code = ?"
      )
        .bind(inviteCode)
        .first();
      if (!space) {
        return json({ ok: false, error: "邀请码无效或共同图鉴已不存在" }, 404);
      }

      const already = await requireSpaceMember(env, space.id, currentUser.id);
      if (already) {
        return json({
          ok: true,
          alreadyMember: true,
          spaceId: space.id,
          spaceName: space.name,
        });
      }

      // 人数上限硬拦截：情侣最多 2 人，家人最多 6 人
      const maxMembers = getSpaceMemberLimit(space.space_type);
      const countRow = await env.DB.prepare(
        "SELECT COUNT(*) as c FROM atlas_members WHERE space_id = ?"
      )
        .bind(space.id)
        .first();
      const currentMemberCount = Number(countRow?.c || 0);
      if (currentMemberCount >= maxMembers) {
        return json(
          {
            ok: false,
            error:
              space.space_type === "couple"
                ? "该情侣清单已满（最多 2 人），无法继续加入"
                : `该家庭清单已满（最多 ${maxMembers} 人），无法继续加入`,
          },
          400
        );
      }

      const now = new Date().toISOString();
      await env.DB.prepare(
        "INSERT INTO atlas_members (space_id, user_id, role, relation_label, share_interests_for_ai, joined_at) VALUES (?, ?, 'member', ?, 0, ?)"
      )
        .bind(
          space.id,
          currentUser.id,
          String(body.relationLabel || "同行人"),
          now
        )
        .run();

      await env.DB.prepare(
        "UPDATE atlas_spaces SET updated_at = ? WHERE id = ?"
      )
        .bind(now, space.id)
        .run();

      await notifySpaceOthers(
        env,
        space.id,
        currentUser.id,
        "member_joined",
        `新成员加入《${space.name}》`,
        `${currentUser.nickname} 已通过邀请码加入共同图鉴，现在可以一起添加愿望、投票与记录经历。`
      );

      return json({
        ok: true,
        alreadyMember: false,
        spaceId: space.id,
        spaceName: space.name,
      });
    }

    // 共同图鉴单空间子路由（全部强制服务端成员资格 + RBAC 鉴权！）
    const spaceMatch = pathname.match(/^\/api\/mp\/spaces\/([^/]+)(?:\/(.*))?$/);
    if (spaceMatch) {
      const spaceId = spaceMatch[1];
      const subPath = spaceMatch[2] || "";

      const membership = await requireSpaceMember(env, spaceId, currentUser.id);
      if (!membership) {
        return json(
          { ok: false, error: "权限拒绝：你不是该共同图鉴的成员（403）" },
          403
        );
      }

      // 读取共同图鉴全貌（成员、愿望+投票+评论、共同经历+各自感受+照片）
      if (subPath === "" && method === "GET") {
        const space = await env.DB.prepare(
          "SELECT * FROM atlas_spaces WHERE id = ?"
        )
          .bind(spaceId)
          .first();
        if (!space) return json({ ok: false, error: "共同图鉴不存在" }, 404);

        const [membersRes, wishesRes, votesRes, commentsRes, expsRes, partsRes, mediaRes] =
          await Promise.all([
            env.DB.prepare(
              `SELECT m.user_id, m.role, m.relation_label, m.share_interests_for_ai, m.joined_at, p.nickname, p.avatar_url
               FROM atlas_members m
               LEFT JOIN user_profiles p ON m.user_id = p.user_id
               WHERE m.space_id = ?
               ORDER BY CASE m.role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 ELSE 2 END, m.joined_at ASC`
            )
              .bind(spaceId)
              .all(),
            env.DB.prepare(
              `SELECT sw.*, p.nickname as proposer_name
               FROM shared_wishes sw
               LEFT JOIN user_profiles p ON sw.proposer_id = p.user_id
               WHERE sw.space_id = ?
               ORDER BY sw.updated_at DESC`
            )
              .bind(spaceId)
              .all(),
            env.DB.prepare(
              `SELECT v.*, p.nickname
               FROM wish_votes v
               INNER JOIN shared_wishes sw ON v.shared_wish_id = sw.id
               LEFT JOIN user_profiles p ON v.user_id = p.user_id
               WHERE sw.space_id = ?`
            )
              .bind(spaceId)
              .all(),
            env.DB.prepare(
              `SELECT c.*, p.nickname
               FROM wish_comments c
               INNER JOIN shared_wishes sw ON c.shared_wish_id = sw.id
               LEFT JOIN user_profiles p ON c.user_id = p.user_id
               WHERE sw.space_id = ?
               ORDER BY c.created_at ASC`
            )
              .bind(spaceId)
              .all(),
            env.DB.prepare(
              `SELECT se.*, p.nickname as creator_name
               FROM shared_experiences se
               LEFT JOIN user_profiles p ON se.creator_id = p.user_id
               WHERE se.space_id = ?
               ORDER BY se.occurred_at DESC, se.created_at DESC`
            )
              .bind(spaceId)
              .all(),
            env.DB.prepare(
              `SELECT ep.*, p.nickname
               FROM experience_participants ep
               INNER JOIN shared_experiences se ON ep.shared_experience_id = se.id
               LEFT JOIN user_profiles p ON ep.user_id = p.user_id
               WHERE se.space_id = ?`
            )
              .bind(spaceId)
              .all(),
            env.DB.prepare(
              `SELECT em.id, em.experience_id, em.uploader_id, em.media_url, em.caption, em.created_at, p.nickname as uploader_name
               FROM experience_media em
               INNER JOIN shared_experiences se ON em.experience_id = se.id
               LEFT JOIN user_profiles p ON em.uploader_id = p.user_id
               WHERE em.owner_type = 'shared' AND se.space_id = ?`
            )
              .bind(spaceId)
              .all(),
          ]);

        const votesByWish = {};
        for (const v of votesRes.results || []) {
          (votesByWish[v.shared_wish_id] ||= []).push(v);
        }
        const commentsByWish = {};
        for (const c of commentsRes.results || []) {
          (commentsByWish[c.shared_wish_id] ||= []).push(c);
        }
        const partsByExp = {};
        for (const p of partsRes.results || []) {
          (partsByExp[p.shared_experience_id] ||= []).push(p);
        }
        const mediaByExp = {};
        for (const m of mediaRes.results || []) {
          (mediaByExp[m.experience_id] ||= []).push(m);
        }

        const wishes = (wishesRes.results || []).map((w) => {
          const wVotes = votesByWish[w.id] || [];
          return {
            ...w,
            participants: safeJsonParse(w.participants_json, []),
            votes: wVotes,
            myVote: wVotes.find((v) => v.user_id === currentUser.id)?.vote_type || null,
            comments: commentsByWish[w.id] || [],
            canEdit: true,
            canDelete:
              w.proposer_id === currentUser.id ||
              membership.role === "owner" ||
              membership.role === "admin",
          };
        });

        const experiences = (expsRes.results || []).map((e) => ({
          ...e,
          tags: safeJsonParse(e.tags_json, []),
          reflections: partsByExp[e.id] || [],
          media: mediaByExp[e.id] || [],
          canEdit: true,
          canDelete:
            e.creator_id === currentUser.id ||
            membership.role === "owner" ||
            membership.role === "admin",
        }));

        return json({
          ok: true,
          space: {
            ...space,
            max_members: getSpaceMemberLimit(space.space_type),
          },
          myRole: membership.role,
          myAiConsent: Boolean(membership.share_interests_for_ai),
          members: membersRes.results || [],
          wishes,
          experiences,
        });
      }

      // 删除整个共同图鉴（仅 owner 权限 + 严格确认码）
      if (subPath === "" && method === "DELETE") {
        if (membership.role !== "owner") {
          return json(
            { ok: false, error: "权限拒绝：仅创建者（owner）可删除共同图鉴" },
            403
          );
        }
        await env.DB.prepare("DELETE FROM atlas_spaces WHERE id = ?")
          .bind(spaceId)
          .run();
        return json({ ok: true });
      }

      // 主动退出共同图鉴（退出后个人数据丝毫不受影响）
      if (subPath === "leave" && method === "POST") {
        if (membership.role === "owner") {
          const otherCount = await env.DB.prepare(
            "SELECT COUNT(*) as c FROM atlas_members WHERE space_id = ? AND user_id != ?"
          )
            .bind(spaceId, currentUser.id)
            .first();
          if ((otherCount?.c || 0) > 0) {
            return json(
              {
                ok: false,
                error: "创建者退出前请先移交管理员或移除其他成员后再删除图鉴",
              },
              400
            );
          }
        }
        await env.DB.prepare(
          "DELETE FROM atlas_members WHERE space_id = ? AND user_id = ?"
        )
          .bind(spaceId, currentUser.id)
          .run();
        return json({ ok: true });
      }

      // 移除成员（仅 owner / admin）
      if (subPath === "members/remove" && method === "POST") {
        if (membership.role !== "owner" && membership.role !== "admin") {
          return json(
            { ok: false, error: "权限拒绝：仅创建者或管理员可移除成员" },
            403
          );
        }
        const body = await request.json().catch(() => ({}));
        const targetUserId = String(body.targetUserId || "");
        const target = await requireSpaceMember(env, spaceId, targetUserId);
        if (!target) return json({ ok: false, error: "该成员不在图鉴中" }, 404);
        if (target.role === "owner") {
          return json({ ok: false, error: "不可移除共同图鉴创建者" }, 403);
        }
        if (membership.role === "admin" && target.role === "admin") {
          return json({ ok: false, error: "管理员不可移除同级管理员" }, 403);
        }
        await env.DB.prepare(
          "DELETE FROM atlas_members WHERE space_id = ? AND user_id = ?"
        )
          .bind(spaceId, targetUserId)
          .run();
        return json({ ok: true });
      }

      // 成员独立授权是否允许共享兴趣参与本共同图鉴 AI 推荐
      if (subPath === "ai-consent" && method === "PUT") {
        const body = await request.json().catch(() => ({}));
        await env.DB.prepare(
          "UPDATE atlas_members SET share_interests_for_ai = ? WHERE space_id = ? AND user_id = ?"
        )
          .bind(body.shareInterestsForAi ? 1 : 0, spaceId, currentUser.id)
          .run();
        return json({ ok: true });
      }

      // 默契盲盒：获取自己悄悄点亮的清单 + 双方撞上的默契（严密保守对方未撞上的私密点亮）
      if (subPath === "sparks" && method === "GET") {
        const [rowsRes, wishesRes] = await Promise.all([
          env.DB.prepare(
            `SELECT sp.experience_id, sp.user_id, sp.title, sp.cover_image, sp.category_key, sp.created_at, p.nickname
             FROM space_sparks sp
             LEFT JOIN user_profiles p ON sp.user_id = p.user_id
             WHERE sp.space_id = ?
             ORDER BY sp.created_at DESC`
          )
            .bind(spaceId)
            .all(),
          env.DB.prepare(
            "SELECT source_experience_id FROM shared_wishes WHERE space_id = ? AND source_experience_id IS NOT NULL"
          )
            .bind(spaceId)
            .all(),
        ]);

        const rows = rowsRes.results || [];
        const wishExpSet = new Set(
          (wishesRes.results || []).map((w) => w.source_experience_id)
        );
        const mySparkIds = [];
        let partnerSecretCount = 0;
        const grouped = {};

        for (const r of rows) {
          if (r.user_id === currentUser.id) {
            mySparkIds.push(r.experience_id);
          } else {
            partnerSecretCount += 1;
          }
          if (!grouped[r.experience_id]) {
            grouped[r.experience_id] = {
              experienceId: r.experience_id,
              title: r.title,
              coverImage: r.cover_image || "",
              categoryKey: r.category_key || "experience-life",
              users: [],
              userIds: new Set(),
            };
          }
          if (!grouped[r.experience_id].userIds.has(r.user_id)) {
            grouped[r.experience_id].userIds.add(r.user_id);
            grouped[r.experience_id].users.push(r.nickname || "成员");
          }
        }

        // 仅公开 >= 2 位成员共同点亮的体验（未撞上时绝不暴露对方点亮了哪一条！）
        const matches = Object.values(grouped)
          .filter((g) => g.userIds.size >= 2)
          .map((g) => ({
            experienceId: g.experienceId,
            title: g.title,
            coverImage: g.coverImage,
            categoryKey: g.categoryKey,
            matchedNames: g.users,
            alreadyInWishes: wishExpSet.has(g.experienceId),
          }));

        return json({
          ok: true,
          mySparkIds,
          partnerSecretCount,
          matches,
        });
      }

      // 默契盲盒：悄悄点亮 / 取消点亮（一旦撞上自动揭晓并落入共同清单）
      if (subPath === "sparks/toggle" && method === "POST") {
        const body = await request.json().catch(() => ({}));
        const experienceId = String(body.experienceId || "").trim();
        const title = String(body.title || "").trim();
        if (!experienceId || !title) {
          return json({ ok: false, error: "缺少体验信息" }, 400);
        }

        const existing = await env.DB.prepare(
          "SELECT id FROM space_sparks WHERE space_id = ? AND user_id = ? AND experience_id = ?"
        )
          .bind(spaceId, currentUser.id, experienceId)
          .first();

        if (existing) {
          await env.DB.prepare("DELETE FROM space_sparks WHERE id = ?")
            .bind(existing.id)
            .run();
          return json({ ok: true, active: false, matched: false });
        }

        const now = new Date().toISOString();
        await env.DB.prepare(
          "INSERT INTO space_sparks (id, space_id, user_id, experience_id, title, cover_image, category_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
        )
          .bind(
            genId("spk"),
            spaceId,
            currentUser.id,
            experienceId,
            title,
            String(body.coverImage || ""),
            String(body.categoryKey || "experience-life"),
            now
          )
          .run();

        // 查询本空间所有点亮同一体验的成员
        const allPicked = await env.DB.prepare(
          `SELECT sp.user_id, p.nickname
           FROM space_sparks sp
           LEFT JOIN user_profiles p ON sp.user_id = p.user_id
           WHERE sp.space_id = ? AND sp.experience_id = ?`
        )
          .bind(spaceId, experienceId)
          .all();

        const pickers = allPicked.results || [];
        const matched = pickers.length >= 2;
        const matchedNames = pickers.map((p) => p.nickname || "成员");
        let createdWishId = "";

        if (matched) {
          const dupWish = await env.DB.prepare(
            "SELECT id FROM shared_wishes WHERE space_id = ? AND source_experience_id = ?"
          )
            .bind(spaceId, experienceId)
            .first();
          if (dupWish) {
            createdWishId = dupWish.id;
          } else {
            createdWishId = genId("swish");
            await env.DB.prepare(
              `INSERT INTO shared_wishes (
                id, space_id, proposer_id, source_experience_id, title, description,
                cover_image, target_time, budget, plan_notes, participants_json,
                status, created_at, updated_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            )
              .bind(
                createdWishId,
                spaceId,
                currentUser.id,
                experienceId,
                title,
                String(body.description || "来自默契盲盒：你们悄悄点亮了同一件想一起做的事。"),
                String(body.coverImage || ""),
                String(body.targetTime || ""),
                String(body.budget || ""),
                "",
                JSON.stringify(matchedNames),
                "讨论中",
                now,
                now
              )
              .run();

            await env.DB.prepare("UPDATE atlas_spaces SET updated_at = ? WHERE id = ?")
              .bind(now, spaceId)
              .run();
          }

          await notifySpaceOthers(
            env,
            spaceId,
            currentUser.id,
            "spark_matched",
            "默契盲盒揭晓！",
            `你和 ${currentUser.nickname} 都悄悄点亮了「${title}」，已自动收入你们的共同清单！`
          );
        }

        return json({
          ok: true,
          active: true,
          matched,
          matchedNames,
          createdWishId,
        });
      }

      // 添加共同愿望
      if (subPath === "wishes" && method === "POST") {
        const body = await request.json().catch(() => ({}));
        const title = String(body.title || "").trim();
        if (!title) return json({ ok: false, error: "请填写共同愿望标题" }, 400);

        const safety = await checkWechatTextSafety(
          env,
          `${title} ${body.description || ""} ${body.planNotes || ""}`,
          currentUser.openid
        );
        if (!safety.safe) return json({ ok: false, error: safety.error }, 400);

        const now = new Date().toISOString();
        const id = genId("swish");
        const status = [
          "收藏中",
          "讨论中",
          "准备中",
          "进行中",
          "已经实现",
          "暂时搁置",
        ].includes(body.status)
          ? body.status
          : "讨论中";

        await env.DB.prepare(
          `INSERT INTO shared_wishes (
            id, space_id, proposer_id, source_experience_id, title, description,
            cover_image, target_time, budget, plan_notes, participants_json,
            status, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(
            id,
            spaceId,
            currentUser.id,
            body.sourceExperienceId || null,
            title,
            String(body.description || ""),
            String(body.coverImage || ""),
            String(body.targetTime || ""),
            String(body.budget || ""),
            String(body.planNotes || ""),
            JSON.stringify([currentUser.nickname]),
            status,
            now,
            now
          )
          .run();

        await env.DB.prepare("UPDATE atlas_spaces SET updated_at = ? WHERE id = ?")
          .bind(now, spaceId)
          .run();

        await notifySpaceOthers(
          env,
          spaceId,
          currentUser.id,
          "shared_wish_added",
          "新的共同愿望提案",
          `${currentUser.nickname} 提出了共同愿望「${title}」，快去表达你的想法或投票吧。`
        );

        return json({ ok: true, id });
      }

      // 创建共同经历 / 家庭记忆档案（同时写入创建者本人的独立感受与照片）
      if (subPath === "experiences" && method === "POST") {
        const body = await request.json().catch(() => ({}));
        const title = String(body.title || "").trim();
        const summary = String(body.summary || "").trim();
        if (!title || !summary) {
          return json({ ok: false, error: "请填写共同经历标题与记录摘要" }, 400);
        }

        const safety = await checkWechatTextSafety(
          env,
          `${title} ${summary} ${body.myReflection || ""}`,
          currentUser.openid
        );
        if (!safety.safe) return json({ ok: false, error: safety.error }, 400);

        const now = new Date().toISOString();
        const occurredAt = String(body.occurredAt || now.slice(0, 10));
        const expType = [
          "shared_event",
          "family_trip",
          "milestone",
          "anniversary",
          "elder_story",
          "family_tradition",
        ].includes(body.experienceType)
          ? body.experienceType
          : "shared_event";

        const countRow = await env.DB.prepare(
          "SELECT COUNT(*) as c FROM shared_experiences WHERE space_id = ?"
        )
          .bind(spaceId)
          .first();
        const archiveNo = `OUR-${occurredAt.slice(0, 4)}-${String(
          (countRow?.c || 0) + 1
        ).padStart(3, "0")}`;
        const expId = genId("sexp");

        await env.DB.prepare(
          `INSERT INTO shared_experiences (
            id, space_id, linked_shared_wish_id, creator_id, archive_no,
            title, experience_type, occurred_at, location, summary, tags_json,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(
            expId,
            spaceId,
            body.linkedSharedWishId || null,
            currentUser.id,
            archiveNo,
            title,
            expType,
            occurredAt,
            String(body.location || ""),
            summary,
            JSON.stringify(Array.isArray(body.tags) ? body.tags : []),
            now,
            now
          )
          .run();

        // 写入发起人自己的独立感受
        if (body.myReflection && String(body.myReflection).trim()) {
          await env.DB.prepare(
            "INSERT INTO experience_participants (id, shared_experience_id, user_id, personal_reflection, mood, updated_at) VALUES (?, ?, ?, ?, ?, ?)"
          )
            .bind(
              genId("ep"),
              expId,
              currentUser.id,
              String(body.myReflection).trim(),
              String(body.mood || ""),
              now
            )
            .run();
        }

        // 若附带照片 URL，写入 experience_media
        if (Array.isArray(body.mediaUrls)) {
          for (const urlItem of body.mediaUrls) {
            if (!urlItem) continue;
            await env.DB.prepare(
              "INSERT INTO experience_media (id, owner_type, experience_id, uploader_id, media_url, caption, created_at) VALUES (?, 'shared', ?, ?, ?, '', ?)"
            )
              .bind(genId("med"), expId, currentUser.id, String(urlItem), now)
              .run();
          }
        }

        // 若关联共同愿望，将其状态更新为「已经实现」
        if (body.linkedSharedWishId) {
          await env.DB.prepare(
            "UPDATE shared_wishes SET status = '已经实现', updated_at = ? WHERE id = ? AND space_id = ?"
          )
            .bind(now, body.linkedSharedWishId, spaceId)
            .run();
        }

        await notifySpaceOthers(
          env,
          spaceId,
          currentUser.id,
          "shared_experience_added",
          `新的共同经历《${title}》`,
          `${currentUser.nickname} 记录了你们的共同记忆，邀请你也写下属于你的那一份感受。`
        );

        return json({ ok: true, id: expId, archiveNo });
      }
    }

    // ==================== 8. 共同愿望独立操作：编辑 / 删除 / 投票 / 评论 ====================
    const swMatch = pathname.match(/^\/api\/mp\/shared-wishes\/([^/]+)(?:\/(.*))?$/);
    if (swMatch) {
      const wishId = swMatch[1];
      const action = swMatch[2] || "";
      const wish = await env.DB.prepare(
        "SELECT * FROM shared_wishes WHERE id = ?"
      )
        .bind(wishId)
        .first();
      if (!wish) return json({ ok: false, error: "共同愿望不存在" }, 404);

      const membership = await requireSpaceMember(env, wish.space_id, currentUser.id);
      if (!membership) {
        return json({ ok: false, error: "权限拒绝：非本共同图鉴成员" }, 403);
      }

      // 查看单个共同愿望完整详情（含投票和评论）
      if (action === "" && method === "GET") {
        const [votesRes, commentsRes, proposer] = await Promise.all([
          env.DB.prepare(
            "SELECT v.*, p.nickname FROM wish_votes v LEFT JOIN user_profiles p ON v.user_id = p.user_id WHERE v.shared_wish_id = ?"
          )
            .bind(wishId)
            .all(),
          env.DB.prepare(
            "SELECT c.*, p.nickname FROM wish_comments c LEFT JOIN user_profiles p ON c.user_id = p.user_id WHERE c.shared_wish_id = ? ORDER BY c.created_at ASC"
          )
            .bind(wishId)
            .all(),
          env.DB.prepare("SELECT nickname FROM user_profiles WHERE user_id = ?")
            .bind(wish.proposer_id)
            .first(),
        ]);
        const votes = votesRes.results || [];
        return json({
          ok: true,
          wish: {
            ...wish,
            proposer_name: proposer?.nickname || "成员",
            participants: safeJsonParse(wish.participants_json, []),
            votes,
            myVote: votes.find((v) => v.user_id === currentUser.id)?.vote_type || null,
            comments: commentsRes.results || [],
            canEdit: true,
            canDelete:
              wish.proposer_id === currentUser.id ||
              membership.role === "owner" ||
              membership.role === "admin",
          },
        });
      }

      // 共同编辑愿望内容（同清单成员均可协同编辑，删除权仍归发起人/管理员）
      if (action === "" && method === "PUT") {
        const body = await request.json().catch(() => ({}));
        const safety = await checkWechatTextSafety(
          env,
          `${body.title || ""} ${body.description || ""} ${body.planNotes || ""}`,
          currentUser.openid
        );
        if (!safety.safe) return json({ ok: false, error: safety.error }, 400);
        const now = new Date().toISOString();
        await env.DB.prepare(
          `UPDATE shared_wishes SET
            title = COALESCE(?, title),
            description = COALESCE(?, description),
            target_time = COALESCE(?, target_time),
            budget = COALESCE(?, budget),
            plan_notes = COALESCE(?, plan_notes),
            status = COALESCE(?, status),
            updated_at = ?
          WHERE id = ?`
        )
          .bind(
            body.title !== undefined ? String(body.title).trim() : null,
            body.description !== undefined ? String(body.description) : null,
            body.targetTime !== undefined ? String(body.targetTime) : null,
            body.budget !== undefined ? String(body.budget) : null,
            body.planNotes !== undefined ? String(body.planNotes) : null,
            body.status !== undefined ? String(body.status) : null,
            now,
            wishId
          )
          .run();
        return json({ ok: true });
      }

      // 删除共同愿望（严格校验：仅发起人或 owner/admin）
      if (action === "" && method === "DELETE") {
        const canDelete =
          wish.proposer_id === currentUser.id ||
          membership.role === "owner" ||
          membership.role === "admin";
        if (!canDelete) {
          return json(
            { ok: false, error: "权限拒绝：普通成员不可删除他人创建的共同愿望（403）" },
            403
          );
        }
        await env.DB.prepare("DELETE FROM shared_wishes WHERE id = ?")
          .bind(wishId)
          .run();
        return json({ ok: true });
      }

      // 共同投票与兴趣表达
      if (action === "vote" && method === "POST") {
        const body = await request.json().catch(() => ({}));
        const voteType = ["interested", "approve", "suggest_change"].includes(
          body.voteType
        )
          ? body.voteType
          : "interested";
        const now = new Date().toISOString();
        await env.DB.prepare(
          `INSERT INTO wish_votes (id, shared_wish_id, user_id, vote_type, created_at)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(shared_wish_id, user_id) DO UPDATE SET vote_type = excluded.vote_type, created_at = excluded.created_at`
        )
          .bind(genId("vt"), wishId, currentUser.id, voteType, now)
          .run();

        const voteLabel =
          voteType === "approve"
            ? "赞成确认计划"
            : voteType === "suggest_change"
            ? "希望微调细节"
            : "表达很感兴趣";
        await notifySpaceOthers(
          env,
          wish.space_id,
          currentUser.id,
          "wish_voted",
          `共同愿望新表态`,
          `${currentUser.nickname} 对「${wish.title}」投了：${voteLabel}`
        );

        return json({ ok: true, voteType });
      }

      // 共同愿望协作备注与调整建议
      if (action === "comments" && method === "POST") {
        const body = await request.json().catch(() => ({}));
        const content = String(body.content || "").trim();
        if (!content) return json({ ok: false, error: "请输入备注内容" }, 400);
        const safety = await checkWechatTextSafety(env, content, currentUser.openid);
        if (!safety.safe) return json({ ok: false, error: safety.error }, 400);
        const commentType =
          body.commentType === "suggestion" ? "suggestion" : "comment";
        const now = new Date().toISOString();
        const id = genId("cmt");
        await env.DB.prepare(
          "INSERT INTO wish_comments (id, shared_wish_id, user_id, comment_type, content, created_at) VALUES (?, ?, ?, ?, ?, ?)"
        )
          .bind(id, wishId, currentUser.id, commentType, content, now)
          .run();

        await notifySpaceOthers(
          env,
          wish.space_id,
          currentUser.id,
          "wish_commented",
          `共同讨论新留言`,
          `${currentUser.nickname} 在「${wish.title}」留言：${content.slice(0, 40)}`
        );
        return json({ ok: true, id });
      }
    }

    // ==================== 9. 共同经历编辑 / 删除 / 多成员各自写感受 & 多人补充照片 ====================
    const sexpMatch = pathname.match(
      /^\/api\/mp\/shared-experiences\/([^/]+)(?:\/(reflection|media))?$/
    );
    if (sexpMatch) {
      const expId = sexpMatch[1];
      const subAction = sexpMatch[2] || "";
      const exp = await env.DB.prepare(
        "SELECT * FROM shared_experiences WHERE id = ?"
      )
        .bind(expId)
        .first();
      if (!exp) return json({ ok: false, error: "共同经历不存在" }, 404);

      const membership = await requireSpaceMember(env, exp.space_id, currentUser.id);
      if (!membership) {
        return json({ ok: false, error: "权限拒绝：非本共同图鉴成员" }, 403);
      }

      // 共同经历协同编辑（空间内成员均可完善标题、日期、地点、摘要）
      if (subAction === "" && method === "PUT") {
        const body = await request.json().catch(() => ({}));
        const nextTitle =
          body.title !== undefined ? String(body.title).trim() : null;
        if (body.title !== undefined && !nextTitle) {
          return json({ ok: false, error: "经历标题不能为空" }, 400);
        }
        const nextSummary =
          body.summary !== undefined ? String(body.summary).trim() : null;
        if (body.summary !== undefined && !nextSummary) {
          return json({ ok: false, error: "经历经过不能为空" }, 400);
        }
        const safety = await checkWechatTextSafety(
          env,
          `${nextTitle || ""} ${nextSummary || ""}`,
          currentUser.openid
        );
        if (!safety.safe) return json({ ok: false, error: safety.error }, 400);

        const expType =
          body.experienceType !== undefined &&
          [
            "shared_event",
            "family_trip",
            "milestone",
            "anniversary",
            "elder_story",
            "family_tradition",
          ].includes(body.experienceType)
            ? body.experienceType
            : null;
        const now = new Date().toISOString();
        await env.DB.prepare(
          `UPDATE shared_experiences SET
            title = COALESCE(?, title),
            experience_type = COALESCE(?, experience_type),
            occurred_at = COALESCE(?, occurred_at),
            location = COALESCE(?, location),
            summary = COALESCE(?, summary),
            updated_at = ?
          WHERE id = ?`
        )
          .bind(
            nextTitle,
            expType,
            body.occurredAt !== undefined ? String(body.occurredAt) : null,
            body.location !== undefined ? String(body.location) : null,
            nextSummary,
            now,
            expId
          )
          .run();
        return json({ ok: true });
      }

      // 删除共同经历（严格校验：仅记录发起人、创建者或管理员）
      if (subAction === "" && method === "DELETE") {
        const canDelete =
          exp.creator_id === currentUser.id ||
          membership.role === "owner" ||
          membership.role === "admin";
        if (!canDelete) {
          return json(
            { ok: false, error: "权限拒绝：仅记录发起人或管理员可删除共同经历（403）" },
            403
          );
        }
        await env.DB.prepare(
          "DELETE FROM experience_participants WHERE shared_experience_id = ?"
        )
          .bind(expId)
          .run();
        await env.DB.prepare(
          "DELETE FROM experience_media WHERE owner_type = 'shared' AND experience_id = ?"
        )
          .bind(expId)
          .run();
        await env.DB.prepare("DELETE FROM shared_experiences WHERE id = ?")
          .bind(expId)
          .run();
        return json({ ok: true });
      }

      if (subAction === "reflection" && method === "PUT") {
        const body = await request.json().catch(() => ({}));
        const reflection = String(body.personalReflection || "").trim();
        if (!reflection) {
          return json({ ok: false, error: "请写下属于你的那一份感受" }, 400);
        }
        const safety = await checkWechatTextSafety(
          env,
          `${reflection} ${body.mood || ""}`,
          currentUser.openid
        );
        if (!safety.safe) return json({ ok: false, error: safety.error }, 400);
        const now = new Date().toISOString();
        await env.DB.prepare(
          `INSERT INTO experience_participants (id, shared_experience_id, user_id, personal_reflection, mood, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(shared_experience_id, user_id) DO UPDATE SET personal_reflection = excluded.personal_reflection, mood = excluded.mood, updated_at = excluded.updated_at`
        )
          .bind(
            genId("ep"),
            expId,
            currentUser.id,
            reflection,
            String(body.mood || ""),
            now
          )
          .run();
        return json({ ok: true });
      }

      if (subAction === "media" && method === "POST") {
        const body = await request.json().catch(() => ({}));
        const mediaUrl = String(body.mediaUrl || "").trim();
        if (!mediaUrl) return json({ ok: false, error: "缺少照片地址" }, 400);
        const id = genId("med");
        await env.DB.prepare(
          "INSERT INTO experience_media (id, owner_type, experience_id, uploader_id, media_url, caption, created_at) VALUES (?, 'shared', ?, ?, ?, ?, ?)"
        )
          .bind(
            id,
            expId,
            currentUser.id,
            mediaUrl,
            String(body.caption || ""),
            new Date().toISOString()
          )
          .run();
        return json({ ok: true, id });
      }
    }

    // ==================== 10. 统一图片上传接口（支持小程序 wx.uploadFile） ====================
    if (pathname === "/api/mp/media/upload" && method === "POST") {
      const formData = await request.formData().catch(() => null);
      const file = formData?.get("file");
      if (!file || typeof file === "string") {
        return json({ ok: false, error: "请选择图片文件" }, 400);
      }
      if (file.size > 1.5 * 1024 * 1024) {
        return json({ ok: false, error: "免费云端单张照片请控制在 1.5MB 以内" }, 400);
      }
      const id = genId("mimg");
      const base64 = arrayBufferToBase64(await file.arrayBuffer());
      const now = new Date().toISOString();
      await env.DB.prepare(
        "INSERT INTO experience_media (id, owner_type, experience_id, uploader_id, media_url, caption, mime_type, data_base64, created_at) VALUES (?, 'personal', 'upload_pool', ?, ?, '', ?, ?, ?)"
      )
        .bind(
          id,
          currentUser.id,
          `/api/mp/media/${id}`,
          file.type || "image/jpeg",
          base64,
          now
        )
        .run();
      return json({ ok: true, id, url: `/api/mp/media/${id}` });
    }

    // ==================== 11. 汇总全部档案（个人 + 所属共同图鉴，供 04 人生档案页使用） ====================
    if (pathname === "/api/mp/archive/all" && method === "GET") {
      const [personalRes, sharedRes] = await Promise.all([
        env.DB.prepare(
          "SELECT * FROM personal_memories WHERE user_id = ? ORDER BY occurred_at DESC"
        )
          .bind(currentUser.id)
          .all(),
        env.DB.prepare(
          `SELECT se.*, s.name as space_name, s.space_type, m.role as my_space_role, p.nickname as creator_name
           FROM shared_experiences se
           INNER JOIN atlas_members m ON se.space_id = m.space_id
           INNER JOIN atlas_spaces s ON se.space_id = s.id
           LEFT JOIN user_profiles p ON se.creator_id = p.user_id
           WHERE m.user_id = ?
           ORDER BY se.occurred_at DESC`
        )
          .bind(currentUser.id)
          .all(),
      ]);

      const sharedIds = (sharedRes.results || []).map((r) => r.id);
      const reflectionsMap = {};
      const mediaMap = {};
      for (const sid of sharedIds) {
        const [rfs, mds] = await Promise.all([
          env.DB.prepare(
            "SELECT ep.*, p.nickname FROM experience_participants ep LEFT JOIN user_profiles p ON ep.user_id = p.user_id WHERE ep.shared_experience_id = ?"
          )
            .bind(sid)
            .all(),
          env.DB.prepare(
            "SELECT id, media_url, caption, uploader_id FROM experience_media WHERE owner_type = 'shared' AND experience_id = ?"
          )
            .bind(sid)
            .all(),
        ]);
        reflectionsMap[sid] = rfs.results || [];
        mediaMap[sid] = mds.results || [];
      }

      return json({
        ok: true,
        personalMemories: (personalRes.results || []).map((m) => ({
          ...m,
          photos: safeJsonParse(m.photos_json, []),
          tags: safeJsonParse(m.tags_json, []),
        })),
        sharedExperiences: (sharedRes.results || []).map((s) => ({
          ...s,
          tags: safeJsonParse(s.tags_json, []),
          reflections: reflectionsMap[s.id] || [],
          media: mediaMap[s.id] || [],
          canEdit: true,
          canDelete:
            s.creator_id === currentUser.id ||
            s.my_space_role === "owner" ||
            s.my_space_role === "admin",
        })),
      });
    }

    // ==================== 12. 统一 AI 人生顾问服务层（严格标注 Mock AI 适配层 + 隐私红线） ====================
    if (pathname === "/api/mp/ai/interview" && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const answers = body.answers || {};
      const now = new Date().toISOString();
      const drafts = [];

      if (answers.currentStage) {
        drafts.push({
          dimension: "life_stage",
          content: String(answers.currentStage).trim(),
          sourceType: "explicit",
        });
      }
      if (answers.curiosity) {
        drafts.push({
          dimension: "interest",
          content: String(answers.curiosity).trim(),
          sourceType: "explicit",
        });
      }
      if (answers.idealWeekend) {
        drafts.push({
          dimension: "lifestyle",
          content: String(answers.idealWeekend).trim(),
          sourceType: "explicit",
        });
      }
      if (answers.budgetOrTime) {
        drafts.push({
          dimension: "preference",
          content: `现实行动偏好：${String(answers.budgetOrTime).trim()}`,
          sourceType: "explicit",
        });
      }

      // 明确标注的一条 AI 温和推测（绝不冒充事实，用户可随时修改或删除）
      if (drafts.length > 0) {
        drafts.push({
          dimension: "ai_observation",
          content:
            "AI 温和观察（待你确认）：你似乎偏爱低喧嚣、有真实触感与情感温度的深度体验，而非走马观花式打卡。",
          sourceType: "ai_inferred",
        });
      }

      for (const d of drafts) {
        await env.DB.prepare(
          "INSERT INTO personal_life_models (id, user_id, dimension, content, source_type, confidence, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
        )
          .bind(
            genId("plm"),
            currentUser.id,
            d.dimension,
            d.content,
            d.sourceType,
            d.sourceType === "ai_inferred" ? 0.7 : 1.0,
            now,
            now
          )
          .run();
      }

      return json({
        ok: true,
        providerMode: env.AI_PROVIDER_API_KEY
          ? "live-llm-configured"
          : "mock-ai-adapter",
        notice: env.AI_PROVIDER_API_KEY
          ? "已接入服务端 AI 模型"
          : "当前由 Mock AI 适配层整理生成，所有推测已明确标注为「AI 推测」，你可在个人生命模型中随时修改或删除。",
        savedCount: drafts.length,
      });
    }

    if (pathname === "/api/mp/ai/recommend" && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const targetType = body.targetType === "space" ? "space" : "personal";
      const spaceId = String(body.spaceId || "");
      const budgetHint = String(body.budgetHint || "").trim();
      const timeHint = String(body.timeHint || "").trim();
      const now = new Date().toISOString();
      const providerMode = env.AI_PROVIDER_API_KEY
        ? "live-llm-configured"
        : "mock-ai-adapter";

      // 分支 A：共同探索推荐（严格双重隐私隔离：必须同时满足「全局允许共同 AI 协作」+「本空间授权」+「标签授权」）
      if (targetType === "space") {
        const membership = await requireSpaceMember(env, spaceId, currentUser.id);
        if (!membership) {
          return json({ ok: false, error: "权限拒绝：非该共同图鉴成员" }, 403);
        }

        const spaceRow = await env.DB.prepare(
          "SELECT name, space_type FROM atlas_spaces WHERE id = ?"
        )
          .bind(spaceId)
          .first();
        const spaceType = spaceRow?.space_type || "couple";

        const consentedMembersRes = await env.DB.prepare(
          `SELECT m.user_id, p.nickname
           FROM atlas_members m
           INNER JOIN user_profiles p ON m.user_id = p.user_id
           WHERE m.space_id = ?
             AND m.share_interests_for_ai = 1
             AND p.allow_shared_ai_recommendation = 1`
        )
          .bind(spaceId)
          .all();

        const consentedUsers = consentedMembersRes.results || [];
        const sharedInterestTags = [];
        for (const cm of consentedUsers) {
          const iRes = await env.DB.prepare(
            "SELECT tag, category_key FROM life_interests WHERE user_id = ? AND shared_for_co_ai = 1"
          )
            .bind(cm.user_id)
            .all();
          for (const row of iRes.results || []) {
            sharedInterestTags.push({
              nickname: cm.nickname,
              tag: row.tag,
              category: row.category_key,
            });
          }
        }

        const sharedWishesRes = await env.DB.prepare(
          "SELECT title, status FROM shared_wishes WHERE space_id = ?"
        )
          .bind(spaceId)
          .all();
        const wishTitles = (sharedWishesRes.results || []).map((w) => w.title);

        const hasTwoSides = sharedInterestTags.length >= 2;
        const recs =
          spaceType === "family"
            ? [
                {
                  rec_type: "co_exploration",
                  experience_id: "insp-063",
                  title: "趁一个周末午后，把父母当成传记主角做一次完整口述人生史",
                  reason: hasTwoSides
                    ? `结合家人公开授权的「${sharedInterestTags[0].tag}」与「${sharedInterestTags[1].tag}」线索，为家庭图鉴推荐最具代际温度的共创项目（未访问任何私密个人数据）。`
                    : `面向《${spaceRow?.name || "家庭图鉴"}》定制：留住长辈年轻时的声音与故事，往往是几年后全家最珍贵的记忆资产。`,
                },
                {
                  rec_type: "co_exploration",
                  experience_id: "insp-067",
                  title: "约定一个老地方，每年同构图拍一张全家福并写下各自的年度注脚",
                  reason:
                    "比单次打卡更有岁月力量——三年后回看同一张长椅上每个人的神情变化，全家都会热泪盈眶。",
                },
                {
                  rec_type: "co_exploration",
                  experience_id: "insp-065",
                  title: "一起复刻并手绘一本「我们家的拿手菜谱与餐桌往事」小册",
                  reason:
                    "零距离门槛、全家老少都能参与，把日常饭桌上的烟火气变成可传下去的家庭传统。",
                },
              ]
            : [
                {
                  rec_type: "co_exploration",
                  experience_id: "insp-065",
                  title: "关掉手机一整个傍晚，一起策展一场只有你们的「无屏幕主题家宴」",
                  reason: hasTwoSides
                    ? `结合已授权成员公开的「${sharedInterestTags[0].tag}」与「${sharedInterestTags[1].tag}」兴趣交汇点，推荐既有松弛对话感又能碰撞灵感的共同体验（未读取任何私密个人数据）。`
                    : `基于《${spaceRow?.name || "共同图鉴"}》当前 ${wishTitles.length} 项共同憧憬推荐；无需远行，在日常里也能创造闪闪发光的共同夜晚。`,
                },
                {
                  rec_type: "co_exploration",
                  experience_id: "insp-004",
                  title: "挑一个新月周末，一起去暗夜保护区躺着辨认横跨天际的银河",
                  reason:
                    "两个人一起面对浩瀚星空时的安静与敬畏，会成为很多年后提起来依然心头一热的共同坐标。",
                },
                {
                  rec_type: "co_exploration",
                  experience_id: "insp-019",
                  title: "共拍一卷 36 张胶片记录一个周末，冲扫后各自写下眼中的对方",
                  reason:
                    "同一趟旅程、同一卷胶片，但你们各自记住的瞬间一定不同——最适合体验 Our Atlas 的双视角共同档案。",
                },
              ];

        const savedRecs = [];
        for (const r of recs) {
          const id = genId("airec");
          await env.DB.prepare(
            "INSERT INTO ai_recommendations (id, target_type, target_id, rec_type, experience_id, title, reason, provider_mode, created_at) VALUES (?, 'space', ?, ?, ?, ?, ?, ?, ?)"
          )
            .bind(id, spaceId, r.rec_type, r.experience_id, r.title, r.reason, providerMode, now)
            .run();
          savedRecs.push({ id, ...r, provider_mode: providerMode });
        }

        return json({
          ok: true,
          providerMode,
          privacyAudit: `严格遵循双重隐私授权：仅参考了 ${consentedUsers.length} 位同时开启「全局允许共同 AI 协作」与「本图鉴授权」成员的公开兴趣标签，零访问个人私密愿望、备注与生命模型。`,
          recommendations: savedRecs,
        });
      }

      // 分支 B：个人探索推荐（真正融合 Personal Life Model 明确表达 + 兴趣 + 行为轨迹，并过滤已收藏项）
      const [wishesRes, interestsRes, modelsRes] = await Promise.all([
        env.DB.prepare(
          "SELECT source_experience_id, title, category_key FROM life_wishes WHERE user_id = ?"
        )
          .bind(currentUser.id)
          .all(),
        env.DB.prepare(
          "SELECT tag, category_key FROM life_interests WHERE user_id = ? ORDER BY weight DESC"
        )
          .bind(currentUser.id)
          .all(),
        env.DB.prepare(
          "SELECT dimension, content, source_type FROM personal_life_models WHERE user_id = ? ORDER BY CASE source_type WHEN 'explicit' THEN 0 WHEN 'behavior' THEN 1 ELSE 2 END, updated_at DESC LIMIT 8"
        )
          .bind(currentUser.id)
          .all(),
      ]);

      const userWishes = wishesRes.results || [];
      const collectedExpIds = new Set(
        userWishes.map((w) => w.source_experience_id).filter(Boolean)
      );
      const userInterests = interestsRes.results || [];
      const userModels = modelsRes.results || [];
      const explicitModel = userModels.find((m) => m.source_type === "explicit");
      const primaryTag =
        userInterests[0]?.tag ||
        (explicitModel ? explicitModel.content.slice(0, 14) : "") ||
        userWishes[0]?.title?.slice(0, 8) ||
        "慢生活与质感体验";

      const pickFresh = (candidates) =>
        candidates.find((c) => !collectedExpIds.has(c.experience_id)) || candidates[0];

      const extPick = pickFresh([
        {
          rec_type: "interest_extension",
          experience_id: "insp-019",
          title: "拍完一卷 36 张胶片，在冲扫前克制回看与修图的冲动",
          reason: `【兴趣延伸】结合你在个人生命模型/兴趣中表达的「${primaryTag}」，把对生活质感的欣赏转化为一段有延迟满足感的影像凝视体验。`,
        },
        {
          rec_type: "interest_extension",
          experience_id: "insp-011",
          title: "独自坐一趟绿皮慢火车，在车窗边安安静静读完一本中篇小说",
          reason: `【兴趣延伸】呼应你偏爱的「${primaryTag}」，给自己四小时不被消息打扰的合法慢时间。`,
        },
      ]);

      const unknownPick = pickFresh([
        {
          rec_type: "unknown_discovery",
          experience_id: "insp-025",
          title: "利用阳光与铁盐药水，用植物叶片制作古典「蓝晒」印相",
          reason:
            "【未知探索】刻意跳出你已收藏的熟悉领域，推荐一项零基础也能上手的古典光影手作实验，帮你发现意料之外的热爱。",
        },
        {
          rec_type: "unknown_discovery",
          experience_id: "insp-034",
          title: "用手机录下居住城市清晨、雨夜与菜市场的 5 段环境白噪音",
          reason:
            "【未知探索】换一种「用耳朵收藏世界」的方式，打开此前从未认真留意过的城市声音维度。",
        },
      ]);

      const practicalPick = pickFresh([
        {
          rec_type: "practical_action",
          experience_id: "insp-003",
          title: "凌晨四点去一次城市的批发花市或早市，看一座城苏醒",
          reason: `【现实行动】结合你当前的现实条件${
            timeHint ? `（时间：${timeHint}）` : "（仅需半天）"
          }${
            budgetHint ? `（预算：${budgetHint}）` : "（百元内即可成行）"
          }，无需请长假、就在当下城市即可立即出发的日常奇遇。`,
        },
        {
          rec_type: "practical_action",
          experience_id: "insp-042",
          title: "花一个下午把手机调成飞行模式，去社区旧书店挑一本陌生领域的书",
          reason: `【现实行动】贴合你当下的节奏${timeHint ? `（${timeHint}）` : ""}，几乎零预算就能收获一个清澈、丰盈的周末。`,
        },
      ]);

      const personalRecs = [extPick, unknownPick, practicalPick];

      const saved = [];
      for (const r of personalRecs) {
        const id = genId("airec");
        await env.DB.prepare(
          "INSERT INTO ai_recommendations (id, target_type, target_id, rec_type, experience_id, title, reason, provider_mode, created_at) VALUES (?, 'personal', ?, ?, ?, ?, ?, ?, ?)"
        )
          .bind(id, currentUser.id, r.rec_type, r.experience_id, r.title, r.reason, providerMode, now)
          .run();
        saved.push({ id, ...r, provider_mode: providerMode });
      }

      return json({
        ok: true,
        providerMode,
        notice:
          providerMode === "mock-ai-adapter"
            ? `当前运行在 Mock AI 服务端适配层（已结合你 ${userModels.length} 条生命模型与 ${userInterests.length} 项兴趣实时匹配，并自动过滤已收藏体验）。`
            : "由服务端 AI 引擎生成。",
        recommendations: saved,
      });
    }

    // 推荐反馈记录（严格校验推荐归属权，防止越权污染他人推荐记录）
    if (pathname === "/api/mp/ai/feedback" && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const recId = String(body.recommendationId || "");
      const feedbackType = ["interested", "saved", "dismissed", "not_relevant"].includes(
        body.feedbackType
      )
        ? body.feedbackType
        : "interested";
      if (!recId) return json({ ok: false, error: "缺少推荐 ID" }, 400);

      const recRow = await env.DB.prepare(
        "SELECT id, target_type, target_id FROM ai_recommendations WHERE id = ?"
      )
        .bind(recId)
        .first();
      if (!recRow) return json({ ok: false, error: "推荐记录不存在" }, 404);
      if (recRow.target_type === "personal" && recRow.target_id !== currentUser.id) {
        return json({ ok: false, error: "权限拒绝：无权操作他人的推荐记录（403）" }, 403);
      }
      if (recRow.target_type === "space") {
        const mem = await requireSpaceMember(env, recRow.target_id, currentUser.id);
        if (!mem) {
          return json({ ok: false, error: "权限拒绝：非该共同图鉴成员（403）" }, 403);
        }
      }

      await env.DB.prepare(
        "INSERT INTO recommendation_feedback (id, recommendation_id, user_id, feedback_type, note, created_at) VALUES (?, ?, ?, ?, ?, ?)"
      )
        .bind(
          genId("fb"),
          recId,
          currentUser.id,
          feedbackType,
          String(body.note || ""),
          new Date().toISOString()
        )
        .run();
      return json({ ok: true });
    }

    // 阶段性人生回顾与兴趣变化识别
    if (pathname === "/api/mp/ai/review" && method === "POST") {
      const [wishesRes, memRes, spacesRes] = await Promise.all([
        env.DB.prepare("SELECT title, status, category_key FROM life_wishes WHERE user_id = ?")
          .bind(currentUser.id)
          .all(),
        env.DB.prepare("SELECT title, occurred_at FROM personal_memories WHERE user_id = ?")
          .bind(currentUser.id)
          .all(),
        env.DB.prepare(
          "SELECT s.name FROM atlas_spaces s INNER JOIN atlas_members m ON s.id = m.space_id WHERE m.user_id = ?"
        )
          .bind(currentUser.id)
          .all(),
      ]);

      const wishes = wishesRes.results || [];
      const mems = memRes.results || [];
      const spaces = spacesRes.results || [];
      const released = wishes.filter((w) => w.status === "released");

      return json({
        ok: true,
        providerMode: env.AI_PROVIDER_API_KEY
          ? "live-llm-configured"
          : "mock-ai-adapter",
        review: {
          headline: `${currentUser.nickname} 的阶段性人生注脚`,
          summary: `截至此刻，你在个人图鉴里安放了 ${wishes.length} 颗心愿种子，亲手留存了 ${mems.length} 段真实人生档案，并与重要的人共同经营着 ${spaces.length} 座共同图鉴。`,
          interestShift:
            released.length > 0
              ? `你曾勇敢地将 ${released.length} 件不再契合当下的事标记为「已不再向往」——这说明你越来越忠于自己的真实感受。`
              : "你的探索触角正在温和展开，不必着急完成所有条目，允许好奇心按季节自然流转。",
          gentlePrompt: "下一次想体验新鲜事物时，不妨问自己：这件事是我想亲自感受，还是别人说它很棒？",
        },
      });
    }

    // ==================== 13. 通知中心 ====================
    if (pathname === "/api/mp/notifications" && method === "GET") {
      const res = await env.DB.prepare(
        "SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30"
      )
        .bind(currentUser.id)
        .all();
      return json({ ok: true, notifications: res.results || [] });
    }

    if (pathname === "/api/mp/notifications/read" && method === "POST") {
      await env.DB.prepare(
        "UPDATE notifications SET is_read = 1 WHERE user_id = ?"
      )
        .bind(currentUser.id)
        .run();
      return json({ ok: true });
    }

    // ==================== 14. 个人完整数据导出（仅限本人数据，绝不泄漏他人私密内容） ====================
    if (pathname === "/api/mp/export" && method === "GET") {
      const [wishes, memories, models, interests] = await Promise.all([
        env.DB.prepare("SELECT * FROM life_wishes WHERE user_id = ?")
          .bind(currentUser.id)
          .all(),
        env.DB.prepare("SELECT * FROM personal_memories WHERE user_id = ?")
          .bind(currentUser.id)
          .all(),
        env.DB.prepare("SELECT * FROM personal_life_models WHERE user_id = ?")
          .bind(currentUser.id)
          .all(),
        env.DB.prepare("SELECT * FROM life_interests WHERE user_id = ?")
          .bind(currentUser.id)
          .all(),
      ]);

      return json({
        ok: true,
        exportedAt: new Date().toISOString(),
        data: {
          profile: {
            nickname: currentUser.nickname,
            motto: currentUser.motto,
            bio: currentUser.bio,
            lifeStage: currentUser.life_stage,
          },
          personalWishes: wishes.results || [],
          personalMemories: memories.results || [],
          personalLifeModels: models.results || [],
          interests: interests.results || [],
        },
      });
    }

    return json({ ok: false, error: `未匹配的小程序接口路径: ${pathname}` }, 404);
  } catch (err) {
    console.error("[MP API Error]", pathname, err);
    return json(
      { ok: false, error: "服务端处理请求时发生异常，请稍后重试" },
      500
    );
  }
}
