# Database Schema Draft

Meta: Supabase 기반 MiniHome Data Builder MVP의 관계형 스키마와 제약 조건 초안입니다.
Tags: 22B Labs, database, supabase, postgres, RLS, schema

## 핵심 판단

이 제품은 겉보기에는 페이지 빌더지만, 실제로는 멀티테넌트 데이터 제품입니다. 그래서 스키마는 화면보다 권한 경계를 먼저 표현해야 합니다.

## 모델 원칙

- 인증 원본은 `auth.users`입니다.
- 제품 프로필은 `public.profiles`입니다.
- 공개 데이터는 `site` publish 상태를 기준으로 읽기를 엽니다.
- 블록 상세는 정규화 대신 `config_json`으로 저장합니다.
- 데이터셋 스키마는 `schema_json`, 행은 `row_json`으로 저장합니다.
- 게시판은 의도적으로 초기 스키마에서 제외합니다.

## ER 개요

```mermaid
erDiagram
  PROFILES ||--o{ SITES : owns
  THEMES ||--o{ SITES : styles
  SITES ||--o{ PAGES : contains
  PAGES ||--o{ BLOCKS : renders
  SITES ||--o{ DATASETS : stores
  DATASETS ||--o{ DATASET_ROWS : contains
  SITES ||--o{ GUESTBOOK_ENTRIES : receives
  PROFILES ||--o{ GUESTBOOK_ENTRIES : moderates
```

## 테이블 설명

### `profiles`

Supabase Auth와 분리된 공개 프로필입니다. `username`, `display_name`, `avatar_url` 같은 공개 UI 정보는 여기 둡니다.

### `themes`

MVP에서는 자유 편집 테마가 아니라 프리셋 선택형 테마만 제공합니다. 그래서 테마는 제품 자산으로 독립 테이블을 둡니다.

### `sites`

공개 URL, 테마, 제목, 게시 상태 같은 사이트 단위 메타를 관리합니다. MVP에서는 글로벌 고유 슬러그를 채택합니다.

### `pages`

한 사이트 안에서 홈과 보조 페이지를 관리합니다. `is_home = true`인 페이지는 사이트당 하나만 허용합니다.

### `blocks`

페이지 안에 놓이는 모든 블록의 공통 컨테이너입니다. 블록 타입과 `config_json`이 핵심입니다.

### `datasets`

사이트 소유 데이터셋의 이름, 입력 출처, 스키마 정의를 저장합니다.

### `dataset_rows`

데이터셋 실제 행 데이터를 보관합니다. MVP에서는 작은 공개 데이터셋을 전제로 합니다.

### `guestbook_entries`

익명 방문 흔적을 저장합니다. `status`와 `hidden_by`를 통해 최소 수준의 moderation을 지원합니다.

## 꼭 지켜야 하는 제약

1. `sites.slug`는 전역에서 유일해야 합니다.
2. `pages`는 사이트당 홈 페이지가 하나만 있어야 합니다.
3. `block_type`은 MVP 허용 목록만 받아야 합니다.
4. `config_json`, `schema_json`, `row_json`은 항상 JSON object여야 합니다.
5. 공개 조회는 published site 아래에서만 허용합니다.
6. `dataset` 열 타입은 앱 검증에서 `text`, `number`, `date`로 제한합니다.

## 인덱스 전략

- 모든 FK 컬럼에 인덱스를 둡니다.
- `pages(site_id, sort_order)`와 `blocks(page_id, sort_order)`는 정렬 조회를 위해 복합 인덱스를 둡니다.
- `guestbook_entries(site_id, created_at desc)`는 공개 방명록 조회를 위해 partial index를 둡니다.
- `pages(site_id) where is_home = true`는 partial unique index를 둡니다.

## RLS 전략

### 소유자 쓰기

사이트, 페이지, 블록, 데이터셋, 데이터 행, 방명록 숨김은 모두 `auth.uid()`가 사이트 소유자인지로 판단합니다.

### 공개 읽기

공개 읽기는 `sites.is_published = true`일 때만 허용합니다. 이 규칙을 site, page, block, dataset, guestbook 모두에 일관되게 걸어야 합니다.

### 익명 입력

방명록은 익명 insert를 허용하되, published site에만 허용합니다. rate limit과 honeypot은 앱 레이어에서 먼저 처리합니다.

## 의도적으로 하지 않은 것

- `posts` 테이블 생성
- 실시간 피드용 별도 이벤트 로그
- 복잡한 데이터 타입
- 자유형 block layout 좌표 저장

## 마이그레이션 파일

실제 초안 SQL은 [supabase/migrations/20260403143000_initial_schema.sql](/D:/Workspace/Nocode-tool/supabase/migrations/20260403143000_initial_schema.sql)에 있습니다.

복잡한 제품은 스키마가 아니라 예외에서 무너집니다. 그래서 좋은 스키마는 테이블 수보다 경계가 먼저 보여야 합니다.
