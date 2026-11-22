// 스크린샷 계획 = 공용 파서(.github/scripts/spec-pages.mjs — CI 검증과 같은 규칙) + 사양 frontmatter `app`.
// `app` 이 어느 앱의 빌드를 띄워 찍을지 정한다. 사양 파일 위치 · 이미지 경로 규칙은 앱과 무관하다.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const REPO_ROOT = resolve(import.meta.dirname, '..');

// 앱별 전용 포트 — 각 앱의 `start`(배포와 같은 정적 서버 규칙)로 새 빌드를 띄운다.
const BASE_PORT = Number(process.env.SPEC_SHOTS_PORT ?? 3123);
export const APPS = { static: BASE_PORT, csr: BASE_PORT + 1 } as const;
export type AppName = keyof typeof APPS;

export type Viewport = 'desktop' | 'mobile';

export interface ShotSpec {
  id: string;
  slug: string;
  route: string;
  app: AppName;
  shots: { viewport: Viewport; file: string }[];
}

export const appUrl = (app: AppName) => `http://localhost:${APPS[app]}`;

function specApp(id: string): AppName {
  const text = readFileSync(
    join(REPO_ROOT, 'docs/specs', `${id}.md`),
    'utf8',
  ).replace(/^\uFEFF/, '');
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
  // 공용 파서와 같이 따옴표 · 줄 끝 주석(`app: static # …`)을 허용한다
  const app = /^app:\s*['"]?([\w-]+)['"]?\s*(?:#.*)?$/m.exec(frontmatter)?.[1];
  if (!app || !(app in APPS))
    throw new Error(
      `docs/specs/${id}.md: frontmatter app 필요 (${Object.keys(APPS).join(' | ')}) — 어느 앱 화면인지`,
    );
  return app as AppName;
}

export function loadPlan(): ShotSpec[] {
  const args = [join(REPO_ROOT, '.github/scripts/spec-pages.mjs')];
  if (process.env.SPEC) args.push('--only', process.env.SPEC);
  if (process.env.SPEC_CHANGED === '1') args.push('--changed');
  // 사양 오류면 여기서 throw → 전체 실행 실패 (CI 와 같은 규칙)
  const out = execFileSync(process.execPath, args, { encoding: 'utf8' });
  const pages = (JSON.parse(out) as { pages: Omit<ShotSpec, 'app'>[] }).pages;
  return pages.map((page) => ({ ...page, app: specApp(page.id) }));
}
