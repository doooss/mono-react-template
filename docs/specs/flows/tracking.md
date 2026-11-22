---
entity: flow
name: tracking
code:
  [
    packages/tracking/src,
    apps/static/src/root.tsx,
    apps/csr/src/root.tsx,
    apps/static/src/tracking.ts,
    apps/csr/src/tracking.ts,
    apps/static/vite.config.ts,
    apps/csr/vite.config.ts,
  ]
updated: 2026-11-22
refs: 261122_001_static-csr-tracking
---

# 트래킹 (GTM · dataLayer)

> 정적 사이트(`apps/static`)와 CSR 앱(`apps/csr`)이 같은 설정 · 같은 코드(`@repo/tracking`)로 GTM 에 같은 모양의 이벤트를 보낸다.

## 참여 화면

| 순서 | 화면             | 사양                                      |
| ---- | ---------------- | ----------------------------------------- |
| 1    | static 모든 경로 | [pages/home.md](../pages/home.md)         |
| 2    | csr 모든 경로    | [pages/csr-home.md](../pages/csr-home.md) |

## 설정 — 저장소 루트 `.env*` 하나 (두 앱 공유)

두 앱의 `vite.config.ts` 가 `envDir: '../..'` 라 루트 `.env` · `.env.local` · `.env.production` … 를 함께 읽는다. 값은 빌드 시 HTML · 번들에 들어간다 (공개 값만). **배포 이미지**는 `.env*` 를 넣지 않는다 — `_deploy.yml` 이 GitHub Variables `VITE_GTM_*` (environment 별 덮어쓰기 가능)를 build-arg 로 넘긴다. 변수가 없으면 트래킹 끔으로 빌드된다.

| 변수                                 | 값                                       | 없으면                                                     |
| ------------------------------------ | ---------------------------------------- | ---------------------------------------------------------- |
| `VITE_GTM_ID`                        | `GTM-XXXXXXX`                            | 트래킹 끔 — 스크립트 없음 (`track()` 은 dataLayer 만 채움) |
| `VITE_GTM_AUTH` · `VITE_GTM_PREVIEW` | GTM 환경(Admin → Environments) 값, 둘 다 | 라이브 컨테이너                                            |
| `VITE_CONSENT_DEFAULT`               | `granted` \| `denied`                    | Consent Mode 기본값 없음                                   |

형식이 틀리면(`GTM-` 아닌 ID, 따옴표 등 허용 안 되는 문자, AUTH/PREVIEW 한쪽만, 다른 consent 값) **빌드 실패** — root 가 빌드 시 렌더되며 `readTrackingConfig()` 가 throw.

## 단계

1. **HTML** — root `<head>` 의 `TrackingHead` (React 가 charset · viewport · meta · link 뒤에 둔다, 앱 스크립트보다는 앞): `dataLayer` · `gtag` 스텁 → (설정 시) `gtag('consent','default', {ad_storage, ad_user_data, ad_personalization, analytics_storage})` → `gtm.js` 비동기 로드. `<body>` 첫 요소 `TrackingNoScript`: GTM `<noscript>` iframe. static 은 경로별 HTML · `404.html`, csr 은 `index.html` 에 빌드 시 들어간다 → 앱 JS 보다 먼저 GTM 시작.
2. **page_view** — root 라우트 화면(`App`)과 root `ErrorBoundary` 의 `PageViewTracker` 가 화면이 그려진 뒤 · 클라이언트 이동마다 `{event: 'page_view', page_path, page_location, page_title}` push. 첫 로드는 라우터 초기화(`initialized` — 첫 clientLoader 완료)까지 기다린다: 셸 · 라우트 `HydrateFallback` 단계에는 제목이 아직 없고, clientLoader 가 리다이렉트하는 URL 까지 기록되기 때문. 키 = pathname + search (hash 만 바뀌면 안 보냄). 같은 URL 은 한 번 — StrictMode 이중 effect · 화면 ↔ ErrorBoundary 전환(remount)에도 (모듈 단위 마지막 키). 404 · 오류 화면도 page_view.
3. **앱 이벤트** — `track('<event>', params)` → `{event, ...params}` push. 이벤트 이름 · 파라미터 타입은 앱마다 `src/tracking.ts` 에서 `TrackEvents` 를 선언한다 (선언 안 한 이벤트는 타입 오류).
4. **동의** — 배너 응답 등에서 `updateConsent({...})` → `gtag('consent','update', …)`.

## GTM 컨테이너 설정 (사람이 할 일)

- GA4 등 페이지뷰 태그 트리거 = **Custom Event `page_view`** (All Pages 아님) — 두 앱 모두 로드 후 클라이언트 이동이라 페이지 로드 트리거는 첫 화면만 잡는다. 중복 방지: Google 태그의 자동 page_view(`send_page_view`) 끔 + GA4 향상된 측정의 "브라우저 기록 이벤트 기반 페이지 변경" 끔 (켜 두면 이동마다 page_view 가 2번).
- 앱 이벤트 = 같은 이름의 Custom Event 트리거 + Data Layer Variable (`location` · `screen` …).
- static / csr 을 같은 컨테이너로 받으면 `page_location` 호스트로 구분된다. 다른 컨테이너가 필요하면 앱별 빌드 env 로 `VITE_GTM_ID` 를 다르게 준다.

## 규칙 · 불변조건

- **R1** — HTML 에 들어가는 값은 형식 검증을 통과한 것만 (`GTM_ID_RE` · 환경 값 `[A-Za-z0-9_-]`, URL 은 `URLSearchParams`, consent 는 `JSON.stringify`).
- **R2** — 렌더 중 `window` 접근 없음 (빌드 시 Node 렌더). push 는 effect · 이벤트 핸들러에서만, `window` 없으면 no-op.
- **R3** — 두 앱이 같은 이벤트 모양을 쓴다: `page_view` 필드 · `track()` 의 `{event, ...params}`.

## 예외 케이스

| 케이스                                           | 동작                                           | 근거                                                       |
| ------------------------------------------------ | ---------------------------------------------- | ---------------------------------------------------------- |
| `VITE_GTM_ID` 비어 있음 / 공백                   | 스크립트 · noscript 없음                       | `tracking.test.ts › turns tracking off`                    |
| 따옴표 등이 든 ID · 환경 값                      | 빌드 실패                                      | `tracking.test.ts › rejects values …`                      |
| GTM 환경 + consent                               | consent default 가 gtm.js 로드보다 먼저        | `tracking.test.ts › sends consent defaults …`              |
| hash 만 바뀐 이동                                | page_view 안 보냄                              | `tracking.test.ts › keys on path and query`                |
| 광고 차단으로 gtm.js 실패                        | dataLayer push 는 계속 (오류 없음)             | `data-layer.ts` `push`                                     |
| csr 첫 로드 리다이렉트 (`/dashboard` → `/login`) | `/login` page_view 하나, 그 화면 제목          | `root.tsx` `App` 의 `PageViewTracker` (임시 라우트로 확인) |
| clientLoader 오류 · 404 화면                     | 그 URL page_view 한 번                         | `root.tsx` `ErrorBoundary` + 모듈 단위 키                  |
| 사양 스크린샷 빌드                               | 트래킹 끔 (`VITE_GTM_*` 빈 값) + GTM 요청 차단 | `e2e/playwright.config.ts` · `spec-shots.spec.ts`          |

## 알려진 한계

- 자동 테스트는 순수 로직만 — 실제 GTM 수신은 GTM Preview(Tag Assistant)로 확인.
- 404 진입 시 React hydration 경고(#418)가 콘솔에 남는다 (static `404.html` · csr 둘 다, 셸과 404 화면이 달라 React 가 클라이언트 렌더로 복구). 화면 · page_view 는 정상이지만, 이 복구가 hydration 전에 `<body>` 에 들어간 요소를 지운다 — GTM Custom HTML 태그가 넣는 위젯 · 픽셀 iframe 은 404 화면에서 사라진다 (정상 경로는 유지).
- 개발 서버에서 404 · 오류 화면으로 바뀔 때 "Encountered a script tag" 경고 (TrackingHead 가 클라이언트에서 다시 렌더 — 실행되지 않으므로 무해, production 빌드에는 없음).
- 동의 배너 UI 없음 (`updateConsent` 만 제공).

## 근거

- `packages/tracking/src/{config,gtm,data-layer,components}.ts(x)` · `tracking.test.ts`
- `apps/{static,csr}/src/root.tsx` — `TrackingHead` · `TrackingNoScript` · `PageViewTracker`
- `apps/{static,csr}/src/tracking.ts` — 앱별 `TrackEvents`
