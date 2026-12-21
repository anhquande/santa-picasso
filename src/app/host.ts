/* ================= MÁY DẪN (C) ================= */
async function startHost(room: any, resume: any, watch?: any, play?: any, pin?: any) {
  // pin = PIN 4 số người dẫn đặt khi tạo phòng (FEAT-06); mở lại phòng (resume) thì hostPinOk hỏi PIN nếu máy này chưa biết
  // watch = khán giả: chỉ xem như máy C, không điều khiển, không ghi dữ liệu, không dùng micro
  let game: any = {},
    teams: any = {},
    drawings: any = {},
    streams: any = {},
    beepCtx: any = null,
    archiving = false;
  const meter = new Applause();
  if (!resume) {
    const n = I18N.teamNameCount(),
      idx = [...Array(n).keys()].sort(() => Math.random() - 0.5);
    const tm = Object.fromEntries(ALL_TEAMS.map((t, i) => [t, { nameIdx: idx[i % n] }]));
    const ph = pin ? pinHash(room, pin) : null;
    await net.set(room, '', {
      created: net.now(),
      ...(ph ? { pin: ph } : {}),
      game: {
        phase: 'lobby',
        teamCount: 2,
        scores: zeroScores(2),
        ...(['online', 'chain', 'activity'].includes(play) ? { play } : {}),
        ...(hostPlayOff() ? { hostPlay: false } : {}),
      },
      teams: tm,
      ...(REF ? { ref: REF } : {}),
    });
    if (ph) savePin(room, ph, pin);
  }
  if (watch) {
    if (await roomGone(room)) return deadLink(room);
    ((history.state && history.state.scr === 'host') || new URLSearchParams(location.search).get('watch')
      ? navSet
      : navPush)('host', '?watch=' + room);
    document.body.classList.add('spectator');
    $('watchBadge').classList.remove('hidden');
  } else {
    if (resume && (await roomGone(room))) {
      forgetHost(room);
      return deadLink(room);
    }
    if (resume && !(await hostPinOk(room))) return; // 🔒 chỉ ai biết PIN mới thành người dẫn (FEAT-06)
    rememberHost(room); // trang chủ hiện nút "Quay lại phòng" (Quan)
    ((history.state && history.state.scr === 'host') || new URLSearchParams(location.search).get('host')
      ? navSet
      : navPush)('host', '?host=' + room);
    net.presence(room, 'host/online'); // để trang quản trị biết phòng đang có người
    net.set(room, 'seen', net.now()).catch(() => {}); // lần dùng cuối: phòng không 📌 lưu tự xoá sau KEEP_HOURS
    if (!resume) setTimeout(() => cleanupRooms().catch(() => {}), 3000); // dọn phòng cũ hết hạn (không chặn ván mới)
  }
  $('roomCode').textContent = room;
  {
    const mp = !watch && myPin(room),
      chip = $('pinChip');
    let tm = 0; // 🔒 xem lại PIN (chỉ máy đã biết PIN; máy C hay chiếu lên màn lớn nên chỉ hiện 4 giây)
    chip.classList.toggle('hidden', !(mp && mp.p));
    chip.textContent = '🔒';
    chip.onclick = () => {
      clearTimeout(tm);
      if (chip.textContent !== '🔒') {
        chip.textContent = '🔒';
        return;
      }
      chip.textContent = '🔒 ' + mp.p;
      tm = setTimeout(() => {
        chip.textContent = '🔒';
      }, 4000);
    };
  }
  // ⬅ Trang chủ: phòng vẫn mở (máy vẽ vẫn nối), tải lại trang để bỏ mọi listener; đang chơi thì hỏi trước
  leaveGuard = () =>
    watch || !game.phase || game.phase === 'lobby' || game.phase === 'final' || confirm(t_('leaveConfirm'));
  $('btnHome').onclick = () => {
    if (leaveGuard()) {
      leaveGuard = null;
      navBack();
    }
  };
  watchClosed(room, !watch);
  // 🚪 Đóng phòng: hỏi một lần, rồi mọi máy trong phòng thấy thông báo kết thúc (watchClosed)
  $('btnCloseRoom').onclick = () => {
    if (watch || roomShut || !confirm(t_('closeRoomQ', { room }))) return;
    net.update(room, '', { closed: { at: net.now() }, judge: null }).catch((e: any) => alert(e.message));
  };
  const joinUrl = (t: any) => Net.shareUrl(`room=${room}&team=${t}`);
  for (const t of ALL_TEAMS) {
    const a = $('link' + t),
      url = joinUrl(t);
    a.href = a.textContent = url;
    $('qr' + t).innerHTML = qrSvg(url);
    $('qr' + t).onclick = () => window.open(url, '_blank');
    $('qr' + t).title = url;
  }
  // Chơi online: link / QR riêng cho máy gợi ý của từng đội (thấy hình mẫu, gửi chữ / giọng nói)
  const guideUrl = (t: any) => Net.shareUrl(`room=${room}&team=${t}&role=guide`),
    roomUrl = Net.shareUrl(`join=${room}`);
  for (const t of ALL_TEAMS) {
    const a = $('glink' + t),
      url = guideUrl(t);
    a.href = a.textContent = url;
    $('gqr' + t).innerHTML = qrSvg(url);
    $('gqr' + t).onclick = () => window.open(url, '_blank');
    $('gqr' + t).title = url;
  }
  // Mời người chơi ở xa (Quan): một link chung (người chơi tự chọn đội + vai) và lời mời có sẵn mọi link, sao chép hoặc chia sẻ một lần
  const teamInvite = (t: any) =>
    isOnline(game)
      ? `${teamName(teams, t)}\n${t_('drawerLbl')}: ${joinUrl(t)}\n${t_('guideLbl')}: ${guideUrl(t)}`
      : `${teamName(teams, t)}: ${joinUrl(t)}`;
  // Nút Mời có ở mọi trò (Quan): online = link chung + link từng đội; tại chỗ = link từng iPad; Tam sao / Activity = một link chung
  const inviteText = (only?: any) =>
    isSolo(game)
      ? [t_('inviteHeadRoom', { room }), t_('inviteSolo', { url: roomUrl, code: room })].join('\n\n')
      : [
          t_(isOnline(game) ? 'inviteHead' : 'inviteHeadRoom', { room }),
          only ? teamInvite(only) : t_(isOnline(game) ? 'inviteAll' : 'inviteAllHall', { url: roomUrl }),
          ...(only ? [] : teamsOf(game).map(teamInvite)),
        ].join('\n\n');
  const copied = (ok: any, el?: any) => {
    const m = $('qrCopied');
    if (el) {
      const o = el.textContent;
      el.textContent = ok ? t_('copied') : t_('copyFail');
      setTimeout(() => {
        el.textContent = o;
      }, 1800);
      return;
    }
    m.textContent = ok ? t_('copied') : t_('copyFail');
    setTimeout(() => {
      m.textContent = '';
    }, 2500);
  };
  $('btnInvite').onclick = () => {
    $('qrModalTitle').textContent = t_('inviteTitle');
    $('qrModalHint').textContent = t_(
      isSolo(game) ? 'inviteHintSolo' : isOnline(game) ? 'inviteHint' : 'inviteHintHall',
      { room },
    );
    $('qrModalCode').innerHTML = qrSvg(roomUrl);
    $('qrModalLink').href = $('qrModalLink').textContent = roomUrl;
    $('qrModalActs').classList.remove('hidden');
    $('qrShare').classList.toggle('hidden', !navigator.share);
    $('qrModal').classList.remove('hidden');
  };
  $('qrCopy').onclick = async () => copied(await copyText(inviteText()));
  $('qrShare').onclick = () => navigator.share({ title: 'Santa Picasso', text: inviteText() }).catch(() => {});
  document.querySelectorAll('.copyTeam').forEach(
    (b: any) =>
      (b.onclick = async () => {
        const txt = inviteText(b.dataset.team);
        if (navigator.share && matchMedia('(pointer: coarse)').matches)
          return navigator.share({ title: 'Santa Picasso', text: txt }).catch(() => {});
        copied(await copyText(txt), b);
      }),
  );
  // Nút "Vào lại" khi đang chơi: QR + link tự vào phòng
  const rejoinTeam: any = (t: any) => {
    // Mã dùng một lần: chỉ QR này mới thay được máy vẽ đang online của đội (iPad hỏng / đứng)
    const tok = Math.random().toString(36).slice(2, 10);
    if (!watch) net.set(room, `teams/${t}/swap`, tok);
    const url = joinUrl(t) + '&auto=1&swap=' + tok;
    $('qrModalTitle').textContent = t_('rejoinTitle', { team: teamName(teams, t) });
    $('qrModalHint').textContent = t_('rejoinHint');
    $('qrModalCode').innerHTML = qrSvg(url);
    $('qrModalLink').href = $('qrModalLink').textContent = url;
    $('qrModal').classList.remove('hidden');
  };
  document.querySelectorAll('.qrBtn').forEach((b: any) => (b.onclick = () => rejoinTeam(b.dataset.team)));
  // 📱 Mời vào lại (Quan: máy người chơi bị lỗi). Trò chia đội: QR thay máy vẽ của đội.
  // Tam sao thất bản / Activity: QR một lần ?join=&as=<mã máy cũ>&swap=<mã> cho máy mới nhận lại chỗ của người chơi
  // (tên, avatar, điểm, lượt); máy cũ nếu sống lại thì bị đẩy ra (players/<id>/gen)
  const rejoinPlayer: any = (pid: any) => {
    const tok = Math.random().toString(36).slice(2, 10),
      p = players[pid] || {};
    if (!watch) net.update(room, `players/${pid}`, { swap: tok });
    const url = Net.shareUrl(`join=${room}&as=${encodeURIComponent(pid)}&swap=${tok}`);
    $('qrModalTitle').textContent = t_('rjPTitle', { name: (p.av ? p.av + ' ' : '') + (p.name || chName(game, pid)) });
    $('qrModalHint').textContent = t_('rjPHint');
    $('qrModalCode').innerHTML = qrSvg(url);
    $('qrModalLink').href = $('qrModalLink').textContent = url;
    $('qrModal').classList.remove('hidden');
  };
  const rjPaint = () => {
    if ($('rjModal').classList.contains('hidden')) return;
    let rows;
    if (isSolo(game)) {
      const ids = game.phase && game.phase !== 'lobby' && game.ring ? game.ring : plist().map((p) => p.id);
      rows = ids
        .filter((id: any) => id !== DEVICE_ID && players[id] && !players[id].host)
        .map((id: any) => {
          const p = players[id];
          return `<button class="rjRow${p.online ? ' on' : ''}" data-p="${esc(id)}" style="--c:${chColor(game, id)}"><i></i><span class="rjAv">${esc(p.av || chAv(game, id))}</span><b>${esc(p.name || chName(game, id))}</b><small>${esc(t_(p.online ? 'rjOn' : 'rjOff'))}</small><span class="rjGo">📱</span></button>`;
        });
    } else
      rows = teamsOf(game).map((t) => {
        const tm = teams[t] || {};
        return `<button class="rjRow${tm.online ? ' on' : ''}" data-t="${t}" style="--c:var(--${t})"><i></i><b>${esc(teamName(teams, t))}</b><small>${esc(t_(tm.online ? 'rjOn' : 'rjOff'))}</small><span class="rjGo">📱</span></button>`;
      });
    $('rjHint').textContent = t_(isSolo(game) ? 'rjHintSolo' : 'rjHintTeam');
    const html = rows.length ? rows.join('') : `<p class="chEmpty">${esc(t_('rjNone'))}</p>`;
    if ($('rjList').dataset.h !== html) {
      $('rjList').dataset.h = html;
      $('rjList').innerHTML = html;
    }
  };
  // 👥 Người chơi: trạng thái + chặn / bỏ chặn (Quan, FEAT-07). Chỉ máy chủ phòng (không phải khán giả); không chặn được chủ phòng.
  // Trạng thái: 🎮 người chơi · 🚫 bị chặn (xem như khán giả) · ⏳ vừa bỏ chặn, chơi từ lượt / bước sau · 👀 khán giả (vào sau khi ván đã bắt đầu)
  // Vẽ mù (trò chia đội): người chơi = máy vẽ của đội (teams/<t>/device, tên teams/<t>/who) và máy gợi ý (teams/<t>/guides/<máy>, tên gwho)
  const teamWho = (id: any) => {
    for (const t of teamsOf(game)) {
      const tm = teams[t] || {};
      if (tm.device === id) return { ...(tm.who || {}), t, role: 'draw' };
      if ((tm.guides || {})[id] != null || (tm.gwho || {})[id])
        return { ...((tm.gwho || {})[id] || {}), t, role: 'guide' };
    }
    return null;
  };
  const setBlock: any = (id: any, on: any) => {
    if (watch || !id || id === DEVICE_ID || (players[id] && players[id].host)) return;
    const w = !isSolo(game) && teamWho(id),
      p = players[id] || (w ? { name: w.name || teamName(teams, w.t), av: w.av } : BLK[id] || {}),
      nm = (p.av ? p.av + ' ' : '') + (p.name || chName(game, id));
    if (on && !confirm(t_('plBlockQ', { name: nm }))) return;
    net
      .set(
        room,
        `blocked/${id}`,
        on
          ? {
              at: net.now(),
              name: String(p.name || chName(game, id) || '').slice(0, 20),
              ...(p.av ? { av: p.av } : {}),
            }
          : null,
      )
      .catch((e: any) => alert(String((e && e.message) || e)));
  };
  const plStatus = (id: any) => {
    const inGame = game.phase && game.phase !== 'lobby' && game.phase !== 'final',
      ring = game.ring || [];
    if (isBlk(id)) return 'plStBlocked';
    if (inGame && !ring.includes(id)) return 'plStSpect';
    if (inGame && ((game.turn || {}).out || game.out || []).includes(id)) return 'plStNext';
    return 'plStPlayer';
  };
  function plPaint() {
    if ($('plModal').classList.contains('hidden')) return;
    if (!isSolo(game)) return plPaintTeams();
    const L = plist().filter((p) => !p.host && p.id !== DEVICE_ID);
    const rows = L.map((p) => {
      const b = isBlk(p.id),
        st = plStatus(p.id);
      return (
        `<div class="plRow${p.online ? ' on' : ''}${b ? ' blk' : ''}" style="--c:${chColor(game, p.id)}"><i></i><span class="rjAv">${esc(p.av || chAv(game, p.id))}</span>` +
        `<b>${esc(p.name || chName(game, p.id))}</b><small class="plSt ${st}">${esc(t_(st))}</small>` +
        `<button type="button" class="plBtn${b ? ' un' : ''}" data-blk="${esc(p.id)}">${esc(t_(b ? 'plUnblock' : 'plBlock'))}</button></div>`
      );
    });
    const html = rows.length ? rows.join('') : `<p class="chEmpty">${esc(t_('plNone'))}</p>`;
    if ($('plList').dataset.h !== html) {
      $('plList').dataset.h = html;
      $('plList').innerHTML = html;
    }
  }
  // Vẽ mù: mỗi đội có máy vẽ ✏️ và (chơi online) các máy gợi ý 🗣️; máy đã bị chặn mà không còn trong đội vẫn hiện để bỏ chặn
  function plPaintTeams() {
    const rows: any = [],
      seen = new Set(),
      who = (x: any) => (x && x.name ? String(x.name).slice(0, 20) : '');
    const row = (id: any, t: any, role: any, nm: any, av: any, on: any) => {
      seen.add(id);
      const b = isBlk(id),
        st = b ? 'plStBlocked' : 'plStPlayer';
      rows.push(
        `<div class="plRow${on ? ' on' : ''}${b ? ' blk' : ''}" style="--c:${t ? `var(--${t})` : '#999'}"><i></i><span class="rjAv">${esc(av || (role === 'guide' ? '🗣️' : '✏️'))}</span>` +
          `<b>${esc(nm)}${t ? ` <small class="plTeam">${role === 'guide' ? '🗣️' : '✏️'} ${esc(teamName(teams, t))}</small>` : ''}</b><small class="plSt ${st}">${esc(t_(st))}</small>` +
          `<button type="button" class="plBtn${b ? ' un' : ''}" data-blk="${esc(id)}">${esc(t_(b ? 'plUnblock' : 'plBlock'))}</button></div>`,
      );
    };
    for (const t of teamsOf(game)) {
      const tm = teams[t] || {};
      if (tm.device) row(tm.device, t, 'draw', who(tm.who) || teamName(teams, t), tm.who && tm.who.av, !!tm.online);
      for (const [id, v] of Object.entries(tm.guides || {}))
        if (!seen.has(id) && (v === true || isBlk(id)))
          row(id, t, 'guide', who((tm.gwho || {})[id]) || t_('guideLbl'), ((tm.gwho || {})[id] || {}).av, v === true);
    }
    for (const [id, b] of Object.entries(BLK))
      if (!seen.has(id)) row(id, null, 'draw', who(b) || '?', b && (b as any).av, false);
    const html: any = rows.length ? rows.join('') : `<p class="chEmpty">${esc(t_('plNone'))}</p>`;
    if ($('plList').dataset.h !== html) {
      $('plList').dataset.h = html;
      $('plList').innerHTML = html;
    }
  }
  $('btnPlayers').onclick = () => {
    if (watch) return;
    $('plModal').classList.remove('hidden');
    $('plList').dataset.h = '';
    plPaint();
  };
  $('plClose').onclick = () => $('plModal').classList.add('hidden');
  $('plModal').onclick = (e: any) => {
    if (e.target === $('plModal')) $('plModal').classList.add('hidden');
  };
  $('plList').onclick = (e: any) => {
    const b = e.target.closest('.plBtn');
    if (b) setBlock(b.dataset.blk, !isBlk(b.dataset.blk));
  };
  window.addEventListener('langchange', () => {
    $('plList').dataset.h = '';
    plPaint();
  });
  // 📣 Gửi thông báo đến mọi máy trong phòng (Quan, FEAT-04)
  let ntSent: any = null;
  const ntPaint: any = () => {
    $('ntQuick').innerHTML = t_('ntQuick')
      .map((q: any) => `<button type="button" class="qMsg">${esc(q)}</button>`)
      .join('');
    const n: any = ntSent && ntSent.seen ? Object.keys(ntSent.seen).length : 0;
    $('ntLast').innerHTML =
      ntSent && ntSent.text
        ? t_('ntLast', {
            time: new Date(ntSent.at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            text: esc(ntSent.text),
            n,
          })
        : '';
  };
  if (watch) watchNotice(room);
  else {
    hostingRoom = room;
    net.on(room, 'notice', (v: any) => {
      ntSent = v;
      if (!$('ntModal').classList.contains('hidden')) ntPaint();
    });
  }
  $('btnNotice').onclick = () => {
    if (watch) return;
    ntPaint();
    $('ntModal').classList.remove('hidden');
    if (!isMobile()) setTimeout(() => $('ntText').focus(), 60);
  };
  $('ntQuick').onclick = (e: any) => {
    const b = e.target.closest('.qMsg');
    if (b) {
      $('ntText').value = b.textContent;
      $('ntText').focus();
    }
  };
  $('ntSend').onclick = async () => {
    const text = $('ntText').value.trim().slice(0, NT_MAX);
    if (!text || watch) return $('ntText').focus();
    $('ntSend').disabled = true;
    try {
      await net.set(room, 'notice', {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        text,
        at: net.now(),
      });
      $('ntText').value = '';
      $('ntModal').classList.add('hidden');
    } catch (e: any) {
      alert(String((e && e.message) || e));
    }
    $('ntSend').disabled = false;
  };
  $('ntText').onkeydown = (e: any) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      $('ntSend').click();
    }
  };
  $('ntClose').onclick = () => $('ntModal').classList.add('hidden');
  window.addEventListener('langchange', () => {
    if (!$('ntModal').classList.contains('hidden')) ntPaint();
  });
  $('btnRejoin').onclick = () => {
    $('rjModal').classList.remove('hidden');
    rjPaint();
  };
  $('rjClose').onclick = () => $('rjModal').classList.add('hidden');
  $('rjList').onclick = (e: any) => {
    const b = e.target.closest('.rjRow');
    if (!b || watch) return;
    $('rjModal').classList.add('hidden');
    if (b.dataset.p) rejoinPlayer(b.dataset.p);
    else rejoinTeam(b.dataset.t);
  };
  window.addEventListener('langchange', rjPaint);
  // Link khán giả: xem giống máy C nhưng không có nút điều khiển
  document.querySelectorAll('.watchBtn').forEach(
    (b: any) =>
      (b.onclick = () => {
        const url = Net.shareUrl(`watch=${room}`);
        $('qrModalTitle').textContent = t_('watchTitle');
        $('qrModalHint').textContent = t_('watchHint');
        $('qrModalCode').innerHTML = qrSvg(url);
        $('qrModalLink').href = $('qrModalLink').textContent = url;
        $('qrModal').classList.remove('hidden');
      }),
  );
  $('qrModalClose').onclick = () => {
    $('qrModal').classList.add('hidden');
    $('qrModalActs').classList.add('hidden');
    $('qrCopied').textContent = '';
  };
  // Album của ván vừa chơi: QR để phụ huynh / người chơi mở trên điện thoại hoặc iPad
  $('btnAlbum').onclick = () => {
    const url = albumUrl(room, game.archive);
    $('qrModalTitle').textContent = t_('albumTitle');
    $('qrModalHint').textContent = t_('albumHint');
    $('qrModalCode').innerHTML = qrSvg(url);
    $('qrModalLink').href = $('qrModalLink').textContent = url;
    $('qrModal').classList.remove('hidden');
  };
  // Thẻ đội ở phòng chờ: avatar bên trái, tên (2 dòng cố định) ở giữa, 🎲 bên phải
  const showName = (t: any) => {
    const [av, nm] = splitAvatar(teamName(teams, t));
    $('av' + t).textContent = av;
    $('nm' + t).innerHTML = `<span class="nmTxt">${esc(nm)}</span>`;
  };
  // Đổi tên đội: bấm vào tên để gõ, 🎲 để lấy tên vui ngẫu nhiên
  document.querySelectorAll('.teamNameEdit').forEach((el: any) => {
    const edit = () => {
      if (watch || el.querySelector('input')) return;
      const t = el.dataset.team,
        inp = document.createElement('input');
      inp.maxLength = 24;
      inp.value = teamName(teams, t);
      el.textContent = '';
      el.appendChild(inp);
      inp.focus();
      inp.select();
      let done = false;
      const commit: any = async (ok: any) => {
        if (done) return;
        done = true;
        const v = inp.value.trim();
        showName(t);
        if (ok && v && v !== teamName(teams, t)) await net.set(room, `teams/${t}/name`, v);
      };
      inp.onkeydown = (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') commit(true);
        if (e.key === 'Escape') commit(false);
      };
      inp.onblur = () => commit(true);
    };
    el.onclick = (e: any) => {
      if (!e.target.closest('input')) edit();
    };
    el.onkeydown = (e: any) => {
      if (e.target === el && e.key === 'Enter') edit();
    };
  });
  document.querySelectorAll('.dice').forEach(
    (b: any) =>
      (b.onclick = async () => {
        const t = b.dataset.team,
          n = I18N.teamNameCount(),
          used = ALL_TEAMS.map((x) => teams[x] && teams[x].nameIdx);
        let i;
        do {
          i = Math.floor(Math.random() * n);
        } while (used.includes(i));
        await net.update(room, `teams/${t}`, { nameIdx: i, name: null });
      }),
  );
  // Chọn số đội (2–4) ở phòng chờ
  // Chọn trò chơi: dropdown gọn + nút ℹ️ mở hộp giới thiệu / cách chơi
  $('playSel').onchange = () => {
    const p = $('playSel').value;
    if (watch || game.phase !== 'lobby') {
      renderTeams();
      return;
    }
    save({
      play: ['online', 'chain', 'activity'].includes(p) ? p : null,
      ...(p === 'activity' ? { hostPlay: hostPlayOff() ? false : null } : {}),
    });
  };
  $('btnGameInfo').onclick = () => openGameInfo($('playSel').value, watch ? 'watch' : 'host');
  $('teamCount').onclick = (e: any) => {
    const b = e.target.closest('[data-n]');
    if (!b || watch || game.phase !== 'lobby') return;
    const n = +b.dataset.n;
    save({ teamCount: n, scores: zeroScores(n) });
  };
  const save: any = (patch: any) => (watch ? Promise.resolve() : net.update(room, 'game', patch));
  const beep: any = (f = 880, d = 0.15) => {
    if (watch) return;
    try {
      beepCtx = beepCtx || new AudioContext();
      const o = beepCtx.createOscillator(),
        g = beepCtx.createGain();
      o.frequency.value = f;
      g.gain.value = 0.2;
      o.connect(g);
      g.connect(beepCtx.destination);
      o.start();
      o.stop(beepCtx.currentTime + d);
    } catch (e) {}
  };
  // Trọng tài (đồng hồ, chấm điểm, chuyển lượt của Activity / Tam sao): máy C luôn ưu tiên giữ quyền; tắt máy C thì người chơi nhận thay
  const R = referee(room, {
    host: !watch,
    watch,
    fx: {
      beep,
      cheer: () => {
        for (let i = 0; i < 30; i++) setTimeout(spawnClapRes, i * 60);
      },
    },
    onGuesses: () => {
      if (isAct(game) && (game.phase === 'act' || game.phase === 'final')) renderAct();
    },
  });
  // cài đặt ở phòng chờ -> game.cfg, để người chơi bấm Bắt đầu / Chơi lại khi máy C đã tắt vẫn dùng đúng cài đặt
  const hostCfg = () => ({
    tDesc: chSecs($('chDescT').value, 60),
    tDraw: chSecs($('chDrawT').value, 60),
    actDraw: chSecs($('actDrawT').value, 90),
    goal: Math.max(5, Math.min(40, parseInt($('actGoal').value) || 15)),
    both: $('actBoth').checked,
    hints: $('actHints').checked,
    voice: $('actVoice').checked,
    draw: $('actCardDraw').checked,
    say: $('actSay').checked,
    lang: I18N.lang,
    age: ageSel(ageSet),
  });
  ['chDescT', 'chDrawT', 'actDrawT', 'actGoal', 'actBoth', 'actHints', 'actVoice', 'actCardDraw', 'actSay'].forEach(
    (id) =>
      $(id).addEventListener('change', () => {
        if (!watch && game.phase === 'lobby') save({ cfg: hostCfg() });
      }),
  );
  ['actVoice', 'actCardDraw'].forEach((id) => $(id).addEventListener('change', () => renderTeams()));
  // 🧒 nhóm tuổi (Quan, FEAT-03): ô chọn nhiều nhóm (danh sách ô tích + "Chọn tất cả"), nhóm đã chọn hiện thành chip trên ô.
  // Mặc định chọn tất cả; lựa chọn cuối được nhớ trên máy này cho phòng mới (localStorage santa-age = [4, 7, …])
  var ageSet = ACT_AGE_GROUPS.slice(),
    ageOpen = false; // var: renderTeams() có thể chạy trước dòng này
  try {
    const a = JSON.parse(localStorage.getItem('santa-age') || 'null');
    if (Array.isArray(a)) ageSet = ACT_AGE_GROUPS.filter((g) => a.includes(g));
  } catch (e) {}
  function ageSetTo(l: any) {
    ageSet = ACT_AGE_GROUPS.filter((g) => l.includes(g));
    try {
      localStorage.setItem('santa-age', JSON.stringify(ageSet));
    } catch (e) {}
    if (!watch && game.phase === 'lobby') save({ cfg: hostCfg() });
    renderTeams();
  }
  function ageShow(on: any) {
    ageOpen = on && !$('ageBtn').disabled;
    $('ageList').classList.toggle('hidden', !ageOpen);
    $('ageBtn').setAttribute('aria-expanded', String(ageOpen));
    $('ageField').classList.toggle('open', ageOpen);
    if (ageOpen)
      try {
        $('ageList').scrollIntoView({ block: 'nearest' });
      } catch (e) {}
  }
  $('ageBtn').onclick = () => ageShow(!ageOpen);
  $('ageList').onchange = (e: any) => {
    const c = e.target;
    if (!c || c.type !== 'checkbox') return;
    if (c.id === 'ageAllChk') return ageSetTo(c.checked ? ACT_AGE_GROUPS : []);
    ageSetTo([...$('ageList').querySelectorAll('input[data-g]:checked')].map((x) => +x.dataset.g));
  };
  document.addEventListener('pointerdown', (e) => {
    if (ageOpen && !$('ageField').contains(e.target)) ageShow(false);
  });
  document.addEventListener('keydown', (e) => {
    if (ageOpen && e.key === 'Escape') {
      ageShow(false);
      $('ageBtn').focus();
    }
  });

  net.on(room, 'teams', (v: any) => {
    teams = v || {};
    renderTeams();
    rjPaint();
    plPaint();
  });
  net.on(room, 'drawings', (v: any) => {
    drawings = v || {};
    renderTeams();
    maybeFinishCollect();
  });
  let cfgIn = false; // tải lại trang máy C: các ô cài đặt lấy lại giá trị đã lưu
  const cfgLoad = (c: any) => {
    if (cfgIn || !c) return;
    cfgIn = true;
    for (const [id, k] of [
      ['chDescT', 'tDesc'],
      ['chDrawT', 'tDraw'],
      ['actDrawT', 'actDraw'],
      ['actGoal', 'goal'],
    ])
      if (c[k] != null) $(id).value = c[k];
    if (c.both != null) $('actBoth').checked = !!c.both;
    if (c.hints != null) $('actHints').checked = !!c.hints;
    if (c.voice != null) $('actVoice').checked = !!c.voice;
    if (c.draw != null) $('actCardDraw').checked = !!c.draw;
    if (c.say != null) $('actSay').checked = !!c.say;
    if ('age' in c || c.goal != null) ageSet = ageSel(c.age) || ACT_AGE_GROUPS.slice();
  };
  net.on(room, 'game', (v: any) => {
    game = v || {};
    cfgLoad(game.cfg);
    setHelpCtx(game, watch ? 'watch' : 'host');
    render();
    renderTeams();
    hostPlayer();
    if (game.phase === 'drawing') pauseBtn();
  });
  // Chơi online: ảnh nhỏ bản vẽ trực tiếp của từng đội trên màn hình đang vẽ
  net.on(room, 'stream', (v: any) => {
    streams = v || {};
    renderTeams();
  });

  // ===== Tam sao thất bản trên máy C: danh sách người chơi, tiến độ từng bước, trình diễn câu chuyện =====
  let players: any = {},
    chain: any = {},
    chAdvancing = '',
    chLastSec: any = null;
  net.on(room, 'players', (v: any) => {
    players = v || {};
    playersIn = true;
    hostPlayer();
    renderTeams();
    if (game.phase === 'chain') renderChain();
    rjPaint();
    plPaint();
  });
  watchBlocked(room, () => {
    renderTeams();
    plPaint();
    if (game.phase === 'chain') renderChain();
    if (isAct(game) && (game.phase === 'act' || game.phase === 'final')) renderAct();
  });
  net.on(room, 'chain', (v: any) => {
    chain = v || {};
    if (game.phase === 'chain') renderChain();
    else if (game.phase === 'show' || game.phase === 'final') renderStory();
  });
  $('chainQr').innerHTML = qrSvg(roomUrl);
  $('chainLink').href = $('chainLink').textContent = roomUrl;
  $('chainQr').onclick = () => window.open(roomUrl, '_blank');
  $('chainQr').title = roomUrl;
  $('chainCopy').onclick = async () => copied(await copyText(roomUrl), $('chainCopy')); // chỉ chép link, không kèm lời mời (Quan)
  $('chainPlayers').onclick = (e: any) => {
    const k = e.target.closest('.chBlk');
    if (k) return setBlock(k.dataset.blk, !isBlk(k.dataset.blk));
    const b = e.target.closest('.chRm');
    if (b && !watch) net.set(room, `players/${b.dataset.id}`, null);
  };
  const plist = () =>
    Object.entries(players)
      .filter(([, p]) => p && (p as any).name)
      .map(([id, p]) => ({ id, ...(p as any) }))
      .sort((a, b) => (a.at || 0) - (b.at || 0));
  function renderChainLobby() {
    const L = plist(),
      on = L.filter((p) => p.online && !isBlk(p.id)),
      MIN = isAct(game) ? ACT_MIN : CH_MIN;
    $('chainN').textContent = on.length;
    // 🚫 / ✅ chặn / bỏ chặn ngay trên thẻ tên (FEAT-07); người bị chặn không được tính để bắt đầu
    const blkBtn = (p: any) =>
      watch || p.host || p.id === DEVICE_ID
        ? ''
        : `<button class="chBlk" data-blk="${esc(p.id)}" title="${esc(t_(isBlk(p.id) ? 'plUnblock' : 'plBlock'))}">${isBlk(p.id) ? '✅' : '🚫'}</button>`;
    const html = L.length
      ? L.map(
          (p, k) =>
            `<span class="chP${p.online ? ' on' : ''}${isBlk(p.id) ? ' blk' : ''}${p.id === DEVICE_ID && !watch ? ' me' : ''}" style="--c:${CH_COLORS[k % CH_COLORS.length]}"${isBlk(p.id) ? ` title="${esc(t_('plStBlocked'))}"` : ''}><i></i>${p.av ? `<span class="chPAv">${esc(p.av)}</span>` : ''}${esc(p.name)}${p.host ? hostTagH({ host: p.id }, p.id) : ''}${blkBtn(p)}${!p.online && !watch ? `<button class="chRm" data-id="${esc(p.id)}" title="${esc(t_('chRemove'))}">✖</button>` : ''}</span>`,
        ).join('')
      : `<div class="chEmpty">${esc(t_('chNoPlayers'))}</div>`;
    if ($('chainPlayers').dataset.h !== html) {
      $('chainPlayers').dataset.h = html;
      $('chainPlayers').innerHTML = html;
    }
    $('chainNeed').textContent =
      on.length >= MIN ? t_('chReady', { n: on.length }) : t_('chNeed', { n: on.length, min: MIN });
    $('chainNeed').classList.toggle('ok', on.length >= MIN);
    // phải chọn ít nhất một loại thẻ (Quan, FEAT-09)
    const cardsOk = !isAct(game) || $('actCardDraw').checked || $('actVoice').checked;
    $('actCardsErr').classList.toggle('hidden', cardsOk);
    document.querySelector('.actCards')!.classList.toggle('none', !cardsOk);
    $('btnStart').disabled = on.length < MIN || !cardsOk;
  }
  async function startChainGame() {
    wakeLock();
    return R.startChain(hostCfg());
  }
  const chEnts = (s: any) =>
    (game.ring || []).map((pid: any, j: any) => (chain['s' + chStory(game, j, s)] || {})['e' + s] || {});
  function renderChain() {
    if (!game.ring) return;
    const s = game.step || 0,
      steps = game.steps || chainN(game),
      ents = chEnts(s);
    $('chStepN').textContent = t_('chStepN', { s: s + 1, n: steps });
    $('chStepLbl').textContent = t_(s === 0 ? 'chStepIdea' : s % 2 ? 'chStepDraw' : 'chStepDesc');
    const dots = [...Array(steps)]
      .map(
        (_, k) =>
          `<span class="chDot${k < s ? ' past' : k === s ? ' on' : ''}">${k === 0 ? '💭' : k % 2 ? '✏️' : '💬'}</span>`,
      )
      .join('<span class="chArrow">➜</span>');
    if ($('chDots').dataset.h !== dots) {
      $('chDots').dataset.h = dots;
      $('chDots').innerHTML = dots;
    }
    const grid = game.ring
      .map((pid: any, j: any) => {
        const e = ents[j],
          pl = players[pid] || {},
          nm = chName(game, pid);
        const st = e.done
          ? 'done'
          : isBlk(pid) || (game.out || []).includes(pid)
            ? 'blk'
            : !pl.online
              ? 'off'
              : entHas(e)
                ? 'busy'
                : 'wait';
        return `<div class="chCard ${st}" style="--c:${chColor(game, pid)}"><span class="chAv">${esc(chAv(game, pid))}</span><b>${esc(nm)}</b><span class="chSt">${{ done: '✅', blk: '🚫', off: '📴', busy: '✍️', wait: s % 2 ? '✏️' : '💬' }[st]}</span></div>`;
      })
      .join('');
    if ($('chGrid').dataset.h !== grid) {
      $('chGrid').dataset.h = grid;
      $('chGrid').innerHTML = grid;
    }
    $('chCount').textContent =
      t_('chCountDone', { k: ents.filter((e: any) => e.done).length, n: ents.length }) +
      (game.up ? ' · ' + t_('timeUp') : '');
    $('chPause').textContent = t_(game.paused ? 'resume' : 'pause');
    $('chPause').classList.toggle('green', !!game.paused);
  }
  setInterval(() => {
    if (game.phase !== 'chain') return;
    if (game.paused) {
      $('chTimer').textContent = '⏸ ' + fmt(game.remain);
      $('chTimer').classList.remove('warn');
      return;
    }
    const left: any = game.endsAt - net.now(),
      sec = Math.ceil(left / 1000);
    $('chTimer').textContent = fmt(left);
    $('chTimer').classList.toggle('warn', left < 10000);
    if (sec !== chLastSec && sec <= 5 && sec > 0) beep(660);
    chLastSec = sec;
  }, 250);
  $('chPause').onclick = () => {
    if (game.phase !== 'chain' || game.up) return;
    if (game.paused) save({ paused: false, endsAt: net.now() + (game.remain || 0) });
    else save({ paused: true, remain: Math.max(0, game.endsAt - net.now()) });
  };
  $('chSkip').onclick = () => {
    if (game.phase === 'chain') save({ endsAt: net.now(), paused: false });
  };
  // trình diễn: máy C / khán giả tự xem, độc lập với mọi máy khác (storyPlayer)
  const sp = storyPlayer(
    () => game,
    (i: any) => chain['s' + i],
    () => !watch,
  );
  function renderStory() {
    if (game.ring) sp.paint();
  }
  $('stTabs').onclick = (e: any) => {
    const b = e.target.closest('.stTab');
    if (b && !b.disabled) sp.go(+b.dataset.i);
  };
  $('stLog').onclick = (e: any) => {
    const b = e.target.closest('.stV');
    if (b) stVoice(b, (i: any) => chain['s' + i]);
  };
  $('stAgain').onclick = () => R.again();
  $('stAlbum').onclick = () => $('btnAlbum').onclick();

  // ===== Activity trên máy C: chọn thẻ, chấm đáp án, đi trên bàn cờ =====
  let actStream: any = null,
    actAll: any = null,
    actAllOff: any = null;
  net.on(room, 'stream/act', (v: any) => {
    actStream = v;
    if (isAct(game) && game.phase === 'act') renderAct();
  });
  watchPile(net, room, () => game);
  const actKey = (w: any) => String(w).split('|')[0].trim().toLowerCase();
  async function startActGame() {
    wakeLock();
    return R.startAct(hostCfg());
  }
  // FEAT-10: bấm tay thì đếm ngược dừng ngay (nhãn không còn số giây) cho tới khi lượt mới về
  let actNextGo = '';
  const actNextKey = () => (game.gameId || '') + ':' + ((game.turn || {}).n || 0);
  $('actNext').onclick = () => {
    if (watch) return;
    actNextGo = actNextKey();
    actNextLbl();
    R.next();
  };
  function actNextLbl() {
    const t = game.turn || {},
      b = $('actNext'),
      go = !!t.go || actNextGo === actNextKey();
    const s = t.state === 'done' && !go ? actNextLeft(t) : null,
      txt = t_(game.champ ? 'actSeeChamp' : 'actNextTurn') + (s != null ? ` (${s}s)` : '');
    if (b.textContent !== txt) b.textContent = txt;
    b.classList.toggle('counting', s != null);
    b.disabled = go;
  }
  // Chủ phòng kết thúc sớm: lượt đang dở không tính, ai dẫn đầu bàn cờ lúc này thì thắng (hòa thì cùng thắng)
  $('actEnd').onclick = () => {
    if (watch || !isAct(game) || game.phase !== 'act' || !confirm(t_('actEndQ'))) return;
    R.end();
  };
  $('actSkip').onclick = () => {
    const t = game.turn || {};
    if (t.state === 'draw') R.finish(null);
    else if (t.state === 'card') net.set(room, `act/t${t.n}/pick`, 1);
  };
  $('actBuzz').onclick = (e: any) => {
    const b = e.target.closest('[data-bz]');
    if (b && !watch) R.buzz(b.dataset.bz === 'ok');
  };
  $('actPause').onclick = () => {
    const t = game.turn || {};
    if (t.state !== 'draw' || t.buzz) return;
    save({
      turn: t.paused
        ? { ...t, paused: null, endsAt: net.now() + (t.remain || 0) }
        : { ...t, paused: true, remain: Math.max(0, t.endsAt - net.now()) },
    });
  };
  $('actMark').onclick = (e: any) => {
    const b = e.target.closest('[data-id]');
    if (b) R.finish(b.dataset.id);
  };
  $('actCheat').onclick = () => {
    const t = game.turn || {};
    if (
      watch ||
      !isAct(game) ||
      game.phase !== 'act' ||
      t.cheat ||
      !confirm(t_('actCheatQ', { name: chName(game, t.drawer) }))
    )
      return;
    R.cheat();
  };
  $('actAgain').onclick = () => R.again();
  $('actAlbum').onclick = () => $('btnAlbum').onclick();
  // 👁 Đáp án cho trọng tài (Quan: phải thấy đáp án mới chấm được ai đúng, ai sai, ai ăn gian). Giữ nút thì hiện từ, thả ra là ẩn,
  // vì máy C thường chiếu lên màn hình lớn. Không có khi chủ phòng cũng đang đoán lượt này (khán giả cũng không).
  const canPeek = () => {
    const t = game.turn || {};
    return (
      !watch &&
      isAct(game) &&
      game.phase === 'act' &&
      t.state === 'draw' &&
      (t.drawer === DEVICE_ID || !(game.ring || []).includes(DEVICE_ID))
    );
  };
  function peekHtml() {
    const cur = R.cur();
    if (!cur) return `<div class="pkHead">${esc(t_('actPeekNone'))}</div>`;
    const ws = String(cur.w)
        .split('|')
        .map((x) => x.trim())
        .filter(Boolean),
      alts = ws.slice(1);
    return (
      `<div class="pkHead">${esc(t_('actPeekHead'))}</div>` +
      actAnsWord({ word: ws[0], wx: actWx(cur, game.lang) }, game.lang, 'actBig') +
      (alts.length ? `<small class="pkAlt">${esc(t_('actPeekAlt'))} ${esc(alts.join(', '))}</small>` : '') +
      `<div class="pkPts">${'⭐'.repeat(cur.p || 1)}${ageTag(cur.a, cur.b)}</div>`
    );
  }
  const peek = (on: any) => {
    on = on && canPeek();
    const b = $('actPeekBox');
    if (on) b.innerHTML = peekHtml();
    b.classList.toggle('hidden', !on);
    $('actPeek').classList.toggle('on', on);
  };
  $('actPeek').addEventListener('pointerdown', (e: any) => {
    e.preventDefault();
    try {
      $('actPeek').setPointerCapture(e.pointerId);
    } catch (_) {}
    peek(true);
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
    $('actPeek').addEventListener(ev, () => peek(false));
  $('actPeek').addEventListener('keydown', (e: any) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      peek(true);
    }
  });
  $('actPeek').addEventListener('keyup', () => peek(false));
  $('actPeek').addEventListener('blur', () => peek(false));
  $('actPeek').addEventListener('contextmenu', (e: any) => e.preventDefault());
  setInterval(() => {
    const t = game.turn || {};
    if (isAct(game) && game.phase === 'act' && t.state === 'done') actNextLbl();
    if (!isAct(game) || game.phase !== 'act' || t.state !== 'draw') return;
    if (t.paused) {
      $('actTimer').textContent = '⏸ ' + fmt(t.remain);
      return;
    }
    const left: any = t.endsAt - net.now();
    $('actTimer').textContent = '⏱ ' + fmt(left);
    $('actTimer').classList.toggle('warn', left < 10000);
  }, 250);
  // Chủ phòng cũng chơi (Quan): gõ đáp án ngay trên màn hình bàn cờ
  $('actGuess').onsubmit = (e: any) => {
    e.preventDefault();
    const t = game.turn || {},
      v = $('actGuessIn').value.trim();
    if (
      !v ||
      watch ||
      game.phase !== 'act' ||
      t.state !== 'draw' ||
      t.paused ||
      t.drawer === DEVICE_ID ||
      !(game.ring || []).includes(DEVICE_ID)
    )
      return;
    const at: any = net.now();
    $('actGuessIn').value = '';
    net
      .set(room, `act/t${t.n}/g/${at.toString(36) + Math.random().toString(36).slice(2, 6)}`, {
        by: DEVICE_ID,
        text: v.slice(0, 60),
        at,
      })
      .catch(() => {});
  };
  // Máy C là một người chơi Activity (players/<DEVICE_ID>, tên + avatar đã lưu trên máy). Bật / tắt ở phòng chờ (game.hostPlay = false: không chơi).
  // Đến lượt chủ phòng vẽ: bảng vẽ của startAct (chạy kèm trong trang này) thay cho màn hình bàn cờ, xong lượt thì quay lại.
  let hpStop: any = null,
    hpBusy = false,
    hpStarted = false,
    playersIn = false;
  const hostPlays = () =>
    !watch && isAct(game) && (game.phase === 'lobby' ? game.hostPlay !== false : (game.ring || []).includes(DEVICE_ID));
  const hostDraws = () =>
    hostPlays() &&
    game.phase === 'act' &&
    (game.turn || {}).drawer === DEVICE_ID &&
    ['card', 'draw'].includes((game.turn || {}).state);
  async function hostPlayer() {
    if (watch || hpBusy || !playersIn || !game.phase) return;
    const want = hostPlays();
    if (want && !hpStop) {
      hpBusy = true;
      try {
        if (!hpStarted) await uniqueTabId();
        let me = players[DEVICE_ID],
          ask = false;
        if (!me || !me.name) {
          const pr: any = loadProfile() || {};
          ask = !pr.name;
          let nm = String(pr.name || t_('actHostName')).slice(0, 20);
          if (nameTaken(players, nm, DEVICE_ID)) {
            const base = nm.slice(0, 17);
            let k = 2;
            while (nameTaken(players, `${base} ${k}`, DEVICE_ID)) k++;
            nm = `${base} ${k}`;
          }
          const free = AVATARS.filter((a) => !avTaken(players, a, DEVICE_ID)),
            av = pr.av && free.includes(pr.av) ? pr.av : free[Math.floor(Math.random() * free.length)] || null;
          me = { name: nm, at: net.now(), av, host: true };
          await net.update(room, `players/${DEVICE_ID}`, me);
        } else if (!me.host) await net.update(room, `players/${DEVICE_ID}`, { host: true });
        // Chưa từng lưu tên trên máy này: hỏi tên + avatar ngay (Quan), không thì chủ phòng chỉ là "Chủ phòng"
        if (ask && game.phase === 'lobby') setTimeout(editMe, 300);
        hpStop = net.presence(room, `players/${DEVICE_ID}/online`);
        if (!hpStarted) {
          hpStarted = true;
          startAct(room, me.name, me.av, {
            back: () => {
              show('hostAct');
              renderAct();
            },
          }).catch((e) => console.warn('host player', e));
        }
      } finally {
        hpBusy = false;
      }
    } else if (!want && hpStop && game.phase === 'lobby') {
      hpStop();
      hpStop = null;
      await net.set(room, `players/${DEVICE_ID}`, null).catch(() => {});
    }
  }
  // "Bạn chơi với tên 🐧 Minh · ✏️ Đổi": đổi tên / avatar của chủ phòng ngay ở phòng chờ
  function editMe() {
    if (watch || !players[DEVICE_ID]) return;
    const me = players[DEVICE_ID] || {},
      m = $('profileModal'),
      close = () => {
        m.classList.add('hidden');
        $('profileBody').innerHTML = '';
      };
    const def = nameKey(me.name || '').startsWith(nameKey(t_('actHostName'))) && !(loadProfile() || {}).name; // tên tạm "Chủ phòng": để trống cho dễ gõ
    profileUI($('profileBody'), {
      head: t_('hostProfHead'),
      btn: t_('save'),
      name: def ? '' : me.name,
      av: me.av,
      players: () => players,
      known: me.name,
      cancel: close,
      note: `<p class="pfHostNote">${esc(t_('hostProfNote', { tag: t_('hostTag') }))}</p>`,
      submit: (v: any, a: any) => {
        saveProfile(v, a);
        net.update(room, `players/${DEVICE_ID}`, { name: v, av: a });
        close();
        paintMe();
      },
    });
    m.classList.remove('hidden');
  }
  $('actMe').onclick = (e: any) => {
    if (!e.target.closest('button')) return;
    editMe();
  };
  $('actHostPlay').onchange = () => {
    if (watch || game.phase !== 'lobby') return renderTeams();
    const on = $('actHostPlay').checked;
    try {
      localStorage.setItem('santa-host-play', on ? '1' : '0');
    } catch (e) {}
    save({ hostPlay: on ? null : false });
  };
  // Bộ từ riêng (Quan): file YAML từ một URL http(s) (GitHub, Gist, Pages…) hoặc chọn từ máy. Cả bộ nằm ở rooms/<room>/deck
  // (máy C chia thẻ từ đó, kể cả sau khi tải lại trang), game.wl = {name, n, url} = đang dùng bộ này (null = kho có sẵn).
  var deck: any = null,
    wlOpen = false,
    wlMsg = '',
    wlPending = ''; // var: renderTeams() có thể chạy trước dòng này
  // Bộ từ có sẵn: bộ sưu tập (Đủ thứ, Nhí nhố) và theo chủ đề (Quan). Độ tuổi không còn là bộ riêng: lọc bằng 🧒 nhóm tuổi: file trong words/ của chính trang, nên chạy cả online lẫn offline
  const WL_PRESETS: any = {
    everyday: 'wlPevery',
    silly: 'wlPsilly',
    'cat-animals': 'wlPcAnimals',
    'cat-food': 'wlPcFood',
    'cat-christmas': 'wlPcXmas',
    'cat-jobs': 'wlPcJobs',
    'cat-sports': 'wlPcSports',
    'cat-home': 'wlPcHome',
    'cat-vehicles': 'wlPcVehicles',
    'cat-nature': 'wlPcNature',
  };
  // Trộn nhiều bộ (Quan): game.wl.mix = ['builtin', 'cat-food', …]; deck = các bộ gộp lại, bỏ từ trùng (theo từ tiếng Anh), xáo ngẫu nhiên
  const WL_MIX = ['builtin', ...Object.keys(WL_PRESETS)];
  const wlLabel = (id: any) => t_(id === 'builtin' ? 'wlBuiltinS' : WL_PRESETS[id]);
  var wlMixOpen = false,
    wlMixSel: any = null,
    wlMixK = 0;
  function wlMixSaved() {
    try {
      const a = JSON.parse(localStorage.getItem('santa-wl-mix') || '[]');
      return Array.isArray(a) ? a.filter((id) => WL_MIX.includes(id)) : [];
    } catch (e) {
      return [];
    }
  }
  // kho có sẵn (js/words.js) đổi sang dạng bộ từ: các ngôn ngữ xếp cùng thứ tự, gợi ý từ ACT_HINTS (chủ đề = khoá actCats)
  function builtinDeck() {
    const W = window.ACT_WORDS || {},
      H = window.ACT_HINTS || {},
      words: any = [];
    for (const p of [1, 2, 3])
      ((W.en || {})[p] || []).forEach((_: any, i: any) => {
        const w: any = {},
          d: any = {};
        for (const l of WordList.LANGS) {
          const x = ((W[l] || {})[p] || [])[i],
            h = ((H[l] || {})[p] || [])[i];
          if (x) w[l] = x;
          if (h) d[l] = h;
        }
        const cat = H.cat && H.cat[p] && H.cat[p][i],
          a = ((window.ACT_AGES || {})[p] || [])[i];
        words.push({ p, w, ...(Object.keys(d).length ? { d } : {}), ...(cat ? { cat } : {}), ...(a ? { a } : {}) });
      });
    return { name: t_('wlBuiltinS'), words };
  }
  async function wlMixDeck(ids: any) {
    const ds = await Promise.all(
      ids.map((id: any) => (id === 'builtin' ? builtinDeck() : WordList.load('words/' + id + '.yaml'))),
    );
    const seen = new Set(),
      words = [];
    for (const d of ds)
      for (const e of d.words) {
        const k = actKey(e.w.en || Object.values(e.w)[0]);
        if (!seen.has(k)) {
          seen.add(k);
          words.push(e);
        }
      }
    for (let i = words.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [words[i], words[j]] = [words[j], words[i]];
    }
    return { name: ids.map(wlLabel).join(' + '), mix: ids, words };
  }
  const wlPreset = (u: any) => {
    const m = /^words\/([\w-]+)\.yaml$/.exec(u || '');
    return m && WL_PRESETS[m[1]] ? m[1] : null;
  };
  function deckOk() {
    return !!(deck && Array.isArray(deck.words) && deck.words.length);
  }
  function wlSum(d: any) {
    return {
      name: d.name || '',
      n: d.words.length,
      ...(d.url ? { url: d.url } : {}),
      ...(d.mix ? { mix: d.mix } : {}),
    };
  }
  function wlLevels(d: any) {
    return [1, 2, 3].map((p) => d.words.filter((e: any) => e.p === p).length).join(' / ');
  }
  net.on(room, 'deck', (v: any) => {
    deck = v || null;
    renderTeams();
  });
  async function wlUse(get: any) {
    if (watch || game.phase !== 'lobby') return;
    wlMsg = '⏳ ' + t_('wlLoading');
    renderTeams();
    try {
      const d = await get();
      await net.set(room, 'deck', d);
      deck = d;
      wlMsg = '';
      await save({ wl: wlSum(d) });
      wlPending = '';
    } catch (e) {
      wlPending = '';
      if ((e as any).code === 'stale') return; // đã có lựa chọn trộn mới hơn
      wlMsg =
        '❌ ' +
        ((e as any).code === 'net'
          ? t_('wlErrNet')
          : (e as any).code === 'http'
            ? t_('wlErrHttp', { e: (e as any).message })
            : t_('wlErrRead', { e: (e as any).message }));
    }
    renderTeams();
  }
  $('wlSel').onchange = () => {
    if (watch || game.phase !== 'lobby') return renderTeams();
    const v = $('wlSel').value;
    wlOpen = v === 'url';
    wlMixOpen = v === 'mix';
    wlMsg = '';
    wlPending = '';
    wlMixK++;
    if (v.startsWith('p:')) {
      wlPending = v;
      const u = 'words/' + v.slice(2) + '.yaml';
      wlUse(() => WordList.load(u));
    } else if (wlMixOpen) {
      if (!(game.wl && game.wl.mix)) wlMix(wlMixSaved());
    } else if (!wlOpen) save({ wl: null });
    else {
      if (!$('wlUrl').value)
        try {
          $('wlUrl').value = localStorage.getItem('santa-wl-url') || '';
        } catch (e) {}
      if (deckOk() && !wlPreset(deck.url) && !deck.mix) save({ wl: wlSum(deck) });
      else {
        if (game.wl) save({ wl: null });
        if ($('wlUrl').value) $('wlLoad').onclick();
      }
    }
    renderTeams();
  };
  // trộn các bộ đang chọn; lựa chọn cũ nhất bị bỏ nếu người dùng bấm nhanh nhiều ô (wlMixK)
  function wlMix(ids: any) {
    wlMixSel = ids;
    try {
      localStorage.setItem('santa-wl-mix', JSON.stringify(ids));
    } catch (e) {}
    const k = ++wlMixK;
    if (!ids.length) {
      wlMsg = '';
      save({ wl: null });
      return renderTeams();
    }
    wlPending = 'mix';
    wlUse(async () => {
      const d = await wlMixDeck(ids);
      if (k !== wlMixK) throw Object.assign(new Error('stale'), { code: 'stale' });
      return d;
    }).then(() => {
      if (k === wlMixK && game.wl && game.wl.mix) {
        wlMixSel = null;
        renderTeams();
      }
    });
  }
  $('wlMixChips').onchange = () => {
    if (watch || game.phase !== 'lobby') return renderTeams();
    wlMix(
      WL_MIX.filter((id) => {
        const c = $('wlMixChips').querySelector(`input[value="${id}"]`);
        return c && c.checked;
      }),
    );
  };
  $('wlLoad').onclick = () => {
    const u = $('wlUrl').value.trim();
    if (!u) return $('wlUrl').focus();
    try {
      localStorage.setItem('santa-wl-url', u);
    } catch (e) {}
    wlUse(() => WordList.load(u));
  };
  $('wlUrl').onkeydown = (e: any) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      $('wlLoad').onclick();
    }
  };
  $('wlFile').onclick = () => {
    if (!watch && game.phase === 'lobby') $('wlFileIn').click();
  };
  $('wlFileIn').onchange = () => {
    const f = $('wlFileIn').files[0];
    $('wlFileIn').value = '';
    if (!f) return;
    wlUse(async () => WordList.fromText(await f.text(), f.name.replace(/\.(ya?ml|json|txt)$/i, '')));
  };
  function renderDeck() {
    const on = !!game.wl,
      lobby = game.phase === 'lobby' && !watch;
    const pre = on && wlPreset(game.wl.url),
      mix = on && Array.isArray(game.wl.mix) ? game.wl.mix : null;
    $('wlSel').value = wlPending || (mix ? 'mix' : pre ? 'p:' + pre : wlMixOpen ? 'mix' : on || wlOpen ? 'url' : '');
    $('wlSel').disabled = !lobby;
    const sv = $('wlSel').value; // bộ có sẵn: chỉ hiện dòng trạng thái, không cần ô địa chỉ / chọn file
    $('wlBox').classList.toggle('hidden', !sv);
    $('wlBox')
      .querySelectorAll('.wlRow, .wlActs')
      .forEach((el: any) => el.classList.toggle('hidden', sv !== 'url'));
    ['wlUrl', 'wlLoad', 'wlFile'].forEach((id) => {
      $(id).disabled = !lobby;
    });
    // trộn nhiều bộ: một ô chọn cho mỗi bộ (kho có sẵn + bộ sưu tập + bộ theo chủ đề)
    $('wlMix').classList.toggle('hidden', sv !== 'mix');
    const pick: any = wlMixSel || mix || [],
      chips = WL_MIX.map(
        (id) =>
          `<label class="wlChip${pick.includes(id) ? ' on' : ''}"><input type="checkbox" value="${id}"${pick.includes(id) ? ' checked' : ''}${lobby ? '' : ' disabled'}><span>${esc(wlLabel(id))}</span></label>`,
      ).join('');
    if ($('wlMixChips').dataset.h !== chips) {
      $('wlMixChips').dataset.h = chips;
      $('wlMixChips').innerHTML = chips;
    }
    if (on && !pre && !$('wlUrl').value && game.wl.url) $('wlUrl').value = game.wl.url;
    const ok: any =
      on && deckOk()
        ? mix
          ? '✅ ' + t_('wlMixOk', { k: mix.length, n: game.wl.n, lv: wlLevels(deck) })
          : '✅ ' +
            t_('wlOk', {
              name: pre ? t_(WL_PRESETS[pre]) : game.wl.name || t_('wlCustom'),
              n: game.wl.n,
              lv: wlLevels(deck),
            })
        : '';
    const html = esc(wlMsg || ok || (on ? '⚠️ ' + t_('wlMissing') : sv === 'mix' ? t_('wlMixNone') : ''));
    if ($('wlStatus').dataset.h !== html) {
      $('wlStatus').dataset.h = html;
      $('wlStatus').innerHTML = html;
    }
    $('wlStatus').classList.toggle('bad', /^❌|^⚠️/.test(wlMsg || (ok ? '' : html)));
    renderAge();
  }
  // 🧒 nhóm tuổi: chip của các nhóm đã chọn, danh sách ô tích, và số từ hợp tuổi trong bộ đang dùng (quá ít thì báo là sẽ dùng cả bộ)
  function renderAge() {
    if (!ageSet) return;
    const lobby = game.phase === 'lobby' && !watch,
      sel = ageSel(ageSet),
      all = ageSet.length === ACT_AGE_GROUPS.length;
    $('ageBtn').disabled = !lobby;
    if (!lobby && ageOpen) ageShow(false);
    const chips = !ageSet.length
      ? `<i class="ageChip none">${esc(t_('ageNoneSel'))}</i>`
      : all
        ? `<i class="ageChip">${esc(t_('ageAll'))}</i>`
        : ageSet.map((g) => `<i class="ageChip">${esc(ageLbl(g))}</i>`).join('');
    if ($('ageChips').dataset.h !== chips) {
      $('ageChips').dataset.h = chips;
      $('ageChips').innerHTML = chips;
    }
    const list =
      `<label class="ageOpt ageAllOpt"><input type="checkbox" id="ageAllChk"${all ? ' checked' : ''}> <span>${esc(t_('ageSelAll'))}</span></label>` +
      ACT_AGE_GROUPS.map(
        (g) =>
          `<label class="ageOpt"><input type="checkbox" data-g="${g}"${ageSet.includes(g) ? ' checked' : ''}> <span>${esc(t_('ageYears', { g: ageLbl(g) }))}</span></label>`,
      ).join('');
    if ($('ageList').dataset.h !== list) {
      $('ageList').dataset.h = list;
      $('ageList').innerHTML = list;
    }
    const ac = $('ageAllChk');
    if (ac) ac.indeterminate = !all && ageSet.length > 0;
    let html = '',
      bad = false;
    if (sel) {
      let ws = [];
      if (game.wl && deckOk()) ws = deck.words.map((e: any) => [e.a, e.b]);
      else {
        const W = (window.ACT_WORDS || {}).en || {},
          A = window.ACT_AGES || {};
        ws = [1, 2, 3].flatMap((p) => (W[p] || []).map((_: any, i: any) => [(A[p] || [])[i]]));
      }
      const n = ws.filter(([a, b]: any) => actAgeOk(sel, a, b)).length,
        tagged = ws.some(([a]: any) => a);
      bad = n < ACT_AGE_MIN || !tagged;
      html = esc(
        !tagged
          ? '⚠️ ' + t_('ageNone')
          : bad
            ? '⚠️ ' + t_('ageFew', { n })
            : '🧒 ' + t_('ageOk', { n, total: ws.length }),
      );
    } else if (!ageSet.length) html = esc('🧒 ' + t_('ageNoneTip'));
    // người chơi trọng tài bấm Bắt đầu cũng dùng đúng nhóm tuổi
    if (lobby && game.phase && JSON.stringify((game.cfg || {}).age || null) !== JSON.stringify(sel))
      save({ cfg: hostCfg() });
    const st = $('ageStatus');
    if (st.dataset.h !== html) {
      st.dataset.h = html;
      st.innerHTML = html;
    }
    st.classList.toggle('hidden', !html);
    st.classList.toggle('bad', bad);
  }

  function renderAct() {
    if (!isAct(game) || !game.ring) return;
    const t = game.turn || {},
      final = game.phase === 'final';
    // kết thúc: cột bên phải thành danh sách đáp án (tranh + từ + ai đoán đúng) thay cho các lượt đoán
    if (final && !actAllOff)
      actAllOff = net.on(room, 'act', (v: any) => {
        actAll = v || {};
        if (game.phase === 'final') renderAct();
      });
    else if (!final && actAllOff) {
      actAllOff();
      actAllOff = null;
      actAll = null;
    }
    actVoiceSync(room, game, 'host', () => !watch && (game.turn || {}).drawer !== DEVICE_ID, renderAct);
    actView(beep).render(game, R.guesses(), actStream, { ans: actAll });
    // chấm tay: không có người vẽ và không có chính máy C (khi chủ phòng cũng chơi)
    const mark =
      t.state === 'draw' && !final
        ? `<div class="actMarkL">${esc(t_('actMarkL'))}</div>` +
          game.ring
            .filter((id: any) => id !== t.drawer && id !== DEVICE_ID && !isBlk(id) && !(t.out || []).includes(id))
            .map(
              (id: any) =>
                `<button data-id="${esc(id)}" style="--c:${chColor(game, id)}">✔ ${esc(chAvName(game, id))}</button>`,
            )
            .join('')
        : '';
    if ($('actMark').dataset.h !== mark) {
      $('actMark').dataset.h = mark;
      $('actMark').innerHTML = mark;
    }
    $('actPause').classList.toggle('hidden', t.state !== 'draw' || final || !!t.buzz);
    $('actPause').textContent = t_(t.paused ? 'resume' : 'pause');
    $('actSkip').classList.toggle('hidden', !(t.state === 'draw' || t.state === 'card') || final);
    $('actNext').classList.toggle('hidden', t.state !== 'done' || final);
    actNextLbl();
    $('actEnd').classList.toggle('hidden', final);
    $('actCheat').classList.toggle(
      'hidden',
      final || !!t.cheat || !(t.state === 'draw' || (t.state === 'done' && t.winner)),
    );
    const pk = canPeek();
    $('actPeek').classList.toggle('hidden', !pk);
    if (!pk && !$('actPeekBox').classList.contains('hidden')) peek(false);
    // chủ phòng cũng chơi: ô đoán ngay dưới các lượt đoán (người vẽ là người khác)
    const canGuess = !watch && !final && t.state === 'draw' && t.drawer !== DEVICE_ID && game.ring.includes(DEVICE_ID);
    $('actGuess').classList.toggle('hidden', !canGuess);
    $('actGuessIn').disabled = $('actGuessGo').disabled = !!t.paused;
    $('actAgain').classList.toggle('hidden', !final);
    $('actAlbum').classList.toggle('hidden', !(final && game.archive));
  }

  function renderTeams() {
    // Chỉ cho bắt đầu khi tất cả các đội đã vào phòng
    const T = teamsOf(game),
      n = T.length;
    const online = isOnline(game);
    // 🚫 máy vẽ bị chặn = đội chưa có người vẽ (chủ phòng đưa chỗ cho máy khác bằng 📱 / QR của đội)
    const drOk = (t: any) => !!(teams[t] && teams[t].online && !isBlk(teams[t].device));
    const missing = T.filter((t) => !drOk(t) || (online && !guideCount(teams[t])));
    $('btnStart').disabled = missing.length > 0;
    ['hostLobby', 'hostDraw'].forEach((id) => $(id).classList.toggle('online', online));
    $('playSel').value = online ? 'online' : isSolo(game) ? game.play : 'hall';
    $('playSel').disabled = !!watch || game.phase !== 'lobby';
    $('hostLobby').classList.toggle('chain', isChain(game));
    $('hostLobby').classList.toggle('act', isAct(game));
    $('hostLobby').classList.toggle('solo', isSolo(game));
    if (isSolo(game)) renderChainLobby();
    $('actHostPlay').checked = game.hostPlay !== false;
    $('actHostPlay').disabled = !!watch || game.phase !== 'lobby';
    if (isAct(game)) renderDeck();
    const hp = players[DEVICE_ID],
      meHtml =
        !watch && isAct(game) && game.hostPlay !== false && hp && hp.name
          ? `<span>${esc(t_('actMeAs', { who: (hp.av ? hp.av + ' ' : '') + hp.name }))}${hostTagH({ host: DEVICE_ID }, DEVICE_ID)}</span> <button type="button" class="linkBtn">${esc(t_('hostEdit'))}</button>`
          : '';
    if ($('actMe').dataset.h !== meHtml) {
      $('actMe').dataset.h = meHtml;
      $('actMe').innerHTML = meHtml;
    }
    document.querySelectorAll('#teamCount [data-n]').forEach((b: any) => b.classList.toggle('on', +b.dataset.n === n));
    $('joinBox').dataset.n = n;
    $('lobbyMain').classList.toggle('many', n > 2);
    document.querySelector('.drawLayout')!.classList.toggle('many', n > 2);
    document
      .querySelectorAll('.joinCol[data-team], .stRow[data-team]')
      .forEach((el: any) => el.classList.toggle('hidden', !T.includes(el.dataset.team)));
    for (const t of T) {
      const on = drOk(t),
        bd = teams[t] && teams[t].online && !on; // bd: máy vẽ đang nối nhưng bị chặn
      $('st' + t).className = 'st' + (on ? ' on' : '');
      // Đội đã có máy vẽ: làm mờ QR + ẩn link ở phòng chờ để người khác không quét được nữa
      $('qr' + t)
        .closest('.joinCol')
        .classList.toggle('joined', !!on);
      // Tên người chơi trên thẻ đội (Quan): "✏️ 🐧 Minh", máy gợi ý "🗣️ Lan, Hùng"
      const who = (p: any) =>
          p && p.name ? (AVATARS.includes(p.av) ? p.av + ' ' : '') + String(p.name).slice(0, 20) : '',
        wd = on && who(teams[t].who);
      $('st' + t).textContent = on
        ? wd
          ? '✏️ ' + wd
          : t_('connected')
        : bd
          ? (who(teams[t].who) ? who(teams[t].who) + ' · ' : '') + t_('plStBlocked')
          : t_('notJoined');
      const gn = guideCount(teams[t]),
        gw = Object.entries((teams[t] && teams[t].guides) || {})
          .filter(([id, v]) => v === true && !isBlk(id))
          .map(([id]) => who((teams[t].gwho || {})[id]))
          .filter(Boolean);
      $('gst' + t).className = 'st' + (gn ? ' on' : '');
      $('gst' + t).textContent = gn
        ? gw.length
          ? '🗣️ ' + gw.join(', ') + (gn > gw.length ? ` +${gn - gw.length}` : '')
          : t_('guidesOn', { n: gn })
        : t_('notJoined');
      const lv = streams[t],
        img = online && game.phase === 'drawing' && lv && lv.r === game.round && lv.img;
      $('lv' + t).classList.toggle('hidden', !img);
      if (img && $('lv' + t).getAttribute('src') !== img) $('lv' + t).src = img;
      if (!$('nm' + t).querySelector('input')) showName(t);
      const done = drawings[game.round] && drawings[game.round][t];
      $('d' + t).className = 'st' + (done ? ' done' : on ? ' on' : '');
      const html =
        done || !on
          ? `${esc(teamName(teams, t))}: ${done ? t_('submitted') : bd ? '🚫 ' + esc(t_('plStBlocked')) : t_('disconnected')}`
          : `<span>${esc(teamName(teams, t))}</span><span class="drawAnim" title="${t_('drawingNow')}"><svg viewBox="0 0 120 34"><path d="M4,24 C18,4 30,30 44,14 S70,4 80,22 S104,30 116,10"/></svg><span class="pencil">✏️</span></span>`;
      if ($('d' + t).dataset.h !== html) {
        $('d' + t).dataset.h = html;
        $('d' + t).innerHTML = html;
      }
    }
  }

  let lastRendered = '';
  function render() {
    document.body.classList.toggle('soloRoom', isSolo(game));
    plPaint();
    document
      .querySelectorAll('.rNum')
      .forEach((e) => (e.textContent = `${game.round || ''}/${game.totalRounds || ''}`));
    // Ván xong: lưu vào album (một lần), rồi hiện nút "Xem lại & tải tranh"
    if (game.phase === 'final' && !game.archive && !watch && !archiving && !isSolo(game)) {
      archiving = true; // Activity / Tam sao: trọng tài lưu
      archiveGame(room, game, teams)
        .then((id) => save({ archive: id }))
        .catch((e) => console.warn('archive', e))
        .finally(() => {
          archiving = false;
        });
    }
    $('btnAlbum').classList.toggle('hidden', !(game.phase === 'final' && game.archive));
    const key = [game.phase, game.round, game.revealTeam, game.restartId || '', nTeams(game)].join('|');
    if (key === lastRendered && game.phase !== 'reveal' && !isSolo(game)) return;
    const changed = key !== lastRendered;
    lastRendered = key;
    Santa.learn(game.custom); // ảnh tự thêm mà máy này (khán giả) chưa biết
    if (game.phase === 'lobby') show('hostLobby');
    else if (isChain(game) && game.phase === 'chain') {
      show('hostChain');
      renderChain();
    } else if (isChain(game) && (game.phase === 'show' || game.phase === 'final')) {
      show('hostStory');
      renderStory();
    } else if (isAct(game) && (game.phase === 'act' || game.phase === 'final')) {
      if (!hostDraws()) show('hostAct');
      renderAct();
    } else if (game.phase === 'drawing' || game.phase === 'collect') {
      show('hostDraw');
      const pose = game.order[(game.round - 1) % game.order.length];
      $('modelSvg').innerHTML = Santa.render(pose);
      $('poseName').textContent = Santa.name(pose);
      $('poseName').classList.toggle('long', Santa.name(pose).length > 60);
      document.querySelector('.drawLayout')!.classList.toggle('wide', Santa.isWide(pose));
      $('btnStopEarly').classList.toggle('hidden', game.phase !== 'drawing');
      $('btnPause').classList.toggle('hidden', game.phase !== 'drawing');
      $('btnNewPic').classList.toggle('hidden', game.phase !== 'drawing');
      resetNewPic();
      if (game.phase === 'collect') {
        $('timer').textContent = t_('timeUp');
        $('timer').classList.remove('warn');
      }
    } else if (game.phase === 'reveal') {
      show('hostReveal');
      if (changed) setupReveal();
      else updateNextBtn();
    } else if (game.phase === 'roundEnd' || game.phase === 'final') {
      show('hostResult');
      renderResult();
    }
    renderTeams();
    if (game.phase === 'drawing') pauseBtn();
  }

  // vòng lặp đồng hồ
  let lastSec: any = null;
  setInterval(() => {
    if (game.phase !== 'drawing') return;
    if (game.paused) {
      $('timer').textContent = '⏸ ' + fmt(game.remain);
      $('timer').classList.remove('warn');
      return;
    }
    const left: any = game.endsAt - net.now();
    $('timer').textContent = fmt(left);
    $('timer').classList.toggle('warn', left < 10000);
    const sec = Math.ceil(left / 1000);
    if (sec !== lastSec && sec <= 5 && sec > 0) beep(660);
    lastSec = sec;
    if (left <= 0) {
      beep(440, 0.6);
      save({ phase: 'collect', collectAt: net.now() });
    }
  }, 200);

  let collectTimer: any = null;
  function maybeFinishCollect() {
    if (game.phase !== 'collect') return;
    const d = drawings[game.round] || {};
    const go = () => {
      if (game.phase === 'collect') save({ phase: 'reveal', revealTeam: revealSeq(game, game.round)[0] });
    };
    if (teamsOf(game).every((t) => d[t])) {
      clearTimeout(collectTimer);
      setTimeout(go, 800);
    } else if (!collectTimer)
      collectTimer = setTimeout(() => {
        collectTimer = null;
        go();
      }, 8000);
  }
  net.on(room, 'game/phase', (p: any) => {
    if (p === 'collect') {
      collectTimer = null;
      setTimeout(maybeFinishCollect, 50);
    }
  });

  // Thử micro ở phòng chờ: im lặng một chút để đo nền, rồi vỗ tay thử 5 giây
  let micTesting = false;
  $('btnMic').onclick = () => $('micModal').classList.remove('hidden');
  $('micClose').onclick = () => {
    if (!micTesting) $('micModal').classList.add('hidden');
  };
  $('btnMicTest').onclick = async () => {
    if (micTesting) return;
    micTesting = true;
    $('btnMicTest').disabled = true;
    const msg = $('micMsg'),
      fill = $('micFill');
    msg.className = 'micMsg';
    msg.removeAttribute('data-i18n');
    try {
      await meter.init();
      msg.textContent = t_('quiet');
      await meter.calibrate(1200);
      msg.textContent = t_('micClapNow');
      const res = await meter.measure(5000, ({ claps, above, remain }: any) => {
        fill.style.width = Math.min(100, (above / 35) * 100) + '%';
        msg.textContent = t_('micLive', { n: claps, s: Math.ceil(remain / 1000) });
      });
      fill.style.width = '0';
      if (res.peak >= 6) {
        msg.textContent = t_('micOk', { n: res.claps });
        msg.classList.add('ok');
      } else {
        msg.textContent = t_('micQuiet');
        msg.classList.add('bad');
      }
    } catch (e) {
      msg.textContent = t_('micBad', { err: (e as any).message });
      msg.classList.add('bad');
    }
    micTesting = false;
    $('btnMicTest').disabled = false;
  };
  $('btnStart').onclick = async () => {
    if (isChain(game)) return startChainGame();
    if (isAct(game)) return startActGame();
    const T = teamsOf(game);
    if (!T.every((t) => teams[t] && teams[t].online)) return;
    countPlay(isOnline(game) ? 'online' : 'hall');
    wakeLock();
    beep(880, 0.05);
    try {
      await meter.init();
    } catch (e) {
      alert(t_('micFail', { err: (e as any).message }));
    }
    const order = enabledPoses().sort(() => Math.random() - 0.5); // chỉ các hình được chọn trong Cài đặt
    const dur = Math.max(5, Math.round(parseFloat($('setDur').value || 3) * 60));
    await net.set(room, 'drawings', null);
    net.set(room, 'fans', null).catch(() => {});
    await Promise.all(['stream', 'chat'].map((k) => net.set(room, k, null).catch(() => {})));
    await net.set(room, 'game', {
      phase: 'drawing',
      ...(isOnline(game) ? { play: 'online' } : {}),
      fans: $('setFans').checked,
      round: 1,
      totalRounds: Math.max(1, parseInt($('setRounds').value) || 4),
      duration: dur,
      measure: Math.max(3, parseInt($('setMeasure').value) || 8),
      order,
      custom: customMap(order),
      endsAt: net.now() + dur * 1000,
      teamCount: T.length,
      scores: zeroScores(T.length),
      results: {},
      gameId: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    });
  };
  $('btnStopEarly').onclick = () => save({ endsAt: net.now(), paused: false });
  $('btnPause').onclick = () => {
    if (game.phase !== 'drawing') return;
    if (game.paused) save({ paused: false, endsAt: net.now() + (game.remain || 0) });
    else save({ paused: true, remain: Math.max(0, game.endsAt - net.now()) });
  };
  // Chơi lại lượt này với hình khác (khi hình này đã vẽ rồi)
  const resetNewPic = () => $('newPicModal').classList.add('hidden');
  $('btnNewPic').onclick = () => {
    if (game.phase === 'drawing') $('newPicModal').classList.remove('hidden');
  };
  $('newPicNo').onclick = resetNewPic;
  $('newPicYes').onclick = async () => {
    resetNewPic();
    if (game.phase !== 'drawing' || !game.order) return;
    const order = [...game.order],
      i = (game.round - 1) % order.length;
    // ưu tiên hình chưa chơi (các vị trí sau lượt hiện tại), nếu hết thì lấy bất kỳ hình khác
    const future = [];
    for (let k = game.round; k < order.length; k++) future.push(k);
    const k = future.length
      ? future[Math.floor(Math.random() * future.length)]
      : (i + 1 + Math.floor(Math.random() * (order.length - 1))) % order.length;
    [order[i], order[k]] = [order[k], order[i]];
    try {
      await net.set(room, `drawings/${game.round}`, null);
      await save({
        order,
        endsAt: net.now() + game.duration * 1000,
        paused: false,
        remain: null,
        restartId: Date.now(),
      });
    } catch (e) {
      alert((e as any).message);
    }
  };
  const pauseBtn = () => {
    $('btnPause').textContent = t_(game.paused ? 'resume' : 'pause');
    $('btnPause').classList.toggle('green', !!game.paused);
  };

  // ---- chấm bài ----
  let measuring = false;
  function setupReveal() {
    const t = game.revealTeam,
      r = game.round,
      img = drawings[r] && drawings[r][t];
    const pose = game.order[(r - 1) % game.order.length];
    $('revTeam').textContent = teamName(teams, t);
    $('revTeam').className = 't' + t;
    $('revImg').classList.toggle('hidden', !img);
    $('revMissing').classList.toggle('hidden', !!img);
    if (img) $('revImg').src = img;
    $('refSvg').innerHTML = Santa.render(pose);
    const res = game.results && game.results[r] && game.results[r][t];
    $('clapNum').textContent = res ? res.claps : 0;
    $('barFill').style.width = '0';
    $('manualClaps').value = res ? res.claps : '';
    $('meterMsg').className = 'meterMsg';
    $('meterMsg').textContent = res ? t_('measured') : t_(watch ? 'watchWaitClap' : 'pressMeasure');
    measuredUI(!!res);
    updateNextBtn();
    fanUI();
  }
  function updateNextBtn() {
    const r = game.round,
      t = game.revealTeam;
    const res = (game.results && game.results[r]) || {},
      next = revealSeq(game, r).find((x) => x !== t && !res[x]);
    const b = $('btnNextTeam');
    b.classList.toggle('hidden', !res[t]);
    b.textContent = next ? t_('nextTeam', { team: teamName(teams, next) }) : t_('seeRound');
  }
  async function saveClaps(claps: any, fans?: any) {
    // fans = {claps, n}: phần của khán giả (đã cộng trong claps)
    const r = game.round,
      t = game.revealTeam,
      v = fans && fans.n ? { claps, fans: fans.claps, fanN: fans.n } : { claps };
    // cập nhật ngay tại chỗ, không chờ Firebase báo về (tránh nút "Tiếp" không hiện)
    game.results = game.results || {};
    game.results[r] = { ...(game.results[r] || {}), [t]: v };
    updateNextBtn();
    await net.set(room, `game/results/${r}/${t}`, v);
    updateNextBtn();
  }
  $('btnManual').onclick = async () => {
    const v = parseInt($('manualClaps').value);
    if (isNaN(v)) return;
    $('clapNum').textContent = v;
    await saveClaps(v);
    measuredUI(true);
  };
  $('btnMeasure').onclick = async () => {
    if (measuring) return;
    measuring = true;
    $('btnMeasure').disabled = true;
    const msg = $('meterMsg'),
      r = game.round,
      t = game.revealTeam;
    let fanSum = 0,
      fanN = 0,
      offFans = null;
    try {
      await meter.init();
      // Khán giả góp tiếng vỗ tay: mỗi máy ghi fans/<r>/<t>/<máy> = số tiếng vỗ tay của nó (đo lại thì xoá số cũ)
      if (game.fans !== false) {
        await net.set(room, `fans/${r}/${t}`, null).catch(() => {});
        offFans = net.on(room, `fans/${r}/${t}`, (v: any) => {
          const a = Object.values(v || {})
            .map((x) => Math.max(0, Math.round(+(x as any)) || 0))
            .filter((x) => x > 0);
          fanSum = a.reduce((s, x) => s + x, 0);
          fanN = a.length;
        });
      }
      if (!meter.calibratedRound || meter.calibratedRound !== game.round) {
        msg.className = 'meterMsg';
        msg.textContent = t_('quiet');
        net
          .set(room, 'live', { claps: 0, above: 0, k: 'quiet', r: game.round, t: game.revealTeam, at: Date.now() })
          .catch(() => {});
        await meter.calibrate(1500);
        meter.calibratedRound = game.round;
      }
      for (const c of ['3', '2', '1']) {
        msg.className = 'meterMsg go';
        msg.textContent = c;
        beep(600);
        await new Promise((r) => setTimeout(r, 800));
      }
      msg.textContent = t_('clapNow');
      beep(1000, 0.3);
      let lastLive = 0;
      clapFx.h = clapFx.f = clapFx.lh = clapFx.lf = 0;
      // f = phần của khán giả trong claps: máy khán giả hiện emoji riêng cho phần này
      const live: any = (claps: any, above: any, k: any, p?: any) =>
        net
          .set(room, 'live', {
            claps,
            above,
            f: fanSum,
            k,
            p: p || null,
            r: game.round,
            t: game.revealTeam,
            at: Date.now(),
          })
          .catch(() => {});
      live(0, 0, 'clapNow');
      const res = await meter.measure(game.measure * 1000, ({ claps: mine, above, remain }: any) => {
        const claps = mine + fanSum;
        if (Date.now() - lastLive > 250) {
          lastLive = Date.now();
          live(claps, above, 'secLeft', { s: Math.ceil(remain / 1000) });
        }
        $('clapNum').textContent = claps;
        $('barFill').style.width = Math.min(100, (above / 35) * 100) + '%';
        showClaps(mine, fanSum);
        msg.className = 'meterMsg';
        msg.textContent = t_('secLeft', { s: Math.ceil(remain / 1000) });
      });
      $('barFill').style.width = '0';
      // máy khán giả bắt đầu đo trễ hơn một chút (mạng): chờ số cuối của họ
      if (offFans && fanN) {
        msg.textContent = t_('fanWait');
        await new Promise((ok) => setTimeout(ok, 1800));
      }
      if (offFans) {
        offFans();
        offFans = null;
      }
      showClaps(res.claps, fanSum);
      const total = res.claps + fanSum,
        fans = { claps: fanSum, n: fanN };
      const rk = fanN ? 'resultFans' : 'result',
        rp = { n: total, f: fanSum, k: fanN };
      $('clapNum').textContent = total;
      msg.textContent = t_(rk, rp);
      beep(1200, 0.2);
      live(total, 0, rk, rp);
      $('manualClaps').value = total;
      await saveClaps(total, fans);
      measuredUI(true);
    } catch (e) {
      msg.textContent = t_('micErr', { err: (e as any).message });
      $('hostReveal').classList.add('micFail');
    }
    if (offFans) offFans();
    measuring = false;
    $('btnMeasure').disabled = false;
  };
  // Đã đo xong: ẩn nút đo to, chỉ còn nút "Tiếp" nổi bật; "Đo lại" là nút nhỏ phòng khi cần
  function measuredUI(done: any) {
    $('btnMeasure').classList.toggle('hidden', done);
    $('btnMeasure').disabled = false;
    $('btnRemeasure').classList.toggle('hidden', !done);
  }
  $('btnRemeasure').onclick = () => {
    measuredUI(false);
    $('btnMeasure').click();
  };
  // Chỉ tiếng vỗ tay đo bằng micro máy chủ mới bay lên 👏; phần của khán giả bay lên bằng emoji khác (Quan)
  // clapFx.h / .f = số đã hiện hiệu ứng, .lh / .lf = số nhận lần trước (số giảm = lượt đo mới)
  const FAN_FX = ['🙌', '💖', '🎉', '⭐', '🥳'],
    clapFx = { h: 0, f: 0, lh: 0, lf: 0 };
  function showClaps(h: any, f: any) {
    // h = máy chủ, f = khán giả
    if (h < clapFx.lh) clapFx.h = 0;
    if (f < clapFx.lf) clapFx.f = 0;
    clapFx.lh = h;
    clapFx.lf = f;
    while (clapFx.h < h) {
      clapFx.h += 3;
      spawnClap(false);
    }
    while (clapFx.f < f) {
      clapFx.f += 2;
      spawnClap(true);
    }
  }
  function spawnClap(fan: any) {
    const p = document.createElement('div');
    p.className = fan ? 'clapP fan' : 'clapP';
    p.textContent = fan ? FAN_FX[Math.floor(Math.random() * FAN_FX.length)] : '👏';
    p.style.left = Math.random() * 95 + '%';
    $('clapRain').appendChild(p);
    setTimeout(() => p.remove(), 1900);
  }
  $('btnNextTeam').onclick = async () => {
    const r = game.round,
      t = game.revealTeam,
      T = teamsOf(game);
    const res = (game.results && game.results[r]) || {},
      next = revealSeq(game, r).find((x) => x !== t && !res[x]);
    if (next) return save({ revealTeam: next });
    // Đội vỗ tay to nhất thắng lượt (bằng nhau thì cùng thắng); winner = 'A', 'AC'… hoặc 'draw'
    const w = topTeams(T, (x: any) => (res[x] ? res[x].claps : 0)),
      winner = w.length ? w.join('') : 'draw';
    const scores = { ...zeroScores(T.length), ...(game.scores || {}) };
    w.forEach((x: any) => (scores[x] = (scores[x] || 0) + 1));
    await net.set(room, `game/results/${r}/winner`, winner);
    await save({ phase: r >= game.totalRounds ? 'final' : 'roundEnd', scores, revealTeam: null });
  };
  // khán giả: nhận số tiếng vỗ tay trực tiếp từ máy C
  if (watch) {
    let liveSeen = false;
    net.on(room, 'live', (v: any) => {
      const first = !liveSeen;
      liveSeen = true;
      lastLive = v;
      if (!v || game.phase !== 'reveal' || v.r !== game.round || v.t !== game.revealTeam) return;
      if (!first) fanLive(v); // giá trị cũ lúc mới mở trang không tính
      $('clapNum').textContent = v.claps || 0;
      $('barFill').style.width = Math.min(100, ((v.above || 0) / 35) * 100) + '%';
      const m = $('meterMsg');
      m.className = 'meterMsg';
      m.textContent = t_(v.k, v.p || undefined);
      if (v.k === 'clapNow') clapFx.h = clapFx.f = clapFx.lh = clapFx.lf = 0;
      const f = Math.max(0, +v.f || 0);
      showClaps(Math.max(0, (v.claps || 0) - f), f);
    });
  }
  // ---- khán giả góp tiếng vỗ tay (Quan) ----
  // Máy khán giả bấm 🙌: dùng micro của nó (cần HTTPS hoặc localhost), không có micro thì bấm nút 👏 (mỗi lần = 2).
  // Đo theo nhịp máy C qua "live": 'quiet' = đo tiếng ồn nền, 'clapNow' = đo trong game.measure giây.
  let fan: any = null,
    fanBusy = false,
    lastLive: any = null;
  const FAN_TAP = 2;
  function fanUI() {
    const on = watch && game.fans !== false && game.phase === 'reveal';
    $('fanBox').classList.toggle('hidden', !on);
    if (!on) return;
    $('btnFanJoin').classList.toggle('hidden', !!fan);
    if (!fanBusy) {
      $('btnFanTap').classList.add('hidden');
      $('fanMsg').textContent = fan ? t_(fan.mode === 'mic' ? 'fanMic' : 'fanTap') : '';
    }
  }
  $('btnFanJoin').onclick = async () => {
    if (fan || fanBusy) return;
    fanBusy = true;
    $('btnFanJoin').disabled = true;
    try {
      await meter.init();
      $('fanMsg').textContent = t_('fanQuiet');
      await meter.calibrate(1200);
      fan = { mode: 'mic' };
    } catch (e) {
      fan = { mode: 'tap' };
    }
    fan.at = lastLive && lastLive.at; // lượt đo đang diễn ra (nếu có) thì bỏ qua
    fanBusy = false;
    $('btnFanJoin').disabled = false;
    fanUI();
  };
  async function fanLive(v: any) {
    if (!fan || fanBusy || game.fans === false) return;
    if (v.k === 'quiet' && fan.mode === 'mic') {
      fanBusy = true;
      $('fanMsg').textContent = t_('fanQuiet');
      try {
        await meter.calibrate(1400);
      } catch (e) {}
      fanBusy = false;
      fanUI();
      return;
    }
    if (v.k !== 'clapNow' || v.at === fan.at) return;
    fan.at = v.at;
    fanBusy = true;
    const path = `fans/${v.r}/${v.t}/${DEVICE_ID}`,
      ms = (game.measure || 8) * 1000,
      msg = $('fanMsg');
    let lastW = 0,
      n = 0;
    const put: any = (x: any, force?: any) => {
      msg.textContent = t_('fanMine', { n: x });
      if (force || Date.now() - lastW > 400) {
        lastW = Date.now();
        return net.set(room, path, x).catch(() => {});
      }
    };
    try {
      if (fan.mode === 'mic') n = (await meter.measure(ms, ({ claps }: any) => put(claps))).claps;
      else {
        const b = $('btnFanTap');
        let lastTap = 0;
        b.classList.remove('hidden');
        b.onpointerdown = (e: any) => {
          e.preventDefault();
          const now = performance.now();
          if (now - lastTap < 80) return;
          lastTap = now;
          n += FAN_TAP;
          put(n);
        };
        put(0, true);
        await new Promise((ok) => setTimeout(ok, ms));
        b.onpointerdown = null;
        b.classList.add('hidden');
      }
      await put(n, true);
    } catch (e) {}
    fanBusy = false;
    $('btnFanJoin').classList.toggle('hidden', !!fan);
  }
  net.on(room, 'game/results', (v: any) => {
    if (v) game.results = v;
    if (game.phase === 'reveal') updateNextBtn();
  });

  let quietFx = false;
  window.addEventListener('langchange', () => {
    renderTeams();
    if (game.phase === 'drawing') pauseBtn();
    lastRendered = '';
    quietFx = true;
    if (!measuring) render();
    else renderTeams();
    quietFx = false;
    if (game.phase === 'reveal') updateNextBtn();
  });
  function renderResult() {
    const r = game.round,
      res = (game.results && game.results[r]) || {},
      T = teamsOf(game),
      sc = { ...zeroScores(T.length), ...(game.scores || {}) };
    const final = game.phase === 'final',
      many = T.length > 2;
    const claps = (t: any) => (res[t] ? res[t].claps || 0 : 0),
      tot = (t: any) => totalClaps(game.results, t);
    const val = (t: any) => (final ? sc[t] || 0 : claps(t));
    const wins = final ? topTeams(T, val) : res.winner && res.winner !== 'draw' ? res.winner.split('') : [];
    const names = (ts: any) => ts.map((t: any) => teamName(teams, t)).join(' & ');
    // Xếp hạng (đồng hạng khi bằng điểm); 3–4 đội: thẻ xếp theo hạng, có huy chương. Chung cuộc: bằng lượt thắng thì xếp theo tổng vỗ tay (chỉ để sắp thẻ)
    const rankOf = (t: any) => 1 + T.filter((x) => val(x) > val(t)).length,
      MEDAL = ['', '🥇', '🥈', '🥉', '4️⃣'];
    const sorted = [...T].sort(
      (x, y) =>
        (val(y) as any) - (val(x) as any) ||
        (final ? (tot(y) as any) - (tot(x) as any) : 0) ||
        T.indexOf(x) - T.indexOf(y),
    );
    $('versus').classList.toggle('many', many);
    $('versus').dataset.n = T.length;
    document.querySelector('#versus .vs-mid')!.classList.toggle('hidden', many);
    for (const t of ALL_TEAMS) {
      const col = $('res' + t),
        on = T.includes(t);
      col.classList.toggle('hidden', !on);
      if (!on) {
        Fireworks.stop(col);
        continue;
      }
      const img = drawings[r] && drawings[r][t];
      col.style.order = many ? sorted.indexOf(t) : '';
      col.querySelector('.rank').textContent = many ? MEDAL[rankOf(t)] + ' ' : '';
      col.querySelector('.rName').textContent = teamName(teams, t);
      col.querySelector('img').src =
        img ||
        'data:image/svg+xml,' +
          encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><text x="200" y="160" text-anchor="middle" font-size="24">' +
              t_('noImg') +
              '</text></svg>',
          );
      col.querySelector('.claps').textContent = final
        ? t_((sc[t] || 0) === 1 ? 'roundWon1' : 'roundsWon', { n: sc[t] || 0 })
        : `${claps(t)} 👏`;
      // Chung cuộc: luôn cho thấy tổng số tiếng vỗ tay của đội để mọi người hiểu vì sao đội nào thắng
      const sub = col.querySelector('.clapSub');
      sub.textContent = final ? t_('clapsTotal', { n: tot(t) }) : '';
      sub.classList.toggle('hidden', !final);
      const win = wins.includes(t);
      col.classList.toggle('win', win);
      const cg = col.querySelector('.congrats'),
        box = col;
      if (win) {
        cg.textContent = final ? t_('congratsChamp') : I18N.pick('congrats');
        cg.classList.remove('hidden');
        if (!quietFx) Fireworks.start(box, final ? 10000 : 6000);
      } else {
        cg.classList.add('hidden');
        Fireworks.stop(box);
      }
    }
    // Hoà: nói rõ là các đội bằng điểm nhau (không phải lỗi game)
    const top = T.filter((t) => val(t) === Math.max(...T.map(val)));
    const tie = top.length > 1 ? t_(final ? 'tieRounds' : 'tieClaps', { team: names(top), n: val(top[0]) }) : '';
    $('tieLine').textContent = tie;
    $('tieLine').classList.toggle('hidden', !tie);
    $('hostResult').classList.toggle('dense', final || !!tie);
    const list = (f: any, ico: any) => sorted.map((t) => `${teamName(teams, t)} ${f(t)} ${ico}`).join(' · ');
    if (final) {
      $('resTitle').textContent =
        wins.length === 1
          ? t_('champion', { team: names(wins) })
          : wins.length
            ? t_('champions', { team: names(wins) })
            : t_('drawAll');
      $('scoreLine').textContent = t_('finalScore', { list: list((t: any) => sc[t] || 0, '⭐') });
      $('btnNextRound').textContent = t_('playAgain');
      if (wins.length && !quietFx) for (let i = 0; i < 40; i++) setTimeout(spawnClapRes, i * 60);
    } else {
      $('resTitle').textContent = !wins.length
        ? t_('roundDraw', { r })
        : t_(wins.length > 1 ? 'roundWinN' : 'roundWin', { r, team: names(wins) });
      $('scoreLine').textContent = '⭐ ' + sorted.map((t) => `${teamName(teams, t)} ${sc[t] || 0}`).join(' · ') + ' ⭐';
      $('btnNextRound').textContent = t_('nextRound', { r: r + 1 });
    }
  }
  function spawnClapRes() {
    const p = document.createElement('div');
    p.className = 'clapP';
    p.textContent = ['🎉', '🎅', '⭐', '🎁'][Math.floor(Math.random() * 4)];
    p.style.left = Math.random() * 95 + '%';
    p.style.position = 'fixed';
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 1700);
  }
  $('btnNextRound').onclick = async () => {
    if (game.phase === 'final') {
      await net.set(room, 'drawings', null);
      await Promise.all(['stream', 'chat'].map((k) => net.set(room, k, null).catch(() => {})));
      return net.set(room, 'game', {
        phase: 'lobby',
        teamCount: nTeams(game),
        scores: zeroScores(nTeams(game)),
        ...(isOnline(game) ? { play: 'online' } : {}),
      });
    }
    const r = game.round + 1;
    await save({ phase: 'drawing', round: r, endsAt: net.now() + game.duration * 1000, paused: false });
  };
}
