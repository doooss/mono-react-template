# 현재 사양 (Current Spec)

지금 화면이 하는 일 — 개체(페이지 · 컴포넌트) 단위, 스크린샷 + 사용 설명서 포함. **현재만** 기록한다 (이력 = git · [agent-work](../../agent-work/README.md) · [ADR](../adr/README.md)).
규칙 → [.claude/rules/current-spec.md](../../.claude/rules/current-spec.md). 새 문서 = [_templates/](_templates/) 복사 후 아래 표에 등록 → `pnpm spec:shots` (작업 중 바뀐 것만 `pnpm spec:shots:changed`).

## 인덱스

### pages (`apps/<app>/src/routes/*.tsx`, 등록 = `src/routes.ts`)

| 개체 | app      | route | 문서                                   | 배포             | 스크린샷         |
| ---- | -------- | ----- | -------------------------------------- | ---------------- | ---------------- |
| Home | `static` | `/`   | [pages/home.md](pages/home.md)         | HTML (prerender) | desktop · mobile |
| App  | `csr`    | `/`   | [pages/csr-home.md](pages/csr-home.md) | SPA              | desktop · mobile |

### components

| 개체   | 문서                                         | 미리보기                  | 스크린샷 |
| ------ | -------------------------------------------- | ------------------------- | -------- |
| Button | [components/button.md](components/button.md) | `/spec/components/button` | desktop  |

### flows

| 흐름                     | 문서                                   |
| ------------------------ | -------------------------------------- |
| 트래킹 (GTM · dataLayer) | [flows/tracking.md](flows/tracking.md) |

## 공통 규약

- 언어 `ko` (`<html lang="ko">`), 기본 폰트 Pretendard, 스타일 Tailwind CSS 4.
- 앱 2개 — `apps/static` (정적 사이트: 모든 정적 경로 = HTML) · `apps/csr` (SPA: `index.html` 셸 + 브라우저 렌더). 사양 frontmatter `app` 이 어느 앱 화면인지 정한다 (slug 는 앱 사이에서도 유일).
- 메타데이터 기본값: title `App`, description `React monorepo template` (각 앱 `src/root.tsx` `meta`). 라우트가 `meta` 를 export 하면 배열 전체 교체.
- 배포 형태: static = **HTML (prerender)**, 없는 경로 = `404.html` (HTTP 404) · csr = **SPA**, 없는 경로 = `index.html` (HTTP 200). 둘 다 404 화면은 root ErrorBoundary.
- 트래킹: 두 앱 공통 GTM 스니펫 · `page_view` · `track()` — [flows/tracking.md](flows/tracking.md).
- 스크린샷 viewport: `desktop` 1440×900 · `mobile` 390×844 (full page). 경로 `pages/assets/<slug>.<viewport>.png` · `components/assets/<name>.<viewport>.png`.
- 컴포넌트 미리보기 = `apps/static/src/routes/spec/components/<name>.tsx` (`app: static`) — spec:shots 빌드(`SPEC_PREVIEW=1`)에서만 `routes.ts` 에 등록되고 그 외 404.
- 화면 상태 용어: `default` · `loading` · `empty` · `error` · `forbidden` — 각 page 문서 `## 상태` 표에서 사용.
