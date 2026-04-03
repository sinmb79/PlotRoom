import type { BlockRecord, BlockType, DatasetRecord, DatasetRowRecord } from "@/features/blocks/types";

export function getDefaultBlockConfig(type: BlockType) {
  switch (type) {
    case "profile_header":
      return {
        displayName: "새 프로필",
        statusMessage: "아직 상태메시지가 없습니다.",
        bio: "이 공간을 어떻게 소개할지 적어 보세요.",
        avatarMode: "initials",
        showVisitorCounter: true,
      };
    case "text":
      return {
        markdown: "새 텍스트 블록입니다.",
        variant: "body",
        align: "left",
      };
    case "stat_cards":
      return {
        datasetId: "",
        layout: "grid-4",
        items: [],
      };
    case "line_chart":
      return {
        datasetId: "",
        xKey: "",
        yKeys: [],
        showLegend: false,
        showGrid: true,
        height: 320,
        colorPreset: "teal",
      };
    case "bar_chart":
      return {
        datasetId: "",
        xKey: "",
        yKeys: [],
        stacked: false,
        showLegend: false,
        height: 320,
        colorPreset: "amber",
      };
    case "data_table":
      return {
        datasetId: "",
        columns: [],
        pageSize: 10,
        showSearch: false,
        showPagination: false,
        mobileStyle: "cards",
      };
    case "guestbook":
      return {
        introText: "짧게라도 흔적을 남겨 주세요.",
        emptyMessage: "아직 첫 메시지가 없습니다.",
        pageSize: 8,
        showTimestamps: true,
        sortDirection: "desc",
      };
  }
}

export function getDatasetColumns(dataset?: DatasetRecord) {
  return dataset?.schema_json?.columns ?? [];
}

export function getDatasetRows(
  datasetId: string | undefined,
  datasetRows: DatasetRowRecord[],
) {
  if (!datasetId) {
    return [];
  }

  return datasetRows
    .filter((row) => row.dataset_id === datasetId)
    .sort((left, right) => left.sort_order - right.sort_order);
}

export function inferChartKeys(
  dataset?: DatasetRecord,
  datasetRows: DatasetRowRecord[] = [],
) {
  const columns = getDatasetColumns(dataset);
  const xColumn =
    columns.find((column) => column.type === "date") ??
    columns.find((column) => column.type === "text") ??
    columns[0];
  const yColumns = columns.filter((column) => column.type === "number");
  const hasData = datasetRows.length > 0;

  return {
    xKey: xColumn?.key ?? "",
    yKeys: hasData ? yColumns.map((column) => column.key).slice(0, 3) : [],
  };
}

export function getDatasetMap(datasets: DatasetRecord[]) {
  return new Map(datasets.map((dataset) => [dataset.id, dataset]));
}

export function parseBlockConfig(block: BlockRecord) {
  return block.config_json ?? {};
}
