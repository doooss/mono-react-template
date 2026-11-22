# react-template

React 프론트엔드 모노레포 템플릿 — pnpm 11 · Turborepo · React Router 8 (Vite 8) · React 19 · Tailwind 4 · 커밋 단위 CI · 현재 사양(스크린샷 + 사용 설명서) 중심 작업 기록. 런타임 서버 없이 **정적 파일로 배포**하는 앱 2개 — **정적 사이트**(전 경로 HTML)와 **CSR 앱**(SPA) — 가 UI · 트래킹(GTM) 설정을 공유한다.

## 시작

요구: Node ≥22.22 (CI 24), pnpm 11 — `corepack enable` (Node 25+ 는 corepack 미동봉 → `npm i -g corepack` 먼저, 또는 `npm i -g pnpm@11`).

```bash
pnpm install
pnpm dev:static                  # http://localhost:3000 (정적 사이트)
pnpm dev:csr                     # http://localhost:3001 (CSR 앱)
```

사양 스크린샷을 처음 찍는 머신: `pnpm --filter e2e exec playwright install --only-shell chromium`.

## 구조

```
apps/static/                 정적 사이트 — React Router, prerender: true (전 경로 HTML) · 컴포넌트 미리보기
apps/csr/                    CSR 앱 — React Router SPA mode (index.html 셸)
packages/tracking/           @repo/tracking — GTM · dataLayer · page_view (두 앱 공유, JIT)
e2e/                         사양 스크린샷 (Playwright) — 사양 `app` 에 맞는 앱 빌드에서 찍는다
packages/ui/                 @repo/ui — 공유 컴포넌트 (JIT, 빌드 없음)
packages/config/             @repo/{typescript,eslint,prettier}-config
docker/                      (선택) 배포 이미지 — 앱별 정적 빌드 + nginx (<app>.Dockerfile · <app>.nginx.conf)
docs/specs/                  현재 사양 (pages · components · flows) + pages/assets 스크린샷
docs/adr/                    결정 기록
agent-work/                  task 추적 + 출고 게이트
.github/                     CI · PR 자동화 · 릴리스 · 배포
.claude/                     에이전트 규칙 · 스킬 · 서브에이전트 (CLAUDE.md 가 인덱스)
```

## 앱 2개 — 정적 사이트 · CSR 앱

| 앱            | 렌더링                                          | 빌드 결과 (`build/client`)       | 쓰는 곳                                   | 개발 서버 |
| ------------- | ----------------------------------------------- | -------------------------------- | ----------------------------------------- | --------- |
| `apps/static` | `ssr: false` + `prerender: true` — 전 경로 HTML | `<path>/index.html` + `404.html` | 랜딩 · 소개 · 약관 (검색 · 공유 미리보기) | :3000     |
| `apps/csr`    | `ssr: false` (SPA mode) — 브라우저 렌더         | `index.html` 셸                  | 로그인 뒤 · 사용자별 화면                 | :3001     |

둘 다 React Router framework mode — 라우트 등록 · 사양 스크린샷 · `client-js` · 배포(nginx) 방식이 같다. 한쪽만 필요하면 다른 앱의 `apps/<app>` · `docker/<app>.*` · 루트 `dev:<app>` 스크립트 · `e2e/plan.ts` `APPS` 항목 · `.github/labeler.yml` 항목을 지우고 `DEPLOY_APPS` 변수를 남는 앱으로 둔다 (`_deploy.yml` 기본값도).
호스트 규칙 · 정적 호스팅(S3 · CDN · Netlify 등) 설정 → [docs/ci-cd.md](docs/ci-cd.md#4-배포--선택-deploy_enabledtrue).

## 트래킹 — 두 앱 공유 (`@repo/tracking`)

```bash
# 저장소 루트 .env.local (두 앱이 같이 읽는다 — vite envDir)
VITE_GTM_ID=GTM-XXXXXXX
# VITE_GTM_AUTH=… VITE_GTM_PREVIEW=env-N   # GTM 환경(스테이징)
# VITE_CONSENT_DEFAULT=denied              # Consent Mode v2 기본값
```

- 각 앱 `root.tsx` 가 같은 컴포넌트를 쓴다 — `<TrackingHead>` (GTM 스니펫, 빌드 시 HTML 에 들어감) · `<TrackingNoScript>` · `<PageViewTracker>` (첫 화면 + 클라이언트 이동마다 `page_view`).
- 이벤트 = `track('cta_click', { location: 'hero' })` — 이벤트 이름 · 파라미터 타입은 앱마다 `src/tracking.ts` 에 선언.
- GTM 에서는 페이지뷰 태그를 Custom Event `page_view` 로 받는다. 상세 → [docs/specs/flows/tracking.md](docs/specs/flows/tracking.md).

## 명령

| 명령                                                            | 역할                                                                                                   |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `pnpm dev:static` · `pnpm dev:csr`                              | 개발 서버 (:3000 · :3001)                                                                              |
| `pnpm build` · `pnpm start`                                     | 정적 빌드 · 배포 규칙 그대로 서빙 (sirv, static :3000 · csr :3001)                                     |
| `pnpm check-types` · `pnpm lint` · `pnpm test`                  | 검사 (CI 동일)                                                                                         |
| `pnpm lint:fix` · `pnpm format`                                 | 자동 수정 (format 은 md 포함)                                                                          |
| `pnpm spec:shots` (`SPEC=<id>` 지정)                            | page · component 사양의 route → `{pages,components}/assets/<slug>.<viewport>.png` (사양 `app` 의 빌드) |
| `pnpm spec:shots:changed`                                       | 작업 중 바뀐 코드의 사양(+ 그것을 쓰는 화면)만 다시 찍기                                               |
| `pnpm client-js` (`--app apps/<app>` · `--route /x` · `--json`) | 앱 · 경로별 초기 로드 JS (gzip) + HTML/SPA 여부 — `pnpm build` 뒤. page 사양 `## 클라이언트 JS`        |
| `pnpm analyze`                                                  | 클라이언트 번들 모듈 treemap → `apps/<app>/build/stats.html`                                           |
| `pnpm docker:build`                                             | 로컬 이미지 (`static:local` · `csr:local`, nginx :8080)                                                |
| `pnpm task:status` · `pnpm task:new <epic\|misc> <slug>`        | task 조회 · 생성                                                                                       |
| `pnpm adr:new <slug>` · `pnpm ship:check`                       | ADR 생성 · 출고 게이트 검증                                                                            |

## 작업 방식 — 현재 사양과 흐름을 남긴다

```
task 생성 → 구현 → [출고 게이트] → 한 커밋 (코드 + task + 사양 + 스크린샷 + ADR)
              1 로컬 검증
              2 적대적 리뷰 (필수 · 새 컨텍스트 리뷰어)
              3 작업 기록 압축 (최종 사양 · 예외 케이스 · 결정 · 검증)
              4 ADR (또는 none — 사유)
              5 현재 사양 덮어쓰기 — page 는 스크린샷 + 사용 설명서 + 상태
```

- `docs/specs/` 만 읽으면 지금 화면과 동작을 알 수 있게 유지한다. 이력은 git · task · ADR.
- prod / 배포 확인은 작업 단계가 아니다.
- 상세: [agent-work](agent-work/README.md) · [사양 규칙](.claude/rules/current-spec.md) · [ADR-0002](docs/adr/0002-current-spec-ship-gate.md).

## 커밋 / CI

Conventional Commits + footer (`Refs:` task id · `Spec:` 사양 경로 | pending | none · `ADR:` 번호 | none).
CI 가 커밋마다 감사하고 (done task 의 page 사양은 스크린샷 존재까지) Actions Summary 에 표로 남긴다.
릴리스 태깅 · Docker 배포는 저장소 변수로 켜는 선택 기능 → [docs/ci-cd.md](docs/ci-cd.md).

## 메모

- 브라우저 env = `VITE_*` (`import.meta.env`), 저장소 루트 `.env*` 를 두 앱이 함께 읽는다 (`envDir`). 빌드 시 인라인 — 비밀값 금지.
- static 의 모든 경로와 두 앱의 root 는 빌드 시 Node 에서 렌더된다 → 렌더 중 `window` 접근 금지 ([react.md](.claude/rules/react.md#렌더링--배포)).
- 새 workspace UI 패키지 = 쓰는 앱의 `package.json` 의존 (`"@repo/<name>": "workspace:*"`) + 그 앱 `src/app.css` `@source` 등록.
