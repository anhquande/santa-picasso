// Report after a test run: the results, and which requirement of specs/ is checked by which test. A test names its
// requirements with covers() (tests/helpers.ts), a walkthrough with the ids of its steps. Written to
// test-results/spec-report.md, and on GitHub to the "Summary" page of the run.
import fs from 'node:fs';
import path from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import type { FullConfig, FullResult, Reporter, Suite, TestCase } from '@playwright/test/reporter';

type Requirement = { id: string; text: string; tests: TestCase[] };
type Spec = { number: string; title: string; dir: string; requirements: Map<string, Requirement> };

// These described how the code was rebuilt, once. They have nothing that a test of the game could check.
const REBUILDS = ['017', '018', '019'];

function readSpecs(root: string) {
  const specs = new Map<string, Spec>();
  for (const dir of fs.readdirSync(path.join(root, 'specs')).sort()) {
    const file = path.join(root, 'specs', dir, 'spec.md');
    const number = dir.slice(0, 3);
    if (!/^\d{3}-/.test(dir) || REBUILDS.includes(number) || !fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    const requirements = new Map<string, Requirement>();
    const add = (id: string, words: string) => requirements.set(id, { id, text: words, tests: [] });
    for (const [, n, words] of text.matchAll(/^### User Story (\d+) - (.+?)(?: \(Priority.*)?$/gm))
      add(`US${n}`, words);
    for (const [, id, words] of text.matchAll(/^- \*\*(FR-\d+)\*\*: (.+)$/gm)) add(id, words);
    const title = /^# Feature Specification: (.+)$/m.exec(text)?.[1] || dir;
    if (requirements.size) specs.set(number, { number, title, dir, requirements });
  }
  return specs;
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
    const specs = readSpecs(this.root);
    const tests = this.suite.allTests();
    const unknown = new Set<string>();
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
          const requirement = specs.get(number)?.requirements.get(word);
          if (!requirement) unknown.add(`${number} ${word}`);
          else if (!requirement.tests.includes(test)) requirement.tests.push(test);
        }
      }
    }

    const report = this.write(specs, tests, without, result);
    const file = path.join(this.root, 'test-results', 'spec-report.md');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, report);
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
    console.log(`\nWhich spec is checked by which test: ${path.relative(process.cwd(), file)}`);
    if (!unknown.size) return;
    console.error(`These requirements are named by a test, but are not in specs/: ${[...unknown].join(', ')}`);
    return { status: 'failed' };
  }

  private write(specs: Map<string, Spec>, tests: TestCase[], without: TestCase[], result: FullResult) {
    const count = (outcome: keyof typeof ICONS) => tests.filter((test) => test.outcome() === outcome).length;
    const failed = tests.filter((test) => test.outcome() === 'unexpected');
    const rules = ({ requirements }: Spec) => [...requirements.values()].filter(({ id }) => id.startsWith('FR'));
    const all = [...specs.values()];
    const share = (some: Requirement[]) => {
      const tested = some.filter((one) => one.tests.length).length;
      return `${tested}/${some.length} (${some.length ? Math.round((tested / some.length) * 100) : 0}%)`;
    };
    const state = ({ tests: own }: Requirement) => (!own.length ? '⬜' : own.every(passed) ? '✅' : '❌');

    const parts = [
      `# ${result.status === 'passed' ? '✅' : '❌'} Test report`,
      `**${count('expected')} passed · ${count('unexpected')} failed · ${count('flaky')} flaky · ` +
        `${count('skipped')} skipped** in ${Math.round(result.duration / 1000)} s`,
    ];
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
        '✅ all its tests pass, ❌ one of them failed, ⬜ no test.',
      table(
        ['Spec', 'With a test', 'Failed', 'Without a test'],
        all.map((spec) => [
          `${spec.number} ${cell(spec.title)}`,
          share(rules(spec)),
          rules(spec)
            .filter((one) => state(one) === '❌')
            .map(({ id }) => id)
            .join(', ') || '–',
          rules(spec)
            .filter((one) => !one.tests.length)
            .map(({ id }) => id)
            .join(', ') || '–',
        ]),
      ),
    );
    for (const spec of all) {
      const rows = [...spec.requirements.values()].map((one) => [
        state(one),
        one.id,
        cell(one.text),
        one.tests.map((test) => `${icon(test)} ${nameOf(test)}`).join('<br>') || '–',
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
      'Specs 017 to 019 (how the code was rebuilt) are left out.',
    );
    return `${parts.join('\n\n')}\n`;
  }
}
