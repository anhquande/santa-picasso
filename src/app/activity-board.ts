// Màn kết thúc Activity trên máy C: người thắng (hoặc chưa ai ghi điểm), có kết thúc sớm không, bảng xếp hạng
/* ---- Activity: bàn cờ 3D + tranh / đáp án / các lượt đoán (#hostAct). Dùng chung cho máy C, khán giả và máy người chơi
   (Quan: bàn cờ hiện trên mọi máy). beep: tiếng tách khi quân đi (máy người chơi: im lặng) ---- */
let actViewOne: any = null;
// FEAT-10: lượt xong -> tự sang lượt sau ACT_NEXT_MS; số giây còn lại tính từ turn.doneAt theo giờ máy chủ (net.now()), mọi máy thấy như nhau
const ACT_NEXT_MS = 15000;
const actNextLeft: any = (t: any) => Math.max(0, Math.ceil(((t.doneAt || net.now()) + ACT_NEXT_MS - net.now()) / 1000));
function actView(beep: any) {
  if (actViewOne) return actViewOne;
  let vg: any = {}; // ván đang hiện: bước đi của quân tự vẽ lại bàn cờ theo ván này
  // Bản đồ: mỗi người một quân (avatar to, màu riêng)
  // Quân đi từng ô một (Quan): máy C và khán giả giữ vị trí đang hiện (actDisp), mỗi 0,45 s tiến 1 ô tới g.pos
  let actDisp: any = null,
    actDispId: any = null,
    actStepTm: any = null,
    actHopIds = new Set();
  function actDispPos(g: any) {
    const pos = g.pos || {},
      gid = g.gameId || '';
    // lần đầu mở trang hoặc ván mới: hiện ngay vị trí thật, không chạy
    // sau bước cuối: bỏ dấu "nhảy" để quân đã tới ô nhảy mừng (.moved)
    if (!actDisp || actDispId !== gid) {
      actDisp = { ...pos };
      actDispId = gid;
      actHopIds = new Set();
      clearTimeout(actStepTm);
      actStepTm = null;
    }
    // bỏ qua bị phạt (Quan): quân cũng lùi từng ô
    for (const id of g.ring || []) if (actDisp[id] == null) actDisp[id] = pos[id] || 0;
    if (!actStepTm && (actHopIds.size || (g.ring || []).some((id: any) => actDisp[id] !== (pos[id] || 0))))
      actStepTm = setTimeout(
        () => {
          actStepTm = null;
          const p = vg.pos || {};
          actHopIds = new Set();
          for (const id of vg.ring || []) {
            const d: any = Math.sign((p[id] || 0) - actDisp[id]);
            if (d) {
              actDisp[id] += d;
              actHopIds.add(id);
            }
          }
          if (actHopIds.size) beep(600 + 40 * Math.max(...[...actHopIds].map((id: any) => actDisp[id])), 0.06);
          actMap(vg);
        },
        actHopIds.size ? 450 : 700,
      );
    return actDisp;
  }
  // Bản đồ đường tới lâu đài (Quan, góp ý 20.12: bàn cờ 3D khó nhìn ai dẫn đầu, avatar nhỏ, màu khó phân biệt):
  // cánh đồng tuyết nhìn từ trên xuống, con đường uốn lượn từ 🚩 (dưới trái) lên lâu đài (trên giữa), mỗi điểm một viên đá.
  // Quân = avatar to trong vòng màu + tên; người dẫn đầu có 👑 và phát sáng; bên dưới là bảng xếp hạng có huy chương.
  // Bản đồ chỉ dựng lại khi đổi ván / số ô / người chơi; mỗi lần render chỉ dời quân (giữ được animation).
  const RM: any = {
    W: 600,
    H: 660,
    key: '',
    pts: [],
    home: [300, 186],
    reduce: matchMedia('(prefers-reduced-motion: reduce)'),
    at: {},
  };
  // đường đi: các đoạn Bézier bậc 3 (toạ độ trong viewBox 600 x 660)
  const RM_ROAD = [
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
  const RM_D =
    'M70 612' +
    RM_ROAD.map(
      (s) =>
        ' C' +
        s
          .slice(1)
          .map((p) => p.join(' '))
          .join(' '),
    ).join('');
  // n+1 điểm cách đều nhau theo chiều dài đường
  function rmPoints(n: any) {
    const smp = [];
    let len = 0,
      last = null;
    for (const [a, b, c, d] of RM_ROAD)
      for (let i: any = last ? 1 : 0; i <= 60; i++) {
        const t: any = i / 60,
          u: any = 1 - t,
          f: any = (k: any) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k],
          p: any = [f(0), f(1)];
        if (last) len += Math.hypot(p[0] - last[0], p[1] - last[1]);
        smp.push([p[0], p[1], len]);
        last = p;
      }
    const out = [];
    let j = 0;
    for (let i = 0; i <= n; i++) {
      const s = (len * i) / n;
      while (j < smp.length - 2 && smp[j + 1][2] < s) j++;
      const p = smp[j],
        q = smp[j + 1],
        k = q[2] > p[2] ? (s - p[2]) / (q[2] - p[2]) : 0;
      out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]);
    }
    return { out, step: len / n };
  }
  const rmTree = (x: any, y: any, s: any) =>
    `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-4" y="6" width="8" height="12" fill="#8a5a2b"/><path d="M0-42 L20-10 L-20-10Z M0-26 L26 10 L-26 10Z" fill="#2f8f5b"/><path d="M0-42 L8-29 L3-31 L0-27 L-3-31 L-8-29Z M-12-8 L-6-14 L0-9 L6-14 L12-8 L6-6 L0-8 L-6-6Z" fill="#fff"/></g>`;
  function rmCastle() {
    const st = '#ece8f7',
      ln = '#8f86b3',
      roof = '#e5484d';
    const tower = (x: any, w: any, top: any) =>
      `<rect x="${x}" y="${top}" width="${w}" height="${182 - top}" fill="${st}" stroke="${ln}" stroke-width="3"/><path d="M${x - 6} ${top} L${x + w / 2} ${top - 46} L${x + w + 6} ${top}Z" fill="${roof}" stroke="#a82f33" stroke-width="3"/>` +
      `<path d="M${x + w / 2} ${top - 46} L${x + w / 2 - 9} ${top - 32} L${x + w / 2 + 9} ${top - 32}Z" fill="#fff"/><line x1="${x + w / 2}" y1="${top - 46}" x2="${x + w / 2}" y2="${top - 66}" stroke="#555" stroke-width="2.5"/><path d="M${x + w / 2} ${top - 66} l18 5 l-18 5Z" fill="#ffc83d"/>` +
      `<rect x="${x + w / 2 - 6}" y="${top + 16}" width="12" height="18" rx="6" fill="#4b3f72"/>`;
    const cren = (x1: any, x2: any, y: any) => {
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
  function rmBuild(g: any) {
    const goal = g.goal || 15,
      ring = g.ring || [],
      { out, step } = rmPoints(goal);
    RM.pts = out;
    RM.at = {};
    const r = Math.max(9, Math.min(22, step * 0.36)),
      num = step >= 34;
    let h =
      `<svg class="rmSvg" viewBox="0 0 ${RM.W} ${RM.H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">` +
      `<defs><linearGradient id="rmSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaf4ff"/><stop offset="1" stop-color="#d4ecf7"/></linearGradient></defs>` +
      `<rect width="${RM.W}" height="${RM.H}" rx="22" fill="url(#rmSky)"/>` +
      `<ellipse cx="90" cy="210" rx="120" ry="60" fill="#cfe8d8"/><ellipse cx="540" cy="190" rx="110" ry="55" fill="#cfe8d8"/><ellipse cx="300" cy="660" rx="300" ry="40" fill="#cfe8d8"/>` +
      `<ellipse cx="300" cy="425" rx="70" ry="22" fill="#bfe1fb" stroke="#9bcbef" stroke-width="3"/>` +
      [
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
      ]
        .map(([x, y, s]) => rmTree(x, y, s))
        .join('') +
      `<text x="350" y="300" font-size="30" text-anchor="middle">⛄</text><text x="320" y="560" font-size="24" text-anchor="middle">🎁</text>` +
      rmCastle() +
      `<path d="${RM_D}" fill="none" stroke="#9a6634" stroke-width="52" stroke-linecap="round"/><path d="${RM_D}" fill="none" stroke="#e7b77f" stroke-width="42" stroke-linecap="round"/>` +
      `<path d="${RM_D}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3" stroke-dasharray="10 12"/>`;
    out.forEach(([x, y], i) => {
      const cls = i === 0 ? 'start' : i === goal ? 'goal' : i % 5 === 0 ? 'five' : '';
      h += `<circle id="rmh${i}" class="rmHalo" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * 1.9).toFixed(1)}"/>`;
      if (i === goal) return;
      h += `<circle class="rmStone ${cls}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(i ? r : r * 1.25).toFixed(1)}"/>`;
      const lbl = i === 0 ? '🚩' : num || i % 5 === 0 ? String(i) : '';
      if (lbl)
        h += `<text class="rmNum" x="${x.toFixed(1)}" y="${(y + r * 0.38).toFixed(1)}" font-size="${(r * (i ? 1.05 : 1.3)).toFixed(1)}" text-anchor="middle">${lbl}</text>`;
    });
    h += '</svg>';
    const pw = Math.max(7.5, Math.min(11.5, (step / RM.W) * 100 * 0.85));
    h += ring
      .map(
        (id: any, k: any) =>
          `<div class="rmPawn" id="rmP${k}" style="--pc:${chColor(g, id)}"><div class="rmBody"><div class="rmCrown">👑</div><div class="rmAv">${esc(chAv(g, id))}</div><div class="rmName">${esc(chName(g, id))}</div><div class="rmTip"></div></div></div>`,
      )
      .join('');
    $('actTrack').innerHTML = h;
    $('actTrack').style.setProperty('--pw', pw.toFixed(2) + 'cqw');
    RM.pu = (pw * RM.W) / 100;
  }
  function rmConfetti() {
    if (RM.reduce.matches) return;
    const box = $('actTrack');
    for (let i = 0; i < 60; i++) {
      const c = document.createElement('div');
      c.className = 'rmConf';
      c.style.background = ['#ffc83d', '#ff4d6d', '#22c55e', '#2f80ff', '#8b5cf6', '#fff'][i % 6];
      box.appendChild(c);
      const a = Math.random() * Math.PI * 2,
        r = 80 + Math.random() * 160;
      c.animate(
        [
          { transform: 'translate(0,0)', opacity: 1 },
          {
            transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r + 140}px) rotate(${720 * Math.random()}deg)`,
            opacity: 0,
          },
        ],
        { duration: 1500 + Math.random() * 600, easing: 'cubic-bezier(.2,.7,.4,1)' },
      ).onfinish = () => c.remove();
    }
  }
  function actMap(g: any) {
    const ring = g.ring || [],
      goal = g.goal || 15,
      key = [g.gameId || '', goal, ring.join(','), ring.map((id: any) => chAv(g, id) + chName(g, id)).join('')].join(
        '|',
      );
    if (RM.key !== key) {
      RM.key = key;
      rmBuild(g);
    }
    const pos = actDispPos(g),
      real = g.pos || {},
      final = g.phase === 'final',
      champ = g.champ || [];
    const best = Math.max(0, ...ring.map((id: any) => pos[id] || 0));
    // nhiều quân chung một viên đá: xếp hàng ngang lệch nhau; quán quân lúc kết thúc vào trong lâu đài
    const cellOf = (id: any) =>
      final && champ.includes(id) && (pos[id] || 0) >= goal ? 'home' : Math.min(goal, pos[id] || 0);
    const groups: any = {};
    ring.forEach((id: any) => (groups[cellOf(id)] = groups[cellOf(id)] || []).push(id));
    ring.forEach((id: any, k: any) => {
      const el = $('rmP' + k);
      if (!el) return;
      const cell = cellOf(id),
        grp = groups[cell],
        j = grp.indexOf(id),
        m = grp.length;
      let [x, y] = cell === 'home' ? RM.home : RM.pts[cell];
      if (m > 1) {
        const sp = Math.min(RM.pu * (cell === 'home' ? 1.05 : 0.72), 300 / m);
        x += (j - (m - 1) / 2) * sp;
        y += j % 2 ? -RM.pu * 0.22 : 0;
      }
      x = Math.max(RM.pu * 0.6, Math.min(RM.W - RM.pu * 0.6, x));
      const prev = RM.at[id],
        walk = (pos[id] || 0) < (real[id] || 0) || actHopIds.has(id),
        lead = best > 0 && (pos[id] || 0) === best;
      const hop = prev && prev.cell !== cell && !RM.reduce.matches && (actHopIds.has(id) || cell === 'home');
      el.style.transition = prev ? '' : 'none';
      el.style.left = ((x / RM.W) * 100).toFixed(2) + '%';
      el.style.top = ((y / RM.H) * 100).toFixed(2) + '%';
      el.style.zIndex = Math.round(y) + (lead ? 700 : 0) + (walk ? 1400 : 0);
      if (hop) {
        el.querySelector('.rmBody').animate(
          [
            { transform: 'translateY(0) scale(1.05,.9)' },
            { transform: `translateY(${cell === 'home' ? -90 : -40}%) scale(.95,1.08)`, offset: 0.5 },
            { transform: 'translateY(0) scale(1.1,.88)', offset: 0.9 },
            { transform: 'translateY(0)' },
          ],
          { duration: cell === 'home' ? 700 : 430, easing: 'ease-in-out' },
        );
        const c = $('rmh' + (cell === 'home' ? goal : cell));
        if (c) c.animate([{ opacity: 0.95 }, { opacity: 0 }], { duration: 600, easing: 'ease-out' });
        if (cell === goal || cell === 'home') setTimeout(rmConfetti, cell === 'home' ? 600 : 350);
        if (cell === goal)
          setTimeout(() => {
            beep(900, 0.2);
            setTimeout(() => beep(1200, 0.25), 150);
          }, 380);
      }
      RM.at[id] = { cell };
      el.classList.toggle('walk', walk);
      el.classList.toggle('lead', lead);
      el.classList.toggle('blk', isBlk(id));
      el.title = chName(g, id) + hostTagT(g, id) + ' · ' + (pos[id] || 0) + '/' + goal;
    });
    // bảng xếp hạng: cao nhất trước, bằng điểm thì cùng hạng; huy chương chỉ khi đã có điểm
    const order = [...ring].sort((a, b) => (pos[b] || 0) - (pos[a] || 0) || ring.indexOf(a) - ring.indexOf(b));
    const lg = order
      .map((id) => {
        const p = pos[id] || 0,
          rk = 1 + ring.filter((o: any) => (pos[o] || 0) > p).length,
          won = p >= goal;
        const md = p > 0 && rk <= 3 ? ['🥇', '🥈', '🥉'][rk - 1] : rk;
        return (
          `<span class="rmRow${p > 0 && rk === 1 ? ' top' : ''}${walk(id) ? ' on' : ''}${isBlk(id) ? ' blk' : ''}" style="--pc:${chColor(g, id)};--p:${Math.min(100, (p / goal) * 100).toFixed(0)}%"><b class="rmRk">${md}</b>` +
          `<i>${esc(chAv(g, id))}</i><span class="rmRN"><b>${esc(chName(g, id))}${hostTagH(g, id)}${isBlk(id) ? ` <span class="blkTag" title="${esc(t_('plStBlocked'))}">🚫</span>` : ''}</b><em>${won ? '🏰 ' : ''}${p}/${goal}</em></span><u></u></span>`
        );
      })
      .join('');
    function walk(id: any) {
      return (pos[id] || 0) < (real[id] || 0) || actHopIds.has(id);
    }
    if ($('actLegend').dataset.h !== lg) {
      $('actLegend').dataset.h = lg;
      $('actLegend').innerHTML = lg;
    }
  }
  let vArgs: any = [];
  // FEAT-10: "Lượt tiếp theo sau 10 giây" cho mọi máy (người chơi, khán giả, máy C), tính từ turn.doneAt (giờ máy chủ)
  function nextTick() {
    const el = $('actMsg').querySelector('.actNextIn');
    if (!el) return;
    const t = vg.turn || {},
      s = vg.phase === 'act' && t.state === 'done' && !t.go ? actNextLeft(t) : null;
    const txt = s == null ? '' : t_(vg.champ ? 'actChampIn' : 'actNextIn', { n: s });
    if (el.textContent !== txt) el.textContent = txt;
    el.classList.toggle('hidden', !txt);
    el.classList.toggle('soon', s != null && s <= 3);
  }
  setInterval(nextTick, 250);
  function render(g: any, guesses: any, stream: any, o: any = {}) {
    vg = g;
    vArgs = [guesses, stream, o];
    const t = g.turn || {},
      final = g.phase === 'final',
      dn = chName(g, t.drawer) + hostTagT(g, t.drawer),
      voice = t.mode === 'voice' && t.state === 'draw';
    actMap(g);
    $('actWho').innerHTML = final
      ? esc(t_('actFinalTitle'))
      : `<span class="stAv" style="background:${chColor(g, t.drawer)}">${esc(chAv(g, t.drawer))}</span> ${esc(t_(t.mode === 'voice' ? 'actDescribing' : 'actDrawing', { name: dn }))}`;
    $('actPts').textContent = !final && t.pts ? t_('actPtsL', { n: t.pts }) : '';
    if (t.state !== 'draw' || final) $('actTimer').textContent = '';
    const hh = !final && t.state === 'draw' ? actHintHtml(t) : '';
    if ($('actHint').dataset.h !== hh) {
      $('actHint').dataset.h = hh;
      $('actHint').innerHTML = hh;
      $('actHint').classList.toggle('hidden', !hh);
    }
    // 🙋 có người giành quyền trả lời: tên to ở giữa, chủ phòng chấm ✅ / ❌ (người chơi, khán giả chỉ xem)
    const bz =
      !final && t.state === 'draw' && t.buzz
        ? `<div class="bzWho"><span class="stAv" style="background:${chColor(g, t.buzz.by)}">${esc(chAv(g, t.buzz.by))}</span> ${esc(t_('bzAnswering', { name: chName(g, t.buzz.by) + hostTagT(g, t.buzz.by) }))}</div>` +
          `<div class="bzBtns hostOnly"><button type="button" class="big green" data-bz="ok">${esc(t_('bzOk'))}</button><button type="button" class="big bzNo" data-bz="no">${esc(t_('bzNo'))}</button></div>`
        : '';
    if ($('actBuzz').dataset.h !== bz) {
      $('actBuzz').dataset.h = bz;
      $('actBuzz').innerHTML = bz;
      $('actBuzz').classList.toggle('hidden', !bz);
    }
    const img = final || voice ? null : t.state === 'done' ? null : stream && stream.n === t.n ? stream.img : null;
    const sImg = imgSrc(img);
    $('actImg').classList.toggle('hidden', !sImg);
    if (sImg && $('actImg').getAttribute('src') !== sImg) $('actImg').src = sImg;
    const win = t.winner ? chName(g, t.winner) + hostTagT(g, t.winner) : '',
      fresh = !final && actFresh(t);
    const msg = final
      ? actFinalHtml(g)
      : t.state === 'card'
        ? cardScene('wait', t, '') + `<div class="cdCap">${esc(t_('actPicking', { name: dn }))}</div>`
        : fresh
          ? cardScene('reveal', t, cardPtsFace(t.pts || 1))
          : t.state === 'done' && t.blk && !t.word
            ? `<div class="actBig">🚫</div><div>${esc(t_('actBlkTurn', { name: dn }))}</div>`
            : t.state === 'done'
              ? `<div>${esc(t_('actAnswer'))}</div>${actAnsWord(t, g.lang, 'actBig')}<div>${esc(win ? t_('actWon', { name: win, n: t.gpts || t.pts || 0 }) : t_(t.cheat ? 'actCheated' : t.blk ? 'actBlkTurn' : t.skip ? 'actSkipped' : 'actNobody', { name: dn }))}</div>` +
                actBonusHtml(t, dn) +
                (win ? actGotHtml(g, win, t.got) : '') +
                '<div class="actNextIn"></div>'
              : voice
                ? actVoiceStage(g, t)
                : sImg
                  ? ''
                  : `<div>${esc(t_('liveEmpty'))}</div>`;
    const mh = msg + (final && o.own ? hostOwnLink() : '');
    // chỉ vẽ lại khi nội dung đổi, để hoạt ảnh rút thẻ không chạy lại; thẻ vừa chọn: vẽ lại sau 3,3 s (hết hoạt ảnh)
    if ($('actMsg').dataset.h !== mh) {
      const m = $('actMsg'),
        cv = m.parentNode;
      m.dataset.h = mh;
      m.innerHTML = mh;
      if (fresh) setTimeout(() => render(vg, vArgs[0], vArgs[1], vArgs[2]), 3300);
      paintPiles();
      const cap = m.querySelector('.cdCap');
      cdFit(m, cv.clientHeight - 40 - (cap ? cap.offsetHeight : 0), cv.clientWidth - 24);
      avMark();
    }
    nextTick();
    $('actMsg').classList.toggle('over', t.state === 'done' || final);
    $('actMsg').classList.toggle('voice', voice && !fresh);
    $('actMsg').classList.toggle('fx', !!fresh);
    // kết thúc: cột bên phải thành danh sách đáp án (tranh + từ + ai đoán đúng) thay cho các lượt đoán
    const ttl = $('hostAct').querySelector('.actSide .chatTitle'),
      tk = final ? 'actAnswers' : 'actGuesses';
    if (ttl.dataset.i18n !== tk) {
      ttl.dataset.i18n = tk;
      ttl.textContent = t_(tk);
    }
    $('hostAct').querySelector('.actSide .chatIco').textContent = final ? '📋' : '💬';
    $('actLog').classList.toggle('ans', final);
    const log = final
      ? o.ans
        ? actAnsHtml(g, actAnsList(o.ans), true, o.me)
        : ''
      : actGsLive(guesses).length
        ? actGsLive(guesses)
            .map((x: any) => actGuessBub(g, x))
            .join('')
        : `<div class="chatEmpty">${esc(t_('actNoGuess'))}</div>`;
    if (!final && t.state === 'draw') actEmoPop($('hostAct').querySelector('.actCanvas'), guesses);
    if ($('actLog').dataset.h !== log) {
      $('actLog').dataset.h = log;
      $('actLog').innerHTML = log;
      $('actLog').scrollTop = final ? 0 : $('actLog').scrollHeight;
    }
  }
  return (actViewOne = { render });
}
// ⚡ đoán nhanh / ⏭️ bỏ qua bị lùi: một dòng nhỏ dưới kết quả lượt (x = turn hoặc res)
function actBonusHtml(x: any, dn: any) {
  return x.winner && x.dp
    ? `<div class="actBonus">${esc(t_(x.mode === 'voice' ? 'actDescPts' : 'actDrawerPts', { name: dn, n: x.dp }))}</div>`
    : '';
}
const actBonusTag = (x: any) => (x.winner && x.dp ? ` · ${x.mode === 'voice' ? '🎤' : '✏️'} +${x.dp}` : '');
function actFinalHtml(g: any) {
  const ch = g.champ || [],
    pos = g.pos || {};
  const rank = [...(g.ring || [])]
    .sort((a, b) => (pos[b] || 0) - (pos[a] || 0))
    .map((id) => `<span>${ch.includes(id) ? '🏆 ' : ''}${esc(chAvName(g, id))}: ${pos[id] || 0}/${g.goal}</span>`)
    .join(' · ');
  return (
    (g.ended ? `<div class="actEnded">${esc(t_('actEnded'))}</div>` : '') +
    (ch.length
      ? `<div class="actBig">🏆 ${esc(ch.map((id: any) => chAvName(g, id)).join(' & '))}</div><div>${esc(t_('actChamp'))}</div>`
      : `<div class="actBig">🤝</div><div>${esc(t_('actNoChamp'))}</div>`) +
    `<div class="actPosL">${rank}</div>`
  );
}
// Activity kết thúc: đáp án từng lượt (Quan: phải nêu đáp án ra cho thuyết phục). act = nút `act` của phòng, chỉ các lượt đã xong (có res)
const actAnsList = (act: any) =>
  Object.entries(act || {})
    .filter(([, v]) => v && (v as any).res)
    .map(([k, v]) => ({
      n: +k.slice(1),
      ...(v as any).res,
      img: imgSrc((v as any).img) || null,
      voice: (v as any).v ? avList((v as any).v) : null,
    }))
    .sort((a, b) => a.n - b.n);
// đáp án: từ bằng ngôn ngữ của máy này to và đậm, các ngôn ngữ khác nhỏ bên dưới (lượt cũ không có wx: chỉ từ của ván)
function actAnsWord(x: any, lang: any, cls: any) {
  const w = actWordParts(x.wx || {}, x.wx && x.wx[I18N.lang] ? '' : x.word, lang);
  return `<b class="actAnsW ${cls}">${esc(w.main)}</b>${w.sub ? `<small class="actAnsO">${w.sub}</small>` : ''}`;
}
function actAnsHtml(g: any, list: any, thumbs: any, me: any) {
  if (!list.length) return `<div class="chatEmpty">${esc(t_('actNoTurns'))}</div>`;
  return list
    .map(
      (x: any) =>
        `<div class="actAns${x.winner ? ' win' : ''}">` +
        (thumbs
          ? x.img
            ? `<img src="${x.img}" alt="">`
            : `<div class="actAnsNo">${x.mode === 'voice' ? '🎤' : '🖼️'}</div>`
          : '') +
        `<div class="actAnsT"><span class="actAnsBy">${esc(t_(x.mode === 'voice' ? 'actDescribed' : 'actDrew', { name: chAvName(g, x.drawer) }))}</span>${actAnsWord(x, g.lang, '')}` +
        (x.voice && x.voice.length ? `<span class="avClips sm">${avClipsOf('a' + x.n, x.voice)}</span>` : '') +
        `<span class="actAnsR">${x.winner ? `✅ <span class="${x.winner === me ? 'me' : ''}">${esc(chAvName(g, x.winner))}</span> +${x.pts || 0}${x.got && x.got.text ? ` · “${esc(x.got.text)}”${x.got.lang ? ' ' + (LANG_FLAG[x.got.lang] || '') : ''}` : ''}${esc(actBonusTag(x))}` : esc(x.cheat ? t_('actCheatTag') : x.skip ? t_('actSkipBtn') : t_('actNobody'))}</span></div></div>`,
    )
    .join('');
}
