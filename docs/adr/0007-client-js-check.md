# ADR-0007 — 클라이언트 JS 확인: route manifest (client-js) · visualizer (analyze)

- **Status**: Accepted
- **Date**: 2026-11-21
- **Refs**: 261121_001_monorepo-bootstrap
- **Supersedes**: —

## Context

모든 화면이 브라우저에서 렌더(또는 hydrate)되므로 초기 로드 JS 가 곧 첫 화면 비용이다. 클라이언트 JS 는 import 관계가 바뀌며 조용히 커지고, `lazy()` 도 같은 번들에 static import 가 하나라도 있으면 지연되지 않는다. Vite 빌드 출력은 chunk 별 크기만 보여주고 경로별 합계는 없다.

## Decision

- 빠른 확인 = `pnpm client-js` — React Router 빌드의 route manifest(`build/client/assets/manifest-*.js`)에서 경로마다 manifest + entry.client + route 체인(root → leaf)의 module · imports 를 모아 gzip 합산. 그 경로가 prerender HTML 인지(`html` 열)도 함께. page 사양 `## 클라이언트 JS` 에 기록한다.
- 원인 분석 = `pnpm analyze` — `ANALYZE=1` 빌드에서 `rollup-plugin-visualizer` 가 클라이언트 환경 번들만 `build/stats.html` (treemap, gzip) 로 남긴다.
- 예산(임계값) · CI 크기 검사는 두지 않는다 — 기록하고 비교한다.

## Alternatives

| 대안                                 | 기각 이유                                                                      |
| ------------------------------------ | ------------------------------------------------------------------------------ |
| Vite 빌드 로그의 chunk 크기만 보기   | 경로별 합계 · 공유 chunk 중복을 사람이 계산해야 한다                           |
| prerender HTML 의 modulepreload 파싱 | SPA 경로는 HTML 이 없어 측정할 수 없다                                         |
| CI 에서 크기 예산 강제               | 프레임워크 기본(약 120 KB gzip)만으로 기준이 흔들리고, 막을 기준 데이터가 없다 |

## Consequences

- **긍정**: 명령 하나로 경로별 크기 + HTML/SPA 배포 형태를 본다. 의존성 없는 스크립트.
- **부정 / 비용**: `client-js` 는 React Router manifest 형식(`window.__reactRouterManifest=`)에 의존 — 메이저 업그레이드 시 확인. CSS · 폰트는 합계에 없다 (JS 만).
- **후속**: 데이터가 쌓이면 예산 검토.
