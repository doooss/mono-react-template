import { defineConfig } from '@playwright/test';

import { APPS, appUrl, loadPlan } from './plan';

// 사양 스크린샷 전용 (docs/specs/{pages,components}/*.md → 같은 폴더 assets/*.png).
// 찍을 사양이 있는 앱만 새 production 빌드(정적 파일)를 전용 포트에 띄운다 — 개발 서버 · 오래된 빌드가 찍히지 않게.
// 서버 = 각 앱의 `start` (sirv) — 배포 호스트와 같은 규칙 (static: 파일 → <path>/index.html → 404 · csr: 파일 → index.html).
// SPEC_PREVIEW=1 빌드에서만 컴포넌트 미리보기 라우트(/spec/components/*)가 등록된다 (그 외 빌드는 404).
const apps = [
  ...new Set(
    loadPlan()
      .filter((spec) => spec.shots.length > 0)
      .map((spec) => spec.app),
  ),
];

export default defineConfig({
  testDir: '.',
  testMatch: /spec-shots\.spec\.ts$/,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: 'list',
  outputDir: './test-results',
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  webServer: apps.map((app) => ({
    command: `SPEC_PREVIEW=1 pnpm --filter ${app} build && PORT=${APPS[app]} pnpm --filter ${app} start`,
    url: appUrl(app),
    // 같은 포트에 이미 무언가 떠 있으면 재사용하지 않고 실패 → 이미지 출처가 항상 이번 빌드
    reuseExistingServer: false,
    timeout: 240_000,
    stdout: 'ignore',
    stderr: 'pipe',
  })),
});
