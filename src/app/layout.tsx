import type { Metadata, Viewport } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { AtlasProvider } from "@/context/AtlasContext";
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/instrument-sans/index.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "人生图鉴 Life Atlas — 你想怎样度过这一生？",
  description:
    "一张不断生长的人生地图。发现值得体验的生活，建立属于自己的人生清单，留下真实的人生档案。",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "人生图鉴",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F6F3EC" },
    { media: "(prefers-color-scheme: dark)", color: "#151513" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-CN"
      data-theme="warm-paper"
    >
      <body className="font-sans antialiased">
        {/* 纸张颗粒：固定在最上层的极淡噪点，赋予屏幕印刷品质感 */}
        <div aria-hidden="true" className="paper-grain" />
        <AtlasProvider>
          <AppShell>{children}</AppShell>
        </AtlasProvider>
      </body>
    </html>
  );
}
