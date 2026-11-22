# Monorepo

패키지를 넘나드는 수정 · 새 패키지 · 의존성 추가 시. pnpm 11 workspace + Turborepo.

## Layout

```
apps/
  static/                    정적 사이트 — React Router prerender (package "static")
  csr/                       CSR 앱 — React Router SPA mode (package "csr")
packages/
  ui/                        @repo/ui — 공유 React 컴포넌트 (JIT: TS 소스 그대로 export, 빌드 없음)
  tracking/                  @repo/tracking — GTM · dataLayer · page_view (JIT, 두 앱 공유)
  config/{typescript,eslint,prettier}
e2e/                         사양 스크린샷 (Playwright 워크스페이스 "e2e")
docker/  docs/  agent-work/  scripts/
```

## Import 방향

```
ui · tracking ──► apps/{static,csr}        config/* ──► devDependency only
e2e (스크린샷) ──► 앱을 import 하지 않음 — 빌드해서 띄운다
```

- `packages/*` 는 `apps/*` 를 import 하지 않는다. 패키지 간 = workspace 이름 + exports 경로 (`@repo/ui/components/button`) — 상대 경로 · `src/` deep import 금지.
- JIT 패키지는 앱(Vite)이 소스 그대로 번들 — Tailwind `@source` 필수 ([react.md](react.md)).

## 알아둘 것

- turbo **strict env mode** — `turbo.json` `globalEnv` 에 없는 환경 변수는 태스크에 전달되지 않는다.
- 앱 env = 저장소 루트 `.env*` (두 앱 `vite.config.ts` `envDir: '../..'`). turbo `build` 입력에 `$TURBO_ROOT$/.env*`.
- pnpm 11 은 미승인 빌드 스크립트를 설치 오류로 처리 → `pnpm-workspace.yaml` `allowBuilds` 에 명시.
- lockfile = 루트 `pnpm-lock.yaml` 하나. `npm` / `yarn` 쓰지 않는다.
- `pnpm format` 은 md 포함 — docs / agent-work 도 prettier 대상.

## 명령

| 작업          | 명령                                                                     |
| ------------- | ------------------------------------------------------------------------ |
| 개발 서버     | `pnpm dev:static` (:3000) · `pnpm dev:csr` (:3001)                       |
| 빌드 / 실행   | `pnpm build` / `pnpm start` (정적 빌드를 sirv 로)                        |
| 검사          | `pnpm check-types` · `pnpm lint` · `pnpm test`                           |
| 사양 스크린샷 | `pnpm spec:shots` (`SPEC=<id\|slug>` 지정)                               |
| 의존성 추가   | `pnpm --filter <static\|csr> add <dep>` · 루트 도구 `pnpm add -wD <dep>` |

## 새 패키지

`packages/<name>/` · `name: "@repo/<name>"` · `private: true` · `exports` 로 공개 경로 명시 · `@repo/typescript-config/react-library.json` 확장 · `lint` / `check-types` 스크립트. 쓰는 앱에 의존 (`pnpm --filter <app> add @repo/<name>@workspace:*`) + 그 앱 `app.css` `@source` 추가 (클래스가 있으면). 공개 컴포넌트 사양 = `docs/specs/components/`.
