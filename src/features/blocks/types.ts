export type BlockType =
  | "profile_header"
  | "text"
  | "stat_cards"
  | "line_chart"
  | "bar_chart"
  | "data_table"
  | "guestbook";

export type BlockRecord = {
  id: string;
  page_id: string;
  block_type: BlockType;
  title: string;
  config_json: Record<string, unknown>;
  sort_order: number;
  is_visible: boolean;
};

export type DatasetRecord = {
  id: string;
  site_id: string;
  name: string;
  schema_json: {
    columns?: Array<{
      key: string;
      label: string;
      type: "text" | "number" | "date";
    }>;
  };
  source_type: "manual" | "csv" | "google_sheets";
};

export type DatasetRowRecord = {
  id?: string;
  dataset_id: string;
  row_json: Record<string, unknown>;
  sort_order: number;
};
