"use server";

import type { DataSourceRecord, DataSourceActionState } from "@/features/datasets/types";
import { claimDataSourceSync, syncGoogleSheet } from "@/features/datasets/sync-google-sheet";
import { requireSiteOwner, revalidateSitePaths } from "@/features/sites/helpers";
import { parseGoogleSheetUrl } from "@/lib/google-sheets";

const DATA_SOURCE_SELECT = [
  "id",
  "dataset_id",
  "site_id",
  "provider",
  "source_url",
  "fetch_url",
  "spreadsheet_id",
  "sheet_gid",
  "poll_interval_minutes",
  "sync_status",
  "sync_state",
  "last_fetched_at",
  "last_successful_at",
  "next_fetch_at",
  "last_hash",
  "last_row_count",
  "consecutive_errors",
  "last_error",
  "sync_started_at",
  "created_at",
  "updated_at",
].join(", ");

const initialActionState: DataSourceActionState = {};

export async function connectGoogleSheetAction(
  _previousState: DataSourceActionState = initialActionState,
  formData: FormData,
): Promise<DataSourceActionState> {
  const siteId = String(formData.get("siteId") ?? "");
  const datasetId = String(formData.get("datasetId") ?? "");
  const sourceUrl = String(formData.get("sourceUrl") ?? "").trim();
  const pollIntervalMinutes = parsePollInterval(formData.get("pollIntervalMinutes"));
  const parsed = parseGoogleSheetUrl(sourceUrl);

  if (!sourceUrl) {
    return { status: "error", message: "Google Sheets URL을 입력해 주세요." };
  }

  if (!parsed) {
    return {
      status: "error",
      message: "Google Sheets URL 형식이 아닙니다. 공유 링크를 그대로 붙여 넣어 주세요.",
    };
  }

  const { supabase, site } = await requireSiteOwner(siteId);
  const dataset = await getOwnedDataset(supabase, siteId, datasetId);

  if (!dataset) {
    return {
      status: "error",
      message: "연결할 데이터셋을 찾지 못했습니다.",
    };
  }

  const now = new Date().toISOString();
  const existingSource = await getDatasetDataSource(supabase, datasetId);
  const payload = {
    dataset_id: datasetId,
    site_id: siteId,
    provider: "google_sheets",
    source_url: sourceUrl,
    fetch_url: parsed.fetchUrl,
    spreadsheet_id: parsed.spreadsheetId,
    sheet_gid: parsed.gid,
    poll_interval_minutes: pollIntervalMinutes,
    sync_status: "pending",
    sync_state: "idle",
    next_fetch_at: now,
    last_error: null,
  };

  const source = existingSource
    ? await updateDataSource(supabase, existingSource.id, payload)
    : await insertDataSource(supabase, payload);

  const claimed = await claimDataSource(supabase, source);

  if (!claimed) {
    return {
      status: "error",
      message: "이미 동기화가 진행 중입니다. 잠시 후 다시 시도해 주세요.",
    };
  }

  const result = await syncGoogleSheet(supabase, claimed);

  revalidateSitePaths(site.slug, siteId);

  return result.ok
    ? {
        status: "success",
        message:
          result.changed
            ? `${dataset.name} 데이터셋을 Google Sheets와 연결했습니다.`
            : `${dataset.name} 데이터셋이 이미 최신 상태입니다.`,
      }
    : {
        status: "error",
        message: result.message ?? "Google Sheets 연결에 실패했습니다.",
      };
}

export async function syncGoogleSheetNowAction(formData: FormData) {
  const siteId = String(formData.get("siteId") ?? "");
  const sourceId = String(formData.get("sourceId") ?? "");
  const { supabase, site } = await requireSiteOwner(siteId);
  const source = await getOwnedSource(supabase, siteId, sourceId);

  if (!source) {
    throw new Error("동기화할 데이터 소스를 찾지 못했습니다.");
  }

  const claimed = await claimDataSource(supabase, source);

  if (!claimed) {
    return;
  }

  await syncGoogleSheet(supabase, claimed);
  revalidateSitePaths(site.slug, siteId);
}

export async function pauseDataSourceAction(formData: FormData) {
  const siteId = String(formData.get("siteId") ?? "");
  const sourceId = String(formData.get("sourceId") ?? "");
  const { supabase, site } = await requireSiteOwner(siteId);

  const { error } = await supabase
    .from("data_sources")
    .update({
      sync_status: "paused",
      sync_state: "idle",
      sync_started_at: null,
      next_fetch_at: null,
    })
    .eq("id", sourceId)
    .eq("site_id", siteId);

  if (error) {
    throw new Error(error.message);
  }

  revalidateSitePaths(site.slug, siteId);
}

export async function resumeDataSourceAction(formData: FormData) {
  const siteId = String(formData.get("siteId") ?? "");
  const sourceId = String(formData.get("sourceId") ?? "");
  const { supabase, site } = await requireSiteOwner(siteId);
  const source = await getOwnedSource(supabase, siteId, sourceId);

  if (!source) {
    throw new Error("재개할 데이터 소스를 찾지 못했습니다.");
  }

  const { error } = await supabase
    .from("data_sources")
    .update({
      sync_status: "active",
      sync_state: "idle",
      sync_started_at: null,
      next_fetch_at: new Date(
        Date.now() + source.poll_interval_minutes * 60_000,
      ).toISOString(),
      last_error: null,
    })
    .eq("id", sourceId)
    .eq("site_id", siteId);

  if (error) {
    throw new Error(error.message);
  }

  revalidateSitePaths(site.slug, siteId);
}

export async function disconnectDataSourceAction(formData: FormData) {
  const siteId = String(formData.get("siteId") ?? "");
  const sourceId = String(formData.get("sourceId") ?? "");
  const datasetId = String(formData.get("datasetId") ?? "");
  const { supabase, site } = await requireSiteOwner(siteId);

  const [deleteSourceResult, updateDatasetResult] = await Promise.all([
    supabase.from("data_sources").delete().eq("id", sourceId).eq("site_id", siteId),
    supabase
      .from("datasets")
      .update({ source_type: "manual" })
      .eq("id", datasetId)
      .eq("site_id", siteId),
  ]);

  if (deleteSourceResult.error) {
    throw new Error(deleteSourceResult.error.message);
  }

  if (updateDatasetResult.error) {
    throw new Error(updateDatasetResult.error.message);
  }

  revalidateSitePaths(site.slug, siteId);
}

async function getOwnedDataset(
  supabase: Awaited<ReturnType<typeof requireSiteOwner>>["supabase"],
  siteId: string,
  datasetId: string,
) {
  const { data, error } = await supabase
    .from("datasets")
    .select("id, name, site_id")
    .eq("id", datasetId)
    .eq("site_id", siteId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

async function getDatasetDataSource(
  supabase: Awaited<ReturnType<typeof requireSiteOwner>>["supabase"],
  datasetId: string,
) {
  const { data, error } = await supabase
    .from("data_sources")
    .select(DATA_SOURCE_SELECT)
    .eq("dataset_id", datasetId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return (data as DataSourceRecord | null) ?? null;
}

async function getOwnedSource(
  supabase: Awaited<ReturnType<typeof requireSiteOwner>>["supabase"],
  siteId: string,
  sourceId: string,
) {
  const { data, error } = await supabase
    .from("data_sources")
    .select(DATA_SOURCE_SELECT)
    .eq("id", sourceId)
    .eq("site_id", siteId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return (data as DataSourceRecord | null) ?? null;
}

async function insertDataSource(
  supabase: Awaited<ReturnType<typeof requireSiteOwner>>["supabase"],
  payload: Record<string, unknown>,
) {
  const { data, error } = await supabase
    .from("data_sources")
    .insert(payload)
    .select(DATA_SOURCE_SELECT)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as unknown as DataSourceRecord;
}

async function updateDataSource(
  supabase: Awaited<ReturnType<typeof requireSiteOwner>>["supabase"],
  sourceId: string,
  payload: Record<string, unknown>,
) {
  const { data, error } = await supabase
    .from("data_sources")
    .update(payload)
    .eq("id", sourceId)
    .select(DATA_SOURCE_SELECT)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as unknown as DataSourceRecord;
}

async function claimDataSource(
  supabase: Awaited<ReturnType<typeof requireSiteOwner>>["supabase"],
  source: DataSourceRecord,
) {
  const claimed = await claimDataSourceSync(supabase, source.id);

  if (!claimed) {
    return null;
  }

  const latest = await getOwnedSource(supabase, source.site_id, source.id);

  if (!latest) {
    throw new Error("동기화 잠금을 잡았지만 데이터 소스를 다시 읽지 못했습니다.");
  }

  return latest;
}

function parsePollInterval(value: FormDataEntryValue | null) {
  const parsed = Number(value ?? 60);

  if (!Number.isFinite(parsed)) {
    return 60;
  }

  return Math.min(1440, Math.max(10, Math.round(parsed)));
}
