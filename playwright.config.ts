import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.pw.ts',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4193',
    channel: process.env.RATEM_E2E_BROWSER || undefined,
    trace: 'retain-on-failure',
    permissions: ['camera'],
    launchOptions: { args: ['--use-fake-device-for-media-stream'] },
  },
  reporter: [['list'], ['html', { open: 'never' }]],
  webServer: [
    {
      command: 'node ../ratem-backend/scripts/e2e-server.js',
      env: { RATEM_LOCAL_API_PORT: '4390', RATEM_LOCAL_WEB_PORT: '4193' },
      url: 'http://127.0.0.1:4390/api/health',
      timeout: 120_000,
    },
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 4193 --strictPort',
      env: { VITE_API_URL: 'http://127.0.0.1:4390/api', VITE_USE_MOCKS: 'false' },
      url: 'http://127.0.0.1:4193',
    },
  ],
})
