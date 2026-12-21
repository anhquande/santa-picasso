// node scripts/compare-output.mjs [git-ref]   (specs/018-typescript-build)
// Strips the types from src/ and compares the result (whitespace and syntax minified, names kept) with the
// JavaScript files js/**/*.js of an older commit (default origin/main). Used while moving to TypeScript to
// prove that only types changed: every file should be identical, or differ only where the PR says so.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
const esbuild = await import(process.cwd() + '/node_modules/esbuild/lib/main.js');
const ref = process.argv[2] || 'origin/main';
const srcOf = (f) => f.replace(/^js\//, 'src/').replace(/\.js$/, '');
const files = execSync(`git ls-tree -r --name-only ${ref} js`)
  .toString()
  .split('\n')
  .filter((f) => /^js\/(app\/)?[^/]+\.js$/.test(f));
let same = 0,
  diff = [];
for (const f of files) {
  const old = execSync(`git show ${ref}:${f}`).toString();
  const base = srcOf(f);
  const nf = fs.existsSync(base + '.ts') ? base + '.ts' : base + '.js';
  const now = fs.readFileSync(nf, 'utf8');
  const a = (
    await esbuild.transform(old, { loader: 'js', minifyWhitespace: true, minifySyntax: true, legalComments: 'none' })
  ).code;
  const b = (
    await esbuild.transform(now, {
      loader: nf.endsWith('.ts') ? 'ts' : 'js',
      minifyWhitespace: true,
      minifySyntax: true,
      legalComments: 'none',
    })
  ).code;
  if (a === b) same++;
  else diff.push([f, a, b]);
}
console.log(`identical: ${same}/${files.length}`);
for (const [f, a, b] of diff) {
  let i = 0;
  while (a[i] === b[i]) i++;
  let j = 0;
  while (a[a.length - 1 - j] === b[b.length - 1 - j] && j < a.length - i) j++;
  console.log(
    `--- ${f}\n  old: …${a.slice(Math.max(0, i - 40), a.length - j + 40)}…\n  new: …${b.slice(Math.max(0, i - 40), b.length - j + 40)}…`,
  );
}
