// npm run record [-- <name>]: plays the walkthroughs of the four games (tests/walkthrough/), films every device and
// joins the films to recordings/<spec>.mp4: the host big, the players next to it, the current step with its spec ids
// below. <name> is part of a file name, for example "activity". Needs ffmpeg on the PATH.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'recordings');
const RAW = path.join(OUT, '.raw');
const win = process.platform === 'win32';
const run = (cmd, args, options = {}) => execFileSync(cmd, args, { cwd: ROOT, stdio: 'inherit', ...options });
const name = process.argv[2] || '';
if (!/^[\w-]*$/.test(name)) {
  console.error('Usage: npm run record [-- <name>]');
  process.exit(1);
}
try {
  run('ffmpeg', ['-version'], { stdio: 'ignore' });
} catch {
  console.error('ffmpeg is missing: install it and add it to the PATH.');
  process.exit(1);
}

// A grid of 3 x 3: the first film takes 2 x 2, the others one each, the caption the rest of the last row.
const [W, H] = [640, 360];
const CELLS = [
  [0, 0],
  [2, 0],
  [2, 1],
  [2, 2],
  [1, 2],
].map(([x, y]) => [x * W, y * H]);

const time = (ms) => {
  const cs = Math.max(0, Math.round(ms / 10));
  const two = (n) => String(n).padStart(2, '0');
  return `${Math.floor(cs / 360000)}:${two(Math.floor(cs / 6000) % 60)}:${two(Math.floor(cs / 100) % 60)}.${two(cs % 100)}`;
};
const safe = (text) => text.replace(/[{}\\]/g, '').replace(/\n/g, ' ');

function captions({ title, films, cues, to }, start) {
  const end = time(to - start);
  const free = W * (films.length > 4 ? 1 : films.length > 3 ? 2 : 3); // width of the caption
  const line = (from, until, style, tags, text) => `Dialogue: 0,${from},${until},${style},,0,0,0,,{${tags}}${text}`;
  const boxes = films.map(({ label }, index) => {
    const [x, y] = CELLS[index];
    return line(time(0), end, 'Label', `\\an7\\pos(${x + 10},${y + 8})`, safe(label));
  });
  const steps = cues.map(({ at, ids, text }, index) => {
    const until = index + 1 < cues.length ? time(cues[index + 1].at - start) : end;
    const head = `{\\fs24\\c&H9AD7FF&}${safe(title)}  ${index + 1}/${cues.length}\\N{\\fs30\\c&H7FE0A0&}${safe(ids)}`;
    return line(time(at - start), until, 'Step', `\\an7\\pos(24,${2 * H + 24})`, `${head}\\N{\\r}${safe(text)}`);
  });
  return `[Script Info]
ScriptType: v4.00+
PlayResX: ${3 * W}
PlayResY: ${3 * H}
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Label,Sans,20,&H00FFFFFF,&H00FFFFFF,&H50000000,&H50000000,1,0,0,0,100,100,0,0,3,5,0,7,0,0,0,1
Style: Step,Sans,${free > W ? 52 : 38},&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,1,0,0,0,100,100,0,0,1,0,0,7,24,${3 * W - free + 24},0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${[...boxes, ...steps].join('\n')}
`;
}

function join(show) {
  const dir = path.join(RAW, show);
  const data = JSON.parse(fs.readFileSync(path.join(dir, 'show.json'), 'utf8'));
  const start = data.films[0].from;
  fs.writeFileSync(path.join(dir, 'captions.ass'), captions(data, start));
  const seconds = ((data.to - start) / 1000).toFixed(2);
  // Every film starts when its device joined, and its last picture stays until the end.
  const films = data.films.map(({ from }, index) => {
    const size = index ? `${W}:${H}` : `${2 * W}:${2 * H}`;
    const late = ((from - start) / 1000).toFixed(3);
    return `[${index}:v]fps=25,scale=${size},setsar=1,setpts=PTS-STARTPTS+${late}/TB[v${index}]`;
  });
  const layers = data.films.map((_, index) => {
    const [x, y] = CELLS[index];
    return `[${index ? `o${index - 1}` : 'bg'}][v${index}]overlay=${x}:${y}:eof_action=repeat[o${index}]`;
  });
  const background = `color=c=0x14213d:s=${3 * W}x${3 * H}:r=25:d=${seconds}[bg]`;
  const text = `[o${data.films.length - 1}]subtitles=captions.ass[out]`;
  const target = path.join(OUT, `${show}.mp4`);
  run(
    'ffmpeg',
    [
      ...['-y', '-loglevel', 'error'],
      ...data.films.flatMap(({ file }) => ['-i', file]),
      ...['-filter_complex', [background, ...films, ...layers, text].join(';')],
      ...['-map', '[out]', '-t', seconds, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24'],
      ...['-pix_fmt', 'yuv420p', '-movflags', '+faststart', target],
    ],
    { cwd: dir }, // short names: the subtitles filter needs escaping for a path of Windows
  );
  console.log(`${path.relative(ROOT, target)}  ${seconds} s, ${(fs.statSync(target).size / 1e6).toFixed(1)} MB`);
}

fs.rmSync(RAW, { recursive: true, force: true });
const test = `npx playwright test tests/walkthrough/${name} --workers 1`;
const env = { ...process.env, RECORD: '1' };
try {
  if (process.env.BASE_URL) run('npx', test.split(' ').slice(1), { env, shell: win });
  else {
    run('npm', ['run', 'build'], { shell: win });
    const emulators = ['--yes', 'firebase-tools@15', 'emulators:exec', '--project', 'santa-picasso'];
    run('npx', [...emulators, '--only', 'database,hosting', win ? `"${test}"` : test], { env, shell: win });
  }
} catch {
  console.error('A walkthrough has failed: it gets no new recording.');
  process.exitCode = 1;
}
if (fs.existsSync(RAW))
  for (const show of fs.readdirSync(RAW)) if (fs.existsSync(path.join(RAW, show, 'show.json'))) join(show);
