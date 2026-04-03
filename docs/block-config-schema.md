# Block Config Schema Guide

Meta: MiniHome Data Builder MVP에서 사용하는 블록 config 구조와 JSON Schema 위치를 설명하는 문서입니다.
Tags: 22B Labs, block-system, json-schema, zod, validation

## 기본 생각

블록 시스템의 핵심은 "무엇이든 넣을 수 있는 JSON"이 아니라, "확장 가능하지만 예측 가능한 JSON"입니다. 자유로운 config는 구현을 빠르게 시작하게 하지만, 오래 두면 편집기와 렌더러를 함께 망가뜨립니다.

## 저장 규칙

- DB에는 `config_json`으로 저장합니다.
- 앱에서는 `config` 객체로 다룹니다.
- 저장 전에는 반드시 JSON Schema와 Zod 양쪽을 거칩니다.
- 렌더러는 schema를 통과한 값만 받는다고 가정합니다.

## 공통 블록 구조

```json
{
  "id": "block_profile_01",
  "type": "profile_header",
  "title": "프로필",
  "pageId": "page_home",
  "sortOrder": 0,
  "isVisible": true,
  "config": {}
}
```

## 지원 블록

| 블록 타입 | 목적 | Schema |
| --- | --- | --- |
| `profile_header` | 프로필 헤더와 상태 메시지 | [schemas/blocks/profile-header.schema.json](/D:/Workspace/Nocode-tool/schemas/blocks/profile-header.schema.json) |
| `text` | 소개글, 메모, 설명 | [schemas/blocks/text.schema.json](/D:/Workspace/Nocode-tool/schemas/blocks/text.schema.json) |
| `stat_cards` | KPI 카드 목록 | [schemas/blocks/stat-cards.schema.json](/D:/Workspace/Nocode-tool/schemas/blocks/stat-cards.schema.json) |
| `line_chart` | 선형 추세 차트 | [schemas/blocks/line-chart.schema.json](/D:/Workspace/Nocode-tool/schemas/blocks/line-chart.schema.json) |
| `bar_chart` | 막대 비교 차트 | [schemas/blocks/bar-chart.schema.json](/D:/Workspace/Nocode-tool/schemas/blocks/bar-chart.schema.json) |
| `data_table` | 읽기 중심 데이터 표 | [schemas/blocks/data-table.schema.json](/D:/Workspace/Nocode-tool/schemas/blocks/data-table.schema.json) |
| `guestbook` | 방명록 표시와 작성 폼 | [schemas/blocks/guestbook.schema.json](/D:/Workspace/Nocode-tool/schemas/blocks/guestbook.schema.json) |

## 검증 순서

1. 편집 패널에서 block type을 고릅니다.
2. 해당 타입의 폼이 schema 기반으로 렌더링됩니다.
3. 제출 시 Zod가 1차 검증합니다.
4. 서버 액션에서 JSON Schema를 다시 검증합니다.
5. 통과한 값만 `config_json`으로 저장합니다.

## 설계상 의도

### `profile_header`

프로필 자체보다 표현을 다룹니다. 사용자의 소개, 상태 메시지, 아바타 표현 방식을 조절합니다.

### `text`

리치 텍스트 에디터를 바로 넣지 않기 위해 Markdown 중심으로 제한합니다.

### `stat_cards`

데이터셋의 특정 열을 요약 카드로 보여주는 블록입니다. 계산식 엔진 없이도 충분히 설명력 있는 UI를 만드는 것이 목표입니다.

### `line_chart` / `bar_chart`

차트는 데이터 탐색 도구가 아니라 이야기 도구입니다. 그래서 고급 시리즈 설정 대신, 필수 축과 시리즈만 먼저 받습니다.

### `data_table`

편집용 그리드가 아니라 공개용 읽기 테이블입니다. 모바일 카드 폴백이 schema에 포함돼야 하는 이유가 여기에 있습니다.

### `guestbook`

방명록은 기능보다 분위기입니다. 그래서 시각적 톤과 빈 상태 메시지도 설정에 포함합니다.

## 레지스트리

통합 진입 schema는 [schemas/blocks/registry.schema.json](/D:/Workspace/Nocode-tool/schemas/blocks/registry.schema.json)입니다.

좋은 블록 시스템은 많은 블록이 아니라, 적은 블록으로 많은 장면을 만드는 시스템입니다.
