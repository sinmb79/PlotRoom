import type { ReactNode } from "react";

import { getCurrentUser } from "@/lib/auth/session";

type AuthLayoutProps = {
  children: ReactNode;
};

export default async function AuthLayout({ children }: AuthLayoutProps) {
  const user = await getCurrentUser();

  if (user) {
    return children;
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--background)] px-6 py-12">
      <div className="absolute inset-x-0 top-0 h-[28rem] bg-[radial-gradient(circle_at_top_left,rgba(241,193,99,0.34),transparent_45%),radial-gradient(circle_at_top_right,rgba(123,168,160,0.24),transparent_35%)]" />
      <div className="absolute inset-x-0 bottom-0 h-[18rem] bg-[radial-gradient(circle_at_bottom,rgba(96,120,87,0.18),transparent_45%)]" />
      <div className="relative mx-auto flex min-h-[calc(100vh-6rem)] max-w-6xl items-center justify-between gap-12">
        <div className="hidden max-w-xl space-y-6 lg:block">
          <div className="inline-flex rounded-full border border-black/10 bg-white/70 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted-ink)]">
            22B Labs · The 4th Path
          </div>
          <h2 className="max-w-lg text-5xl font-semibold leading-[1.05] tracking-tight text-[var(--ink)]">
            데이터가 차갑지 않게 머무는 개인 공간.
          </h2>
          <p className="max-w-xl text-lg leading-8 text-[var(--muted-ink)]">
            PlotRoom은 글, 숫자, 방문 흔적을 한 방에 모으기 위한
            도구입니다. 우리는 더 많은 기능보다, 더 선명한 첫 경험을 먼저
            만듭니다.
          </p>
          <div className="grid max-w-xl grid-cols-2 gap-4">
            <div className="rounded-[1.75rem] border border-black/10 bg-white/75 p-5 shadow-[0_16px_40px_rgba(35,31,24,0.08)]">
              <p className="text-sm font-medium text-[var(--muted-ink)]">
                Template-first
              </p>
              <p className="mt-2 text-xl font-semibold text-[var(--ink)]">
                빈 캔버스 없이 시작
              </p>
            </div>
            <div className="rounded-[1.75rem] border border-black/10 bg-white/75 p-5 shadow-[0_16px_40px_rgba(35,31,24,0.08)]">
              <p className="text-sm font-medium text-[var(--muted-ink)]">
                Public identity
              </p>
              <p className="mt-2 text-xl font-semibold text-[var(--ink)]">
                공개형 데이터 미니홈피
              </p>
            </div>
          </div>
        </div>

        <div className="w-full lg:w-auto">{children}</div>
      </div>
    </div>
  );
}
