/** @type {import('next').NextConfig} */
const isCfStaticExport = process.env.CF_STATIC_EXPORT === "1";

const nextConfig = {
  ...(isCfStaticExport ? { output: "export", trailingSlash: true } : {}),
  images: {
    // 使用自定义编辑部封面组件渲染外部与本地上传图片，避免外部域名阻断
    unoptimized: true,
  },
};

export default nextConfig;
