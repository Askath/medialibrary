import { defineConfig, devices } from '@playwright/test';

const externalUrl = process.env.E2E_BASE_URL;
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: externalUrl ?? 'http://127.0.0.1:4200',
    trace: 'retain-on-failure',
    ...(process.env.CHROMIUM_PATH ? {launchOptions:{executablePath:process.env.CHROMIUM_PATH}} : {}),
  },
  projects: [{name:'chromium', use:{...devices['Desktop Chrome']}}],
  webServer: externalUrl ? undefined : [
    {command:'node scripts/e2e-server.js', cwd:'../backend', url:'http://127.0.0.1:3000/api/health', reuseExistingServer:false, timeout:60000},
    {command:'npm start -- --host 127.0.0.1', url:'http://127.0.0.1:4200', reuseExistingServer:false, timeout:120000},
  ],
});
