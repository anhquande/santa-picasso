// Smoke test for specs/018-typescript-build: run with "npm run test:smoke" (builds dist/ and starts the
// Firebase emulators, which serve dist/ on port 5000). BASE_URL can point the test at another server.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  // Only the tests of one spec or requirement: set by scripts/test-spec.mjs.
  grep: process.env.TEST_SPEC ? new RegExp(`@${process.env.TEST_SPEC}\\b`) : undefined,
  timeout: 60_000,
  retries: 0,
  snapshotPathTemplate: '.compare/shots/{arg}{ext}', // only used by scripts/compare.mjs
  fullyParallel: true, // every test has its own room
  workers: 2,
  reporter: [['list']],
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:5000',
    ...devices['Desktop Chrome'],
    trace: 'off',
  },
});
