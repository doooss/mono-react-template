import { existsSync, readdirSync, renameSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import type { Config } from '@react-router/dev/config';
import { matchRoutes, type RouteObject } from 'react-router';

// 정적 사이트 — 모든 정적 경로를 빌드 시 HTML 로 렌더한다 → build/client/<path>/index.html.
// 동적 경로(`/posts/:id`)는 값을 나열해야 HTML 이 된다 → prerender: ['/', '/posts/1', …] 또는 async 함수.
// 나열하지 않은 동적 경로는 빌드 실패 (아래 assertDynamicRoutesPrerendered) — 404.html 이 그 경로를
// HTTP 404 로 내려주면서 화면은 정상 페이지로 그려지기 때문. 사용자별 · 로그인 뒤 화면은 apps/csr.
// 없는 경로 = 404.html (HTTP 404) — 브라우저가 root ErrorBoundary 로 404 화면을 그린다.
const NOT_FOUND = '404.html';

type RouteEntry = {
  id: string;
  path?: string;
  parentId?: string;
  index?: boolean;
};

function fullPath(routes: Record<string, RouteEntry>, id: string): string {
  const parts: string[] = [];
  for (
    let r: RouteEntry | undefined = routes[id];
    r;
    r = r.parentId ? routes[r.parentId] : undefined
  )
    if (r.path) parts.unshift(r.path);
  return `/${parts.join('/')}`.replace(/\/{2,}/g, '/');
}

function routeTree(
  routes: Record<string, RouteEntry>,
  parentId?: string,
): RouteObject[] {
  return Object.values(routes)
    .filter((r) => r.parentId === parentId)
    .map((r) =>
      r.index
        ? { id: r.id, index: true }
        : { id: r.id, path: r.path, children: routeTree(routes, r.id) },
    );
}

function htmlPaths(dir: string, root = dir): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.isDirectory()) return htmlPaths(join(dir, e.name), root);
    if (e.name !== 'index.html') return [];
    return [
      `/${relative(root, dir).split(sep).join('/')}`.replace(/\/$/, '') || '/',
    ];
  });
}

// 모든 동적 라우트가 prerender 된 HTML 을 하나 이상 갖는지 — "어느 HTML 이 그 라우트에 매칭되나" 는
// React Router 의 matchRoutes 로 판정한다 (정적 형제 `posts/new` 가 `posts/:id` 를 대신하지 않게).
// 루트 catch-all(`/*`)은 404 화면용이라 예외.
function assertDynamicRoutesPrerendered(
  routes: Record<string, RouteEntry>,
  client: string,
) {
  const built = htmlPaths(client);
  // 동적 부모 아래 정적 자식을 React Router 가 패턴 그대로(`/posts/:id/comments`) 내보낸 경우
  const literal = built.filter((path) => /[:*]/.test(path));
  const tree = routeTree(routes);
  const covered = new Set(
    built
      .filter((path) => !/[:*]/.test(path))
      .map((path) => matchRoutes(tree, path)?.at(-1)?.route.id),
  );
  // index 자식이 있으면 그 URL 의 화면은 index 자식이다
  const withIndex = new Set(
    Object.values(routes)
      .filter((r) => r.index)
      .map((r) => r.parentId),
  );
  const missing = Object.values(routes)
    .filter((r) => !withIndex.has(r.id))
    .map((r) => ({ id: r.id, path: fullPath(routes, r.id) }))
    .filter((r) => /[:*]/.test(r.path) && r.path !== '/*' && !covered.has(r.id))
    .map((r) => r.path);
  const problems = [...new Set([...missing, ...literal])];
  if (problems.length > 0)
    throw new Error(
      `prerender 안 된 동적 경로: ${problems.join(', ')} — react-router.config.ts prerender 에 값을 나열하거나 apps/csr 로 옮긴다`,
    );
}

export default {
  appDirectory: 'src',
  // spec:shots 빌드(컴포넌트 미리보기 포함)는 배포 빌드와 다른 폴더 — 미리보기가 build/ 에 남지 않게
  buildDirectory: process.env.SPEC_PREVIEW === '1' ? 'build-spec' : 'build',
  // 런타임 서버 없음 — 배포 산출물 = 정적 파일 (build/client)
  ssr: false,
  prerender: true,
  // ssr: false + prerender 는 SPA fallback(__spa-fallback.html)을 함께 쓴다. 이 앱은 모든 경로가
  // HTML 이라 fallback 은 404 페이지로만 쓴다 — 호스트 규칙: 파일 → <path>/index.html → 404.html (404).
  buildEnd({ reactRouterConfig }) {
    const client = join(reactRouterConfig.buildDirectory, 'client');
    assertDynamicRoutesPrerendered(
      reactRouterConfig.routes as Record<string, RouteEntry>,
      client,
    );
    const fallback = join(client, '__spa-fallback.html');
    if (existsSync(fallback)) renameSync(fallback, join(client, NOT_FOUND));
  },
} satisfies Config;
