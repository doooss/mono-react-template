# React

`apps/*` · `packages/*` 코드에 적용.

## Stack

| 영역      | 선택                                                                                                                      |
| --------- | ------------------------------------------------------------------------------------------------------------------------- |
| Runtime   | Node 24 (engines ≥22.22) + pnpm 11 + Turborepo                                                                            |
| Framework | React Router 8 framework mode (Vite 8) + React 19 — `ssr: false` 정적 배포 (static = 전 경로 prerender · csr = SPA mode)  |
| Style     | Tailwind CSS 4 (`@tailwindcss/vite`, `@source` 로 workspace UI 패키지 스캔) + Pretendard                                  |
| Language  | TypeScript 6 (`check-types` = `react-router typegen && tsc --noEmit`). TS 7 은 typescript-eslint 미지원                   |
| Lint      | ESLint 9 flat (`@repo/eslint-config/react-app` = react · react-hooks · jsx-a11y). 10 은 eslint-plugin-react · a11y 미지원 |
| Test      | Vitest 5 (jsdom + Testing Library) · Playwright (사양 스크린샷)                                                           |

## 구조 · 계층

```
apps/static/ · apps/csr/    앱마다 같은 구조
  react-router.config.ts    static: prerender: true (+ 404.html) · csr: ssr: false 만 (SPA)
  src/root.tsx              HTML 셸 · 기본 meta · 트래킹(@repo/tracking) · ErrorBoundary (404 포함)
  src/routes.ts             라우트 등록 — 파일 위치가 URL 이 아니다, 여기서 연결
  src/routes/<name>.tsx     라우트 모듈 — 데이터 조립 + 화면 배치 (default export · meta · clientLoader)
  src/routes/<name>/        그 라우트 전용 컴포넌트
  src/components/           앱 공용 컴포넌트
  src/lib/                  순수 유틸 · API 클라이언트 (fetch + zod)
  src/tracking.ts           이 앱의 트래킹 이벤트 (TrackEvents 선언)
packages/ui/src/
  components/<name>.tsx     공유 UI (@repo/ui/components/<name>) — 도메인 모름, props 로만 동작
packages/tracking/src/      GTM 스니펫 · dataLayer · page_view (@repo/tracking)
```

라우트 모듈 → feature 컴포넌트 → `@repo/ui`. 외부 API 는 `lib/` 에서 zod parse 후 사용. 라우트 타입 = `import type { Route } from './+types/<name>'` (typegen).

## 렌더링 · 배포

배포 산출물 = `apps/<app>/build/client` 정적 파일. 런타임 서버 없음. **화면을 어느 앱에 둘지가 렌더링 방식을 정한다.**

| 앱       | 빌드 결과                                                                    | 쓰는 곳                                  |
| -------- | ---------------------------------------------------------------------------- | ---------------------------------------- |
| `static` | 모든 정적 경로 `<path>/index.html` (내용 포함, 로드 후 hydrate) + `404.html` | 검색 노출 · 공유 미리보기 · 첫 화면 속도 |
| `csr`    | `index.html` (root 셸만) → 브라우저가 모든 라우트 렌더                       | 로그인 뒤 화면 · 사용자별 데이터         |

- 호스트 규칙 — static: 파일 → `<path>/index.html` → `/404.html` (404) · csr: 파일 → `/index.html` (200). 정본 = nginx `docker/<app>.nginx.conf`. 로컬 `pnpm start` (sirv) 는 근사 — static 의 없는 경로는 빈 404 (404.html 안 씀), csr 은 점(`.`) 든 경로를 404 로.
- static 의 모든 경로와 두 앱의 root 는 빌드 시 Node 에서 렌더된다 → 렌더 중 `window` · `document` · `localStorage` 접근 금지 (effect · 이벤트 핸들러에서만).
- static: 데이터 = `loader` (빌드 시 한 번 실행돼 HTML 에 고정) 또는 `clientLoader`. 동적 경로(`/posts/:id`)는 값을 나열해야 HTML 이 된다 (`prerender: ({ getStaticPaths }) => [...getStaticPaths(), '/posts/1']`) — 나열 안 한 동적 경로는 **빌드 실패** (404.html 이 HTTP 404 로 정상 화면을 그리게 되므로). 판정 = 빌드된 HTML 이 React Router `matchRoutes` 로 그 라우트에 매칭되는지 (`buildEnd`). 루트 catch-all(`*`)은 404 화면용이라 예외. `action` · `headers` 불가.
- csr: 데이터 = `clientLoader` (브라우저). 없는 URL 도 HTTP 200 — 404 화면은 root `ErrorBoundary`.
- 트래킹 = 두 앱 root 의 `TrackingHead` · `TrackingNoScript` (Layout) · `PageViewTracker` (`App` · `ErrorBoundary` — Layout 아님) (`@repo/tracking`). 설정 = 루트 `.env*` `VITE_GTM_*` (두 앱 `envDir`). 이벤트 = `track()` + 앱 `src/tracking.ts` 의 `TrackEvents` → [flows/tracking.md](../../docs/specs/flows/tracking.md).

## 규칙

- 데이터 의존 화면은 loading · empty · error 를 처리하고 현재 사양 `## 상태` 와 맞춘다.
- 인터랙티브 요소는 native element (`button`, `a` / `<Link>`) + label 연결.
- 브라우저 노출 env = `VITE_*` (`import.meta.env.VITE_X`), 저장소 루트 `.env*` 에 (두 앱 공유) — 빌드 시 번들에 인라인되므로 비밀값 금지. 브라우저 코드에 `process.env` 없음. 새 env 는 `turbo.json` `globalEnv` 에도 (strict env mode).
- 새 workspace UI 패키지 = 쓰는 앱의 의존(`workspace:*`) + 그 앱 `app.css` `@source`. Vite 가 TS 소스를 그대로 번들한다 (별도 트랜스파일 설정 없음).
- 새 페이지 = 앱 선택(static | csr) → `src/routes/<name>.tsx` + `routes.ts` 등록 + `docs/specs/pages/<slug>.md` (`app`) + 스크린샷. 새 공유 컴포넌트 = `docs/specs/components/<name>.md` + 미리보기 `apps/static/src/routes/spec/components/<name>.tsx` (`routes.ts` spec 블록에 등록) + 스크린샷 ([current-spec.md](current-spec.md)). 수정했으면 `pnpm spec:shots:changed`.

## 클라이언트 JS

초기 로드 JS 를 작게 유지한다. 라우트 모듈은 자동으로 경로별 chunk 로 나뉜다.

| 확인                      | 명령                                                                                                                 |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| 경로별 초기 로드 (gzip)   | `pnpm build && pnpm client-js` (`--app apps/<app>` · `--route /x` · `--json`) — page 사양 `## 클라이언트 JS` 에 기록 |
| 어떤 모듈이 크기를 만드나 | `pnpm analyze` → `apps/<app>/build/stats.html` (treemap)                                                             |

- 무거운 컴포넌트(차트 · 에디터)는 `lazy()` + `Suspense` — 같은 번들에 그 모듈을 static import 하는 곳이 없어야 실제로 지연된다.
- export 가 많은 패키지(아이콘 등)는 개별 경로로 import.
