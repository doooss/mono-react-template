import { type MetaFunction, Outlet } from 'react-router';

// 컴포넌트 사양 미리보기 레이아웃 — routes.ts 가 SPEC_PREVIEW=1 빌드에서만 등록한다.
// (그 외 빌드에서는 typegen 대상이 아니므로 ./+types 를 쓰지 않는다)
export const meta: MetaFunction = () => [
  { title: 'Spec preview' },
  { name: 'robots', content: 'noindex, nofollow' },
];

export default function SpecPreviewLayout() {
  return (
    <main className="flex flex-col gap-8 p-8">
      <Outlet />
    </main>
  );
}
