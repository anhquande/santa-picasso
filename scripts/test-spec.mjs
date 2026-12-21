// Plays only the tests that name a requirement of one spec, or one requirement (specs/020-requirement-test-map).
//   npm run test:spec -- 005
//   npm run test:spec -- 005-FR-007
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const wanted = process.argv[2] ?? '';
if (process.argv.length !== 3 || !/^\d{3}(-FR-\d{3})?$/.test(wanted)) {
  console.error('Use: npm run test:spec -- 005   or   npm run test:spec -- 005-FR-007');
  process.exit(1);
}
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
// playwright.config.ts reads TEST_SPEC, so the same command as for all tests can be used.
const r = spawnSync('npm run test:smoke', {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, TEST_SPEC: wanted },
});
process.exitCode = r.status ?? 1;
