# PlotRoom

Meta: 데이터와 기록과 방문 흔적이 함께 사는 공개형 개인 공간 빌더입니다.  
Tags: 22B Labs, 제4의 길, PlotRoom, minihome, no-code, Next.js, Supabase, public page, data blocks

PlotRoom은 "예쁜데 비어 있는 페이지"와 "강력하지만 차가운 데이터 도구" 사이의 빈자리를 메우기 위해 시작했습니다.  
PlotRoom exists to fill the gap between pages that look nice but say little, and data tools that are powerful but feel emotionally empty.

누군가는 자기 소개를 남기고 싶고, 누군가는 숫자의 변화를 보여주고 싶고, 또 누군가는 누가 다녀갔는지 흔적이 남는 공간을 갖고 싶어 합니다. PlotRoom은 그 셋을 한 방 안에 넣으려는 시도입니다.  
Some people want to introduce themselves. Some want to show change through numbers. Some want a room where visitors leave traces behind. PlotRoom tries to hold all three in one place.

## Why This Exists

PlotRoom은 단순한 홈페이지 빌더가 아닙니다.  
PlotRoom is not just another homepage builder.

이 프로젝트의 핵심은 "페이지를 만든다"가 아니라 "데이터가 살아 있는 자기 방을 연다"입니다. 글, 차트, 표, 방명록이 따로 노는 것이 아니라 한 사람의 결로 묶여야 합니다.  
The core idea is not "build a page" but "open a personal room where data feels alive." Text, charts, tables, and guestbook entries should feel like one person's world, not disconnected widgets.

## What You Can Do

- 템플릿으로 바로 시작할 수 있습니다.  
  Start from a template instead of a blank canvas.
- 프로필, 소개글, 링크, 데이터 카드, 차트, 테이블, 방명록을 한 페이지에 둘 수 있습니다.  
  Place profile, intro, links, stat cards, charts, tables, and a guestbook on one page.
- CSV를 올리거나 직접 데이터를 붙여 넣어 블록과 연결할 수 있습니다.  
  Upload CSV data or paste data manually, then connect it to visual blocks.
- 공개된 Google Sheets를 연결해 데이터셋을 자동 갱신할 수 있습니다.  
  Connect a public Google Sheet and keep a dataset in sync automatically.
- 사이트를 공개/비공개로 전환하고 공개 URL로 배포할 수 있습니다.  
  Publish or unpublish a site and share it with a public URL.

## Who It Is For

- 개발자가 아니지만 자기 공간을 직접 만들고 싶은 사람  
  People who are not developers but still want to build their own public space
- 투자 기록, 독서 기록, 운동 기록, 프로젝트 로그를 예쁘게 공개하고 싶은 사람  
  People who want to share investing, reading, workout, or project logs in a beautiful way
- 작은 커뮤니티, 동호회, 프로젝트 팀의 가벼운 공개 페이지가 필요한 사람  
  Small communities, clubs, or project teams that need a lightweight public page

## Current MVP Scope

지금 구현된 방향은 작지만 분명합니다.  
The current scope is intentionally small, but clear.

- 사용자 인증  
  User authentication
- 사이트 생성  
  Site creation
- 템플릿 적용  
  Template application
- 공개 페이지 렌더링  
  Public page rendering
- 데이터셋 생성과 CSV 업로드  
  Dataset creation and CSV upload
- Google Sheets 연결, 수동 sync, pause/resume  
  Google Sheets connection, manual sync, pause/resume
- 통계 카드, 라인 차트, 바 차트, 데이터 테이블  
  Stat cards, line charts, bar charts, and data tables
- 익명 방명록과 기본 moderation  
  Anonymous guestbook with basic moderation

아직 하지 않은 것도 분명합니다.  
What is not built yet is also intentional.

- 복잡한 게시판  
  Complex boards or forums
- 실시간 협업  
  Real-time collaboration
- 커스텀 CSS 에디터  
  Custom CSS editor
- 결제 기능  
  Payments
- 범용 CMS 수준의 자유도  
  General-purpose CMS freedom

## Quick Start

처음 실행은 아래 순서대로 하시면 됩니다.  
Use the steps below for your first local run.

1. 의존성을 설치합니다.  
   Install dependencies.

   ```bash
   npm install
   ```

2. 환경 변수를 준비합니다.  
   Prepare environment variables.

   ```bash
   cp .env.example .env.local
   ```

3. `.env.local`에 Supabase 값을 넣습니다.  
   Fill `.env.local` with your Supabase values.

   ```env
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...
   CRON_SECRET=...
   ```

4. Supabase 마이그레이션을 적용합니다.  
   Apply the Supabase migration.

   Migration files:
   [20260403143000_initial_schema.sql](/D:/Workspace/Nocode-tool/supabase/migrations/20260403143000_initial_schema.sql)
   [20260403183000_add_google_sheet_data_sources.sql](/D:/Workspace/Nocode-tool/supabase/migrations/20260403183000_add_google_sheet_data_sources.sql)

5. 개발 서버를 실행합니다.  
   Start the development server.

   ```bash
   npm run dev
   ```

6. 브라우저에서 `http://localhost:3000`을 엽니다.  
   Open `http://localhost:3000` in your browser.

## Google Sheets Sync

Google Sheets 연동은 dataset을 새로 만드는 기능이 아니라, **기존 dataset을 살아 있게 만드는 기능**입니다.  
Google Sheets sync does not create a second dataset. It keeps your existing dataset alive.

연결 순서는 이렇습니다.  
The connection flow is simple.

1. Google Sheets에서 시트를 엽니다.  
   Open your Google Sheet.
2. `공유`에서 `링크가 있는 모든 사용자` + `뷰어`로 설정합니다.  
   Set sharing to `Anyone with the link` + `Viewer`.
3. PlotRoom 편집기에서 dataset 카드 아래에 URL을 붙여 넣습니다.  
   Paste the URL under the dataset card inside the PlotRoom editor.
4. `Connect & Sync`를 누릅니다.  
   Press `Connect & Sync`.
5. 연결 후 `Sync now`, `Pause`, `Resume`, `Disconnect`를 사용할 수 있습니다.  
   After connecting, you can use `Sync now`, `Pause`, `Resume`, and `Disconnect`.

중요한 점도 있습니다.  
There is one important deployment caveat.

- Vercel Hobby에서는 cron이 하루 1회만 가능하므로, 10분 단위 자동 갱신은 Pro 이상이 더 적합합니다.  
  On Vercel Hobby, cron jobs run only once per day, so 10-minute polling is better suited to Pro or above.
- 연결을 끊어도 dataset 자체와 기존 rows는 남습니다.  
  Disconnecting keeps the dataset and existing rows intact.

## Your First Room

처음 사용할 때는 이렇게 가시면 가장 쉽습니다.  
This is the easiest path for first-time users.

1. 회원가입 또는 로그인  
   Sign up or log in
2. 템플릿 선택  
   Choose a template
3. 제목과 슬러그 입력  
   Enter a title and slug
4. 데이터 붙여넣기 또는 CSV 업로드  
   Paste data or upload a CSV
5. 차트와 표가 잘 연결됐는지 확인  
   Check that your charts and tables are connected
6. `공개 배포`로 전환  
   Switch the site to `Published`
7. 공개 URL 공유  
   Share the public URL

## Project Structure

- [docs](/D:/Workspace/Nocode-tool/docs): 제품 방향, 아키텍처, 스키마 문서  
  Product direction, architecture, and schema docs
- [src/app](/D:/Workspace/Nocode-tool/src/app): Next.js App Router routes  
  Next.js App Router routes
- [src/components](/D:/Workspace/Nocode-tool/src/components): UI components  
  UI components
- [src/features](/D:/Workspace/Nocode-tool/src/features): feature-level logic  
  Feature-level logic
- [schemas/blocks](/D:/Workspace/Nocode-tool/schemas/blocks): block JSON schemas  
  Block JSON schemas
- [templates](/D:/Workspace/Nocode-tool/templates): starter templates  
  Starter templates
- [supabase/migrations](/D:/Workspace/Nocode-tool/supabase/migrations): database migrations  
  Database migrations

## Deployment

배포는 Vercel + Supabase 조합을 기준으로 설계했습니다.  
Deployment is designed around Vercel + Supabase.

1. Supabase 프로젝트를 준비합니다.  
   Prepare a Supabase project.
2. SQL 마이그레이션을 적용합니다.  
   Apply the SQL migration.
3. Vercel에 이 저장소를 연결합니다.  
   Connect this repository to Vercel.
4. 환경 변수 네 개를 등록합니다.  
   Add the four environment variables.
5. 배포 후 로그인, 사이트 생성, 공개 URL 흐름을 확인합니다.  
   After deployment, verify login, site creation, and public URL flow.

## What Still Needs Work

이 프로젝트는 이미 "보여줄 수 있는 상태"까지 왔지만, 아직 "누구에게나 매끄러운 상태"는 아닙니다.  
The project is already in a showable state, but not yet in its smoothest public-ready form.

- 드래그 기반 블록 정렬 UX 개선  
  Better drag-and-drop block ordering UX
- 데이터셋 행 수정/삭제 UI  
  Row-level dataset edit/delete UI
- 페이지 삭제와 정렬 UI  
  Page delete and ordering UI
- 더 강한 스팸 방지  
  Stronger spam prevention
- 테마 커스터마이징과 시각 polish  
  Theme customization and visual polish

## Validation

아래 검증은 통과했습니다.  
The following checks are passing.

```bash
npm run lint
npx tsc --noEmit
npm run build
```

## Docs

- [Master Plan](/D:/Workspace/Nocode-tool/docs/master-plan.md)
- [Technical Architecture](/D:/Workspace/Nocode-tool/docs/technical-architecture.md)
- [WBS](/D:/Workspace/Nocode-tool/docs/wbs.md)
- [DB Schema](/D:/Workspace/Nocode-tool/docs/db-schema.md)
- [Block Config Schema](/D:/Workspace/Nocode-tool/docs/block-config-schema.md)

## Maker's Note

좋은 도구는 사용자를 기능 앞에 세우지 않습니다. 먼저 방을 열어 주고, 그다음 표현하게 합니다. PlotRoom은 그 순서를 지키려는 제품입니다.  
A good tool does not throw users in front of features. It opens a room first, then lets them express themselves. PlotRoom is built to respect that order.

22B Labs · 제4의 길  
Data should feel inhabited.
