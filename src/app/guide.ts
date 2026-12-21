/* ================= Chơi online: MÁY GỢI Ý ================= */
// Thấy hình mẫu và bản vẽ trực tiếp của máy vẽ cùng đội; gửi lời gợi ý bằng chữ hoặc giọng nói (chat/<lượt>/<đội>/<key>).
// Một đội có thể có nhiều máy gợi ý (teams/<t>/guides/<máy> = true khi đang mở).
const VOICE_MAX = 60; // giây mỗi tin nhắn thoại
const VOICE_BYTES = 640000; // tự gửi sớm hơn nếu file ghi âm sắp quá 900k ký tự (base64 ×4/3), VD iPad bỏ qua audioBitsPerSecond
// Ô gõ chữ + ghi âm kiểu WhatsApp (máy gợi ý, và lượt "tả" của Tam sao thất bản).
// send(m) gửi {text} hoặc {voice, dur} và trả về Promise<true nếu đã gửi>; after() chạy khi ghi âm xong / huỷ.
// live (tuỳ chọn, Activity tả bằng lời): {begin() -> {sid, path} | null, push(L, i, mẩu), end(L, số mẩu)} = gửi tiếng nói trực tiếp trong lúc ghi
function voiceComposer(send: any, after: any, onRec?: any, live?: any) {
  let rec: any = null;
  $('gSendBtn').onclick = () => {
    const v = $('gText').value.trim().slice(0, 200);
    if (!v) return;
    $('gText').value = '';
    send({ text: v });
    $('gText').focus();
  };
  $('gText').onkeydown = (e: any) => {
    if (e.key === 'Enter' && !e.isComposing) $('gSendBtn').click();
  };
  const micMsg = (txt: any, bad?: any) => {
    $('gMicMsg').textContent = txt || '';
    $('gMicMsg').classList.toggle('bad', !!bad);
  };
  // Bấm 🎤: panel ghi âm kiểu WhatsApp che ô gõ chữ + nút Gửi (Quan): chấm đỏ + thời gian + sóng âm trực tiếp,
  // 🗑 xoá (không gửi), ⏸ tạm dừng / 🎤 ghi tiếp, nút gửi tròn xanh. Tự gửi khi đủ VOICE_MAX giây (không tính lúc tạm dừng; 5 giây cuối thời gian đỏ lên).
  const recPanel = (on: any, sending?: any) => {
    const P = $('gRecPanel');
    P.classList.toggle('hidden', !on);
    P.parentNode.classList.toggle('recording', !!on);
    P.classList.toggle('sending', !!sending);
    if (!on) P.classList.remove('paused');
    ['gRecSend', 'gRecCancel', 'gRecPause'].forEach((id) => {
      $(id).disabled = !!sending;
    });
  };
  const mmss = (s: any) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  let starting = false;
  $('gMic').onclick = async () => {
    // chạm 2 lần nhanh (hoặc 🙋 + 🎤) trong lúc chờ quyền micro: trước đây mở 2 bộ ghi, bộ thứ nhất mất nút điều khiển,
    // giữ micro + AudioContext tới 60 giây rồi tự gửi thêm một tin trùng
    if (rec || starting) return;
    starting = true;
    try {
      await startRec();
    } finally {
      starting = false;
    }
  };
  async function startRec() {
    micMsg('');
    // AudioContext tạo ngay trong lần bấm (iPad chỉ cho chạy âm thanh trong thao tác của người dùng)
    let ac = null;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      ac.resume().catch(() => {});
    } catch (e) {}
    const fail = (m: any) => {
      if (ac) ac.close().catch(() => {});
      return micMsg(m, true);
    };
    if (!window.MediaRecorder || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia)
      return fail(t_('micNo', { err: window.isSecureContext ? 'MediaRecorder' : 'HTTPS' }));
    let ms;
    try {
      ms = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (e) {
      return fail(t_('micNo', { err: (e as any).message }));
    }
    const type = [
      'audio/mp4;codecs=mp4a.40.2',
      'audio/mp4',
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/ogg;codecs=opus',
    ].find((x) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(x));
    let mr: any;
    try {
      mr = new MediaRecorder(ms, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 32000 });
    } catch (e) {
      ms.getTracks().forEach((x) => x.stop());
      return fail(t_('micNo', { err: (e as any).message }));
    }
    const parts: any = [];
    rec = mr;
    let cancelled = false,
      recMs = 0,
      runFrom = Date.now(),
      bytes = 0;
    // nghe trực tiếp: lấy mẫu micro (ScriptProcessor, chạy được cả trên iPad cũ), gửi mỗi LIVE_MS; lúc tạm dừng thì không gửi
    let lv = null;
    if (live && ac)
      try {
        const L = live.begin();
        if (L) {
          const sp = ac.createScriptProcessor(4096, 1, 1),
            z = ac.createGain(),
            enc = liveEnc(ac.sampleRate);
          let seq = 0;
          z.gain.value = 0;
          ac.createMediaStreamSource(ms).connect(sp);
          sp.connect(z);
          z.connect(ac.destination);
          sp.onaudioprocess = (e) => {
            if (mr.state === 'recording') enc.add(e.inputBuffer.getChannelData(0));
          };
          const flush = () => {
              const b = enc.take();
              if (b) live.push(L, seq++, b);
            },
            fi = setInterval(flush, LIVE_MS);
          lv = {
            sid: L.sid,
            end() {
              clearInterval(fi);
              flush();
              sp.onaudioprocess = null;
              try {
                sp.disconnect();
              } catch (e) {}
              live.end(L, seq);
            },
          };
        }
      } catch (e) {
        console.warn('live voice', e);
        lv = null;
      }
    const elapsed = () => (recMs + (mr.state === 'recording' ? Date.now() - runFrom : 0)) / 1000;
    // sóng âm: mỗi 100 ms thêm một vạch theo độ to của micro, vạch mới nhất ở bên phải
    let an = null,
      buf = null;
    const levels: any = [];
    try {
      an = ac!.createAnalyser();
      an.fftSize = 512;
      ac!.createMediaStreamSource(ms).connect(an);
      buf = new Uint8Array(an.fftSize);
    } catch (e) {
      an = null;
    }
    const cv = $('gRecWave');
    const draw = () => {
      const w = cv.clientWidth,
        h = cv.clientHeight,
        dpr = window.devicePixelRatio || 1;
      if (!w) return;
      if (cv.width !== Math.round(w * dpr)) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }
      const g = cv.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const step = 5,
        n = Math.floor(w / step),
        list: any = levels.slice(-n);
      g.fillStyle = '#8696a0';
      list.forEach((v: any, i: any) => {
        const bh = Math.max(3, v * h);
        const x = w - (list.length - i) * step;
        g.beginPath();
        g.roundRect ? g.roundRect(x, (h - bh) / 2, 3, bh, 1.5) : g.rect(x, (h - bh) / 2, 3, bh);
        g.fill();
      });
    };
    const sample: any = () => {
      if (mr.state !== 'recording') return;
      let v = 0.05;
      if (an) {
        an.getByteTimeDomainData(buf!);
        let sum = 0;
        for (let i = 0; i < buf!.length; i++) {
          const d = (buf![i] - 128) / 128;
          sum += d * d;
        }
        v = Math.min(1, Math.sqrt(Math.sqrt(sum / buf!.length)) * 1.6);
      }
      levels.push(v);
      if (levels.length > 200) levels.shift();
      draw();
    };
    // Dừng ghi: cộng phần đang ghi vào recMs TRƯỚC khi stop(), vì sau stop() mr.state đã là 'inactive'
    // và elapsed() chỉ còn recMs (lỗi cũ: dur = 0 => "quá ngắn", không gửi gì).
    mr.finish = () => {
      if (mr.state === 'inactive') return;
      if (mr.state === 'recording') {
        recMs += Date.now() - runFrom;
        runFrom = Date.now();
      }
      mr.stop();
    };
    mr.ondataavailable = (e: any) => {
      if (e.data && e.data.size) {
        parts.push(e.data);
        bytes += e.data.size;
        if (bytes >= VOICE_BYTES) mr.finish();
      }
    };
    const tick = () => {
      const el = elapsed();
      $('gRecTime').textContent = mmss(Math.floor(Math.min(el, VOICE_MAX)));
      $('gRecTime').classList.toggle('ending', el >= VOICE_MAX - 5);
      if (el >= VOICE_MAX) mr.finish();
    };
    const iv = setInterval(tick, 250),
      iw = setInterval(sample, 100);
    const canPause = typeof mr.pause === 'function';
    $('gRecPause').classList.toggle('hidden', !canPause);
    $('gRecPause').onclick = () => {
      if (mr.state === 'recording') {
        recMs += Date.now() - runFrom;
        mr.pause();
        $('gRecPanel').classList.add('paused');
      } else if (mr.state === 'paused') {
        runFrom = Date.now();
        mr.resume();
        $('gRecPanel').classList.remove('paused');
      }
      tick();
    };
    $('gRecSend').onclick = () => mr.finish();
    $('gRecCancel').onclick = () => {
      cancelled = true;
      mr.finish();
    };
    mr.onstop = async () => {
      const dur = Math.round(Math.min(elapsed(), VOICE_MAX) * 10) / 10;
      clearInterval(iv);
      clearInterval(iw);
      if (lv) lv.end();
      ms.getTracks().forEach((x) => x.stop());
      if (ac) ac.close().catch(() => {});
      const blob: any = new Blob(parts, { type: mr.mimeType || type || 'audio/webm' });
      const done = (msg: any) => {
        rec = null;
        $('gRecTime').classList.remove('ending');
        recPanel(false);
        bgmMute('rec', false);
        if (onRec) onRec(false);
        after();
        if (msg !== undefined) (micMsg as any)(...[].concat(msg));
      };
      if (cancelled) return done('');
      if (dur < 0.6 || !blob.size) return done(t_('voiceShort'));
      recPanel(true, true);
      $('gRecTime').textContent = t_('voiceSending');
      const data: any = await new Promise((ok) => {
        const fr = new FileReader();
        fr.onload = () => ok(fr.result);
        fr.onerror = () => ok('');
        fr.readAsDataURL(blob);
      });
      if (!data || data.length > 900000) return done([t_('voiceBig'), true]);
      try {
        done((await send({ voice: data, dur, ...(lv ? { sid: lv.sid } : {}) })) ? t_('voiceSent') : '');
      } catch (e) {
        done([(e as any).message, true]);
      }
    };
    mr.start(1000);
    recPanel(true);
    tick();
    draw();
    bgmMute('rec', true);
    if (onRec) onRec(true);
  }
  return {
    get rec() {
      return rec;
    },
    stop() {
      if (rec) rec.finish();
    },
    // chờ tin thoại đang ghi được gửi xong (tối đa ~12 giây)
    async idle() {
      for (let i = 0; rec && i < 80; i++) await new Promise((r) => setTimeout(r, 150));
    },
  };
}
async function startGuide(room: any, team: any) {
  const game0: any = await net.get(room, 'game');
  if (!game0) throw new Error(t_('roomNotFound', { room }));
  if (!teamsOf(game0).includes(team)) throw new Error(t_('teamNotInRoom', { n: nTeams(game0) }));
  await assertOpen(room);
  await uniqueTabId();
  (history.state && history.state.scr === 'guide' ? navSet : navPush)('guide', `?room=${room}&team=${team}&role=guide`);
  net.presence(room, `teams/${team}/guides/${DEVICE_ID}`);
  {
    const pf = loadProfile();
    if (pf) net.set(room, `teams/${team}/gwho/${DEVICE_ID}`, { name: pf.name, av: pf.av || null }).catch(() => {});
  }
  show('guide');
  wakeLock();
  setRoomChip(room);
  let game: any = {},
    teams = {},
    stream: any = null,
    drawing: any = null,
    chatList: any = [],
    subR: any = null,
    offs: any = [],
    lastModel: any = null,
    comp: any = null;
  const bench = teamBench(room, () => game);
  leaveGuard = () => {
    const ok = !game.phase || game.phase === 'lobby' || game.phase === 'final' || confirm(t_('leaveGuide'));
    if (ok)
      try {
        sessionStorage.setItem('santa-noauto', '1');
      } catch (e) {}
    return ok;
  };
  $('gBack').onclick = () => {
    if (!leaveGuard || leaveGuard()) {
      leaveGuard = null;
      navBack();
    }
  };
  const voice = new Audio();
  // lượt mới: theo dõi tin nhắn và bài đã nộp của lượt đó
  const subscribe: any = () => {
    const r = game.phase && game.phase !== 'lobby' ? game.round : null;
    if (r === subR) return;
    subR = r;
    offs.forEach((f: any) => f());
    offs = [];
    chatList = [];
    drawing = null;
    renderLog();
    if (!r) return;
    offs.push(
      net.on(room, `chat/${r}/${team}`, (v: any) => {
        chatList = Object.entries(v || {})
          .map(([k, m]) => ({ k, ...(m as any) }))
          .sort((a, b) => (a.at || 0) - (b.at || 0));
        renderLog();
      }),
    );
    offs.push(
      net.on(room, `drawings/${r}/${team}`, (v: any) => {
        drawing = v;
        render();
      }),
    );
  };
  net.on(room, 'teams', (v: any) => {
    teams = v || {};
    render();
  });
  net.on(room, `stream/${team}`, (v: any) => {
    stream = v;
    render();
  });
  net.on(room, 'game', (v: any) => {
    game = v || {};
    if (followGame(room, 'team', game)) return;
    setHelpCtx(game, 'guide');
    subscribe();
    render();
  });
  const status = (html: any) => {
    if ($('gStatus').dataset.h !== html) {
      $('gStatus').dataset.h = html;
      $('gStatus').innerHTML = html;
    }
  };
  const scoreLine = (val: any, ico: any) =>
    teamsOf(game)
      .map((t) => `<span class="${t === team ? 'me' : ''}">${esc(teamName(teams, t))}: ${val(t)} ${ico}</span>`)
      .join(' · ');
  function render() {
    const p = game.phase,
      r = game.round,
      me = teamName(teams, team),
      online = isOnline(game);
    $('gTeam').textContent = me;
    $('gTeam').className = 'pTeam ' + team;
    Santa.learn(game.custom);
    const pose = p && p !== 'lobby' && game.order ? game.order[(r - 1) % game.order.length] : null;
    const mk = pose == null ? 'none|' + I18N.lang : pose + '|' + I18N.lang;
    if (mk !== lastModel) {
      lastModel = mk;
      $('gModel').innerHTML =
        pose == null
          ? `<div class="gEmpty">${esc(t_('gModelLater'))}</div>`
          : Santa.render(pose) + `<div class="gPoseName">${esc(Santa.name(pose))}</div>`;
    }
    const img: any = (p !== 'drawing' && drawing) || (pose != null && stream && stream.r === r ? stream.img : null);
    $('gLive').classList.toggle('hidden', !img);
    if (img && $('gLive').getAttribute('src') !== img) $('gLive').src = img;
    $('gLiveEmpty').classList.toggle('hidden', !!img);
    $('gLiveEmpty').textContent = t_(pose == null ? 'gModelLater' : 'liveEmpty');
    $('gLiveDot').classList.toggle('hidden', !(p === 'drawing' && img && !game.paused));
    const can = online && p === 'drawing' && !game.paused && !bench.on();
    $('gChat').classList.toggle('off', !can);
    const rec: any = comp && comp.rec;
    document.querySelectorAll('.gSend input, .gSend button, .gQuick button').forEach((b: any) => {
      if (!rec || !b.closest('.gRecPanel')) b.disabled = !can;
    });
    if (!can && rec) rec.finish();
    const res = game.results && game.results[r];
    if (!online) status(t_('gHallMode'));
    else if (!p || p === 'lobby') status(t_('gWaitStart', { team: esc(me), room: esc(room) }));
    else if (p === 'drawing' && bench.on()) status(t_(isBlk(DEVICE_ID) ? 'blkSpect' : 'blkNext'));
    else if (p === 'drawing') status(game.paused ? t_('pausedP') : t_('gDescribe'));
    else if (p === 'collect') status(t_('timeUp'));
    else if (p === 'reveal') status(game.revealTeam === team ? t_('gJudgingYou') : t_('judgingOther'));
    else if (p === 'roundEnd') {
      const won = res && res.winner && res.winner !== 'draw' ? res.winner.split('') : [];
      status(
        (won.includes(team)
          ? t_(won.length > 1 ? 'youTieRound' : 'youWinRound', { r })
          : res && res.winner === 'draw'
            ? t_('roundDrawP', { r })
            : t_('loseRound', { r })) +
          '<div class="gScores">' +
          scoreLine((t: any) => (res && res[t] ? res[t].claps || 0 : 0), '👏') +
          '</div>',
      );
    } else if (p === 'final') {
      const sc = game.scores || {},
        w = topTeams(teamsOf(game), (t: any) => sc[t] || 0);
      status(
        (w.includes(team) ? t_('youChamp') : w.length ? t_('otherChamp') : t_('drawP')) +
          '<div class="gScores">' +
          scoreLine((t: any) => sc[t] || 0, '⭐') +
          '</div>' +
          (game.archive
            ? `<a class="albLink" target="_blank" href="${esc(albumUrl(room, game.archive))}">${esc(t_('albumBtn'))}</a>`
            : '') +
          hostOwnLink(),
      );
    }
  }
  setInterval(() => {
    if (game.phase !== 'drawing') {
      $('gTimer').textContent = '';
      return;
    }
    $('gTimer').textContent = game.paused ? '⏸ ' + fmt(game.remain) : '⏱ ' + fmt(game.endsAt - net.now());
  }, 250);
  // ---- gửi lời gợi ý ----
  const send: any = (m: any) => {
    if (!isOnline(game) || game.phase !== 'drawing' || !game.round || bench.on()) return Promise.resolve(false);
    const at: any = net.now(),
      k = at.toString(36) + Math.random().toString(36).slice(2, 6);
    return net.set(room, `chat/${game.round}/${team}/${k}`, { ...m, at }).then(() => true);
  };
  comp = voiceComposer(send, () => render());
  const quick = () => {
    $('gQuick').innerHTML = t_('quickMsgs')
      .map((q: any) => `<button class="qMsg">${esc(q)}</button>`)
      .join('');
    render();
  };
  quick();
  $('gQuick').onclick = (e: any) => {
    const b = e.target.closest('.qMsg');
    if (b) send({ text: b.textContent });
  };
  function renderLog() {
    const log = $('gLog');
    log.innerHTML = chatList.length
      ? chatList.map((m: any) => chatBubble(m, 'out')).join('')
      : `<div class="chatEmpty">${esc(t_('gLogEmpty'))}</div>`;
    log.scrollTop = log.scrollHeight;
  }
  $('gLog').onclick = (e: any) => {
    const b = e.target.closest('.vMsg'),
      m: any = b && chatList.find((x: any) => x.k === b.dataset.k);
    if (m) {
      voice.src = m.voice;
      voice.play().catch(() => {});
    }
  };
  watchBlocked(room, () => render());
  window.addEventListener('langchange', () => {
    lastModel = null;
    quick();
    renderLog();
  });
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
