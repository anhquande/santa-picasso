// npm run test:compare -- <commit> (specs/019-react-migration): plays the tests on an older commit, takes
// screenshots, then plays the same tests on the current sources and compares the screenshots.
// Both runs use this machine, so fonts and emoji are the same. Differences: open test-results/.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(ROOT, '.compare');
const OLD = path.join(WORK, 'old');
const commit = process.argv[2];
if (!commit || commit.startsWith('-')) {
  console.error('Usage: npm run test:compare -- <commit>');
  process.exit(1);
}
const win = process.platform === 'win32';
const run = (cmd, args, cwd = ROOT, env = {}) =>
  execFileSync(cmd, args, { cwd, stdio: 'inherit', env: { ...process.env, ...env }, shell: win && cmd !== 'git' });
const play = (dist, flags) => {
  const fb = JSON.parse(fs.readFileSync(path.join(ROOT, 'firebase.json'), 'utf8'));
  fb.hosting.public = dist;
  fs.writeFileSync(path.join(WORK, 'firebase.json'), JSON.stringify(fb, null, 2));
  fs.copyFileSync(path.join(ROOT, 'database.rules.json'), path.join(WORK, 'database.rules.json'));
  const test = `npx playwright test --config ../playwright.config.ts --workers 1 ${flags}`;
  const emulators = ['emulators:exec', '--project', 'santa-picasso', '--only', 'database,hosting'];
  run('npx', ['--yes', 'firebase-tools@15', ...emulators, win ? `"${test}"` : test], WORK, { COMPARE: '1' });
};

const removeOld = () => {
  if (fs.existsSync(OLD)) run('git', ['worktree', 'remove', '--force', OLD]);
};
removeOld();
fs.rmSync(WORK, { recursive: true, force: true });
fs.mkdirSync(WORK);
try {
  run('git', ['worktree', 'add', '--detach', OLD, commit]);
  run('npm', ['ci', '--no-audit', '--no-fund'], OLD);
  run('npm', ['run', 'build'], OLD);
  fs.cpSync(path.join(OLD, 'dist'), path.join(WORK, 'old-dist'), { recursive: true });
  run('npm', ['run', 'build']);
  fs.cpSync(path.join(ROOT, 'dist'), path.join(WORK, 'new-dist'), { recursive: true });
  play('old-dist', '--update-snapshots=all');
  play('new-dist', '--update-snapshots=none');
  console.log(`No difference to ${commit}.`);
} catch (e) {
  console.error(`Comparison with ${commit} failed: ${e.message.split('\n')[0]}`);
  process.exitCode = 1;
} finally {
  removeOld();
}
