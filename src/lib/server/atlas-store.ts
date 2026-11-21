import { promises as fs } from "fs";
import path from "path";
import { createDefaultUserAtlas } from "@/data/default-user-atlas";
import { UserAtlasDatabase } from "@/types/atlas";

/**
 * 本地服务端持久化仓库（与 src/data/inspirations.ts 公共灵感库物理隔离）
 * 支持按账号/空间标识（X-Atlas-Space）物理分文件隔离，确保多账号登录互不串数据。
 */
const DATA_DIR = path.join(process.cwd(), "data");
const SPACES_DIR = path.join(DATA_DIR, "spaces");
const DEFAULT_DB_FILE_PATH = path.join(DATA_DIR, "user-atlas.json");

function resolveFilePath(spaceId?: string): string {
  const clean = String(spaceId || "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "");
  if (!clean || clean === "default" || clean === "default-space") {
    return DEFAULT_DB_FILE_PATH;
  }
  return path.join(SPACES_DIR, `${clean.slice(0, 64)}.json`);
}

/** 校验并修复外部导入或读取的数据结构完整性 */
export function sanitizeAtlasDatabase(raw: unknown): UserAtlasDatabase {
  const fallback = createDefaultUserAtlas(true);
  if (!raw || typeof raw !== "object") {
    return createDefaultUserAtlas(false);
  }

  const obj = raw as Partial<UserAtlasDatabase>;
  return {
    schemaVersion: typeof obj.schemaVersion === "number" ? obj.schemaVersion : 1,
    profile: {
      ...fallback.profile,
      ...(obj.profile || {}),
      customCategories: Array.isArray(obj.profile?.customCategories)
        ? obj.profile!.customCategories
        : [],
      bookmarkedInspirationIds: Array.isArray(
        obj.profile?.bookmarkedInspirationIds
      )
        ? obj.profile!.bookmarkedInspirationIds
        : [],
      skippedInspirationIds: Array.isArray(obj.profile?.skippedInspirationIds)
        ? obj.profile!.skippedInspirationIds
        : [],
    },
    wishes: Array.isArray(obj.wishes) ? obj.wishes : [],
    memories: Array.isArray(obj.memories) ? obj.memories : [],
    futureHorizons: {
      ...fallback.futureHorizons,
      ...(obj.futureHorizons || {}),
      importantQuestions: Array.isArray(obj.futureHorizons?.importantQuestions)
        ? obj.futureHorizons!.importantQuestions
        : [],
    },
    letters: Array.isArray(obj.letters) ? obj.letters : [],
    lifeVersions: Array.isArray(obj.lifeVersions) ? obj.lifeVersions : [],
    updatedAt: obj.updatedAt || new Date().toISOString(),
  };
}

/** 读取指定账号/空间的用户私人图鉴数据库；若首次运行不存在，则自动初始化 */
export async function readUserAtlasFromDisk(
  spaceId?: string
): Promise<UserAtlasDatabase> {
  const filePath = resolveFilePath(spaceId);
  try {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    const rawText = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(rawText);
    return sanitizeAtlasDatabase(parsed);
  } catch {
    const initial = createDefaultUserAtlas(false);
    await writeUserAtlasToDisk(initial, spaceId);
    return initial;
  }
}

/** 原子化写入用户私人图鉴数据库，防止并发或中断导致 JSON 损坏 */
export async function writeUserAtlasToDisk(
  data: UserAtlasDatabase,
  spaceId?: string
): Promise<UserAtlasDatabase> {
  const filePath = resolveFilePath(spaceId);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const normalized: UserAtlasDatabase = {
    ...sanitizeAtlasDatabase(data),
    updatedAt: new Date().toISOString(),
  };
  const tempPath = `${filePath}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(normalized, null, 2), "utf-8");
  await fs.rename(tempPath, filePath);
  return normalized;
}
