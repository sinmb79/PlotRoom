import Link from "next/link";
import type { ReactNode } from "react";

import { LogoutForm } from "@/components/dashboard/logout-form";
import { SidebarLink } from "@/components/dashboard/sidebar-link";
import { requireUser } from "@/lib/auth/session";

type DashboardLayoutProps = {
  children: ReactNode;
};

export default async function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  const user = await requireUser();

  return (
    <main className="min-h-[calc(100vh-73px)] bg-[linear-gradient(180deg,rgba(255,255,255,0.4),rgba(255,255,255,0))] px-6 py-8">
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="rounded-[2rem] border border-black/10 bg-white/70 p-5 shadow-[0_18px_60px_rgba(35,31,24,0.08)] backdrop-blur">
          <div className="mb-6 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted-ink)]">
              Dashboard Shell
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--ink)]">
              {user.user_metadata.display_name ?? user.email ?? "Builder"}
            </h1>
            <p className="text-sm leading-6 text-[var(--muted-ink)]">
              지금 단계는 인증과 편집 셸을 고정하는 구간입니다. 사이트 생성과
              블록 편집은 다음 Phase에서 붙습니다.
            </p>
          </div>

          <div className="space-y-3">
            <SidebarLink
              href="/dashboard"
              label="개요"
              hint="현재 골격과 다음 작업을 봅니다."
            />
            <SidebarLink
              href="/dashboard/sites/new"
              label="새 사이트"
              hint="템플릿 기반 생성은 다음 단계에서 연결됩니다."
            />
          </div>

          <div className="mt-8 rounded-[1.5rem] border border-dashed border-black/10 bg-[var(--panel)] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted-ink)]">
              Public Route
            </p>
            <Link
              href="/"
              className="mt-2 block text-sm font-medium text-[var(--accent-deep)] underline decoration-[var(--accent-strong)] underline-offset-4"
            >
              랜딩으로 돌아가기
            </Link>
          </div>

          <div className="mt-6">
            <LogoutForm />
          </div>
        </aside>

        <section>{children}</section>
      </div>
    </main>
  );
}
