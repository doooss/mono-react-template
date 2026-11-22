import { defineConfig } from '@playwright/test';

import { APPS, appUrl, loadPlan } from './plan';

// 사양 스크린샷 전용 (docs/specs/{pages,components}/*.md → 같은 폴더 assets/*.png).
// 찍을 사양이 있는 앱만 새 production 빌드(정적 파일)를 전용 포트에 띄운다 — 개발 서버 · 오래된 빌드가 찍히지 않게.
// 서버 = 각 앱의 `start` (sirv) — 찍는 경로(파일 · <path>/index.html · csr index.html)는 배포 호스트와 같다.
// 빌드는 build-spec/ (배포용 build/ 와 분리), 트래킹 env 는 비운다 — 루트 .env* 의 GTM 이 실제 측정 · 화면에 섞이지 않게.
// SPEC_PREVIEW=1 빌드에서만 컴포넌트 미리보기 라우트(/spec/components/*)가 등록된다 (그 외 빌드는 404).
// 빈 값이 루트 .env* 보다 우선한다 (Vite: 이미 있는 env 를 덮어쓰지 않음) → readTrackingConfig = 끔
const TRACKING_OFF =
  'VITE_GTM_ID= VITE_GTM_AUTH= VITE_GTM_PREVIEW= VITE_CONSENT_DEFAULT=';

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
    command: `${TRACKING_OFF} SPEC_PREVIEW=1 pnpm --filter ${app} build && BUILD_DIR=build-spec PORT=${APPS[app]} pnpm --filter ${app} start`,
    url: appUrl(app),
    // 같은 포트에 이미 무언가 떠 있으면 재사용하지 않고 실패 → 이미지 출처가 항상 이번 빌드
    reuseExistingServer: false,
    timeout: 240_000,
    stdout: 'ignore',
    stderr: 'pipe',
  })),
});
