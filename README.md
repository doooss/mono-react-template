# react-template

React 프론트엔드 모노레포 템플릿 — pnpm 12 · Turborepo · React Router 8 (Vite 8) · React 19 · Tailwind 4 · 커밋 단위 CI · [pstack](.claude/rules/pstack.md) 작업 방식. 런타임 서버 없이 **정적 파일로 배포**하는 앱 2개 — **정적 사이트**(전 경로 HTML)와 **CSR 앱**(SPA) — 가 UI · 트래킹(GTM) 설정을 공유한다.

## 시작

요구: Node ≥22.22 (CI 24), pnpm 12 — `corepack enable` (Node 25+ 는 corepack 미동봉 → `npm i -g corepack` 먼저, 또는 `npm i -g pnpm@12`).

```bash
pnpm install
pnpm dev:static                  # http://localhost:3000 (정적 사이트)
pnpm dev:csr                     # http://localhost:3001 (CSR 앱)
```

## 구조

```
apps/static/                 정적 사이트 — React Router, prerender: true (전 경로 HTML)
apps/csr/                    CSR 앱 — React Router SPA mode (index.html 셸)
packages/tracking/           @repo/tracking — GTM · dataLayer · page_view (두 앱 공유, JIT)
packages/ui/                 @repo/ui — 공유 컴포넌트 (JIT, 빌드 없음)
packages/config/             @repo/{typescript,eslint,prettier}-config
docker/                      (선택) 배포 이미지 — 앱별 정적 빌드 + nginx (<app>.Dockerfile · <app>.nginx.conf)
docs/                        CI/CD 문서
.github/                     CI · PR 자동화 · 릴리스 · 배포
.claude/                     에이전트 규칙 + pstack 플러그인 설정 (AGENTS.md 가 인덱스, CLAUDE.md 가 가져온다)
```

## 앱 2개 — 정적 사이트 · CSR 앱

| 앱            | 렌더링                                          | 빌드 결과 (`build/client`)       | 쓰는 곳                                   | 개발 서버 |
| ------------- | ----------------------------------------------- | -------------------------------- | ----------------------------------------- | --------- |
| `apps/static` | `ssr: false` + `prerender: true` — 전 경로 HTML | `<path>/index.html` + `404.html` | 랜딩 · 소개 · 약관 (검색 · 공유 미리보기) | :3000     |
| `apps/csr`    | `ssr: false` (SPA mode) — 브라우저 렌더         | `index.html` 셸                  | 로그인 뒤 · 사용자별 화면                 | :3001     |

둘 다 React Router framework mode — 라우트 등록 · `client-js` · 배포(nginx) 방식이 같다. 한쪽만 필요하면 다른 앱의 `apps/<app>` · `docker/<app>.*` · 루트 `dev:<app>` 스크립트 · `.github/labeler.yml` 항목을 지우고 `DEPLOY_APPS` 변수를 남는 앱으로 둔다 (`_deploy.yml` 기본값도).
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
- 형식이 틀린 값(`GTM-` 아닌 ID, AUTH/PREVIEW 한쪽만 등)은 빌드 실패. 배포 이미지는 `.env*` 대신 GitHub Variables `VITE_GTM_*` 를 build-arg 로 받는다 ([ci-cd](docs/ci-cd.md#4-배포--선택-deploy_enabledtrue)).
- GTM 에서는 페이지뷰 태그를 Custom Event `page_view` 로 받는다 (All Pages 아님). Google 태그의 자동 page_view 와 GA4 향상된 측정의 "브라우저 기록 이벤트 기반 페이지 변경" 은 끈다 — 켜 두면 이동마다 2번. 코드 → [packages/tracking/src/](packages/tracking/src/).

## 명령

| 명령                                                            | 역할                                                               |
| --------------------------------------------------------------- | ------------------------------------------------------------------ |
| `pnpm dev:static` · `pnpm dev:csr`                              | 개발 서버 (:3000 · :3001)                                          |
| `pnpm build` · `pnpm start`                                     | 정적 빌드 · 배포 규칙 그대로 서빙 (sirv, static :3000 · csr :3001) |
| `pnpm check-types` · `pnpm lint` · `pnpm test`                  | 검사 (CI 동일)                                                     |
| `pnpm lint:fix` · `pnpm format`                                 | 자동 수정 (format 은 md 포함)                                      |
| `pnpm client-js` (`--app apps/<app>` · `--route /x` · `--json`) | 앱 · 경로별 초기 로드 JS (gzip) + HTML/SPA 여부 — `pnpm build` 뒤  |
| `pnpm analyze`                                                  | 클라이언트 번들 모듈 treemap → `apps/<app>/build/stats.html`       |
| `pnpm docker:build`                                             | 로컬 이미지 (`static:local` · `csr:local`, nginx :8080)            |

## 작업 방식 — pstack

Claude Code 는 저장소를 열면 [`.claude/settings.json`](.claude/settings.json) 이 `pstack@cursor-plugins` 설치를 제안한다. Cursor 는 `/add-plugin pstack`. 처음 한 번 `/pstack:setup-pstack` (Cursor `/setup-pstack`) 으로 모델을 고른다.

- 엄밀함이 필요한 작업 = `/pstack:poteto-mode` → 머지 전 `/pstack:interrogate` (독립 컨텍스트 리뷰).
- 작업 추적 파일 · 사양 문서 · ADR 을 두지 않는다. 코드 + 테스트가 사양, 왜는 커밋 메시지 · PR.
- 화면 변경 = 실행 중인 앱에서 확인 → PR 에 스크린샷 · 녹화 첨부. 상세 → [pstack 규칙](.claude/rules/pstack.md).

## 커밋 / CI

Conventional Commits, 본문 = 왜 ([commit-pr](.claude/rules/commit-pr.md)).
CI 가 커밋마다 형식 · `docs`/`ci` 커밋의 배포 산출물 변경을 감사하고 Actions Summary 에 표로 남긴다.
릴리스 태깅 · Docker 배포는 저장소 변수로 켜는 선택 기능 → [docs/ci-cd.md](docs/ci-cd.md).

## 메모

- 브라우저 env = `VITE_*` (`import.meta.env`), 저장소 루트 `.env*` 를 두 앱이 함께 읽는다 (`envDir`). 빌드 시 인라인 — 비밀값 금지.
- static 의 모든 경로와 두 앱의 root 는 빌드 시 Node 에서 렌더된다 → 렌더 중 `window` 접근 금지 ([react.md](.claude/rules/react.md#렌더링--배포)).
- 새 workspace UI 패키지 = 쓰는 앱의 `package.json` 의존 (`"@repo/<name>": "workspace:*"`) + 그 앱 `src/app.css` `@source` 등록.
