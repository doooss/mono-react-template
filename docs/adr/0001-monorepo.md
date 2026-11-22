# ADR-0001 — pnpm + Turborepo 모노레포 (`apps/web` + `@repo/*`), React Router framework mode

- **Status**: Accepted
- **Date**: 2026-11-21
- **Refs**: 261121_001_monorepo-bootstrap

## Context

같은 사람이 만드는 FE(Next.js) · BE(NestJS) · 앱(Expo) 템플릿이 pnpm + Turbo 모노레포다. 이 템플릿은 nextjs-template 과 같은 구조 · 작업 체계를 유지하면서 **Next.js 의존을 없애는** 것이 목표다 — Node 런타임 서버 없이 정적 파일로 배포해야 하는 프로젝트용.

## Decision

- pnpm 11 workspace + Turborepo. 앱 `apps/web`, 공유 `packages/ui` · `packages/config/{typescript,eslint,prettier}`. scope = `@repo/*`.
- 앱 = **React Router 8 framework mode** (Vite 8 플러그인) — 라우트 설정(`src/routes.ts`) · 라우트 모듈(meta · clientLoader · ErrorBoundary) · 경로별 code split · typegen · 빌드 시 prerender 를 제공한다. 렌더링 · 배포 방식은 [ADR-0006](0006-static-deploy-prerender.md).
- `@repo/ui` 는 **JIT 패키지** — TS 소스를 `exports` 로 직접 노출. Vite 가 workspace 링크 패키지를 소스로 번들하므로 트랜스파일 설정이 없다. Tailwind 는 `@source` 로 패키지 소스를 스캔.
- 테스트 = Vitest (Vite 설정 · tsconfig paths 공유). Jest 는 Next 가 주던 SWC 변환이 없어 별도 변환기가 필요하다.

## Alternatives

| 대안                                       | 기각 이유                                                                                           |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| Vite + React Router data mode (라이브러리) | prerender · hydrate · route 별 split · 타입을 직접 만들어야 한다 — framework mode 가 같은 것을 제공 |
| Vite + react-dom/server 로 직접 prerender  | 위와 같음 + hydration 불일치 처리를 직접                                                            |
| TanStack Start · Astro                     | 라우터 · 렌더 모델이 바뀌어 nextjs-template 과 코드 구조가 멀어진다                                 |
| UI 패키지 사전 빌드 (tsup → dist)          | 빌드 · watch 단계 추가. Vite 가 소스를 번들하므로 이득 적음                                         |

## Consequences

- **긍정**: 앱 추가 = `apps/<name>` + `@repo/ui`. nextjs-template 과 같은 명령 · 출고 게이트 · CI. Next 전용 규칙(Server Component 경계 · `transpilePackages`)이 없다.
- **부정**: 라우트 = `routes.ts` 에 명시 등록 (파일 위치가 URL 이 아니다). 새 UI 패키지는 `@source` 등록 필요 (빠뜨리면 스타일 누락).
- **후속**: 공유 컴포넌트 공개 API 는 `docs/specs/components/` 에 현재 사양으로 유지.
