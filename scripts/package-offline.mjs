// npm run package:offline (specs/018-typescript-build): packs the production build in dist/ as
// santa-picasso-offline.zip for the offline laptop (start-local update downloads it from the release
// "offline-latest"). The package holds everything the start scripts need, and no build tools:
//   site/                 the build (dist/)
//   firebase.json         emulator config, hosting serves site/
//   .firebaserc           project santa-picasso
//   database.rules.json   the same rules as online
//   build-info.json       commit, date, version of the build
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const STAGE = path.join(ROOT, 'offline-pkg.tmp');
const ZIP = path.join(ROOT, 'santa-picasso-offline.zip');

const info = JSON.parse(fs.readFileSync(path.join(DIST, 'build-info.json'), 'utf8')); // fails when dist/ is missing
if (info.version.endsWith('-dev')) throw new Error('dist/ is a dev build; run "npm run build" first');

const fb = JSON.parse(fs.readFileSync(path.join(ROOT, 'firebase.json'), 'utf8'));
fb.hosting.public = 'site';

fs.rmSync(STAGE, { recursive: true, force: true });
fs.mkdirSync(STAGE, { recursive: true });
fs.cpSync(DIST, path.join(STAGE, 'site'), { recursive: true });
fs.writeFileSync(path.join(STAGE, 'firebase.json'), JSON.stringify(fb, null, 2) + '\n');
fs.copyFileSync(path.join(ROOT, '.firebaserc'), path.join(STAGE, '.firebaserc'));
fs.copyFileSync(path.join(ROOT, 'database.rules.json'), path.join(STAGE, 'database.rules.json'));
fs.copyFileSync(path.join(DIST, 'build-info.json'), path.join(STAGE, 'build-info.json'));
// Custom pictures live in the game folder on the laptop; the start script links site/assets/custom there.
fs.rmSync(path.join(STAGE, 'site', 'assets', 'custom'), { recursive: true, force: true });

fs.rmSync(ZIP, { force: true });
execFileSync('zip', ['-qr', ZIP, '.'], { cwd: STAGE, stdio: 'inherit' });
fs.rmSync(STAGE, { recursive: true, force: true });
console.log(`Packed ${path.basename(ZIP)} (${info.version}, ${(fs.statSync(ZIP).size / 1e6).toFixed(1)} MB)`);
