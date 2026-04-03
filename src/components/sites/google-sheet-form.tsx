"use client";

import { useActionState } from "react";

import { SubmitButton } from "@/components/auth/submit-button";
import { connectGoogleSheetAction } from "@/features/data-sources/actions";
import type { DataSourceActionState } from "@/features/datasets/types";

type GoogleSheetFormProps = {
  siteId: string;
  datasetId: string;
  defaultSourceUrl?: string;
  defaultPollInterval?: number;
};

const initialState: DataSourceActionState = {};

const pollOptions = [
  { value: 10, label: "10분" },
  { value: 15, label: "15분" },
  { value: 30, label: "30분" },
  { value: 60, label: "1시간" },
  { value: 180, label: "3시간" },
  { value: 720, label: "12시간" },
  { value: 1440, label: "24시간" },
];

export function GoogleSheetForm({
  siteId,
  datasetId,
  defaultSourceUrl = "",
  defaultPollInterval = 60,
}: GoogleSheetFormProps) {
  const [state, formAction] = useActionState(connectGoogleSheetAction, initialState);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="siteId" value={siteId} />
      <input type="hidden" name="datasetId" value={datasetId} />
      <label className="block space-y-2 text-sm">
        <span className="font-medium text-[var(--ink)]">Google Sheets URL</span>
        <input
          type="url"
          name="sourceUrl"
          defaultValue={defaultSourceUrl}
          placeholder="https://docs.google.com/spreadsheets/d/..."
          className="w-full rounded-2xl border border-black/10 bg-white px-4 py-3 outline-none transition focus:border-[var(--accent-strong)]"
        />
      </label>

      <label className="block space-y-2 text-sm">
        <span className="font-medium text-[var(--ink)]">업데이트 주기</span>
        <select
          name="pollIntervalMinutes"
          defaultValue={String(defaultPollInterval)}
          className="w-full rounded-2xl border border-black/10 bg-white px-4 py-3 outline-none transition focus:border-[var(--accent-strong)]"
        >
          {pollOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      {state?.message ? (
        <p
          className={`rounded-2xl border px-4 py-3 text-sm ${
            state.status === "success"
              ? "border-[rgba(72,126,85,0.18)] bg-[rgba(72,126,85,0.08)] text-[#355127]"
              : "border-[var(--warning)]/20 bg-[var(--warning)]/8 text-[var(--warning)]"
          }`}
        >
          {state.message}
        </p>
      ) : null}

      <SubmitButton
        idleLabel="Connect & Sync"
        pendingLabel="연결 중..."
      />
    </form>
  );
}
