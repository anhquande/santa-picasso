// The requirement check itself (scripts/requirements-lib.mjs, specs/020-requirement-test-map). Needs no browser and no emulator.
import { expect, test } from '@playwright/test';
import { check, parseTestList, report } from '../scripts/requirements-lib.mjs';

type Sources = { specs: { number: string; text: string }[]; reasons: string };
type Listed = { title: string; where: string; tags: string[]; skipped: boolean };

const spec = (number: string, requirements: Record<string, string>, status = 'Draft') => ({
  number,
  text: `**Status**: ${status}\n\n${Object.entries(requirements)
    .map(([id, text]) => `- **${id}**: ${text}`)
    .join('\n')}\n`,
});
const sources = (specs: Sources['specs'], reasons = ''): Sources => ({ specs, reasons });
const played = (title: string, ...tags: string[]): Listed => ({ title, where: 'a.spec.ts:1', tags, skipped: false });
const states = (r: ReturnType<typeof check>) => Object.fromEntries(r.rows.map((x) => [x.id, x.state]));

const BASE = sources([spec('005', { 'FR-001': 'Draw.', 'FR-002': 'Guess.' }), spec('012', { 'FR-001': 'Send.' })]);

test(
  'requirements: one test for several specs, shown in both directions',
  { tag: ['@020-FR-001', '@020-FR-004', '@020-FR-005'] },
  () => {
    const tests = [played('whole game', '005-FR-001', '012-FR-001'), played('drawing', '005-FR-001')];
    const now = sources(
      [...BASE.specs, spec('030', { 'FR-001': 'Later.' }, 'Approved')],
      '- 005-FR-002: looked at on the iPad',
    );
    const r = check({ now, tests });
    expect(r.errors).toEqual([]);
    expect(states(r)).toEqual({
      '005-FR-001': 'covered',
      '005-FR-002': 'by hand',
      '012-FR-001': 'covered',
      '030-FR-001': 'planned',
    });
    const text = report(r);
    expect(text).toContain('| 005-FR-001 | whole game (a.spec.ts:1)<br>drawing (a.spec.ts:1) |');
    expect(text).toContain('| 012-FR-001 | whole game (a.spec.ts:1) |');
    expect(text).toContain('| 005-FR-002 | looked at on the iPad |');
    expect(text).toContain('| whole game (a.spec.ts:1) | 005-FR-001, 012-FR-001 |');
    expect(text).toContain('| 005 | 1 | 1 | 0 | 0 |');
    expect(text).toContain('| All | 2 | 1 | 1 | 0 |');
    // Made from its sources every time: without the tests the gaps are there.
    expect(report(check({ now, tests: [] }))).toContain('| 012-FR-001 | Send. |');
  },
);

test('requirements: wrong references and numbers used twice', { tag: ['@020-FR-002', '@020-FR-006'] }, () => {
  const errors = (tag: string) => check({ now: BASE, tests: [played('x', tag)] }).errors;
  expect(errors('005-FR-001')).toEqual([]);
  expect(errors('slow')).toEqual([]); // other tags are free
  expect(errors('005-FR-009')).toEqual(['a.spec.ts:1 "x": there is no requirement 005-FR-009.']);
  for (const tag of ['FR-001', '5-FR-001', '005-FR-1', '005-fr-001', '005'])
    expect(errors(tag), tag).toEqual([expect.stringContaining('must look like @005-FR-007')]);

  const twice = spec('005', { 'FR-001': 'Draw.' });
  twice.text += '- **FR-001**: Again.\n- **FR-2**: Short.\n';
  expect(check({ now: sources([twice]), tests: [] }).errors).toEqual([
    'Spec 005: "FR-2" is not a requirement number like FR-001.',
    '005-FR-001 is used twice in the specs.',
  ]);
});

test('requirements: only new or changed ones need a test or a reason', { tag: ['@020-FR-007', '@020-FR-008'] }, () => {
  const run = (now: Sources, tests: Listed[] = [], base = BASE) => check({ now, tests, base }).errors;
  expect(run(BASE)).toEqual([]); // old gaps
  expect(check({ now: BASE, tests: [], base: BASE }).rows.every((r) => r.state === 'not covered')).toBe(true);

  const added = [...BASE.specs, spec('013', { 'FR-001': 'Rate.' })];
  expect(run(sources(added))).toEqual(['013-FR-001 is new or changed and has neither a test nor a reason: Rate.']);
  expect(run(sources(added), [played('rate', '013-FR-001')])).toEqual([]);
  expect(run(sources(added), [{ ...played('rate', '013-FR-001'), skipped: true }])).toHaveLength(1);
  expect(run(sources(added, '- 013-FR-001: tried at the party'))).toEqual([]);

  const changed = (text: string) => [spec('005', { 'FR-001': text, 'FR-002': 'Guess.' }), BASE.specs[1]];
  expect(run(sources(changed('Draw fast.')))).toEqual([expect.stringMatching(/^005-FR-001 is new or changed/)]);
  expect(run(sources(changed('Draw.\r')))).toEqual([]); // Windows line ends are no change

  // "Wording only" excuses one pull request, not the next change.
  const wording = '- 005-FR-001: wording only (PR 1)';
  const merged = sources(changed('Draw a lot.'), wording);
  expect(run(merged)).toEqual([]);
  expect(run(sources(changed('Draw nothing.'), wording), [], merged)).toHaveLength(1);
  expect(check({ now: merged, tests: [], base: merged }).rows[0].state).toBe('not covered');
});

test('requirements: a planned spec counts when it is implemented', { tag: '@020-FR-009' }, () => {
  const planned = sources([...BASE.specs, spec('030', { 'FR-001': 'Later.' }, 'Approved by Quan')]);
  const done = sources([...BASE.specs, spec('030', { 'FR-001': 'Later.' }, 'Implemented (2027)')]);
  expect(check({ now: planned, tests: [], base: BASE }).errors).toEqual([]);
  expect(check({ now: done, tests: [], base: planned }).errors).toHaveLength(1);
  expect(check({ now: done, tests: [], base: done }).errors).toEqual([]);
});

test('requirements: reasons name one requirement and are not empty', { tag: '@020-FR-010' }, () => {
  const errors = (line: string) => check({ now: sources(BASE.specs, line), tests: [] }).errors;
  expect(errors('Some text.\n\n- 005-FR-001: looked at')).toEqual([]);
  expect(errors('- 005-FR-001:  ')).toEqual(['checked-by-hand.md: 005-FR-001 has no reason.']);
  expect(errors('- 005: all of it')).toHaveLength(1);
  expect(errors('- 005-FR-009: gone')).toEqual(['checked-by-hand.md: there is no requirement 005-FR-009.']);
  expect(errors('- 005-FR-001: a\n- 005-FR-001: b')).toEqual(['checked-by-hand.md: 005-FR-001 is listed twice.']);
});

test('requirements: skipped tests are found in the list of Playwright', { tag: '@020-FR-007' }, () => {
  const one = (title: string, expectedStatus: string) => ({
    title,
    file: 'a.spec.ts',
    line: 3,
    tags: ['@005-FR-001'],
    tests: [{ expectedStatus, annotations: [] }],
  });
  const json = {
    suites: [{ specs: [one('a', 'passed')], suites: [{ title: 'group', specs: [one('b', 'skipped')] }] }],
  };
  expect(parseTestList(json)).toEqual([
    { title: 'a', where: 'a.spec.ts:3', tags: ['005-FR-001'], skipped: false },
    { title: 'group › b', where: 'a.spec.ts:3', tags: ['005-FR-001'], skipped: true },
  ]);
});
