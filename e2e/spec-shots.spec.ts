// `pnpm spec:shots` — 스크린샷 사양(docs/specs/pages · components/*.md)마다 그 사양의 앱(frontmatter `app`) 빌드에서 찍는다.
// 계획(route · viewport · 저장 경로)은 .github/scripts/spec-pages.mjs 가 만든다 — CI 검증(ship-gate.mjs)과 같은 파서.
// 일부만: SPEC=<id|slug>[,…] pnpm spec:shots · 작업 중 바뀐 것만: pnpm spec:shots:changed
import { join } from 'node:path';

import {
  type BrowserContextOptions,
  devices,
  expect,
  test,
} from '@playwright/test';

import { appUrl, loadPlan, REPO_ROOT, type Viewport } from './plan';

// route 경로 정규화용 (호스트는 무관)
const BASE = 'http://spec.local';

const CONTEXTS: Record<Viewport, BrowserContextOptions> = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  // 모바일 = 터치 · 모바일 UA · isMobile (media query pointer/hover 포함). 파일 크기 위해 DPR 1
  mobile: {
    userAgent: devices['iPhone 13'].userAgent,
    viewport: { width: 390, height: 844 },
    screen: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  },
};

const pages = loadPlan();

// 사양이 없거나 전부 `screenshots: none` 이어도 "No tests found" 로 실패하지 않게
if (pages.every((spec) => spec.shots.length === 0)) {
  test('no screenshots to take', () => {
    test.skip(true, '스크린샷 대상 사양 없음 (또는 바뀐 사양 없음)');
  });
}

for (const spec of pages) {
  for (const shot of spec.shots) {
    test(`[${spec.id}] ${spec.app} ${shot.viewport} ${spec.route}`, async ({
      browser,
    }) => {
      const context = await browser.newContext({
        ...CONTEXTS[shot.viewport],
        locale: 'ko-KR',
        timezoneId: 'Asia/Seoul',
        colorScheme: 'light',
      });
      try {
        // 트래킹은 스크린샷 빌드에서 끄지만, 혹시 남은 태그도 외부로 나가지 않게
        await context.route(
          /googletagmanager\.com|google-analytics\.com/,
          (r) => r.abort(),
        );
        const page = await context.newPage();
        const response = await page.goto(`${appUrl(spec.app)}${spec.route}`, {
          waitUntil: 'networkidle',
        });
        expect(response, `${spec.route} 응답 없음`).not.toBeNull();
        expect(response!.status(), `${spec.route} HTTP status`).toBeLessThan(
          400,
        );
        // 리다이렉트(예: 인증 → /login)면 다른 화면이 사양 이미지로 저장된다 → 실패 처리
        expect(
          response!.request().redirectedFrom(),
          `${spec.route} 가 ${new URL(page.url()).pathname} 로 리다이렉트됨 — 사양 route 또는 상태(mock/seed) 확인`,
        ).toBeNull();
        // SPA 경로는 없는 URL 도 HTTP 200 (fallback) — 404 · 렌더 오류는 root ErrorBoundary 표식으로 판정
        await expect(
          page.locator('[data-route-error]'),
          `${spec.route} 라우트 오류 화면 (404 · throw) — routes.ts 등록 · SPEC_PREVIEW 확인`,
        ).toHaveCount(0);
        // 클라이언트 리다이렉트(navigate · clientLoader redirect)는 HTTP 리다이렉트가 아니다 → 최종 경로 비교
        expect(
          new URL(page.url()).pathname,
          `${spec.route} 가 클라이언트에서 다른 경로로 이동함`,
        ).toBe(new URL(spec.route, BASE).pathname);
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: join(REPO_ROOT, shot.file),
          fullPage: true,
          animations: 'disabled',
        });
      } finally {
        await context.close();
      }
    });
  }
}
