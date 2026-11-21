import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: process.env.PLAYWRIGHT_OUTPUT_DIR ?? 'test-results',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:5181',
    browserName: 'chromium',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'npm run dev:api',
      url: 'http://127.0.0.1:30872/health',
      env: {
        PORT: '30872',
        FRONTEND_ORIGIN: 'http://127.0.0.1:5181',
        CLERK_SECRET_KEY: '',
        CLERK_PUBLISHABLE_KEY: '',
        DATABASE_URL: '',
      },
      reuseExistingServer: false,
    },
    {
      command:
        'npm run dev --workspace=packages/ui -- --host 127.0.0.1 --port 5181 --strictPort',
      url: 'http://127.0.0.1:5181',
      env: {
        VITE_API_URL: 'http://127.0.0.1:30872',
        VITE_CLERK_PUBLISHABLE_KEY: '',
      },
      reuseExistingServer: false,
    },
  ],
});
