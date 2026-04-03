# Technical Architecture

Meta: MiniHome Data Builder MVP를 구현 가능한 구조로 번역한 기술 아키텍처 문서입니다.
Tags: 22B Labs, architecture, nextjs, supabase, rls, echarts

## Architecture Thesis

이 제품의 기술 구조는 세 가지를 동시에 만족해야 합니다. 편집은 쉬워야 하고, 공개 페이지는 빨라야 하며, 멀티테넌트 데이터는 좁게 잠겨 있어야 합니다. 그래서 구조는 "템플릿 기반 편집기 + JSON 블록 렌더러 + Supabase 권한 경계"로 단순하게 잡습니다.

## 시스템 구성

### Frontend

- Next.js App Router
- React + TypeScript
- Tailwind CSS
- dnd-kit
- React Hook Form + Zod
- ECharts
- TanStack Table

### Backend

- Supabase Auth
- Supabase Postgres
- Supabase Storage
- Vercel Serverless / Route Handlers

## 핵심 설계 결정

### 1. 사용자 원본은 `auth.users`, 제품 프로필은 `profiles`

인증 정보와 제품 프로필을 섞지 않습니다. 로그인 정체성은 Supabase Auth가 맡고, 공개 화면에 필요한 정보는 `profiles`가 맡습니다. 이 분리는 나중에 공개 프로필 정책을 조정할 때 비용을 크게 줄입니다.

### 2. 공개 URL은 MVP에서 `/s/[slug]`

루트 슬러그는 낭만적이지만 예약어 충돌과 라우팅 복잡도를 부릅니다. MVP는 예쁜 구조보다 안정적인 구조를 먼저 택합니다.

### 3. 블록은 전부 `config_json`으로 저장

블록 타입마다 개별 테이블을 만들지 않습니다. 공통 블록 테이블 하나와 타입별 JSON Schema로 제약을 나누는 편이 확장성과 구현 속도 모두에 유리합니다.

### 4. 데이터셋 스키마는 `schema_json`, 행 데이터는 `dataset_rows.row_json`

정규화된 분석 DB를 만들지 않습니다. MVP의 목표는 복잡한 쿼리가 아니라, 비개발자가 올린 작은 데이터셋을 안정적으로 렌더링하는 것입니다.

### 5. 게시판 대신 방명록

이 제품에서 가장 비싼 기능은 커뮤니티가 아니라 커뮤니티 운영입니다. 그래서 초기 소셜 기능은 방명록으로 제한합니다.

## 런타임 흐름

### 인증 흐름

1. 사용자가 Supabase Auth로 가입하거나 로그인합니다.
2. `auth.users` 생성 시 트리거가 `profiles`를 만듭니다.
3. 대시보드는 `profiles.id = auth.uid()` 기준으로 권한을 가집니다.

### 편집 흐름

1. 사용자가 템플릿을 고릅니다.
2. 앱은 템플릿 JSON을 site, page, block, dataset 구조로 변환합니다.
3. 블록 편집 폼은 JSON Schema 기반으로 값을 검증합니다.
4. 검증된 `config_json`만 DB에 저장합니다.

### 공개 렌더링 흐름

1. 사용자가 `/s/[slug]`에 접근합니다.
2. 서버 컴포넌트가 공개된 site, page, block, dataset을 한 번에 읽습니다.
3. 블록 렌더러가 타입에 따라 적절한 UI를 그립니다.
4. 모바일에서는 데이터 테이블을 카드형으로 폴백합니다.

### CSV 업로드 흐름

1. 사용자가 CSV를 업로드합니다.
2. 파서가 헤더와 샘플 행으로 열 타입을 추론합니다.
3. 타입 후보는 `text`, `number`, `date`로만 제한합니다.
4. 확정된 스키마와 행 데이터를 transaction 안에서 저장합니다.

### 방명록 흐름

1. 공개 페이지에서 방명록을 작성합니다.
2. Route Handler가 honeypot, 길이, sanitize, rate limit을 먼저 처리합니다.
3. 통과한 데이터만 `guestbook_entries`에 저장합니다.
4. 사이트 소유자는 항목을 숨길 수 있습니다.

## 보안 경계

- 멀티테넌트 테이블은 전부 RLS를 켭니다.
- 공개 읽기는 `is_published = true` 조건 아래서만 허용합니다.
- 소유자 쓰기는 `auth.uid()` 기준으로만 허용합니다.
- 익명 방명록 입력은 published site에만 허용합니다.
- HTML 입력은 허용하지 않고, Markdown 또는 plain text만 받습니다.
- 업로드 파일은 화이트리스트 기반 MIME 검사로 제한합니다.

## 성능 원칙

- 공개 렌더링은 서버 컴포넌트 우선으로 구성합니다.
- 블록 목록은 페이지 단위로 한 번에 가져오고, 블록 내부에서 중복 fetch를 하지 않습니다.
- FK 컬럼은 전부 인덱싱합니다.
- 자주 쓰는 조건은 partial index로 잡습니다.
- 사이트별 데이터셋은 작은 크기를 전제로 하되, 모바일 렌더 비용을 항상 함께 본다.

## 의도적으로 늦추는 것

- 자유형 캔버스 배치
- 실시간 협업
- 게시판 글쓰기와 댓글 체계
- 외부 데이터 실시간 동기화
- 세밀한 테마 편집기

## 첫 구현 순서

1. Supabase 스키마와 RLS를 고정합니다.
2. 인증과 대시보드 골격을 만듭니다.
3. 사이트, 페이지, 블록 CRUD를 붙입니다.
4. 공개 렌더러를 먼저 안정화합니다.
5. 데이터셋과 CSV 흐름을 연결합니다.
6. 방명록을 마지막에 추가합니다.

이 제품의 기술적 핵심은 자유를 늘리는 데 있지 않습니다. 제한을 잘 설계해, 결과의 품질을 높이는 데 있습니다.
