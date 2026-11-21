/**
 * 移动端与云端通用图片轻量压缩工具
 * 自动将手机相册拍摄的数 MB 大图在本地平滑压缩为适合网页画册阅读与 Cloudflare D1 免费层持久化的尺寸（最长边 <= 1400px）。
 */
export async function compressImageForUpload(file: File): Promise<File> {
  // GIF 动图或小于 350KB 的图片保持原样
  if (file.type === "image/gif" || file.size <= 350 * 1024) {
    return file;
  }

  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("读取图片失败"));
      reader.readAsDataURL(file);
    });

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("解析图片失败"));
      el.src = dataUrl;
    });

    const MAX_DIM = 1400;
    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;

    if (width > MAX_DIM || height > MAX_DIM) {
      const ratio = Math.min(MAX_DIM / width, MAX_DIM / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", 0.82)
    );

    if (!blob || blob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}.jpg`, {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } catch {
    return file;
  }
}

/**
 * 读取当前浏览器的私人同步空间标识，用于云端多用户完全私密隔离
 */
export function getAtlasSpaceHeader(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const spaceId = localStorage.getItem("life-atlas-space-id-v1");
  return spaceId ? { "X-Atlas-Space": spaceId } : {};
}
