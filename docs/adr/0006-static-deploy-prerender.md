# ADR-0006 — 정적 배포 + 경로 단위 prerender (`ssr: false` + `PRERENDER`)

- **Status**: Superseded by [0008](0008-static-csr-apps.md)
- **Date**: 2026-11-21
- **Refs**: 261121_001_monorepo-bootstrap
- **Supersedes**: —

## Context

배포에 Node 서버를 두지 않고 정적 호스팅(nginx · CDN · 버킷)으로 내보내야 한다. 하지만 모든 화면을 빈 HTML + JS 로 내보내면 공개 페이지(랜딩 · 약관 · 소개)는 검색 노출 · 공유 미리보기 · 첫 화면이 나빠진다. 로그인 뒤 화면은 사용자별 데이터라 빌드 시 HTML 로 만들 수 없다.

## Decision

- React Router `ssr: false` — 런타임 서버 없음. 배포 산출물 = `build/client`.
- `react-router.config.ts` 의 `PRERENDER` 목록만 빌드 시 렌더 → `<path>/index.html` (내용 포함, 로드 후 hydrate). 기본 `['/']`.
- 나머지 경로 = SPA fallback. `buildEnd` 훅이 `'/'` 를 prerender 하지 않아도 항상 `__spa-fallback.html` 을 남긴다 → 호스트 규칙 하나: **파일 → `<path>/index.html` → `/__spa-fallback.html` (200)**.
- 같은 규칙을 세 곳이 쓴다: nginx (`docker/web.nginx.conf`) · 로컬 `pnpm start` (sirv) · 사양 스크린샷 서버.
- SPA 경로는 없는 URL 도 HTTP 200 → 404 화면은 root `ErrorBoundary` 가 그리고 `data-route-error` 로 표시 (spec:shots 가 오류 화면을 실패로 판정).

## Alternatives

| 대안                                    | 기각 이유                                                                                     |
| --------------------------------------- | --------------------------------------------------------------------------------------------- |
| 전부 SPA (`ssr: false`, prerender 없음) | 공개 페이지의 검색 · 공유 미리보기 · 첫 화면 손실                                             |
| 전부 prerender (`prerender: true`)      | 동적 · 사용자별 경로는 HTML 로 만들 수 없고, 빌드 시 렌더 불가한 화면까지 Node-safe 해야 한다 |
| 런타임 SSR (`ssr: true`)                | Node 서버 운영이 필요 — 이 템플릿의 전제(정적 배포)와 다르다. 필요하면 설정 하나로 전환 가능  |
| Vite 멀티 페이지(HTML 엔트리 여러 개)   | 페이지 간 라우터 · 레이아웃 공유가 끊기고, HTML 은 여전히 빈 셸 (내용은 JS 렌더)              |
| fallback 을 `index.html` 로 통일        | `'/'` 를 prerender 하면 홈 HTML 이 다른 경로에 내려가 hydrate 가 어긋난다                     |

## Consequences

- **긍정**: 어떤 정적 호스트에도 배포 가능 (Docker 이미지 = nginx, Node 없음). 페이지 단위로 HTML 배포를 켜고 끈다 (목록 한 줄).
- **부정 / 비용**: prerender 경로 · root 는 빌드 시 Node 에서 렌더 → 렌더 중 브라우저 API 금지. `loader` 는 prerender 경로에서만 (빌드 시 고정), `action` · `headers` 불가. 호스트마다 rewrite 규칙 설정이 필요하다. SPA 경로의 404 는 HTTP 200.
- **후속**: 런타임 데이터가 HTML 에 필요해지면 `ssr: true` 또는 `"unstable_api-only"` 검토 (새 ADR).
