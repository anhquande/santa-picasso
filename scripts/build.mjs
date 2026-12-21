// Santa Picasso build (specs/018-typescript-build).
// Turns the sources into dist/: every local script and stylesheet minified with esbuild and given a
// content-hashed name (<name>-<hash8>.js|css), the HTML tags and the app loader pointed at those names,
// run-time assets copied unchanged, and build-info.json written.
//
//   node scripts/build.mjs           production build (minified, hashed) into dist/
//   node scripts/build.mjs --dev     dev build: plain names, not minified, live-reload snippet
//   node scripts/build.mjs --watch   dev build, rebuilt whenever a source file changes
//
// The sources are TypeScript "global scripts" in src/ (no import/export). The HTML pages name the output
// files (js/<name>.js, js/app/<part>.js); the build finds their source as src/<name>.ts (or .js) and
// src/app/<part>.ts. esbuild strips the types and minifies each file on its own as a classic script, so the
// scripts still share one global scope and keep the same load order (no bundling, no modules).
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'dist');
const PAGES = ['index.html', 'feedback.html'];
// Copied unchanged, at the same paths (the app fetches them at run time or people link to them).
const COPY = ['fonts', 'img', 'words', 'assets', 'js/vendor', 'phone.png', '.nojekyll'];
const LOADER = 'js/app/loader.js';
const RELOAD_FILE = 'dev-reload.txt';

const args = new Set(process.argv.slice(2));
const watch = args.has('--watch');
const dev = watch || args.has('--dev');

const rel = p => path.relative(ROOT, p).split(path.sep).join('/');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const hash8 = s => createHash('sha256').update(s).digest('hex').slice(0, 8);
const hashed = (file, code) => dev ? file : file.replace(/(\.[a-z]+)$/, `-${hash8(code)}$1`);

// Output path (as named in the HTML / loader) -> source file in src/.
function sourceOf(out) {
  if (out.startsWith('css/')) return out;
  const base = out.replace(/^js\//, 'src/').replace(/\.js$/, '');
  for (const ext of ['.ts', '.js']) if (fs.existsSync(path.join(ROOT, base + ext))) return base + ext;
  throw new Error(`no source for ${out} (looked for ${base}.ts / .js)`);
}

async function minify(code, loader, file) {
  if (dev && loader !== 'ts') return code;
  // No "format": esbuild then keeps top-level names, which are globals shared between the scripts.
  const r = await esbuild.transform(code, { loader, minify: !dev, charset: 'utf8', legalComments: dev ? 'inline' : 'none', sourcefile: file });
  for (const w of r.warnings) console.warn(`warning: ${file}: ${w.text}`);
  return r.code;
}

function buildInfo() {
  let commit = (process.env.GITHUB_SHA || '').slice(0, 7);
  if (!commit) { try { commit = execSync('git rev-parse --short HEAD', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { commit = 'unknown'; } }
  const date = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  return { commit, date, version: `${date.slice(0, 10).replace(/-/g, '.')}-${commit}${dev ? '-dev' : ''}` };
}

const RELOAD_SNIPPET = `<script>/* dev build only: reload when the build changes */(function(){var last=null;setInterval(function(){fetch('${RELOAD_FILE}',{cache:'no-store'}).then(function(r){return r.text()}).then(function(t){if(last!==null&&t!==last)location.reload();last=t}).catch(function(){})},1000)})();</script>`;

async function build(outDir) {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  const write = (file, data) => { const p = path.join(outDir, file); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, data); };
  const done = new Map(); // source file -> built file name

  // file = output path (js/..., css/...); its source is looked up in src/
  async function emit(file, transformSource = s => s) {
    if (done.has(file)) return done.get(file);
    const src = sourceOf(file), loader = src.endsWith('.ts') ? 'ts' : src.endsWith('.css') ? 'css' : 'js';
    const code = await minify(transformSource(read(src)), loader, src);
    const name = hashed(file, code);
    write(name, code);
    done.set(file, name);
    return name;
  }

  // App parts loaded by js/app/loader.js: build each one, then give the loader the name -> file manifest.
  const loaderSrc = read(sourceOf(LOADER));
  const parts = [...loaderSrc.matchAll(/load\(\[([^\]]*)\]\)/g)].flatMap(m => [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]));
  if (!parts.length) throw new Error(`${LOADER}: no parts found in load([...])`);
  const manifest = {};
  for (const n of parts) manifest[n] = path.posix.basename(await emit(`js/app/${n}.js`));
  if (!loaderSrc.includes('const PARTS = {};')) throw new Error(`${LOADER}: "const PARTS = {};" not found`);
  const withManifest = s => dev ? s : s.replace('const PARTS = {};', `const PARTS = ${JSON.stringify(manifest)};`);

  for (const page of PAGES) {
    let html = read(page);
    const tags = [...html.matchAll(/<script src="(js\/[^"?#]+\.js)(?:\?v=[^"]*)?"><\/script>|<link rel="stylesheet" href="(css\/[^"?#]+\.css)(?:\?v=[^"]*)?">/g)];
    for (const m of tags) {
      const file = m[1] || m[2];
      const name = file === LOADER ? await emit(file, withManifest) : await emit(file);
      html = html.replace(m[0], m[0].replace(/(src|href)="[^"]*"/, `$1="${name}"`));
    }
    if (/\?v=/.test(html)) throw new Error(`${page}: a ?v= stamp is left on a tag the build does not handle`);
    if (dev) html = html.replace('</body>', `${RELOAD_SNIPPET}\n</body>`);
    write(page, html);
  }

  for (const c of COPY) {
    const src = path.join(ROOT, c);
    if (fs.existsSync(src)) fs.cpSync(src, path.join(outDir, c), { recursive: true });
  }
  const info = buildInfo();
  write('build-info.json', JSON.stringify(info, null, 2) + '\n');
  if (dev) write(RELOAD_FILE, String(Date.now()));
  return info;
}

async function once() {
  const t0 = Date.now();
  // Production: build next to dist/ and swap it in only when everything succeeded.
  // Dev: build in place, so a running emulator keeps serving the same folder.
  const tmp = dev ? OUT : OUT + '.tmp';
  const info = await build(tmp);
  if (!dev) { fs.rmSync(OUT, { recursive: true, force: true }); fs.renameSync(tmp, OUT); }
  console.log(`Built ${rel(OUT)}/ (${dev ? 'dev' : 'production'}, ${info.version}) in ${Date.now() - t0} ms`);
}

try { await once(); } catch (e) { console.error(`Build failed: ${e.message}`); if (!watch) process.exit(1); }

if (watch) {
  const watched = ['index.html', 'feedback.html', 'src', 'js', 'css', 'fonts', 'img', 'words', 'assets'];
  let timer = null;
  const again = () => { clearTimeout(timer); timer = setTimeout(() => once().catch(e => console.error(`Build failed: ${e.message}`)), 150); };
  for (const w of watched) {
    const p = path.join(ROOT, w);
    if (fs.existsSync(p)) fs.watch(p, { recursive: fs.statSync(p).isDirectory() }, again);
  }
  console.log('Watching for changes (Ctrl+C to stop)…');
}
