import { reactRouter } from '@react-router/dev/vite';
import tailwindcss from '@tailwindcss/vite';
import { visualizer } from 'rollup-plugin-visualizer';
import { defineConfig, type Plugin } from 'vite';

// `pnpm analyze` (ANALYZE=1 빌드) → build/stats.html — 클라이언트 번들 모듈 treemap
function analyze(): Plugin {
  return {
    ...(visualizer({
      filename: 'build/stats.html',
      template: 'treemap',
      gzipSize: true,
    }) as Plugin),
    applyToEnvironment: (environment) => environment.name === 'client',
  };
}

export default defineConfig({
  plugins: [
    tailwindcss(),
    reactRouter(),
    process.env.ANALYZE === '1' && analyze(),
  ],
  resolve: { tsconfigPaths: true },
  // VITE_* (GTM 등 트래킹 설정)은 저장소 루트 .env* 하나를 두 앱이 함께 읽는다
  envDir: '../..',
  server: { port: Number(process.env.PORT) || 3000 },
});
