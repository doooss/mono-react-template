import { defineConfig } from 'vitest/config';

// 테스트 전용 설정 — React Router Vite 플러그인은 Vitest 에서 쓰지 않는다.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
