// Smoke test for specs/018-typescript-build: run with "npm run test:smoke" (builds dist/ and starts the
// Firebase emulators, which serve dist/ on port 5000). BASE_URL can point the test at another server.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  timeout: 60_000,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:5000',
    ...devices['Desktop Chrome'],
    trace: 'off',
  },
});
