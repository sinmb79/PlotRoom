import { NextResponse } from "next/server";

import { claimDataSourceSync, syncGoogleSheet } from "@/features/datasets/sync-google-sheet";
import type { DataSourceRecord } from "@/features/datasets/types";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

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

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");

  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const supabase = createAdminClient();
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("data_sources")
    .select(DATA_SOURCE_SELECT)
    .eq("provider", "google_sheets")
    .eq("sync_status", "active")
    .lte("next_fetch_at", now)
    .order("next_fetch_at", { ascending: true })
    .limit(10);

  if (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error.message,
      },
      { status: 500 },
    );
  }

  const dueSources = (data as unknown as DataSourceRecord[] | null) ?? [];
  let processed = 0;
  let updated = 0;
  let failed = 0;

  for (const source of dueSources) {
    const claimed = await claimDataSourceSync(supabase, source.id);

    if (!claimed) {
      continue;
    }

    const { data: refreshed, error: sourceError } = await supabase
      .from("data_sources")
      .select(DATA_SOURCE_SELECT)
      .eq("id", source.id)
      .single();

    if (sourceError || !refreshed) {
      failed += 1;
      continue;
    }

    processed += 1;

    const result = await syncGoogleSheet(
      supabase,
      refreshed as unknown as DataSourceRecord,
    );

    if (result.ok) {
      if (result.changed) {
        updated += 1;
      }
    } else {
      failed += 1;
    }
  }

  return NextResponse.json({
    ok: true,
    processed,
    updated,
    failed,
    dueSources: dueSources.length,
  });
}
