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

두 앱의 `vite.config.ts` 가 `envDir: '../..'` 라 루트 `.env` · `.env.local` · `.env.production` … 를 함께 읽는다. 값은 빌드 시 HTML · 번들에 들어간다 (공개 값만).

| 변수                                 | 값                                       | 없으면                                                     |
| ------------------------------------ | ---------------------------------------- | ---------------------------------------------------------- |
| `VITE_GTM_ID`                        | `GTM-XXXXXXX`                            | 트래킹 끔 — 스크립트 없음 (`track()` 은 dataLayer 만 채움) |
| `VITE_GTM_AUTH` · `VITE_GTM_PREVIEW` | GTM 환경(Admin → Environments) 값, 둘 다 | 라이브 컨테이너                                            |
| `VITE_CONSENT_DEFAULT`               | `granted` \| `denied`                    | Consent Mode 기본값 없음                                   |

형식이 틀리면(`GTM-` 아닌 ID, 따옴표 등 허용 안 되는 문자, AUTH/PREVIEW 한쪽만, 다른 consent 값) **빌드 실패** — root 가 빌드 시 렌더되며 `readTrackingConfig()` 가 throw.

## 단계

1. **HTML** — root `<head>` 맨 앞 `TrackingHead`: `dataLayer` · `gtag` 스텁 → (설정 시) `gtag('consent','default', {ad_storage, ad_user_data, ad_personalization, analytics_storage})` → `gtm.js` 비동기 로드. `<body>` 맨 앞 `TrackingNoScript`: GTM `<noscript>` iframe. static 은 경로별 HTML · `404.html`, csr 은 `index.html` 에 빌드 시 들어간다 → 앱 JS 보다 먼저 GTM 시작.
2. **page_view** — root `Layout` 의 `PageViewTracker` 가 첫 렌더와 클라이언트 이동마다 `{event: 'page_view', page_path, page_location, page_title}` push. 키 = pathname + search (hash 만 바뀌면 보내지 않음, StrictMode 이중 effect 에도 한 번). 404 화면도 page_view.
3. **앱 이벤트** — `track('<event>', params)` → `{event, ...params}` push. 이벤트 이름 · 파라미터 타입은 앱마다 `src/tracking.ts` 에서 `TrackEvents` 를 선언한다 (선언 안 한 이벤트는 타입 오류).
4. **동의** — 배너 응답 등에서 `updateConsent({...})` → `gtag('consent','update', …)`.

## GTM 컨테이너 설정 (사람이 할 일)

- GA4 등 페이지뷰 태그 트리거 = **Custom Event `page_view`** (All Pages 아님) — 두 앱 모두 로드 후 클라이언트 이동이라 페이지 로드 트리거는 첫 화면만 잡는다. Google 태그의 자동 page_view(`send_page_view`)는 끈다 (중복 방지).
- 앱 이벤트 = 같은 이름의 Custom Event 트리거 + Data Layer Variable (`location` · `screen` …).
- static / csr 을 같은 컨테이너로 받으면 `page_location` 호스트로 구분된다. 다른 컨테이너가 필요하면 앱별 빌드 env 로 `VITE_GTM_ID` 를 다르게 준다.

## 규칙 · 불변조건

- **R1** — HTML 에 들어가는 값은 형식 검증을 통과한 것만 (`GTM_ID_RE` · 환경 값 `[A-Za-z0-9_-]`, URL 은 `URLSearchParams`, consent 는 `JSON.stringify`).
- **R2** — 렌더 중 `window` 접근 없음 (빌드 시 Node 렌더). push 는 effect · 이벤트 핸들러에서만, `window` 없으면 no-op.
- **R3** — 두 앱이 같은 이벤트 모양을 쓴다: `page_view` 필드 · `track()` 의 `{event, ...params}`.

## 예외 케이스

| 케이스                         | 동작                                    | 근거                                          |
| ------------------------------ | --------------------------------------- | --------------------------------------------- |
| `VITE_GTM_ID` 비어 있음 / 공백 | 스크립트 · noscript 없음                | `tracking.test.ts › turns tracking off`       |
| 따옴표 등이 든 ID · 환경 값    | 빌드 실패                               | `tracking.test.ts › rejects values …`         |
| GTM 환경 + consent             | consent default 가 gtm.js 로드보다 먼저 | `tracking.test.ts › sends consent defaults …` |
| hash 만 바뀐 이동              | page_view 안 보냄                       | `tracking.test.ts › keys on path and query`   |
| 광고 차단으로 gtm.js 실패      | dataLayer push 는 계속 (오류 없음)      | `data-layer.ts` `push`                        |

## 알려진 한계

- 자동 테스트는 순수 로직만 — 실제 GTM 수신은 GTM Preview(Tag Assistant)로 확인.
- 동의 배너 UI 없음 (`updateConsent` 만 제공).

## 근거

- `packages/tracking/src/{config,gtm,data-layer,components}.ts(x)` · `tracking.test.ts`
- `apps/{static,csr}/src/root.tsx` — `TrackingHead` · `TrackingNoScript` · `PageViewTracker`
- `apps/{static,csr}/src/tracking.ts` — 앱별 `TrackEvents`
