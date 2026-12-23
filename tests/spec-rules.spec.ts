// The check of tests/spec-report.ts for requirements that nobody checks. No browser, no emulator.
import { expect, test } from '@playwright/test';
import { covers } from './helpers';
import { readReasons, readSpecs, unchecked, type Sources } from './spec-rules';

const spec = (number: string, rules: Record<string, string>, status = 'Draft') => ({
  number,
  text: [`**Status**: ${status}`, '', ...Object.entries(rules).map(([id, text]) => `- **${id}**: ${text}`)].join('\n'),
});
const sources = (specs: Sources['specs'], reasons = ''): Sources => ({ specs, reasons });
const BASE = sources([spec('005', { 'FR-001': 'Draw.', 'FR-002': 'Guess.' }), spec('012', { 'FR-001': 'Send.' })]);
const run = (now: Sources, tested: string[] = [], base = BASE) => unchecked(now, base, new Set(tested));

test('requirements: a new or changed one needs a test or a reason, an old one does not', () => {
  covers('016 FR-013');
  expect(run(BASE)).toEqual([]);

  const added = [...BASE.specs, spec('013', { 'FR-001': 'Rate.' })];
  expect(run(sources(added))).toEqual(['013 FR-001 is new or changed and has neither a test nor a reason: Rate.']);
  expect(run(sources(added), ['005 FR-001'])).toHaveLength(1);
  expect(run(sources(added), ['013 FR-001'])).toEqual([]);
  expect(run(sources(added, '- 013 FR-001: tried at the party'))).toEqual([]);

  const changed = (text: string) => [spec('005', { 'FR-001': text, 'FR-002': 'Guess.' }), BASE.specs[1]];
  expect(run(sources(changed('Draw fast.')))).toEqual([expect.stringMatching(/^005 FR-001 is new or changed/)]);
  expect(run(sources(changed('Draw.\n  And paint.')))).toHaveLength(1); // the second line of a text counts too
  expect(run(sources(changed('Draw.\r')))).toEqual([]); // Windows line ends are no change
});

test('requirements: "wording only" excuses one change, not the next one', () => {
  covers('016 FR-013');
  const draw = (text: string) =>
    sources([spec('005', { 'FR-001': text, 'FR-002': 'Guess.' })], '- 005 FR-001: wording only (PR 1)');
  expect(run(draw('Draw a lot.'))).toEqual([]);
  expect(run(draw('Draw nothing.'), [], draw('Draw a lot.'))).toHaveLength(1);
});

test('requirements: a planned spec counts from the moment it is implemented', () => {
  covers('016 FR-013');
  const later = (status: string) => sources([...BASE.specs, spec('030', { 'FR-001': 'Later.' }, status)]);
  expect(run(later('Approved by Quan'))).toEqual([]);
  expect(run(later('Implemented (2027)'), [], later('Approved by Quan'))).toHaveLength(1);
  expect(run(later('Implemented (2027)'), [], later('Implemented (2027)'))).toEqual([]);
});

test('requirements: wrong numbers and reasons are found', () => {
  covers('016 FR-013');
  const twice = spec('005', { 'FR-001': 'Draw.' });
  twice.text += '\n- **FR-001**: Again.\n- **FR-2**: Short.';
  expect(readSpecs([twice]).errors).toEqual([
    '005 FR-001 is used twice.',
    'Spec 005: "FR-2" is not a number like FR-001.',
  ]);
  const errors = (line: string) => readReasons(line, readSpecs(BASE.specs).specs).errors;
  expect(errors('Some text.\n\n- 005 FR-001: looked at')).toEqual([]);
  expect(errors('- 005 FR-001:  ')).toEqual(['checked-by-hand.md: 005 FR-001 has no reason.']);
  expect(errors('- 005: all of it')).toHaveLength(1);
  expect(errors('- 005 FR-009: gone')).toEqual(['checked-by-hand.md: there is no 005 FR-009.']);
  expect(errors('- 005 FR-001: a\n- 005 FR-001: b')).toEqual(['checked-by-hand.md: 005 FR-001 is listed twice.']);
});
