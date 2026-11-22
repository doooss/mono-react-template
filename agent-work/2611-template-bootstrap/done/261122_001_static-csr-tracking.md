---
id: 261122_001_static-csr-tracking
date: 2026-11-22
task: static-csr-tracking
epic: 2611-template-bootstrap
status: done
started-at: 2026-11-22
completed-at: 2026-11-22
related-code:
  [
    apps/static,
    apps/csr,
    packages/tracking,
    packages/config/eslint/base.mjs,
    e2e,
    docker,
    scripts/client-js.mjs,
    .github/workflows/_deploy.yml,
    .github/labeler.yml,
  ]
spec:
  - docs/specs/pages/home.md
  - docs/specs/pages/csr-home.md
  - docs/specs/components/button.md
  - docs/specs/flows/tracking.md
adr: [0008, 0009, 0010]
review: passed (2026-11-22, rounds 2)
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

## 최종 사양

- 앱 2개 ([ADR-0008](../../../docs/adr/0008-static-csr-apps.md), 0006 대체): `apps/static` = `prerender: true` (전 경로 HTML, 없는 경로 `404.html` HTTP 404, 나열 안 한 동적 경로는 빌드 실패) · `apps/csr` = SPA mode (`index.html` 셸, 없는 경로 200). 개발 :3000 · :3001.
- 트래킹 ([ADR-0009](../../../docs/adr/0009-shared-tracking.md)): `@repo/tracking` — `TrackingHead` (dataLayer · Consent Mode default · GTM 로더, 빌드 HTML 에 포함) · `TrackingNoScript` · `PageViewTracker` (라우터 초기화 뒤 · 이동마다 `page_view`, 같은 URL 한 번) · `track()` (앱별 `TrackEvents` 타입) · `updateConsent()`. 설정 = 루트 `.env*` `VITE_GTM_*` (두 앱 `envDir`), 형식 오류 = 빌드 실패, 배포 이미지 = GitHub Variables → build-arg → [flows/tracking.md](../../../docs/specs/flows/tracking.md).
- 사양 스크린샷 ([ADR-0010](../../../docs/adr/0010-e2e-workspace.md)): `e2e/` 워크스페이스 — 사양 `app` 의 빌드를 `build-spec/` 에 (트래킹 끔, GTM 요청 차단) 필요한 앱만 띄워 찍는다. 공용 `.github/scripts` 무수정.
- 앱별: Docker · nginx (`docker/<app>.*`) · `DEPLOY_APPS` 기본 `["static","csr"]` · `client-js` (`isSpaMode` 로 HTML/SPA 판정) · labeler. 루트 `start` · `docker:build` 는 있는 앱만 대상.

## 예외 케이스

적대적 리뷰 2 round (1: 전체 10건, 2: 수정 검증 + 신규 5건). blocking 0. 재현 가능한 것은 임시 라우트 · 브라우저 프로브로 수정 전 / 후 확인.

| #   | 케이스                                                                                                          | 판정 | 처리 · 근거                                                                                                                 |
| --- | --------------------------------------------------------------------------------------------------------------- | ---- | --------------------------------------------------------------------------------------------------------------------------- |
| 1   | csr 첫 로드 `page_view` 가 셸 단계에 나감 (틀린 제목 · 리다이렉트 전 URL)                                       | 수용 | `App` · `ErrorBoundary` 로 이동 + 라우터 `initialized` 대기. `/dashboard`→`/login` 이 `/login` 하나 · 맞는 제목             |
| 2   | static 라우트 `HydrateFallback` + `clientLoader` 에서도 같은 문제 (round 2)                                     | 수용 | 같은 `initialized` 대기 — `/orders/42` 제목 `Order 42` 확인                                                                 |
| 3   | 화면 ↔ ErrorBoundary 전환 시 같은 URL `page_view` 중복                                                          | 수용 | 모듈 단위 마지막 키 — 오류 · 404 화면 1회                                                                                   |
| 4   | 템플릿 복사 사양의 `app: static # 주석` 을 e2e 가 못 읽음 · BOM                                                 | 수용 | `e2e/plan.ts` 정규식 (주석 · 따옴표) + BOM 제거, 템플릿 사본으로 `--list` 확인                                              |
| 5   | spec:shots 가 루트 `.env*` 의 실제 GTM 을 로드 (측정 오염 · 스크린샷 비결정)                                    | 수용 | 빌드 명령에 `VITE_GTM_*=` (빈 값 우선) + GTM 요청 차단, spec 빌드 HTML 에 GTM 0 확인                                        |
| 6   | 배포 이미지에 GTM 없음 (`.env*` 제외) → 운영 트래킹이 조용히 꺼짐                                               | 수용 | Dockerfile `ARG VITE_GTM_*` + `_deploy.yml` build-args (GitHub Variables, environment 별)                                   |
| 7   | static 의 나열 안 한 동적 경로가 HTTP 404 로 정상 화면을 그림                                                   | 수용 | `buildEnd` 검사로 빌드 실패                                                                                                 |
| 8   | 7 의 검사가 정적 형제(`posts/new`) · `:slug` · 패턴 그대로 prerender 된 자식을 놓침, 루트 `*` 를 오판 (round 2) | 수용 | `matchRoutes` 기반으로 재작성 — 5 경우 프로브 (a·b·c 실패, `*` · 나열 통과)                                                 |
| 9   | spec:shots 빌드가 배포 `build/` 에 미리보기 라우트를 남김 → 분리했더니 `build-spec/` 이 lint 대상 (round 2)     | 수용 | `build-spec/` 분리 + ESLint ignores · `clean`, `lint --force` 통과                                                          |
| 10  | 앱 하나를 지우면 루트 `start` · `docker:build` 가 깨짐                                                          | 수용 | `--filter='./apps/*'` · Dockerfile glob 루프, 함께 지울 항목 README 기재                                                    |
| 11  | `pnpm start`(sirv) 가 nginx 와 같다는 문서 (static 404.html 안 씀 · csr 점 든 경로)                             | 수용 | 문서를 "근사, 정본 nginx" 로 정정                                                                                           |
| 12  | 404 진입 시 #418 hydration 복구가 GTM 이 body 에 넣은 요소를 지움                                               | 이월 | 알려진 한계로 확정 기록 ([flows/tracking.md](../../../docs/specs/flows/tracking.md#알려진-한계)) — React Router SPA 셸 동작 |
| 13  | GA4 향상된 측정 "브라우저 기록 기반 페이지 변경" 이 켜져 있으면 page_view 중복                                  | 수용 | GTM 설정 안내에 끄도록 기재                                                                                                 |
| 14  | 사양 문구 — GTM 스크립트가 head "맨 앞" 아님 · static 404 #418 누락                                             | 수용 | 문구 정정                                                                                                                   |

## 결정

[ADR-0008](../../../docs/adr/0008-static-csr-apps.md) static · csr 앱 분리 (0006 대체) · [ADR-0009](../../../docs/adr/0009-shared-tracking.md) 트래킹 = 공유 패키지 + 루트 env · [ADR-0010](../../../docs/adr/0010-e2e-workspace.md) 사양 스크린샷 = 공용 e2e 워크스페이스 + 사양 `app`.

## 검증

- `pnpm check-types` ✅ (5) · `pnpm lint --force` ✅ (5, 캐시 없이) · `pnpm test` ✅ (tracking 4 · static 1) · `pnpm build` ✅ (static index.html + 404.html · csr index.html) · `pnpm format:check` ✅
- `pnpm spec:shots` ✅ 5 shots (static home ×2 · button · csr-home ×2) — 이미지 직접 확인
- `node --test ".github/scripts/*.test.mjs" "scripts/*.test.mjs"` ✅ 108 · `pnpm client-js` ✅ (static `/` html · csr `/` spa)
- 브라우저 프로브: 두 앱 GTM 스니펫 · `page_view` · 앱 이벤트 · 404 · 오류 · 리다이렉트 · `VITE_GTM_ID` 형식 오류 빌드 실패
- 미실행: 실제 `docker build` (로컬 daemon 없음), 실제 GTM 컨테이너 수신 (Tag Assistant)
