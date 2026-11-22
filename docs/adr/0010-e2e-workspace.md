# ADR-0010 — 사양 스크린샷 = 공용 e2e 워크스페이스 + 사양 `app`

- **Status**: Accepted
- **Date**: 2026-11-22
- **Refs**: 261122_001_static-csr-tracking
- **Supersedes**: —

## Context

사양 스크린샷(Playwright)은 앱 하나(`apps/web`) 안에서 그 앱 빌드만 띄웠다. 앱이 둘이 되면 사양마다 어느 앱 빌드에서 찍을지 알아야 하고, 사양 파서(`.github/scripts/spec-pages.mjs` · `ship-gate.mjs`)는 다른 템플릿과 같은 파일이라 바꾸지 않는다.

## Decision

- 스크린샷 도구를 `e2e/` 워크스페이스로 옮긴다 (앱은 Playwright 를 갖지 않는다).
- 사양 frontmatter `app: static | csr` (page · component 필수). `e2e/plan.ts` 가 공용 파서 결과에 `app` 을 붙이고, `playwright.config.ts` 는 찍을 사양이 있는 앱만 `SPEC_PREVIEW=1` 빌드 + 그 앱 `start` 로 전용 포트(static 3123 · csr 3124)에 띄운다.
- 사양 폴더 · 이미지 경로 · CI 검사는 그대로 — slug 는 앱 사이에서도 유일 (`csr-home.md`).

## Alternatives

| 대안                                        | 기각 이유                                                                    |
| ------------------------------------------- | ---------------------------------------------------------------------------- |
| 앱마다 Playwright 설정 · 테스트 복사        | 같은 판정 로직(리다이렉트 · 오류 화면 · 클라이언트 이동)이 두 벌이 된다      |
| 사양 폴더를 앱별로 (`pages/static/home.md`) | 공용 파서가 하위 폴더를 거부한다 — 다른 템플릿과 같은 스크립트를 바꿔야 한다 |
| 두 앱을 항상 함께 빌드 · 서빙               | 한 사양만 찍을 때도 두 빌드 — 필요한 앱만 띄운다                             |

## Consequences

- **긍정**: 판정 로직 하나, 공용 스크립트 무수정. 새 앱 = `APPS` 에 포트 한 줄.
- **부정 / 비용**: `app` 누락은 CI 가 아니라 spec:shots 실행에서 걸린다 (스크린샷이 안 생겨 CI 의 파일 검사로 간접 검출).
- **후속**: 없음.
