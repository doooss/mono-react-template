# 2611-template-bootstrap

- **상태**: 진행 중
- **시작**: 2026-11-21

## 목표

React(Router · Vite) 모노레포 + 커밋 단위 CI/CD + "현재 사양과 흐름을 남기는" 출고 게이트(스크린샷 + 사용 설명서 포함)가 동작하는 상태. nextjs-template 과 같은 작업 체계, Next 의존 없음, 정적 배포 + 일부 페이지 HTML(prerender).

## 배경

작업 기록에 과정만 쌓이면 현재 동작이 흩어지고, 작업 종료를 배포 확인에 묶으면 task 가 오래 열린다.
결정 → [ADR-0001](../../docs/adr/0001-monorepo.md) · [ADR-0002](../../docs/adr/0002-current-spec-ship-gate.md) · [ADR-0003](../../docs/adr/0003-optional-docker-deploy.md) · [ADR-0008](../../docs/adr/0008-static-csr-apps.md) (0006 대체) · [ADR-0009](../../docs/adr/0009-shared-tracking.md).

## 작업

| id                             | 제목                                                       | 상태     |
| ------------------------------ | ---------------------------------------------------------- | -------- |
| 261121_001_monorepo-bootstrap  | React Router 모노레포 + 정적 배포(prerender) + 출고 게이트 | progress |
| 261122_001_static-csr-tracking | static · csr 앱 분리 + 공유 트래킹(GTM)                    | done     |

## 백로그

| 항목                                                                   | 사양                                                |
| ---------------------------------------------------------------------- | --------------------------------------------------- |
| Home `Get started` · csr `Continue` 버튼은 트래킹 이벤트만 (이동 없음) | [home](../../docs/specs/pages/home.md#알려진-한계)  |
| 상태별 사양 스크린샷 (loading / empty / error) — frontmatter + mock    | [current-spec](../../.claude/rules/current-spec.md) |
| CI 에서 `spec:shots` 재생성 + diff 검사 (선택 job, chromium 설치 비용) | —                                                   |
| Docker 이미지 실제 빌드 · 기동 확인 (로컬 daemon 없이 작성)            | [ci-cd](../../docs/ci-cd.md)                        |

## 회고

<!-- 에픽 종료 시 작성 -->
