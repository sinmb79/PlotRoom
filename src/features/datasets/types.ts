export type DataSourceProvider = "google_sheets";

export type DataSourceSyncStatus = "pending" | "active" | "paused" | "error";

export type DataSourceSyncState = "idle" | "syncing";

export type DataSourceRecord = {
  id: string;
  dataset_id: string;
  site_id: string;
  provider: DataSourceProvider;
  source_url: string;
  fetch_url: string;
  spreadsheet_id: string;
  sheet_gid: string;
  poll_interval_minutes: number;
  sync_status: DataSourceSyncStatus;
  sync_state: DataSourceSyncState;
  last_fetched_at: string | null;
  last_successful_at: string | null;
  next_fetch_at: string | null;
  last_hash: string | null;
  last_row_count: number;
  consecutive_errors: number;
  last_error: string | null;
  sync_started_at: string | null;
  created_at: string;
  updated_at: string;
};

export type DataSourceActionState = {
  message?: string;
  status?: "success" | "error";
};
