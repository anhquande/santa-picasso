// Reads the requirements of specs/ and finds the new or changed ones that nobody checks. Texts in, result out:
// tests/spec-report.ts reads the files, tests/spec-rules.spec.ts tests these functions.

export type Requirement = { id: string; text: string };
export type Spec = { number: string; title: string; inForce: boolean; requirements: Map<string, Requirement> };
export type Sources = { specs: { number: string; text: string }[]; reasons: string };

// 001 to 016 describe the app as it is. A later spec is a plan until its status says "Implemented".
const LAST_AS_BUILT = 16;
// 017 to 019 described how the code was rebuilt, once. They have nothing that a test of the game could check.
const REBUILDS = ['017', '018', '019'];
const WORDING = /^wording only\b/i;

export function readSpec(number: string, text: string) {
  const errors: string[] = [];
  const requirements = new Map<string, Requirement>();
  let current: Requirement | undefined;
  for (const line of text.split(/\r?\n/)) {
    const story = /^### User Story (\d+) - (.+?)(?: \(Priority.*)?$/.exec(line);
    const rule = /^\s*[-*]\s+\*\*(FR-[^*:]*):?\*\*:?\s*(.*)$/.exec(line);
    if (story || rule) {
      current = story ? { id: `US${story[1]}`, text: story[2] } : { id: rule![1].trim(), text: rule![2].trim() };
      if (rule && !/^FR-\d{3}$/.test(current.id))
        errors.push(`Spec ${number}: "${current.id}" is not a number like FR-001.`);
      else if (requirements.has(current.id)) errors.push(`${number} ${current.id} is used twice.`);
      else requirements.set(current.id, current);
      if (story) current = undefined;
    } else if (current && /^\s+\S/.test(line) && !/^\s*[-*]\s/.test(line))
      current.text += ` ${line.trim()}`; // the text goes on in the next line
    else current = undefined;
  }
  const title = /^# Feature Specification: (.+)$/m.exec(text)?.[1].trim() || number;
  const inForce = Number(number) <= LAST_AS_BUILT || /^\*\*Status\*\*:\s*implemented\b/im.test(text);
  return { spec: { number, title, inForce, requirements } as Spec, errors };
}

export function readSpecs(sources: Sources['specs']) {
  const specs = new Map<string, Spec>();
  const errors: string[] = [];
  for (const { number, text } of sources) {
    if (REBUILDS.includes(number)) continue;
    const { spec, errors: wrong } = readSpec(number, text);
    errors.push(...wrong);
    if (specs.has(number)) errors.push(`Two specs have the number ${number}.`);
    else if (spec.requirements.size) specs.set(number, spec);
  }
  return { specs, errors };
}

// specs/checked-by-hand.md: one line "- 005 FR-007: reason" per requirement
export function readReasons(text: string, specs: Map<string, Spec>) {
  const reasons = new Map<string, string>();
  const errors: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!/^\s*[-*]\s/.test(line)) continue;
    const [, number, id, reason] = /^\s*[-*]\s+(\d{3}) (FR-\d{3}):\s*(.*?)\s*$/.exec(line) || [];
    const key = `${number} ${id}`;
    if (!number) errors.push(`checked-by-hand.md: "${line.trim()}" is not "- 005 FR-007: reason".`);
    else if (!reason) errors.push(`checked-by-hand.md: ${key} has no reason.`);
    else if (reasons.has(key)) errors.push(`checked-by-hand.md: ${key} is listed twice.`);
    else if (!specs.get(number)?.requirements.has(id)) errors.push(`checked-by-hand.md: there is no ${key}.`);
    else reasons.set(key, reason);
  }
  return { reasons, errors };
}

// "Wording only" excuses one change of the text. It is not a way to check the requirement.
export const isByHand = (reason?: string) => !!reason && !WORDING.test(reason);

// Requirements in force that are new or changed since "base" and have neither a test nor a reason.
// "tested" holds the keys that a test names: "005 FR-007".
export function unchecked(now: Sources, base: Sources, tested: Set<string>) {
  const { specs } = readSpecs(now.specs);
  const { reasons } = readReasons(now.reasons, specs);
  const { specs: oldSpecs } = readSpecs(base.specs);
  const { reasons: oldReasons } = readReasons(base.reasons, oldSpecs);
  const found: string[] = [];
  for (const { number, inForce, requirements } of specs.values())
    for (const { id, text } of requirements.values()) {
      const key = `${number} ${id}`;
      const old = oldSpecs.get(number);
      if (!inForce || !id.startsWith('FR') || tested.has(key)) continue;
      if (old?.inForce && old.requirements.get(id)?.text === text) continue;
      const reason = reasons.get(key);
      if (reason && (isByHand(reason) || oldReasons.get(key) !== reason)) continue;
      found.push(`${key} is new or changed and has neither a test nor a reason: ${text}`);
    }
  return found;
}
