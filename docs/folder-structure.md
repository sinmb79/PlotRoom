# Recommended Folder Structure

Meta: Next.js App Router 기준으로 MiniHome Data Builder MVP의 권장 폴더 구조를 정리한 문서입니다.
Tags: 22B Labs, folder-structure, nextjs, app-router, supabase

## 설계 기준

폴더 구조는 기술 취향을 드러내는 장식이 아니라, 팀이 어디에 무엇을 놓을지 덜 헷갈리게 만드는 약속입니다. 이 프로젝트는 기능 단위와 공유 레이어를 함께 가져가는 하이브리드 구조가 맞습니다.

## 권장 트리

```text
.
|-- README.md
|-- docs/
|-- schemas/
|   `-- blocks/
|-- supabase/
|   `-- migrations/
|-- templates/
`-- src/
    |-- app/
    |   |-- (auth)/
    |   |   |-- login/
    |   |   `-- signup/
    |   |-- (dashboard)/
    |   |   `-- dashboard/
    |   |       |-- layout.tsx
    |   |       |-- page.tsx
    |   |       |-- sites/
    |   |       |   |-- new/
    |   |       |   `-- [siteId]/
    |   |       |       |-- editor/
    |   |       |       |-- preview/
    |   |       |       `-- settings/
    |   |       `-- datasets/
    |   |           `-- [datasetId]/
    |   |-- (public)/
    |   |   `-- s/
    |   |       `-- [slug]/
    |   |           |-- page.tsx
    |   |           `-- [pageSlug]/
    |   `-- api/
    |       `-- guestbook/
    |-- components/
    |   |-- ui/
    |   |-- blocks/
    |   |-- charts/
    |   `-- tables/
    |-- features/
    |   |-- auth/
    |   |-- sites/
    |   |-- pages/
    |   |-- blocks/
    |   |-- datasets/
    |   |-- guestbook/
    |   `-- templates/
    |-- lib/
    |   |-- supabase/
    |   |-- validation/
    |   |-- utils/
    |   `-- constants/
    |-- server/
    |   |-- queries/
    |   |-- actions/
    |   `-- services/
    |-- styles/
    |   `-- globals.css
    `-- types/
```

## 라우트 기준

| 경로 | 목적 |
| --- | --- |
| `/login` | 사용자 로그인 |
| `/signup` | 사용자 회원가입 |
| `/dashboard` | 대시보드 홈 |
| `/dashboard/sites/new` | 사이트 생성 |
| `/dashboard/sites/[siteId]/editor` | 페이지 편집 |
| `/dashboard/sites/[siteId]/preview` | 드래프트 미리보기 |
| `/dashboard/sites/[siteId]/settings` | 사이트 설정 |
| `/dashboard/datasets/[datasetId]` | 데이터셋 관리 |
| `/s/[slug]` | 공개 홈 페이지 |
| `/s/[slug]/[pageSlug]` | 공개 보조 페이지 |
| `/api/guestbook` | 방명록 작성 엔드포인트 |

## 디렉터리 책임

### `src/features`

기능별 UI와 로직을 함께 둡니다. 사이트, 블록, 데이터셋, 방명록 같은 업무 단위는 여기서 끊는 편이 가장 덜 섞입니다.

### `src/components`

앱 전역에서 재사용하는 표현 컴포넌트를 둡니다. 블록 렌더러도 여기 두되, 블록별 비즈니스 로직은 `features/blocks`로 올리지 않는 것이 좋습니다.

### `src/server`

서버 액션, 데이터 조회, 조합 로직을 둡니다. UI 컴포넌트에서 Supabase 호출이 퍼지는 순간, 나중에 성능과 권한 경계가 흐려집니다.

### `src/lib/validation`

Zod와 JSON Schema 연결 지점을 둡니다. 이 제품은 폼과 블록 설정이 많기 때문에 검증 레이어를 한곳에 모으는 것이 중요합니다.

### `templates`

템플릿 시드는 코드가 아니라 제품 자산입니다. 그래서 앱 코드 바깥의 독립 디렉터리로 유지하는 편이 낫습니다.

## 피해야 할 구조

- 모든 것을 `components` 아래에 몰아넣는 구조
- 블록별 폴더 없이 거대한 editor 폴더 하나로 밀어넣는 구조
- 클라이언트 컴포넌트 안에서 직접 Supabase를 남발하는 구조
- 공개 렌더러와 편집 렌더러를 완전히 따로 복제하는 구조

좋은 구조는 나중에 리팩터링을 덜 하게 만드는 구조가 아니라, 지금 실수를 빨리 드러내는 구조입니다.
