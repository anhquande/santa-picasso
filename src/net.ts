/* Lớp đồng bộ dữ liệu phòng chơi.
   - Có FIREBASE_CONFIG  => Firebase Realtime Database (chơi qua mạng, nhiều thiết bị).
       + trang mở từ tên miền thật        => Firebase thật (online)
       + trang mở từ localhost / IP nội bộ => Firebase Emulator trên laptop (offline, WLAN)
       + ép chế độ bằng ?mode=online hoặc ?mode=emulator
   - Không có            => localStorage (thử nghiệm nhiều tab trên cùng trình duyệt). */
import { type SavedGame, type Team } from './game/album/saved-games';
import { type IdeaPatch, type IdeasNet } from './feedback/ideas';
import { EMULATOR, FIREBASE_CONFIG } from './config';

const FB_VERSION = '13.4.0'; // bản SDK đã chép vào js/vendor/ (chạy được khi không có internet)
const splitPath = (p: string): string[] => (p || '').split('/').filter(Boolean);

/* ---------- Chọn chế độ online / emulator ---------- */
const EMU = Object.assign({ port: 9000, lanHost: '' }, EMULATOR);
const isLoopback = (h: string) => h === 'localhost' || h === '[::1]' || /^127\./.test(h);
const isPrivateHost = (h: string) =>
  isLoopback(h) ||
  /^10\./.test(h) ||
  /^192\.168\./.test(h) ||
  /^172\.(1[6-9]|2\d|3[01])\./.test(h) ||
  /\.local$/.test(h) ||
  /^[a-z0-9-]+$/i.test(h); // tên máy không có dấu chấm
// Chế độ ép bằng ?mode=... được nhớ trong tab (các link ?host=, ?room= sau đó không mất)
let forced = new URLSearchParams(location.search).get('mode');
try {
  if (forced === 'emulator' || forced === 'online') sessionStorage.setItem('santaMode', forced);
  else forced = sessionStorage.getItem('santaMode');
} catch (e) {
  forced = null;
}
if (forced !== 'emulator' && forced !== 'online') forced = null;
// ?lan=192.168.x.x (script start-local đưa vào): IP LAN của laptop, ưu tiên hơn EMULATOR.lanHost
try {
  const lan = new URLSearchParams(location.search).get('lan');
  if (lan && /^[a-z0-9.-]+$/i.test(lan)) sessionStorage.setItem('santaLan', lan);
  EMU.lanHost = sessionStorage.getItem('santaLan') || EMU.lanHost;
} catch (e) {}
const fbMode = forced || (location.hostname && isPrivateHost(location.hostname) ? 'emulator' : 'online');
// Máy C mở bằng localhost thì máy khác không vào được "localhost": đổi sang IP LAN của laptop
function shareBase() {
  const u = new URL(location.href);
  u.search = '';
  u.hash = '';
  if (fbMode === 'emulator' && isLoopback(u.hostname) && EMU.lanHost) u.hostname = EMU.lanHost;
  return u.href;
}

function loadScript(src: string) {
  return new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = ok;
    s.onerror = () => fail(new Error('Không tải được ' + src));
    document.head.appendChild(s);
  });
}

export type Stats = Record<string, { likes?: number; plays?: number }>;
export type Feedback = { k: string; t?: number; text?: string; stars?: number };
// A room in the list of the admin page; null for every part that is missing or could not be read
export type ListedRoom = { code: string } & { [Part in keyof RoomParts]?: RoomParts[Part] | null };
type RoomParts = {
  created: number;
  seen: number;
  phase: string;
  round: number;
  totalRounds: number;
  teamCount: number;
  teams: Record<string, Team & { online?: boolean }>;
  players: Record<string, { online?: boolean }>;
  host: { online?: boolean };
  hist: Record<string, SavedGame>;
  keep: boolean;
  closed: unknown;
  ref: string;
};

const ROOM_PARTS: Record<keyof RoomParts, string> = {
  created: 'created',
  seen: 'seen',
  phase: 'game/phase',
  round: 'game/round',
  totalRounds: 'game/totalRounds',
  teamCount: 'game/teamCount',
  teams: 'teams',
  players: 'players',
  host: 'host',
  hist: 'historyIdx', // short forms of the saved games, without pictures
  keep: 'keep',
  closed: 'closed',
  ref: 'ref',
};

// The Firebase SDK comes from js/vendor/ without types, and a room in localStorage is free-form JSON. Whoever reads
// a path says with get<T>() and on<T>() what is there.
type Database = any;
type Tree = any;
type Snapshot = { val(): any };
type Held = { id: string; host?: boolean; at?: number }; // who has a right, see claim()
type Subscription = { room: string; parts: string[]; cb: (value: any) => void; last?: string };

/* ---------- Firebase ---------- */
class FirebaseNet {
  readonly mode = 'firebase';
  offset = 0; // ms between the clocks of the server and of this device
  constructor(
    readonly db: Database,
    readonly emu: { host: string; port: number } | null,
  ) {
    db.ref('.info/serverTimeOffset').on('value', (s: Snapshot) => {
      this.offset = s.val() || 0;
    });
  }
  static async create(cfg: object) {
    // SDK chép sẵn trong repo; nếu thiếu (vd. bản cũ) và đang online thì lấy từ CDN
    const local = 'js/vendor/',
      cdn = `https://www.gstatic.com/firebasejs/${FB_VERSION}/`;
    for (const f of ['firebase-app-compat.js', 'firebase-database-compat.js']) {
      try {
        await loadScript(local + f);
      } catch (e) {
        if (fbMode === 'emulator') throw e;
        await loadScript(cdn + f);
      }
    }
    if (!firebase.apps.length) firebase.initializeApp(cfg);
    const db = firebase.database();
    let emu = null;
    if (fbMode === 'emulator') {
      // máy nào mở trang từ laptop thì nối Emulator trên chính laptop đó (cùng host, cổng 9000)
      emu = { host: location.hostname.replace(/^\[|\]$/g, ''), port: Number(EMU.port) || 9000 };
      db.useEmulator(emu.host, emu.port);
    }
    return new FirebaseNet(db, emu);
  }
  ref(room: string, path: string) {
    return this.db.ref(['rooms', room, ...splitPath(path)].join('/'));
  }
  // Any path of the database (pictures of the host)
  async read(path: string) {
    return (await this.db.ref(path).get()).val();
  }
  now() {
    return Date.now() + this.offset;
  }
  async get<T = unknown>(room: string, path: string): Promise<T | null> {
    return (await this.ref(room, path).get()).val();
  }
  set(room: string, path: string, v: unknown): Promise<void> {
    return this.ref(room, path).set(v);
  }
  update(room: string, path: string, v: object): Promise<void> {
    return this.ref(room, path).update(v);
  }
  on<T = unknown>(room: string, path: string, cb: (value: T | null) => void): () => void {
    const r = this.ref(room, path);
    const h = (s: Snapshot) => cb(s.val());
    r.on('value', h);
    return () => r.off('value', h);
  }
  // Danh sách phòng: dùng REST "shallow" để chỉ lấy mã phòng (không tải bản vẽ), rồi đọc vài mục nhỏ của từng phòng
  async listRooms(): Promise<ListedRoom[]> {
    const dbUrl = String(this.db.app.options.databaseURL).replace(/\/$/, '');
    const url = this.emu // Emulator: REST qua http://host:9000, chọn database bằng ?ns=
      ? `http://${location.hostname}:${this.emu.port}/rooms.json?shallow=true&ns=${new URL(dbUrl).hostname.split('.')[0]}`
      : dbUrl + '/rooms.json?shallow=true';
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const codes = Object.keys((await res.json()) || {});
    return Promise.all(
      codes.map(async (code) => {
        const parts = await Promise.all(
          Object.entries(ROOM_PARTS).map(async ([part, path]) => [part, await this.get(code, path).catch(() => null)]),
        );
        return { code, ...Object.fromEntries(parts) };
      }),
    );
  }
  removeRoom(room: string): Promise<unknown> {
    return this.ref(room, '').remove();
  }
  // Góp ý (beta): feedback/<key>, không gắn với phòng nào
  addFeedback(v: object): Promise<unknown> {
    return this.db.ref('feedback').push(v);
  }
  async listFeedback(): Promise<Feedback[]> {
    const v = (await this.db.ref('feedback').orderByChild('t').limitToLast(200).get()).val() || {};
    return Object.entries(v).map(([k, x]) => ({ k, ...(x as Omit<Feedback, 'k'>) }));
  }
  removeFeedback(k: string): Promise<unknown> {
    return this.db.ref('feedback/' + k).remove();
  }
  // Trang góp ý cộng đồng (feedback.html): ideas/<key> = {type, title, body, name?, by, lang, t, status, sAt?, reply?, votes: {<voter>: true}, hist: {<k>: {s, at}}}
  onIdeas(cb: Parameters<IdeasNet['onIdeas']>[0]) {
    const r = this.db.ref('ideas').orderByChild('t').limitToLast(1000),
      h = (s: Snapshot) => cb(s.val() || {});
    r.on('value', h, (e: Error) => cb(null, e));
    return () => r.off('value', h);
  }
  async addIdea(v: object): Promise<string> {
    const r = this.db.ref('ideas').push();
    await r.set({ ...v, t: firebase.database.ServerValue.TIMESTAMP });
    return r.key;
  }
  voteIdea(id: string, voter: string, on: boolean): Promise<void> {
    return this.db.ref(`ideas/${id}/votes/${voter}`).set(on ? true : null);
  }
  // patch: {status, reply}; trạng thái mới thì ghi thêm một dòng lịch sử hist/<key> = {s, at}
  updateIdea(id: string, patch: IdeaPatch): Promise<void> {
    const r = this.db.ref('ideas/' + id),
      up: Record<string, unknown> = {},
      ts = firebase.database.ServerValue.TIMESTAMP;
    if ('reply' in patch) up.reply = patch.reply || null;
    if (patch.status) {
      up.status = patch.status;
      up.sAt = ts;
      up['hist/' + r.child('hist').push().key] = { s: patch.status, at: ts };
    }
    return r.update(up);
  }
  removeIdea(id: string): Promise<void> {
    return this.db.ref('ideas/' + id).remove();
  }
  // Thống kê chung của từng trò (trang chọn trò): stats/<trò> = {likes, plays}
  onStats(cb: (stats: Stats) => void) {
    const r = this.db.ref('stats'),
      h = (s: Snapshot) => cb(s.val() || {});
    r.on('value', h, () => cb({}));
    return () => r.off('value', h);
  }
  bumpStat(game: string, field: string, d: number): Promise<unknown> {
    return this.db
      .ref(`stats/${game}/${field}`)
      .transaction((v: unknown) => Math.max(0, (typeof v === 'number' ? v : 0) + d));
  }
  // Giữ một "quyền" (vd. trọng tài): lấy được khi trống, đang là của mình, quá hạn staleMs, hoặc máy C lấy lại từ người chơi.
  // Trả về true nếu sau giao dịch quyền thuộc về máy này.
  async claim(room: string, path: string, me: { id: string; host?: boolean }, staleMs: number): Promise<boolean> {
    const now = this.now();
    const res = await this.ref(room, path).transaction(
      (v: Held | null) =>
        !v || v.id === me.id || now - (v.at || 0) > staleMs || (!!me.host && !v.host)
          ? { id: me.id, host: !!me.host, at: now }
          : undefined,
      null,
      false,
    );
    const v = res.snapshot && res.snapshot.val();
    return !!(res.committed && v && v.id === me.id);
  }
  onConnection(cb: (online: boolean) => void) {
    this.db.ref('.info/connected').on('value', (s: Snapshot) => cb(!!s.val()));
  }
  // Trả về hàm dừng: huỷ onDisconnect và không tự bật lại (dùng khi máy khác thay chỗ máy này)
  presence(room: string, path: string): () => void {
    const r = this.ref(room, path),
      c = this.db.ref('.info/connected');
    const h = (s: Snapshot) => {
      if (s.val()) {
        r.onDisconnect().set(false);
        r.set(true);
      }
    };
    c.on('value', h);
    return () => {
      c.off('value', h);
      r.onDisconnect().cancel();
    };
  }
}

/* ---------- localStorage (chế độ thử) ---------- */
class LocalNet {
  readonly mode = 'local';
  offset = 0;
  emu = null;
  private subs: Subscription[] = [];
  private ideaSubs: (() => void)[] = [];
  private statSubs: (() => void)[] = [];
  constructor() {
    window.addEventListener('storage', (e) => {
      if (e.key && e.key.startsWith('santaroom:')) this._emit(e.key.slice(10));
    });
  }
  _load(room: string) {
    try {
      return JSON.parse(localStorage.getItem('santaroom:' + room)!) || {};
    } catch (e) {
      return {};
    }
  }
  _save(room: string, tree: Tree) {
    localStorage.setItem('santaroom:' + room, JSON.stringify(tree));
    setTimeout(() => this._emit(room), 0);
  }
  _at(tree: Tree, parts: string[]) {
    let t = tree;
    for (const k of parts) {
      if (t == null || typeof t !== 'object') return null;
      t = t[k];
    }
    return t === undefined ? null : t;
  }
  _put(tree: Tree, parts: string[], v: unknown): Tree {
    if (!parts.length) return v ?? {};
    let t = tree;
    for (let i = 0; i < parts.length - 1; i++) {
      if (typeof t[parts[i]] !== 'object' || t[parts[i]] === null) t[parts[i]] = {};
      t = t[parts[i]];
    }
    const k = parts[parts.length - 1];
    if (v === null || v === undefined) delete t[k];
    else t[k] = v;
    return tree;
  }
  _emit(room: string) {
    const tree = this._load(room);
    for (const s of this.subs)
      if (s.room === room) {
        const v = this._at(tree, s.parts);
        const j = JSON.stringify(v);
        if (j !== s.last) {
          s.last = j;
          s.cb(v === null ? null : JSON.parse(j));
        }
      }
  }
  now() {
    return Date.now();
  }
  async get<T = unknown>(room: string, path: string): Promise<T | null> {
    return this._at(this._load(room), splitPath(path));
  }
  _mutate(room: string, fn: (tree: Tree) => Tree): Promise<void> {
    // khoá giữa các tab để không ghi đè lẫn nhau
    const run = () => {
      this._save(room, fn(this._load(room)));
    };
    return navigator.locks ? navigator.locks.request('santaroom:' + room, run) : Promise.resolve(run());
  }
  set(room: string, path: string, v: unknown): Promise<void> {
    return this._mutate(room, (t: Tree) => this._put(t, splitPath(path), v));
  }
  update(room: string, path: string, obj: object): Promise<void> {
    const base = splitPath(path);
    return this._mutate(room, (t: Tree) => {
      for (const [k, v] of Object.entries(obj)) t = this._put(t, [...base, ...splitPath(k)], v);
      return t;
    });
  }
  on<T = unknown>(room: string, path: string, cb: (value: T | null) => void): () => void {
    const s: Subscription = { room, parts: splitPath(path), cb };
    this.subs.push(s);
    setTimeout(() => this._emit(room), 0);
    return () => {
      this.subs = this.subs.filter((x) => x !== s);
    };
  }
  async listRooms(): Promise<ListedRoom[]> {
    return Object.keys(localStorage)
      .filter((k) => k.startsWith('santaroom:'))
      .map((k) => {
        const code = k.slice(10),
          t = this._load(code),
          g = t.game || {};
        return {
          code,
          created: t.created,
          phase: g.phase,
          round: g.round,
          totalRounds: g.totalRounds,
          teamCount: g.teamCount,
          teams: t.teams,
          host: t.host,
          hist: t.historyIdx,
          keep: t.keep,
          seen: t.seen,
          players: t.players,
          ref: t.ref,
          closed: t.closed,
        };
      });
  }
  _fb() {
    try {
      return JSON.parse(localStorage.getItem('santafeedback')!) || {};
    } catch (e) {
      return {};
    }
  }
  addFeedback(v: object): Promise<unknown> {
    const all = this._fb();
    all[Date.now().toString(36) + Math.random().toString(36).slice(2, 6)] = v;
    localStorage.setItem('santafeedback', JSON.stringify(all));
    return Promise.resolve();
  }
  async listFeedback(): Promise<Feedback[]> {
    return Object.entries(this._fb()).map(([k, x]) => ({ k, ...(x as Omit<Feedback, 'k'>) }));
  }
  removeFeedback(k: string): Promise<unknown> {
    const all = this._fb();
    delete all[k];
    localStorage.setItem('santafeedback', JSON.stringify(all));
    return Promise.resolve();
  }
  _ideas() {
    try {
      return JSON.parse(localStorage.getItem('santaideas')!) || {};
    } catch (e) {
      return {};
    }
  }
  _saveIdeas(all: object) {
    localStorage.setItem('santaideas', JSON.stringify(all));
    this.ideaSubs.forEach((f) => f());
    return Promise.resolve();
  }
  onIdeas(cb: Parameters<IdeasNet['onIdeas']>[0]) {
    const f = () => cb(this._ideas()),
      g = (e: StorageEvent) => {
        if (e.key === 'santaideas') f();
      };
    this.ideaSubs.push(f);
    window.addEventListener('storage', g);
    setTimeout(f, 0);
    return () => {
      this.ideaSubs = this.ideaSubs.filter((x) => x !== f);
      window.removeEventListener('storage', g);
    };
  }
  async addIdea(v: object): Promise<string> {
    const all = this._ideas(),
      k = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    all[k] = { ...v, t: Date.now() };
    await this._saveIdeas(all);
    return k;
  }
  voteIdea(id: string, voter: string, on: boolean): Promise<void> {
    const all = this._ideas(),
      x = all[id];
    if (!x) return Promise.resolve();
    x.votes = x.votes || {};
    if (on) x.votes[voter] = true;
    else delete x.votes[voter];
    return this._saveIdeas(all);
  }
  updateIdea(id: string, patch: IdeaPatch): Promise<void> {
    const all = this._ideas(),
      x = all[id];
    if (!x) return Promise.resolve();
    if ('reply' in patch) {
      if (patch.reply) x.reply = patch.reply;
      else delete x.reply;
    }
    if (patch.status) {
      x.status = patch.status;
      x.sAt = Date.now();
      (x.hist = x.hist || {})[Date.now().toString(36)] = { s: patch.status, at: Date.now() };
    }
    return this._saveIdeas(all);
  }
  removeIdea(id: string): Promise<void> {
    const all = this._ideas();
    delete all[id];
    return this._saveIdeas(all);
  }
  async claim(room: string, path: string, me: { id: string; host?: boolean }, staleMs: number): Promise<boolean> {
    let ok = false;
    const parts = splitPath(path);
    await this._mutate(room, (t: Tree) => {
      const v: Held | null = this._at(t, parts),
        now = Date.now();
      ok = !v || v.id === me.id || now - (v.at || 0) > staleMs || (!!me.host && !v.host);
      return ok ? this._put(t, parts, { id: me.id, host: !!me.host, at: now }) : t;
    });
    return ok;
  }
  onConnection(cb: (online: boolean) => void) {
    const f = () => cb(navigator.onLine !== false);
    window.addEventListener('online', f);
    window.addEventListener('offline', f);
    f();
  }
  _stats() {
    try {
      return JSON.parse(localStorage.getItem('santastats')!) || {};
    } catch (e) {
      return {};
    }
  }
  onStats(cb: (stats: Stats) => void) {
    const f = () => cb(this._stats()),
      g = (e: StorageEvent) => {
        if (e.key === 'santastats') f();
      };
    this.statSubs.push(f);
    window.addEventListener('storage', g);
    setTimeout(f, 0);
    return () => {
      this.statSubs = this.statSubs.filter((x) => x !== f);
      window.removeEventListener('storage', g);
    };
  }
  bumpStat(game: string, field: string, d: number): Promise<unknown> {
    const s = this._stats(),
      o = (s[game] = s[game] || {});
    o[field] = Math.max(0, (o[field] || 0) + d);
    localStorage.setItem('santastats', JSON.stringify(s));
    this.statSubs.forEach((f) => f());
    return Promise.resolve();
  }
  removeRoom(room: string): Promise<unknown> {
    localStorage.removeItem('santaroom:' + room);
    setTimeout(() => this._emit(room), 0);
    return Promise.resolve();
  }
  presence(room: string, path: string): () => void {
    this.set(room, path, true);
    const f = () => this.set(room, path, false);
    window.addEventListener('beforeunload', f);
    return () => window.removeEventListener('beforeunload', f);
  }
}

export type RoomNet = FirebaseNet | LocalNet;

export const Net = {
  async create() {
    return FIREBASE_CONFIG ? FirebaseNet.create(FIREBASE_CONFIG) : new LocalNet();
  },
  fbMode, // 'online' | 'emulator'
  // Link gửi cho máy khác (QR đội, khán giả): đúng địa chỉ LAN và giữ chế độ đã ép
  shareUrl(query: string) {
    return shareBase() + '?' + query + (forced ? '&mode=' + forced : '');
  },
};
