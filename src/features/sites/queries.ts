import { createClient } from "@/lib/supabase/server";
import type {
  BlockRecord,
  DatasetRecord,
  DatasetRowRecord,
} from "@/features/blocks/types";
import type { DataSourceRecord } from "@/features/datasets/types";

export type SiteSummary = {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  theme_id?: string;
  is_published: boolean;
  updated_at: string;
};

export type PageSummary = {
  id: string;
  title: string;
  slug: string;
  is_home: boolean;
  sort_order: number;
};

export type GuestbookEntrySummary = {
  id: string;
  site_id: string;
  author_name: string;
  content: string;
  status: "published" | "hidden" | "reported";
  created_at: string;
};

export type SiteEditorSnapshot = {
  site: SiteSummary | null;
  pages: PageSummary[];
  blocks: BlockRecord[];
  datasets: DatasetRecord[];
  dataSources: DataSourceRecord[];
  datasetRows: DatasetRowRecord[];
  guestbookEntries: GuestbookEntrySummary[];
  error: { message?: string; code?: string } | null;
};

export async function getCurrentUserSites() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sites")
    .select("id, title, subtitle, slug, is_published, updated_at")
    .order("updated_at", { ascending: false });

  return {
    sites: (data as SiteSummary[] | null) ?? [],
    error,
  };
}

export async function getSiteEditorSnapshot(siteId: string): Promise<SiteEditorSnapshot> {
  const supabase = await createClient();

  const [siteResult, pagesResult, datasetsResult, dataSourcesResult, guestbookResult] =
    await Promise.all([
      supabase
        .from("sites")
        .select("id, title, subtitle, slug, is_published, updated_at")
        .eq("id", siteId)
        .single(),
      supabase
        .from("pages")
        .select("id, title, slug, is_home, sort_order")
        .eq("site_id", siteId)
        .order("sort_order", { ascending: true }),
      supabase
        .from("datasets")
        .select("id, site_id, name, schema_json, source_type")
        .eq("site_id", siteId)
        .order("created_at", { ascending: true }),
      supabase
        .from("data_sources")
        .select(
          "id, dataset_id, site_id, provider, source_url, fetch_url, spreadsheet_id, sheet_gid, poll_interval_minutes, sync_status, sync_state, last_fetched_at, last_successful_at, next_fetch_at, last_hash, last_row_count, consecutive_errors, last_error, sync_started_at, created_at, updated_at",
        )
        .eq("site_id", siteId)
        .order("created_at", { ascending: true }),
      supabase
        .from("guestbook_entries")
        .select("id, site_id, author_name, content, status, created_at")
        .eq("site_id", siteId)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

  const pageIds = ((pagesResult.data as PageSummary[] | null) ?? []).map(
    (page) => page.id,
  );

  const blocksResult =
    pageIds.length > 0
      ? await supabase
          .from("blocks")
          .select(
            "id, page_id, block_type, title, config_json, sort_order, is_visible",
          )
          .in("page_id", pageIds)
          .order("sort_order", { ascending: true })
      : { data: [], error: null };

  const datasetIds = ((datasetsResult.data as DatasetRecord[] | null) ?? []).map(
    (dataset) => dataset.id,
  );

  const datasetRowsResult =
    datasetIds.length > 0
      ? await supabase
          .from("dataset_rows")
          .select("dataset_id, row_json, sort_order")
          .in("dataset_id", datasetIds)
          .order("sort_order", { ascending: true })
      : { data: [], error: null };

  return {
    site: (siteResult.data as SiteSummary | null) ?? null,
    pages: (pagesResult.data as PageSummary[] | null) ?? [],
    blocks: (blocksResult.data as BlockRecord[] | null) ?? [],
    datasets: (datasetsResult.data as DatasetRecord[] | null) ?? [],
    dataSources: (dataSourcesResult.data as DataSourceRecord[] | null) ?? [],
    datasetRows: (datasetRowsResult.data as DatasetRowRecord[] | null) ?? [],
    guestbookEntries:
      (guestbookResult.data as GuestbookEntrySummary[] | null) ?? [],
    error:
      siteResult.error ??
      pagesResult.error ??
      blocksResult.error ??
      datasetsResult.error ??
      dataSourcesResult.error ??
      datasetRowsResult.error ??
      guestbookResult.error,
  };
}
