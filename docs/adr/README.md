# ADR

결정 기록 — "왜 이렇게 했나". 규칙 → [.claude/rules/adr.md](../../.claude/rules/adr.md). 생성 = `pnpm adr:new <slug> [제목]` 후 아래 표에 한 줄.

| #                                       | 제목                                                      | Status             | Date       |
| --------------------------------------- | --------------------------------------------------------- | ------------------ | ---------- |
| [0001](0001-monorepo.md)                | pnpm + Turborepo 모노레포, React Router framework mode    | Accepted           | 2026-11-21 |
| [0002](0002-current-spec-ship-gate.md)  | 현재 사양 중심 출고 게이트                                | Accepted           | 2026-11-21 |
| [0003](0003-optional-docker-deploy.md)  | CI 기본 on, 릴리스 · Docker 배포는 opt-in                 | Accepted           | 2026-11-21 |
| [0004](0004-minimal-tests.md)           | 테스트는 버그를 잡을 수 있을 때만                         | Accepted           | 2026-11-21 |
| [0005](0005-dependency-baseline.md)     | 의존성 기준선 (React Router 8 · Vite 8 · TS 6 · ESLint 9) | Accepted           | 2026-11-21 |
| [0006](0006-static-deploy-prerender.md) | 정적 배포 + 경로 단위 prerender                           | Superseded by 0008 | 2026-11-21 |
| [0007](0007-client-js-check.md)         | 클라이언트 JS 확인 (client-js · analyze)                  | Accepted           | 2026-11-21 |
| [0008](0008-static-csr-apps.md)         | 정적 사이트 · CSR 앱 분리 (prerender: true / SPA mode)    | Accepted           | 2026-11-22 |
| [0009](0009-shared-tracking.md)         | 트래킹 = 공유 패키지 + 루트 env (GTM · dataLayer)         | Accepted           | 2026-11-22 |
| [0010](0010-e2e-workspace.md)           | 사양 스크린샷 = 공용 e2e 워크스페이스 + 사양 app          | Accepted           | 2026-11-22 |
