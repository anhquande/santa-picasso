// Activity: mỗi lượt một bức vẽ + từ + ai đoán đúng, và vị trí cuối trên bàn cờ
async function archiveAct(room: any, game: any) {
  await new Promise((r) => setTimeout(r, 1500)); // chờ bức vẽ cuối của người vẽ
  const act: any = (await net.get(room, 'act')) || {},
    id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    at: any = net.now();
  const turns: any = {};
  for (const [k, v] of Object.entries(act))
    if (v && (v as any).res)
      turns[k] = {
        ...(v as any).res,
        img: imgSrc((v as any).img) || null,
        voice: (v as any).v ? avList((v as any).v) : null,
      };
  await net.set(room, `history/${id}`, {
    at,
    play: 'activity',
    ring: game.ring,
    names: game.names,
    avs: game.avs || null,
    host: game.host || null,
    goal: game.goal,
    pos: game.pos || {},
    champ: game.champ || null,
    ended: game.ended || null,
    turns,
  });
  await net.set(room, `historyIdx/${id}`, {
    at,
    play: 'activity',
    players: chainN(game),
    rounds: Object.keys(turns).length,
  });
  await pruneHist(room);
  return id;
}
const actTurns = (h: any) =>
  Object.entries(h.turns || {})
    .map(([k, v]) => ({ n: +k.slice(1), ...(v as any) }))
    .sort((a, b) => a.n - b.n);
const dateLoc = () => (({ vi: 'vi-VN', en: 'en-GB', de: 'de-DE', fr: 'fr-FR' }) as any)[I18N.lang] || undefined;
const fmtWhen = (ms: any) =>
  ms ? new Date(ms).toLocaleString(dateLoc(), { dateStyle: 'medium', timeStyle: 'short' }) : '–';
const safeName = (s: any) =>
  String(s)
    .replace(/\p{Extended_Pictographic}|️|‍/gu, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'team';
function dataUrlToBlob(u: any) {
  const [head, b64] = u.split(','),
    mime = (head.match(/data:([^;]+)/) || [])[1] || 'image/png';
  const bin = atob(b64),
    a = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
  return new Blob([a], { type: mime });
}
const extOf = (type: any) =>
  (({ 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' }) as any)[type] || 'png';
const isMobile = () =>
  /iPad|iPhone|iPod|Android/i.test(navigator.userAgent) ||
  (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
// iPad/điện thoại: mở bảng Chia sẻ (có "Lưu hình ảnh"); máy tính: tải file về như bình thường
async function saveBlob(blob: any, name: any) {
  const file = new File([blob], name, { type: blob.type });
  if (isMobile() && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as any).name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 2000);
}
// ZIP tối giản (không nén, chỉ lưu): ảnh đã là WebP/JPEG nên nén thêm cũng không nhỏ hơn
const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
const crc32 = (d: any) => {
  let c = 0xffffffff;
  for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function makeZip(files: any) {
  const parts = [],
    central = [];
  let off = 0;
  const now = new Date(),
    dt =
      ((now.getFullYear() - 1980) << 25) |
      ((now.getMonth() + 1) << 21) |
      (now.getDate() << 16) |
      (now.getHours() << 11) |
      (now.getMinutes() << 5) |
      (now.getSeconds() >> 1);
  for (const f of files) {
    const name = new TextEncoder().encode(f.name),
      crc = crc32(f.data),
      n = f.data.length;
    const lh = new DataView(new ArrayBuffer(30));
    [
      [0, 0x04034b50, 4],
      [4, 20, 2],
      [6, 0x0800, 2],
      [8, 0, 2],
      [10, dt & 0xffff, 2],
      [12, dt >>> 16, 2],
      [14, crc, 4],
      [18, n, 4],
      [22, n, 4],
      [26, name.length, 2],
      [28, 0, 2],
    ].forEach(([o, v, s]) => (s === 4 ? lh.setUint32(o, v, true) : lh.setUint16(o, v, true)));
    const ch = new DataView(new ArrayBuffer(46));
    [
      [0, 0x02014b50, 4],
      [4, 20, 2],
      [6, 20, 2],
      [8, 0x0800, 2],
      [10, 0, 2],
      [12, dt & 0xffff, 2],
      [14, dt >>> 16, 2],
      [16, crc, 4],
      [20, n, 4],
      [24, n, 4],
      [28, name.length, 2],
      [30, 0, 2],
      [32, 0, 2],
      [34, 0, 2],
      [36, 0, 2],
      [38, 0, 4],
      [42, off, 4],
    ].forEach(([o, v, s]) => (s === 4 ? ch.setUint32(o, v, true) : ch.setUint16(o, v, true)));
    parts.push(lh, name, f.data);
    central.push(ch, name);
    off += 30 + name.length + n;
  }
  const size = central.reduce((a, x) => a + x.byteLength, 0),
    end = new DataView(new ArrayBuffer(22));
  [
    [0, 0x06054b50, 4],
    [4, 0, 2],
    [6, 0, 2],
    [8, files.length, 2],
    [10, files.length, 2],
    [12, size, 4],
    [16, off, 4],
    [20, 0, 2],
  ].forEach(([o, v, s]) => (s === 4 ? end.setUint32(o, v, true) : end.setUint16(o, v, true)));
  return new Blob([...parts, ...central, end], { type: 'application/zip' });
}
const loadImg = (src: any) =>
  new Promise((ok, fail) => {
    const im = new Image();
    if (/^https?:/.test(src) && !src.startsWith(location.origin)) im.crossOrigin = 'anonymous';
    im.onload = () => ok(im);
    im.onerror = () => fail(new Error('img'));
    im.src = src;
  });
// Ảnh hình mẫu để vẽ lên poster: hình có sẵn là SVG (thêm width/height để trình duyệt biết kích thước)
async function modelImg(pose: any) {
  if (typeof pose === 'number') {
    let svg = Santa.render(pose);
    const vb = (svg.match(/viewBox="([^"]+)"/) || [])[1] || '0 0 800 600',
      [, , w, h] = vb.split(/\s+/).map(Number);
    svg = svg.replace('<svg ', `<svg width="${w}" height="${h}" `);
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    try {
      return await loadImg(url);
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }
  }
  const inf = Santa.info(pose);
  let src = inf && inf.src;
  if (src && src.startsWith('fb:') && Santa.picLoader) {
    const v = await Santa.picLoader(src.slice(3));
    src = v && (v.data || v.url);
  }
  return src ? loadImg(src) : null;
}
function fitDraw(x: any, im: any, bx: any, by: any, bw: any, bh: any) {
  const k = Math.min(bw / im.width, bh / im.height),
    w = im.width * k,
    h = im.height * k;
  x.drawImage(im, bx + (bw - w) / 2, by + (bh - h) / 2, w, h);
}
function roundRect(x: any, X: any, Y: any, W: any, H: any, r: any) {
  x.beginPath();
  x.moveTo(X + r, Y);
  x.arcTo(X + W, Y, X + W, Y + H, r);
  x.arcTo(X + W, Y + H, X, Y + H, r);
  x.arcTo(X, Y + H, X, Y, r);
  x.arcTo(X, Y, X + W, Y, r);
  x.closePath();
}
// Poster của một đội: mỗi lượt một hàng (hình mẫu | tranh của đội), kèm số tiếng vỗ tay
async function buildPoster(room: any, h: any, t: any) {
  const R = h.rounds,
    W = 1600,
    head = 170,
    rowH = 560,
    foot = 150,
    H = head + R * rowH + 30 + foot,
    F = '"Baloo 2", system-ui, sans-serif';
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');
  const g = x!.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#3a7bfd');
  g.addColorStop(1, '#8b5cf6');
  x!.fillStyle = g;
  x!.fillRect(0, 0, W, H);
  x!.fillStyle = '#fff';
  x!.textAlign = 'center';
  x!.font = `800 64px ${F}`;
  x!.fillText(teamName(h.teams, t), W / 2, 80);
  x!.font = `600 32px ${F}`;
  x!.fillText(
    `Santa Picasso · ${room} · ${fmtWhen(h.at)} · ${t_('roundsWon', { n: (h.scores || {})[t] || 0 })}`,
    W / 2,
    132,
  );
  for (let r = 1; r <= R; r++) {
    const it = (h.r || {})['r' + r] || {},
      y = head + (r - 1) * rowH,
      res = it.res || {},
      win = res.winner && res.winner !== 'draw' && res.winner.includes(t);
    x!.fillStyle = '#fff';
    roundRect(x, 40, y, W - 80, rowH - 30, 28);
    x!.fill();
    x!.fillStyle = '#2a2350';
    x!.textAlign = 'left';
    x!.font = `800 34px ${F}`;
    x!.fillText(
      `${t_('round')} ${r}${typeof it.pose === 'number' || it.pose ? ' · ' + Santa.name(it.pose) : ''}`.slice(0, 80),
      70,
      y + 50,
    );
    x!.textAlign = 'right';
    x!.fillText(`${res[t] ? res[t].claps : 0} 👏${win ? '  🏆' : ''}`, W - 70, y + 50);
    const bw = 700,
      bh = 440,
      by = y + 70;
    try {
      const m = await modelImg(it.pose);
      if (m) fitDraw(x, m, 70, by, bw, bh);
    } catch (e) {}
    x!.strokeStyle = '#ffc83d';
    x!.lineWidth = 6;
    x!.strokeRect(W - 70 - bw, by, bw, bh);
    const img = it.img && it.img[t];
    if (img) {
      try {
        fitDraw(x, await loadImg(img), W - 70 - bw, by, bw, bh);
      } catch (e) {}
    } else {
      x!.textAlign = 'center';
      x!.font = `600 30px ${F}`;
      x!.fillText(t_('noImg'), W - 70 - bw / 2, by + bh / 2);
    }
  }
  // Chân poster: link + QR của trang game (ai xem poster cũng biết chơi ở đâu)
  const fy = H - foot;
  drawQr(x, SITE_URL + '?ref=poster', W - 70 - 110, fy + 10, 110);
  x!.fillStyle = '#fff';
  x!.textAlign = 'right';
  x!.font = `800 40px ${F}`;
  x!.fillText('🎨 ' + SITE, W - 70 - 130, fy + 60);
  x!.font = `600 28px ${F}`;
  x!.fillText(t_('wmLine'), W - 70 - 130, fy + 102);
  return new Promise((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error('toBlob'))), 'image/jpeg', 0.9));
}
// File hình mẫu cho .zip: hình có sẵn (SVG) đổi sang PNG để máy nào cũng mở được; ảnh riêng giữ nguyên file gốc
async function modelFile(pose: any) {
  if (pose == null || pose === '') return null;
  if (typeof pose !== 'number') {
    const inf = Santa.info(pose);
    let src = inf && inf.src;
    if (src && src.startsWith('fb:') && Santa.picLoader) {
      const v = await Santa.picLoader(src.slice(3));
      src = v && (v.data || v.url);
    }
    if (!src) return null;
    if (src.startsWith('data:')) return dataUrlToBlob(src);
    try {
      const r = await fetch(src);
      if (r.ok) {
        const b = await r.blob();
        if (/^image\//.test(b.type)) return b;
      }
    } catch (e) {}
  }
  const im: any = await modelImg(pose);
  if (!im) return null;
  const k = typeof pose === 'number' ? 2 : 1,
    c = document.createElement('canvas');
  c.width = im.width * k;
  c.height = im.height * k;
  const x = c.getContext('2d');
  x!.fillStyle = '#fff';
  x!.fillRect(0, 0, c.width, c.height);
  x!.drawImage(im, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}
const extOfAny = (type: any) => (({ 'image/gif': 'gif', 'image/svg+xml': 'svg' }) as any)[type] || extOf(type);
// Tất cả tranh của một ván + hình mẫu từng lượt + kết quả trong một file .zip
const fileDate = (h: any) => new Date(h.at || Date.now()).toISOString().slice(0, 10);
// Tam sao thất bản: mọi tranh, mọi tin thoại và stories.txt (ai tả gì, ai vẽ gì)
async function buildChainZip(room: any, h: any, note: any) {
  const files = [],
    N = chainN(h),
    steps = h.steps || N,
    lines = [`Santa Picasso · ${room} · ${fmtWhen(h.at)} · ${t_('playChain')}`, ''];
  if (note) lines.splice(1, 0, '📝 ' + note);
  for (let i = 0; i < N; i++) {
    const story = (h.chain || {})['s' + i] || {};
    lines.push(t_('stTitle', { i: i + 1, n: N, name: chName(h, h.ring[i]) }));
    for (let s = 0; s < steps; s++) {
      const e = story['e' + s] || {},
        nm = chName(h, e.by || chWho(h, i, s)),
        act = t_(s === 0 ? 'stIdea' : s % 2 ? 'stDrew' : 'stDescribed'),
        base = `story${i + 1}-${s + 1}-${safeName(nm)}`;
      const img = imgSrc(e.img);
      if (img) {
        const b = dataUrlToBlob(img);
        files.push({ name: `${base}.${extOf(b.type)}`, data: new Uint8Array(await b.arrayBuffer()) });
        lines.push(`  ${s + 1}. ${nm} ${act}: 🖼️ ${base}.${extOf(b.type)}`);
        continue;
      }
      const msgs = entMsgs(e);
      if (!msgs.length) {
        lines.push(`  ${s + 1}. ${nm} ${act}: ${t_('stNothing')}`);
        continue;
      }
      let v = 0;
      for (const m of msgs) {
        if (m.voice && /^data:audio\//.test(m.voice)) {
          const b = dataUrlToBlob(m.voice),
            f = `${base}-voice${++v}.${aExt(b.type)}`;
          files.push({ name: f, data: new Uint8Array(await b.arrayBuffer()) });
          lines.push(`  ${s + 1}. ${nm} ${act}: 🔊 ${f}`);
        } else lines.push(`  ${s + 1}. ${nm} ${act}: ${m.text || ''}`);
      }
    }
    lines.push('');
  }
  files.push({ name: 'stories.txt', data: new TextEncoder().encode(lines.join('\r\n')) });
  return { blob: makeZip(files), name: `santa-picasso-${room}-${fileDate(h)}.zip` };
}
const aExt = (t: any) => (/mp4|m4a|aac/.test(t) ? 'm4a' : /ogg/.test(t) ? 'ogg' : /wav/.test(t) ? 'wav' : 'webm');
async function buildActZip(room: any, h: any, note: any) {
  const files = [],
    lines = [`Santa Picasso · ${room} · ${fmtWhen(h.at)} · ${t_('playAct')}`, ''];
  if (note) lines.splice(1, 0, '📝 ' + note);
  for (const x of actTurns(h)) {
    const base = `${String(x.n).padStart(2, '0')}-${safeName(x.word)}-${safeName(chName(h, x.drawer))}`,
      img = imgSrc(x.img);
    if (img) {
      const b = dataUrlToBlob(img);
      files.push({ name: `${base}.${extOf(b.type)}`, data: new Uint8Array(await b.arrayBuffer()) });
    }
    let vi = 0;
    for (const m of x.voice || [])
      if (m && /^data:audio\//.test(m.voice || '')) {
        const b = dataUrlToBlob(m.voice);
        files.push({ name: `${base}-voice${++vi}.${aExt(b.type)}`, data: new Uint8Array(await b.arrayBuffer()) });
      }
    lines.push(
      `${x.n}. ${t_(x.mode === 'voice' ? 'actAlbCapV' : 'actAlbCap', { name: chName(h, x.drawer), word: x.word, n: x.card || x.pts || 0 })} · ${x.winner ? '✅ ' + chName(h, x.winner) + (x.got && x.got.text ? ` “${x.got.text}”${x.got.lang ? ' (' + ((t_('langNames') || {})[x.got.lang] || x.got.lang) + ')' : ''}` : '') : x.cheat ? t_('actCheatTag') : '❌ ' + t_(x.skip ? 'actSkipBtn' : 'actNobody')}${actBonusTag(x)}`,
    );
  }
  lines.push('', [...(h.ring || [])].map((id) => `${chName(h, id)}: ${(h.pos || {})[id] || 0}/${h.goal}`).join(' · '));
  if (h.ended) lines.push(t_('actEnded'));
  files.push({ name: 'results.txt', data: new TextEncoder().encode(lines.join('\r\n')) });
  return { blob: makeZip(files), name: `santa-picasso-${room}-${fileDate(h)}.zip` };
}
async function buildZip(room: any, h: any, note: any) {
  if (h.play === 'chain') return buildChainZip(room, h, note);
  if (h.play === 'activity') return buildActZip(room, h, note);
  const files = [],
    T = ALL_TEAMS.slice(0, h.teamCount || 2),
    lines = [`Santa Picasso · ${room} · ${fmtWhen(h.at)}`, ''];
  if (note) lines.splice(1, 0, '📝 ' + note);
  for (let r = 1; r <= (h.rounds || 0); r++) {
    const it = (h.r || {})['r' + r] || {},
      res = it.res || {};
    lines.push(`${t_('round')} ${r}: ${Santa.name(it.pose)}`);
    try {
      const m: any = await modelFile(it.pose);
      if (m)
        files.push({
          name: `r${r}-0-model-${safeName(Santa.name(it.pose)) || 'picture'}.${extOfAny(m.type)}`,
          data: new Uint8Array(await m.arrayBuffer()),
        });
    } catch (e) {}
    for (const t of T) {
      const img = it.img && it.img[t],
        nm = teamName(h.teams, t);
      lines.push(
        `  ${nm}: ${res[t] ? res[t].claps : 0} 👏${res.winner && res.winner !== 'draw' && res.winner.includes(t) ? ' 🏆' : ''}`,
      );
      if (img) {
        const b = dataUrlToBlob(img);
        files.push({
          name: `r${r}-${t}-${safeName(nm)}.${extOf(b.type)}`,
          data: new Uint8Array(await b.arrayBuffer()),
        });
      }
    }
    lines.push('');
  }
  lines.push(T.map((t) => `${teamName(h.teams, t)}: ${(h.scores || {})[t] || 0} ⭐`).join(' · '));
  files.push({ name: 'results.txt', data: new TextEncoder().encode(lines.join('\r\n')) });
  return { blob: makeZip(files), name: `santa-picasso-${room}-${fileDate(h)}.zip` };
}
// PDF tối giản: mỗi trang là một ảnh JPEG khổ A4 ngang (chữ tiếng Việt, emoji đều vẽ sẵn trên canvas)
function makePdf(jpegs: any) {
  const enc = new TextEncoder(),
    parts: any = [],
    offs: any = [];
  let len = 0;
  const add = (x: any) => {
    const b = typeof x === 'string' ? enc.encode(x) : x;
    parts.push(b);
    len += b.length;
  };
  const obj = (n: any, body: any) => {
    offs[n] = len;
    add(`${n} 0 obj\n`);
    body();
    add('\nendobj\n');
  };
  const W = 842,
    H = 595,
    N = jpegs.length;
  add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1, () => add('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () =>
    add(`<< /Type /Pages /Count ${N} /Kids [${jpegs.map((_: any, i: any) => `${3 + i * 3} 0 R`).join(' ')}] >>`),
  );
  jpegs.forEach((j: any, i: any) => {
    const p = 3 + i * 3,
      c = p + 1,
      im = p + 2,
      cs = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
    obj(p, () =>
      add(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${c} 0 R >>`,
      ),
    );
    obj(c, () => add(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
    obj(im, () => {
      add(
        `<< /Type /XObject /Subtype /Image /Width ${j.w} /Height ${j.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${j.data.length} >>\nstream\n`,
      );
      add(j.data);
      add('\nendstream');
    });
  });
  const xref = len,
    n = 3 + N * 3;
  add(
    `xref\n0 ${n}\n0000000000 65535 f \n` +
      offs
        .slice(1)
        .map((o: any) => String(o).padStart(10, '0') + ' 00000 n \n')
        .join(''),
  );
  add(`trailer\n<< /Size ${n} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
const TEAM_COL: any = { A: '#2f80ff', B: '#ff7a1a', C: '#22c55e', D: '#8b5cf6' };
async function buildPdf(room: any, h: any, note: any) {
  const PW = 1684,
    PH = 1191,
    F = '"Baloo 2", system-ui, sans-serif',
    T = ALL_TEAMS.slice(0, h.teamCount || 2),
    sc = h.scores || {},
    pages: any = [];
  const page = () => {
    const c = document.createElement('canvas');
    c.width = PW;
    c.height = PH;
    const x = c.getContext('2d');
    const g = x!.createLinearGradient(0, 0, 0, PH);
    g.addColorStop(0, '#3a7bfd');
    g.addColorStop(1, '#8b5cf6');
    x!.fillStyle = g;
    x!.fillRect(0, 0, PW, PH);
    return [c, x];
  };
  const fitText = (x: any, s: any, max: any) => {
    while (s.length > 3 && x.measureText(s).width > max) s = s.slice(0, -2);
    return s;
  };
  // chữ to nhất (từ px xuống min) mà vừa chỗ; nếu vẫn dài thì cắt bớt
  const fitFont = (x: any, s: any, max: any, px: any, min: any, w = 800) => {
    for (; px > min; px -= 2) {
      x.font = `${w} ${px}px ${F}`;
      if (x.measureText(s).width <= max) return s;
    }
    return fitText(x, s, max);
  };
  const finish = async (c: any) => {
    const x = c.getContext('2d');
    x.textBaseline = 'alphabetic';
    x.fillStyle = 'rgba(255,255,255,.85)';
    x.textAlign = 'right';
    x.font = `600 24px ${F}`;
    x.fillText('🎨 ' + SITE, PW - 70, PH - 16);
    const b: any = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85));
    pages.push({ w: PW, h: PH, data: new Uint8Array(await b.arrayBuffer()) });
  };
  const val = (t: any) => sc[t] || 0,
    wins = topTeams(T, val),
    MEDAL = ['', '🥇', '🥈', '🥉', '4️⃣'],
    rankOf = (t: any) => 1 + T.filter((y) => val(y) > val(t)).length;
  // Trang bìa: tên phòng, ngày, ghi chú, xếp hạng chung cuộc, bảng số tiếng vỗ tay mỗi lượt
  {
    const [c, x] = page();
    (x as any).fillStyle = '#fff';
    (x as any).textAlign = 'center';
    (x as any).font = `800 96px ${F}`;
    (x as any).fillText('🎅 Santa Picasso 🎨', PW / 2, 140);
    (x as any).font = `600 40px ${F}`;
    (x as any).fillText(
      fitText(
        x,
        h.rounds === 1
          ? `🔑 ${room} · ${fmtWhen(h.at)} · 1 ${I18N.lang === 'de' ? t_('round') : t_('round').toLowerCase()}`
          : t_('albumOpt', { date: `🔑 ${room} · ${fmtWhen(h.at)}`, n: h.rounds || 0 }),
        PW - 160,
      ),
      PW / 2,
      205,
    );
    let y = 250;
    if (note) {
      (x as any).font = `700 38px ${F}`;
      (x as any).fillText(fitText(x, '📝 ' + note, PW - 160), PW / 2, y + 20);
      y += 60;
    }
    (x as any).fillText(
      fitFont(
        x,
        wins.length === 1
          ? t_('champion', { team: teamName(h.teams, wins[0]) })
          : wins.length
            ? t_('champions', { team: wins.map((t: any) => teamName(h.teams, t)).join(' & ') })
            : t_('drawAll'),
        PW - 160,
        44,
        28,
        600,
      ),
      PW / 2,
      y + 60,
    );
    // Bảng: hàng tiêu đề (tên đội), mỗi lượt một hàng, rồi 2 hàng tổng (lượt thắng ⭐, tổng 👏). Khung vừa nội dung, căn giữa
    y += 120;
    const avail = PH - y - 50,
      rows = h.rounds || 0,
      headH = 100,
      sumH = 70,
      pad = 30;
    const rowH = Math.max(34, Math.min(80, (avail - headH - 2 * sumH - 3 * pad) / Math.max(1, rows)));
    const boxH = Math.min(avail, headH + rows * rowH + 2 * sumH + 3 * pad),
      by0 = y + (avail - boxH) / 2;
    (x as any).fillStyle = '#fff';
    roundRect(x, 80, by0, PW - 160, boxH, 30);
    (x as any).fill();
    const sorted = [...T].sort((a, b) => val(b) - val(a) || T.indexOf(a) - T.indexOf(b)),
      labW = 340,
      colW = (PW - 160 - 40 - labW) / T.length;
    const colX = (i: any) => 80 + 20 + labW + i * colW + colW / 2,
      rule = (yy: any) => {
        (x as any).fillStyle = '#e4e0f5';
        (x as any).fillRect(110, yy, PW - 220, 3);
      };
    (x as any).textBaseline = 'middle';
    sorted.forEach((t, i) => {
      (x as any).fillStyle = TEAM_COL[t];
      (x as any).textAlign = 'center';
      (x as any).fillText(
        fitFont(x, `${MEDAL[rankOf(t)]} ${teamName(h.teams, t)}`, colW - 16, 36, 16),
        colX(i),
        by0 + headH / 2 + 10,
      );
    });
    let ry = by0 + headH + pad / 2;
    rule(ry - 8);
    const fs = Math.round(Math.min(34, rowH * 0.6));
    for (let r = 1; r <= rows; r++) {
      const it = (h.r || {})['r' + r] || {},
        res = it.res || {},
        cy = ry + rowH / 2;
      (x as any).font = `600 ${fs}px ${F}`;
      (x as any).fillStyle = '#2a2350';
      (x as any).textAlign = 'left';
      (x as any).fillText(fitText(x, `${t_('round')} ${r}`, labW - 50), 120, cy);
      sorted.forEach((t, i) => {
        const win = res.winner && res.winner !== 'draw' && res.winner.includes(t);
        (x as any).textAlign = 'center';
        (x as any).fillText(`${res[t] ? res[t].claps : 0} 👏${win ? ' 🏆' : ''}`, colX(i), cy);
      });
      ry += rowH;
    }
    ry += pad / 2;
    rule(ry);
    ry += pad / 2;
    const sumRow = (label: any, txt: any, w: any) => {
      const cy = ry + sumH / 2;
      (x as any).fillStyle = '#2a2350';
      (x as any).textAlign = 'left';
      (x as any).font = `${w} 32px ${F}`;
      (x as any).fillText(label, 120, cy);
      sorted.forEach((t, i) => {
        const v = txt(t);
        if (!v) return;
        (x as any).fillStyle = '#2a2350';
        (x as any).textAlign = 'center';
        (x as any).fillText(fitFont(x, v, colW - 24, 32, 18, w), colX(i), cy);
      });
      ry += sumH;
    };
    // chỉ ghi "N lượt thắng" cho đội có thắng; đội không thắng để trống (Quan)
    sumRow('⭐', (t: any) => (val(t) ? t_(val(t) === 1 ? 'roundWon1' : 'roundsWon', { n: val(t) }) : ''), 500);
    sumRow(
      '👏',
      (t: any) =>
        t_('clapsTotal', {
          n: Object.values(h.r || {}).reduce(
            (n, it: any) => n + ((it && it.res && it.res[t] && it.res[t].claps) || 0),
            0,
          ),
        }),
      600,
    );
    (x as any).textBaseline = 'alphabetic';
    await finish(c);
  }
  // Mỗi lượt một trang: hình mẫu bên trái, tranh các đội bên phải
  for (let r = 1; r <= (h.rounds || 0); r++) {
    const it = (h.r || {})['r' + r] || {},
      res = it.res || {},
      w = res.winner && res.winner !== 'draw' ? res.winner.split('') : [];
    const [c, x] = page();
    (x as any).fillStyle = '#fff';
    (x as any).textAlign = 'left';
    (x as any).font = `800 56px ${F}`;
    (x as any).fillText(`${t_('round')} ${r}`, 70, 90);
    (x as any).font = `600 34px ${F}`;
    (x as any).fillText(fitText(x, Santa.name(it.pose), PW - 420), 330, 88);
    (x as any).textAlign = 'right';
    (x as any).font = `800 36px ${F}`;
    (x as any).fillText(
      res.winner === 'draw'
        ? t_('roundDraw', { r })
        : w.length
          ? t_(w.length > 1 ? 'roundWinN' : 'roundWin', {
              r,
              team: w.map((t: any) => teamName(h.teams, t)).join(' & '),
            })
          : '',
      PW - 70,
      150,
    );
    const top = 180,
      mW = 520,
      gx = 70 + mW + 30,
      gw = PW - gx - 70,
      gh = PH - top - 50;
    (x as any).fillStyle = '#fff';
    roundRect(x, 70, top, mW, gh, 26);
    (x as any).fill();
    (x as any).fillStyle = '#2a2350';
    (x as any).textAlign = 'center';
    (x as any).font = `800 34px ${F}`;
    (x as any).fillText(t_('model'), 70 + mW / 2, top + 50);
    try {
      const m = await modelImg(it.pose);
      if (m) fitDraw(x, m, 90, top + 70, mW - 40, gh - 100);
    } catch (e) {}
    const cols = T.length > 2 ? 2 : T.length,
      rowsN = Math.ceil(T.length / cols),
      cw = (gw - (cols - 1) * 24) / cols,
      ch = (gh - (rowsN - 1) * 24) / rowsN;
    for (let i = 0; i < T.length; i++) {
      const t = T[i],
        cx = gx + (i % cols) * (cw + 24),
        cy = top + Math.floor(i / cols) * (ch + 24),
        win = w.includes(t),
        img = it.img && it.img[t];
      (x as any).fillStyle = win ? '#fff8df' : '#fff';
      roundRect(x, cx, cy, cw, ch, 26);
      (x as any).fill();
      if (win) {
        (x as any).strokeStyle = '#ffc83d';
        (x as any).lineWidth = 8;
        roundRect(x, cx, cy, cw, ch, 26);
        (x as any).stroke();
      }
      const cl = `${res[t] ? res[t].claps : 0} 👏${win ? ' 🏆' : ''}`;
      (x as any).font = `800 32px ${F}`;
      const clW = (x as any).measureText(cl).width;
      (x as any).fillStyle = '#2a2350';
      (x as any).textAlign = 'right';
      (x as any).fillText(cl, cx + cw - 24, cy + 48);
      (x as any).fillStyle = TEAM_COL[t];
      (x as any).textAlign = 'left';
      (x as any).fillText(fitFont(x, teamName(h.teams, t), cw - 72 - clW, 32, 20), cx + 24, cy + 48);
      const bx = cx + 20,
        by = cy + 66,
        bw = cw - 40,
        bh = ch - 86;
      if (img) {
        try {
          fitDraw(x, await loadImg(img), bx, by, bw, bh);
        } catch (e) {}
      } else {
        (x as any).fillStyle = '#999';
        (x as any).textAlign = 'center';
        (x as any).font = `600 30px ${F}`;
        (x as any).fillText(t_('noImg'), cx + cw / 2, by + bh / 2);
      }
    }
    await finish(c);
  }
  // Poster từng người vẽ: tranh to chiếm cả trang, hình mẫu nhỏ ở góc dưới bên phải (Quan)
  for (const t of T)
    for (let r = 1; r <= (h.rounds || 0); r++) {
      const it = (h.r || {})['r' + r] || {},
        res = it.res || {},
        img = it.img && it.img[t];
      if (!img) continue;
      const win = res.winner && res.winner !== 'draw' && res.winner.includes(t);
      const [c, x] = page(),
        top = 130,
        cx = 70,
        cw = PW - 140,
        ch = PH - top - 50;
      (x as any).textAlign = 'left';
      (x as any).fillStyle = '#fff';
      const head = `${teamName(h.teams, t)}`;
      (x as any).fillText(fitFont(x, head, PW - 700, 56, 30), 70, 90);
      (x as any).textAlign = 'right';
      (x as any).font = `600 38px ${F}`;
      (x as any).fillText(`${t_('round')} ${r} · ${res[t] ? res[t].claps : 0} 👏${win ? ' 🏆' : ''}`, PW - 70, 88);
      (x as any).fillStyle = win ? '#fff8df' : '#fff';
      roundRect(x, cx, top, cw, ch, 30);
      (x as any).fill();
      if (win) {
        (x as any).strokeStyle = '#ffc83d';
        (x as any).lineWidth = 10;
        roundRect(x, cx, top, cw, ch, 30);
        (x as any).stroke();
      }
      try {
        fitDraw(x, await loadImg(img), cx + 30, top + 30, cw - 60, ch - 60);
      } catch (e) {}
      try {
        const m = await modelImg(it.pose);
        if (m) {
          const mw = 340,
            mh = 260,
            mx = cx + cw - mw - 24,
            my = top + ch - mh - 24;
          (x as any).save();
          (x as any).shadowColor = 'rgba(0,0,0,.25)';
          (x as any).shadowBlur = 18;
          (x as any).fillStyle = '#fff';
          roundRect(x, mx, my, mw, mh, 18);
          (x as any).fill();
          (x as any).restore();
          (x as any).strokeStyle = TEAM_COL[t];
          (x as any).lineWidth = 4;
          roundRect(x, mx, my, mw, mh, 18);
          (x as any).stroke();
          (x as any).fillStyle = '#2a2350';
          (x as any).textAlign = 'center';
          (x as any).font = `700 22px ${F}`;
          (x as any).fillText(t_('model'), mx + mw / 2, my + 28);
          fitDraw(x, m, mx + 12, my + 38, mw - 24, mh - 50);
        }
      } catch (e) {}
      await finish(c);
    }
  return { blob: makePdf(pages), name: `santa-picasso-${room}-${fileDate(h)}.pdf` };
}
// Nút tạo file (PDF / zip): hiện ⏳ khi đang tạo; iPad cần bấm lần nữa để mở bảng Chia sẻ (Safari chặn share sau khi chờ lâu)
const built = new Map();
async function buildAndSave(btn: any, key: any, make: any) {
  if (built.has(key)) {
    const f = built.get(key);
    return saveBlob(f.blob, f.name);
  }
  const lbl = btn.textContent;
  btn.disabled = true;
  btn.textContent = '⏳ ' + lbl;
  try {
    const f = await make();
    built.set(key, f);
    if (isMobile()) {
      btn.textContent = '✅ ' + lbl;
      btn.classList.add('ready');
    } else {
      btn.textContent = lbl;
      saveBlob(f.blob, f.name);
    }
  } catch (e) {
    btn.textContent = lbl;
    throw e;
  } finally {
    btn.disabled = false;
  }
}
let album: any = null; // { room, list, id, h, posters }
async function openAlbum(room: any, sel: any) {
  show('album');
  $('albErr').textContent = '';
  $('albBody').innerHTML = '';
  $('albInfo').textContent = '…';
  album = { room, list: [], id: null, h: null, posters: {} };
  let idx;
  try {
    idx = (await net.get(room, 'historyIdx')) || {};
  } catch (e) {
    $('albInfo').textContent = '';
    $('albErr').textContent = t_('albumErr') + ' (' + (e as any).message + ')';
    return;
  }
  album.list = Object.entries(idx)
    .map(([id, v]) => ({ id, ...(v as any) }))
    .sort((a, b) => (b.at || 0) - (a.at || 0));
  if (!album.list.length) {
    $('albSel').classList.add('hidden');
    $('albInfo').textContent = t_('albumEmpty', { room });
    return;
  }
  const id = album.list.some((v: any) => v.id === sel) ? sel : (album.list[0] as any).id;
  await albumLoad(id);
}
async function albumLoad(id: any) {
  const { room }: any = album;
  album.id = id;
  album.h = null;
  album.posters = {};
  navSet('album', `?album=${room}&s=${id}`);
  $('albBody').innerHTML = '';
  $('albInfo').textContent = '…';
  try {
    album.h = await net.get(room, `history/${id}`);
  } catch (e) {
    $('albErr').textContent = t_('albumErr') + ' (' + (e as any).message + ')';
    return;
  }
  if (!album.h) {
    $('albErr').textContent = t_('albumErr');
    return;
  }
  Santa.learn(album.h.custom);
  albumRender();
}
function albumRender() {
  if (curScreen() !== 'album' || !album) return;
  const { room, h, list } = album;
  $('albSel').classList.toggle('hidden', !list.length);
  $('albSel').innerHTML = list
    .map(
      (v: any) =>
        `<option value="${esc(v.id)}"${v.id === album.id ? ' selected' : ''}>${esc((v.play === 'chain' ? t_('albumOptChain', { date: fmtWhen(v.at), n: v.players || 0 }) : v.play === 'activity' ? t_('albumOptAct', { date: fmtWhen(v.at), n: v.players || 0 }) : t_('albumOpt', { date: fmtWhen(v.at), n: v.rounds || 0 })) + (v.note ? ' · ' + v.note.slice(0, 40) : ''))}</option>`,
    )
    .join('');
  const note: any = (list.find((v: any) => v.id === album.id) || {}).note;
  $('albNote').textContent = note ? '📝 ' + note : '';
  $('albNote').classList.toggle('hidden', !note);
  if (!h) return;
  if (h.play === 'activity') {
    // Activity: bảng xếp hạng + mỗi lượt một bức vẽ
    const R = [...(h.ring || [])].sort((a, b) => ((h.pos || {})[b] || 0) - ((h.pos || {})[a] || 0));
    $('albInfo').textContent =
      t_('albActInfo', { room, date: fmtWhen(h.at), n: chainN(h) }) +
      ' · ' +
      R.map(
        (id) => `${(h.champ || []).includes(id) ? '🏆 ' : ''}${chAvName(h, id)} ${(h.pos || {})[id] || 0}/${h.goal}`,
      ).join(' · ') +
      (h.ended ? ' · ' + t_('actEnded') : '');
    $('albBody').innerHTML =
      `<div class="albPosters"><button class="albZip">${esc(t_('downloadAll'))}</button></div><div class="albGrid actAlb">` +
      actTurns(h)
        .map(
          (x) =>
            `<figure class="albCell${x.winner ? ' win' : ''}"><figcaption>${esc(t_(x.mode === 'voice' ? 'actAlbCapV' : 'actAlbCap', { name: chName(h, x.drawer), word: x.word, n: x.card || x.pts || 0 }))}</figcaption>${imgSrc(x.img) ? `<img src="${imgSrc(x.img)}" alt="">` : x.mode === 'voice' ? `<div class="albNo albVoice"><span>🎤</span><span class="avClips">${avClipsOf('h' + x.n, x.voice)}</span></div>` : `<div class="albNo">${esc(t_('noImg'))}</div>`}
          <div class="albMeta"><span>${esc((x.winner ? '✅ ' + chName(h, x.winner) + (x.got && x.got.text ? ` “${x.got.text}”${x.got.lang ? ' ' + (LANG_FLAG[x.got.lang] || '') : ''}` : '') : x.cheat ? t_('actCheatTag') : '❌ ' + t_(x.skip ? 'actSkipBtn' : 'actNobody')) + actBonusTag(x))}</span>${imgSrc(x.img) ? `<button class="small albDl actDl" data-n="${x.n}">${esc(t_('download'))}</button>` : ''}</div></figure>`,
        )
        .join('') +
      '</div>';
    return;
  }
  if (h.play === 'chain') {
    // Tam sao thất bản: mỗi câu chuyện một đoạn chat, tải từng tranh hoặc cả bộ (.zip)
    const N = chainN(h);
    $('albInfo').textContent = t_('albChainInfo', { room, date: fmtWhen(h.at), n: N });
    $('albBody').innerHTML =
      `<div class="albPosters"><button class="albZip">${esc(t_('downloadAll'))}</button></div>` +
      [...Array(N)]
        .map(
          (_, i) =>
            `<section class="albRound albStory"><h2>${esc(t_('stTitle', { i: i + 1, n: N, name: chName(h, h.ring[i]) }))}</h2><div class="stLog albStLog">${storyHtml(h, (h.chain || {})['s' + i], i, h.steps || N, true)}</div></section>`,
        )
        .join('');
    return;
  }
  const T = ALL_TEAMS.slice(0, h.teamCount || 2),
    sc = h.scores || {};
  $('albInfo').textContent = t_('albumInfo', {
    room,
    date: fmtWhen(h.at),
    list: T.map((t) => `${teamName(h.teams, t)} ${sc[t] || 0} ⭐`).join(' · '),
  });
  const posters = `<div class="albPosters"><button class="albPdf">${esc(t_('downloadPdf'))}</button><button class="albZip">${esc(t_('downloadAll'))}</button>${T.map((t) => `<button class="albPoster t${t}" data-team="${t}">${esc(t_('posterBtn', { team: teamName(h.teams, t) }))}</button>`).join('')}</div>`;
  let rows = '';
  for (let r = 1; r <= (h.rounds || 0); r++) {
    const it = (h.r || {})['r' + r] || {},
      res = it.res || {},
      wins = res.winner && res.winner !== 'draw' ? res.winner.split('') : [];
    const cells = T.map((t) => {
      const img = it.img && it.img[t],
        win = wins.includes(t);
      return `<figure class="albCell${win ? ' win' : ''}"><figcaption class="t${t}">${esc(teamName(h.teams, t))}</figcaption>
          ${img ? `<img src="${img}" alt="">` : `<div class="albNo">${esc(t_('noImg'))}</div>`}
          <div class="albMeta"><span>${res[t] ? res[t].claps : 0} 👏${win ? ' 🏆' : ''}</span>${img ? `<button class="small albDl" data-r="${r}" data-team="${t}">${esc(t_('download'))}</button>` : ''}</div></figure>`;
    }).join('');
    rows += `<section class="albRound"><h2>${esc(t_('round'))} ${r}<span class="albPose">${esc(Santa.name(it.pose))}</span><span class="albRes">${esc(res.winner === 'draw' ? t_('roundDraw', { r }) : wins.length ? t_(wins.length > 1 ? 'roundWinN' : 'roundWin', { r, team: wins.map((w: any) => teamName(h.teams, w)).join(' & ') }) : '')}</span></h2>
        <div class="albGrid"><figure class="albCell model"><figcaption>${esc(t_('model'))}</figcaption><div class="albModel">${it.pose != null ? Santa.render(it.pose) : ''}</div></figure>${cells}</div></section>`;
  }
  $('albBody').innerHTML = posters + rows;
}
$('albSel').onchange = (e: any) => albumLoad(e.target.value);
$('albBack').onclick = navBack;
$('albBody').onclick = async (e: any) => {
  const h: any = album && album.h;
  if (!h) return;
  const v = e.target.closest('.stV');
  if (v) return stVoice(v, (i: any) => (h.chain || {})['s' + i]);
  const ad = e.target.closest('.actDl');
  if (ad) {
    const x = actTurns(h).find((y) => y.n === +ad.dataset.n),
      img = x && imgSrc(x.img);
    if (!img) return;
    const blob = dataUrlToBlob(img);
    return saveBlob(
      blob,
      `santa-picasso-${album.room}-${x.n}-${safeName(x.word)}-${safeName(chName(h, x.drawer))}.${extOf(blob.type)}`,
    );
  }
  const cd = e.target.closest('.chDl');
  if (cd) {
    const i = +cd.dataset.i,
      s = +cd.dataset.s,
      ent = ((h.chain || {})['s' + i] || {})['e' + s],
      img = ent && imgSrc(ent.img);
    if (!img) return;
    const blob = dataUrlToBlob(img);
    return saveBlob(
      blob,
      `santa-picasso-${album.room}-story${i + 1}-${s + 1}-${safeName(chName(h, ent.by || chWho(h, i, s)))}.${extOf(blob.type)}`,
    );
  }
  const d = e.target.closest('.albDl');
  if (d) {
    // tải một bức tranh: đổi data URL sang file ngay (không chờ) để Safari còn cho mở bảng Chia sẻ
    const it = h.r['r' + d.dataset.r],
      img = it && it.img && it.img[d.dataset.team];
    if (!img) return;
    const blob = dataUrlToBlob(img);
    return saveBlob(
      blob,
      `santa-picasso-${album.room}-r${d.dataset.r}-${safeName(teamName(h.teams, d.dataset.team))}.${extOf(blob.type)}`,
    );
  }
  const z = e.target.closest('.albZip, .albPdf');
  if (z) {
    const note: any = (album.list.find((v: any) => v.id === album.id) || {}).note,
      pdf = z.classList.contains('albPdf');
    try {
      await buildAndSave(z, `${album.room}/${album.id}/${pdf ? 'pdf' : 'zip'}/${I18N.lang}`, () =>
        (pdf ? buildPdf : buildZip)(album.room, h, note),
      );
    } catch (err) {
      $('albErr').textContent = t_('albumErr') + ' (' + (err as any).message + ')';
    }
    return;
  }
  const p = e.target.closest('.albPoster');
  if (!p) return;
  const t = p.dataset.team,
    name: any = `santa-picasso-${album.room}-poster-${safeName(teamName(h.teams, t))}.jpg`;
  if (album.posters[t] instanceof Blob) return saveBlob(album.posters[t], name);
  // Lần đầu: vẽ poster rồi mới lưu. iPad cần bấm lần nữa để mở bảng Chia sẻ (Safari chặn share sau khi chờ lâu)
  p.disabled = true;
  const lbl = p.textContent;
  p.textContent = '⏳ ' + lbl;
  try {
    album.posters[t] = await buildPoster(album.room, h, t);
    if (isMobile()) {
      p.textContent = t_('posterReady', { team: teamName(h.teams, t) });
      p.classList.add('ready');
    } else {
      p.textContent = lbl;
      saveBlob(album.posters[t], name);
    }
  } catch (err) {
    p.textContent = lbl;
    $('albErr').textContent = t_('albumErr') + ' (' + (err as any).message + ')';
  } finally {
    p.disabled = false;
  }
};
window.addEventListener('langchange', () => {
  if (curScreen() === 'album') {
    album && (album.posters = {});
    albumRender();
  }
});
