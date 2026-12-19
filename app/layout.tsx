import type { Metadata } from "next";
import { Noto_Sans_KR, Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/auth/auth-context";

const notoSansKr = Noto_Sans_KR({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-sans",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-metric",
});

export const metadata: Metadata = {
  title: "FIN:SIGHT — AI 기반 국내 상장기업 재무분석 및 기업가치 평가",
  description:
    "금융감독원 OpenDART API와 Google Gemini AI를 활용한 국내 상장기업 재무제표 분석, 재무비율 비교 및 PER 기반 기업가치 평가 서비스",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className={`${notoSansKr.variable} ${inter.variable}`}>
      <body className="min-h-screen bg-white text-[#0F172A] font-sans antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
