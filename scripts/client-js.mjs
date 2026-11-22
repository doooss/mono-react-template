#!/usr/bin/env node
// 경로별 초기 로드(first load) 클라이언트 JS — `pnpm build` 뒤 `pnpm client-js`. 의존성 없음.
//
// React Router 빌드의 route manifest(build/client/assets/manifest-*.js = window.__reactRouterManifest)에서
// 경로마다 첫 요청에 받는 JS = manifest + entry.client + 매칭 route 체인(root → … → leaf)의 module · imports 를 모아
// gzip 크기를 합산해 표로 보여준다. `html` 열 = 그 경로가 prerender HTML 로 배포되는지 (아니면 SPA 셸이 받는다).
// 어떤 모듈이 크기를 만드는지는 `pnpm analyze` (build/stats.html) 로 본다.
//
// usage: node scripts/client-js.mjs [--app apps/static] [--route /path] [--json]
//   --app 없으면 build/client 가 있는 apps/* 전부 (static · csr)

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const arg = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

function report(app) {
  const clientDir = join(ROOT, app, 'build/client');
  const PREFIX = 'window.__reactRouterManifest=';
  const manifestFile = existsSync(join(clientDir, 'assets'))
    ? readdirSync(join(clientDir, 'assets'))
        .filter((f) => /^manifest-.*\.js$/.test(f))
        .map((f) => join(clientDir, 'assets', f))
        .find((f) => readFileSync(f, 'utf8').startsWith(PREFIX))
    : undefined;
  if (!manifestFile) {
    console.error(
      `❌ ${clientDir}/assets/manifest-*.js 없음 — 먼저 production 빌드 (pnpm build).`,
    );
    process.exit(1);
  }

  const manifest = JSON.parse(
    readFileSync(manifestFile, 'utf8')
      .slice(PREFIX.length)
      .replace(/;\s*$/, ''),
  );
  const routes = Object.values(manifest.routes);

  // URL(/assets/x.js) → build/client 안 파일
  const fileOf = (url) => join(clientDir, url.replace(/^\/+/, ''));
  const sizeCache = new Map();
  const sizes = (url) => {
    if (!sizeCache.has(url)) {
      const abs = fileOf(url);
      const buf = existsSync(abs) ? readFileSync(abs) : Buffer.alloc(0);
      sizeCache.set(url, {
        raw: buf.length,
        gzip: buf.length ? gzipSync(buf, { level: 9 }).length : 0,
      });
    }
    return sizeCache.get(url);
  };

  const byId = new Map(routes.map((r) => [r.id, r]));
  const chain = (route) => {
    const out = [];
    for (let r = route; r; r = r.parentId ? byId.get(r.parentId) : undefined)
      out.unshift(r);
    return out;
  };
  const pathOf = (route) =>
    '/' +
    chain(route)
      .map((r) => r.path ?? '')
      .filter(Boolean)
      .join('/')
      .replace(/\/{2,}/g, '/');

  // prerender 여부 — React Router 가 HTML 에 심는 컨텍스트로 구분한다. SPA 셸(csr 의 index.html,
  // static 의 404.html)은 "isSpaMode":true, 경로별 prerender HTML 은 false.
  const isHtml = (path) => {
    if (/[:*]/.test(path)) return false;
    const file = join(clientDir, path, 'index.html');
    return (
      existsSync(file) &&
      readFileSync(file, 'utf8').includes('"isSpaMode":false')
    );
  };

  const parents = new Set(routes.map((r) => r.parentId).filter(Boolean));
  const rows = routes
    .filter((r) => !parents.has(r.id)) // leaf = 실제로 열리는 화면
    .map((r) => {
      const urls = new Set([
        manifest.url,
        manifest.entry.module,
        ...manifest.entry.imports,
      ]);
      for (const c of chain(r)) {
        urls.add(c.module);
        for (const u of c.imports ?? []) urls.add(u);
      }
      const total = [...urls].reduce(
        (acc, u) => {
          const s = sizes(u);
          return { raw: acc.raw + s.raw, gzip: acc.gzip + s.gzip };
        },
        { raw: 0, gzip: 0 },
      );
      const route = pathOf(r);
      return {
        route,
        html: isHtml(route),
        gzipBytes: total.gzip,
        rawBytes: total.raw,
        chunks: urls.size,
      };
    })
    // /spec/* = 사양 미리보기 (spec:shots 빌드 전용) — 사용자 라우트가 아니다
    .filter((r) => (only ? r.route === only : !r.route.startsWith('/spec/')))
    .sort(
      (a, b) => b.gzipBytes - a.gzipBytes || a.route.localeCompare(b.route),
    );

  return rows.map((r) => ({ app, ...r }));
}

const only = arg('--route');
const appArg = arg('--app');
const apps = appArg
  ? [appArg]
  : readdirSync(join(ROOT, 'apps'))
      .map((name) => `apps/${name}`)
      .filter((dir) => existsSync(join(ROOT, dir, 'build/client')))
      .sort();
if (apps.length === 0) {
  console.error(
    '❌ build/client 가 있는 앱 없음 — 먼저 production 빌드 (pnpm build).',
  );
  process.exit(1);
}
const rows = apps.flatMap(report);

if (only && rows.length === 0) {
  console.error(`❌ 경로 없음: ${only}`);
  process.exit(1);
}

if (args.includes('--json')) {
  console.log(JSON.stringify(rows, null, 2));
} else {
  const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
  const width = Math.max(5, ...rows.map((r) => r.route.length));
  const appWidth = Math.max(3, ...rows.map((r) => r.app.length));
  console.log(
    `${'app'.padEnd(appWidth)}  ${'route'.padEnd(width)}  html  ${'gzip'.padStart(10)}  ${'raw'.padStart(10)}  chunks`,
  );
  for (const r of rows)
    console.log(
      `${r.app.padEnd(appWidth)}  ${r.route.padEnd(width)}  ${(r.html ? 'yes' : 'spa').padEnd(4)}  ${kb(r.gzipBytes).padStart(10)}  ${kb(r.rawBytes).padStart(10)}  ${r.chunks}`,
    );
}
