import { track } from '@repo/tracking';
import { Button } from '@repo/ui/components/button';

import type { Route } from './+types/home';

export const meta: Route.MetaFunction = () => [{ title: 'App' }];

// CSR 앱 — HTML 에는 root 셸만 있고 이 화면은 브라우저가 렌더한다 (로그인 뒤 · 사용자별 화면 자리).
export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8 sm:p-20">
      <h1 className="text-3xl font-bold">App</h1>
      <p className="text-neutral-600">브라우저에서 렌더되는 화면</p>
      <Button onClick={() => track('primary_action', { screen: 'home' })}>
        Continue
      </Button>
    </main>
  );
}
