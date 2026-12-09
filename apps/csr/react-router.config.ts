import type { Config } from '@react-router/dev/config';

// CSR 앱 (SPA) — 빌드 결과 = index.html(root 셸) + JS. 모든 경로를 브라우저가 렌더한다.
// 호스트 규칙: 파일 → /index.html (200). 검색 노출 · 공유 미리보기가 필요한 공개 페이지는 apps/static.
export default {
  appDirectory: 'src',
  // 런타임 서버 없음, prerender 없음 = SPA mode
  ssr: false,
} satisfies Config;
