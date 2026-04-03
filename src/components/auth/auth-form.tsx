"use client";

import Link from "next/link";
import { useActionState } from "react";

import { SubmitButton } from "@/components/auth/submit-button";
import type { AuthFormState } from "@/features/auth/form-state";

type AuthField = {
  id: string;
  label: string;
  name: string;
  type: "text" | "email" | "password";
  placeholder: string;
};

type AuthFormProps = {
  action: (
    state: AuthFormState | undefined,
    formData: FormData,
  ) => Promise<AuthFormState | undefined>;
  fields: AuthField[];
  title: string;
  description: string;
  submitLabel: string;
  pendingLabel: string;
  footerLabel: string;
  footerHref: string;
  footerLinkText: string;
};

const initialState: AuthFormState = {};

export function AuthForm({
  action,
  fields,
  title,
  description,
  submitLabel,
  pendingLabel,
  footerLabel,
  footerHref,
  footerLinkText,
}: AuthFormProps) {
  const [state, formAction] = useActionState(action, initialState);

  return (
    <div className="w-full max-w-md rounded-[2rem] border border-black/10 bg-white/90 p-8 shadow-[0_24px_80px_rgba(35,31,24,0.12)] backdrop-blur">
      <div className="mb-8 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--muted-ink)]">
          MiniHome Data Builder
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)]">
          {title}
        </h1>
        <p className="text-sm leading-6 text-[var(--muted-ink)]">
          {description}
        </p>
      </div>

      <form action={formAction} className="space-y-5">
        {fields.map((field) => (
          <div key={field.id} className="space-y-2">
            <label
              htmlFor={field.id}
              className="text-sm font-medium text-[var(--ink)]"
            >
              {field.label}
            </label>
            <input
              id={field.id}
              name={field.name}
              type={field.type}
              placeholder={field.placeholder}
              className="w-full rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3 text-sm text-[var(--ink)] outline-none transition placeholder:text-[var(--muted-ink)] focus:border-[var(--accent-strong)] focus:bg-white"
            />
            {state?.errors?.[field.name]?.map((error) => (
              <p key={error} className="text-xs text-[var(--warning)]">
                {error}
              </p>
            ))}
          </div>
        ))}

        {state?.message ? (
          <p className="rounded-2xl border border-[var(--warning)]/20 bg-[var(--warning)]/8 px-4 py-3 text-sm text-[var(--warning)]">
            {state.message}
          </p>
        ) : null}

        <SubmitButton idleLabel={submitLabel} pendingLabel={pendingLabel} />
      </form>

      <p className="mt-6 text-sm text-[var(--muted-ink)]">
        {footerLabel}{" "}
        <Link
          href={footerHref}
          className="font-semibold text-[var(--accent-deep)] underline decoration-[var(--accent-strong)] underline-offset-4"
        >
          {footerLinkText}
        </Link>
      </p>
    </div>
  );
}
