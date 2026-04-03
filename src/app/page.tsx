import Link from "next/link";

import { getCurrentUser } from "@/lib/auth/session";

const pillars = [
  {
    title: "Minihome feeling",
    body: "기록이 화면이 되기 전에 먼저 공간이 됩니다. 개인 페이지가 대시보드처럼 보이지 않게 설계합니다.",
  },
  {
    title: "Data blocks first",
    body: "텍스트 옆에 숫자를 붙이는 수준이 아니라, 차트와 테이블이 핵심 블록으로 들어옵니다.",
  },
  {
    title: "Template-first UX",
    body: "초보자는 자유보다 출발점이 더 중요합니다. 빈 캔버스 대신 바로 살아 있는 구조를 제공합니다.",
  },
];

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <main className="bg-[var(--background)]">
      <section className="relative overflow-hidden px-6 py-20">
        <div className="absolute inset-x-0 top-0 h-[32rem] bg-[radial-gradient(circle_at_top_left,rgba(241,193,99,0.36),transparent_40%),radial-gradient(circle_at_top_right,rgba(89,138,127,0.22),transparent_28%),linear-gradient(180deg,rgba(255,255,255,0.65),transparent)]" />
        <div className="relative mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
          <div className="space-y-8">
            <div className="inline-flex rounded-full border border-black/10 bg-white/75 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted-ink)] shadow-[0_12px_30px_rgba(35,31,24,0.08)]">
              Public identity with living data
            </div>
            <div className="space-y-5">
              <h1 className="max-w-4xl text-5xl font-semibold leading-[1.02] tracking-tight text-[var(--ink)] md:text-7xl">
                데이터가 살아 있는
                <br />
                자기 방을 만드는 도구.
              </h1>
              <p className="max-w-2xl text-lg leading-8 text-[var(--muted-ink)]">
                PlotRoom은 글, 기록, 차트, 방문 흔적을 한곳에 묶어 공개형
                개인 페이지로 배포하는 빌더입니다. Notion처럼 구조적이되,
                훨씬 더 개인적이어야 합니다.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href={user ? "/dashboard" : "/signup"}
                className="rounded-full bg-[var(--accent-strong)] px-6 py-3 text-sm font-semibold text-[var(--accent-ink)] transition hover:brightness-105"
              >
                {user ? "대시보드 열기" : "지금 시작하기"}
              </Link>
              <Link
                href="/login"
                className="rounded-full border border-black/10 bg-white/80 px-6 py-3 text-sm font-semibold text-[var(--ink)] transition hover:border-black/20 hover:bg-white"
              >
                로그인
              </Link>
            </div>
          </div>

          <div className="rounded-[2rem] border border-black/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.9),rgba(249,244,236,0.92))] p-6 shadow-[0_24px_90px_rgba(35,31,24,0.14)]">
            <div className="grid gap-4">
              <div className="rounded-[1.75rem] border border-black/10 bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-ink)]">
                  MVP Focus
                </p>
                <p className="mt-3 text-2xl font-semibold text-[var(--ink)]">
                  한 명이 10분 안에
                  <br />
                  자기 공간을 공개한다.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-[1.5rem] border border-black/10 bg-[var(--panel)] p-4">
                  <p className="text-xs font-medium text-[var(--muted-ink)]">
                    Included now
                  </p>
                  <p className="mt-2 text-lg font-semibold text-[var(--ink)]">
                    Auth + dashboard shell
                  </p>
                </div>
                <div className="rounded-[1.5rem] border border-black/10 bg-[var(--panel)] p-4">
                  <p className="text-xs font-medium text-[var(--muted-ink)]">
                    Coming next
                  </p>
                  <p className="mt-2 text-lg font-semibold text-[var(--ink)]">
                    Site / page / block CRUD
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="grid gap-5 lg:grid-cols-3">
          {pillars.map((pillar) => (
            <article
              key={pillar.title}
              className="rounded-[1.75rem] border border-black/10 bg-white/70 p-6 shadow-[0_16px_40px_rgba(35,31,24,0.06)]"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-ink)]">
                {pillar.title}
              </p>
              <p className="mt-4 text-base leading-7 text-[var(--ink)]">
                {pillar.body}
              </p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
