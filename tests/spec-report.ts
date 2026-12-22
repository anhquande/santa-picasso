// Report after a test run: the results, and which requirement of specs/ is checked by which test. A test names its
// requirements with covers() (tests/helpers.ts), a walkthrough with the ids of its steps. Written to
// test-results/spec-report.md, and on GitHub to the "Summary" page of the run. With SPEC_BASE=<commit> (CI: main) the
// run fails when a requirement is new or changed since that commit and has neither a test nor a reason.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import type { FullConfig, FullResult, Reporter, Suite, TestCase } from '@playwright/test/reporter';
import { isByHand, readReasons, readSpecs, unchecked, type Requirement, type Sources, type Spec } from './spec-rules';

type Covered = Requirement & { tests: TestCase[]; reason?: string };

const REASONS = 'specs/checked-by-hand.md';
const SPEC = /^specs\/(\d{3})-[^/]+\/spec\.md$/;

function sourcesNow(root: string): Sources {
  const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');
  const files = fs.readdirSync(path.join(root, 'specs')).map((dir) => `specs/${dir}/spec.md`);
  return {
    specs: files
      .filter((file) => SPEC.test(file) && fs.existsSync(path.join(root, file)))
      .sort()
      .map((file) => ({ number: SPEC.exec(file)![1], text: read(file) })),
    reasons: fs.existsSync(path.join(root, REASONS)) ? read(REASONS) : '',
  };
}

// The same files in another commit. An unknown commit throws: the check must not pass without checking.
function sourcesOf(root: string, commit: string): Sources {
  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const files = git('ls-tree', '-r', '--name-only', commit, 'specs/').split('\n');
  return {
    specs: files
      .filter((file) => SPEC.test(file))
      .map((file) => ({ number: SPEC.exec(file)![1], text: git('show', `${commit}:${file}`) })),
    reasons: files.includes(REASONS) ? git('show', `${commit}:${REASONS}`) : '',
  };
}

const cell = (text: string) => text.replace(/\|/g, '\\|').replace(/</g, '&lt;').replace(/\s+/g, ' ');
const table = (head: string[], rows: string[][]) =>
  [head, head.map(() => '---'), ...rows].map((row) => `| ${row.join(' | ')} |`).join('\n');
const ICONS = { expected: '✅', flaky: '⚠️', unexpected: '❌', skipped: '⏭️' };
const icon = (test: TestCase) => ICONS[test.outcome()];
const passed = (test: TestCase) => test.outcome() === 'expected' || test.outcome() === 'flaky';
const nameOf = (test: TestCase) => cell(test.title);

export default class SpecReport implements Reporter {
  private root = '';
  private suite!: Suite;

  onBegin(config: FullConfig, suite: Suite) {
    this.root = config.configFile ? path.dirname(config.configFile) : process.cwd();
    this.suite = suite;
  }

  onEnd(result: FullResult): { status?: FullResult['status'] } | undefined {
    const now = sourcesNow(this.root);
    const { specs, errors } = readSpecs(now.specs);
    const { reasons, errors: wrongReasons } = readReasons(now.reasons, specs);
    const problems = new Set([...errors, ...wrongReasons]);
    const tests = this.suite.allTests();
    const covered = new Map<string, TestCase[]>();
    const without: TestCase[] = [];
    for (const test of tests) {
      const notes = [...test.annotations, ...test.results.flatMap(({ annotations }) => annotations)];
      const own = new Set(notes.filter(({ type }) => type === 'spec').map(({ description = '' }) => description));
      if (!own.size) without.push(test);
      for (const line of own) {
        let number = '';
        for (const [word] of line.matchAll(/\b(?:\d{3}|US\d+|FR-\d+)\b/g)) {
          if (/^\d/.test(word)) {
            number = word;
            continue;
          }
          const key = `${number} ${word}`;
          if (!specs.get(number)?.requirements.has(word))
            problems.add(`"${test.title}" names ${key}, which is not in specs/.`);
          else if (test.outcome() !== 'skipped') covered.set(key, [...new Set([...(covered.get(key) || []), test])]);
        }
      }
    }
    const base = process.env.SPEC_BASE;
    if (base)
      for (const problem of unchecked(now, sourcesOf(this.root, base), new Set(covered.keys()))) problems.add(problem);

    const report = this.write(specs, covered, reasons, [...problems], tests, without, result);
    const file = path.join(this.root, 'test-results', 'spec-report.md');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, report);
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
    console.log(`\nWhich spec is checked by which test: ${path.relative(process.cwd(), file)}`);
    if (!problems.size) return;
    console.error(`Problems with the requirements:\n${[...problems].map((one) => `  ${one}`).join('\n')}`);
    console.error(`Name a requirement with covers() in a test that checks it, or give a reason in ${REASONS}.`);
    return { status: 'failed' };
  }

  private write(
    specs: Map<string, Spec>,
    covered: Map<string, TestCase[]>,
    reasons: Map<string, string>,
    problems: string[],
    tests: TestCase[],
    without: TestCase[],
    result: FullResult,
  ) {
    const count = (outcome: keyof typeof ICONS) => tests.filter((test) => test.outcome() === outcome).length;
    const failed = tests.filter((test) => test.outcome() === 'unexpected');
    const every = ({ number, requirements }: Spec): Covered[] =>
      [...requirements.values()].map((one) => {
        const key = `${number} ${one.id}`;
        const reason = reasons.get(key);
        return { ...one, tests: covered.get(key) || [], reason: isByHand(reason) ? reason : undefined };
      });
    const rules = (spec: Spec) => every(spec).filter(({ id }) => id.startsWith('FR'));
    const all = [...specs.values()].filter(({ inForce }) => inForce);
    const planned = [...specs.values()].filter(({ inForce }) => !inForce);
    const share = (some: Covered[]) => {
      const tested = some.filter((one) => one.tests.length).length;
      return `${tested}/${some.length} (${some.length ? Math.round((tested / some.length) * 100) : 0}%)`;
    };
    const state = ({ tests: own, reason }: Covered) =>
      own.length ? (own.every(passed) ? '✅' : '❌') : reason ? '✋' : '⬜';
    const ids = (spec: Spec, wanted: string) =>
      rules(spec)
        .filter((one) => state(one) === wanted)
        .map(({ id }) => id)
        .join(', ') || '–';

    const parts = [
      `# ${result.status === 'passed' && !problems.length ? '✅' : '❌'} Test report`,
      `**${count('expected')} passed · ${count('unexpected')} failed · ${count('flaky')} flaky · ` +
        `${count('skipped')} skipped** in ${Math.round(result.duration / 1000)} s`,
    ];
    if (problems.length)
      parts.push('## Problems with the requirements', problems.map((one) => `- ${cell(one)}`).join('\n'));
    if (failed.length) {
      parts.push('## Failed tests');
      for (const test of failed) {
        const message = stripVTControlCharacters(test.results.at(-1)?.error?.message || '')
          .replace(/```/g, "'''")
          .slice(0, 1500);
        parts.push(`**${nameOf(test)}** (${path.basename(test.location.file)})\n\n\`\`\`\n${message}\n\`\`\``);
      }
      parts.push('A failed walkthrough did not reach its later steps: their requirements may be missing below.');
    }

    parts.push(
      '## Specs and their tests',
      `**${share(all.flatMap(rules))} of the requirements (FR) are named by at least one test.** ` +
        '✅ all its tests pass, ❌ one of them failed, ✋ checked by hand, ⬜ no test.',
      table(
        ['Spec', 'With a test', 'Failed', 'By hand', 'Without a test'],
        all.map((spec) => [
          `${spec.number} ${cell(spec.title)}`,
          share(rules(spec)),
          ids(spec, '❌'),
          ids(spec, '✋'),
          ids(spec, '⬜'),
        ]),
      ),
    );
    for (const spec of all) {
      const rows = every(spec).map((one) => [
        state(one),
        one.id,
        cell(one.text),
        one.tests.map((test) => `${icon(test)} ${nameOf(test)}`).join('<br>') || cell(one.reason || '–'),
      ]);
      const head = `<summary><b>${spec.number} ${cell(spec.title)}</b>: ${share(rules(spec))}</summary>`;
      parts.push(`<details>${head}\n\n${table(['', 'Id', 'Requirement', 'Tests'], rows)}\n\n</details>`);
    }

    const rows = tests.map((test) => [
      icon(test),
      path.relative(path.join(this.root, 'tests'), test.location.file).replaceAll('\\', '/'),
      nameOf(test),
      `${((test.results.at(-1)?.duration || 0) / 1000).toFixed(1)} s`,
    ]);
    const list = table(['', 'File', 'Test', 'Time'], rows);
    parts.push(
      '## All tests',
      `<details><summary>${tests.length} tests</summary>\n\n${list}\n\n</details>`,
      `Tests that name no requirement: ${without.map(nameOf).join('; ') || 'none'}.`,
      `Planned specs, not counted yet: ${planned.map(({ number, title }) => `${number} ${cell(title)}`).join('; ') || 'none'}.`,
      'Specs 017 to 019 (how the code was rebuilt) are left out.',
    );
    return `${parts.join('\n\n')}\n`;
  }
}
