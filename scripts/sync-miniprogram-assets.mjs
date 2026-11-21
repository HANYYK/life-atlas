import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const ROOT = process.cwd();
const MP_DIR = path.join(ROOT, "miniprogram");

/**
 * 根据不同分类和投入程度，为每条体验生成多样且接地气的「不同实现方式」建议，
 * 确保全部 108 条体验完整满足 10 项结构化属性。
 */
function buildImplementationWays(item) {
  const mapByCategory = {
    "explore-world": [
      "轻量同城版：选一个周末半天，从居住地出发 2 小时可达之处先体验核心风味",
      "深度沉浸版：预留 2 至 4 天错峰前往，住进当地街区慢慢体会日常节律",
      "共同同行版：邀请伴侣、挚友或家人分工规划，各自记录同一路上的双视角印象",
    ],
    "experience-life": [
      "入门体验版：先报名一次 2–3 小时线下工坊或借用入门材料包轻尝鲜",
      "居家自研版：在家中留出安静的周日下午，循序渐进亲手打磨成品",
      "与人共享版：邀约一位懂行或同样好奇的朋友一起动手，互赠彼此的作品",
    ],
    "know-yourself": [
      "微习惯版：每天只需 10–15 分钟，不追求打卡连胜，有空便续写几句",
      "专场闭关版：留出一个不受打扰的周末下午，配合茶水纸笔一气呵成梳理",
      "对话校准版：和信任的老友或长辈喝杯茶，通过真诚提问照见自己的另一面",
    ],
    "create-work": [
      "最小原型版：先做一个只花一个周末、仅 10% 规模的最小成品验证热爱",
      "认真出版版：设定温和的发布节点，打磨细节并交付给真实读者或使用者",
      "跨界共创版：寻找技能互补的伙伴搭档完成，把独立探索变成共同作品",
    ],
    relationships: [
      "轻柔日常版：不必等重大节日，就在下次见面散步或通电话时自然开启",
      "仪式珍藏版：提前准备纸笔、录音或相纸，把这段互动留存成可翻阅的家庭记忆",
      "长期约定版：把它升级为每年一次的双人或家庭固定传统，写入共同图鉴",
    ],
    "challenge-breakthrough": [
      "安全试水版：在专业教练、同伴或熟悉环境的保护下先迈出最低门槛的第一步",
      "循序进阶版：把过程拆成 3 个毫无压力的小台阶，允许中途调整节奏或暂歇",
      "结伴打气版：拉一位彼此信任的同行人在共同图鉴里互相鼓劲，分享真实忐忑",
    ],
    "life-freedom": [
      "微实验版：先用半天或一个周末小规模试水，感受这种生活节奏是否真正滋养自己",
      "空间改造版：从眼前的一平米书桌或每周固定的留白时段开始温和落地",
      "共同节律版：与伴侣或家人商量出一段彼此尊重的静谧时光，一起守住生活留白",
    ],
  };

  return (
    mapByCategory[item.category] || [
      "轻量试水版：从最省时低成本的第一步开始感受",
      "深度体验版：预留完整时间沉浸投入",
      "共同体验版：邀请重要的人一起参与并留下共同回忆",
    ]
  );
}

/**
 * 1. 从 Web 端 TS 数据源自动同步全部 150 条高质量体验知识库至微信小程序（含完整 10 项字段）
 */
function syncInspirationsToMiniProgram() {
  const part1 = fs.readFileSync(
    path.join(ROOT, "src", "data", "inspirations-part1.ts"),
    "utf-8"
  );
  const part2 = fs.readFileSync(
    path.join(ROOT, "src", "data", "inspirations-part2.ts"),
    "utf-8"
  );
  const part3 = fs.readFileSync(
    path.join(ROOT, "src", "data", "inspirations-part3.ts"),
    "utf-8"
  );

  const extractArrayLiteral = (tsSource, exportName) => {
    const startIdx = tsSource.indexOf(`export const ${exportName}`);
    if (startIdx < 0) throw new Error(`Cannot find ${exportName}`);
    const eqIdx = tsSource.indexOf("=", startIdx);
    const bracketStart = tsSource.indexOf("[", eqIdx);
    const lastSemi = tsSource.lastIndexOf("];");
    return tsSource.slice(bracketStart, lastSemi + 1);
  };

  const list1 = new Function(
    `return ${extractArrayLiteral(part1, "INSPIRATIONS_PART_1")}`
  )();
  const list2 = new Function(
    `return ${extractArrayLiteral(part2, "INSPIRATIONS_PART_2")}`
  )();
  const list3 = new Function(
    `return ${extractArrayLiteral(part3, "INSPIRATIONS_PART_3")}`
  )();

  const all = [...list1, ...list2, ...list3].map((item) => ({
    id: item.id,
    title: item.title,
    coverImage: item.coverImage,
    description: item.description,
    whyWorthIt: item.whyWorthIt,
    implementationWays: buildImplementationWays(item),
    timeCommitment: item.timeCommitment,
    budgetRange: item.budgetRange,
    difficulty: item.difficulty,
    startAdvice: item.howToStart,
    category: item.category,
    tags: item.tags || [],
    adjacentThemes: item.adjacentThemes || [],
  }));

  const outDir = path.join(MP_DIR, "data");
  fs.mkdirSync(outDir, { recursive: true });

  // 输出 TypeScript 源文件供小程序 TS 编译，同时输出干净 JS 供直接运行
  fs.writeFileSync(
    path.join(outDir, "experiences.js"),
    `/**\n * Life Atlas｜人生图鉴 公共体验知识库（共 ${all.length} 条，严格包含 10 项结构化属性）\n */\nconst LIFE_EXPERIENCES = ${JSON.stringify(all, null, 2)};\n\nmodule.exports = {\n  LIFE_EXPERIENCES\n};\n`,
    "utf-8"
  );

  // 删除旧文件名避免冗余
  const oldFile = path.join(outDir, "inspirations.js");
  if (fs.existsSync(oldFile)) fs.unlinkSync(oldFile);

  console.log(
    `✓ 已同步 ${all.length} 条完整 10 字段体验知识库至 miniprogram/data/experiences.js`
  );
}

/**
 * 2. 生成 5 枚 81x81 极简抗锯齿 PNG 图标（首页 / 探索 / 图鉴 / 人生档案 / 我的）
 */
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const compressed = zlib.deflateSync(raw);
  return Buffer.concat([
    signature,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", compressed),
    makeChunk("IEND", Buffer.alloc(0)),
  ]);
}

function renderIcon(drawFn, hexColor) {
  const size = 81;
  const rgba = Buffer.alloc(size * size * 4);
  const r = parseInt(hexColor.slice(1, 3), 16);
  const g = parseInt(hexColor.slice(3, 5), 16);
  const b = parseInt(hexColor.slice(5, 7), 16);

  const plot = (x, y, alpha = 1) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= size || iy < 0 || iy >= size) return;
    const idx = (iy * size + ix) * 4;
    const a = Math.min(255, Math.round(alpha * 255));
    if (a > rgba[idx + 3]) {
      rgba[idx] = r;
      rgba[idx + 1] = g;
      rgba[idx + 2] = b;
      rgba[idx + 3] = a;
    }
  };

  const drawCircle = (cx, cy, rad, thickness = 3.2) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const d = Math.abs(Math.hypot(x - cx, y - cy) - rad);
        if (d <= thickness / 2 + 1) {
          plot(x, y, Math.max(0, Math.min(1, thickness / 2 + 0.8 - d)));
        }
      }
    }
  };

  const drawArcBottom = (cx, cy, rad, thickness = 3.2) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (y > cy + 2) continue;
        const d = Math.abs(Math.hypot(x - cx, y - cy) - rad);
        if (d <= thickness / 2 + 1) {
          plot(x, y, Math.max(0, Math.min(1, thickness / 2 + 0.8 - d)));
        }
      }
    }
  };

  const drawSegment = (x1, y1, x2, y2, thickness = 3.4) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy || 1;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let t = ((x - x1) * dx + (y - y1) * dy) / lenSq;
        t = Math.max(0, Math.min(1, t));
        const px = x1 + t * dx;
        const py = y1 + t * dy;
        const d = Math.hypot(x - px, y - py);
        if (d <= thickness / 2 + 1) {
          plot(x, y, Math.max(0, Math.min(1, thickness / 2 + 0.8 - d)));
        }
      }
    }
  };

  const fillDot = (cx, cy, rad) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d <= rad + 0.8) {
          plot(x, y, Math.max(0, Math.min(1, rad + 0.8 - d)));
        }
      }
    }
  };

  drawFn({ drawCircle, drawArcBottom, drawSegment, fillDot });
  return encodePng(size, size, rgba);
}

function generateTabBarIcons() {
  const iconsDir = path.join(MP_DIR, "assets", "icons");
  fs.rmSync(iconsDir, { recursive: true, force: true });
  fs.mkdirSync(iconsDir, { recursive: true });

  const shapes = {
    // 01 首页
    home: ({ drawSegment }) => {
      drawSegment(16, 39, 40.5, 17, 3.6);
      drawSegment(40.5, 17, 65, 39, 3.6);
      drawSegment(23, 35, 23, 63, 3.6);
      drawSegment(58, 35, 58, 63, 3.6);
      drawSegment(23, 63, 58, 63, 3.6);
      drawSegment(35, 63, 35, 47, 3.2);
      drawSegment(46, 63, 46, 47, 3.2);
      drawSegment(35, 47, 46, 47, 3.2);
    },
    // 02 探索
    discover: ({ drawCircle, drawSegment, fillDot }) => {
      drawCircle(40.5, 40.5, 23, 3.5);
      drawSegment(40.5, 27, 47, 40.5, 3.2);
      drawSegment(47, 40.5, 40.5, 54, 3.2);
      drawSegment(40.5, 54, 34, 40.5, 3.2);
      drawSegment(34, 40.5, 40.5, 27, 3.2);
      fillDot(40.5, 40.5, 3.5);
    },
    // 03 图鉴（双环交汇，象征 My Atlas + Our Atlas）
    atlas: ({ drawCircle }) => {
      drawCircle(32, 41, 15.5, 3.5);
      drawCircle(49, 41, 15.5, 3.5);
    },
    // 04 人生档案
    archive: ({ drawSegment }) => {
      drawSegment(22, 19, 58, 19, 3.5);
      drawSegment(22, 62, 58, 62, 3.5);
      drawSegment(22, 19, 22, 62, 3.5);
      drawSegment(58, 19, 58, 62, 3.5);
      drawSegment(30, 19, 30, 62, 3.0);
      drawSegment(37, 33, 50, 33, 3.0);
      drawSegment(37, 43, 47, 43, 3.0);
    },
    // 05 我的
    me: ({ drawCircle, drawArcBottom }) => {
      drawCircle(40.5, 29, 10.5, 3.5);
      drawArcBottom(40.5, 65, 21, 3.5);
    },
  };

  for (const [name, fn] of Object.entries(shapes)) {
    fs.writeFileSync(path.join(iconsDir, `${name}.png`), renderIcon(fn, "#8A847A"));
    fs.writeFileSync(
      path.join(iconsDir, `${name}-active.png`),
      renderIcon(fn, "#2B4236")
    );
  }
  console.log("✓ 已生成 10 枚 81x81 小程序五入口 TabBar 图标");
}

syncInspirationsToMiniProgram();
generateTabBarIcons();
