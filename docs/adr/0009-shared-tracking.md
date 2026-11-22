# ADR-0009 — 트래킹 = 공유 패키지 + 루트 env (GTM · dataLayer)

- **Status**: Accepted
- **Date**: 2026-11-22
- **Refs**: 261122_001_static-csr-tracking
- **Supersedes**: —

## Context

정적 사이트와 CSR 앱이 같은 GTM 컨테이너 · 같은 이벤트 규약으로 측정돼야 한다. 앱마다 스니펫을 붙이면 ID · 동의 기본값 · 페이지뷰 방식이 갈리고, 클라이언트 이동(두 앱 모두 로드 후 SPA)은 GTM 의 페이지 로드 트리거로 잡히지 않는다.

## Decision

- `@repo/tracking` (JIT) — `TrackingHead` (dataLayer · Consent Mode default · GTM 로더 inline script) · `TrackingNoScript` · `PageViewTracker` (첫 화면 + 이동마다 `page_view`, 키 = path + query) · `track()` · `updateConsent()`. 두 앱 root 가 같은 컴포넌트를 쓴다.
- 설정 = 저장소 루트 `.env*` 의 `VITE_GTM_ID` · `VITE_GTM_AUTH` · `VITE_GTM_PREVIEW` · `VITE_CONSENT_DEFAULT` — 두 앱 `envDir: '../..'`. `readTrackingConfig()` 가 형식을 검증하고, 틀리면 빌드가 실패한다 (값이 inline script 에 들어가므로).
- 스니펫은 빌드 시 HTML 에 들어간다 (static 경로별 HTML · 404.html · csr index.html) → 앱 JS 보다 먼저 GTM 시작. 배포 이미지는 GitHub Variables 를 build-arg 로 받는다 (`.env*` 는 이미지 밖).
- `page_view` 는 `Layout` 이 아니라 root 화면 · ErrorBoundary 에서 — 셸(HydrateFallback) 단계 · 리다이렉트 중인 URL 을 보내지 않는다.
- 이벤트 타입 = 앱마다 `TrackEvents` 모듈 확장 (`src/tracking.ts`) — 선언 안 한 이벤트는 컴파일 오류.

## Alternatives

| 대안                                      | 기각 이유                                                                                              |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 앱마다 `index.html` / root 에 스니펫 복사 | ID · 동의 · 페이지뷰 규칙이 갈린다                                                                     |
| `react-gtm-module` 등 외부 패키지         | 클라이언트에서 런타임 주입 — 빌드 HTML 에 없어 GTM 시작이 늦고, SPA 페이지뷰 · 동의는 어차피 직접 구현 |
| GTM History Change 트리거로 페이지뷰      | 첫 로드 · 이동 이벤트 모양이 앱 코드와 무관하게 바뀌고, 쿼리 변경 · 중복 기준을 앱이 통제하지 못한다   |
| 앱별 env 파일                             | "같은 설정" 이 목적 — 다른 컨테이너가 필요하면 앱 빌드 env 로 덮어쓴다                                 |

## Consequences

- **긍정**: 설정 한 곳, 두 앱 같은 이벤트 모양. 잘못된 ID 는 배포 전에 빌드에서 걸린다.
- **부정 / 비용**: GTM 쪽에서 페이지뷰 태그를 Custom Event `page_view` 로 바꿔야 한다 (자동 page_view 끔). 루트 env 를 두 앱이 모두 읽는다 (VITE_ 값은 어차피 공개).
- **후속**: 동의 배너 UI 가 생기면 `updateConsent` 를 연결.
