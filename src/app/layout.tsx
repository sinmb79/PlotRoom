import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  title: "PlotRoom",
  description: "데이터와 기록과 방문 흔적이 함께 사는 공개형 개인 공간 빌더",
};

type RootLayoutProps = {
  children: ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="ko">
      <body>
        <div className="min-h-screen">
          <header className="sticky top-0 z-30 border-b border-black/5 bg-[var(--background)]/85 backdrop-blur">
            <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
              <Link href="/" className="space-y-0.5">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--muted-ink)]">
                  22B Labs
                </p>
                <p className="text-sm font-semibold text-[var(--ink)]">
                  PlotRoom
                </p>
              </Link>
              <nav className="flex items-center gap-3 text-sm">
                <Link
                  href="/login"
                  className="rounded-full border border-black/10 px-4 py-2 text-[var(--muted-ink)] transition hover:border-black/20 hover:bg-white"
                >
                  로그인
                </Link>
                <Link
                  href="/signup"
                  className="rounded-full bg-[var(--accent-strong)] px-4 py-2 font-semibold text-[var(--accent-ink)] transition hover:brightness-105"
                >
                  시작하기
                </Link>
              </nav>
            </div>
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
