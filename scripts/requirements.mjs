// Shows which test covers which requirement and finds new requirements without a test (specs/020-requirement-test-map).
//   npm run requirements                     report on all specs, compared with origin/main
//   npm run requirements -- 005              the same, showing spec 005 only
//   npm run requirements -- --base <commit>  compare with another commit (CI)
// The tests are listed, not played: no emulator and no browser needed.
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { check, parseTestList, report } from './requirements-lib.mjs';

const REASONS = 'specs/checked-by-hand.md';
const SPEC = /^specs\/(\d{3})-[^/]+\/spec\.md$/;

process.chdir(fileURLToPath(new URL('..', import.meta.url)));

function run(command, args) {
  const r = spawnSync(command, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw r.error;
  return r;
}
const git = (...args) => run('git', args);

function fail(message) {
  console.error(message);
  process.exit(1);
}

function readNow() {
  const files = readdirSync('specs').map((d) => `specs/${d}/spec.md`);
  return {
    specs: files
      .filter((f) => SPEC.test(f) && existsSync(f))
      .map((f) => ({ number: SPEC.exec(f)[1], text: readFileSync(f, 'utf8') })),
    reasons: existsSync(REASONS) ? readFileSync(REASONS, 'utf8') : '',
  };
}

function readCommit(commit) {
  const list = git('ls-tree', '-r', '--name-only', commit, 'specs/');
  if (list.status) fail(`Cannot read the specs of ${commit}: ${list.stderr}`);
  const files = list.stdout.split('\n');
  const show = (f) => {
    const r = git('show', `${commit}:${f}`);
    if (r.status) fail(`Cannot read ${f} of ${commit}: ${r.stderr}`);
    return r.stdout;
  };
  return {
    specs: files.filter((f) => SPEC.test(f)).map((f) => ({ number: SPEC.exec(f)[1], text: show(f) })),
    reasons: files.includes(REASONS) ? show(REASONS) : '',
  };
}

function listTests() {
  const r = run(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', '--list', '--reporter=json']);
  if (r.status) fail(`Playwright cannot list the tests:\n${r.stdout}\n${r.stderr}`);
  return parseTestList(JSON.parse(r.stdout));
}

const args = process.argv.slice(2);
let baseCommit = '';
let spec = '';
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--base' && args[i + 1]) {
    baseCommit = args[++i];
    // A commit that was asked for must exist: without it the check would pass without checking anything.
    if (git('rev-parse', '--verify', '--quiet', `${baseCommit}^{commit}`).status) fail(`No such commit: ${baseCommit}`);
  } else if (/^\d{3}$/.test(args[i])) spec = args[i];
  else fail(`Unknown argument "${args[i]}". Use: npm run requirements -- [005] [--base <commit>]`);
}
if (!baseCommit) {
  const mergeBase = git('merge-base', 'origin/main', 'HEAD');
  if (!mergeBase.status) baseCommit = mergeBase.stdout.trim();
}

const result = check({ now: readNow(), tests: listTests(), base: baseCommit ? readCommit(baseCommit) : null });
if (spec && !result.rows.some((r) => r.spec === spec)) fail(`There is no spec ${spec} with requirements.`);

const text = report(result, spec);
console.log(text);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
if (!baseCommit) console.log('No origin/main to compare with: new and changed requirements were not checked.');
if (result.errors.length) {
  console.error(`${result.errors.length} problem(s):\n${result.errors.map((e) => `  ${e}`).join('\n')}`);
  console.error(`\nAdd the tag (for example @005-FR-007) to a test that checks it, or a line to ${REASONS}.`);
  process.exitCode = 1;
} else console.log('No problems.');
