import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "var(--bg-canvas)",
        surface: "var(--bg-surface)",
        subtle: "var(--bg-subtle)",
        ink: {
          DEFAULT: "var(--ink-primary)",
          secondary: "var(--ink-secondary)",
          muted: "var(--ink-muted)",
        },
        accent: {
          moss: "var(--accent-moss)",
          "moss-soft": "var(--accent-moss-soft)",
          slate: "var(--accent-slate)",
          "slate-soft": "var(--accent-slate-soft)",
          ochre: "var(--accent-ochre)",
          "ochre-soft": "var(--accent-ochre-soft)",
        },
        hairline: "var(--border-hairline)",
      },
      fontFamily: {
        serif: [
          '"Cormorant Garamond"',
          '"Playfair Display"',
          '"Noto Serif SC"',
          '"Songti SC"',
          '"STSong"',
          "Georgia",
          "serif",
        ],
        sans: [
          '"Inter"',
          '"PingFang SC"',
          '"Hiragino Sans GB"',
          '"Microsoft YaHei"',
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
      },
      boxShadow: {
        paper: "0 1px 3px rgba(28, 27, 24, 0.04), 0 8px 24px -12px rgba(28, 27, 24, 0.06)",
        elevated: "0 12px 40px -12px rgba(28, 27, 24, 0.14)",
      },
    },
  },
  plugins: [],
};

export default config;
