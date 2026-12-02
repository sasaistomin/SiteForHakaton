import os from 'node:os';
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

/** Чёрный ящик: тесты видят только собранный сайт. Перед запуском нужен `npm run build` (есть в test:e2e). */
export default defineConfig({
  testDir: 'tests/blackbox',
  workers: 1, // лимиты запросов общие на сервер, порядок файлов важен: rate-limit последний
  timeout: 60_000,
  expect: { timeout: 15_000 },
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], launchOptions: { args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] } },
    },
    // Safari на телефоне: только страницы, без API
    { name: 'mobile-safari', testMatch: 'pages.spec.ts', use: { ...devices['iPhone 14'] } },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: baseURL,
    reuseExistingServer: false,
    // Заказы тестов не попадают в .data, настоящий Redis не используется
    env: {
      ORDERS_DIR: path.join(os.tmpdir(), `fliptap-e2e-${process.pid}`),
      KV_REST_API_URL: '',
      KV_REST_API_TOKEN: '',
      UPSTASH_REDIS_REST_URL: '',
      UPSTASH_REDIS_REST_TOKEN: '',
    },
  },
});
