import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { '@': path.resolve(import.meta.dirname) } },
  test: {
    include: ['tests/{unit,whitebox}/**/*.test.{ts,tsx}'],
    environment: 'node', // тесты с DOM включают jsdom комментарием в первой строке
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    coverage: {
      provider: 'v8',
      // 3D-слой, GSAP и страницы работают только в браузере: их проверяют tests/blackbox
      include: ['lib/**/*.ts', 'hooks/useFlipTapGame.ts', 'hooks/useMediaQuery.ts', 'hooks/useProductModel.ts', 'app/api/**/*.ts', 'components/ui/{Configurator,Header,PlayExperience}.tsx'],
      exclude: ['lib/gsap.ts', 'lib/preloadModel.ts'],
      thresholds: { statements: 90, branches: 85, functions: 85, lines: 90 },
    },
  },
});
