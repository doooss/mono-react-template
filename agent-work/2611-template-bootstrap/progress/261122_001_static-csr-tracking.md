---
id: 261122_001_static-csr-tracking
date: 2026-11-22
task: static-csr-tracking
epic: 2611-template-bootstrap
status: progress
started-at: 2026-11-22
related-code:
  [
    apps/static,
    apps/csr,
    packages/tracking,
    e2e,
    docker,
    scripts/client-js.mjs,
    .github/workflows/_deploy.yml,
    .github/labeler.yml,
  ]
spec: []
adr: pending
review: pending
acceptance:
  - 앱 2개 — apps/static (ssr false + prerender true, 없는 경로 404.html) · apps/csr (ssr false SPA, index.html)
  - 트래킹(GTM) 설정 · 코드 공유 — @repo/tracking, 루트 .env* VITE_GTM_* 를 두 앱이 함께 읽음
  - 두 앱이 같은 이벤트 모양 — GTM 스니펫(빌드 HTML) · page_view(첫 화면 + 클라이언트 이동) · track() 타입 안전
  - 잘못된 트래킹 env 는 빌드 실패
  - 사양 스크린샷 · client-js · Docker/nginx · start · deploy 가 앱별로 동작
  - 공용 .github/scripts (다른 템플릿과 같은 파일) 무수정
  - check-types · lint · test · build · spec:shots · CI 스크립트 테스트 green
links: [261121_001_monorepo-bootstrap]
---

# static · csr 앱 분리 + 공유 트래킹(GTM)

## 목표

정적 사이트(전 경로 HTML)와 CSR 앱(SPA)을 따로 진행할 수 있게 앱을 나누고, GTM 같은 트래킹 설정은 두 앱이 공유한다.

## 범위

- in: apps/web → apps/static + apps/csr, @repo/tracking, 루트 env 공유, e2e 스크린샷 워크스페이스, 앱별 Docker/nginx · deploy 기본값 · client-js, 규칙 · 사양 · ADR
- out: 동의 배너 UI, GTM 컨테이너 설정(사람), 실제 Docker 빌드(로컬 daemon 없음)

## Acceptance

- [ ] frontmatter `acceptance` 전부

## 메모

- 원본 백업: 작업 세션 스크래치 (커밋 없음 저장소라 구조 변경 전 rsync).
