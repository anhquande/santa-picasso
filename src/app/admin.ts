/* ================= Trang quản trị ================= */
// Mật khẩu chỉ là khoá nhẹ (kiểm tra trong trình duyệt). Đổi mật khẩu: thay bằng SHA-256 của mật khẩu mới
// (ví dụ: echo -n 'matkhaumoi' | shasum -a 256). Mặc định: dvf2026
const ADMIN_HASH = window.ADMIN_HASH || '509fedfcaa30417b48e34025ae1d6f007e4cfd063ce805cbee1d80596f20408a'; // js/config.js
const sha = async (s: any) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
const curScreen = () => document.body.dataset.screen || 'home';
const confirmBox = (title: any, text: any) =>
  new Promise((ok) => {
    $('cfTitle').textContent = title;
    $('cfText').textContent = text;
    $('confirmModal').classList.remove('hidden');
    const done = (v: any) => {
      $('confirmModal').classList.add('hidden');
      ok(v);
    };
    $('cfYes').onclick = () => done(true);
    $('cfNo').onclick = () => done(false);
  });
let admRooms: any = [],
  admTimer: any = null;
const admSel = new Set();
// Phòng rác: trống (không ai online), vẫn ở phòng chờ, không 📌 và chưa có ván nào lưu trong album
const isJunk = (r: any) =>
  !isActive(r) && (r.phase === 'lobby' || r.closed) && !r.keep && !Object.keys(r.hist || {}).length;
const isActive = (r: any) =>
  !!(
    (r.host && r.host.online) ||
    (r.teams && ALL_TEAMS.some((t) => r.teams[t] && r.teams[t].online)) ||
    Object.values(r.players || {}).some((p: any) => p && p.online)
  );
// Lưu phòng theo đăng ký: admin bấm 📌 để giữ phòng (và các ván đã lưu của nó) mãi mãi.
// Phòng không 📌 tự bị xoá KEEP_HOURS giờ sau lần dùng cuối (tạo phòng, máy C mở lại, ván lưu cuối), trừ khi đang có người online.
// Không có máy chủ chạy định kỳ, nên việc dọn chạy khi mở trang quản trị và khi máy C tạo phòng mới.
// Phòng tạo trước khi có tính năng này (LEGACY_BEFORE) được tự đánh dấu 📌 để không mất ảnh của các bữa tiệc cũ.
const KEEP_HOURS = 24,
  LEGACY_BEFORE = Date.UTC(2026, 11, 15, 2);
const lastUse = (r: any) =>
  Math.max(r.created || 0, r.seen || 0, ...Object.values(r.hist || {}).map((v: any) => v.at || 0));
const expiresAt = (r: any) => lastUse(r) + KEEP_HOURS * 3600e3;
async function cleanupRooms(rooms?: any) {
  rooms = rooms || (await net.listRooms());
  const gone = [];
  for (const r of rooms) {
    if (r.keep || isActive(r)) continue;
    if (lastUse(r) < LEGACY_BEFORE) {
      await net.set(r.code, 'keep', true);
      r.keep = true;
      continue;
    }
    if (net.now() < expiresAt(r)) continue;
    // đọc lại ngay trước khi xoá (admin vừa 📌 ở máy khác, hoặc lần đọc danh sách bị lỗi)
    const [keep, seen]: any = await Promise.all([net.get(r.code, 'keep'), net.get(r.code, 'seen')]);
    if (keep || net.now() < expiresAt({ ...r, seen })) continue;
    await net.removeRoom(r.code);
    gone.push(r.code);
  }
  return gone;
}
function askAdmin() {
  if (sessionStorage.getItem('santa-admin') === ADMIN_HASH) return openAdmin();
  $('pwIn').value = '';
  $('pwErr').textContent = '';
  $('pwModal').classList.remove('hidden');
  setTimeout(() => $('pwIn').focus(), 50);
}
$('btnAdmin').onclick = () => {
  if (curScreen() === 'admin') return;
  // đang chơi thì mở trang quản trị ở tab mới để không làm gián đoạn ván chơi
  if (curScreen() !== 'home') {
    window.open(location.href.split('?')[0] + '?admin=1', '_blank');
    return;
  }
  askAdmin();
};
$('pwOk').onclick = async () => {
  if ((await sha($('pwIn').value)) === ADMIN_HASH) {
    sessionStorage.setItem('santa-admin', ADMIN_HASH);
    $('pwModal').classList.add('hidden');
    openAdmin();
  } else {
    $('pwErr').textContent = t_('wrongPw');
    $('pwIn').select();
  }
};
$('pwIn').onkeydown = (e: any) => {
  if (e.key === 'Enter') $('pwOk').click();
};
$('pwCancel').onclick = () => {
  $('pwModal').classList.add('hidden');
  if (params.get('admin')) history.replaceState(null, '', location.pathname);
};
/* ================= Góp ý (beta) ================= */
// Hộp thoại #fbModal: số sao, có muốn chơi lại không, vài dòng nhận xét -> feedback/<key> (xem trên trang quản trị)
const fbState = { stars: 0, again: '' };
function openFb() {
  fbState.stars = 0;
  fbState.again = '';
  $('fbText').value = '';
  $('fbMsg').textContent = '';
  $('fbMsg').className = 'fbMsg';
  $('fbSend').disabled = false;
  document.querySelectorAll('#fbStars button, #fbAgain button').forEach((b) => b.classList.remove('on'));
  $('fbModal').classList.remove('hidden');
}
$('btnFeedback').onclick = openFb;
document.addEventListener('click', (e) => {
  if ((e.target as any).closest && (e.target as any).closest('.fbOpen')) openFb();
});
document.addEventListener('click', (e) => {
  if ((e.target as any).closest && (e.target as any).closest('.roomOther')) openRoomSw();
});
document.querySelectorAll('#fbStars button').forEach(
  (b: any) =>
    (b.onclick = () => {
      fbState.stars = +b.dataset.v;
      document
        .querySelectorAll('#fbStars button')
        .forEach((x: any) => x.classList.toggle('on', +x.dataset.v <= fbState.stars));
    }),
);
document.querySelectorAll('#fbAgain button').forEach(
  (b: any) =>
    (b.onclick = () => {
      fbState.again = b.dataset.v;
      document.querySelectorAll('#fbAgain button').forEach((x) => x.classList.toggle('on', x === b));
    }),
);
$('fbClose').onclick = () => $('fbModal').classList.add('hidden');
$('fbSend').onclick = async () => {
  const text = $('fbText').value.trim().slice(0, 1500),
    msg = $('fbMsg');
  if (!fbState.stars && !fbState.again && !text) {
    msg.className = 'fbMsg bad';
    msg.textContent = t_('fbEmpty');
    return;
  }
  const q = new URLSearchParams(location.search),
    room = (q.get('host') || q.get('room') || q.get('join') || q.get('watch') || q.get('album') || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6);
  const v = {
    t: Date.now(),
    lang: I18N.lang,
    scr: curScreen(),
    ...(fbState.stars ? { stars: fbState.stars } : {}),
    ...(fbState.again ? { again: fbState.again } : {}),
    ...(text ? { text } : {}),
    ...(room ? { room } : {}),
    ...(REF ? { ref: REF } : {}),
    mob: isMobile(),
  };
  $('fbSend').disabled = true;
  try {
    await net.addFeedback(v);
    msg.className = 'fbMsg ok';
    msg.textContent = t_('fbThanks');
    setTimeout(() => $('fbModal').classList.add('hidden'), 1600);
  } catch (e) {
    $('fbSend').disabled = false;
    msg.className = 'fbMsg bad';
    msg.textContent = t_('fbErr') + ' (' + (e as any).message + ')';
  }
};
async function admFbLoad() {
  let list;
  try {
    list = await net.listFeedback();
  } catch (e) {
    $('admFeedback').textContent = t_('fbErr') + ' (' + (e as any).message + ')';
    return;
  }
  list.sort((a: any, b: any) => (b.t || 0) - (a.t || 0));
  const loc = ({ vi: 'vi-VN', en: 'en-GB', de: 'de-DE', fr: 'fr-FR' } as any)[I18N.lang] || undefined,
    again: any = { yes: '👍', maybe: '🤔', no: '👎' };
  const rated = list.filter((f: any) => f.stars),
    avg = rated.length ? (rated.reduce((n: any, f: any) => n + f.stars, 0) / rated.length).toFixed(1) : '–';
  const yes = list.filter((f: any) => f.again).length
    ? Math.round((100 * list.filter((f: any) => f.again === 'yes').length) / list.filter((f: any) => f.again).length) +
      '%'
    : '–';
  $('admFeedback').innerHTML =
    `<p class="admFbSum">${esc(t_('fbSummary', { n: list.length, avg, yes }))}</p>` +
    (list.length
      ? list
          .map(
            (f: any) =>
              `<div class="admFbItem"><div class="admFbHead">${f.stars ? '★'.repeat(f.stars) + '☆'.repeat(5 - f.stars) : ''} ${again[f.again] || ''} <span class="admFbMeta">${esc(new Date(f.t || 0).toLocaleString(loc, { dateStyle: 'short', timeStyle: 'short' }))} · ${esc(f.lang || '')} · ${esc(f.scr || '')}${f.room ? ' · 🔑 ' + esc(f.room) : ''}${f.ref ? ' · ref=' + esc(f.ref) : ''}${f.mob ? ' · 📱' : ''}</span><button class="jumpBtn admFbDel" data-k="${esc(f.k)}" title="${esc(t_('fbDel'))}">🗑</button></div>${f.text ? `<div class="admFbText">${esc(f.text)}</div>` : ''}</div>`,
          )
          .join('')
      : '');
  document.querySelectorAll('.admFbDel').forEach(
    (b: any) =>
      (b.onclick = async () => {
        if (!confirm(t_('fbDel') + '?')) return;
        await net.removeFeedback(b.dataset.k).catch(() => {});
        admFbLoad();
      }),
  );
}

async function openAdmin() {
  const st = history.state && history.state.scr;
  (st === 'admin' || (!st && new URLSearchParams(location.search).get('admin')) ? navSet : navPush)(
    'admin',
    '?admin=1',
  );
  show('admin');
  await admLoad();
  clearInterval(admTimer);
  // không tải lại khi đang gõ ghi chú (để không mất chữ đang gõ)
  admTimer = setInterval(() => {
    if (curScreen() === 'admin' && !(document.activeElement && document.activeElement.classList.contains('admNote')))
      admLoad();
  }, 10000);
}
async function admLoad() {
  try {
    admRooms = await net.listRooms();
    $('admErr').textContent = '';
  } catch (e) {
    $('admErr').textContent = t_('admLoadErr') + ' (' + (e as any).message + ')';
    return;
  }
  try {
    const gone = await cleanupRooms(admRooms);
    if (gone.length) {
      admRooms = admRooms.filter((r: any) => !gone.includes(r.code));
      $('admCleaned').textContent = t_('admCleaned', { n: gone.length, rooms: gone.join(', ') });
    }
  } catch (e) {
    $('admErr').textContent = t_('admDelErr') + ' (' + (e as any).message + ')';
  }
  admRooms.sort((a: any, b: any) => +isActive(b) - +isActive(a) || (b.created || 0) - (a.created || 0));
  admRender();
  admFbLoad();
  // Nguồn người tổ chức (?ref= khi tạo phòng)
  const refs: any = {};
  admRooms.forEach((r: any) => {
    if (r.ref) refs[r.ref] = (refs[r.ref] || 0) + 1;
  });
  $('admRefs').textContent = Object.keys(refs).length
    ? t_('admRefs') +
      ' ' +
      Object.entries(refs)
        .sort((a: any, b: any) => b[1] - a[1])
        .map(([k, n]) => `${k} ${n}`)
        .join(' · ')
    : '';
}
function admRender() {
  const loc = ({ vi: 'vi-VN', en: 'en-GB', de: 'de-DE', fr: 'fr-FR' } as any)[I18N.lang] || undefined;
  const fmtD = (ms: any) => (ms ? new Date(ms).toLocaleString(loc, { dateStyle: 'short', timeStyle: 'short' }) : '–');
  for (const c of [...admSel]) if (!admRooms.some((r: any) => r.code === c)) admSel.delete(c);
  $('admSummary').textContent =
    t_('admSummary', { n: admRooms.length, a: admRooms.filter(isActive).length }) +
    ' · ' +
    t_('admKeepInfo', { h: KEEP_HOURS });
  const dot = (x: any, lbl: any) => `<span class="dot${x ? ' on' : ''}">${lbl}</span>`;
  $('admTable').tBodies[0].innerHTML = admRooms.length
    ? admRooms
        .map((r: any) => {
          const on = isActive(r),
            tm = r.teams || {},
            code = esc(r.code),
            RT = teamsOf(r);
          const hv = Object.values(r.hist || {}),
            nH = hv.length,
            lastH = Math.max(0, ...hv.map((v: any) => v.at || 0));
          const ph = r.closed
            ? t_('ph_closed')
            : r.phase
              ? t_('ph_' + r.phase) +
                (r.round && r.totalRounds && r.phase !== 'lobby' ? ` (${r.round}/${r.totalRounds})` : '')
              : '–';
          return (
            `<tr class="${on ? 'active' : ''}"><td><input type="checkbox" class="admChk" data-code="${code}"${admSel.has(r.code) ? ' checked' : ''}></td>
        <td class="code">${code}</td><td><span class="badge ${on ? 'on' : 'off'}">${t_(on ? 'admActive' : 'admIdle')}</span></td>
        <td class="who">${dot(r.host && r.host.online, '🖥️')}${RT.map((t) => dot(tm[t] && tm[t].online, t)).join('')}</td>
        <td>${esc(ph)}</td><td>${fmtD(r.created)}</td>
        <td class="jump"><a class="jumpBtn" target="_blank" href="?host=${code}" title="${esc(t_('admOpenHost'))}">🖥️ C</a>${RT.map((t) => `<a class="jumpBtn t${t}" target="_blank" href="?room=${code}&team=${t}&auto=1">✏️ ${t}</a>`).join('')}<a class="jumpBtn" target="_blank" href="?watch=${code}">👀</a></td>
        <td class="albCol">${nH ? `<button class="jumpBtn albToggle${admOpen.has(r.code) ? ' open' : ''}" data-code="${code}" title="${esc(t_('admAlbumTip', { n: nH, date: fmtD(lastH) }))}">📸 ${nH} ${admOpen.has(r.code) ? '▴' : '▾'}</button>` : '–'}</td>
        <td class="keepCol">${keepCell(r, on)}</td>
        <td><button class="danger small admDel" data-code="${code}">🗑️ ${t_('delete')}</button></td></tr>` +
            (nH && admOpen.has(r.code) ? histRows(r) : '')
          );
        })
        .join('')
    : `<tr><td colspan="10" class="empty">${t_('admEmpty')}</td></tr>`;
  $('admAll').checked = admRooms.length > 0 && admSel.size === admRooms.length;
  const nJ: any = admRooms.filter(isJunk).length;
  $('admJunk').disabled = !nJ;
  $('admJunk').textContent = t_('selectJunk', { n: nJ });
  $('admJunk').title = t_('selectJunkTip');
  $('admDelSel').disabled = !admSel.size;
  $('admDelSel').textContent = t_('deleteSelected', { n: admSel.size });
}
// Ô 📌: phòng đã lưu, hoặc còn bao lâu nữa thì tự xoá
function keepCell(r: any, on: any) {
  const code = esc(r.code);
  if (r.keep)
    return `<button class="keepBtn on" data-code="${code}" title="${esc(t_('keepOffTip', { h: KEEP_HOURS }))}">📌 ${esc(t_('kept'))}</button>`;
  const h: any = Math.max(0, Math.ceil((expiresAt(r) - net.now()) / 3600e3));
  return (
    `<button class="keepBtn" data-code="${code}" title="${esc(t_('keepTip', { h: KEEP_HOURS }))}">📌 ${esc(t_('keepBtn'))}</button>` +
    `<div class="keepLeft">${esc(on ? t_('keepActive') : t_('keepLeft', { h }))}</div>`
  );
}
async function toggleKeep(btn: any) {
  const code = btn.dataset.code,
    r: any = admRooms.find((x: any) => x.code === code);
  if (!r) return;
  const v = !r.keep;
  btn.disabled = true;
  try {
    await net.set(code, 'keep', v || null);
    r.keep = v || null;
    if (!v) {
      r.seen = net.now();
      await net.set(code, 'seen', r.seen);
    }
  } catch (e) {
    // bỏ lưu: còn nguyên KEEP_HOURS giờ trước khi bị xoá
    $('admErr').textContent = t_('noteErr') + ' (' + (e as any).message + ')';
  }
  admRender();
}
async function admDelete(codes: any) {
  if (!codes.length) return;
  const act: any = codes.filter((c: any) => isActive(admRooms.find((r: any) => r.code === c) || {})).length;
  const ok = await confirmBox(
    t_('admDelTitle', { n: codes.length }),
    t_('admDelText', { rooms: codes.join(', ') }) + (act ? ' ' + t_('admDelActive', { n: act }) : ''),
  );
  if (!ok) return;
  try {
    await Promise.all(codes.map((c: any) => net.removeRoom(c)));
    codes.forEach((c: any) => admSel.delete(c));
  } catch (e) {
    $('admErr').textContent = t_('admDelErr') + ' (' + (e as any).message + ')';
  }
  admLoad();
}
// Các ván đã lưu của một phòng (mở bằng nút 📸): ngày, kết quả, ghi chú của người quản trị, link album
function histRows(r: any) {
  const code = esc(r.code),
    fmtD = (ms: any) => fmtWhen(ms);
  const list = Object.entries(r.hist || {})
    .map(([id, v]) => ({ id, ...(v as any) }))
    .sort((a, b) => (b.at || 0) - (a.at || 0));
  return `<tr class="histRow"><td></td><td colspan="9"><div class="histList">${list
    .map((v) => {
      const T = ALL_TEAMS.slice(0, v.teamCount || 2),
        sc = v.scores || {},
        ch = !!v.play;
      return `<div class="histItem"><span class="hDate">${esc(fmtD(v.at))}</span>
        <span class="hInfo">${ch ? esc(t_(v.play === 'activity' ? 'albumOptAct' : 'albumOptChain', { date: '', n: v.players || 0 }).replace(/^\s*·\s*/, '')) : `${esc(t_('albumOpt', { date: '', n: v.rounds || 0 }).replace(/^\s*·\s*/, ''))} · ${esc(T.map((t) => `${teamName(v.teams, t)} ${sc[t] || 0}⭐`).join(' · '))}`}</span>
        <input class="admNote" maxlength="300" data-code="${code}" data-id="${esc(v.id)}" value="${esc(v.note || '')}" placeholder="${esc(t_('notePh'))}">
        <span class="hBtns"><a class="jumpBtn" target="_blank" href="?album=${code}&s=${esc(v.id)}">📸 ${esc(t_('admView'))}</a>${ch ? '' : `<button class="jumpBtn admDl" data-kind="pdf" data-code="${code}" data-id="${esc(v.id)}">📄 PDF</button>`}<button class="jumpBtn admDl" data-kind="zip" data-code="${code}" data-id="${esc(v.id)}">📦 ${esc(t_('images'))}</button></span></div>`;
    })
    .join('')}</div></td></tr>`;
}
const admOpen = new Set();
async function saveNote(inp: any) {
  const { code, id } = inp.dataset,
    v = inp.value.trim().slice(0, 300),
    r: any = admRooms.find((x: any) => x.code === code);
  inp.classList.remove('saved', 'fail');
  try {
    await net.set(code, `historyIdx/${id}/note`, v || null);
    if (r && r.hist && r.hist[id]) r.hist[id].note = v || undefined;
    for (const k of [...built.keys()]) if (k.startsWith(`${code}/${id}/`)) built.delete(k);
    inp.classList.add('saved');
    setTimeout(() => inp.classList.remove('saved'), 1500);
  } catch (e) {
    inp.classList.add('fail');
    $('admErr').textContent = t_('noteErr') + ' (' + (e as any).message + ')';
  }
}
$('admTable').addEventListener('keydown', (e: any) => {
  if (e.key === 'Enter' && e.target.classList.contains('admNote')) e.target.blur();
});
$('admTable').onchange = (e: any) => {
  const n = e.target.closest('.admNote');
  if (n) return saveNote(n);
  const c = e.target.closest('.admChk');
  if (!c) return;
  c.checked ? admSel.add(c.dataset.code) : admSel.delete(c.dataset.code);
  admRender();
};
$('admAll').onchange = (e: any) => {
  admSel.clear();
  if (e.target.checked) admRooms.forEach((r: any) => admSel.add(r.code));
  admRender();
};
$('admTable').onclick = (e: any) => {
  const hl = e.target.closest('a.jumpBtn[href^="?host="]'); // 🖥️ C: quản trị viên không cần PIN (FEAT-06): ghi PIN của phòng vào máy này rồi mới mở tab mới
  if (hl) {
    e.preventDefault();
    const href = hl.getAttribute('href'),
      code = href.slice(6),
      w = window.open('', '_blank');
    net
      .get(code, 'pin')
      .then(
        (h: any) => {
          if (typeof h === 'string' && h) savePin(code, h);
        },
        () => {},
      )
      .then(() => {
        if (w) w.location.href = href;
        else location.href = href;
      });
    return;
  }
  const b = e.target.closest('.admDel');
  if (b) return admDelete([b.dataset.code]);
  const k = e.target.closest('.keepBtn');
  if (k) return toggleKeep(k);
  const d = e.target.closest('.admDl');
  if (d) {
    const { code, id, kind } = d.dataset,
      r: any = admRooms.find((x: any) => x.code === code),
      note = r && r.hist && r.hist[id] && r.hist[id].note;
    buildAndSave(d, `${code}/${id}/${kind}/${I18N.lang}`, async () => {
      const h: any = await net.get(code, `history/${id}`);
      if (!h) throw new Error('404');
      Santa.learn(h.custom);
      return (kind === 'pdf' ? buildPdf : buildZip)(code, h, note);
    }).catch((err) => {
      $('admErr').textContent = t_('albumErr') + ' (' + err.message + ')';
    });
    return;
  }
  const g = e.target.closest('.albToggle');
  if (g) {
    const c = g.dataset.code;
    admOpen.has(c) ? admOpen.delete(c) : admOpen.add(c);
    admRender();
  }
};
$('admJunk').onclick = () => {
  admSel.clear();
  admRooms.filter(isJunk).forEach((r: any) => admSel.add(r.code));
  admRender();
};
$('admDelSel').onclick = () => admDelete([...admSel]);
$('admRefresh').onclick = admLoad;
$('admBack').onclick = navBack;
window.addEventListener('langchange', () => {
  if (curScreen() === 'admin') admRender();
});
