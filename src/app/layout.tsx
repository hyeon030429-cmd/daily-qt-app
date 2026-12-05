import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "청년부 매일 QT",
  description: "하루 3분, 말씀과 함께하는 매일 묵상",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "매일 QT",
  },
  icons: {
    icon: "/icon-192x192.png",
    apple: "/icon-192x192.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className={`${inter.className} bg-slate-100 text-slate-900 antialiased`}>
        {/* 모바일 앱 비율(최대 너비 448px)로 중앙 정렬 */}
        <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-white shadow-sm">
          {children}
        </div>
      </body>
    </html>
  );
}