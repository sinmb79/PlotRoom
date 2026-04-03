export type TemplateBlock = {
  id: string;
  type:
    | "profile_header"
    | "text"
    | "stat_cards"
    | "line_chart"
    | "bar_chart"
    | "data_table"
    | "guestbook";
  title: string;
  pageId: string;
  sortOrder: number;
  isVisible: boolean;
  config: Record<string, unknown>;
};

export type TemplatePage = {
  title: string;
  slug: string;
  isHome: boolean;
  blocks: TemplateBlock[];
};

export type TemplateDatasetColumn = {
  key: string;
  label: string;
  type: "text" | "number" | "date";
};

export type TemplateDataset = {
  id: string;
  name: string;
  sourceType: "manual" | "csv";
  schema: {
    columns: TemplateDatasetColumn[];
  };
  rows: Array<Record<string, unknown>>;
};

export type TemplateDefinition = {
  templateId: string;
  label: string;
  description: string;
  themeCode: string;
  site: {
    title: string;
    subtitle: string;
  };
  pages: TemplatePage[];
  datasets: TemplateDataset[];
};
