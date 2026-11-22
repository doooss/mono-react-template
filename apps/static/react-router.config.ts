import { existsSync, renameSync } from 'node:fs';
import { join } from 'node:path';

import type { Config } from '@react-router/dev/config';

// 정적 사이트 — 모든 정적 경로를 빌드 시 HTML 로 렌더한다 → build/client/<path>/index.html.
// 동적 경로(`/posts/:id`)는 값을 나열해야 HTML 이 된다: prerender: ['/', '/posts/1', …] 또는 async 함수.
// 없는 경로 = 404.html (HTTP 404) — 브라우저가 root ErrorBoundary 로 404 화면을 그린다.
// 사용자별 · 로그인 뒤 화면은 이 앱이 아니라 apps/csr.
const NOT_FOUND = '404.html';

export default {
  appDirectory: 'src',
  // 런타임 서버 없음 — 배포 산출물 = 정적 파일 (build/client)
  ssr: false,
  prerender: true,
  // ssr: false + prerender 는 SPA fallback(__spa-fallback.html)을 함께 쓴다. 이 앱은 모든 경로가
  // HTML 이라 fallback 은 404 페이지로만 쓴다 — 호스트 규칙: 파일 → <path>/index.html → 404.html (404).
  buildEnd({ reactRouterConfig }) {
    const client = join(reactRouterConfig.buildDirectory, 'client');
    const fallback = join(client, '__spa-fallback.html');
    if (existsSync(fallback)) renameSync(fallback, join(client, NOT_FOUND));
  },
} satisfies Config;
