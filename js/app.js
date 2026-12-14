(async function () {
  const $ = id => document.getElementById(id);
  const show = id => { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('hidden', s.id !== id));
    document.body.dataset.screen = id; setTitle(); }; // thanh bên trái dùng chung: bảng màu chỉ hiện ở màn hình vẽ
  // Tiêu đề tab trình duyệt theo từng màn hình (chỉ trang chủ ghi "Santa Picasso")
  function setTitle() {
    const id = document.body.dataset.screen || 'home', g = x => (document.getElementById(x) || {}).textContent || '';
    const rn = (document.querySelector('.rNum') || {}).textContent || '', p = { room: g('roomCode'), r: rn, team: g('pTeam') };
    const key = { hostLobby: 'ttlLobby', hostDraw: 'ttlDraw', hostReveal: 'ttlReveal', hostResult: g('btnNextRound') === I18N.t('playAgain') ? 'ttlFinal' : 'ttlResult', settings: 'ttlSettings', help: 'ttlHelp', player: 'ttlPlayer', admin: 'ttlAdmin' }[id];
    const t = key ? I18N.t(key, p) : I18N.t('title');
    const full = (document.body.classList.contains('spectator') ? '👀 ' : '') + t;
    if (document.title !== full) document.title = full;
  }
  setInterval(setTitle, 1000); window.addEventListener('langchange', setTitle);
  const fmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const t_ = I18N.t;
  const teamName = (teams, t) => { const x = teams && teams[t]; return (x && x.name) || (x && x.nameIdx != null ? I18N.teamNameAt(x.nameIdx) : t_('team') + ' ' + t); };
  I18N.mount();
  const params = new URLSearchParams(location.search);
  const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let net;
  $('logoSvg').innerHTML = Santa.logo();
  await Santa.loadCustom(); // bộ "Ảnh của bạn" từ assets/custom/manifest.json
  const showJoin = () => { $('joinCard').classList.remove('hidden'); $('hostCard').classList.add('hidden'); $('home').classList.add('joining'); };
  $('btnBackHome').onclick = () => { $('home').classList.remove('joining'); $('joinCard').classList.add('hidden'); $('hostCard').classList.remove('hidden'); $('joinErr').textContent = ''; };
  $('btnShowJoin').onclick = () => { showJoin(); $('inRoom').focus(); };
  if (params.get('room')) showJoin();
  try { net = await Net.create(); } catch (e) { alert(t_('fbError') + e.message); return; }
  // Báo mất mạng: hiện sau 2 giây mất kết nối (bỏ qua lúc đang kết nối lần đầu); dữ liệu sẽ tự gửi lại khi có mạng
  { let everOn = false, tm = null;
    net.onConnection(on => { clearTimeout(tm);
      if (on) { everOn = true; $('netBadge').classList.add('hidden'); }
      else tm = setTimeout(() => $('netBadge').classList.remove('hidden'), everOn ? 2000 : 6000); }); }
  if (net.mode === 'local' || net.emu) {
    const b = $('modeBanner'); b.classList.remove('hidden');
    b.setAttribute('data-i18n', net.emu ? 'emuMode' : 'localMode'); I18N.apply();
  }
  const qrSvg = url => { try { const q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); } catch (e) { return ''; } };
  async function wakeLock() { try { await navigator.wakeLock.request('screen'); } catch (e) {} }

  /* ================= MÁY DẪN (C) ================= */
  async function startHost(room, resume, watch) {
    // watch = khán giả: chỉ xem như máy C, không điều khiển, không ghi dữ liệu, không dùng micro
    let game = {}, teams = {}, drawings = {}, beepCtx = null;
    const meter = new Applause();
    if (!resume) {
      const n = I18N.teamNameCount(), a = Math.floor(Math.random() * n); let b2 = Math.floor(Math.random() * (n - 1)); if (b2 >= a) b2++;
      await net.set(room, '', { created: net.now(), game: { phase: 'lobby', scores: { A: 0, B: 0 } }, teams: { A: { nameIdx: a }, B: { nameIdx: b2 } } });
    }
    if (watch) {
      if (!(await net.get(room, 'game'))) { alert(t_('roomNotFound', { room })); history.replaceState(null, '', location.pathname); return; }
      history.replaceState(null, '', '?watch=' + room); document.body.classList.add('spectator'); $('watchBadge').classList.remove('hidden');
    } else {
      history.replaceState(null, '', '?host=' + room);
      net.presence(room, 'host/online'); // để trang quản trị biết phòng đang có người
    }
    $('roomCode').textContent = room;
    const joinUrl = t => Net.shareUrl(`room=${room}&team=${t}`);
    for (const t of ['A', 'B']) { const a = $('link' + t), url = joinUrl(t); a.href = a.textContent = url; $('qr' + t).innerHTML = qrSvg(url); }
    // Nút "Vào lại" khi đang chơi: QR + link tự vào phòng
    document.querySelectorAll('.qrBtn').forEach(b => b.onclick = () => {
      const t = b.dataset.team, url = joinUrl(t) + '&auto=1';
      $('qrModalTitle').textContent = t_('rejoinTitle', { team: teamName(teams, t) }); $('qrModalHint').textContent = t_('rejoinHint');
      $('qrModalCode').innerHTML = qrSvg(url); $('qrModalLink').href = $('qrModalLink').textContent = url;
      $('qrModal').classList.remove('hidden');
    });
    // Link khán giả: xem giống máy C nhưng không có nút điều khiển
    document.querySelectorAll('.watchBtn').forEach(b => b.onclick = () => {
      const url = Net.shareUrl(`watch=${room}`);
      $('qrModalTitle').textContent = t_('watchTitle'); $('qrModalHint').textContent = t_('watchHint');
      $('qrModalCode').innerHTML = qrSvg(url); $('qrModalLink').href = $('qrModalLink').textContent = url;
      $('qrModal').classList.remove('hidden');
    });
    $('qrModalClose').onclick = () => $('qrModal').classList.add('hidden');
    // Đổi tên đội: bấm vào tên để gõ, 🎲 để lấy tên vui ngẫu nhiên
    document.querySelectorAll('.teamNameEdit').forEach(el => {
      const edit = () => {
        if (watch || el.querySelector('input')) return;
        const t = el.dataset.team, inp = document.createElement('input');
        inp.maxLength = 24; inp.value = teamName(teams, t); el.textContent = ''; el.appendChild(inp); inp.focus(); inp.select();
        let done = false;
        const commit = async ok => { if (done) return; done = true; const v = inp.value.trim();
          el.textContent = teamName(teams, t) + ' ✏️';
          if (ok && v && v !== teamName(teams, t)) await net.set(room, `teams/${t}/name`, v); };
        inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') commit(true); if (e.key === 'Escape') commit(false); };
        inp.onblur = () => commit(true);
      };
      el.onclick = e => { if (e.target === el) edit(); }; el.onkeydown = e => { if (e.target === el && e.key === 'Enter') edit(); };
    });
    document.querySelectorAll('.dice').forEach(b => b.onclick = async () => {
      const t = b.dataset.team, o = t === 'A' ? 'B' : 'A', n = I18N.teamNameCount(), other = teams[o] && teams[o].nameIdx;
      let i; do { i = Math.floor(Math.random() * n); } while (i === other || i === (teams[t] && teams[t].nameIdx));
      await net.update(room, `teams/${t}`, { nameIdx: i, name: null });
    });
    const save = patch => watch ? Promise.resolve() : net.update(room, 'game', patch);
    const beep = (f = 880, d = 0.15) => { if (watch) return; try { beepCtx = beepCtx || new AudioContext(); const o = beepCtx.createOscillator(), g = beepCtx.createGain();
      o.frequency.value = f; g.gain.value = 0.2; o.connect(g); g.connect(beepCtx.destination); o.start(); o.stop(beepCtx.currentTime + d); } catch (e) {} };

    net.on(room, 'teams', v => { teams = v || {}; renderTeams(); });
    net.on(room, 'drawings', v => { drawings = v || {}; renderTeams(); maybeFinishCollect(); });
    net.on(room, 'game', v => { game = v || {}; render(); if (game.phase === 'drawing') pauseBtn(); });

    function renderTeams() {
      // Chỉ cho bắt đầu khi cả hai đội đã vào phòng
      const missing = ['A', 'B'].filter(t => !(teams[t] && teams[t].online));
      $('btnStart').disabled = missing.length > 0;
      for (const t of ['A', 'B']) {
        const on = teams[t] && teams[t].online;
        $('st' + t).className = 'st' + (on ? ' on' : '');
        $('st' + t).textContent = on ? t_('connected') : t_('notJoined');
        if (!$('nm' + t).querySelector('input')) $('nm' + t).textContent = teamName(teams, t) + (watch ? '' : ' ✏️');
        const done = drawings[game.round] && drawings[game.round][t];
        $('d' + t).className = 'st' + (done ? ' done' : on ? ' on' : '');
        const html = done || !on ? `${esc(teamName(teams, t))}: ${done ? t_('submitted') : t_('disconnected')}`
          : `<span>${esc(teamName(teams, t))}</span><span class="drawAnim" title="${t_('drawingNow')}"><svg viewBox="0 0 120 34"><path d="M4,24 C18,4 30,30 44,14 S70,4 80,22 S104,30 116,10"/></svg><span class="pencil">✏️</span></span>`;
        if ($('d' + t).dataset.h !== html) { $('d' + t).dataset.h = html; $('d' + t).innerHTML = html; }
      }
    }

    let lastRendered = '';
    function render() {
      document.querySelectorAll('.rNum').forEach(e => e.textContent = `${game.round || ''}/${game.totalRounds || ''}`);
      const key = [game.phase, game.round, game.revealTeam, game.restartId || ''].join('|');
      if (key === lastRendered && game.phase !== 'reveal') return;
      const changed = key !== lastRendered; lastRendered = key;
      Santa.learn(game.custom); // ảnh tự thêm mà máy này (khán giả) chưa biết
      if (game.phase === 'lobby') show('hostLobby');
      else if (game.phase === 'drawing' || game.phase === 'collect') {
        show('hostDraw');
        const pose = game.order[(game.round - 1) % game.order.length];
        $('modelSvg').innerHTML = Santa.render(pose); $('poseName').textContent = Santa.name(pose); $('poseName').classList.toggle('long', Santa.name(pose).length > 60); document.querySelector('.drawLayout').classList.toggle('wide', Santa.isWide(pose));
        $('btnStopEarly').classList.toggle('hidden', game.phase !== 'drawing'); $('btnPause').classList.toggle('hidden', game.phase !== 'drawing'); $('btnNewPic').classList.toggle('hidden', game.phase !== 'drawing'); resetNewPic();
        if (game.phase === 'collect') { $('timer').textContent = t_('timeUp'); $('timer').classList.remove('warn'); }
      } else if (game.phase === 'reveal') { show('hostReveal'); if (changed) setupReveal(); else updateNextBtn(); }
      else if (game.phase === 'roundEnd' || game.phase === 'final') { show('hostResult'); renderResult(); }
      renderTeams(); if (game.phase === 'drawing') pauseBtn();
    }

    // vòng lặp đồng hồ
    let lastSec = null;
    setInterval(() => {
      if (game.phase !== 'drawing') return;
      if (game.paused) { $('timer').textContent = '⏸ ' + fmt(game.remain); $('timer').classList.remove('warn'); return; }
      const left = game.endsAt - net.now();
      $('timer').textContent = fmt(left); $('timer').classList.toggle('warn', left < 10000);
      const sec = Math.ceil(left / 1000);
      if (sec !== lastSec && sec <= 5 && sec > 0) beep(660);
      lastSec = sec;
      if (left <= 0) { beep(440, 0.6); save({ phase: 'collect', collectAt: net.now() }); }
    }, 200);

    let collectTimer = null;
    function maybeFinishCollect() {
      if (game.phase !== 'collect') return;
      const d = drawings[game.round] || {};
      const go = () => { if (game.phase === 'collect') save({ phase: 'reveal', revealTeam: game.round % 2 ? 'A' : 'B' }); };
      if (d.A && d.B) { clearTimeout(collectTimer); setTimeout(go, 800); }
      else if (!collectTimer) collectTimer = setTimeout(() => { collectTimer = null; go(); }, 8000);
    }
    net.on(room, 'game/phase', p => { if (p === 'collect') { collectTimer = null; setTimeout(maybeFinishCollect, 50); } });

    // Thử micro ở phòng chờ: im lặng một chút để đo nền, rồi vỗ tay thử 5 giây
    let micTesting = false;
    $('btnMicTest').onclick = async () => {
      if (micTesting) return; micTesting = true; $('btnMicTest').disabled = true;
      const msg = $('micMsg'), fill = $('micFill'); msg.className = 'micMsg'; msg.removeAttribute('data-i18n');
      try {
        await meter.init();
        msg.textContent = t_('quiet'); await meter.calibrate(1200);
        msg.textContent = t_('micClapNow');
        const res = await meter.measure(5000, ({ claps, above, remain }) => {
          fill.style.width = Math.min(100, above / 35 * 100) + '%';
          msg.textContent = t_('micLive', { n: claps, s: Math.ceil(remain / 1000) });
        });
        fill.style.width = '0';
        if (res.peak >= 6) { msg.textContent = t_('micOk', { n: res.claps }); msg.classList.add('ok'); }
        else { msg.textContent = t_('micQuiet'); msg.classList.add('bad'); }
      } catch (e) { msg.textContent = t_('micBad', { err: e.message }); msg.classList.add('bad'); }
      micTesting = false; $('btnMicTest').disabled = false;
    };
    $('btnStart').onclick = async () => {
      if (!(teams.A && teams.A.online && teams.B && teams.B.online)) return;
      wakeLock(); beep(880, 0.05);
      try { await meter.init(); } catch (e) { alert(t_('micFail', { err: e.message })); }
      const order = enabledPoses().sort(() => Math.random() - 0.5); // chỉ các hình được chọn trong Cài đặt
      const dur = Math.max(5, Math.round(parseFloat($('setDur').value || 3) * 60));
      await net.set(room, 'drawings', null);
      await net.set(room, 'game', { phase: 'drawing', round: 1, totalRounds: Math.max(1, parseInt($('setRounds').value) || 4),
        duration: dur, measure: Math.max(3, parseInt($('setMeasure').value) || 8), order, custom: customMap(order), endsAt: net.now() + dur * 1000,
        scores: { A: 0, B: 0 }, results: {}, gameId: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) });
    };
    $('btnStopEarly').onclick = () => save({ endsAt: net.now(), paused: false });
    $('btnPause').onclick = () => {
      if (game.phase !== 'drawing') return;
      if (game.paused) save({ paused: false, endsAt: net.now() + (game.remain || 0) });
      else save({ paused: true, remain: Math.max(0, game.endsAt - net.now()) });
    };
    // Chơi lại lượt này với hình khác (khi hình này đã vẽ rồi)
    const resetNewPic = () => $('newPicModal').classList.add('hidden');
    $('btnNewPic').onclick = () => { if (game.phase === 'drawing') $('newPicModal').classList.remove('hidden'); };
    $('newPicNo').onclick = resetNewPic;
    $('newPicYes').onclick = async () => {
      resetNewPic();
      if (game.phase !== 'drawing' || !game.order) return;
      const order = [...game.order], i = (game.round - 1) % order.length;
      // ưu tiên hình chưa chơi (các vị trí sau lượt hiện tại), nếu hết thì lấy bất kỳ hình khác
      const future = []; for (let k = game.round; k < order.length; k++) future.push(k);
      const k = future.length ? future[Math.floor(Math.random() * future.length)] : (i + 1 + Math.floor(Math.random() * (order.length - 1))) % order.length;
      [order[i], order[k]] = [order[k], order[i]];
      try {
        await net.set(room, `drawings/${game.round}`, null);
        await save({ order, endsAt: net.now() + game.duration * 1000, paused: false, remain: null, restartId: Date.now() });
      } catch (e) { alert(e.message); }
    };
    const pauseBtn = () => { $('btnPause').textContent = t_(game.paused ? 'resume' : 'pause'); $('btnPause').classList.toggle('green', !!game.paused); };

    // ---- chấm bài ----
    let measuring = false;
    function setupReveal() {
      const t = game.revealTeam, r = game.round, img = drawings[r] && drawings[r][t];
      const pose = game.order[(r - 1) % game.order.length];
      $('revTeam').textContent = teamName(teams, t); $('revTeam').className = 't' + t;
      $('revImg').classList.toggle('hidden', !img); $('revMissing').classList.toggle('hidden', !!img);
      if (img) $('revImg').src = img;
      $('refSvg').innerHTML = Santa.render(pose);
      const res = (game.results && game.results[r] && game.results[r][t]);
      $('clapNum').textContent = res ? res.claps : 0; $('barFill').style.width = '0';
      $('manualClaps').value = res ? res.claps : '';
      $('meterMsg').className = 'meterMsg'; $('meterMsg').textContent = res ? t_('measured') : t_(watch ? 'watchWaitClap' : 'pressMeasure');
      measuredUI(!!res);
      updateNextBtn();
    }
    function updateNextBtn() {
      const r = game.round, t = game.revealTeam, other = t === 'A' ? 'B' : 'A';
      const res = game.results && game.results[r] || {};
      const b = $('btnNextTeam');
      b.classList.toggle('hidden', !res[t]);
      b.textContent = res[other] ? t_('seeRound') : t_('nextTeam', { team: teamName(teams, other) });
    }
    async function saveClaps(claps) {
      const r = game.round, t = game.revealTeam;
      // cập nhật ngay tại chỗ, không chờ Firebase báo về (tránh nút "Tiếp" không hiện)
      game.results = game.results || {}; game.results[r] = { ...(game.results[r] || {}), [t]: { claps } };
      updateNextBtn();
      await net.set(room, `game/results/${r}/${t}`, { claps });
      updateNextBtn();
    }
    $('btnManual').onclick = async () => { const v = parseInt($('manualClaps').value); if (isNaN(v)) return;
      $('clapNum').textContent = v; await saveClaps(v); measuredUI(true); };
    $('btnMeasure').onclick = async () => {
      if (measuring) return; measuring = true; $('btnMeasure').disabled = true;
      const msg = $('meterMsg');
      try {
        await meter.init();
        if (!meter.calibratedRound || meter.calibratedRound !== game.round) {
          msg.className = 'meterMsg'; msg.textContent = t_('quiet'); net.set(room, 'live', { claps: 0, above: 0, k: 'quiet', r: game.round, t: game.revealTeam, at: Date.now() }).catch(() => {});
          await meter.calibrate(1500); meter.calibratedRound = game.round;
        }
        for (const c of ['3', '2', '1']) { msg.className = 'meterMsg go'; msg.textContent = c; beep(600); await new Promise(r => setTimeout(r, 800)); }
        msg.textContent = t_('clapNow'); beep(1000, 0.3);
        let shown = 0, lastLive = 0;
        const live = (claps, above, k, p) => net.set(room, 'live', { claps, above, k, p: p || null, r: game.round, t: game.revealTeam, at: Date.now() }).catch(() => {});
        live(0, 0, 'clapNow');
        const res = await meter.measure(game.measure * 1000, ({ claps, above, remain }) => {
          if (Date.now() - lastLive > 250) { lastLive = Date.now(); live(claps, above, 'secLeft', { s: Math.ceil(remain / 1000) }); }
          $('clapNum').textContent = claps;
          $('barFill').style.width = Math.min(100, above / 35 * 100) + '%';
          while (shown < claps) { shown += 3; spawnClap(); }
          msg.className = 'meterMsg'; msg.textContent = t_('secLeft', { s: Math.ceil(remain / 1000) });
        });
        $('barFill').style.width = '0'; msg.textContent = t_('result', { n: res.claps }); beep(1200, 0.2);
        live(res.claps, 0, 'result', { n: res.claps });
        $('manualClaps').value = res.claps;
        await saveClaps(res.claps);
        measuredUI(true);
      } catch (e) { msg.textContent = t_('micErr', { err: e.message }); $('hostReveal').classList.add('micFail'); }
      measuring = false; $('btnMeasure').disabled = false;
    };
    // Đã đo xong: ẩn nút đo to, chỉ còn nút "Tiếp" nổi bật; "Đo lại" là nút nhỏ phòng khi cần
    function measuredUI(done) {
      $('btnMeasure').classList.toggle('hidden', done); $('btnMeasure').disabled = false;
      $('btnRemeasure').classList.toggle('hidden', !done);
    }
    $('btnRemeasure').onclick = () => { measuredUI(false); $('btnMeasure').click(); };
    function spawnClap() {
      const p = document.createElement('div'); p.className = 'clapP'; p.textContent = Math.random() < .8 ? '👏' : '🎉';
      p.style.left = Math.random() * 95 + '%'; $('clapRain').appendChild(p); setTimeout(() => p.remove(), 1700);
    }
    $('btnNextTeam').onclick = async () => {
      const r = game.round, t = game.revealTeam, other = t === 'A' ? 'B' : 'A';
      const res = (game.results && game.results[r]) || {};
      if (!res[other]) return save({ revealTeam: other });
      const a = res.A ? res.A.claps : 0, b = res.B ? res.B.claps : 0;
      const winner = a > b ? 'A' : b > a ? 'B' : 'draw';
      const scores = { ...(game.scores || { A: 0, B: 0 }) };
      if (winner !== 'draw') scores[winner] = (scores[winner] || 0) + 1;
      await net.set(room, `game/results/${r}/winner`, winner);
      await save({ phase: r >= game.totalRounds ? 'final' : 'roundEnd', scores, revealTeam: null });
    };
    // khán giả: nhận số tiếng vỗ tay trực tiếp từ máy C
    if (watch) { let wShown = 0;
      net.on(room, 'live', v => {
        if (!v || game.phase !== 'reveal' || v.r !== game.round || v.t !== game.revealTeam) return;
        $('clapNum').textContent = v.claps || 0; $('barFill').style.width = Math.min(100, (v.above || 0) / 35 * 100) + '%';
        const m = $('meterMsg'); m.className = 'meterMsg'; m.textContent = t_(v.k, v.p || undefined);
        if (v.k === 'clapNow' || (v.claps || 0) < wShown) wShown = 0;
        while (wShown < (v.claps || 0)) { wShown += 3; spawnClap(); }
      });
    }
    net.on(room, 'game/results', v => { if (v) game.results = v; if (game.phase === 'reveal') updateNextBtn(); });

    let quietFx = false;
    window.addEventListener('langchange', () => {
      renderTeams();
      if (game.phase === 'drawing') pauseBtn();
      lastRendered = ''; quietFx = true; if (!measuring) render(); else renderTeams(); quietFx = false;
      if (game.phase === 'reveal') updateNextBtn();
    });
    function renderResult() {
      const r = game.round, res = (game.results && game.results[r]) || {}, sc = game.scores || { A: 0, B: 0 };
      const final = game.phase === 'final';
      for (const t of ['A', 'B']) {
        const col = $('res' + t), img = drawings[r] && drawings[r][t];
        col.querySelector('h2').textContent = teamName(teams, t);
        col.querySelector('img').src = img || 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><text x="200" y="160" text-anchor="middle" font-size="24">' + t_('noImg') + '</text></svg>');
        col.querySelector('.claps').textContent = final ? t_('roundsWon', { n: sc[t] || 0 }) : `${res[t] ? res[t].claps : 0} 👏`;
        const win = final ? (sc[t] > sc[t === 'A' ? 'B' : 'A']) : res.winner === t;
        col.classList.toggle('win', !!win);
        const cg = col.querySelector('.congrats'), box = col;
        if (win) { cg.textContent = final ? t_('congratsChamp') : I18N.pick('congrats'); cg.classList.remove('hidden');
          if (!quietFx) Fireworks.start(box, final ? 10000 : 6000); }
        else { cg.classList.add('hidden'); Fireworks.stop(box); }
      }
      if (final) {
        const w = sc.A > sc.B ? 'A' : sc.B > sc.A ? 'B' : null;
        $('resTitle').textContent = w ? t_('champion', { team: teamName(teams, w) }) : t_('drawAll');
        $('scoreLine').textContent = t_('finalScore', { a: sc.A || 0, b: sc.B || 0 }) +
          (res.A || res.B ? t_('lastRound', { a: res.A ? res.A.claps : 0, b: res.B ? res.B.claps : 0 }) : '');
        $('btnNextRound').textContent = t_('playAgain');
        if (w && !quietFx) for (let i = 0; i < 40; i++) setTimeout(spawnClapRes, i * 60);
      } else {
        $('resTitle').textContent = res.winner === 'draw' ? t_('roundDraw', { r }) : t_('roundWin', { r, team: teamName(teams, res.winner) });
        $('scoreLine').textContent = t_('score', { A: teamName(teams, 'A'), a: sc.A || 0, b: sc.B || 0, B: teamName(teams, 'B') });
        $('btnNextRound').textContent = t_('nextRound', { r: r + 1 });
      }
      // hiển thị hình của round này (ở chung cuộc: round cuối)
    }
    function spawnClapRes() { const p = document.createElement('div'); p.className = 'clapP'; p.textContent = ['🎉', '🎅', '⭐', '🎁'][Math.floor(Math.random() * 4)];
      p.style.left = Math.random() * 95 + '%'; p.style.position = 'fixed'; document.body.appendChild(p); setTimeout(() => p.remove(), 1700); }
    $('btnNextRound').onclick = async () => {
      if (game.phase === 'final') { await net.set(room, 'drawings', null); return net.set(room, 'game', { phase: 'lobby', scores: { A: 0, B: 0 } }); }
      const r = game.round + 1;
      await save({ phase: 'drawing', round: r, endsAt: net.now() + game.duration * 1000, paused: false });
    };
  }

  /* ================= MÁY VẼ (A / B) ================= */
  async function startPlayer(room, team, name) {
    const game0 = await net.get(room, 'game');
    if (!game0) throw new Error(t_('roomNotFound', { room }));
    history.replaceState(null, '', `?room=${room}&team=${team}`);
    if (name) await net.set(room, `teams/${team}/name`, name);
    net.presence(room, `teams/${team}/online`);
    show('player'); wakeLock();
    const board = new Board($('board'));
    let game = {}, teams = {}, myRound = null, submitted = {}, myRestart, myGame;
    const pTeam = $('pTeam'); pTeam.className = 'pTeam ' + team;
    const fit = () => { const w = $('board').parentElement, W = w.clientWidth, H = w.clientHeight;
      const s = Math.min(W / 4, H / 3); $('board').style.width = s * 4 + 'px'; $('board').style.height = s * 3 + 'px'; };
    window.addEventListener('resize', fit); fit();
    if (window.ResizeObserver) new ResizeObserver(fit).observe($('board').parentElement);

    const toolBtns = () => document.querySelectorAll('.tools [data-w], #bEraser, #bFill');
    document.querySelectorAll('.tools [data-w]').forEach(b => b.onclick = () => {
      toolBtns().forEach(x => x.classList.remove('on')); b.classList.add('on'); board.width = +b.dataset.w; board.eraser = false; board.fillMode = false; });
    let lastW = document.querySelector('.tools [data-w].on');
    document.querySelectorAll('.tools [data-w]').forEach(b => b.addEventListener('click', () => lastW = b));
    $('bEraser').onclick = () => { toolBtns().forEach(x => x.classList.remove('on')); $('bEraser').classList.add('on'); board.eraser = true; board.fillMode = false; };
    $('bFill').onclick = () => { toolBtns().forEach(x => x.classList.remove('on')); $('bFill').classList.add('on'); board.fillMode = true; board.eraser = false; };
    // Bảng màu bên trái
    const COLORS = ['#1d1d1d', '#7a7a7a', '#e53935', '#ff7a1a', '#ffc83d', '#7cd84a', '#1e9e4a', '#39b8ff', '#2f5bff', '#8b5cf6', '#ff6fb5', '#8d5a2b', '#f6c7a1', '#ffffff'];
    $('palette').innerHTML = COLORS.map(c => `<button class="swatch${c === '#1d1d1d' ? ' on' : ''}" data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('');
    board.color = '#1d1d1d';
    $('palette').onclick = e => { const b = e.target.closest('.swatch'); if (!b) return;
      document.querySelectorAll('.swatch').forEach(x => x.classList.remove('on')); b.classList.add('on'); board.color = b.dataset.c;
      if (board.eraser) { board.eraser = false; $('bEraser').classList.remove('on'); (lastW || document.querySelector('.tools [data-w]')).classList.add('on'); } };
    // Chỉ hiện tuỳ chọn "bỏ qua chạm tay" khi máy thật sự dùng bút cảm ứng
    board.onpen = () => $('penOpt').classList.remove('hidden');
    board.width = 8;
    $('bUndo').onclick = () => board.undo();
    $('bClear').onclick = () => { if (board.isEmpty()) return; if ($('bClear').dataset.arm) { board.clear(); delete $('bClear').dataset.arm; $('bClear').textContent = t_('clear'); }
      else { $('bClear').dataset.arm = 1; $('bClear').textContent = t_('clearConfirm'); setTimeout(() => { delete $('bClear').dataset.arm; $('bClear').textContent = t_('clear'); }, 2500); } };
    $('bPenOnly').onchange = e => board.penOnly = e.target.checked;
    $('bFull').onclick = () => { const d = document.documentElement; (document.fullscreenElement ? document.exitFullscreen() : (d.requestFullscreen || d.webkitRequestFullscreen || (() => {})).call(d)); setTimeout(fit, 300); };

    const overlay = html => { $('pOverlay').classList.toggle('hidden', !html); if (html) $('pMsg').innerHTML = html; };
    // gameId: mỗi ván mới có khoá riêng, để "Chơi lại" không nạp nét vẽ cũ của cùng số vòng
    const keyPrefix = () => `santa-strokes:${room}:${team}:`;
    const saveKey = () => `${keyPrefix()}${game.gameId || ''}:${game.round}`;
    const purgeSaved = () => { try { Object.keys(localStorage).filter(k => k.startsWith(keyPrefix())).forEach(k => localStorage.removeItem(k)); } catch (e) {} };
    board.onchange = () => { try { localStorage.setItem(saveKey(), board.serialize()); } catch (e) {} };
    async function submit() {
      const r = game.round; if (!r || submitted[r]) return; submitted[r] = true;
      // vào lại sau khi đã nộp: không ghi đè bài đã gửi
      if (board.isEmpty() && await net.get(room, `drawings/${r}/${team}`)) { render(); return; }
      board.enabled = false; overlay(t_('sending'));
      await net.set(room, `drawings/${r}/${team}`, board.exportImage());
      render();
    }
    net.on(room, 'teams', v => { teams = v || {}; pTeam.textContent = teamName(teams, team); });
    net.on(room, 'game', v => { game = v || {}; render(); });
    function render() {
      const p = game.phase, r = game.round, me = teamName(teams, team);
      // ván mới (về sảnh, hoặc máy ngủ lỡ mất sảnh rồi gặp gameId khác): xoá bảng vẽ và nét đã lưu
      const newGame = p !== 'lobby' && game.gameId && myGame && game.gameId !== myGame;
      if (p === 'lobby' || newGame) { submitted = {}; myRound = null; if (!board.isEmpty()) board.clear(); purgeSaved(); }
      if (p !== 'lobby' && game.gameId) myGame = game.gameId;
      if (p === 'drawing') { // người dẫn đổi hình: xoá bảng vẽ, vẽ lại từ đầu
        const rid = game.restartId || 0;
        if (myRound === r && myRestart !== rid) { board.clear(); localStorage.removeItem(saveKey()); submitted[r] = false; }
        myRestart = rid;
      }
      if (p === 'drawing') {
        if (myRound !== r) { myRound = r; const sv = localStorage.getItem(saveKey()); sv ? board.load(sv) : board.clear(); }
        if (!submitted[r]) {
          if (game.paused) { board.enabled = false; overlay(t_('pausedP')); $('pTimer').textContent = '⏸ ' + fmt(game.remain); return; }
          board.enabled = true; overlay(null); return; }
      }
      if (p === 'collect' && !submitted[r]) { if (myRound !== r) { myRound = r; const sv = localStorage.getItem(saveKey()); sv ? board.load(sv) : board.clear(); } submit(); return; }
      board.enabled = false; $('pTimer').textContent = '';
      const res = game.results && game.results[r];
      if (p === 'lobby' || !p) overlay(t_('waitStart', { team: esc(me), room: esc(room) }));
      else if (p === 'drawing' || p === 'collect') overlay(t_('waitOthers'));
      else if (p === 'reveal') overlay(game.revealTeam === team ? t_('judgingYou') : t_('judgingOther'));
      else if (p === 'roundEnd') overlay(res && res.winner === team ? t_('youWinRound', { r }) : res && res.winner === 'draw' ? t_('roundDrawP', { r }) : t_('loseRound', { r })) ;
      else if (p === 'final') { const sc = game.scores || {}; const o = team === 'A' ? 'B' : 'A';
        overlay(sc[team] > sc[o] ? t_('youChamp') : sc[team] < sc[o] ? t_('otherChamp') : t_('drawP')); }
    }
    window.addEventListener('langchange', () => { pTeam.textContent = teamName(teams, team); render(); });
    setInterval(() => {
      if (game.phase !== 'drawing' || game.paused) return;
      const left = game.endsAt - net.now();
      $('pTimer').textContent = '⏱ ' + fmt(left);
      if (left <= 0) submit();
    }, 250);
  }

  /* ================= Cài đặt: chọn hình ================= */
  // Lưu trên máy này (máy C) danh sách hình KHÔNG dùng (số = hình có sẵn, "c:..."/"u:..." = ảnh tự thêm),
  // để hình mới thêm sau này mặc định được chọn
  const getOff = () => { try { return JSON.parse(localStorage.getItem('santa-poses-off')) || []; } catch (e) { return []; } };
  const setOff = a => localStorage.setItem('santa-poses-off', JSON.stringify(a));
  function enabledPoses() { const off = getOff(), all = Santa.ids(), on = all.filter(i => !off.includes(i)); return on.length ? on : all; }
  // Tên + đường dẫn của ảnh tự thêm có trong lượt chơi, gửi kèm để khán giả cũng hiện được
  function customMap(order) { const a = order.filter(i => typeof i === 'string').map(id => ({ id, ...Santa.info(id) })).filter(c => c.src); return a.length ? a : null; }
  let needOneMsg = false, curGrp = 'easy';
  const grpOf = id => Santa.groups.find(g => g.id === id);
  const GRP_LBL = { easy: 'grpEasy', medium: 'grpMedium', custom: 'grpCustom' };
  function renderSettings() {
    const off = getOff(), all = Santa.ids(), n = all.length, on = all.filter(i => !off.includes(i)).length;
    $('setSub').textContent = needOneMsg ? t_('picNeedOne') : t_('picSub', { n: on, t: n });
    $('setSub').classList.toggle('warn', needOneMsg);
    $('grpTabs').innerHTML = Santa.groups.map(g => { const k = g.ids.filter(i => !off.includes(i)).length;
      return `<div class="grpTab${g.id === curGrp ? ' on' : ''}" data-g="${g.id}"><input type="checkbox" data-grp="${g.id}"${k ? ' checked' : ''}${g.ids.length ? '' : ' disabled'}>` +
        `<span class="gName">${t_(GRP_LBL[g.id])}</span><span class="cnt">${t_('grpCount', { n: k, t: g.ids.length })}</span></div>`; }).join('');
    Santa.groups.forEach(g => { const k = g.ids.filter(i => !off.includes(i)).length, cb = $('grpTabs').querySelector(`[data-grp="${g.id}"]`); cb.indeterminate = k > 0 && k < g.ids.length; });
    const cu = curGrp === 'custom';
    $('cuBar').classList.toggle('hidden', !cu);
    $('poseGrid').className = 'poseGrid grp-' + curGrp;
    $('poseGrid').innerHTML = grpOf(curGrp).ids.map(i => { const sel = !off.includes(i), link = typeof i === 'string' && i.startsWith('u:');
      return `<label class="poseCard${sel ? '' : ' off'}${cu ? ' custom' : ''}">` +
        (cu ? `<button class="cuDel" data-del="${esc(i)}" title="${esc(t_('delete'))}">🗑️</button>` + (link ? `<span class="cuTag" title="${esc(t_('cuLinkTag'))}">🔗</span>` : '') : '') +
        `<div class="pic">${Santa.render(i)}</div><div class="cap"><input type="checkbox" data-i="${esc(i)}"${sel ? ' checked' : ''}> <span>${esc(Santa.name(i))}</span></div></label>`; }).join('') +
      (cu && !grpOf('custom').ids.length ? `<div class="cuEmpty">${esc(t_('cuEmpty'))}</div>` : '');
    if (cu) renderCuFolder();
  }
  const saveOff = off => { needOneMsg = Santa.ids().every(i => off.includes(i)); return needOneMsg; };
  const idOf = v => /^\d+$/.test(v) ? +v : v; // số = hình có sẵn, chuỗi = ảnh tự thêm
  $('poseGrid').onchange = e => { const c = e.target.closest('input[data-i]'); if (!c) return;
    const i = idOf(c.dataset.i); let off = getOff().filter(x => x !== i); if (!c.checked) off.push(i);
    if (saveOff(off)) off = off.filter(x => x !== i); // luôn giữ ít nhất 1 hình
    setOff(off); renderSettings(); };
  $('grpTabs').onclick = e => { const cb = e.target.closest('input[data-grp]'), tab = e.target.closest('.grpTab'); if (!tab) return;
    const g = grpOf(tab.dataset.g);
    if (cb) { const ids = g.ids; let off = getOff().filter(x => !ids.includes(x)); if (!cb.checked) off = off.concat(ids);
      if (saveOff(off)) off = off.filter(x => !ids.includes(x)); setOff(off); }
    curGrp = g.id; cuMsg(''); renderSettings(); };
  $('picAll').onclick = () => { needOneMsg = false; setOff([]); renderSettings(); };
  $('picNone').onclick = () => { needOneMsg = true; setOff(Santa.ids().slice(1)); renderSettings(); };
  $('btnSettings').onclick = async () => { if ((document.body.dataset.screen || 'home') !== 'home') return; needOneMsg = false; curGrp = 'easy'; cuMsg('');
    renderSettings(); show('settings');
    // tải lại danh sách ảnh tự thêm (có thể vừa chép thêm ảnh vào thư mục)
    await Santa.loadCustom();
    try { const d = await CustomPics.folder(); if (d) await CustomPics.sync(d); } catch (e) {}
    if (document.body.dataset.screen === 'settings') renderSettings(); };
  $('setBack').onclick = () => show('home');
  window.addEventListener('langchange', () => { if (document.body.dataset.screen === 'settings') renderSettings(); });

  /* ---- Ảnh của bạn: thêm ảnh từ máy tính hoặc từ URL, lưu vào thư mục assets/custom ---- */
  const cuMsg = (key, p, cls) => { $('cuMsg').textContent = key ? t_(key, p) : ''; $('cuMsg').className = 'cuMsg ' + (cls || ''); };
  async function renderCuFolder() {
    if (!CustomPics.supported) { $('cuFolder').textContent = t_('cuNoFs'); $('cuFolderBtn').classList.add('hidden'); $('cuPick').disabled = $('cuUrlAdd').disabled = true; return; }
    const d = await CustomPics.folder().catch(() => null);
    $('cuFolder').textContent = d ? t_('cuFolderOn', { name: d.name }) : t_('cuFolderOff');
    $('cuFolderBtn').textContent = t_(d ? 'cuFolderChange' : 'cuFolderPick');
  }
  let cuBusy = false;
  async function cuRun(fn) { // chạy một thao tác và báo lỗi dễ hiểu
    if (cuBusy) return; cuBusy = true; $('cuPick').disabled = $('cuUrlAdd').disabled = true; cuMsg('cuSaving');
    try { await fn(); }
    catch (e) { if (e.name === 'AbortError') cuMsg(''); else cuMsg({ noFolder: 'cuErrFolder', notImage: 'cuErrImage', urlBad: 'cuErrUrl' }[e.message] || 'cuErr', { err: e.message }, 'bad'); }
    cuBusy = false; $('cuPick').disabled = $('cuUrlAdd').disabled = false; renderSettings();
  }
  async function afterAdd(id, n, linked) {
    const ok = await CustomPics.servedOk(id); // máy chủ trang có thấy ảnh không (chọn nhầm thư mục thì không)
    cuMsg(!ok ? 'cuNotServed' : linked ? 'cuLinked' : 'cuSaved', { n, name: CustomPics.folderName() }, ok ? 'ok' : 'bad');
  }
  // Cần quyền ghi thư mục trước. Lần đầu: bấm nút sẽ hỏi chọn thư mục (hộp chọn ảnh mở ở lần bấm sau).
  async function needFolder() {
    if (await CustomPics.folder()) return true;
    const d = await CustomPics.folder({ ask: true }).catch(e => { if (e.name !== 'AbortError') cuMsg('cuErr', { err: e.message }, 'bad'); return null; });
    if (d) { await CustomPics.sync(d).catch(() => {}); renderSettings(); cuMsg('cuFolderReady', { name: d.name }, 'ok'); }
    return false;
  }
  const IMG_FILE = f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|svg|avif|bmp)$/i.test(f.name);
  function addFiles(list) {
    const files = [...list].filter(IMG_FILE); if (!files.length) return cuMsg('cuErrImage', null, 'bad');
    return cuRun(async () => { const name = files.length === 1 ? $('cuName').value : ''; let id;
      for (const f of files) id = await CustomPics.addFile(f, name);
      $('cuName').value = ''; await afterAdd(id, files.length, false); });
  }
  function addUrl(url) {
    return cuRun(async () => { const r = await CustomPics.addUrl(url, $('cuName').value);
      $('cuUrl').value = ''; $('cuName').value = ''; await afterAdd(r.id, 1, r.linked); });
  }
  $('cuPick').onclick = async () => { cuMsg(''); if (await needFolder()) $('cuFile').click(); };
  $('cuFile').onchange = () => { const f = $('cuFile').files; if (f.length) addFiles(f); $('cuFile').value = ''; };
  $('cuUrlAdd').onclick = async () => { cuMsg(''); const u = $('cuUrl').value.trim(); if (!u) { $('cuUrl').focus(); return cuMsg('cuErrUrl', null, 'bad'); }
    if (await CustomPics.folder({ ask: true }).catch(() => null)) addUrl(u); };
  $('cuUrl').onkeydown = e => { if (e.key === 'Enter') $('cuUrlAdd').click(); };
  $('cuFolderBtn').onclick = async () => { try { const d = await CustomPics.folder({ ask: true, pick: true }); await CustomPics.sync(d); renderSettings(); cuMsg('cuFolderReady', { name: d.name }, 'ok'); }
    catch (e) { if (e.name !== 'AbortError') cuMsg('cuErr', { err: e.message }, 'bad'); } };
  $('poseGrid').addEventListener('click', async e => { const b = e.target.closest('[data-del]'); if (!b) return; e.preventDefault();
    const id = b.dataset.del; if (!(await confirmBox(t_('cuDelTitle'), Santa.name(id)))) return;
    cuRun(async () => { await CustomPics.remove(id); setOff(getOff().filter(x => x !== id)); cuMsg(''); }); });
  // Kéo thả ảnh (hoặc ảnh từ trang web khác) vào khung
  $('poseGrid').addEventListener('dragover', e => { if (curGrp !== 'custom') return; e.preventDefault(); $('poseGrid').classList.add('drop'); });
  $('poseGrid').addEventListener('dragleave', () => $('poseGrid').classList.remove('drop'));
  $('poseGrid').addEventListener('drop', async e => { if (curGrp !== 'custom') return; e.preventDefault(); $('poseGrid').classList.remove('drop');
    if (!(await CustomPics.folder())) return cuMsg('cuErrFolder', null, 'bad');
    const files = e.dataTransfer.files, url = (e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain') || '').split('\n')[0].trim();
    if (files && files.length) addFiles(files); else if (url) addUrl(url); });

  /* ================= Hướng dẫn ================= */
  const HELP_IMG = ['home', 'lobby', 'join', 'draw', 'board', 'reveal', 'result', 'watch'];
  let helpI = 0;
  const helpSrc = i => `img/help/${HELP_IMG[i]}-${I18N.lang}.jpg?v=1`;
  function renderHelp() {
    const steps = t_('helpSteps'), st = steps[helpI];
    $('helpImg').src = helpSrc(helpI);
    $('helpNum').textContent = t_('helpStep', { n: helpI + 1, t: steps.length });
    $('helpH').textContent = st.t; $('helpUl').innerHTML = st.b.map(x => `<li>${x}</li>`).join('');
    $('helpDots').innerHTML = steps.map((_, i) => `<button class="dot${i === helpI ? ' on' : ''}" data-i="${i}" aria-label="${i + 1}"></button>`).join('');
    $('helpPrev').disabled = helpI === 0; $('helpNext').disabled = helpI === steps.length - 1;
    [helpI - 1, helpI + 1].forEach(i => { if (i >= 0 && i < HELP_IMG.length) new Image().src = helpSrc(i); }); // tải trước ảnh kế bên
  }
  const helpGo = d => { helpI = Math.max(0, Math.min(HELP_IMG.length - 1, helpI + d)); renderHelp(); };
  $('btnHelp').onclick = () => { if (!['home', 'settings'].includes(document.body.dataset.screen || 'home')) return; helpI = 0; renderHelp(); show('help'); };
  $('helpBack').onclick = () => show('home');
  $('helpPrev').onclick = () => helpGo(-1); $('helpNext').onclick = () => helpGo(1);
  $('helpDots').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { helpI = +b.dataset.i; renderHelp(); } };
  window.addEventListener('keydown', e => { if (document.body.dataset.screen !== 'help') return; if (e.key === 'ArrowRight') helpGo(1); if (e.key === 'ArrowLeft') helpGo(-1); });
  { let sx = null; const card = document.querySelector('.helpCard'); // vuốt trái/phải trên iPad
    card.addEventListener('pointerdown', e => { sx = e.clientX; });
    card.addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 60) helpGo(e.clientX < sx ? 1 : -1); sx = null; }); }
  window.addEventListener('langchange', () => { if (document.body.dataset.screen === 'help') renderHelp(); });

  /* ================= Trang quản trị ================= */
  // Mật khẩu chỉ là khoá nhẹ (kiểm tra trong trình duyệt). Đổi mật khẩu: thay bằng SHA-256 của mật khẩu mới
  // (ví dụ: echo -n 'matkhaumoi' | shasum -a 256). Mặc định: dvf2026
  const ADMIN_HASH = '509fedfcaa30417b48e34025ae1d6f007e4cfd063ce805cbee1d80596f20408a';
  const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
  const curScreen = () => document.body.dataset.screen || 'home';
  const confirmBox = (title, text) => new Promise(ok => {
    $('cfTitle').textContent = title; $('cfText').textContent = text; $('confirmModal').classList.remove('hidden');
    const done = v => { $('confirmModal').classList.add('hidden'); ok(v); };
    $('cfYes').onclick = () => done(true); $('cfNo').onclick = () => done(false);
  });
  let admRooms = [], admTimer = null; const admSel = new Set();
  const isActive = r => !!((r.host && r.host.online) || (r.teams && ((r.teams.A && r.teams.A.online) || (r.teams.B && r.teams.B.online))));
  function askAdmin() {
    if (sessionStorage.getItem('santa-admin') === ADMIN_HASH) return openAdmin();
    $('pwIn').value = ''; $('pwErr').textContent = ''; $('pwModal').classList.remove('hidden'); setTimeout(() => $('pwIn').focus(), 50);
  }
  $('btnAdmin').onclick = () => {
    if (curScreen() === 'admin') return;
    // đang chơi thì mở trang quản trị ở tab mới để không làm gián đoạn ván chơi
    if (curScreen() !== 'home') { window.open(location.href.split('?')[0] + '?admin=1', '_blank'); return; }
    askAdmin();
  };
  $('pwOk').onclick = async () => {
    if (await sha($('pwIn').value) === ADMIN_HASH) { sessionStorage.setItem('santa-admin', ADMIN_HASH); $('pwModal').classList.add('hidden'); openAdmin(); }
    else { $('pwErr').textContent = t_('wrongPw'); $('pwIn').select(); }
  };
  $('pwIn').onkeydown = e => { if (e.key === 'Enter') $('pwOk').click(); };
  $('pwCancel').onclick = () => { $('pwModal').classList.add('hidden'); if (params.get('admin')) history.replaceState(null, '', location.pathname); };
  async function openAdmin() {
    show('admin'); history.replaceState(null, '', '?admin=1');
    await admLoad(); clearInterval(admTimer);
    admTimer = setInterval(() => { if (curScreen() === 'admin') admLoad(); }, 10000);
  }
  async function admLoad() {
    try { admRooms = await net.listRooms(); $('admErr').textContent = ''; }
    catch (e) { $('admErr').textContent = t_('admLoadErr') + ' (' + e.message + ')'; return; }
    admRooms.sort((a, b) => (isActive(b) - isActive(a)) || ((b.created || 0) - (a.created || 0)));
    admRender();
  }
  function admRender() {
    const loc = { vi: 'vi-VN', en: 'en-GB', de: 'de-DE', fr: 'fr-FR' }[I18N.lang] || undefined;
    const fmtD = ms => ms ? new Date(ms).toLocaleString(loc, { dateStyle: 'short', timeStyle: 'short' }) : '–';
    for (const c of [...admSel]) if (!admRooms.some(r => r.code === c)) admSel.delete(c);
    $('admSummary').textContent = t_('admSummary', { n: admRooms.length, a: admRooms.filter(isActive).length });
    const dot = (x, lbl) => `<span class="dot${x ? ' on' : ''}">${lbl}</span>`;
    $('admTable').tBodies[0].innerHTML = admRooms.length ? admRooms.map(r => {
      const on = isActive(r), tm = r.teams || {}, code = esc(r.code);
      const ph = r.phase ? t_('ph_' + r.phase) + (r.round && r.totalRounds && r.phase !== 'lobby' ? ` (${r.round}/${r.totalRounds})` : '') : '–';
      return `<tr class="${on ? 'active' : ''}"><td><input type="checkbox" class="admChk" data-code="${code}"${admSel.has(r.code) ? ' checked' : ''}></td>
        <td class="code">${code}</td><td><span class="badge ${on ? 'on' : 'off'}">${t_(on ? 'admActive' : 'admIdle')}</span></td>
        <td class="who">${dot(r.host && r.host.online, 'C')}${dot(tm.A && tm.A.online, 'A')}${dot(tm.B && tm.B.online, 'B')}</td>
        <td>${esc(ph)}</td><td>${fmtD(r.created)}</td>
        <td class="jump"><a class="jumpBtn" target="_blank" href="?host=${code}" title="${esc(t_('admOpenHost'))}">🖥️ C</a><a class="jumpBtn tA" target="_blank" href="?room=${code}&team=A&auto=1">✏️ A</a><a class="jumpBtn tB" target="_blank" href="?room=${code}&team=B&auto=1">✏️ B</a><a class="jumpBtn" target="_blank" href="?watch=${code}">👀</a></td>
        <td><button class="danger small admDel" data-code="${code}">🗑️ ${t_('delete')}</button></td></tr>`;
    }).join('') : `<tr><td colspan="8" class="empty">${t_('admEmpty')}</td></tr>`;
    $('admAll').checked = admRooms.length > 0 && admSel.size === admRooms.length;
    $('admDelSel').disabled = !admSel.size; $('admDelSel').textContent = t_('deleteSelected', { n: admSel.size });
  }
  async function admDelete(codes) {
    if (!codes.length) return;
    const act = codes.filter(c => isActive(admRooms.find(r => r.code === c) || {})).length;
    const ok = await confirmBox(t_('admDelTitle', { n: codes.length }), t_('admDelText', { rooms: codes.join(', ') }) + (act ? ' ' + t_('admDelActive', { n: act }) : ''));
    if (!ok) return;
    try { await Promise.all(codes.map(c => net.removeRoom(c))); codes.forEach(c => admSel.delete(c)); }
    catch (e) { $('admErr').textContent = t_('admDelErr') + ' (' + e.message + ')'; }
    admLoad();
  }
  $('admTable').onchange = e => { const c = e.target.closest('.admChk'); if (!c) return; c.checked ? admSel.add(c.dataset.code) : admSel.delete(c.dataset.code); admRender(); };
  $('admAll').onchange = e => { admSel.clear(); if (e.target.checked) admRooms.forEach(r => admSel.add(r.code)); admRender(); };
  $('admTable').onclick = e => { const b = e.target.closest('.admDel'); if (b) admDelete([b.dataset.code]); };
  $('admDelSel').onclick = () => admDelete([...admSel]);
  $('admRefresh').onclick = admLoad;
  $('admBack').onclick = () => { clearInterval(admTimer); history.replaceState(null, '', location.pathname); show('home'); };
  window.addEventListener('langchange', () => { if (curScreen() === 'admin') admRender(); });

  /* ================= Điều hướng ================= */
  const genCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 4; i++) s += A[Math.floor(Math.random() * A.length)]; return s; };
  $('btnCreate').onclick = () => startHost(genCode(), false);
  $('btnJoin').onclick = async () => {
    const room = $('inRoom').value.trim().toUpperCase(), team = document.querySelector('input[name=team]:checked').value;
    if (!room) return $('joinErr').textContent = t_('enterRoom');
    try { $('joinErr').textContent = ''; await startPlayer(room, team); }
    catch (e) { $('joinErr').textContent = e.message; }
  };
  if (params.get('admin')) askAdmin();
  else if (params.get('watch')) startHost(params.get('watch').toUpperCase(), true, true);
  else if (params.get('host')) startHost(params.get('host').toUpperCase(), true);
  else if (params.get('room')) {
    $('inRoom').value = params.get('room').toUpperCase();
    const t = params.get('team'); if (t === 'A' || t === 'B') document.querySelector(`input[name=team][value=${t}]`).checked = true;
    if (t === 'A' || t === 'B') { // vào bằng QR / link: chỉ chào, không cần sửa mã phòng và đội
      const room = params.get('room').toUpperCase();
      let tms = null;
      const showWelcome = () => { $('welcome').innerHTML = t_('welcome', { room: esc(room), team: `<span class="t${t}">${esc(teamName(tms, t))}</span>` }); };
      net.get(room, 'teams').then(v => { tms = v; showWelcome(); }).catch(() => {});
      $('joinCard').classList.add('fromLink'); $('welcome').classList.remove('hidden'); showWelcome();
      window.addEventListener('langchange', showWelcome);
    }
    if (params.get('auto') && (t === 'A' || t === 'B')) $('btnJoin').click();
    else if (t === 'A' || t === 'B') { // vào bằng QR: tự vào phòng sau 10 giây, có đếm lùi
      let left = 10; const box = $('autoJoin'); box.classList.remove('hidden');
      const tick = () => { box.innerHTML = t_('autoJoin', { s: `<b>${left}</b>` }); };
      tick(); window.addEventListener('langchange', tick);
      const iv = setInterval(() => {
        if (document.body.dataset.screen && document.body.dataset.screen !== 'home') { clearInterval(iv); return; }
        left--; tick();
        if (left <= 0) { clearInterval(iv); box.classList.add('hidden'); $('btnJoin').click(); }
      }, 1000);
      $('btnJoin').addEventListener('click', () => { clearInterval(iv); box.classList.add('hidden'); });
    }
  }
})();
