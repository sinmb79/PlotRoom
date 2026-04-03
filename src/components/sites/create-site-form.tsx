"use client";

import { useActionState, useState } from "react";

import { SubmitButton } from "@/components/auth/submit-button";
import { createSiteAction } from "@/features/sites/actions";
import type { CreateSiteFormState } from "@/features/sites/schema";
import type { TemplateDefinition } from "@/features/templates/types";
import { toSlug } from "@/lib/utils/slug";

type CreateSiteFormProps = {
  templates: TemplateDefinition[];
};

const initialState: CreateSiteFormState = {};

export function CreateSiteForm({ templates }: CreateSiteFormProps) {
  const [state, formAction] = useActionState(createSiteAction, initialState);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState(
    templates[0]?.templateId ?? "",
  );

  return (
    <form
      action={formAction}
      className="space-y-6 rounded-[2rem] border border-black/10 bg-white/80 p-8 shadow-[0_18px_60px_rgba(35,31,24,0.08)]"
    >
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted-ink)]">
          Phase 2
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)]">
          템플릿에서 첫 사이트 만들기
        </h1>
        <p className="max-w-2xl text-sm leading-7 text-[var(--muted-ink)]">
          빈 페이지에서 시작하지 않습니다. 제목과 슬러그를 정하고, 템플릿 하나를
          고르면 사이트, 홈 페이지, 블록, 샘플 데이터까지 함께 생성됩니다.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="title" className="text-sm font-medium text-[var(--ink)]">
            사이트 제목
          </label>
          <input
            id="title"
            name="title"
            value={title}
            onChange={(event) => {
              const nextTitle = event.target.value;
              setTitle(nextTitle);

              if (!slugTouched) {
                setSlug(toSlug(nextTitle));
              }
            }}
            placeholder="예: 명범의 데이터 방"
            className="w-full rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3 text-sm outline-none transition focus:border-[var(--accent-strong)] focus:bg-white"
          />
          {state?.errors?.title?.map((error) => (
            <p key={error} className="text-xs text-[var(--warning)]">
              {error}
            </p>
          ))}
        </div>

        <div className="space-y-2">
          <label htmlFor="slug" className="text-sm font-medium text-[var(--ink)]">
            공개 슬러그
          </label>
          <input
            id="slug"
            name="slug"
            value={slug}
            onChange={(event) => {
              setSlugTouched(true);
              setSlug(toSlug(event.target.value));
            }}
            placeholder="예: my-data-room"
            className="w-full rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3 text-sm outline-none transition focus:border-[var(--accent-strong)] focus:bg-white"
          />
          <p className="text-xs text-[var(--muted-ink)]">공개 주소는 `/s/{slug || "your-slug"}` 형태로 생성됩니다.</p>
          {state?.errors?.slug?.map((error) => (
            <p key={error} className="text-xs text-[var(--warning)]">
              {error}
            </p>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="subtitle"
          className="text-sm font-medium text-[var(--ink)]"
        >
          소개 문구
        </label>
        <input
          id="subtitle"
          name="subtitle"
          placeholder="비워 두면 템플릿 기본 문구를 사용합니다."
          className="w-full rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3 text-sm outline-none transition focus:border-[var(--accent-strong)] focus:bg-white"
        />
        {state?.errors?.subtitle?.map((error) => (
          <p key={error} className="text-xs text-[var(--warning)]">
            {error}
          </p>
        ))}
      </div>

      <div className="space-y-3">
        <p className="text-sm font-medium text-[var(--ink)]">템플릿 선택</p>
        <input type="hidden" name="templateId" value={selectedTemplateId} />
        <div className="grid gap-4 lg:grid-cols-3">
          {templates.map((template) => {
            const isSelected = selectedTemplateId === template.templateId;

            return (
              <button
                key={template.templateId}
                type="button"
                onClick={() => setSelectedTemplateId(template.templateId)}
                className={`rounded-[1.75rem] border p-5 text-left transition ${
                  isSelected
                    ? "border-[var(--accent-strong)] bg-[rgba(232,184,94,0.14)] shadow-[0_16px_40px_rgba(35,31,24,0.07)]"
                    : "border-black/10 bg-[var(--panel)] hover:border-black/20 hover:bg-white"
                }`}
              >
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-ink)]">
                  {template.themeCode}
                </p>
                <p className="mt-3 text-xl font-semibold text-[var(--ink)]">
                  {template.label}
                </p>
                <p className="mt-3 text-sm leading-6 text-[var(--muted-ink)]">
                  {template.description}
                </p>
              </button>
            );
          })}
        </div>
        {state?.errors?.templateId?.map((error) => (
          <p key={error} className="text-xs text-[var(--warning)]">
            {error}
          </p>
        ))}
      </div>

      {state?.message ? (
        <p className="rounded-2xl border border-[var(--warning)]/20 bg-[var(--warning)]/8 px-4 py-3 text-sm text-[var(--warning)]">
          {state.message}
        </p>
      ) : null}

      <SubmitButton idleLabel="사이트 생성" pendingLabel="생성 중..." />
    </form>
  );
}
