// Which test covers which requirement (specs/020-requirement-test-map). Pure functions: texts in, result out.
// scripts/requirements.mjs reads the files and prints; tests/requirements.spec.ts tests these functions.

const LAST_AS_BUILT = 16; // specs 001 to 016 describe the app as it is: always in force
const ID = /^\d{3}-FR-\d{3}$/;
const WORDING = /^wording only\b/i;

// One spec text -> its requirements and whether they are in force.
export function parseSpec(number, text) {
  const status = /^\*\*Status\*\*:\s*(.*)$/m.exec(text)?.[1] ?? '';
  const inForce = Number(number) <= LAST_AS_BUILT || /^implemented\b/i.test(status);
  const requirements = [];
  const errors = [];
  let current = null;
  for (const line of text.split(/\r?\n/)) {
    const start = /^\s*[-*]\s+\*\*(FR-[^*:]*):?\*\*:?\s*(.*)$/.exec(line);
    if (start) {
      const id = `${number}-${start[1].trim()}`;
      current = { id, spec: number, text: start[2], inForce };
      if (ID.test(id)) requirements.push(current);
      else errors.push(`Spec ${number}: "${start[1]}" is not a requirement number like FR-001.`);
    } else if (current && /^\s+\S/.test(line) && !/^\s*[-*]\s/.test(line)) {
      current.text += ' ' + line; // the text goes on in the next line
    } else current = null;
  }
  for (const r of requirements) r.text = r.text.replace(/\s+/g, ' ').trim();
  return { requirements, errors };
}

// All specs: [{ number, text }]. A number used twice is an error, also when two folders share a spec number.
export function parseSpecs(specs) {
  const byId = new Map();
  const errors = [];
  for (const { number, text } of specs) {
    const spec = parseSpec(number, text);
    errors.push(...spec.errors);
    for (const r of spec.requirements) {
      if (byId.has(r.id)) errors.push(`${r.id} is used twice in the specs.`);
      else byId.set(r.id, r);
    }
  }
  return { byId, errors };
}

// specs/checked-by-hand.md: one line "- 005-FR-007: reason" per requirement.
export function parseReasons(text) {
  const byId = new Map();
  const errors = [];
  for (const line of text.split(/\r?\n/)) {
    if (!/^\s*[-*]\s/.test(line)) continue;
    const m = /^\s*[-*]\s+(\S+?):(.*)$/.exec(line);
    const reason = m?.[2].trim();
    if (!m || !ID.test(m[1])) errors.push(`checked-by-hand.md: "${line.trim()}" is not "- 005-FR-007: reason".`);
    else if (!reason) errors.push(`checked-by-hand.md: ${m[1]} has no reason.`);
    else if (byId.has(m[1])) errors.push(`checked-by-hand.md: ${m[1]} is listed twice.`);
    else byId.set(m[1], reason);
  }
  return { byId, errors };
}

// Output of "playwright test --list --reporter=json" -> [{ title, where, tags, skipped }].
export function parseTestList(json) {
  const tests = [];
  const walk = (suite, titles) => {
    for (const s of suite.specs ?? [])
      tests.push({
        title: [...titles, s.title].join(' › '),
        where: `${s.file}:${s.line}`,
        tags: s.tags.map((t) => t.replace(/^@/, '')),
        skipped: s.tests.every(
          (t) => t.expectedStatus === 'skipped' || t.annotations.some((a) => a.type === 'skip' || a.type === 'fixme'),
        ),
      });
    for (const child of suite.suites ?? []) walk(child, [...titles, child.title]);
  };
  for (const file of json.suites) walk(file, []); // the file name is in "where"
  return tests;
}

// now / base: { specs, reasons } as texts; base is null when there is nothing to compare with.
export function check({ now, tests, base = null }) {
  const specs = parseSpecs(now.specs);
  const reasons = parseReasons(now.reasons);
  const errors = [...specs.errors, ...reasons.errors];

  const testsOf = new Map([...specs.byId.keys()].map((id) => [id, []]));
  for (const t of tests)
    for (const tag of new Set(t.tags)) {
      if (testsOf.has(tag)) {
        if (!t.skipped) testsOf.get(tag).push(t);
      } else if (ID.test(tag)) errors.push(`${t.where} "${t.title}": there is no requirement ${tag}.`);
      else if (/^\d|\bFR\b|FR-?\d/i.test(tag))
        errors.push(`${t.where} "${t.title}": "@${tag}" must look like @005-FR-007 (spec number and requirement).`);
    }
  for (const id of reasons.byId.keys())
    if (!specs.byId.has(id)) errors.push(`checked-by-hand.md: there is no requirement ${id}.`);

  const oldSpecs = base && parseSpecs(base.specs).byId;
  const oldReasons = base && parseReasons(base.reasons).byId;
  const rows = [...specs.byId.values()].map((r) => {
    const covering = testsOf.get(r.id);
    const reason = reasons.byId.get(r.id);
    // "Wording only" excuses the change it was written for: it is no way of checking and does not last.
    const byHand = !!reason && !WORDING.test(reason);
    const excused = !!reason && (byHand || oldReasons?.get(r.id) !== reason);
    const old = oldSpecs?.get(r.id);
    const changed = !!oldSpecs && r.inForce && !(old?.inForce && old.text === r.text);
    let state = 'not covered';
    if (covering.length) state = 'covered';
    else if (byHand) state = 'by hand';
    else if (!r.inForce) state = 'planned';
    if (changed && !covering.length && !excused)
      errors.push(`${r.id} is new or changed and has neither a test nor a reason: ${r.text}`);
    return { ...r, state, tests: covering, reason, changed };
  });
  return { rows, tests, errors };
}

const STATES = ['covered', 'by hand', 'planned', 'not covered'];
const cell = (s) => s.replace(/\|/g, '\\|').replace(/</g, '&lt;');
const short = (s) => (s.length > 110 ? s.slice(0, 107).trimEnd() + '...' : s);

// The report as Markdown (terminal and GitHub job summary). "spec" shows one spec only.
export function report({ rows, tests, errors }, spec = '') {
  const shown = rows.filter((r) => !spec || r.spec === spec);
  const out = ['# Requirements and tests', ''];
  if (errors.length) out.push('## Problems', '', ...errors.map((e) => `- ${cell(e)}`), '');

  out.push('## Totals', '', `| Spec | ${STATES.join(' | ')} |`, '| --- | ---: | ---: | ---: | ---: |');
  const line = (name, list) =>
    out.push(`| ${name} | ${STATES.map((s) => list.filter((r) => r.state === s).length).join(' | ')} |`);
  for (const n of new Set(shown.map((r) => r.spec)))
    line(
      n,
      shown.filter((r) => r.spec === n),
    );
  if (!spec) line('All', shown);

  const section = (title, state, header, row) => {
    const list = shown.filter((r) => r.state === state);
    if (!list.length) return;
    out.push('', `## ${title}`, '', `| Requirement | ${header} |`, '| --- | --- |');
    for (const r of list) out.push(`| ${r.id} | ${row(r)} |`);
  };
  const testName = (t) => cell(`${t.title} (${t.where})`);
  section('Covered by a test', 'covered', 'Tests', (r) => r.tests.map(testName).join('<br>'));
  section('Checked by hand', 'by hand', 'Reason', (r) => cell(r.reason));
  section('Not covered', 'not covered', 'Text', (r) => cell(short(r.text)));
  section('Planned (spec not implemented yet)', 'planned', 'Text', (r) => cell(short(r.text)));

  const listed = tests.filter((t) => !spec || t.tags.some((tag) => tag.startsWith(`${spec}-`)));
  out.push('', '## Requirements of each test', '', '| Test | Requirements |', '| --- | --- |');
  for (const t of listed)
    out.push(`| ${testName(t)}${t.skipped ? ' (skipped)' : ''} | ${t.tags.map(cell).join(', ') || 'none'} |`);
  return out.join('\n') + '\n';
}
