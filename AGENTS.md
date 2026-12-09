# react-template

React 프론트엔드 모노레포 템플릿. pnpm 12 + Turborepo + React Router 8 (Vite 8) + React 19 + Tailwind 4.

- `apps/static` — 정적 사이트, port 3000. `ssr: false` + `prerender: true` — 전 경로 HTML, 없는 경로 `404.html`
- `apps/csr` — CSR 앱 (SPA), port 3001. `ssr: false` — `index.html` 셸 + 브라우저 렌더
- `packages/{ui,tracking,config/*}` — 공유 (`@repo/*`, JIT = TS 소스 export). `@repo/tracking` = GTM · dataLayer · page_view (두 앱 공통 설정)

**작업 방식 = [pstack](.claude/rules/pstack.md).** 엄밀함이 필요한 작업은 `/pstack:poteto-mode` 로 시작하고, 머지 전 `/pstack:interrogate` 로 독립 리뷰. 코드 + 테스트가 사양, 변경 이유는 커밋 메시지 · PR. 커밋 · 푸시 · PR 은 사용자 요청 시에만.

Claude Code 와 Cursor 가 [.claude/rules/](.claude/rules/) 의 같은 규칙을 쓴다. 트리거에 맞는 파일만 읽는다.

## Rules

| 영역        | 파일                                         | Trigger                             |
| ----------- | -------------------------------------------- | ----------------------------------- |
| pstack      | [pstack.md](.claude/rules/pstack.md)         | 작업 시작 · 리뷰 · 완료 확인        |
| Commit & PR | [commit-pr.md](.claude/rules/commit-pr.md)   | 커밋 / PR                           |
| Code style  | [code-style.md](.claude/rules/code-style.md) | 코드 변경                           |
| React       | [react.md](.claude/rules/react.md)           | `apps/*` · `packages/*` 코드        |
| Monorepo    | [monorepo.md](.claude/rules/monorepo.md)     | 패키지 간 수정 / 새 패키지 / 의존성 |
| Testing     | [testing.md](.claude/rules/testing.md)       | 테스트 작성 · 수정                  |

## Paths

| 경로                                             | 역할                                           |
| ------------------------------------------------ | ---------------------------------------------- |
| [docs/ci-cd.md](docs/ci-cd.md)                   | CI(커밋 감사) · 릴리스 · 배포 (opt-in)         |
| [packages/tracking/src/](packages/tracking/src/) | 트래킹 — env · GTM 스니펫 · page_view · 이벤트 |
| [packages/ui/src/](packages/ui/src/)             | 공유 UI — 새로 만들기 전에 재사용              |

## Commands

```bash
pnpm dev:static                   # http://localhost:3000 (정적 사이트)
pnpm dev:csr                      # http://localhost:3001 (CSR 앱)
pnpm check-types && pnpm lint && pnpm test
pnpm build && pnpm start          # 정적 빌드 → sirv 로 서빙 (:3000 · :3001, 호스트 규칙 근사 — 정본 nginx)
pnpm client-js                    # 경로별 초기 로드 JS + HTML/SPA (build 후) · pnpm analyze = 모듈 treemap
```
