// npm run dev (specs/018-typescript-build): dev build of the sources into dist/, rebuilt on every change
// (the page reloads by itself), served by the Firebase emulators on http://localhost:5000 (database on 9000).
// Needs Node 20+ and Java 21+, like start-local. Stop with Ctrl+C.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const win = process.platform === 'win32';
const run = (cmd, args) => spawn(cmd, args, { cwd: ROOT, stdio: 'inherit', shell: win });

const builder = run(process.execPath, ['scripts/build.mjs', '--watch']);
const emuArgs = ['--yes', 'firebase-tools@15', 'emulators:start', '--project', 'santa-picasso', '--only', 'database,hosting',
  '--export-on-exit', './emulator-data'];
if (fs.existsSync(path.join(ROOT, 'emulator-data'))) emuArgs.push('--import', './emulator-data');
const emu = run('npx', emuArgs);
const stop = () => { builder.kill(); emu.kill('SIGINT'); };
process.on('SIGINT', stop);
emu.on('exit', code => { builder.kill(); process.exit(code ?? 0); });
