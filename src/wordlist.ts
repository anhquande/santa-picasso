/* Bộ từ riêng cho Activity (Quan): file YAML (hoặc JSON) tải từ một URL http(s) hoặc chọn từ máy.
   Mỗi nút gốc là một từ tiếng Anh; bên trong là từ đó + lời giải thích ở từng ngôn ngữ (en / fr / vi / de).
     snowman:
       level: 1            # 1 = dễ, 2 = vừa (mặc định), 3 = khó: số điểm
       age: 3              # tuỳ chọn: tuổi nhỏ nhất hợp với từ này (3, 6, 9, 12), để chủ phòng lọc thẻ theo tuổi
       topic: Christmas    # tuỳ chọn, gợi ý đầu tiên; có thể ghi theo ngôn ngữ {en: ..., vi: ...}
       en: A man made of snow with a carrot nose      # chuỗi ở en = lời giải thích (từ = tên nút)
       fr: { word: bonhomme de neige, desc: Un personnage fait de neige }
       vi:
         word: người tuyết | ông già tuyết             # "a | b": cách viết khác cũng tính là đúng
         desc: Đắp bằng tuyết, mũi cà rốt
   Có thể bọc trong {name: ..., words: {...}} để đặt tên bộ từ. Không dùng thư viện: chỉ đọc phần YAML hay gặp
   (map, list "- ", chuỗi trong nháy, [a, b], {a: b}, khối | và >, chú thích #). */
(function () {
  const LANGS = ['en', 'fr', 'vi', 'de'];

  // ---------- YAML (tập con) ----------
  function stripComment(s: any) {
    let q = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) {
        if (c === q) q = '';
        continue;
      }
      if ((c === '"' || c === "'") && (i === 0 || /[\s:[{,-]/.test(s[i - 1]))) q = c;
      else if (c === '#' && (i === 0 || /\s/.test(s[i - 1]))) return s.slice(0, i);
    }
    return s;
  }
  // vị trí dấu ":" tách khoá / giá trị (theo sau là khoảng trắng hoặc hết dòng), bỏ qua phần trong nháy
  function findColon(s: any) {
    let q = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) {
        if (c === q) q = '';
        continue;
      }
      if ((c === '"' || c === "'") && i === 0) q = c;
      else if (c === ':' && (i + 1 === s.length || /\s/.test(s[i + 1]))) return i;
    }
    return -1;
  }
  function splitFlow(s: any) {
    const out = [];
    let q = '',
      d = 0,
      cur = '';
    for (const c of s) {
      if (q) {
        cur += c;
        if (c === q) q = '';
        continue;
      }
      if (c === '"' || c === "'") q = c;
      else if (c === '[' || c === '{') d++;
      else if (c === ']' || c === '}') d--;
      else if (c === ',' && !d) {
        out.push(cur.trim());
        cur = '';
        continue;
      }
      cur += c;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  function unkey(k: any) {
    k = k.trim();
    return /^(["']).*\1$/.test(k) ? scalar(k) : k;
  }
  function scalar(v: any): any {
    v = v.trim();
    if (v[0] === '"') {
      try {
        return JSON.parse(v);
      } catch (e) {
        return v.slice(1, -1);
      }
    }
    if (v[0] === "'") return v.slice(1, v.endsWith("'") ? -1 : undefined).replace(/''/g, "'");
    if (v[0] === '[' && v.endsWith(']')) return splitFlow(v.slice(1, -1)).map(scalar);
    if (v[0] === '{' && v.endsWith('}')) {
      const o: any = {};
      for (const p of splitFlow(v.slice(1, -1))) {
        const c = findColon(p);
        if (c < 0) o[unkey(p)] = null;
        else o[unkey(p.slice(0, c))] = scalar(p.slice(c + 1));
      }
      return o;
    }
    if (v === '' || v === '~' || v === 'null') return null;
    if (v === 'true' || v === 'false') return v === 'true';
    if (/^-?\d+(\.\d+)?$/.test(v)) return +v;
    return v;
  }
  function parseYaml(src: any) {
    const L = String(src)
      .replace(/^\uFEFF/, '')
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .map((raw) => {
        const t = stripComment(raw.replace(/\t/g, '  ')).trimEnd();
        return { raw, ind: t.search(/\S/), t: t.trim() };
      });
    let i = 0;
    const err = (m: any) => {
      throw new Error(`line ${i + 1}: ${m}`);
    };
    const skip = () => {
      while (i < L.length && (!L[i].t || L[i].t === '---')) i++;
    };
    const isItem = (t: any) => t === '-' || t.startsWith('- ');
    function node(min: any): any {
      skip();
      if (i >= L.length || L[i].t === '...' || L[i].ind < min) return null;
      return isItem(L[i].t) ? list(L[i].ind) : map(L[i].ind);
    }
    function block(ind: any, style: any) {
      const lines = [];
      while (i < L.length && (!L[i].raw.trim() || L[i].raw.search(/\S/) > ind))
        lines.push(L[i++].raw.replace(/\t/g, '  '));
      while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
      const cut = Math.min(...lines.filter((l) => l.trim()).map((l) => l.search(/\S/)));
      const body = lines.map((l) => l.slice(cut));
      return style[0] === '|' ? body.join('\n') : body.join('\n').replace(/([^\n])\n(?=[^\n])/g, '$1 ');
    }
    function value(v: any, ind: any) {
      if (v === '') {
        skip();
        if (i < L.length && L[i].ind === ind && isItem(L[i].t)) return list(ind); // "key:\n- a" ở cùng thụt lề
        return node(ind + 1);
      }
      if (/^[|>][-+]?$/.test(v)) return block(ind, v);
      return scalar(v);
    }
    function map(ind: any) {
      const o: any = {};
      for (;;) {
        skip();
        if (i >= L.length || L[i].t === '...' || L[i].ind < ind) break;
        const { t } = L[i];
        if (L[i].ind > ind) err('unexpected indentation');
        if (isItem(t)) break;
        const c = findColon(t);
        if (c < 0) err(`expected "key: value", got "${t.slice(0, 40)}"`);
        i++;
        o[unkey(t.slice(0, c))] = value(t.slice(c + 1).trim(), ind);
      }
      return o;
    }
    function list(ind: any): any {
      const a = [];
      for (;;) {
        skip();
        if (i >= L.length || L[i].t === '...' || L[i].ind !== ind || !isItem(L[i].t)) break;
        const rest = L[i].t.slice(1).trim();
        if (!rest) {
          i++;
          a.push(node(ind + 1));
          continue;
        }
        if (findColon(rest) >= 0 && !/^(?:\[|[{"'])/.test(rest)) {
          // "- key: value": một map bắt đầu ngay trên dòng này
          const ni = L[i].raw.replace(/\t/g, '  ').indexOf(rest[0], ind + 1);
          L[i] = { raw: L[i].raw, ind: ni, t: rest };
          a.push(map(ni));
          continue;
        }
        i++;
        a.push(scalar(rest));
      }
      return a;
    }
    const out = node(0);
    skip();
    if (i < L.length && L[i].t !== '...') err('could not read this line');
    return out;
  }
  function parse(text: any) {
    const s = String(text).trim();
    if (/^(?:\[|\{)/.test(s)) {
      try {
        return JSON.parse(s);
      } catch (e) {
        /* YAML dạng flow */
      }
    }
    return parseYaml(text);
  }

  // ---------- YAML -> danh sách từ ----------
  const LANG_ALIAS: any = {
    english: 'en',
    french: 'fr',
    francais: 'fr',
    français: 'fr',
    vietnamese: 'vi',
    'tiếng việt': 'vi',
    german: 'de',
    deutsch: 'de',
  };
  const lk = (k: any) => {
    k = String(k).trim().toLowerCase();
    k = LANG_ALIAS[k] || k.slice(0, 2);
    return LANGS.includes(k) ? k : null;
  };
  const clip = (s: any, n: any) =>
    String(s == null ? '' : s)
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, n);
  const words = (v: any) =>
    (Array.isArray(v) ? v : String(v == null ? '' : v).split('|')).map((x) => clip(x, 60)).filter(Boolean);
  const pick = (o: any, keys: any) => {
    for (const k of keys) if (o[k] != null && o[k] !== '') return o[k];
    return null;
  };
  // nhóm tuổi (Quan): 4 = 4–6, 7 = 7–9, 10 = 10–12, 13 = 13–15, 16 = 16+. Một số tuổi thuộc nhóm chứa nó (6 -> 4, 8 -> 7, dưới 4 -> 4).
  // age(v) = {a, b?}: a = nhóm nhỏ nhất hợp với từ; b = nhóm lớn nhất (chỉ khi ghi khoảng "4-9"). "7", "7+", "7 tuổi" = từ nhóm 7–9 trở lên.
  const AGES = [4, 7, 10, 13, 16];
  const grp = (n: any) => AGES.filter((a) => a <= n).pop() || AGES[0];
  function age(v: any) {
    const m = /(\d+)(?:\s*[-–—]\s*(\d+))?/.exec(String(v == null ? '' : v));
    const n = m ? parseInt(m[1], 10) : 0;
    if (!(n > 0)) return null;
    const r: any = { a: grp(n) },
      x = m![2] ? parseInt(m![2], 10) : 0;
    if (x >= n && grp(x) < AGES[AGES.length - 1]) r.b = grp(x);
    return r;
  }
  function entry(key: any, v: any) {
    if (v == null || typeof v !== 'object' || Array.isArray(v)) v = { en: v };
    // Định dạng chuẩn (Quan): mỗi ngôn ngữ một nút giống hệt nhau, en / de / fr / vi: {word, desc, topic}.
    // Vẫn đọc định dạng cũ: topic chung ở ngoài, en: chuỗi = lời giải thích, ngôn ngữ khác: chuỗi = từ.
    const w: any = {},
      d: any = {},
      lc: any = {};
    for (const [k, val] of Object.entries(v)) {
      const l = lk(k);
      if (!l || val == null) continue;
      let ws: any = [],
        ds = '';
      if (typeof val === 'object' && !Array.isArray(val)) {
        ws = [
          ...words(pick(val, ['word', 'words', 'w', 'name'])),
          ...words(pick(val, ['alt', 'alts', 'also', 'synonyms']) || []),
        ];
        ds = pick(val, ['desc', 'description', 'explanation', 'explain', 'meaning', 'definition', 'hint', 'clue', 'd']);
        const tp = pick(val, ['topic', 'category', 'cat', 'theme']);
        if (tp != null && typeof tp !== 'object' && clip(tp, 40)) lc[l] = clip(tp, 40);
      } else if (l === 'en' && key != null)
        ds = val as string; // cũ: en: chuỗi = lời giải thích (từ tiếng Anh là tên nút)
      else ws = words(val); // cũ: ngôn ngữ khác: chuỗi = từ
      if (l === 'en' && key != null && !ws.length) ws = words(key); // en không có word: tên nút là từ tiếng Anh
      ws = [...new Set(ws)];
      if (ws.length) w[l] = ws.join('|');
      if (ds != null && clip(ds, 240)) d[l] = clip(ds, 240);
    }
    if (!w.en && key != null && words(key).length) w.en = words(key).join('|');
    if (!Object.keys(w).length) return null;
    const lv = parseInt(pick(v, ['level', 'points', 'pts', 'p', 'difficulty']), 10);
    const e: any = { p: lv >= 1 && lv <= 3 ? lv : 2, w };
    if (Object.keys(d).length) e.d = d;
    const ag: any = age(pick(v, ['age', 'ages', 'minAge', 'min_age']));
    if (ag) {
      e.a = ag.a;
      if (ag.b) e.b = ag.b;
    }
    let cat = pick(v, ['topic', 'category', 'cat', 'theme']);
    if (cat && typeof cat === 'object') {
      const c: any = {};
      for (const [k, x] of Object.entries(cat)) {
        const l = lk(k);
        if (l && clip(x, 40)) c[l] = clip(x, 40);
      }
      cat = Object.keys(c).length ? c : null;
    } else cat = cat != null ? clip(cat, 40) || null : null;
    if (Object.keys(lc).length) cat = { ...(cat && typeof cat === 'object' ? cat : cat ? { en: cat } : {}), ...lc };
    if (cat) e.cat = cat;
    return e;
  }
  const META = ['name', 'title', 'words', 'lang', 'description', 'author', 'version'];
  function toDeck(doc: any) {
    let name = '',
      src = doc;
    if (doc && typeof doc === 'object' && !Array.isArray(doc) && doc.words && typeof doc.words === 'object') {
      name = clip(doc.name || doc.title || '', 60);
      src = doc.words;
    }
    const list = Array.isArray(src)
      ? src.map((v) => [null, v])
      : src && typeof src === 'object'
        ? Object.entries(src).filter(
            ([k]) => !(src === doc && META.includes(k) && (doc[k] == null || typeof doc[k] !== 'object')),
          )
        : [];
    const out = [],
      seen = new Set();
    for (const [k, v] of list) {
      const e = entry(k, v);
      if (!e) continue;
      const id = ((e.w as any).en || Object.values(e.w)[0]).split('|')[0].toLowerCase();
      if (seen.has(id)) continue;
      seen.add(id);
      out.push(e);
      if (out.length >= 2000) break;
    }
    return { name, words: out };
  }

  // github.com/.../blob/... -> raw.githubusercontent.com, gist -> /raw; đường dẫn tương đối tính theo trang này
  function rawUrl(u: any) {
    u = String(u || '').trim();
    if (!u) return '';
    let m = u.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/(?:blob|raw)\/(.+)$/);
    if (m) return `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}`;
    m = u.match(/^https?:\/\/gist\.github\.com\/([^/]+\/)?([0-9a-f]+)\/?$/i);
    if (m) return `https://gist.githubusercontent.com/${m[1] || ''}${m[2]}/raw`;
    try {
      return new URL(u, location.href).href;
    } catch (e) {
      return u;
    }
  }
  function fromText(text: any, fallbackName: any) {
    const deck = toDeck(parse(text));
    if (!deck.words.length) throw new Error('no words found');
    if (!deck.name) deck.name = clip(fallbackName || '', 60);
    return deck;
  }
  async function load(url: any) {
    const u = rawUrl(url);
    if (!/^https?:/i.test(u)) throw new Error('not an http(s) URL');
    let r;
    try {
      r = await fetch(u, { cache: 'no-store' });
    } catch (e) {
      const x: any = new Error('network');
      x.code = 'net';
      throw x;
    }
    if (!r.ok) {
      const x: any = new Error('HTTP ' + r.status);
      x.code = 'http';
      throw x;
    }
    const text = await r.text();
    if (text.length > 2e6) throw new Error('file too big');
    const deck: any = fromText(
      text,
      decodeURIComponent(u.split(/[?#]/)[0].split('/').pop() || '').replace(/\.(ya?ml|json|txt)$/i, ''),
    );
    deck.url = url.trim();
    return deck;
  }

  window.WordList = { parse, parseYaml, toDeck, fromText, load, rawUrl, LANGS, AGES, age, grp };
})();
