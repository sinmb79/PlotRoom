import { randomUUID } from "node:crypto";

import type { SupabaseClient } from "@supabase/supabase-js";

import { getTemplateById } from "@/features/templates/catalog";

type CreateSiteInput = {
  userId: string;
  title: string;
  subtitle?: string;
  slug: string;
  templateId: string;
};

export async function createSiteFromTemplate(
  supabase: SupabaseClient,
  input: CreateSiteInput,
) {
  const template = getTemplateById(input.templateId);

  if (!template) {
    throw new Error("선택한 템플릿을 찾을 수 없습니다.");
  }

  const { data: theme, error: themeError } = await supabase
    .from("themes")
    .select("id")
    .eq("code", template.themeCode)
    .single();

  if (themeError || !theme) {
    throw new Error("템플릿에 연결된 테마를 찾을 수 없습니다.");
  }

  const siteId = randomUUID();
  const pageIdMap = new Map<string, string>();
  const datasetIdMap = new Map<string, string>();

  const pages = template.pages.map((page, index) => {
    const id = randomUUID();
    pageIdMap.set(page.slug, id);

    return {
      id,
      site_id: siteId,
      title: page.title,
      slug: page.slug,
      is_home: page.isHome,
      sort_order: page.isHome ? 0 : index,
    };
  });

  const datasets = template.datasets.map((dataset) => {
    const id = randomUUID();
    datasetIdMap.set(dataset.id, id);

    return {
      id,
      site_id: siteId,
      name: dataset.name,
      schema_json: dataset.schema,
      source_type: dataset.sourceType,
    };
  });

  const datasetRows = template.datasets.flatMap((dataset) => {
    const datasetId = datasetIdMap.get(dataset.id);

    if (!datasetId) {
      return [];
    }

    return dataset.rows.map((row, index) => ({
      dataset_id: datasetId,
      row_json: remapDatasetIds(row, datasetIdMap),
      sort_order: index,
    }));
  });

  const blocks = template.pages.flatMap((page) => {
    const pageId = pageIdMap.get(page.slug);

    if (!pageId) {
      return [];
    }

    return page.blocks.map((block, index) => ({
      page_id: pageId,
      block_type: block.type,
      title: block.title,
      config_json: remapDatasetIds(block.config, datasetIdMap),
      sort_order: Number.isFinite(block.sortOrder) ? block.sortOrder : index,
      is_visible: block.isVisible,
    }));
  });

  const { error: siteError } = await supabase.from("sites").insert({
    id: siteId,
    user_id: input.userId,
    title: input.title.trim(),
    subtitle: input.subtitle?.trim() || template.site.subtitle,
    slug: input.slug.trim(),
    theme_id: theme.id,
    is_published: false,
  });

  if (siteError) {
    throw new Error(siteError.message);
  }

  try {
    if (pages.length > 0) {
      const { error } = await supabase.from("pages").insert(pages);

      if (error) {
        throw error;
      }
    }

    if (datasets.length > 0) {
      const { error } = await supabase.from("datasets").insert(datasets);

      if (error) {
        throw error;
      }
    }

    if (datasetRows.length > 0) {
      const { error } = await supabase.from("dataset_rows").insert(datasetRows);

      if (error) {
        throw error;
      }
    }

    if (blocks.length > 0) {
      const { error } = await supabase.from("blocks").insert(blocks);

      if (error) {
        throw error;
      }
    }

    return { siteId };
  } catch (error) {
    await supabase.from("sites").delete().eq("id", siteId);

    throw error;
  }
}

function remapDatasetIds(
  value: unknown,
  datasetIdMap: Map<string, string>,
): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => remapDatasetIds(item, datasetIdMap));
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, nestedValue]) => {
        if (
          key === "datasetId" &&
          typeof nestedValue === "string" &&
          datasetIdMap.has(nestedValue)
        ) {
          return [key, datasetIdMap.get(nestedValue)];
        }

        return [key, remapDatasetIds(nestedValue, datasetIdMap)];
      }),
    );
  }

  return value;
}
