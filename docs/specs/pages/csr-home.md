---
entity: page
app: csr
route: /
title: App
screenshots: [desktop, mobile]
code:
  [
    apps/csr/src/routes/home.tsx,
    apps/csr/src/root.tsx,
    apps/csr/src/routes.ts,
    apps/csr/react-router.config.ts,
    apps/csr/src/tracking.ts,
  ]
updated: 2026-11-22
refs: 261122_001_static-csr-tracking
---

# App (`/`, csr)

> CSR 앱(`apps/csr`) 시작 화면. HTML 에는 셸만 있고 화면은 브라우저가 렌더한다 — 로그인 뒤 · 사용자별 화면이 들어갈 자리.

## 화면

| desktop                                 | mobile                                |
| --------------------------------------- | ------------------------------------- |
| ![desktop](assets/csr-home.desktop.png) | ![mobile](assets/csr-home.mobile.png) |

## 사용 설명서

1. `/` 에 접속하면 JS 가 로드된 뒤 화면 중앙에 제목 **App**, 부제 **브라우저에서 렌더되는 화면**, **Continue** 버튼이 세로로 보인다.
2. JS 가 로드되기 전에는 빈 화면이다 (HTML = root 셸만).
3. **Continue** 를 누르면 화면 변화 없이 트래킹 이벤트 `primary_action` (`screen: home`) 이 dataLayer 로 간다 ([트래킹](../flows/tracking.md)).

## 상태

| 상태                    | 조건         | 표시                                    |
| ----------------------- | ------------ | --------------------------------------- |
| default                 | JS 로드 후   | 위 화면                                 |
| JS 로드 전              | 첫 요청 직후 | 빈 화면 (root `HydrateFallback` = 없음) |
| loading / empty / error | 해당 없음    | 데이터 호출 없음                        |

## 흐름

| 사용자 행동   | 호출 (API / 라우트)                            | 결과                               |
| ------------- | ---------------------------------------------- | ---------------------------------- |
| 페이지 진입   | `index.html` (셸) → JS → dataLayer `page_view` | 화면 렌더, GTM 이 받는다 (설정 시) |
| Continue 클릭 | dataLayer `primary_action` `{screen: 'home'}`  | 화면 변화 없음                     |

## 예외 케이스

| 케이스             | 동작                                                                                    | 근거                                    |
| ------------------ | --------------------------------------------------------------------------------------- | --------------------------------------- |
| 좁은 화면 (mobile) | 패딩 `p-8` (sm 이상 `p-20`), 같은 세로 중앙 정렬                                        | `home.tsx` · mobile 스크린샷            |
| 없는 경로 접속     | 호스트가 `index.html` 을 HTTP 200 으로 → root ErrorBoundary "페이지를 찾을 수 없습니다" | `root.tsx` · `docker/csr.nginx.conf`    |
| JS 로드 실패       | 빈 화면                                                                                 | SPA mode (`ssr: false`, prerender 없음) |

## 알려진 한계

- 없는 경로에서 React hydration 경고(#418)가 콘솔에 남는다 — 셸(HydrateFallback)과 클라이언트의 404 화면이 달라 React 가 클라이언트 렌더로 복구한다. 화면 · 트래킹은 정상.
- Continue 버튼은 이벤트만 보낸다 (이동 없음).

## 구성

- [Button](../components/button.md) (`variant` 기본 `primary`)

## 클라이언트 JS

SPA · 초기 로드 121.8 KB gzip (`pnpm client-js --app apps/csr --route /`, 6 chunks) — 거의 전부 React · React Router 런타임.

## 근거

- `apps/csr/src/routes/home.tsx` (`routes.ts` `index`) · `apps/csr/src/root.tsx` (HTML 셸 · 기본 meta · 트래킹 · ErrorBoundary)
- `apps/csr/react-router.config.ts` — `ssr: false`, prerender 없음 → `build/client/index.html`
