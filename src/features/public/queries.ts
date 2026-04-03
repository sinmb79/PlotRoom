import { createClient } from "@/lib/supabase/server";
import type {
  BlockRecord,
  DatasetRecord,
  DatasetRowRecord,
} from "@/features/blocks/types";
import type { DataSourceRecord } from "@/features/datasets/types";
import type { GuestbookEntrySummary, PageSummary, SiteSummary } from "@/features/sites/queries";

export type PublicSiteSnapshot = {
  site: SiteSummary | null;
  pages: PageSummary[];
  currentPage: PageSummary | null;
  blocks: BlockRecord[];
  datasets: DatasetRecord[];
  dataSources: DataSourceRecord[];
  datasetRows: DatasetRowRecord[];
  guestbookEntries: GuestbookEntrySummary[];
};

export async function getPublicSiteSnapshot(
  slug: string,
  pageSlug?: string,
): Promise<PublicSiteSnapshot> {
  const supabase = await createClient();
  const { data: site } = await supabase
    .from("sites")
    .select("id, title, subtitle, slug, is_published, updated_at")
    .eq("slug", slug)
    .single();

  if (!site) {
    return {
      site: null,
      pages: [],
        currentPage: null,
        blocks: [],
        datasets: [],
        dataSources: [],
        datasetRows: [],
        guestbookEntries: [],
      };
  }

  const { data: pages } = await supabase
    .from("pages")
    .select("id, title, slug, is_home, sort_order")
    .eq("site_id", site.id)
    .order("sort_order", { ascending: true });

  const pageList = (pages as PageSummary[] | null) ?? [];
  const currentPage =
    pageList.find((page) => page.slug === pageSlug) ??
    pageList.find((page) => page.is_home) ??
    pageList[0] ??
    null;

  const [blocksResult, datasetsResult, dataSourcesResult, guestbookResult] = await Promise.all([
    currentPage
      ? supabase
          .from("blocks")
          .select("id, page_id, block_type, title, config_json, sort_order, is_visible")
          .eq("page_id", currentPage.id)
          .eq("is_visible", true)
          .order("sort_order", { ascending: true })
      : Promise.resolve({ data: [], error: null }),
    supabase
      .from("datasets")
      .select("id, site_id, name, schema_json, source_type")
      .eq("site_id", site.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("data_sources")
      .select(
        "id, dataset_id, site_id, provider, source_url, fetch_url, spreadsheet_id, sheet_gid, poll_interval_minutes, sync_status, sync_state, last_fetched_at, last_successful_at, next_fetch_at, last_hash, last_row_count, consecutive_errors, last_error, sync_started_at, created_at, updated_at",
      )
      .eq("site_id", site.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("guestbook_entries")
      .select("id, site_id, author_name, content, status, created_at")
      .eq("site_id", site.id)
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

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
    site: site as SiteSummary,
    pages: pageList,
    currentPage,
    blocks: (blocksResult.data as BlockRecord[] | null) ?? [],
    datasets: (datasetsResult.data as DatasetRecord[] | null) ?? [],
    dataSources: (dataSourcesResult.data as DataSourceRecord[] | null) ?? [],
    datasetRows: (datasetRowsResult.data as DatasetRowRecord[] | null) ?? [],
    guestbookEntries:
      (guestbookResult.data as GuestbookEntrySummary[] | null) ?? [],
  };
}
