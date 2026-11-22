---
id: 261121_001_monorepo-bootstrap
date: 2026-11-21
task: monorepo-bootstrap
epic: 2611-template-bootstrap
status: progress
started-at: 2026-11-21
related-code:
  [apps/web, packages, .github, scripts, .claude, docs, agent-work, docker]
spec:
  - docs/specs/pages/home.md
  - docs/specs/components/button.md
adr: [0001, 0002, 0003, 0004, 0005, 0006, 0007]
review: pending
acceptance:
  - nextjs-template 기반 pnpm + Turbo 모노레포 (apps/web, @repo/ui, @repo/config/*) — next 의존성 없음
  - 앱 = React Router 8 framework mode (Vite 8) · React 19 · Tailwind 4 · Vitest
  - 정적 배포 — PRERENDER 경로만 빌드 시 HTML, 나머지는 SPA fallback. 호스트 규칙 하나 (nginx · sirv · spec:shots 동일)
  - nextjs-template 과 같은 작업 체계 — agent-work · 출고 게이트 · 현재 사양 · ADR · 커밋 감사 CI (공용 스크립트 동일)
  - pnpm spec:shots — 배포와 같은 정적 서버로 찍고, SPA 404 · 클라이언트 이동을 실패로 판정
  - 경로별 초기 로드 JS + HTML/SPA 여부 확인 (client-js · analyze)
  - check-types · lint · test · build · spec:shots · CI 스크립트 테스트 green
links: []
---

# React Router 모노레포 + 정적 배포(prerender) + 출고 게이트

## 목표

nextjs-template 과 같은 구조 · 작업 방식의 React 템플릿. Next 의존을 없애고, 배포에서 일부 페이지를 HTML 파일로 직접 내보낼 수 있게 한다.

## 범위

- in: React Router 앱 · 공유 UI · 설정 패키지, prerender + SPA fallback 배포 규칙, 사양 스크린샷, CI / 릴리스 / Docker(nginx) 배포, 규칙 · 문서
- out: 실제 앱 기능, 런타임 SSR, 정적 호스트별 IaC

## Acceptance

- [x] next 의존성 제거 (Vite 8 + React Router 8 framework mode)
- [x] `PRERENDER` 경로 = `build/client/<path>/index.html`, 그 외 = `__spa-fallback.html` (항상 같은 이름)
- [x] nginx · `pnpm start` · spec:shots 서버가 같은 규칙
- [x] check-types · lint · test · build · spec:shots green
- [ ] 출고 게이트 (/ship-task) — 적대적 리뷰 · 압축 기록

## 메모

<!-- 진행 중 자유 기록. 출고(ship-task) 시 이 섹션은 삭제하고 본문을
     ## 최종 사양 / ## 예외 케이스 / ## 결정 / ## 검증 으로 압축한다 -->

- 검증 (2026-11-21): `pnpm check-types` · `lint` · `test` (1) · `build` · `spec:shots` (3 shots) ✅. `client-js` `/` = html yes · 120.4 KB gzip.
- 음성 확인: 일반 빌드에서 `/spec/components/button` → 404 화면 → spec:shots 실패 ✅. `PRERENDER = []` → `__spa-fallback.html` = index.html 사본, client-js `spa` ✅. dev 서버 `/` 200 · spec 라우트 404 ✅.
- 미검증: Docker 이미지 빌드 / 기동 (로컬 daemon 꺼짐), GitHub Actions 실 실행.
- `.github/scripts/*` 는 nextjs · react-native 템플릿과 동일 파일 유지 (수정 안 함).
