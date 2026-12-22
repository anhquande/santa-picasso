// The map of Activity: a snowy field with a winding road from the start (bottom left) up to the castle. The map is
// drawn once per game; after that only the pawns move, one stone at a time. React does not touch what is inside.
import { type ActivityLive } from './game';
import { isBlk } from '../session/blocked';
import { chAv, chColor, chName, hostTagT } from '../rules/people';

type Point = [number, number];

const WIDTH = 600;
const HEIGHT = 660;
const CASTLE: Point = [300, 186]; // here the winners stand at the end
const FIRST_STEP = 700; // ms until a pawn starts to walk
const NEXT_STEP = 450;

// Bézier curves
const ROAD: [Point, Point, Point, Point][] = [
  [
    [70, 612],
    [220, 582],
    [370, 642],
    [520, 612],
  ],
  [
    [520, 612],
    [604, 612],
    [604, 487],
    [520, 487],
  ],
  [
    [520, 487],
    [370, 457],
    [220, 517],
    [80, 487],
  ],
  [
    [80, 487],
    [-4, 487],
    [-4, 362],
    [80, 362],
  ],
  [
    [80, 362],
    [220, 332],
    [370, 392],
    [520, 362],
  ],
  [
    [520, 362],
    [604, 362],
    [604, 237],
    [520, 237],
  ],
  [
    [520, 237],
    [420, 227],
    [300, 262],
    [300, 182],
  ],
];
const ROAD_PATH = `M70 612${ROAD.map(
  (curve) =>
    ` C${curve
      .slice(1)
      .map((point) => point.join(' '))
      .join(' ')}`,
).join('')}`;
// x, y, size
const TREES = [
  [150, 552, 0.8],
  [440, 550, 0.9],
  [520, 556, 0.6],
  [180, 428, 0.7],
  [430, 425, 0.8],
  [130, 300, 0.8],
  [250, 298, 0.6],
  [460, 296, 0.9],
  [60, 250, 0.8],
  [120, 214, 0.6],
  [470, 210, 0.7],
  [560, 250, 0.7],
  [40, 150, 0.9],
  [120, 120, 0.7],
  [480, 120, 0.7],
  [560, 140, 0.9],
  [70, 60, 0.7],
  [530, 50, 0.8],
];

// Points with the same distance along the road, from the start to the goal
function stones(goal: number) {
  const samples: [number, number, number][] = []; // x, y, length of the road so far
  let length = 0;
  for (const [a, b, c, d] of ROAD)
    for (let i = samples.length ? 1 : 0; i <= 60; i++) {
      const t = i / 60;
      const u = 1 - t;
      const at = (k: 0 | 1) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
      const last = samples[samples.length - 1];
      const [x, y] = [at(0), at(1)];
      if (last) length += Math.hypot(x - last[0], y - last[1]);
      samples.push([x, y, length]);
    }
  let j = 0;
  const points = Array.from({ length: goal + 1 }, (_, i): Point => {
    const wanted = (length * i) / goal;
    while (j < samples.length - 2 && samples[j + 1][2] < wanted) j++;
    const [from, to] = [samples[j], samples[j + 1]];
    const part = to[2] > from[2] ? (wanted - from[2]) / (to[2] - from[2]) : 0;
    return [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part];
  });
  return { points, distance: length / goal };
}

const tree = ([x, y, size]: number[]) =>
  `<g transform="translate(${x} ${y}) scale(${size})"><rect x="-4" y="6" width="8" height="12" fill="#8a5a2b"/><path d="M0-42 L20-10 L-20-10Z M0-26 L26 10 L-26 10Z" fill="#2f8f5b"/><path d="M0-42 L8-29 L3-31 L0-27 L-3-31 L-8-29Z M-12-8 L-6-14 L0-9 L6-14 L12-8 L6-6 L0-8 L-6-6Z" fill="#fff"/></g>`;

function castle() {
  const st = '#ece8f7';
  const ln = '#8f86b3';
  const roof = '#e5484d';
  const tower = (x: number, w: number, top: number) =>
    `<rect x="${x}" y="${top}" width="${w}" height="${182 - top}" fill="${st}" stroke="${ln}" stroke-width="3"/><path d="M${x - 6} ${top} L${x + w / 2} ${top - 46} L${x + w + 6} ${top}Z" fill="${roof}" stroke="#a82f33" stroke-width="3"/>` +
    `<path d="M${x + w / 2} ${top - 46} L${x + w / 2 - 9} ${top - 32} L${x + w / 2 + 9} ${top - 32}Z" fill="#fff"/><line x1="${x + w / 2}" y1="${top - 46}" x2="${x + w / 2}" y2="${top - 66}" stroke="#555" stroke-width="2.5"/><path d="M${x + w / 2} ${top - 66} l18 5 l-18 5Z" fill="#ffc83d"/>` +
    `<rect x="${x + w / 2 - 6}" y="${top + 16}" width="12" height="18" rx="6" fill="#4b3f72"/>`;
  const cren = (x1: number, x2: number, y: number) => {
    let h = '';
    for (let x = x1; x < x2 - 8; x += 18)
      h += `<rect x="${x}" y="${y - 10}" width="11" height="11" fill="${st}" stroke="${ln}" stroke-width="2.5"/>`;
    return h;
  };
  return (
    `<g class="rmCastle"><ellipse cx="300" cy="184" rx="170" ry="16" fill="rgba(60,60,120,.18)"/>` +
    `<rect x="205" y="104" width="190" height="78" fill="${st}" stroke="${ln}" stroke-width="3"/>${cren(205, 395, 104)}` +
    tower(258, 84, 62) +
    tower(168, 50, 92) +
    tower(382, 50, 92) +
    `<path d="M272 182 L272 146 Q300 118 328 146 L328 182Z" fill="#6b4a2b" stroke="#4a3018" stroke-width="3"/><path d="M300 126 L300 182 M272 160 L328 160" stroke="#4a3018" stroke-width="2"/>` +
    `<text x="300" y="104" text-anchor="middle" font-size="26">⭐</text></g>`
  );
}

function mapSvg({ points, distance }: ReturnType<typeof stones>, goal: number) {
  const radius = Math.max(9, Math.min(22, distance * 0.36));
  const numbered = distance >= 34; // else only every fifth stone has a number
  const stone = ([x, y]: Point, i: number) => {
    const at = `cx="${x.toFixed(1)}" cy="${y.toFixed(1)}"`;
    const halo = `<circle id="rmh${i}" class="rmHalo" ${at} r="${(radius * 1.9).toFixed(1)}"/>`;
    if (i === goal) return halo;
    const label = i === 0 ? '🚩' : numbered || i % 5 === 0 ? String(i) : '';
    return (
      halo +
      `<circle class="rmStone ${i === 0 ? 'start' : i % 5 === 0 ? 'five' : ''}" ${at} r="${(i ? radius : radius * 1.25).toFixed(1)}"/>` +
      (label &&
        `<text class="rmNum" x="${x.toFixed(1)}" y="${(y + radius * 0.38).toFixed(1)}" font-size="${(radius * (i ? 1.05 : 1.3)).toFixed(1)}" text-anchor="middle">${label}</text>`)
    );
  };
  return (
    `<svg class="rmSvg" viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">` +
    `<defs><linearGradient id="rmSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaf4ff"/><stop offset="1" stop-color="#d4ecf7"/></linearGradient></defs>` +
    `<rect width="${WIDTH}" height="${HEIGHT}" rx="22" fill="url(#rmSky)"/>` +
    `<ellipse cx="90" cy="210" rx="120" ry="60" fill="#cfe8d8"/><ellipse cx="540" cy="190" rx="110" ry="55" fill="#cfe8d8"/><ellipse cx="300" cy="660" rx="300" ry="40" fill="#cfe8d8"/>` +
    `<ellipse cx="300" cy="425" rx="70" ry="22" fill="#bfe1fb" stroke="#9bcbef" stroke-width="3"/>` +
    TREES.map(tree).join('') +
    `<text x="350" y="300" font-size="30" text-anchor="middle">⛄</text><text x="320" y="560" font-size="24" text-anchor="middle">🎁</text>` +
    castle() +
    `<path d="${ROAD_PATH}" fill="none" stroke="#9a6634" stroke-width="52" stroke-linecap="round"/><path d="${ROAD_PATH}" fill="none" stroke="#e7b77f" stroke-width="42" stroke-linecap="round"/>` +
    `<path d="${ROAD_PATH}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3" stroke-dasharray="10 12"/>` +
    points.map(stone).join('') +
    '</svg>'
  );
}

// The pawns go on from where this device last saw them, also when the map was away during a turn.
const seen = { gameId: '', shown: {} as Record<string, number> };

export type Walk = { shown: Record<string, number>; walking: Set<string> }; // where the pawns are seen now

type Options = { onWalk: (walk: Walk) => void; beep: (frequency: number, seconds: number) => void };

export class RoadMap {
  private game: ActivityLive = {};
  private drawn = ''; // the game and its players
  private points: Point[] = [];
  private pawnSize = 0; // in units of the map
  private pawns: HTMLElement[] = [];
  private places = new Map<string, number | 'castle'>();
  private hopping = new Set<string>();
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private stepTimer: ReturnType<typeof setTimeout> | undefined;
  private calm = matchMedia('(prefers-reduced-motion: reduce)');

  constructor(
    private box: HTMLElement,
    private options: Options,
  ) {}

  update(game: ActivityLive) {
    this.game = game;
    const { ring = [], gameId = '', goal = 15 } = game;
    const drawn = [gameId, goal, ...ring.map((id) => `${id} ${chAv(game, id)}${chName(game, id)}`)].join('|');
    if (drawn !== this.drawn) {
      this.drawn = drawn;
      this.draw();
    }
    this.walk();
    this.place();
  }

  dispose() {
    clearTimeout(this.stepTimer);
    this.timers.forEach(clearTimeout);
  }

  private later(action: () => void, ms: number) {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      action();
    }, ms);
    this.timers.add(timer);
  }

  private draw() {
    const { goal = 15, ring = [] } = this.game;
    const road = stones(goal);
    const share = Math.max(7.5, Math.min(11.5, (road.distance / WIDTH) * 100 * 0.85)); // of the width of the map
    this.points = road.points;
    this.pawnSize = (share * WIDTH) / 100;
    this.places.clear();
    this.box.innerHTML = mapSvg(road, goal);
    this.box.style.setProperty('--pw', `${share.toFixed(2)}cqw`);
    this.pawns = ring.map((id) => {
      const pawn = document.createElement('div');
      pawn.className = 'rmPawn';
      pawn.style.setProperty('--pc', chColor(this.game, id));
      pawn.innerHTML =
        '<div class="rmBody"><div class="rmCrown">👑</div><div class="rmAv"></div><div class="rmName"></div><div class="rmTip"></div></div>';
      pawn.querySelector('.rmAv')!.textContent = chAv(this.game, id);
      pawn.querySelector('.rmName')!.textContent = chName(this.game, id);
      this.box.append(pawn);
      return pawn;
    });
  }

  // The pawns go one stone at a time to their real place, forwards or backwards. A map that has just been opened
  // shows the real places at once.
  private walk() {
    const { ring = [], pos = {}, gameId = '' } = this.game;
    if (seen.gameId !== gameId) {
      seen.gameId = gameId;
      seen.shown = { ...pos };
      this.hopping = new Set();
      clearTimeout(this.stepTimer);
      this.stepTimer = undefined;
    }
    const { shown } = seen;
    for (const id of ring) shown[id] ??= pos[id] || 0;
    const away = ring.some((id) => shown[id] !== (pos[id] || 0));
    if (this.stepTimer !== undefined || (!this.hopping.size && !away)) return;
    this.stepTimer = setTimeout(() => this.step(), this.hopping.size ? NEXT_STEP : FIRST_STEP);
  }

  private step() {
    this.stepTimer = undefined;
    const { ring = [], pos = {} } = this.game;
    const { shown } = seen;
    this.hopping = new Set();
    for (const id of ring) {
      const direction = Math.sign((pos[id] || 0) - shown[id]);
      if (!direction) continue;
      shown[id] += direction;
      this.hopping.add(id);
    }
    if (this.hopping.size) this.options.beep(600 + 40 * Math.max(...[...this.hopping].map((id) => shown[id])), 0.06);
    this.walk();
    this.place();
  }

  private place() {
    const { ring = [], pos = {}, goal = 15, phase, champ } = this.game;
    const { shown } = seen;
    const best = Math.max(0, ...ring.map((id) => shown[id] || 0));
    const placeOf = (id: string) =>
      phase === 'final' && champ?.includes(id) && shown[id] >= goal ? 'castle' : Math.min(goal, shown[id] || 0);
    const walking = new Set(ring.filter((id) => shown[id] < (pos[id] || 0) || this.hopping.has(id)));
    ring.forEach((id, index) => {
      const pawn = this.pawns[index];
      const place = placeOf(id);
      // Pawns on the same stone stand side by side.
      const group = ring.filter((other) => placeOf(other) === place);
      const number = group.indexOf(id);
      let [x, y] = place === 'castle' ? CASTLE : this.points[place];
      if (group.length > 1) {
        const gap = Math.min(this.pawnSize * (place === 'castle' ? 1.05 : 0.72), 300 / group.length);
        x += (number - (group.length - 1) / 2) * gap;
        y += number % 2 ? -this.pawnSize * 0.22 : 0;
      }
      x = Math.max(this.pawnSize * 0.6, Math.min(WIDTH - this.pawnSize * 0.6, x));
      const before = this.places.get(id);
      this.places.set(id, place);
      const leads = best > 0 && shown[id] === best;
      pawn.style.transition = before === undefined ? 'none' : '';
      pawn.style.left = `${((x / WIDTH) * 100).toFixed(2)}%`;
      pawn.style.top = `${((y / HEIGHT) * 100).toFixed(2)}%`;
      pawn.style.zIndex = String(Math.round(y) + (leads ? 700 : 0) + (walking.has(id) ? 1400 : 0));
      pawn.classList.toggle('walk', walking.has(id));
      pawn.classList.toggle('lead', leads);
      pawn.classList.toggle('blk', isBlk(id));
      pawn.title = `${chName(this.game, id)}${hostTagT(this.game, id)} · ${shown[id] || 0}/${goal}`;
      const moved = before !== undefined && before !== place;
      if (moved && !this.calm.matches && (this.hopping.has(id) || place === 'castle')) this.hop(pawn, place, goal);
    });
    this.options.onWalk({ shown: { ...shown }, walking });
  }

  private hop(pawn: HTMLElement, place: number | 'castle', goal: number) {
    const home = place === 'castle';
    pawn
      .querySelector('.rmBody')!
      .animate(
        [
          { transform: 'translateY(0) scale(1.05,.9)' },
          { transform: `translateY(${home ? -90 : -40}%) scale(.95,1.08)`, offset: 0.5 },
          { transform: 'translateY(0) scale(1.1,.88)', offset: 0.9 },
          { transform: 'translateY(0)' },
        ],
        { duration: home ? 700 : 430, easing: 'ease-in-out' },
      );
    this.box
      .querySelector(`#rmh${home ? goal : place}`)
      ?.animate([{ opacity: 0.95 }, { opacity: 0 }], { duration: 600, easing: 'ease-out' });
    if (home || place === goal) this.later(() => this.confetti(), home ? 600 : 350);
    if (place !== goal) return;
    this.later(() => this.options.beep(900, 0.2), 380);
    this.later(() => this.options.beep(1200, 0.25), 530);
  }

  private confetti() {
    const colors = ['#ffc83d', '#ff4d6d', '#22c55e', '#2f80ff', '#8b5cf6', '#fff'];
    for (let i = 0; i < 60; i++) {
      const piece = document.createElement('div');
      piece.className = 'rmConf';
      piece.style.background = colors[i % colors.length];
      this.box.append(piece);
      const angle = Math.random() * Math.PI * 2;
      const distance = 80 + Math.random() * 160;
      const end = `translate(${Math.cos(angle) * distance}px,${Math.sin(angle) * distance + 140}px)`;
      piece.animate(
        [
          { transform: 'translate(0,0)', opacity: 1 },
          { transform: `${end} rotate(${720 * Math.random()}deg)`, opacity: 0 },
        ],
        { duration: 1500 + Math.random() * 600, easing: 'cubic-bezier(.2,.7,.4,1)' },
      ).onfinish = () => piece.remove();
    }
  }
}
