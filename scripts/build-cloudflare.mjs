import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

/**
 * 构建 Cloudflare Workers Static Assets 生产包（不修改源码目录、不干扰运行中的 next dev）
 * 输出目录：dist-cf/assets/（可直接上传至 Cloudflare Workers Static Assets）
 */
const ROOT = process.cwd();
const STAGE_DIR = path.join(ROOT, ".cf-stage");
const DIST_ASSETS_DIR = path.join(ROOT, "dist-cf", "assets");

const BUILTIN_AUDIO_META = {
  "gymnopedie-no-1.mp3": {
    title: "Gymnopédie No. 1",
    subtitle: "纸本钢琴 · 静读与翻页",
    artist: "Erik Satie / Kevin MacLeod (CC BY 4.0)",
    order: 1,
  },
  "windswept.mp3": {
    title: "Windswept",
    subtitle: "原声吉他与弦乐 · 山野与远行",
    artist: "Kevin MacLeod (CC BY 4.0)",
    order: 2,
  },
};

const AUDIO_EXTS = new Set([".mp3", ".m4a", ".ogg", ".wav", ".flac"]);

function generateAudioManifest(audioDir) {
  if (!fs.existsSync(audioDir)) return [];
  const files = fs.readdirSync(audioDir, { withFileTypes: true });
  const list = [];

  for (const entry of files) {
    if (!entry.isFile()) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (!AUDIO_EXTS.has(ext)) continue;
    const builtin = BUILTIN_AUDIO_META[entry.name];
    const base = path.basename(entry.name, ext);
    list.push({
      id: entry.name,
      fileName: entry.name,
      title: builtin?.title || base,
      subtitle: builtin?.subtitle || "私人馆藏配乐",
      artist: builtin?.artist || "馆藏配乐",
      url: `/audio/${encodeURIComponent(entry.name)}`,
      isBuiltin: Boolean(builtin),
      _order: builtin ? builtin.order : 100,
    });
  }

  list.sort((a, b) =>
    a._order !== b._order
      ? a._order - b._order
      : a.title.localeCompare(b.title, "zh-CN")
  );

  const clean = list.map(({ _order: _u, ...rest }) => rest);
  fs.writeFileSync(
    path.join(audioDir, "manifest.json"),
    JSON.stringify(clean, null, 2),
    "utf-8"
  );
  return clean;
}

function main() {
  console.log("1. 扫描 public/audio/ 并生成边缘馆藏音频清单...");
  const tracks = generateAudioManifest(path.join(ROOT, "public", "audio"));
  console.log(`   已收录 ${tracks.length} 首音频:`, tracks.map((t) => t.title).join("、"));

  console.log("2. 准备独立静态导出构建区 (.cf-stage)...");
  fs.rmSync(STAGE_DIR, { recursive: true, force: true });
  fs.mkdirSync(STAGE_DIR, { recursive: true });

  // 复制源码、静态资源与构建配置至独立工作区
  for (const item of [
    "src",
    "public",
    "package.json",
    "tsconfig.json",
    "next.config.mjs",
    "postcss.config.mjs",
    "tailwind.config.ts",
  ]) {
    const srcPath = path.join(ROOT, item);
    if (fs.existsSync(srcPath)) {
      fs.cpSync(srcPath, path.join(STAGE_DIR, item), { recursive: true });
    }
  }

  // 在构建副本中移除仅本地 Node 服务端使用的 API 路由和 [id] 动态占位目录
  // （线上由 cloudflare/worker.mjs + D1 接管 /api/*，详情页走 /my-list/detail?id= 与 /memories/detail?id=）
  for (const rel of [
    path.join("src", "app", "api"),
    path.join("src", "app", "my-list", "[id]"),
    path.join("src", "app", "memories", "[id]"),
  ]) {
    fs.rmSync(path.join(STAGE_DIR, rel), { recursive: true, force: true });
  }

  // 挂载根目录 node_modules（Windows 使用 junction 无需管理员权限）
  const nmTarget = path.join(ROOT, "node_modules");
  const nmLink = path.join(STAGE_DIR, "node_modules");
  fs.symlinkSync(nmTarget, nmLink, "junction");

  try {
    console.log("3. 执行 Next.js 静态导出 (CF_STATIC_EXPORT=1)...");
    execSync("npx next build", {
      cwd: STAGE_DIR,
      stdio: "inherit",
      env: { ...process.env, CF_STATIC_EXPORT: "1" },
    });

    console.log("4. 输出至 dist-cf/assets/ ...");
    fs.rmSync(DIST_ASSETS_DIR, { recursive: true, force: true });
    fs.mkdirSync(path.dirname(DIST_ASSETS_DIR), { recursive: true });
    fs.cpSync(path.join(STAGE_DIR, "out"), DIST_ASSETS_DIR, { recursive: true });
    console.log("✓ Cloudflare 静态资产构建完成 -> dist-cf/assets/");
  } finally {
    fs.rmSync(STAGE_DIR, { recursive: true, force: true });
  }
}

main();
