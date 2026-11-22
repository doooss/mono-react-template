# ADR-0005 — 의존성 기준선: React Router 8 · Vite 8 · Vitest 5 · TypeScript 6 · ESLint 9

- **Status**: Accepted
- **Date**: 2026-11-21
- **Refs**: 261121_001_monorepo-bootstrap
- **Supersedes**: —

## Context

템플릿 작성 시점(2026-11) 최신: React Router 8.5 · Vite 8.3 · `@tailwindcss/vite` 4.3 · Vitest 5.1 · jsdom 31 · React 19.3 · Playwright 1.65. 남은 메이저는 TypeScript 7 · ESLint 10.
제약: `eslint-plugin-react` · `eslint-plugin-jsx-a11y` 는 ESLint `≤9` 만 지원, typescript-eslint 는 TypeScript `<6.1` 만 지원한다. React Router 8 은 Node `≥22.22` 를 요구한다.

## Decision

- React Router 8 · Vite 8 · Vitest 5 · Tailwind 4 (`@tailwindcss/vite`) 최신.
- TypeScript **6.0**, ESLint · `@eslint/js` **9 유지**.
- `engines.node` = `>=22.22` (React Router 8 최소). `@types/node` 는 최소 지원 런타임(22)에 맞춘다.
- React Router 8 은 SPA · prerender 빌드에 `@react-router/node` · `isbot` 이 필요 없다 (기본 entry 사용) — 넣지 않는다.

## Alternatives

| 대안         | 기각 이유                                                      |
| ------------ | -------------------------------------------------------------- |
| ESLint 10    | peer 불일치 — eslint-plugin-react · jsx-a11y 가 10 미지원      |
| TypeScript 7 | typescript-eslint 미지원 — lint 가 깨진다                      |
| Jest 30      | Next(SWC) 변환이 빠지면 별도 변환기 필요 — Vitest 는 Vite 공유 |

## Consequences

- **긍정**: 지원되는 최신 조합. check-types · lint · test · build · spec:shots green.
- **후속**: eslint-plugin-react · jsx-a11y 의 ESLint 10 지원 · typescript-eslint 의 TS 7 지원 시 재검토.
