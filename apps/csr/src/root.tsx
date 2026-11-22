import './app.css';
// dynamic subset — 화면에 쓰인 글자의 subset woff2 만 내려받는다 (전체 static 세트는 수 MB)
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';

import {
  PageViewTracker,
  readTrackingConfig,
  TrackingHead,
  TrackingNoScript,
} from '@repo/tracking';
import type { ReactNode } from 'react';
import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from 'react-router';

import type { Route } from './+types/root';

// 두 앱 공유 설정 — 저장소 루트 .env* 의 VITE_GTM_* (빌드 시 검증, 형식 오류면 빌드 실패)
const tracking = readTrackingConfig();

// 기본 메타데이터. 라우트가 meta 를 export 하면 배열 전체가 교체된다 (병합 아님).
export const meta: Route.MetaFunction = () => [
  { title: 'App' },
  { name: 'description', content: 'React monorepo template' },
];

export const links: Route.LinksFunction = () => [
  { rel: 'icon', href: '/icon.svg', type: 'image/svg+xml' },
];

// HTML 문서 — index.html(빌드 시 렌더한 셸) · 모든 화면 · 오류 화면이 이 셸로 렌더된다.
export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <TrackingHead config={tracking} />
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        <TrackingNoScript config={tracking} />
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return (
    <>
      {/* page_view = 실제 화면이 그려진 뒤 (Layout 이 감싸는 HydrateFallback 단계 제외) */}
      <PageViewTracker />
      <Outlet />
    </>
  );
}

// index.html 의 본문 — 모든 경로에서 JS 가 라우트를 그리기 전까지 보인다.
export function HydrateFallback() {
  return null;
}

// 없는 경로(404 — SPA 라 HTTP 는 200) · 렌더 오류. data-route-error 는 spec:shots 가 오류 화면을 사양 이미지로 저장하지 않게 하는 표식.
export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const status = isRouteErrorResponse(error) ? error.status : 500;
  return (
    <main
      data-route-error={status}
      className="flex min-h-screen flex-col items-center justify-center gap-2 p-8"
    >
      <PageViewTracker />
      <h1 className="text-2xl font-bold">
        {status === 404 ? '페이지를 찾을 수 없습니다' : '문제가 발생했습니다'}
      </h1>
      <p className="text-neutral-600">{status}</p>
    </main>
  );
}
