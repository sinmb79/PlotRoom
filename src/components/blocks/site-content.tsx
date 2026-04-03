import Link from "next/link";

import {
  getDatasetColumns,
  getDatasetMap,
  getDatasetRows,
  inferChartKeys,
  parseBlockConfig,
} from "@/features/blocks/config";
import type { DataSourceRecord } from "@/features/datasets/types";
import type {
  BlockRecord,
  DatasetRecord,
  DatasetRowRecord,
} from "@/features/blocks/types";
import type { GuestbookEntrySummary, PageSummary, SiteSummary } from "@/features/sites/queries";

type SiteContentProps = {
  site: SiteSummary;
  pages: PageSummary[];
  currentPage: PageSummary | null;
  blocks: BlockRecord[];
  datasets: DatasetRecord[];
  dataSources: DataSourceRecord[];
  datasetRows: DatasetRowRecord[];
  guestbookEntries: GuestbookEntrySummary[];
  allowGuestbookEntry?: boolean;
};

export function SiteContent({
  site,
  pages,
  currentPage,
  blocks,
  datasets,
  dataSources,
  datasetRows,
  guestbookEntries,
  allowGuestbookEntry = false,
}: SiteContentProps) {
  const datasetMap = getDatasetMap(datasets);
  const dataSourceMap = new Map(
    dataSources.map((dataSource) => [dataSource.dataset_id, dataSource]),
  );

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="rounded-[2rem] border border-black/10 bg-white/85 p-8 shadow-[0_20px_60px_rgba(35,31,24,0.08)]">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted-ink)]">
          Public mini-home
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-[var(--ink)]">
          {site.title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--muted-ink)]">
          {site.subtitle || "아직 소개 문구가 없습니다."}
        </p>
        <nav className="mt-6 flex flex-wrap gap-3">
          {pages.map((page) => {
            const href = page.is_home ? `/s/${site.slug}` : `/s/${site.slug}/${page.slug}`;
            const active = currentPage?.id === page.id;

            return (
              <Link
                key={page.id}
                href={href}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-[var(--accent-strong)] text-[var(--accent-ink)]"
                    : "border border-black/10 bg-[var(--panel)] text-[var(--muted-ink)] hover:border-black/20 hover:bg-white"
                }`}
              >
                {page.title}
              </Link>
            );
          })}
        </nav>
      </header>

      <div className="space-y-5">
        {blocks.map((block) => {
          const config = parseBlockConfig(block);
          const datasetId =
            typeof config.datasetId === "string" ? config.datasetId : undefined;
          const dataset = datasetId ? datasetMap.get(datasetId) : undefined;
          const dataSource = datasetId ? dataSourceMap.get(datasetId) : undefined;
          const rows = getDatasetRows(datasetId, datasetRows);

          return (
            <section
              key={block.id}
              className="rounded-[2rem] border border-black/10 bg-white/80 p-6 shadow-[0_16px_50px_rgba(35,31,24,0.07)]"
            >
              {renderBlock({
                block,
                config,
                dataset,
                dataSource,
                rows,
                guestbookEntries,
                allowGuestbookEntry,
                siteSlug: site.slug,
              })}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function renderBlock({
  block,
  config,
  dataset,
  dataSource,
  rows,
  guestbookEntries,
  allowGuestbookEntry,
  siteSlug,
}: {
  block: BlockRecord;
  config: Record<string, unknown>;
  dataset?: DatasetRecord;
  dataSource?: DataSourceRecord;
  rows: DatasetRowRecord[];
  guestbookEntries: GuestbookEntrySummary[];
  allowGuestbookEntry: boolean;
  siteSlug: string;
}) {
  switch (block.block_type) {
    case "profile_header":
      return <ProfileHeaderBlock title={block.title} config={config} />;
    case "text":
      return <TextBlock title={block.title} config={config} />;
    case "stat_cards":
      return (
        <StatCardsBlock
          title={block.title}
          config={config}
          dataset={dataset}
          dataSource={dataSource}
          rows={rows}
        />
      );
    case "line_chart":
      return (
        <ChartBlock
          title={block.title}
          config={config}
          dataset={dataset}
          dataSource={dataSource}
          rows={rows}
          variant="line"
        />
      );
    case "bar_chart":
      return (
        <ChartBlock
          title={block.title}
          config={config}
          dataset={dataset}
          dataSource={dataSource}
          rows={rows}
          variant="bar"
        />
      );
    case "data_table":
      return (
        <DataTableBlock
          title={block.title}
          config={config}
          dataset={dataset}
          dataSource={dataSource}
          rows={rows}
        />
      );
    case "guestbook":
      return (
        <GuestbookBlock
          title={block.title}
          config={config}
          entries={guestbookEntries}
          allowEntry={allowGuestbookEntry}
          siteSlug={siteSlug}
        />
      );
  }
}

function ProfileHeaderBlock({
  title,
  config,
}: {
  title: string;
  config: Record<string, unknown>;
}) {
  const displayName = String(config.displayName ?? title);
  const statusMessage = String(config.statusMessage ?? "");
  const bio = String(config.bio ?? "");

  return (
    <div className="grid gap-6 md:grid-cols-[120px_1fr] md:items-center">
      <div className="flex h-28 w-28 items-center justify-center rounded-[2rem] bg-[linear-gradient(135deg,#f1c163,#d89d31)] text-3xl font-semibold text-[var(--accent-ink)] shadow-[0_18px_35px_rgba(216,157,49,0.25)]">
        {displayName.slice(0, 2).toUpperCase()}
      </div>
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-ink)]">
          {title}
        </p>
        <h2 className="text-3xl font-semibold tracking-tight text-[var(--ink)]">
          {displayName}
        </h2>
        <p className="text-base text-[var(--accent-deep)]">{statusMessage}</p>
        <p className="max-w-2xl text-sm leading-7 text-[var(--muted-ink)]">{bio}</p>
      </div>
    </div>
  );
}

function TextBlock({
  title,
  config,
}: {
  title: string;
  config: Record<string, unknown>;
}) {
  const markdown = String(config.markdown ?? "");

  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-ink)]">
        {title}
      </p>
      <div className="space-y-3 text-sm leading-8 text-[var(--ink)]">
        {markdown.split(/\n+/).map((paragraph, index) => (
          <p key={`${paragraph}-${index}`}>{paragraph}</p>
        ))}
      </div>
    </div>
  );
}

function StatCardsBlock({
  title,
  config,
  dataset,
  dataSource,
  rows,
}: {
  title: string;
  config: Record<string, unknown>;
  dataset?: DatasetRecord;
  dataSource?: DataSourceRecord;
  rows: DatasetRowRecord[];
}) {
  const latestRow = rows[rows.length - 1]?.row_json ?? {};
  const items =
    Array.isArray(config.items) && config.items.length > 0
      ? (config.items as Array<Record<string, unknown>>)
      : getDatasetColumns(dataset)
          .filter((column) => column.type === "number")
          .slice(0, 4)
          .map((column) => ({
            label: column.label,
            valueKey: column.key,
            format: "number",
          }));

  return (
    <div className="space-y-4">
      <DataBlockHeader title={title} dataset={dataset} dataSource={dataSource} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {items.map((item, index) => {
          const valueKey = String(item.valueKey ?? "");
          const label = String(item.label ?? valueKey);
          const rawValue = latestRow[valueKey];

          return (
            <article
              key={`${label}-${index}`}
              className="rounded-[1.5rem] border border-black/10 bg-[var(--panel)] p-5"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted-ink)]">
                {label}
              </p>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink)]">
                {formatValue(rawValue)}
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function ChartBlock({
  title,
  config,
  dataset,
  dataSource,
  rows,
  variant,
}: {
  title: string;
  config: Record<string, unknown>;
  dataset?: DatasetRecord;
  dataSource?: DataSourceRecord;
  rows: DatasetRowRecord[];
  variant: "line" | "bar";
}) {
  const inferred = inferChartKeys(dataset, rows);
  const xKey = String(config.xKey || inferred.xKey);
  const yKeys =
    Array.isArray(config.yKeys) && config.yKeys.length > 0
      ? (config.yKeys as string[])
      : inferred.yKeys;
  const points = rows.map((row) => ({
    label: String(row.row_json[xKey] ?? ""),
    value: Number(row.row_json[yKeys[0]] ?? 0),
  }));

  return (
    <div className="space-y-4">
      <DataBlockHeader title={title} dataset={dataset} dataSource={dataSource} />
      {points.length === 0 ? (
        <EmptyState message="차트를 그릴 데이터가 아직 없습니다." />
      ) : variant === "line" ? (
        <LineChart points={points} />
      ) : (
        <BarChart points={points} />
      )}
    </div>
  );
}

function DataTableBlock({
  title,
  config,
  dataset,
  dataSource,
  rows,
}: {
  title: string;
  config: Record<string, unknown>;
  dataset?: DatasetRecord;
  dataSource?: DataSourceRecord;
  rows: DatasetRowRecord[];
}) {
  const configuredColumns =
    Array.isArray(config.columns) && config.columns.length > 0
      ? (config.columns as Array<{ key: string; label: string; type: string }>)
      : getDatasetColumns(dataset);

  return (
    <div className="space-y-4">
      <DataBlockHeader title={title} dataset={dataset} dataSource={dataSource} />
      {rows.length === 0 ? (
        <EmptyState message="테이블에 보여 줄 데이터가 아직 없습니다." />
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="min-w-full border-separate border-spacing-y-2">
              <thead>
                <tr>
                  {configuredColumns.map((column) => (
                    <th
                      key={column.key}
                      className="px-4 py-2 text-left text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted-ink)]"
                    >
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={`${index}-${row.sort_order}`}>
                    {configuredColumns.map((column) => (
                      <td
                        key={column.key}
                        className="rounded-2xl bg-[var(--panel)] px-4 py-3 text-sm text-[var(--ink)]"
                      >
                        {formatValue(row.row_json[column.key])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid gap-3 md:hidden">
            {rows.map((row, index) => (
              <article
                key={`${index}-${row.sort_order}`}
                className="rounded-[1.5rem] border border-black/10 bg-[var(--panel)] p-4"
              >
                {configuredColumns.map((column) => (
                  <div key={column.key} className="flex items-center justify-between gap-4 py-1">
                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                      {column.label}
                    </span>
                    <span className="text-sm text-[var(--ink)]">
                      {formatValue(row.row_json[column.key])}
                    </span>
                  </div>
                ))}
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function GuestbookBlock({
  title,
  config,
  entries,
  allowEntry,
  siteSlug,
}: {
  title: string;
  config: Record<string, unknown>;
  entries: GuestbookEntrySummary[];
  allowEntry: boolean;
  siteSlug: string;
}) {
  const introText = String(config.introText ?? "짧게라도 흔적을 남겨 주세요.");
  const emptyMessage = String(config.emptyMessage ?? "아직 메시지가 없습니다.");

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-ink)]">
          {title}
        </p>
        <p className="mt-2 text-sm text-[var(--muted-ink)]">{introText}</p>
      </div>

      {allowEntry ? (
        <form
          method="post"
          action="/api/guestbook"
          className="grid gap-3 rounded-[1.5rem] border border-black/10 bg-[var(--panel)] p-4"
        >
          <input type="hidden" name="siteSlug" value={siteSlug} />
          <input
            type="text"
            name="authorName"
            placeholder="이름"
            className="rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none"
          />
          <textarea
            name="content"
            placeholder="짧은 메시지를 남겨 주세요."
            rows={4}
            className="rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none"
          />
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            className="hidden"
          />
          <button
            type="submit"
            className="w-fit rounded-full bg-[var(--accent-strong)] px-5 py-3 text-sm font-semibold text-[var(--accent-ink)]"
          >
            방명록 남기기
          </button>
        </form>
      ) : null}

      {entries.length === 0 ? (
        <EmptyState message={emptyMessage} />
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <article
              key={entry.id}
              className="rounded-[1.5rem] border border-black/10 bg-[var(--panel)] p-4"
            >
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm font-semibold text-[var(--ink)]">
                  {entry.author_name}
                </p>
                <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                  {new Date(entry.created_at).toLocaleDateString("ko-KR")}
                </p>
              </div>
              <p className="mt-3 text-sm leading-7 text-[var(--ink)]">{entry.content}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function LineChart({ points }: { points: Array<{ label: string; value: number }> }) {
  const width = 680;
  const height = 240;
  const max = Math.max(...points.map((point) => point.value), 1);
  const step = points.length > 1 ? width / (points.length - 1) : width;
  const polyline = points
    .map((point, index) => {
      const x = index * step;
      const y = height - (point.value / max) * (height - 24) - 12;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div className="space-y-3">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-60 w-full rounded-[1.5rem] bg-[linear-gradient(180deg,rgba(241,193,99,0.12),rgba(255,255,255,0.4))] p-4"
      >
        <polyline
          fill="none"
          stroke="#d89d31"
          strokeWidth="4"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={polyline}
        />
        {points.map((point, index) => {
          const x = index * step;
          const y = height - (point.value / max) * (height - 24) - 12;
          return <circle key={`${point.label}-${index}`} cx={x} cy={y} r="5" fill="#8d5f18" />;
        })}
      </svg>
      <div className="grid gap-3 md:grid-cols-4">
        {points.map((point) => (
          <div key={point.label} className="rounded-2xl bg-[var(--panel)] px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted-ink)]">
              {point.label}
            </p>
            <p className="mt-2 text-sm font-semibold text-[var(--ink)]">
              {formatValue(point.value)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function BarChart({ points }: { points: Array<{ label: string; value: number }> }) {
  const max = Math.max(...points.map((point) => point.value), 1);

  return (
    <div className="space-y-3">
      {points.map((point) => (
        <div key={point.label} className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-[var(--ink)]">{point.label}</span>
            <span className="text-[var(--muted-ink)]">{formatValue(point.value)}</span>
          </div>
          <div className="h-4 overflow-hidden rounded-full bg-[var(--panel)]">
            <div
              className="h-full rounded-full bg-[linear-gradient(90deg,#c58b22,#f1c163)]"
              style={{ width: `${(point.value / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-[1.5rem] border border-dashed border-black/10 bg-[var(--panel)] p-5 text-sm leading-7 text-[var(--muted-ink)]">
      {message}
    </div>
  );
}

function DataBlockHeader({
  title,
  dataset,
  dataSource,
}: {
  title: string;
  dataset?: DatasetRecord;
  dataSource?: DataSourceRecord;
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-ink)]">
          {title}
        </p>
        {dataSource ? <DataSourceBadge dataSource={dataSource} /> : null}
      </div>
      <p className="text-sm text-[var(--muted-ink)]">
        {dataset?.name ?? "연결된 데이터셋 없음"}
      </p>
      {dataSource?.last_successful_at ? (
        <p className="text-xs text-[var(--muted-ink)]">
          Last synced {formatRelativeTime(dataSource.last_successful_at)}
        </p>
      ) : null}
    </div>
  );
}

function DataSourceBadge({ dataSource }: { dataSource: DataSourceRecord }) {
  const label =
    dataSource.sync_status === "active"
      ? "Live"
      : dataSource.sync_status === "paused"
        ? "Paused"
        : dataSource.sync_status === "error"
          ? "Sync error"
          : "Pending";

  const styles =
    dataSource.sync_status === "active"
      ? "bg-[rgba(72,126,85,0.12)] text-[#355127]"
      : dataSource.sync_status === "paused"
        ? "bg-[rgba(215,179,84,0.18)] text-[var(--accent-deep)]"
        : dataSource.sync_status === "error"
          ? "bg-[var(--warning)]/10 text-[var(--warning)]"
          : "bg-[var(--panel)] text-[var(--muted-ink)]";

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] ${styles}`}>
      {label}
    </span>
  );
}

function formatValue(value: unknown) {
  if (typeof value === "number") {
    return new Intl.NumberFormat("ko-KR").format(value);
  }

  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(value).toLocaleDateString("ko-KR");
  }

  if (value === null || value === undefined || value === "") {
    return "-";
  }

  return String(value);
}

function formatRelativeTime(value: string) {
  const deltaSeconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);

  if (deltaSeconds < 60) {
    return "방금 전";
  }

  if (deltaSeconds < 3600) {
    return `${Math.floor(deltaSeconds / 60)}분 전`;
  }

  if (deltaSeconds < 86400) {
    return `${Math.floor(deltaSeconds / 3600)}시간 전`;
  }

  return new Date(value).toLocaleDateString("ko-KR");
}
