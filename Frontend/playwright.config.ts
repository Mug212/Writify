import { defineConfig } from '@playwright/test';

const API_PORT = 5055;
const WEB_PORT = 5195;

export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    // Locally, use the installed Chrome instead of downloading a browser
    channel: process.env.CI ? undefined : 'chrome',
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'node test/e2e-server.js',
      cwd: '../Backend',
      env: { PORT: String(API_PORT) },
      url: `http://localhost:${API_PORT}/api/health`,
      // The first run may need to download MongoDB
      timeout: 180_000,
    },
    {
      command: `npm run dev -- --port ${WEB_PORT} --strictPort`,
      env: { VITE_API_URL: `http://localhost:${API_PORT}/api` },
      url: `http://localhost:${WEB_PORT}`,
    },
  ],
});
