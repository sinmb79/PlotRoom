"use server";

import { randomUUID } from "node:crypto";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getDefaultBlockConfig } from "@/features/blocks/config";
import type { BlockType } from "@/features/blocks/types";
import { parseDelimitedText, inferColumns, rowsToJson } from "@/features/datasets/csv";
import {
  createSiteSchema,
  type CreateSiteFormState,
} from "@/features/sites/schema";
import {
  revalidateSitePaths,
  requireAuthenticatedUser,
  requireSiteOwner,
} from "@/features/sites/helpers";
import { createSiteFromTemplate } from "@/features/templates/apply-template";
import { createClient } from "@/lib/supabase/server";
import { toSlug } from "@/lib/utils/slug";

type ActionState = {
  message?: string;
  errors?: Record<string, string[] | undefined>;
};

export async function createSiteAction(
  _prevState: CreateSiteFormState | undefined,
  formData: FormData,
): Promise<CreateSiteFormState | undefined> {
  const validated = createSiteSchema.safeParse({
    title: formData.get("title"),
    subtitle: formData.get("subtitle"),
    slug: formData.get("slug"),
    templateId: formData.get("templateId"),
  });

  if (!validated.success) {
    return {
      errors: validated.error.flatten().fieldErrors,
      message: "입력값을 다시 확인해 주세요.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      message: "로그인이 필요합니다.",
    };
  }

  try {
    const { siteId } = await createSiteFromTemplate(supabase, {
      userId: user.id,
      title: validated.data.title,
      subtitle: validated.data.subtitle,
      slug: validated.data.slug,
      templateId: validated.data.templateId,
    });

    revalidatePath("/dashboard");
    redirect(`/dashboard/sites/${siteId}/editor`);
  } catch (error) {
    return {
      message:
        error instanceof Error
          ? error.message
          : "사이트 생성 중 오류가 발생했습니다.",
    };
  }
}

export async function togglePublishAction(formData: FormData) {
  const siteId = String(formData.get("siteId") ?? "");
  const nextPublished = String(formData.get("nextPublished")) === "true";
  const { supabase, site } = await requireSiteOwner(siteId);

  const { error } = await supabase
    .from("sites")
    .update({ is_published: nextPublished })
    .eq("id", siteId);

  if (error) {
    throw new Error(error.message);
  }

  revalidateSitePaths(site.slug, siteId);
}

export async function createPageAction(
  _prevState: ActionState | undefined,
  formData: FormData,
): Promise<ActionState | undefined> {
  const siteId = String(formData.get("siteId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const slugInput = String(formData.get("slug") ?? "");

  if (!title) {
    return { message: "페이지 제목을 입력해 주세요." };
  }

  const slug = toSlug(slugInput || title);

  if (!slug) {
    return { message: "페이지 슬러그를 만들 수 없습니다." };
  }

  const { supabase, site } = await requireSiteOwner(siteId);
  const { data: lastPage } = await supabase
    .from("pages")
    .select("sort_order")
    .eq("site_id", siteId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await supabase.from("pages").insert({
    id: randomUUID(),
    site_id: siteId,
    title,
    slug,
    is_home: false,
    sort_order: (lastPage?.sort_order ?? -1) + 1,
  });

  if (error) {
    return { message: error.message };
  }

  revalidateSitePaths(site.slug, siteId);
  return { message: "새 페이지를 만들었습니다." };
}

export async function createPageSubmitAction(formData: FormData) {
  await createPageAction(undefined, formData);
}

export async function createBlockAction(formData: FormData) {
  const siteId = String(formData.get("siteId") ?? "");
  const pageId = String(formData.get("pageId") ?? "");
  const type = String(formData.get("blockType") ?? "") as BlockType;
  const { supabase, site } = await requireSiteOwner(siteId);

  const { data: lastBlock } = await supabase
    .from("blocks")
    .select("sort_order")
    .eq("page_id", pageId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await supabase.from("blocks").insert({
    id: randomUUID(),
    page_id: pageId,
    block_type: type,
    title: defaultBlockTitle(type),
    config_json: getDefaultBlockConfig(type),
    sort_order: (lastBlock?.sort_order ?? -1) + 1,
    is_visible: true,
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidateSitePaths(site.slug, siteId);
}

export async function updateBlockAction(formData: FormData) {
  const siteId = String(formData.get("siteId") ?? "");
  const blockId = String(formData.get("blockId") ?? "");
  const type = String(formData.get("blockType") ?? "") as BlockType;
  const { supabase, site } = await requireSiteOwner(siteId);
  const title = String(formData.get("title") ?? "").trim();

  const payload = {
    title,
    is_visible: String(formData.get("isVisible")) === "true",
    config_json: parseConfigFromForm(type, formData),
  };

  const { error } = await supabase.from("blocks").update(payload).eq("id", blockId);

  if (error) {
    throw new Error(error.message);
  }

  revalidateSitePaths(site.slug, siteId);
}

export async function moveBlockAction(formData: FormData) {
  const siteId = String(formData.get("siteId") ?? "");
  const pageId = String(formData.get("pageId") ?? "");
  const blockId = String(formData.get("blockId") ?? "");
  const direction = String(formData.get("direction") ?? "up");
  const { supabase, site } = await requireSiteOwner(siteId);

  const { data: blocks, error } = await supabase
    .from("blocks")
    .select("id, sort_order")
    .eq("page_id", pageId)
    .order("sort_order", { ascending: true });

  if (error || !blocks) {
    throw new Error(error?.message ?? "블록 목록을 읽지 못했습니다.");
  }

  const currentIndex = blocks.findIndex((block) => block.id === blockId);
  const nextIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;

  if (currentIndex < 0 || nextIndex < 0 || nextIndex >= blocks.length) {
    return;
  }

  const current = blocks[currentIndex];
  const target = blocks[nextIndex];

  await Promise.all([
    supabase
      .from("blocks")
      .update({ sort_order: target.sort_order })
      .eq("id", current.id),
    supabase
      .from("blocks")
      .update({ sort_order: current.sort_order })
      .eq("id", target.id),
  ]);

  revalidateSitePaths(site.slug, siteId);
}

export async function deleteBlockAction(formData: FormData) {
  const siteId = String(formData.get("siteId") ?? "");
  const blockId = String(formData.get("blockId") ?? "");
  const { supabase, site } = await requireSiteOwner(siteId);

  const { error } = await supabase.from("blocks").delete().eq("id", blockId);

  if (error) {
    throw new Error(error.message);
  }

  revalidateSitePaths(site.slug, siteId);
}

export async function createDatasetFromTextAction(
  _prevState: ActionState | undefined,
  formData: FormData,
): Promise<ActionState | undefined> {
  const siteId = String(formData.get("siteId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const rawTable = String(formData.get("tableText") ?? "");
  const { supabase, site } = await requireSiteOwner(siteId);

  if (!name) {
    return { message: "데이터셋 이름을 입력해 주세요." };
  }

  const table = parseDelimitedText(rawTable);
  const columns = inferColumns(table);
  const datasetId = randomUUID();

  const { error: datasetError } = await supabase.from("datasets").insert({
    id: datasetId,
    site_id: siteId,
    name,
    schema_json: { columns },
    source_type: "manual",
  });

  if (datasetError) {
    return { message: datasetError.message };
  }

  const rows = rowsToJson(table.rows, columns);

  if (rows.length > 0) {
    const { error } = await supabase.from("dataset_rows").insert(
      rows.map((row, index) => ({
        id: randomUUID(),
        dataset_id: datasetId,
        row_json: row,
        sort_order: index,
      })),
    );

    if (error) {
      return { message: error.message };
    }
  }

  revalidateSitePaths(site.slug, siteId);
  return { message: "데이터셋을 만들었습니다." };
}

export async function createDatasetFromTextSubmitAction(formData: FormData) {
  await createDatasetFromTextAction(undefined, formData);
}

export async function uploadCsvAction(
  _prevState: ActionState | undefined,
  formData: FormData,
): Promise<ActionState | undefined> {
  const siteId = String(formData.get("siteId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const file = formData.get("file");

  if (!(file instanceof File) || file.size === 0) {
    return { message: "CSV 파일을 선택해 주세요." };
  }

  const text = await file.text();

  return createDatasetFromTextAction(undefined, new FormDataBuilder()
    .set("siteId", siteId)
    .set("name", name || file.name.replace(/\.csv$/i, ""))
    .set("tableText", text)
    .build());
}

export async function uploadCsvSubmitAction(formData: FormData) {
  await uploadCsvAction(undefined, formData);
}

export async function hideGuestbookEntryAction(formData: FormData) {
  const siteId = String(formData.get("siteId") ?? "");
  const entryId = String(formData.get("entryId") ?? "");
  const { supabase, site, user } = await requireSiteOwner(siteId);

  const { error } = await supabase
    .from("guestbook_entries")
    .update({
      status: "hidden",
      hidden_by: user.id,
      hidden_at: new Date().toISOString(),
    })
    .eq("id", entryId);

  if (error) {
    throw new Error(error.message);
  }

  revalidateSitePaths(site.slug, siteId);
}

function defaultBlockTitle(type: BlockType) {
  switch (type) {
    case "profile_header":
      return "프로필";
    case "text":
      return "텍스트";
    case "stat_cards":
      return "지표 카드";
    case "line_chart":
      return "라인 차트";
    case "bar_chart":
      return "바 차트";
    case "data_table":
      return "데이터 테이블";
    case "guestbook":
      return "방명록";
  }
}

function parseConfigFromForm(type: BlockType, formData: FormData) {
  switch (type) {
    case "profile_header":
      return {
        displayName: String(formData.get("displayName") ?? ""),
        statusMessage: String(formData.get("statusMessage") ?? ""),
        bio: String(formData.get("bio") ?? ""),
        avatarMode: String(formData.get("avatarMode") ?? "initials"),
        showVisitorCounter: String(formData.get("showVisitorCounter")) === "true",
      };
    case "text":
      return {
        markdown: String(formData.get("markdown") ?? ""),
        variant: String(formData.get("variant") ?? "body"),
        align: String(formData.get("align") ?? "left"),
      };
    case "stat_cards":
      return {
        datasetId: String(formData.get("datasetId") ?? ""),
        layout: String(formData.get("layout") ?? "grid-4"),
        items: parseValueKeyItems(String(formData.get("valueKeys") ?? "")),
      };
    case "line_chart":
      return {
        datasetId: String(formData.get("datasetId") ?? ""),
        xKey: String(formData.get("xKey") ?? ""),
        yKeys: parseCommaSeparated(String(formData.get("yKeys") ?? "")),
        showLegend: String(formData.get("showLegend")) === "true",
        showGrid: String(formData.get("showGrid")) !== "false",
        height: Number(formData.get("height") ?? 320),
        colorPreset: String(formData.get("colorPreset") ?? "teal"),
      };
    case "bar_chart":
      return {
        datasetId: String(formData.get("datasetId") ?? ""),
        xKey: String(formData.get("xKey") ?? ""),
        yKeys: parseCommaSeparated(String(formData.get("yKeys") ?? "")),
        stacked: String(formData.get("stacked")) === "true",
        showLegend: String(formData.get("showLegend")) === "true",
        height: Number(formData.get("height") ?? 320),
        colorPreset: String(formData.get("colorPreset") ?? "amber"),
      };
    case "data_table":
      return {
        datasetId: String(formData.get("datasetId") ?? ""),
        columns: parseCommaSeparated(String(formData.get("tableColumnKeys") ?? "")).map(
          (key) => ({
            key,
            label: key,
            type: "text",
          }),
        ),
        pageSize: Number(formData.get("pageSize") ?? 10),
        showSearch: String(formData.get("showSearch")) === "true",
        showPagination: String(formData.get("showPagination")) === "true",
        mobileStyle: String(formData.get("mobileStyle") ?? "cards"),
      };
    case "guestbook":
      return {
        introText: String(formData.get("introText") ?? ""),
        emptyMessage: String(formData.get("emptyMessage") ?? ""),
        pageSize: Number(formData.get("pageSize") ?? 8),
        showTimestamps: String(formData.get("showTimestamps")) !== "false",
        sortDirection: String(formData.get("sortDirection") ?? "desc"),
      };
  }
}

function parseCommaSeparated(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseValueKeyItems(value: string) {
  return parseCommaSeparated(value).map((key) => ({
    label: key
      .replace(/_/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase()),
    valueKey: key,
    format: "number",
  }));
}

class FormDataBuilder {
  private readonly formData = new FormData();

  set(key: string, value: string) {
    this.formData.set(key, value);
    return this;
  }

  build() {
    return this.formData;
  }
}
