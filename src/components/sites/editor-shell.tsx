import Link from "next/link";

import { SiteContent } from "@/components/blocks/site-content";
import { DatasetSourcePanel } from "@/components/sites/dataset-source-panel";
import {
  createBlockAction,
  createDatasetFromTextSubmitAction,
  createPageSubmitAction,
  deleteBlockAction,
  hideGuestbookEntryAction,
  moveBlockAction,
  togglePublishAction,
  updateBlockAction,
  uploadCsvSubmitAction,
} from "@/features/sites/actions";
import type { SiteEditorSnapshot } from "@/features/sites/queries";

type EditorShellProps = {
  snapshot: SiteEditorSnapshot;
  selectedPageId?: string;
};

const blockTypes = [
  { value: "profile_header", label: "프로필" },
  { value: "text", label: "텍스트" },
  { value: "stat_cards", label: "지표 카드" },
  { value: "line_chart", label: "라인 차트" },
  { value: "bar_chart", label: "바 차트" },
  { value: "data_table", label: "데이터 테이블" },
  { value: "guestbook", label: "방명록" },
] as const;

export function EditorShell({ snapshot, selectedPageId }: EditorShellProps) {
  const { site, pages, blocks, datasets, dataSources, datasetRows, guestbookEntries } =
    snapshot;

  if (!site) {
    return null;
  }

  const activePage =
    pages.find((page) => page.id === selectedPageId) ??
    pages.find((page) => page.is_home) ??
    pages[0] ??
    null;

  const pageBlocks = activePage
    ? blocks.filter((block) => block.page_id === activePage.id)
    : [];

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-black/10 bg-white/80 p-8 shadow-[0_18px_60px_rgba(35,31,24,0.08)]">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted-ink)]">
              Site editor
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink)]">
              {site.title}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--muted-ink)]">
              {site.subtitle || "설명 문구가 아직 없습니다."}
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-sm">
              <span className="rounded-full bg-[var(--panel)] px-4 py-2 text-[var(--muted-ink)]">
                /s/{site.slug}
              </span>
              <span className="rounded-full bg-[var(--panel)] px-4 py-2 text-[var(--muted-ink)]">
                {site.is_published ? "Published" : "Draft"}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href={`/s/${site.slug}`}
              className="rounded-full border border-black/10 bg-white px-5 py-3 text-sm font-semibold text-[var(--ink)] transition hover:border-black/20"
            >
              공개 페이지 보기
            </Link>
            <form action={togglePublishAction}>
              <input type="hidden" name="siteId" value={site.id} />
              <input
                type="hidden"
                name="nextPublished"
                value={String(!site.is_published)}
              />
              <button
                type="submit"
                className="rounded-full bg-[var(--accent-strong)] px-5 py-3 text-sm font-semibold text-[var(--accent-ink)]"
              >
                {site.is_published ? "비공개로 전환" : "공개 배포"}
              </button>
            </form>
          </div>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-[0.72fr_1.28fr]">
        <div className="space-y-5">
          <section className="rounded-[2rem] border border-black/10 bg-white/80 p-6 shadow-[0_16px_50px_rgba(35,31,24,0.07)]">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-ink)]">
              Pages
            </p>
            <div className="mt-4 space-y-3">
              {pages.map((page) => (
                <Link
                  key={page.id}
                  href={`/dashboard/sites/${site.id}/editor?pageId=${page.id}`}
                  className={`block rounded-[1.5rem] border p-4 transition ${
                    activePage?.id === page.id
                      ? "border-[var(--accent-strong)] bg-[rgba(232,184,94,0.14)]"
                      : "border-black/10 bg-[var(--panel)] hover:border-black/20 hover:bg-white"
                  }`}
                >
                  <p className="text-sm font-semibold text-[var(--ink)]">
                    {page.title}
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                    /{page.slug}
                  </p>
                </Link>
              ))}
            </div>
            <form action={createPageSubmitAction} className="mt-5 space-y-3">
              <input type="hidden" name="siteId" value={site.id} />
              <input
                type="text"
                name="title"
                placeholder="새 페이지 제목"
                className="w-full rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3 text-sm outline-none"
              />
              <input
                type="text"
                name="slug"
                placeholder="slug (비워두면 자동 생성)"
                className="w-full rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3 text-sm outline-none"
              />
              <button
                type="submit"
                className="rounded-full border border-black/10 px-4 py-2 text-sm font-semibold text-[var(--ink)]"
              >
                페이지 추가
              </button>
            </form>
          </section>

          <section className="rounded-[2rem] border border-black/10 bg-white/80 p-6 shadow-[0_16px_50px_rgba(35,31,24,0.07)]">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-ink)]">
              Datasets
            </p>
            <div className="mt-4 space-y-3">
              {datasets.length === 0 ? (
                <div className="rounded-[1.5rem] border border-dashed border-black/10 bg-[var(--panel)] p-4 text-sm leading-7 text-[var(--muted-ink)]">
                  아직 데이터셋이 없습니다. 템플릿이 비어 있거나, 직접 추가해야 합니다.
                </div>
              ) : (
                datasets.map((dataset) => (
                  <article
                    key={dataset.id}
                    className="rounded-[1.5rem] border border-black/10 bg-[var(--panel)] p-4"
                  >
                    <p className="text-sm font-semibold text-[var(--ink)]">
                      {dataset.name}
                    </p>
                    <p className="mt-1 text-xs uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                      {(dataset.schema_json.columns ?? [])
                        .map((column) => `${column.label} (${column.type})`)
                        .join(" · ")}
                    </p>
                    <DatasetSourcePanel
                      siteId={site.id}
                      dataset={dataset}
                      dataSource={dataSources.find(
                        (dataSource) => dataSource.dataset_id === dataset.id,
                      )}
                    />
                  </article>
                ))
              )}
            </div>

            <form action={createDatasetFromTextSubmitAction} className="mt-5 space-y-3">
              <input type="hidden" name="siteId" value={site.id} />
              <input
                type="text"
                name="name"
                placeholder="데이터셋 이름"
                className="w-full rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3 text-sm outline-none"
              />
              <textarea
                name="tableText"
                rows={8}
                placeholder={"직접 붙여넣기\nmonth,visits,posts\n2026-01-01,1200,8\n2026-02-01,1480,10"}
                className="w-full rounded-[1.5rem] border border-black/10 bg-[var(--panel)] px-4 py-3 text-sm outline-none"
              />
              <button
                type="submit"
                className="rounded-full border border-black/10 px-4 py-2 text-sm font-semibold text-[var(--ink)]"
              >
                붙여넣기로 데이터셋 만들기
              </button>
            </form>

            <form action={uploadCsvSubmitAction} className="mt-5 space-y-3">
              <input type="hidden" name="siteId" value={site.id} />
              <input
                type="text"
                name="name"
                placeholder="CSV 이름 (비워두면 파일명 사용)"
                className="w-full rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3 text-sm outline-none"
              />
              <input
                type="file"
                name="file"
                accept=".csv,text/csv"
                className="block w-full rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3 text-sm"
              />
              <button
                type="submit"
                className="rounded-full border border-black/10 px-4 py-2 text-sm font-semibold text-[var(--ink)]"
              >
                CSV 업로드
              </button>
            </form>
          </section>
        </div>

        <div className="space-y-5">
          <section className="rounded-[2rem] border border-black/10 bg-white/80 p-6 shadow-[0_16px_50px_rgba(35,31,24,0.07)]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-ink)]">
                  Active page
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[var(--ink)]">
                  {activePage?.title ?? "페이지를 선택해 주세요."}
                </h2>
              </div>
            </div>

            {activePage ? (
              <>
                <form className="mt-5 flex flex-wrap gap-3" action={createBlockAction}>
                  <input type="hidden" name="siteId" value={site.id} />
                  <input type="hidden" name="pageId" value={activePage.id} />
                  <select
                    name="blockType"
                    className="rounded-full border border-black/10 bg-[var(--panel)] px-4 py-3 text-sm outline-none"
                    defaultValue="text"
                  >
                    {blockTypes.map((blockType) => (
                      <option key={blockType.value} value={blockType.value}>
                        {blockType.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="rounded-full bg-[var(--accent-strong)] px-5 py-3 text-sm font-semibold text-[var(--accent-ink)]"
                  >
                    블록 추가
                  </button>
                </form>

                <div className="mt-6 space-y-5">
                  {pageBlocks.map((block, index) => (
                    <article
                      key={block.id}
                      className="rounded-[1.75rem] border border-black/10 bg-[var(--panel)] p-5"
                    >
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted-ink)]">
                            {block.block_type}
                          </p>
                          <p className="mt-1 text-lg font-semibold text-[var(--ink)]">
                            {block.title}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <MoveButton
                            siteId={site.id}
                            pageId={activePage.id}
                            blockId={block.id}
                            direction="up"
                            disabled={index === 0}
                          />
                          <MoveButton
                            siteId={site.id}
                            pageId={activePage.id}
                            blockId={block.id}
                            direction="down"
                            disabled={index === pageBlocks.length - 1}
                          />
                          <form action={deleteBlockAction}>
                            <input type="hidden" name="siteId" value={site.id} />
                            <input type="hidden" name="blockId" value={block.id} />
                            <button
                              type="submit"
                              className="rounded-full border border-[var(--warning)]/30 px-4 py-2 text-xs font-semibold text-[var(--warning)]"
                            >
                              삭제
                            </button>
                          </form>
                        </div>
                      </div>
                      <BlockSettingsForm
                        siteId={site.id}
                        block={block}
                        datasets={datasets}
                      />
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <div className="mt-4 rounded-[1.5rem] border border-dashed border-black/10 bg-[var(--panel)] p-5 text-sm leading-7 text-[var(--muted-ink)]">
                먼저 페이지를 하나 만들어 주세요.
              </div>
            )}
          </section>

          <section className="rounded-[2rem] border border-black/10 bg-white/80 p-6 shadow-[0_16px_50px_rgba(35,31,24,0.07)]">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-ink)]">
              Guestbook moderation
            </p>
            <div className="mt-4 space-y-3">
              {guestbookEntries.length === 0 ? (
                <div className="rounded-[1.5rem] border border-dashed border-black/10 bg-[var(--panel)] p-4 text-sm leading-7 text-[var(--muted-ink)]">
                  아직 들어온 방명록이 없습니다.
                </div>
              ) : (
                guestbookEntries.map((entry) => (
                  <article
                    key={entry.id}
                    className="rounded-[1.5rem] border border-black/10 bg-[var(--panel)] p-4"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-[var(--ink)]">
                          {entry.author_name}
                        </p>
                        <p className="mt-2 text-sm leading-7 text-[var(--muted-ink)]">
                          {entry.content}
                        </p>
                      </div>
                      {entry.status === "published" ? (
                        <form action={hideGuestbookEntryAction}>
                          <input type="hidden" name="siteId" value={site.id} />
                          <input type="hidden" name="entryId" value={entry.id} />
                          <button
                            type="submit"
                            className="rounded-full border border-[var(--warning)]/30 px-4 py-2 text-xs font-semibold text-[var(--warning)]"
                          >
                            숨기기
                          </button>
                        </form>
                      ) : (
                        <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                          {entry.status}
                        </span>
                      )}
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>

          <section className="rounded-[2rem] border border-black/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.88),rgba(247,240,231,0.92))] p-6 shadow-[0_16px_50px_rgba(35,31,24,0.07)]">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-ink)]">
              Live preview
            </p>
            <div className="mt-5">
              <SiteContent
                site={site}
                pages={pages}
                currentPage={activePage}
                blocks={pageBlocks.filter((block) => block.is_visible)}
                datasets={datasets}
                dataSources={dataSources}
                datasetRows={datasetRows}
                guestbookEntries={guestbookEntries.filter(
                  (entry) => entry.status === "published",
                )}
                allowGuestbookEntry={false}
              />
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}

function MoveButton({
  siteId,
  pageId,
  blockId,
  direction,
  disabled,
}: {
  siteId: string;
  pageId: string;
  blockId: string;
  direction: "up" | "down";
  disabled: boolean;
}) {
  return (
    <form action={moveBlockAction}>
      <input type="hidden" name="siteId" value={siteId} />
      <input type="hidden" name="pageId" value={pageId} />
      <input type="hidden" name="blockId" value={blockId} />
      <input type="hidden" name="direction" value={direction} />
      <button
        type="submit"
        disabled={disabled}
        className="rounded-full border border-black/10 px-4 py-2 text-xs font-semibold text-[var(--muted-ink)] disabled:opacity-40"
      >
        {direction === "up" ? "위로" : "아래로"}
      </button>
    </form>
  );
}

function BlockSettingsForm({
  siteId,
  block,
  datasets,
}: {
  siteId: string;
  block: SiteEditorSnapshot["blocks"][number];
  datasets: SiteEditorSnapshot["datasets"];
}) {
  const config = (block.config_json ?? {}) as Record<string, unknown>;
  const datasetId = String(config.datasetId ?? "");
  const selectedDataset = datasets.find((dataset) => dataset.id === datasetId);
  const datasetColumns = selectedDataset?.schema_json.columns ?? [];

  return (
    <form action={updateBlockAction} className="space-y-4">
      <input type="hidden" name="siteId" value={siteId} />
      <input type="hidden" name="blockId" value={block.id} />
      <input type="hidden" name="blockType" value={block.block_type} />

      <div className="grid gap-4 md:grid-cols-2">
        <label className="space-y-2 text-sm">
          <span className="font-medium text-[var(--ink)]">블록 제목</span>
          <input
            type="text"
            name="title"
            defaultValue={block.title}
            className="w-full rounded-2xl border border-black/10 bg-white px-4 py-3 outline-none"
          />
        </label>
        <label className="space-y-2 text-sm">
          <span className="font-medium text-[var(--ink)]">표시 여부</span>
          <select
            name="isVisible"
            defaultValue={String(block.is_visible)}
            className="w-full rounded-2xl border border-black/10 bg-white px-4 py-3 outline-none"
          >
            <option value="true">보이기</option>
            <option value="false">숨기기</option>
          </select>
        </label>
      </div>

      <TypeSpecificFields
        blockType={block.block_type}
        config={config}
        datasets={datasets}
        datasetColumns={datasetColumns}
      />

      <button
        type="submit"
        className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-[var(--ink)]"
      >
        블록 저장
      </button>
    </form>
  );
}

function TypeSpecificFields({
  blockType,
  config,
  datasets,
  datasetColumns,
}: {
  blockType: SiteEditorSnapshot["blocks"][number]["block_type"];
  config: Record<string, unknown>;
  datasets: SiteEditorSnapshot["datasets"];
  datasetColumns: Array<{ key: string; label: string; type: string }>;
}) {
  if (blockType === "profile_header") {
    return (
      <div className="grid gap-4">
        <Field label="표시 이름" name="displayName" defaultValue={String(config.displayName ?? "")} />
        <Field label="상태 메시지" name="statusMessage" defaultValue={String(config.statusMessage ?? "")} />
        <TextAreaField label="소개" name="bio" defaultValue={String(config.bio ?? "")} rows={4} />
        <div className="grid gap-4 md:grid-cols-2">
          <SelectField
            label="아바타 방식"
            name="avatarMode"
            defaultValue={String(config.avatarMode ?? "initials")}
            options={[
              { value: "initials", label: "이니셜" },
              { value: "image", label: "이미지" },
            ]}
          />
          <SelectField
            label="방문자 카운터"
            name="showVisitorCounter"
            defaultValue={String(config.showVisitorCounter ?? true)}
            options={[
              { value: "true", label: "표시" },
              { value: "false", label: "숨김" },
            ]}
          />
        </div>
      </div>
    );
  }

  if (blockType === "text") {
    return (
      <div className="grid gap-4">
        <TextAreaField
          label="본문"
          name="markdown"
          defaultValue={String(config.markdown ?? "")}
          rows={6}
        />
        <div className="grid gap-4 md:grid-cols-2">
          <SelectField
            label="스타일"
            name="variant"
            defaultValue={String(config.variant ?? "body")}
            options={[
              { value: "body", label: "본문" },
              { value: "note", label: "노트" },
              { value: "journal", label: "저널" },
            ]}
          />
          <SelectField
            label="정렬"
            name="align"
            defaultValue={String(config.align ?? "left")}
            options={[
              { value: "left", label: "왼쪽" },
              { value: "center", label: "가운데" },
            ]}
          />
        </div>
      </div>
    );
  }

  if (blockType === "guestbook") {
    return (
      <div className="grid gap-4">
        <Field label="안내 문구" name="introText" defaultValue={String(config.introText ?? "")} />
        <Field
          label="빈 상태 메시지"
          name="emptyMessage"
          defaultValue={String(config.emptyMessage ?? "")}
        />
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="페이지 크기" name="pageSize" defaultValue={String(config.pageSize ?? 8)} />
          <SelectField
            label="시간 표시"
            name="showTimestamps"
            defaultValue={String(config.showTimestamps ?? true)}
            options={[
              { value: "true", label: "표시" },
              { value: "false", label: "숨김" },
            ]}
          />
          <SelectField
            label="정렬"
            name="sortDirection"
            defaultValue={String(config.sortDirection ?? "desc")}
            options={[
              { value: "desc", label: "최신순" },
              { value: "asc", label: "오래된순" },
            ]}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="space-y-2 text-sm">
          <span className="font-medium text-[var(--ink)]">데이터셋</span>
          <select
            name="datasetId"
            defaultValue={String(config.datasetId ?? "")}
            className="w-full rounded-2xl border border-black/10 bg-white px-4 py-3 outline-none"
          >
            <option value="">선택 안 함</option>
            {datasets.map((dataset) => (
              <option key={dataset.id} value={dataset.id}>
                {dataset.name}
              </option>
            ))}
          </select>
        </label>
        <div className="rounded-[1.5rem] border border-dashed border-black/10 bg-white px-4 py-3 text-xs leading-6 text-[var(--muted-ink)]">
          {datasetColumns.length > 0
            ? datasetColumns.map((column) => `${column.key} (${column.type})`).join(", ")
            : "연결된 데이터셋 열이 없습니다."}
        </div>
      </div>

      {blockType === "stat_cards" ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            label="valueKeys"
            name="valueKeys"
            defaultValue={Array.isArray(config.items)
              ? (config.items as Array<Record<string, unknown>>)
                  .map((item) => String(item.valueKey ?? ""))
                  .join(", ")
              : ""}
          />
          <SelectField
            label="레이아웃"
            name="layout"
            defaultValue={String(config.layout ?? "grid-4")}
            options={[
              { value: "grid-2", label: "2열" },
              { value: "grid-4", label: "4열" },
            ]}
          />
        </div>
      ) : null}

      {blockType === "line_chart" || blockType === "bar_chart" ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="xKey" name="xKey" defaultValue={String(config.xKey ?? "")} />
          <Field
            label="yKeys"
            name="yKeys"
            defaultValue={Array.isArray(config.yKeys) ? config.yKeys.join(", ") : ""}
          />
          <Field
            label="height"
            name="height"
            defaultValue={String(config.height ?? 320)}
          />
          <SelectField
            label="범례 표시"
            name="showLegend"
            defaultValue={String(config.showLegend ?? false)}
            options={[
              { value: "false", label: "숨김" },
              { value: "true", label: "표시" },
            ]}
          />
          {blockType === "line_chart" ? (
            <SelectField
              label="그리드 표시"
              name="showGrid"
              defaultValue={String(config.showGrid ?? true)}
              options={[
                { value: "true", label: "표시" },
                { value: "false", label: "숨김" },
              ]}
            />
          ) : (
            <SelectField
              label="stacked"
              name="stacked"
              defaultValue={String(config.stacked ?? false)}
              options={[
                { value: "false", label: "해제" },
                { value: "true", label: "적용" },
              ]}
            />
          )}
          <SelectField
            label="색상"
            name="colorPreset"
            defaultValue={String(config.colorPreset ?? "teal")}
            options={[
              { value: "teal", label: "Teal" },
              { value: "amber", label: "Amber" },
              { value: "sky", label: "Sky" },
              { value: "rose", label: "Rose" },
            ]}
          />
        </div>
      ) : null}

      {blockType === "data_table" ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            label="표시할 열 key"
            name="tableColumnKeys"
            defaultValue={Array.isArray(config.columns)
              ? (config.columns as Array<Record<string, unknown>>)
                  .map((column) => String(column.key ?? ""))
                  .join(", ")
              : ""}
          />
          <Field
            label="페이지 크기"
            name="pageSize"
            defaultValue={String(config.pageSize ?? 10)}
          />
          <SelectField
            label="검색"
            name="showSearch"
            defaultValue={String(config.showSearch ?? false)}
            options={[
              { value: "false", label: "숨김" },
              { value: "true", label: "표시" },
            ]}
          />
          <SelectField
            label="페이지네이션"
            name="showPagination"
            defaultValue={String(config.showPagination ?? false)}
            options={[
              { value: "false", label: "숨김" },
              { value: "true", label: "표시" },
            ]}
          />
          <SelectField
            label="모바일 표시"
            name="mobileStyle"
            defaultValue={String(config.mobileStyle ?? "cards")}
            options={[
              { value: "cards", label: "카드" },
              { value: "table", label: "테이블" },
            ]}
          />
        </div>
      ) : null}
    </div>
  );
}

function Field({
  label,
  name,
  defaultValue,
}: {
  label: string;
  name: string;
  defaultValue: string;
}) {
  return (
    <label className="space-y-2 text-sm">
      <span className="font-medium text-[var(--ink)]">{label}</span>
      <input
        type="text"
        name={name}
        defaultValue={defaultValue}
        className="w-full rounded-2xl border border-black/10 bg-white px-4 py-3 outline-none"
      />
    </label>
  );
}

function TextAreaField({
  label,
  name,
  defaultValue,
  rows,
}: {
  label: string;
  name: string;
  defaultValue: string;
  rows: number;
}) {
  return (
    <label className="space-y-2 text-sm">
      <span className="font-medium text-[var(--ink)]">{label}</span>
      <textarea
        name={name}
        defaultValue={defaultValue}
        rows={rows}
        className="w-full rounded-[1.5rem] border border-black/10 bg-white px-4 py-3 outline-none"
      />
    </label>
  );
}

function SelectField({
  label,
  name,
  defaultValue,
  options,
}: {
  label: string;
  name: string;
  defaultValue: string;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="space-y-2 text-sm">
      <span className="font-medium text-[var(--ink)]">{label}</span>
      <select
        name={name}
        defaultValue={defaultValue}
        className="w-full rounded-2xl border border-black/10 bg-white px-4 py-3 outline-none"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
