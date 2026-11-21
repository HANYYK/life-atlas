import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-28 text-center space-y-4">
      <p className="font-serif text-xs uppercase tracking-[0.25em] text-ink-muted">
        404 · UNCHARTED PAGE
      </p>
      <h1 className="font-serif text-3xl text-ink">
        这页地图尚是一片留白
      </h1>
      <p className="text-sm text-ink-secondary max-w-md mx-auto">
        你访问的页面地址不存在或已被移动。不妨回到首页继续翻阅你的人生图鉴。
      </p>
      <div className="pt-2">
        <Link
          href="/"
          className="inline-block px-5 py-2.5 text-xs sm:text-sm rounded bg-accent-moss text-white"
        >
          返回图鉴首页
        </Link>
      </div>
    </div>
  );
}
