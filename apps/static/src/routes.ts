import {
  index,
  layout,
  prefix,
  route,
  type RouteConfig,
} from '@react-router/dev/routes';

// 컴포넌트 사양 미리보기 (/spec/components/<name>) — `pnpm spec:shots` 빌드(SPEC_PREVIEW=1)에서만 등록.
// 그 외 빌드(dev · production · Docker)에는 라우트도 번들도 없다 → 404.
const specPreview =
  process.env.SPEC_PREVIEW === '1'
    ? [
        layout('routes/spec/layout.tsx', [
          ...prefix('spec/components', [
            route('button', 'routes/spec/components/button.tsx'),
          ]),
        ]),
      ]
    : [];

export default [index('routes/home.tsx'), ...specPreview] satisfies RouteConfig;
