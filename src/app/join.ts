/* ---- Hồ sơ người chơi (Quan): tên + avatar, lưu trên máy này để lần sau vào phòng không phải hỏi lại ---- */
// Lựa chọn "Chủ phòng cũng chơi" lần trước của máy này (Quan): '0' = không chơi, dùng cho phòng mới.
const hostPlayOff = () => {
  try {
    return localStorage.getItem('santa-host-play') === '0';
  } catch (e) {
    return false;
  }
};
const loadProfile = () => {
  try {
    const name = (localStorage.getItem('santa-name') || '').trim(),
      av = localStorage.getItem('santa-av');
    return name ? { name, av: AVATARS.includes(av!) ? av : null } : null;
  } catch (e) {
    return null;
  }
};
const saveProfile = (name: any, av: any) => {
  try {
    localStorage.setItem('santa-name', name);
    if (av) localStorage.setItem('santa-av', av);
  } catch (e) {}
};
// Ô nhập tên + lưới avatar. o = {head, btn, name, av, players() (để báo tên / avatar đã có người lấy), known, note, cancel, submit(name, av)}
function profileUI(box: any, o: any) {
  let av = o.av || null,
    note = '';
  const P = () => (o.players && o.players()) || null;
  const taken = (v: any) => !!v && !!o.players && nameTaken(P(), v, DEVICE_ID) && nameKey(o.known) !== nameKey(v);
  box.innerHTML =
    `<div class="chHead">${o.head}</div><label class="chNameRow"><span>${esc(t_('chNameLbl'))}</span><input id="chName" maxlength="20" autocomplete="off" value="${esc(o.name || '')}" placeholder="${esc(t_('chNamePh'))}"></label>` +
    `<div class="chAvRow"><span>${esc(t_('chAvLbl'))}</span><div id="chAvs" class="chAvs"></div></div><div id="chNoteBox"></div><p class="err pfErr"></p><button id="chJoinBtn" class="big green">${esc(o.btn)}</button>` +
    (o.cancel ? `<button type="button" class="linkBtn pfCancel">${esc(t_('back'))}</button>` : '');
  const inp = box.querySelector('#chName'),
    errEl = box.querySelector('.pfErr'),
    err = (m: any) => {
      errEl.textContent = m;
    };
  // Tên trùng với một người chơi (không phải chủ phòng): có thể chính là mình trên máy / tab mới -> nút "↩️ Đó là mình"
  const meBtn = document.createElement('button');
  meBtn.type = 'button';
  meBtn.className = 'rjMe hidden';
  box.querySelector('.chNameRow').after(errEl, meBtn); // ngay dưới ô tên, không bị khung avatar đẩy xuống khuất
  let busy = false,
    fail = ''; // fail: máy cũ vẫn trả lời -> giữ lời báo cho đến khi người dùng sửa tên
  const holderOf = (v: any) => (o.reclaim && v ? nameHolder(P(), v, DEVICE_ID) : null);
  const mark = (v: any, focus?: any) => {
    const bad = taken(v),
      h = bad && holderOf(v);
    inp.classList.toggle('bad', bad);
    err(bad ? fail || nameTakenMsg(P(), v, DEVICE_ID, !!h) : '');
    meBtn.classList.toggle('hidden', !h);
    if (h && !busy) {
      meBtn.dataset.pid = h[0];
      meBtn.textContent = t_('rjMe', { who: ((h[1] as any).av ? (h[1] as any).av + ' ' : '') + (h[1] as any).name });
    }
    if (bad && focus) inp.focus();
    return bad;
  };
  meBtn.onclick = async () => {
    const pid = meBtn.dataset.pid;
    if (busy || !pid) return;
    busy = true;
    meBtn.disabled = true;
    meBtn.textContent = t_('rjChecking');
    err('');
    try {
      await o.reclaim(pid);
    } catch (e) {
      fail = (e as any).message;
    }
    busy = false;
    meBtn.disabled = false;
    if (box.contains(inp)) mark(inp.value.trim());
  };
  const go = () => {
    const v = inp.value.trim();
    if (!v) {
      err(t_('chNeedName'));
      inp.focus();
      return;
    }
    if (mark(v, true)) return;
    err('');
    o.submit(v, av);
  };
  // Báo ngay khi gõ trùng tên người đã vào phòng
  inp.oninput = () => {
    fail = '';
    mark(inp.value.trim());
  };
  box.querySelector('#chJoinBtn').onclick = go;
  inp.onkeydown = (e: any) => {
    if (e.key === 'Enter' && !e.isComposing) go();
  };
  if (o.cancel) box.querySelector('.pfCancel').onclick = o.cancel;
  const refresh = (n?: any) => {
    if (n !== undefined) note = n;
    const pl = P();
    // Avatar: giữ cái đã chọn; mặc định là avatar lần trước (nếu còn trống), không thì một cái ngẫu nhiên chưa ai lấy
    if (!av || avTaken(pl, av, DEVICE_ID)) {
      let last = null;
      try {
        last = localStorage.getItem('santa-av');
      } catch (e) {}
      const free = AVATARS.filter((a) => !avTaken(pl, a, DEVICE_ID));
      av =
        AVATARS.includes(last!) && free.includes(last!)
          ? last
          : free.length
            ? free[Math.floor(Math.random() * free.length)]
            : AVATARS[0];
    }
    // avatar người khác đã lấy thì mờ đi, không chọn được
    const avs = AVATARS.map((a) => {
      const tk = avTaken(pl, a, DEVICE_ID);
      return `<button type="button" class="chAvB${a === av ? ' on' : ''}${tk ? ' taken' : ''}" data-av="${a}"${tk ? ' disabled' : ''} aria-pressed="${a === av}">${a}</button>`;
    }).join('');
    const g = box.querySelector('#chAvs');
    if (g.dataset.h !== avs) {
      g.dataset.h = avs;
      g.innerHTML = avs;
    }
    box.querySelector('#chNoteBox').innerHTML = note;
  };
  box.querySelector('#chAvs').onclick = (e: any) => {
    const b = e.target.closest('.chAvB');
    if (!b || b.disabled) return;
    av = b.dataset.av;
    refresh();
  };
  refresh(o.note || '');
  if (!o.name) setTimeout(() => inp.focus(), 50);
  else if (o.players) mark(inp.value.trim());
  return {
    refresh: (n: any) => {
      refresh(n);
      if (!busy && inp.value.trim()) mark(inp.value.trim());
    },
  };
}

/* ---- Link phòng đã đóng / không còn (Quan: người chơi lưu link vào bookmark, lần sau mở ra thì phòng đã đóng) ----
   Thay cho dòng báo lỗi cụt: báo phòng đã đóng (hoặc không tìm thấy), ô nhập mã phòng mới, các phòng đã vào gần đây,
   📸 album nếu phòng có ván đã lưu, và nút về trang chủ. Dùng cho ?join=, link đội ?room=&team=, ?host= và ?watch=. */
const roomGone: any = (room: any) =>
  Promise.all([net.get(room, 'game'), isClosed(room)]).then(
    ([g, c]) => !g || c,
    () => false,
  );
function deadRoom(box: any, room: any, why: any, arch: any) {
  const key = why + ':' + I18N.lang + ':' + (arch || '');
  forgetRoom(room);
  forgetHost(room);
  $('welcome').classList.add('hidden');
  $('autoJoin').classList.add('hidden');
  if (box._dead === key && box.querySelector('.deadRoom')) return;
  const typed = $('drCode') ? $('drCode').value : '';
  box._dead = key;
  box.innerHTML =
    `<div class="deadRoom ${why}"><div class="drIco" aria-hidden="true">${why === 'closed' ? '🚪' : '🔍'}</div>` +
    `<h3>${esc(noEmoji(t_(why === 'closed' ? 'closedHead' : 'deadGoneHead')))}</h3>` +
    `<p class="drMsg">${t_(why === 'closed' ? 'deadClosedMsg' : 'deadGoneMsg', { room: `<b>${esc(room)}</b>` })}</p>` +
    (why === 'closed' ? `<section class="drRes"></section>` : '') +
    (arch ? `<button type="button" class="drAlbum secondary">${esc(t_('closedAlbum'))}</button>` : '') +
    `<div class="drJoin"><label for="drCode">${esc(t_('deadOther'))}</label>` +
    `<div class="codeRow"><input id="drCode" maxlength="6" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="${esc(t_('roomPh'))}"><button type="button" id="drGo" class="green">${esc(t_('homeJoinBtn'))}</button></div>` +
    `<p id="drErr" class="err"></p></div><div id="drRecent" class="recentBox hidden"></div>` +
    `<p class="drTip">${esc(t_('deadTip'))}</p><button type="button" class="linkBtn drHome">${esc(t_('closedHome'))}</button></div>`;
  const inp = $('drCode'),
    err = $('drErr');
  inp.value = typed;
  const go: any = async (code: any) => {
    code = cleanCode(code);
    err.textContent = '';
    if (!/^[A-Z0-9]{4,6}$/.test(code)) {
      err.textContent = t_(code ? 'codeBad' : 'enterRoom');
      inp.focus();
      return;
    }
    $('drGo').disabled = true;
    let g = null,
      c = false;
    try {
      [g, c] = await Promise.all([net.get(code, 'game'), isClosed(code)]);
    } catch (e) {}
    if ($('drGo')) $('drGo').disabled = false;
    if (!g || c) {
      if (c) forgetRoom(code);
      err.textContent = t_(g ? 'roomClosed' : 'roomNotFound', { room: code });
      inp.select();
      return;
    }
    try {
      sessionStorage.removeItem('santa-noauto');
    } catch (e) {}
    location.assign(location.pathname + '?join=' + code); // tải lại trang: vào phòng mới như mở link mới
  };
  inp.oninput = () => {
    const v = cleanCode(inp.value);
    if (inp.value !== v) inp.value = v;
    err.textContent = '';
  };
  inp.onkeydown = (e: any) => {
    if (e.key === 'Enter' && !e.isComposing) go(inp.value);
  };
  $('drGo').onclick = () => go(inp.value);
  const al = box.querySelector('.drAlbum');
  if (al) al.onclick = () => location.assign(location.pathname + `?album=${room}&s=${encodeURIComponent(arch)}`);
  box.querySelector('.drHome').onclick = () => {
    try {
      sessionStorage.setItem('santa-noauto', '1');
    } catch (e) {}
    location.assign(location.pathname);
  };
  paintRecent($('drRecent'), room, (code: any) => {
    inp.value = code;
    go(code);
  });
  if (why === 'closed') paintClosedResults(box.querySelector('.drRes'), room); // 📊 kết quả chỉ xem (Quan)
  if (!isMobile()) setTimeout(() => inp.focus(), 60);
}
// Mở link của phòng đã đóng / không còn từ một màn hình khác (?room=&team=, ?host=, ?watch=): chuyển sang ?join= và hiện màn trên
function deadLink(room: any) {
  history.replaceState(null, '', location.pathname + '?join=' + room);
  show('home');
  openChooser(room);
}

/* ---- 🚪 Phòng đã đóng: khán giả vẫn xem được kết quả (Quan: "Closed Room – Spectator Access") ----
   Chỉ đọc: bảng xếp hạng, điểm từng người / đội, người thắng và kết quả từng vòng (lượt). Lấy từ ván đang có trong phòng
   (kể cả khi đóng giữa chừng: "kết quả lúc phòng đóng"); phòng đã "Chơi lại" về sảnh thì lấy ván đã lưu cuối (game.archive).
   Ảnh và giọng nói không hiện ở đây (nút 📸 album có đủ). Hiện trong deadRoom(..., 'closed'), dưới thông báo. */
const crCache: any = {};
async function closedData(room: any) {
  if (crCache[room]) return crCache[room];
  const g: any = await net.get(room, 'game');
  let d = null;
  if (g && g.phase && g.phase !== 'lobby') {
    if (isAct(g)) {
      // chỉ đọc res của từng lượt (không tải tranh / giọng nói)
      const N = (g.turn && g.turn.n) || 0,
        rs: any = await Promise.all([...Array(N)].map((_, i) => net.get(room, `act/t${i + 1}/res`).catch(() => null)));
      d = {
        kind: 'act',
        h: g,
        done: g.phase === 'final',
        turns: rs.map((r: any, i: any) => r && { n: i + 1, ...r }).filter(Boolean),
      };
    } else if (isChain(g)) d = { kind: 'chain', h: g, done: g.phase === 'final' || g.phase === 'show' };
    else {
      const teams: any = (await net.get(room, 'teams')) || {},
        res = g.results || {},
        T = teamsOf(g),
        ord = g.order || [];
      const rounds = Object.keys(res)
        .map(Number)
        .filter((r) => r > 0 && res[r] && T.some((t) => res[r][t]))
        .sort((a, b) => a - b)
        .map((r) => ({ r, pose: ord.length ? ord[(r - 1) % ord.length] : null, res: res[r] }));
      d = { kind: 'team', T, teams, scores: g.scores || {}, rounds, done: g.phase === 'final', online: isOnline(g) };
    }
  } else if (g && g.archive) {
    // về sảnh sau "Chơi lại": ván đã lưu cuối cùng
    const h: any = await net.get(room, `history/${g.archive}`);
    if (h && h.play === 'activity') d = { kind: 'act', h, done: true, turns: actTurns(h) };
    else if (h && h.play === 'chain') d = { kind: 'chain', h, done: true };
    else if (h) {
      const T = ALL_TEAMS.slice(0, h.teamCount || 2);
      d = {
        kind: 'team',
        T,
        teams: h.teams || {},
        scores: h.scores || {},
        done: true,
        rounds: [...Array(h.rounds || 0)]
          .map((_, i) => {
            const it = (h.r || {})['r' + (i + 1)] || {};
            return { r: i + 1, pose: it.pose, res: it.res || {} };
          })
          .filter((x) => T.some((t) => x.res[t])),
      };
    }
  }
  return (crCache[room] = d || { kind: 'none' });
}
// xếp hạng: cùng điểm thì cùng hạng; 🥇🥈🥉 rồi số
const crMedal = (k: any) => ['🥇', '🥈', '🥉'][k] || `${k + 1}.`;
function crRankHtml(rows: any) {
  // rows: [{name, cls, main, sub}] đã sắp xếp, key = giá trị để so hạng
  let rank = 0;
  return (
    `<ol class="crRank">` +
    rows
      .map((x: any, i: any) => {
        if (i && x.key !== rows[i - 1].key) rank = i;
        return `<li class="${rank === 0 ? 'top' : ''}"><span class="crMd">${crMedal(rank)}</span><span class="crNm ${x.cls || ''}">${esc(x.name)}</span><span class="crSc">${esc(x.main)}${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span></li>`;
      })
      .join('') +
    '</ol>'
  );
}
function closedResultsHtml(d: any) {
  if (!d || d.kind === 'none') return `<p class="crNone">${esc(t_('crNone'))}</p>`;
  const head =
    `<h4>${esc(t_(d.done ? 'crHead' : 'crHeadMid'))}</h4>` + (d.done ? '' : `<p class="crMid">${esc(t_('crMid'))}</p>`);
  const win = (names: any, key: any) =>
    names.length
      ? `<div class="crWin">${esc(t_(d.done ? key : 'crLead', { who: names.join(' & ') }))}</div>`
      : `<div class="crWin none">${esc(t_('crNoWin'))}</div>`;
  let body = '';
  if (d.kind === 'team') {
    const { T, teams, scores, rounds } = d,
      sc = (t: any) => scores[t] || 0,
      tot = (t: any) => rounds.reduce((s: any, x: any) => s + ((x.res[t] && x.res[t].claps) || 0), 0);
    const top = topTeams(T, sc),
      R = [...T].sort((a, b) => sc(b) - sc(a) || tot(b) - tot(a));
    body =
      `<div class="crGame">${esc(t_(d.online ? 'playOnline' : 'playHall'))}</div>` +
      win(
        top.map((t: any) => teamName(teams, t)),
        'crWinTeam',
      ) +
      `<h5>${esc(t_('crRank'))}</h5>` +
      crRankHtml(
        R.map((t) => ({
          key: sc(t),
          name: teamName(teams, t),
          cls: 'c' + t,
          main: t_('crWonN', { n: sc(t) }),
          sub: `${tot(t)} 👏`,
        })),
      ) +
      (rounds.length
        ? `<h5>${esc(t_('crRounds'))}</h5><div class="crTblW"><table class="crTbl"><thead><tr><th>${esc(t_('crRoundCol'))}</th>${T.map((t: any) => `<th class="c${t}">${esc(teamName(teams, t))}</th>`).join('')}</tr></thead><tbody>` +
          rounds
            .map((x: any) => {
              const w = x.res.winner && x.res.winner !== 'draw' ? String(x.res.winner).split('') : [];
              return (
                `<tr><td>${x.r}${x.res.winner === 'draw' ? ` · 🤝 ${esc(t_('crDraw'))}` : ''}${x.pose != null && window.Santa && Santa.name ? `<small>${esc(Santa.name(x.pose))}</small>` : ''}</td>` +
                T.map(
                  (t: any) =>
                    `<td class="${w.includes(t) ? 'win' : ''}">${(x.res[t] && x.res[t].claps) || 0} 👏${w.includes(t) ? ' 🏆' : ''}</td>`,
                ).join('') +
                '</tr>'
              );
            })
            .join('') +
          '</tbody></table></div>'
        : '');
  } else if (d.kind === 'act') {
    const h = d.h,
      pos = h.pos || {},
      p = (id: any) => pos[id] || 0,
      ch = d.done ? h.champ || [] : topTeams(h.ring || [], p);
    body =
      `<div class="crGame">${esc(t_('playAct'))}${h.ended ? ` · ${esc(t_('actEnded'))}` : ''}</div>` +
      win(
        ch.map((id: any) => chAvName(h, id)),
        'crWin',
      ) +
      `<h5>${esc(t_('crRank'))}</h5>` +
      crRankHtml(
        [...(h.ring || [])]
          .sort((a, b) => p(b) - p(a))
          .map((id) => ({ key: p(id), name: chAvName(h, id), main: t_('crPos', { n: p(id), goal: h.goal || '?' }) })),
      ) +
      (d.turns.length
        ? `<h5>${esc(t_('crTurns'))}</h5><div class="crTurns">${actAnsHtml(
            h,
            d.turns.map((x: any) => ({ ...x, voice: null })),
            false,
            null,
          )}</div>`
        : '');
  } else if (d.kind === 'chain') {
    const h = d.h,
      N = chainN(h);
    body =
      `<div class="crGame">${esc(t_('playChain'))}</div><h5>${esc(t_('crPlayers'))}</h5><ul class="crPl">${(h.ring || []).map((id: any) => `<li>${esc(chAvName(h, id))}</li>`).join('')}</ul>` +
      `<p class="crMid">${esc(t_('crStories', { n: N }))}</p>`;
  }
  return head + body + `<p class="crRO">${esc(t_('crRO'))}</p>`;
}
function paintClosedResults(el: any, room: any) {
  if (!el) return;
  const draw = (d: any) => {
    if (el.isConnected) el.innerHTML = closedResultsHtml(d);
  };
  if (crCache[room]) return draw(crCache[room]);
  el.innerHTML = `<p class="crLoad">${esc(t_('crLoad'))}</p>`;
  closedData(room).then(draw, () => {
    if (el.isConnected) el.innerHTML = '';
  });
}

/* ---- Vào phòng (?join=MÃ, hoặc gõ mã ở trang chủ) ----
   Chưa biết tên thì hỏi tên + avatar (lưu lại); đã biết thì: Tam sao / Activity vào thẳng, các trò chia đội thì chọn đội và vai (✏️ vẽ / 🗣️ gợi ý) */
function openChooser(room: any) {
  closeChooser();
  showJoin();
  $('joinCard').classList.add('fromLink', 'choosing');
  const box = $('chooser');
  box.classList.remove('hidden');
  let game: any,
    teams: any = {},
    busyBtn = false,
    players: any,
    autoTried = false,
    av: any = null,
    form: any = null,
    closed = false,
    shut = false;
  let prof = loadProfile(),
    editing = !prof,
    chBlk: any = {}; // trò chia đội: hỏi tên trước khi chọn đội
  // Tam sao thất bản / Activity: không chọn đội, chỉ cần tên. Máy đã có trong phòng (tải lại trang) thì vào lại luôn
  const chainJoin: any = (nm: any) => {
    busyBtn = true;
    $('joinErr').textContent = '';
    (isAct(game) ? startAct : startChain)(room, nm, av).catch((err) => {
      $('joinErr').textContent = err.message;
      busyBtn = false;
      const v = $('chName') ? $('chName').value : nm;
      form = null;
      box.innerHTML = '';
      paint();
      if ($('chName')) {
        $('chName').value = v;
        $('chName').classList.toggle('bad', nameTaken(players, v, DEVICE_ID));
      }
    });
  };
  const freeAv = (want: any) => {
    const free: any = AVATARS.filter((a) => !avTaken(players, a, DEVICE_ID));
    return want && free.includes(want)
      ? want
      : free.length
        ? free[Math.floor(Math.random() * free.length)]
        : AVATARS[0];
  };
  const paintChain: any = () => {
    if (players === undefined) {
      box.innerHTML = '⏳';
      return;
    }
    // Tab mới trên cùng trình duyệt (tab cũ đã đóng): lấy lại mã người chơi đã lưu cho phòng này
    const sv: any = !(players && players[DEVICE_ID]) && savedPid(room);
    if (sv && sv.id !== DEVICE_ID && players[sv.id] && players[sv.id].name && !players[sv.id].host) adoptPid(room, sv);
    const me: any = players && players[DEVICE_ID],
      known = me && me.name;
    if (known && !noAuto && !autoTried) {
      autoTried = true;
      av = me.av || null;
      return chainJoin(known);
    }
    // Đã lưu tên trên máy này và tên còn trống: vào thẳng, không hỏi lại (Quan)
    if (!known && prof && !noAuto && !autoTried && !nameTaken(players, prof.name, DEVICE_ID)) {
      autoTried = true;
      av = freeAv(prof.av);
      return chainJoin(prof.name);
    }
    const note: any =
      game.phase && game.phase !== 'lobby' && !(game.ring || []).includes(DEVICE_ID)
        ? `<p class="chNote">${esc(t_('chRunning'))}</p>`
        : '';
    if (!form || !$('chName')) {
      form = profileUI(box, {
        head: t_(isAct(game) ? 'actJoinHead' : 'chJoinHead', { room: esc(room) }),
        btn: t_('chJoin'),
        name: known || (prof && prof.name) || '',
        av: (me && me.av) || av || (prof && prof.av),
        players: () => players,
        known,
        note,
        submit: (v: any, a: any) => {
          av = a;
          chainJoin(v);
        },
        reclaim: async (pid: any) => {
          const p = await reclaimSlot(room, pid);
          av = p.av || null;
          autoTried = true;
          chainJoin(p.name);
        },
      });
    } else form.refresh(note);
  };
  const paint: any = () => {
    if (closed || busyBtn || curScreen() !== 'home') return;
    if (game === undefined) {
      box.innerHTML = '⏳';
      return;
    }
    if (!game || shut) {
      form = null;
      return deadRoom(box, room, shut ? 'closed' : 'gone', game && game.archive);
    } // 🚪 phòng đã đóng / không còn: báo + ô nhập mã phòng khác
    if (box.querySelector('.deadRoom')) box.innerHTML = '';
    if (isSolo(game)) return paintChain();
    if (editing) {
      // hỏi tên + avatar một lần, lần sau vào thẳng bước chọn đội
      if (!form || !$('chName'))
        form = profileUI(box, {
          head: t_('profHead', { room: esc(room) }),
          btn: t_('profNext'),
          name: (prof && prof.name) || '',
          av: prof && prof.av,
          submit: (v: any, a: any) => {
            saveProfile(v, a);
            prof = loadProfile();
            editing = false;
            form = null;
            box.innerHTML = '';
            paint();
          },
        });
      return;
    }
    form = null;
    const online = isOnline(game);
    box.innerHTML =
      `<div class="meHello">${esc(t_('chHello', { who: (prof!.av ? prof!.av + ' ' : '') + prof!.name }))} <button type="button" class="linkBtn chMe">${esc(t_('meEdit'))}</button></div>` +
      `<div class="chHead">${t_(online ? 'chooseHead' : 'chooseHeadHall', { room: esc(room) })}</div>` +
      teamsOf(game)
        .map((t) => {
          const tm = teams[t] || {},
            taken = tm.online && tm.device && tm.device !== DEVICE_ID && !chBlk[tm.device],
            gn = guideCount(tm);
          return (
            `<div class="chRow"><span class="chName t${t}">${esc(teamName(teams, t))}</span><span class="chBtns">` +
            `<button class="chBtn" data-t="${t}" data-r="draw"${taken ? ' disabled' : ''}>${esc(taken ? t_('chTaken') : t_('roleDraw'))}</button>` +
            (online
              ? `<button class="chBtn guide" data-t="${t}" data-r="guide">${esc(t_('roleGuide'))}${gn ? ` <small>(${gn})</small>` : ''}</button>`
              : '') +
            '</span></div>'
          );
        })
        .join('');
  };
  paint();
  const offs: any = [
    net.on(room, 'game', (v: any) => {
      game = v;
      paint();
    }),
    net.on(room, 'teams', (v: any) => {
      teams = v || {};
      paint();
    }),
    net.on(room, 'players', (v: any) => {
      players = v || {};
      paint();
    }),
    net.on(room, 'closed', (v: any) => {
      shut = !!v;
      if (shut) forgetRoom(room);
      paint();
    }),
    net.on(room, 'blocked', (v: any) => {
      chBlk = v || {};
      paint();
    }),
  ];
  box.onclick = async (e: any) => {
    if (e.target.closest('.chMe')) {
      editing = true;
      box.innerHTML = '';
      return paint();
    }
    const b = e.target.closest('.chBtn');
    if (!b || b.disabled) return;
    busyBtn = true;
    b.disabled = true;
    $('joinErr').textContent = '';
    try {
      await (b.dataset.r === 'guide' ? startGuide(room, b.dataset.t) : startPlayer(room, b.dataset.t));
      offs.forEach((f: any) => f());
    } catch (err) {
      $('joinErr').textContent = (err as any).message;
      busyBtn = false;
      paint();
    }
  };
  const onLang = () => {
    if (closed) return;
    if ($('chName') && !busyBtn) {
      const v = $('chName').value;
      form = null;
      box.innerHTML = '';
      paint();
      if ($('chName')) $('chName').value = v;
    } else paint();
  };
  window.addEventListener('langchange', onLang);
  closeChooser = () => {
    closed = true;
    offs.forEach((f: any) => f());
    window.removeEventListener('langchange', onLang);
    box.innerHTML = '';
    box.onclick = null;
    box.classList.add('hidden');
    $('joinCard').classList.remove('fromLink', 'choosing');
    closeChooser = () => {};
  };
}
