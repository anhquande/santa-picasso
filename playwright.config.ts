// Smoke test for specs/018-typescript-build: run with "npm run test:smoke" (builds dist/ and starts the
// Firebase emulators, which serve dist/ on port 5000). BASE_URL can point the test at another server.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  timeout: 120_000, // whole games with several devices; the machines of GitHub are slow at times
  retries: 0,
  snapshotPathTemplate: '.compare/shots/{arg}{ext}', // only used by scripts/compare.mjs
  fullyParallel: true, // every test has its own room
  workers: 2,
  reporter: [['list'], ['./tests/spec-report.ts'], ...(process.env.CI ? [['html', { open: 'never' }] as const] : [])],
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:5000',
    ...devices['Desktop Chrome'],
    trace: 'off',
  },
});
