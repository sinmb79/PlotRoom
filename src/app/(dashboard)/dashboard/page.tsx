import Link from "next/link";

import { getCurrentUserSites } from "@/features/sites/queries";

const roadmap = [
  {
    phase: "Phase 1",
    title: "앱 골격",
    detail: "Next.js, Supabase SSR, 인증 폼, 대시보드 셸",
    status: "done",
  },
  {
    phase: "Phase 2",
    title: "사이트와 페이지",
    detail: "템플릿 선택, 사이트 생성, 페이지 CRUD, publish 상태",
    status: "done",
  },
  {
    phase: "Phase 3-6",
    title: "블록, 데이터, 공개 렌더링",
    detail: "블록 편집, 데이터셋, 공개 URL, 방명록 운영",
    status: "in-progress",
  },
];

export default async function DashboardPage() {
  const { sites, error } = await getCurrentUserSites();

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-black/10 bg-white/75 p-8 shadow-[0_20px_70px_rgba(35,31,24,0.08)]">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted-ink)]">
          Current status
        </p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink)]">
          이제부터는 실제로 공개할 수 있는 공간을 다듬는 구간입니다.
        </h2>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--muted-ink)]">
          로그인과 템플릿 생성은 이미 붙었습니다. 지금부터의 핵심은 블록과 데이터,
          공개 렌더러, 방명록이 한 흐름으로 이어지게 만드는 것입니다.
        </p>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-[2rem] border border-black/10 bg-white/75 p-6 shadow-[0_16px_50px_rgba(35,31,24,0.07)]">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-ink)]">
            Development roadmap
          </p>
          <div className="mt-5 space-y-4">
            {roadmap.map((item) => (
              <article
                key={item.phase}
                className="rounded-[1.5rem] border border-black/10 bg-[var(--panel)] p-4"
              >
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted-ink)]">
                      {item.phase}
                    </p>
                    <p className="mt-1 text-lg font-semibold text-[var(--ink)]">
                      {item.title}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] ${
                      item.status === "done"
                        ? "bg-[rgba(111,145,99,0.18)] text-[#355127]"
                        : "bg-[rgba(232,184,94,0.22)] text-[var(--accent-deep)]"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-6 text-[var(--muted-ink)]">
                  {item.detail}
                </p>
              </article>
            ))}
          </div>
        </div>

        <div className="rounded-[2rem] border border-black/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.88),rgba(247,240,231,0.9))] p-6 shadow-[0_16px_50px_rgba(35,31,24,0.07)]">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-ink)]">
            Product principle
          </p>
          <blockquote className="mt-4 text-xl font-semibold leading-9 tracking-tight text-[var(--ink)]">
            공개배포는 단지 URL을 여는 일이 아니라,
            <br />
            사람이 들어가 머물 수 있게 만드는 일입니다.
          </blockquote>
          <div className="mt-6 space-y-4 text-sm leading-7 text-[var(--muted-ink)]">
            <p>
              이 제품은 예쁜 랜딩을 넘어서, 데이터와 기록과 방문 흔적이 함께 살아
              있는 개인 공간을 만들기 위해 존재합니다.
            </p>
            <p>
              그래서 남은 개발도 기능 수보다, 첫 공개 경험이 매끄러운지에 더
              집중합니다.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-[2rem] border border-black/10 bg-white/80 p-6 shadow-[0_16px_50px_rgba(35,31,24,0.07)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-ink)]">
              Your sites
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[var(--ink)]">
              템플릿에서 시작한 내 공간들
            </h2>
          </div>
          <Link
            href="/dashboard/sites/new"
            className="rounded-full bg-[var(--accent-strong)] px-5 py-3 text-sm font-semibold text-[var(--accent-ink)] transition hover:brightness-105"
          >
            새 사이트 만들기
          </Link>
        </div>

        {error ? (
          <div className="mt-5 rounded-[1.5rem] border border-[var(--warning)]/20 bg-[var(--warning)]/8 p-4 text-sm leading-7 text-[var(--warning)]">
            사이트 목록을 읽지 못했습니다. Supabase 환경 변수와 마이그레이션
            적용 여부를 먼저 확인해 주세요.
          </div>
        ) : sites.length === 0 ? (
          <div className="mt-5 rounded-[1.5rem] border border-dashed border-black/10 bg-[var(--panel)] p-6 text-sm leading-7 text-[var(--muted-ink)]">
            아직 생성된 사이트가 없습니다. 이제부터는 문서가 아니라, 실제로
            들어가 볼 수 있는 공간을 만들 차례입니다.
          </div>
        ) : (
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {sites.map((site) => (
              <Link
                key={site.id}
                href={`/dashboard/sites/${site.id}/editor`}
                className="rounded-[1.75rem] border border-black/10 bg-[var(--panel)] p-5 transition hover:border-black/20 hover:bg-white"
              >
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-lg font-semibold text-[var(--ink)]">
                      {site.title}
                    </p>
                    <p className="mt-1 text-sm text-[var(--muted-ink)]">
                      {site.subtitle || "설명 없음"}
                    </p>
                  </div>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                    {site.is_published ? "Published" : "Draft"}
                  </span>
                </div>
                <p className="mt-4 text-xs uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                  /s/{site.slug}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
