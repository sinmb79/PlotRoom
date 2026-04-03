# PlotRoom — Phase 1: Google Sheets Integration
## Current-Codebase Aligned Spec

**Project:** PlotRoom  
**Repo:** https://github.com/sinmb79/PlotRoom  
**Stack Now:** Next.js 16 App Router · React 19 · Supabase · TypeScript · Tailwind CSS · Vercel  
**Author:** 22B Labs · 제4의 길  
**Date:** 2026-04-03

---

## Thesis

이번 Phase 1의 목적은 "새로운 데이터 시스템"을 만드는 것이 아닙니다.

PlotRoom은 이미 `datasets -> dataset_rows -> block config -> public renderer` 구조로 굴러가고 있습니다.  
Google Sheets 연동은 이 구조를 버리고 새 파이프라인을 만드는 작업이 아니라, **기존 데이터셋 생성 흐름에 "외부 자동 갱신"이라는 입력 채널을 하나 더 붙이는 작업**이어야 합니다.

즉 주인공은 `Google Sheets`가 아니라 `dataset sync pipeline`입니다.

---

## Product Goal

사용자는 공개된 Google Sheets URL 하나만 붙여 넣습니다.

그 다음 일은 PlotRoom이 합니다.

- URL을 해석해 CSV export URL로 바꾼다
- 데이터를 읽는다
- 기존 `dataset`과 `dataset_rows`를 같은 ID 위에서 갱신한다
- 차트와 테이블은 같은 `datasetId`를 계속 바라본다
- 공개 페이지는 다음 요청부터 최신 데이터를 보여준다

Zero OAuth. Zero API keys from the user. Minimal configuration.

---

## What Changes From The Old Spec

이전 문서와 달리 이번 설계는 현재 코드베이스에 맞춰 아래 원칙으로 고정합니다.

1. `API route` 중심이 아니라 `server action` 중심으로 간다.  
   현재 편집기 mutation은 [actions.ts](/D:/Workspace/Nocode-tool/src/features/sites/actions.ts) 패턴으로 움직입니다.

2. 새 위젯 파일을 따로 만들지 않는다.  
   공개 렌더링은 [site-content.tsx](/D:/Workspace/Nocode-tool/src/components/blocks/site-content.tsx) 안에서 블록별로 처리됩니다.

3. `papaparse`를 먼저 넣지 않는다.  
   현재 CSV/TSV 입력은 [csv.ts](/D:/Workspace/Nocode-tool/src/features/datasets/csv.ts) 로 이미 처리됩니다. Google Sheets CSV도 Phase 1에서는 이 파서를 재사용합니다.

4. `ISR`을 새로 도입하지 않는다.  
   현재 공개 페이지는 DB 스냅샷 기반 서버 렌더링 흐름입니다. 자동 동기화는 DB를 갱신하면 충분합니다.

5. 기존 `datasetId`를 유지한다.  
   블록 연결을 깨지 않으려면 새 dataset을 매번 만드는 것이 아니라 **기존 dataset contents를 교체**해야 합니다.

---

## Important Deployment Constraint

여기서 많은 문서가 놓치는 현실이 하나 있습니다.

**Vercel Hobby 플랜에서는 cron을 하루 1회보다 자주 돌릴 수 없습니다.**  
즉 `10분마다 자동 갱신`은 Vercel Pro 이상이거나, 별도 스케줄러가 있어야 합니다.

그래서 Phase 1의 배포 전제는 이렇게 잡습니다.

- 로컬/개발: 수동 Sync + 필요 시 cron route 수동 호출
- Vercel Hobby: 수동 Sync 또는 daily sync only
- Vercel Pro 이상: 10분 이상 간격 polling 가능

제품 문구도 이 현실을 숨기면 안 됩니다.

---

## Phase 1 Scope

### Must Have

- dataset 단위 Google Sheets 연결
- 기존 dataset ID 유지
- 초기 1회 sync
- polling metadata 저장
- cron 기반 background sync
- 수동 `Sync now`
- pause / resume / disconnect
- public page live badge + last synced info

### Not In Phase 1

- Google OAuth
- private sheet access
- multi-tab sheet selector UI
- column mapping UI
- schema drift migration assistant
- webhook push sync
- external provider abstraction beyond Google Sheets

---

## Existing Structures We Must Preserve

현재 PlotRoom은 아래 구조를 이미 사용합니다.

- `datasets.schema_json.columns` 에 컬럼 정의 저장  
  Reference: [20260403143000_initial_schema.sql](/D:/Workspace/Nocode-tool/supabase/migrations/20260403143000_initial_schema.sql#L157)
- `dataset_rows.row_json` + `sort_order` 에 실제 데이터 저장  
  Reference: [20260403143000_initial_schema.sql](/D:/Workspace/Nocode-tool/supabase/migrations/20260403143000_initial_schema.sql#L169)
- 편집기 snapshot은 `datasets` 와 `dataset_rows`를 한 번에 읽음  
  Reference: [queries.ts](/D:/Workspace/Nocode-tool/src/features/sites/queries.ts#L58)
- 공개 페이지도 같은 dataset snapshot을 읽어 렌더링함  
  Reference: [queries.ts](/D:/Workspace/Nocode-tool/src/features/public/queries.ts#L19)
- 블록은 `config_json.datasetId` 로 dataset을 참조함  
  Reference: [config.ts](/D:/Workspace/Nocode-tool/src/features/blocks/config.ts#L19)

Google Sheets 연동은 이 축 위에만 올라가야 합니다.

---

## Revised Data Model

### 1. Extend Existing Enum

현재 `datasets.source_type` enum은 `manual | csv` 입니다.  
Reference: [20260403143000_initial_schema.sql](/D:/Workspace/Nocode-tool/supabase/migrations/20260403143000_initial_schema.sql#L19)

Phase 1에서 여기에 `google_sheets`를 추가합니다.

```sql
alter type public.dataset_source_type add value if not exists 'google_sheets';
```

### 2. Add `data_sources` Table

`datasets`는 여전히 "무엇을 보여줄지"의 단위이고,  
`data_sources`는 "어디서 가져올지"의 단위입니다.

Phase 1에서는 dataset당 data source는 1개입니다.

```sql
create table if not exists public.data_sources (
  id uuid primary key default gen_random_uuid(),
  dataset_id uuid not null references public.datasets(id) on delete cascade,
  site_id uuid not null references public.sites(id) on delete cascade,

  provider text not null default 'google_sheets',
  source_url text not null,
  fetch_url text not null,
  spreadsheet_id text not null,
  sheet_gid text not null default '0',

  poll_interval_minutes integer not null default 60,
  sync_status text not null default 'pending',
  sync_state text not null default 'idle',

  last_fetched_at timestamptz,
  last_successful_at timestamptz,
  next_fetch_at timestamptz,
  last_hash text,
  last_row_count integer not null default 0,

  consecutive_errors integer not null default 0,
  last_error text,
  sync_started_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint data_sources_dataset_unique unique (dataset_id),
  constraint data_sources_provider_check check (provider in ('google_sheets')),
  constraint data_sources_sync_status_check check (sync_status in ('pending', 'active', 'paused', 'error')),
  constraint data_sources_sync_state_check check (sync_state in ('idle', 'syncing')),
  constraint data_sources_poll_interval_check check (poll_interval_minutes between 10 and 1440),
  constraint data_sources_error_count_check check (consecutive_errors >= 0)
);

create index if not exists data_sources_site_id_idx
  on public.data_sources (site_id);

create index if not exists data_sources_due_fetch_idx
  on public.data_sources (next_fetch_at)
  where sync_status = 'active';
```

### Why No `user_id`

기존 PlotRoom 스키마는 `datasets`, `pages`, `blocks`에 `user_id`를 중복 저장하지 않습니다.  
`site_id`와 관계를 통해 소유권을 판단합니다.

이번에도 그 패턴을 유지합니다.

### Trigger

기존 함수명을 그대로 씁니다.

```sql
drop trigger if exists data_sources_set_updated_at on public.data_sources;
create trigger data_sources_set_updated_at
before update on public.data_sources
for each row
execute function public.set_updated_at();
```

### RLS

소유자 전용 관리 + 공개 사이트에 한해 public select 를 허용합니다.

```sql
alter table public.data_sources enable row level security;
alter table public.data_sources force row level security;

create policy data_sources_owner_all
on public.data_sources
for all
to authenticated
using (
  exists (
    select 1
    from public.sites s
    where s.id = data_sources.site_id
      and s.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.sites s
    where s.id = data_sources.site_id
      and s.user_id = auth.uid()
  )
);

create policy data_sources_public_select
on public.data_sources
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.sites s
    where s.id = data_sources.site_id
      and s.is_published = true
  )
);
```

---

## New Types

**File:** `src/features/datasets/types.ts`

```ts
export type DatasetSourceType = "manual" | "csv" | "google_sheets";

export type DataSourceRecord = {
  id: string;
  dataset_id: string;
  site_id: string;
  provider: "google_sheets";
  source_url: string;
  fetch_url: string;
  spreadsheet_id: string;
  sheet_gid: string;
  poll_interval_minutes: number;
  sync_status: "pending" | "active" | "paused" | "error";
  sync_state: "idle" | "syncing";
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
```

그리고 기존 [types.ts](/D:/Workspace/Nocode-tool/src/features/blocks/types.ts) 의 `DatasetRecord.source_type`를 아래로 확장합니다.

```ts
source_type: "manual" | "csv" | "google_sheets";
```

---

## URL Parsing Strategy

**File:** `src/lib/google-sheets.ts`

### Supported Inputs

- `https://docs.google.com/spreadsheets/d/{ID}/edit#gid=123`
- `https://docs.google.com/spreadsheets/d/{ID}/edit`
- `https://docs.google.com/spreadsheets/d/{ID}/`
- `https://docs.google.com/spreadsheets/d/{ID}`
- `https://docs.google.com/spreadsheets/d/{ID}/export?format=csv&gid=0`

### Output

```ts
type ParsedGoogleSheet = {
  spreadsheetId: string;
  gid: string;
  fetchUrl: string;
};
```

### Important Change

이전 문서처럼 `validateSheetAccess()`를 따로 두지 않습니다.

이유는 간단합니다.

- 어차피 첫 sync에서 실제 GET fetch를 해야 합니다
- 사전 validation을 따로 두면 네트워크 호출이 두 번 됩니다
- public 여부와 CSV 파싱 가능 여부는 첫 sync에서 함께 검증하는 편이 더 정확합니다

즉, **parse는 미리 하고, validation은 first sync에서 처리**합니다.

---

## Sync Pipeline

**File:** `src/features/datasets/sync-google-sheet.ts`

이 함수는 Phase 1의 심장입니다.

### Inputs

- `supabase` admin or owner client
- `dataSource`

### Steps

1. `fetch_url`에서 CSV text fetch
2. body size guard check
3. normalized text hash 계산
4. `last_hash` 와 같으면 rows는 건드리지 않고 sync metadata만 갱신
5. 다르면 기존 [parseDelimitedText](/D:/Workspace/Nocode-tool/src/features/datasets/csv.ts#L12) 사용
6. `inferColumns`, `rowsToJson` 재사용
7. dataset contents 를 **atomic replace**
8. `datasets.source_type = 'google_sheets'`
9. `data_sources` 상태와 메타데이터 갱신

### Why Atomic Replace

현재 가장 위험한 실패는 이겁니다.

- rows를 지웠는데 insert가 실패
- dataset은 바뀌었는데 data_source row는 안 생김

그래서 Phase 1에서는 JS에서 `delete -> insert`를 흩어 쓰지 않고,  
SQL function 하나로 dataset contents를 교체합니다.

### New SQL Function

**Migration에 함께 추가**

```sql
create or replace function public.replace_dataset_contents(
  p_dataset_id uuid,
  p_schema_json jsonb,
  p_source_type public.dataset_source_type,
  p_rows jsonb
)
returns void
language plpgsql
as $$
declare
  row_item jsonb;
  row_index integer := 0;
begin
  update public.datasets
  set schema_json = p_schema_json,
      source_type = p_source_type
  where id = p_dataset_id;

  delete from public.dataset_rows
  where dataset_id = p_dataset_id;

  for row_item in
    select value from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb))
  loop
    insert into public.dataset_rows (
      id,
      dataset_id,
      row_json,
      sort_order
    ) values (
      gen_random_uuid(),
      p_dataset_id,
      row_item,
      row_index
    );

    row_index := row_index + 1;
  end loop;
end;
$$;
```

### Limits

- max rows: 10,000
- max columns: 50
- max CSV size: 5 MB
- empty rows: skip
- blank headers: auto-fill `column_1` style

### Schema Drift Rule

Phase 1에서는 schema drift를 허용합니다.

즉 시트 컬럼이 바뀌면 `dataset.schema_json.columns`도 바뀝니다.

대신 UI에서 아래 경고를 반드시 보여야 합니다.

> 이 데이터셋을 사용하는 차트/테이블 설정은 새 컬럼 구조와 맞지 않을 수 있습니다.

이 문제를 숨기면 나중에 더 큰 혼란이 됩니다.

---

## Sync State Model

동시성 충돌을 막기 위해 lifecycle 상태와 execution 상태를 분리합니다.

### Lifecycle

- `pending`
- `active`
- `paused`
- `error`

### Execution

- `idle`
- `syncing`

### Acquire Rule

manual sync와 cron sync는 시작 전에 아래 조건으로 claim 해야 합니다.

```sql
update public.data_sources
set sync_state = 'syncing',
    sync_started_at = now()
where id = $1
  and (
    sync_state = 'idle'
    or sync_started_at < now() - interval '15 minutes'
  )
returning *;
```

행이 반환되지 않으면 이미 다른 프로세스가 sync 중입니다.

이 방식이면 `FOR UPDATE SKIP LOCKED` 없이도 Phase 1 수준에서는 충분히 안전합니다.

---

## Server Actions, Not REST Routes

현재 PlotRoom 편집기는 server action 중심입니다.  
Reference: [actions.ts](/D:/Workspace/Nocode-tool/src/features/sites/actions.ts)

그래서 Google Sheets도 같은 방식을 따릅니다.

### New Server Actions

**Preferred file:** `src/features/sites/actions.ts`

혹은 파일이 너무 길어지면:

**Alternative:** `src/features/data-sources/actions.ts`

### Actions

1. `connectGoogleSheetAction(formData)`
2. `syncGoogleSheetNowAction(formData)`
3. `pauseDataSourceAction(formData)`
4. `resumeDataSourceAction(formData)`
5. `disconnectDataSourceAction(formData)`

### `connectGoogleSheetAction`

입력:

- `siteId`
- `datasetId`
- `sourceUrl`
- `pollIntervalMinutes`

동작:

1. `requireSiteOwner(siteId)`
2. dataset이 site 소유인지 검증
3. URL parse
4. `data_sources` row를 `pending` 상태로 upsert
5. 첫 sync 수행
6. 성공 시 `sync_status = 'active'`
7. 실패 시 `sync_status = 'error'`, `last_error` 저장
8. `revalidateSitePaths(site.slug, siteId)`

### `syncGoogleSheetNowAction`

동작:

1. owner check
2. source claim
3. sync 수행
4. 완료 후 revalidate

### `pauseDataSourceAction`

- `sync_status = 'paused'`
- `next_fetch_at = null`

### `resumeDataSourceAction`

- `sync_status = 'active'`
- `next_fetch_at = now() + interval`

### `disconnectDataSourceAction`

중요한 결정:

**disconnect는 dataset과 rows를 지우지 않습니다.**

대신:

- `data_sources` row 삭제
- `datasets.source_type`는 `manual`로 되돌림
- rows와 block 연결은 그대로 유지

이게 PlotRoom의 정신에 맞습니다. 연결은 끊어도 방 안의 내용은 남아야 합니다.

---

## Editor Query Changes

**File:** [queries.ts](/D:/Workspace/Nocode-tool/src/features/sites/queries.ts)

`SiteEditorSnapshot`에 `dataSources`를 추가합니다.

```ts
dataSources: DataSourceRecord[];
```

조회는 `site_id` 기준으로 읽습니다.

```ts
supabase
  .from("data_sources")
  .select("*")
  .eq("site_id", siteId)
  .order("created_at", { ascending: true })
```

---

## Public Query Changes

**File:** [queries.ts](/D:/Workspace/Nocode-tool/src/features/public/queries.ts)

`PublicSiteSnapshot`에도 `dataSources`를 추가합니다.

공개 페이지는 `published site`에 한해 `last_fetched_at`, `sync_status` 같은 요약 정보만 필요합니다.

```ts
dataSources: DataSourceRecord[];
```

왜 필요한가:

- `Live` badge 표시
- `Last synced` 표시
- source-connected dataset 판별

### No ISR Change In Phase 1

기존 공개 페이지는 DB snapshot fetch 구조입니다.  
Phase 1에서는 `revalidate = 60` 같은 추가 캐싱 전략을 넣지 않습니다.

이유:

- 자동 sync가 들어오면 freshness가 더 중요합니다
- 현재 구조에서 DB 직접 조회만으로도 최신성이 확보됩니다
- 캐시 전략은 성능 최적화 Phase에서 따로 다루는 편이 안전합니다

---

## Editor UI Integration

**File to modify:** [editor-shell.tsx](/D:/Workspace/Nocode-tool/src/components/sites/editor-shell.tsx)

현재 datasets 패널은 아래 두 가지를 이미 지원합니다.

- 붙여넣기로 데이터셋 만들기
- CSV 업로드

여기에 세 번째 입력 채널을 추가합니다.

- Google Sheets 연결

### UI Placement

각 dataset card 아래에 상태 패널을 붙입니다.

```txt
Dataset Card
- name
- columns summary
- source badge: Manual / CSV / Google Sheets
- if no source connected:
  - Google Sheets URL input
  - poll interval select
  - Connect & Sync
- if connected:
  - last synced
  - next sync
  - sync status
  - Sync now / Pause / Resume / Disconnect
```

### Why Per-Dataset UI

이 방식이 현재 구조와 가장 잘 맞습니다.

- block들은 이미 datasetId를 참조합니다
- datasetId를 유지한 채 외부 source만 붙이면 됩니다
- 템플릿에서 생성된 sample dataset도 같은 자리에서 live dataset으로 바꿀 수 있습니다

### New UI Components

현재 저장소 구조에 맞춰 `src/components/sites/` 아래에 둡니다.

```txt
src/components/sites/dataset-source-panel.tsx
src/components/sites/google-sheet-form.tsx
src/components/sites/data-source-status.tsx
```

`src/components/editor/*` 새 폴더를 만들 필요는 없습니다.

---

## Public Rendering Changes

**File to modify:** [site-content.tsx](/D:/Workspace/Nocode-tool/src/components/blocks/site-content.tsx)

현재 chart/table/stat block 렌더링은 이 파일 안에서 일어납니다.

그래서 `Live badge`도 여기서 처리합니다.

### Behavior

- dataset에 active `data_source`가 있으면 badge 표시
- `last_fetched_at` 이 있으면 상대 시각 표시
- `paused` 는 `Paused` badge
- `error` 는 `Sync error` badge

### Example

```txt
Monthly Revenue                    Live
Last synced 12 minutes ago
```

### Scope

Phase 1에서는 아래 블록에만 붙입니다.

- `stat_cards`
- `line_chart`
- `bar_chart`
- `data_table`

`profile`, `text`, `guestbook`에는 필요 없습니다.

---

## Cron Design

**File:** `src/app/api/cron/poll-google-sheets/route.ts`

### Why Route Handler

현재 앱은 Vercel 위에 올리는 구조이고, 프로젝트 단위 배포 흐름 안에서 관리하는 편이 단순합니다.

### Runtime

```ts
export const runtime = "nodejs";
```

### Method

`GET`

### Auth

`Authorization: Bearer ${process.env.CRON_SECRET}`

### Cron Config

**File:** `vercel.json`

```json
{
  "crons": [
    {
      "path": "/api/cron/poll-google-sheets",
      "schedule": "*/10 * * * *"
    }
  ]
}
```

### Important Constraint

이 스케줄은 Vercel Pro 이상 기준입니다.

Hobby에서는 아래 둘 중 하나만 허용합니다.

- daily cron으로 낮추기
- polling을 끄고 수동 sync만 제공하기

### Cron Flow

1. `CRON_SECRET` 검증
2. service-role client 생성
3. due source 후보 조회
4. 각 source마다 claim 시도
5. claim 성공한 source만 sync
6. 결과 집계 반환

### Query Rule

```sql
where provider = 'google_sheets'
  and sync_status = 'active'
  and next_fetch_at <= now()
order by next_fetch_at asc
limit 10
```

### Error Backoff

- error 1-2: same interval
- error 3-4: next fetch = now + interval * 2
- error 5+: `sync_status = 'error'`

---

## Admin Client

cron sync는 cookie auth가 없습니다.

그래서 새 admin client가 필요합니다.

**New file:** `src/lib/supabase/admin.ts`

```ts
import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

export function createAdminClient() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is required for cron sync.");
  }

  return createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}
```

---

## Environment Variables

현재 프로젝트 기준으로 맞춰 씁니다.

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=
CRON_SECRET=
```

이전 문서의 `NEXT_PUBLIC_SUPABASE_ANON_KEY` 표기는 현재 PlotRoom과 맞지 않습니다.

---

## Tests

### Unit

**File:** `src/lib/__tests__/google-sheets.test.ts`

- valid edit URL parse
- no gid -> default 0
- export URL parse
- invalid host reject
- malformed URL reject

### Unit

**File:** `src/features/datasets/__tests__/sync-google-sheet.test.ts`

- unchanged hash -> rows untouched
- changed content -> dataset replaced
- empty rows skipped
- row limit enforced
- column limit enforced
- error count increments

### Manual QA

1. dataset created from template
2. same dataset connects to Google Sheet
3. blocks still point to same dataset ID
4. sync changes values on public page
5. pause blocks cron updates
6. disconnect preserves existing rows
7. invalid public permission shows clear error

---

## Implementation Order

### Step 1

`data_sources` migration + enum extension + `replace_dataset_contents()` function

### Step 2

`google-sheets.ts` URL parser

### Step 3

`DataSourceRecord` types + `DatasetRecord.source_type` extension

### Step 4

`sync-google-sheet.ts` 구현

### Step 5

editor/public queries에 `dataSources` 추가

### Step 6

server actions: connect / sync now / pause / resume / disconnect

### Step 7

`editor-shell.tsx` datasets 패널에 연결 UI 추가

### Step 8

`site-content.tsx` 에 live badge + last synced 표시

### Step 9

`admin.ts` + cron route + `vercel.json`

---

## Risks We Should Name Explicitly

### 1. Schema drift breaks chart config

Google Sheet 컬럼이 바뀌면 기존 차트의 `xKey`, `yKeys`가 틀어질 수 있습니다.  
Phase 1에서는 자동 복구하지 않습니다. 경고만 보여줍니다.

### 2. Hobby plan cannot deliver "live" polling

이건 기술 문제가 아니라 배포 정책 문제입니다.  
무료 배포에서 실시간에 가까운 동기화를 약속하면 제품 설명이 거짓말이 됩니다.

### 3. Google public sheet availability is not guaranteed

403, 429, temporary redirects, network timeout이 모두 발생할 수 있습니다.  
그래서 `error` 상태와 `last_successful_at`가 꼭 필요합니다.

### 4. Large sheet replacement is expensive

10,000행 전체 교체는 가볍지 않습니다.  
Phase 1에서는 diff sync를 하지 않고 full replace로 갑니다. 단순함을 선택합니다.

---

## Non-Negotiable Decisions

1. dataset ID는 유지한다.
2. sync는 atomic replace로 처리한다.
3. connect flow는 server action으로 구현한다.
4. public page freshness는 DB fetch에 맡기고 ISR은 미룬다.
5. Vercel Hobby 제약은 문서와 UI에서 숨기지 않는다.

---

## Final Sentence

좋은 연동은 새로운 기능처럼 보이지 않습니다. 이미 있던 데이터셋이 조용히 살아나야 합니다.
