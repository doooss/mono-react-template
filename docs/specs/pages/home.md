---
entity: page
app: static
route: /
title: Home
screenshots: [desktop, mobile]
code:
  [
    apps/static/src/routes/home.tsx,
    apps/static/src/root.tsx,
    apps/static/src/routes.ts,
    apps/static/react-router.config.ts,
    apps/static/src/tracking.ts,
  ]
updated: 2026-11-22
refs: 261122_001_static-csr-tracking
---

# Home (`/`)

> 정적 사이트(`apps/static`) 시작 화면. 폰트 · 스타일 · 공유 UI · 트래킹 연결과 HTML 배포(prerender)가 동작하는지 보여준다.

## 화면

| desktop                             | mobile                            |
| ----------------------------------- | --------------------------------- |
| ![desktop](assets/home.desktop.png) | ![mobile](assets/home.mobile.png) |

## 사용 설명서

1. `/` 에 접속하면 화면 중앙에 제목 **Template**, 부제 **프리텐다드**, **Get started** 버튼이 세로로 보인다.
2. 내용은 HTML 에 이미 들어 있어 JS 가 로드되기 전에도 보인다 (빌드 시 prerender).
3. **Get started** 를 누르면 화면 변화 없이 트래킹 이벤트 `cta_click` (`location: hero`) 이 dataLayer 로 간다 ([트래킹](../flows/tracking.md)).

## 상태

| 상태                    | 조건      | 표시                                                         |
| ----------------------- | --------- | ------------------------------------------------------------ |
| default                 | 항상      | 위 화면 — 빌드 시 `apps/static/build/client/index.html` 생성 |
| loading / empty / error | 해당 없음 | 데이터 호출 없음                                             |

## 흐름

| 사용자 행동      | 호출 (API / 라우트)                        | 결과                    |
| ---------------- | ------------------------------------------ | ----------------------- |
| 페이지 진입      | 없음 (정적 HTML 응답)                      | 화면 표시               |
| 페이지 진입      | dataLayer `page_view`                      | GTM 이 받는다 (설정 시) |
| Get started 클릭 | dataLayer `cta_click` `{location: 'hero'}` | 화면 변화 없음          |

## 예외 케이스

| 케이스             | 동작                                                                                                                                                           | 근거                                                             |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| 좁은 화면 (mobile) | 패딩 `p-8` (sm 이상 `p-20`), 같은 세로 중앙 정렬                                                                                                               | `home.tsx` · mobile 스크린샷                                     |
| JS 로드 실패       | 화면은 그대로 보인다 (HTML) — 버튼 등 상호작용만 hydrate 전                                                                                                    | `prerender: true`                                                |
| 없는 경로 접속     | 호스트가 `404.html` 을 HTTP 404 로 → root ErrorBoundary "페이지를 찾을 수 없습니다" (콘솔에 hydration 경고 #418 — 화면 정상). 로컬 `pnpm start`(sirv)는 빈 404 | `react-router.config.ts` `buildEnd` · `docker/static.nginx.conf` |

## 알려진 한계

- Get started 버튼은 이벤트만 보낸다 (이동 없음) — 실제 진입 흐름이 생기면 이 문서와 함께 갱신.

## 구성

- [Button](../components/button.md) (`variant` 기본 `primary`)

## 클라이언트 JS

배포 HTML (prerender) · 초기 로드 121.8 KB gzip (`pnpm client-js --app apps/static --route /`, 6 chunks) — 거의 전부 React · React Router 런타임. 앱 코드는 `home` · `root` · `@repo/tracking` 수 KB.

## 근거

- `apps/static/src/routes/home.tsx` (`routes.ts` `index`) · `apps/static/src/root.tsx` (HTML 셸 · 기본 meta · 트래킹 · ErrorBoundary)
- `apps/static/react-router.config.ts` — `prerender: true` · `404.html`
