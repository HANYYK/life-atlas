import type { Config } from "tailwindcss";

/** 让 CSS 变量颜色也支持 Tailwind 透明度修饰符（如 text-ink/40） */
const v = (name: string) =>
  (({ opacityValue }: { opacityValue?: string }) =>
    opacityValue === undefined || opacityValue === "1"
      ? `var(${name})`
      : `color-mix(in srgb, var(${name}) calc(${opacityValue} * 100%), transparent)`) as unknown as string;

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: v("--bg-canvas"),
        surface: v("--bg-surface"),
        subtle: v("--bg-subtle"),
        ink: {
          DEFAULT: v("--ink-primary"),
          secondary: v("--ink-secondary"),
          muted: v("--ink-muted"),
        },
        accent: {
          moss: v("--accent-moss"),
          "moss-soft": v("--accent-moss-soft"),
          slate: v("--accent-slate"),
          "slate-soft": v("--accent-slate-soft"),
          ochre: v("--accent-ochre"),
          "ochre-soft": v("--accent-ochre-soft"),
        },
        hairline: v("--border-hairline"),
      },
      fontFamily: {
        serif: [
          "var(--font-display)",
          '"Noto Serif SC"',
          '"Songti SC"',
          '"STSong"',
          "Georgia",
          "serif",
        ],
        sans: [
          "var(--font-sans)",
          '"PingFang SC"',
          '"Hiragino Sans GB"',
          '"Microsoft YaHei"',
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
      },
      keyframes: {
        marquee: {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(-100%)" },
        },
        "ink-pulse": {
          "0%, 100%": { transform: "scale(1)", opacity: "0.55" },
          "50%": { transform: "scale(1.6)", opacity: "0" },
        },
      },
      animation: {
        marquee: "marquee 40s linear infinite",
        "ink-pulse": "ink-pulse 2.4s cubic-bezier(0.22,1,0.36,1) infinite",
      },
      transitionTimingFunction: {
        editorial: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      boxShadow: {
        paper: "0 1px 3px rgba(28, 27, 24, 0.04), 0 8px 24px -12px rgba(28, 27, 24, 0.06)",
        elevated: "0 12px 40px -12px rgba(28, 27, 24, 0.14)",
        print:
          "0 1px 0 rgba(255,255,255,0.6) inset, 0 1px 2px rgba(28,27,24,0.06), 0 18px 40px -24px rgba(28,27,24,0.28)",
      },
    },
  },
  plugins: [],
};

export default config;
