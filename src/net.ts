/* Lớp đồng bộ dữ liệu phòng chơi.
   - Có FIREBASE_CONFIG  => Firebase Realtime Database (chơi qua mạng, nhiều thiết bị).
       + trang mở từ tên miền thật        => Firebase thật (online)
       + trang mở từ localhost / IP nội bộ => Firebase Emulator trên laptop (offline, WLAN)
       + ép chế độ bằng ?mode=online hoặc ?mode=emulator
   - Không có            => localStorage (thử nghiệm nhiều tab trên cùng trình duyệt). */
(function () {
  const FB_VERSION = '13.4.0'; // bản SDK đã chép vào js/vendor/ (chạy được khi không có internet)
  const splitPath = (p: any) => (p || '').split('/').filter(Boolean);

  /* ---------- Chọn chế độ online / emulator ---------- */
  const EMU = Object.assign({ port: 9000, lanHost: '' }, window.EMULATOR || {});
  const isLoopback = (h: any) => h === 'localhost' || h === '[::1]' || /^127\./.test(h);
  const isPrivateHost = (h: any) =>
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

  function loadScript(src: any) {
    return new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = ok;
      s.onerror = () => fail(new Error('Không tải được ' + src));
      document.head.appendChild(s);
    });
  }

  /* ---------- Firebase ---------- */
  class FirebaseNet {
    [key: string]: any;
    constructor(db: any, emu: any) {
      this.db = db;
      this.offset = 0;
      this.mode = 'firebase';
      this.emu = emu;
      db.ref('.info/serverTimeOffset').on('value', (s: any) => {
        this.offset = s.val() || 0;
      });
    }
    static async create(cfg: any) {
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
    ref(room: any, path: any) {
      return this.db.ref(['rooms', room, ...splitPath(path)].join('/'));
    }
    now() {
      return Date.now() + this.offset;
    }
    async get(room: any, path: any) {
      return (await this.ref(room, path).get()).val();
    }
    set(room: any, path: any, v: any) {
      return this.ref(room, path).set(v);
    }
    update(room: any, path: any, v: any) {
      return this.ref(room, path).update(v);
    }
    on(room: any, path: any, cb: any) {
      const r = this.ref(room, path);
      const h = (s: any) => cb(s.val());
      r.on('value', h);
      return () => r.off('value', h);
    }
    // Danh sách phòng: dùng REST "shallow" để chỉ lấy mã phòng (không tải bản vẽ), rồi đọc vài mục nhỏ của từng phòng
    async listRooms() {
      const dbUrl = String(this.db.app.options.databaseURL).replace(/\/$/, '');
      const url = this.emu // Emulator: REST qua http://host:9000, chọn database bằng ?ns=
        ? `http://${location.hostname}:${this.emu.port}/rooms.json?shallow=true&ns=${new URL(dbUrl).hostname.split('.')[0]}`
        : dbUrl + '/rooms.json?shallow=true';
      const res = await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const codes = Object.keys((await res.json()) || {});
      return Promise.all(
        codes.map(async (code) => {
          const [created, game, teams, host, teamCount] = await Promise.all(
            ['created', 'game/phase', 'teams', 'host', 'game/teamCount'].map((p) =>
              this.get(code, p).catch(() => null),
            ),
          );
          const [round, totalRounds] = await Promise.all(
            ['game/round', 'game/totalRounds'].map((p) => this.get(code, p).catch(() => null)),
          );
          const [hist, keep, seen, players, ref, closed] = await Promise.all(
            ['historyIdx', 'keep', 'seen', 'players', 'ref', 'closed'].map((p) => this.get(code, p).catch(() => null)),
          ); // historyIdx: tóm tắt các ván đã lưu (nhỏ, không có tranh)
          return {
            code,
            created,
            phase: game,
            round,
            totalRounds,
            teams,
            host,
            teamCount,
            hist,
            keep,
            seen,
            players,
            ref,
            closed,
          };
        }),
      );
    }
    removeRoom(room: any) {
      return this.ref(room, '').remove();
    }
    // Góp ý (beta): feedback/<key>, không gắn với phòng nào
    addFeedback(v: any) {
      return this.db.ref('feedback').push(v);
    }
    async listFeedback() {
      const v = (await this.db.ref('feedback').orderByChild('t').limitToLast(200).get()).val() || {};
      return Object.entries(v).map(([k, x]) => ({ k, ...(x as any) }));
    }
    removeFeedback(k: any) {
      return this.db.ref('feedback/' + k).remove();
    }
    // Trang góp ý cộng đồng (feedback.html): ideas/<key> = {type, title, body, name?, by, lang, t, status, sAt?, reply?, votes: {<voter>: true}, hist: {<k>: {s, at}}}
    onIdeas(cb: any) {
      const r = this.db.ref('ideas').orderByChild('t').limitToLast(1000),
        h = (s: any) => cb(s.val() || {});
      r.on('value', h, (e: any) => cb(null, e));
      return () => r.off('value', h);
    }
    async addIdea(v: any) {
      const r = this.db.ref('ideas').push();
      await r.set({ ...v, t: firebase.database.ServerValue.TIMESTAMP });
      return r.key;
    }
    voteIdea(id: any, voter: any, on: any) {
      return this.db.ref(`ideas/${id}/votes/${voter}`).set(on ? true : null);
    }
    // patch: {status, reply}; trạng thái mới thì ghi thêm một dòng lịch sử hist/<key> = {s, at}
    updateIdea(id: any, patch: any) {
      const r = this.db.ref('ideas/' + id),
        up: any = {},
        ts = firebase.database.ServerValue.TIMESTAMP;
      if ('reply' in patch) up.reply = patch.reply || null;
      if (patch.status) {
        up.status = patch.status;
        up.sAt = ts;
        up['hist/' + r.child('hist').push().key] = { s: patch.status, at: ts };
      }
      return r.update(up);
    }
    removeIdea(id: any) {
      return this.db.ref('ideas/' + id).remove();
    }
    // Thống kê chung của từng trò (trang chọn trò): stats/<trò> = {likes, plays}
    onStats(cb: any) {
      const r = this.db.ref('stats'),
        h = (s: any) => cb(s.val() || {});
      r.on('value', h, () => cb({}));
      return () => r.off('value', h);
    }
    bumpStat(game: any, field: any, d: any) {
      return this.db
        .ref(`stats/${game}/${field}`)
        .transaction((v: any) => Math.max(0, (typeof v === 'number' ? v : 0) + d));
    }
    // Giữ một "quyền" (vd. trọng tài): lấy được khi trống, đang là của mình, quá hạn staleMs, hoặc máy C lấy lại từ người chơi.
    // Trả về true nếu sau giao dịch quyền thuộc về máy này.
    async claim(room: any, path: any, me: any, staleMs: any) {
      const now = this.now();
      const res = await this.ref(room, path).transaction(
        (v: any) =>
          !v || v.id === me.id || now - (v.at || 0) > staleMs || (me.host && !v.host)
            ? { id: me.id, host: !!me.host, at: now }
            : undefined,
        null,
        false,
      );
      const v = res.snapshot && res.snapshot.val();
      return !!(res.committed && v && v.id === me.id);
    }
    onConnection(cb: any) {
      this.db.ref('.info/connected').on('value', (s: any) => cb(!!s.val()));
    }
    // Trả về hàm dừng: huỷ onDisconnect và không tự bật lại (dùng khi máy khác thay chỗ máy này)
    presence(room: any, path: any) {
      const r = this.ref(room, path),
        c = this.db.ref('.info/connected');
      const h = (s: any) => {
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
    [key: string]: any;
    constructor() {
      this.mode = 'local';
      this.subs = [];
      window.addEventListener('storage', (e) => {
        if (e.key && e.key.startsWith('santaroom:')) this._emit(e.key.slice(10));
      });
    }
    _load(room: any) {
      try {
        return JSON.parse(localStorage.getItem('santaroom:' + room)!) || {};
      } catch (e) {
        return {};
      }
    }
    _save(room: any, tree: any) {
      localStorage.setItem('santaroom:' + room, JSON.stringify(tree));
      setTimeout(() => this._emit(room), 0);
    }
    _at(tree: any, parts: any) {
      let t = tree;
      for (const k of parts) {
        if (t == null || typeof t !== 'object') return null;
        t = t[k];
      }
      return t === undefined ? null : t;
    }
    _put(tree: any, parts: any, v: any) {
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
    _emit(room: any) {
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
    async get(room: any, path: any) {
      return this._at(this._load(room), splitPath(path));
    }
    _mutate(room: any, fn: any) {
      // khoá giữa các tab để không ghi đè lẫn nhau
      const run = () => {
        this._save(room, fn(this._load(room)));
      };
      return navigator.locks ? navigator.locks.request('santaroom:' + room, run) : Promise.resolve(run());
    }
    set(room: any, path: any, v: any) {
      return this._mutate(room, (t: any) => this._put(t, splitPath(path), v));
    }
    update(room: any, path: any, obj: any) {
      const base = splitPath(path);
      return this._mutate(room, (t: any) => {
        for (const [k, v] of Object.entries(obj)) t = this._put(t, [...base, ...splitPath(k)], v);
        return t;
      });
    }
    on(room: any, path: any, cb: any) {
      const s = { room, parts: splitPath(path), cb, last: undefined };
      this.subs.push(s);
      setTimeout(() => this._emit(room), 0);
      return () => {
        this.subs = this.subs.filter((x: any) => x !== s);
      };
    }
    async listRooms() {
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
    addFeedback(v: any) {
      const all = this._fb();
      all[Date.now().toString(36) + Math.random().toString(36).slice(2, 6)] = v;
      localStorage.setItem('santafeedback', JSON.stringify(all));
      return Promise.resolve();
    }
    async listFeedback() {
      return Object.entries(this._fb()).map(([k, x]) => ({ k, ...(x as any) }));
    }
    removeFeedback(k: any) {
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
    _saveIdeas(all: any) {
      localStorage.setItem('santaideas', JSON.stringify(all));
      (this.ideaSubs || []).forEach((f: any) => f());
      return Promise.resolve();
    }
    onIdeas(cb: any) {
      const f = () => cb(this._ideas()),
        g = (e: any) => {
          if (e.key === 'santaideas') f();
        };
      (this.ideaSubs = this.ideaSubs || []).push(f);
      window.addEventListener('storage', g);
      setTimeout(f, 0);
      return () => {
        this.ideaSubs = this.ideaSubs.filter((x: any) => x !== f);
        window.removeEventListener('storage', g);
      };
    }
    async addIdea(v: any) {
      const all = this._ideas(),
        k = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      all[k] = { ...v, t: Date.now() };
      await this._saveIdeas(all);
      return k;
    }
    voteIdea(id: any, voter: any, on: any) {
      const all = this._ideas(),
        x = all[id];
      if (!x) return Promise.resolve();
      x.votes = x.votes || {};
      if (on) x.votes[voter] = true;
      else delete x.votes[voter];
      return this._saveIdeas(all);
    }
    updateIdea(id: any, patch: any) {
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
    removeIdea(id: any) {
      const all = this._ideas();
      delete all[id];
      return this._saveIdeas(all);
    }
    async claim(room: any, path: any, me: any, staleMs: any) {
      let ok = false;
      const parts = splitPath(path);
      await this._mutate(room, (t: any) => {
        const v = this._at(t, parts),
          now = Date.now();
        ok = !v || v.id === me.id || now - (v.at || 0) > staleMs || (me.host && !v.host);
        return ok ? this._put(t, parts, { id: me.id, host: !!me.host, at: now }) : t;
      });
      return ok;
    }
    onConnection(cb: any) {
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
    onStats(cb: any) {
      const f = () => cb(this._stats()),
        g = (e: any) => {
          if (e.key === 'santastats') f();
        };
      (this.statSubs = this.statSubs || []).push(f);
      window.addEventListener('storage', g);
      setTimeout(f, 0);
      return () => {
        this.statSubs = this.statSubs.filter((x: any) => x !== f);
        window.removeEventListener('storage', g);
      };
    }
    bumpStat(game: any, field: any, d: any) {
      const s = this._stats(),
        o = (s[game] = s[game] || {});
      o[field] = Math.max(0, (o[field] || 0) + d);
      localStorage.setItem('santastats', JSON.stringify(s));
      (this.statSubs || []).forEach((f: any) => f());
      return Promise.resolve();
    }
    removeRoom(room: any) {
      localStorage.removeItem('santaroom:' + room);
      setTimeout(() => this._emit(room), 0);
      return Promise.resolve();
    }
    presence(room: any, path: any) {
      this.set(room, path, true);
      const f = () => this.set(room, path, false);
      window.addEventListener('beforeunload', f);
      return () => window.removeEventListener('beforeunload', f);
    }
  }

  window.Net = {
    async create() {
      return window.FIREBASE_CONFIG ? FirebaseNet.create(window.FIREBASE_CONFIG) : new LocalNet();
    },
    fbMode, // 'online' | 'emulator'
    // Link gửi cho máy khác (QR đội, khán giả): đúng địa chỉ LAN và giữ chế độ đã ép
    shareUrl(query: any) {
      return shareBase() + '?' + query + (forced ? '&mode=' + forced : '');
    },
  };
})();
