import { createHash } from "node:crypto";

import { parseDelimitedText, inferColumns, rowsToJson } from "@/features/datasets/csv";
import type {
  DataSourceRecord,
  DataSourceSyncStatus,
} from "@/features/datasets/types";

const MAX_ROWS = 10_000;
const MAX_COLUMNS = 50;
const MAX_CSV_BYTES = 5 * 1024 * 1024;
const LOCK_STALE_MS = 15 * 60 * 1000;

type SupabaseLikeClient = any;

export type SyncGoogleSheetResult = {
  ok: boolean;
  changed: boolean;
  rowCount: number;
  message?: string;
};

export async function claimDataSourceSync(
  supabase: SupabaseLikeClient,
  sourceId: string,
) {
  const { data, error } = await supabase.rpc("claim_data_source_sync", {
    p_data_source_id: sourceId,
  });

  if (error) {
    throw new Error(error.message);
  }

  return Array.isArray(data) && data.length > 0;
}

export async function syncGoogleSheet(
  supabase: SupabaseLikeClient,
  dataSource: DataSourceRecord,
): Promise<SyncGoogleSheetResult> {
  const now = new Date();

  try {
    const response = await fetch(dataSource.fetch_url, {
      headers: {
        Accept: "text/csv,text/plain;q=0.9,*/*;q=0.8",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(resolveFetchErrorMessage(response.status));
    }

    const csvText = await response.text();
    const csvBytes = Buffer.byteLength(csvText, "utf8");

    if (csvBytes > MAX_CSV_BYTES) {
      throw new Error("CSV 파일이 너무 큽니다. 5MB 이하 시트만 연결해 주세요.");
    }

    const normalized = csvText.replace(/\r\n/g, "\n").trim();

    if (!normalized) {
      throw new Error("시트에 읽을 수 있는 데이터가 없습니다.");
    }

    const hash = createHash("sha256").update(normalized).digest("hex");

    if (hash === dataSource.last_hash) {
      await updateDataSourceState(supabase, dataSource.id, {
        sync_state: "idle",
        sync_started_at: null,
        sync_status: dataSource.sync_status === "paused" ? "paused" : "active",
        last_fetched_at: now.toISOString(),
        last_successful_at: now.toISOString(),
        next_fetch_at:
          dataSource.sync_status === "paused"
            ? null
            : computeNextFetchAt(now, dataSource.poll_interval_minutes),
        consecutive_errors: 0,
        last_error: null,
      });

      return {
        ok: true,
        changed: false,
        rowCount: dataSource.last_row_count,
        message: "변경된 데이터가 없어 동기화를 건너뛰었습니다.",
      };
    }

    const parsedTable = parseDelimitedText(normalized);
    const filteredRows = parsedTable.rows.filter((row) =>
      Object.values(row).some((value) => value.trim() !== ""),
    );
    const columns = inferColumns({
      headers: parsedTable.headers,
      rows: filteredRows,
    });

    if (columns.length === 0) {
      throw new Error("컬럼을 읽을 수 없습니다. 첫 줄에 헤더가 있는지 확인해 주세요.");
    }

    if (columns.length > MAX_COLUMNS) {
      throw new Error("컬럼 수가 너무 많습니다. 50개 이하만 지원합니다.");
    }

    if (filteredRows.length > MAX_ROWS) {
      throw new Error("행 수가 너무 많습니다. 10,000행 이하만 지원합니다.");
    }

    const rows = rowsToJson(filteredRows, columns);

    const { error: replaceError } = await supabase.rpc("replace_dataset_contents", {
      p_dataset_id: dataSource.dataset_id,
      p_schema_json: { columns },
      p_source_type: "google_sheets",
      p_rows: rows,
    });

    if (replaceError) {
      throw new Error(replaceError.message);
    }

    await updateDataSourceState(supabase, dataSource.id, {
      sync_state: "idle",
      sync_started_at: null,
      sync_status: dataSource.sync_status === "paused" ? "paused" : "active",
      last_fetched_at: now.toISOString(),
      last_successful_at: now.toISOString(),
      next_fetch_at:
        dataSource.sync_status === "paused"
          ? null
          : computeNextFetchAt(now, dataSource.poll_interval_minutes),
      last_hash: hash,
      last_row_count: rows.length,
      consecutive_errors: 0,
      last_error: null,
    });

    return {
      ok: true,
      changed: true,
      rowCount: rows.length,
      message: `${rows.length}개 행을 동기화했습니다.`,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Google Sheets 동기화 중 오류가 발생했습니다.";
    const nextErrorCount = dataSource.consecutive_errors + 1;
    const nextStatus = resolveFailureStatus(dataSource.sync_status, nextErrorCount);
    const nextFetchAt =
      nextStatus === "active"
        ? computeBackoffFetchAt(now, dataSource.poll_interval_minutes, nextErrorCount)
        : null;

    await updateDataSourceState(supabase, dataSource.id, {
      sync_state: "idle",
      sync_started_at: null,
      sync_status: nextStatus,
      last_fetched_at: now.toISOString(),
      next_fetch_at: nextFetchAt,
      consecutive_errors: nextErrorCount,
      last_error: message,
    });

    return {
      ok: false,
      changed: false,
      rowCount: dataSource.last_row_count,
      message,
    };
  }
}

export function isClaimStale(syncStartedAt: string | null) {
  if (!syncStartedAt) {
    return false;
  }

  return Date.now() - new Date(syncStartedAt).getTime() > LOCK_STALE_MS;
}

function computeNextFetchAt(now: Date, minutes: number) {
  return new Date(now.getTime() + minutes * 60_000).toISOString();
}

function computeBackoffFetchAt(now: Date, minutes: number, consecutiveErrors: number) {
  const multiplier = consecutiveErrors >= 3 ? 2 : 1;
  return new Date(now.getTime() + minutes * multiplier * 60_000).toISOString();
}

function resolveFailureStatus(
  currentStatus: DataSourceSyncStatus,
  consecutiveErrors: number,
): DataSourceSyncStatus {
  if (currentStatus === "paused") {
    return "paused";
  }

  return consecutiveErrors >= 5 ? "error" : "active";
}

function resolveFetchErrorMessage(status: number) {
  if (status === 401 || status === 403) {
    return '시트가 공개되어 있지 않습니다. "링크가 있는 모든 사용자 - 뷰어"로 공유해 주세요.';
  }

  if (status === 404) {
    return "시트를 찾을 수 없습니다. URL을 다시 확인해 주세요.";
  }

  if (status === 429) {
    return "Google Sheets 요청 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.";
  }

  return `Google Sheets 응답이 올바르지 않습니다. (${status})`;
}

async function updateDataSourceState(
  supabase: SupabaseLikeClient,
  sourceId: string,
  values: Record<string, unknown>,
) {
  const { error } = await supabase.from("data_sources").update(values).eq("id", sourceId);

  if (error) {
    throw new Error(error.message);
  }
}
