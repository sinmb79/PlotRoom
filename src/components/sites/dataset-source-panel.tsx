import type { DatasetRecord } from "@/features/blocks/types";
import {
  disconnectDataSourceAction,
  pauseDataSourceAction,
  resumeDataSourceAction,
  syncGoogleSheetNowAction,
} from "@/features/data-sources/actions";
import type { DataSourceRecord } from "@/features/datasets/types";

import { GoogleSheetForm } from "@/components/sites/google-sheet-form";

type DatasetSourcePanelProps = {
  siteId: string;
  dataset: DatasetRecord;
  dataSource?: DataSourceRecord;
};

export function DatasetSourcePanel({
  siteId,
  dataset,
  dataSource,
}: DatasetSourcePanelProps) {
  return (
    <section className="mt-4 rounded-[1.5rem] border border-black/10 bg-white/70 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted-ink)]">
            Google Sheets
          </p>
          <p className="mt-2 text-sm leading-6 text-[var(--muted-ink)]">
            공개된 시트를 연결하면 이 데이터셋이 자동으로 갱신됩니다.
          </p>
        </div>
        <span className="rounded-full bg-[var(--panel)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted-ink)]">
          {resolveSourceBadge(dataSource, dataset.source_type)}
        </span>
      </div>

      {dataSource ? (
        <div className="mt-4 space-y-4">
          <div className="rounded-[1.25rem] border border-black/10 bg-[var(--panel)] p-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={dataSource.sync_status} />
              {dataSource.sync_state === "syncing" ? (
                <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                  Syncing
                </span>
              ) : null}
            </div>

            <p className="mt-3 break-all text-sm text-[var(--ink)]">
              {dataSource.source_url}
            </p>

            <div className="mt-4 grid gap-3 text-sm text-[var(--muted-ink)] md:grid-cols-2">
              <p>마지막 성공: {formatRelativeTime(dataSource.last_successful_at)}</p>
              <p>다음 동기화: {formatRelativeTime(dataSource.next_fetch_at)}</p>
              <p>행 수: {dataSource.last_row_count.toLocaleString("ko-KR")}</p>
              <p>주기: {formatInterval(dataSource.poll_interval_minutes)}</p>
            </div>

            {dataSource.last_error ? (
              <div className="mt-4 rounded-2xl border border-[var(--warning)]/20 bg-[var(--warning)]/8 px-4 py-3 text-sm text-[var(--warning)]">
                {dataSource.last_error}
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <ActionForm
              action={syncGoogleSheetNowAction}
              siteId={siteId}
              sourceId={dataSource.id}
              label="Sync now"
            />

            {dataSource.sync_status === "active" ? (
              <ActionForm
                action={pauseDataSourceAction}
                siteId={siteId}
                sourceId={dataSource.id}
                label="Pause"
                variant="secondary"
              />
            ) : (
              <ActionForm
                action={resumeDataSourceAction}
                siteId={siteId}
                sourceId={dataSource.id}
                label="Resume"
                variant="secondary"
              />
            )}

            <form action={disconnectDataSourceAction}>
              <input type="hidden" name="siteId" value={siteId} />
              <input type="hidden" name="sourceId" value={dataSource.id} />
              <input type="hidden" name="datasetId" value={dataset.id} />
              <button
                type="submit"
                className="rounded-full border border-[var(--warning)]/30 px-4 py-2 text-xs font-semibold text-[var(--warning)]"
              >
                Disconnect
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <GoogleSheetForm siteId={siteId} datasetId={dataset.id} />
          <div className="rounded-[1.25rem] border border-dashed border-black/10 bg-[var(--panel)] px-4 py-3 text-sm leading-7 text-[var(--muted-ink)]">
            시트를 연결하려면 Google Sheets에서 공유를 열고
            &quot;링크가 있는 모든 사용자&quot;와 &quot;뷰어&quot;로 설정해 주세요.
          </div>
        </div>
      )}
    </section>
  );
}

function ActionForm({
  action,
  siteId,
  sourceId,
  label,
  variant = "primary",
}: {
  action: (formData: FormData) => Promise<void>;
  siteId: string;
  sourceId: string;
  label: string;
  variant?: "primary" | "secondary";
}) {
  return (
    <form action={action}>
      <input type="hidden" name="siteId" value={siteId} />
      <input type="hidden" name="sourceId" value={sourceId} />
      <button
        type="submit"
        className={
          variant === "primary"
            ? "rounded-full bg-[var(--accent-strong)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)]"
            : "rounded-full border border-black/10 px-4 py-2 text-xs font-semibold text-[var(--ink)]"
        }
      >
        {label}
      </button>
    </form>
  );
}

function StatusBadge({
  status,
}: {
  status: DataSourceRecord["sync_status"];
}) {
  const styles =
    status === "active"
      ? "bg-[rgba(72,126,85,0.12)] text-[#355127]"
      : status === "paused"
        ? "bg-[rgba(215,179,84,0.18)] text-[var(--accent-deep)]"
        : status === "error"
          ? "bg-[var(--warning)]/10 text-[var(--warning)]"
          : "bg-white text-[var(--muted-ink)]";

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] ${styles}`}>
      {status}
    </span>
  );
}

function resolveSourceBadge(
  dataSource: DataSourceRecord | undefined,
  sourceType: DatasetRecord["source_type"],
) {
  if (dataSource) {
    return "Google Sheets";
  }

  if (sourceType === "csv") {
    return "CSV";
  }

  if (sourceType === "manual") {
    return "Manual";
  }

  return "Dataset";
}

function formatInterval(minutes: number) {
  if (minutes < 60) {
    return `${minutes}분마다`;
  }

  if (minutes % 60 === 0) {
    return `${minutes / 60}시간마다`;
  }

  return `${minutes}분마다`;
}

function formatRelativeTime(value: string | null) {
  if (!value) {
    return "-";
  }

  const deltaSeconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);

  if (deltaSeconds < 0) {
    return new Date(value).toLocaleString("ko-KR");
  }

  if (deltaSeconds < 60) {
    return "방금 전";
  }

  if (deltaSeconds < 3600) {
    return `${Math.floor(deltaSeconds / 60)}분 전`;
  }

  if (deltaSeconds < 86400) {
    return `${Math.floor(deltaSeconds / 3600)}시간 전`;
  }

  return new Date(value).toLocaleDateString("ko-KR");
}
