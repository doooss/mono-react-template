# ADR-0008 — 정적 사이트 · CSR 앱 분리 (`prerender: true` / SPA mode)

- **Status**: Accepted
- **Date**: 2026-11-22
- **Refs**: 261122_001_static-csr-tracking
- **Supersedes**: [0006](0006-static-deploy-prerender.md)

## Context

앱 하나에서 `PRERENDER` 목록으로 경로마다 HTML / SPA 를 고르던 방식(ADR-0006)은 한 앱 안에 두 렌더링 규칙이 섞인다. 공개 페이지(검색 · 공유 미리보기)와 로그인 뒤 화면은 배포 규칙 · 404 처리 · 데이터 방식(`loader` vs `clientLoader`)이 다른데, 화면마다 목록을 보고 판단해야 했다. 프로젝트는 보통 둘 중 하나로 시작하거나 둘을 따로 배포한다.

## Decision

- 앱 2개. 둘 다 React Router 8 framework mode `ssr: false` (런타임 서버 없음):
  - `apps/static` — `prerender: true`: 모든 정적 경로를 빌드 시 HTML 로. SPA fallback 은 `buildEnd` 에서 `404.html` 로 바꾼다 → 호스트 규칙 = 파일 → `<path>/index.html` → `404.html` (HTTP 404).
  - `apps/csr` — prerender 없음 (SPA mode): `index.html` 셸 하나 → 호스트 규칙 = 파일 → `index.html` (200).
- 화면을 어느 앱에 두는지가 렌더링 방식을 정한다 (목록 관리 없음). UI · 트래킹 · 설정은 workspace 패키지로 공유.
- Docker · nginx · `start` · `client-js` · 사양 스크린샷이 앱별로 같은 규칙을 쓴다.

## Alternatives

| 대안                                                 | 기각 이유                                                                      |
| ---------------------------------------------------- | ------------------------------------------------------------------------------ |
| 한 앱 + `PRERENDER` 목록 유지 (ADR-0006)             | 렌더링 규칙이 경로마다 섞여 404 · 데이터 방식이 화면별로 달라진다              |
| CSR 앱을 Vite + React Router data mode(라이브러리)로 | 라우트 등록(`routes.ts`) · typegen · 스크린샷 · client-js 도구가 앱마다 갈린다 |
| static 도 SPA fallback 200 유지                      | 없는 경로가 200 이면 검색엔진이 soft 404 로 본다                               |
| 앱 하나 + 빌드 모드 변수                             | 같은 코드가 두 규칙을 모두 만족해야 하고, 배포 산출물이 설정에 따라 바뀐다     |

## Consequences

- **긍정**: 앱마다 규칙 하나. 한쪽만 필요하면 그 앱과 앱별 항목(스크립트 · `DEPLOY_APPS` · e2e `APPS`)을 지운다.
- **부정 / 비용**: static 은 동적 경로를 값으로 나열해야 한다 — 나열 안 하면 빌드 실패 (`buildEnd` 검사: 404.html 이 그 경로를 HTTP 404 로 정상 화면처럼 그리는 것을 막는다). root 셸 · 설정 파일이 두 벌 (공통 부분은 패키지로).
- **후속**: 런타임 데이터를 HTML 에 넣어야 하면 `ssr: true` 앱 추가 검토 (새 ADR).
