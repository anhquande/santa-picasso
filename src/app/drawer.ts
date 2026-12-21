/* ================= MÁY VẼ (A / B) ================= */
// Mỗi tab có một mã máy riêng (sessionStorage: giữ nguyên khi tải lại trang, khác nhau giữa các tab);
// mỗi đội chỉ có một máy vẽ (teams/<t>/device). Tab "nhân bản" chép cả sessionStorage, nên hỏi các tab khác qua
// BroadcastChannel: nếu có tab đang dùng cùng mã thì tạo mã mới.
const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
let DEVICE_ID = sessionStorage.getItem('santa-device') || newId();
sessionStorage.setItem('santa-device', DEVICE_ID);
const PAGE = newId(),
  tabCh = window.BroadcastChannel ? new BroadcastChannel('santa-tabs') : null;
if (tabCh)
  tabCh.onmessage = (e) => {
    if (e.data && e.data.q === DEVICE_ID && e.data.from !== PAGE) tabCh.postMessage({ dup: DEVICE_ID });
  };
let slotClaimed = false; // vừa nhận lại chỗ bằng QR 📱: giữ mã máy cũ dù tab cũ (cùng trình duyệt) vẫn đang mở
const uniqueTabId = () =>
  new Promise<void>((ok) => {
    if (!tabCh || slotClaimed) return ok();
    const ch = new BroadcastChannel('santa-tabs'),
      my = DEVICE_ID;
    ch.onmessage = (e) => {
      if (e.data && e.data.dup === my && DEVICE_ID === my) {
        DEVICE_ID = newId();
        sessionStorage.setItem('santa-device', DEVICE_ID);
      }
    };
    ch.postMessage({ q: my, from: PAGE });
    setTimeout(() => {
      ch.close();
      ok();
    }, 250);
  });
// Bảng vẽ + công cụ (bút sáp, cọ, hình dán, tẩy, xô sơn…): dùng chung cho máy vẽ của đội và chế độ Tam sao thất bản
function setupBoardUI() {
  const board = new Board($('board'));
  const fit = () => {
    const w = $('board').parentElement,
      W = w.clientWidth,
      c = $('pChat');
    // iPad dọc + khung chat mở: bảng vẽ chỉ cao vừa đủ, phần còn lại bên dưới dành cho khung chat
    w.parentElement.style.flex =
      matchMedia('(orientation: portrait)').matches && !c.classList.contains('hidden') && !c.classList.contains('min')
        ? `0 1 ${Math.round((W * 3) / 4) + 12}px`
        : '';
    const H = w.clientHeight;
    const s = Math.min(W / 4, H / 3);
    $('board').style.width = s * 4 + 'px';
    $('board').style.height = s * 3 + 'px';
  };
  window.addEventListener('resize', fit);
  fit();
  if (window.ResizeObserver) new ResizeObserver(fit).observe($('board').parentElement);

  const toolBtns = () => document.querySelectorAll('#brushCol [data-w], #bEraser, #bFill, #bSelect');
  document.querySelectorAll('#brushCol [data-w]').forEach(
    (b: any) =>
      (b.onclick = () => {
        toolBtns().forEach((x) => x.classList.remove('on'));
        b.classList.add('on');
        board.width = +b.dataset.w;
        board.brush = b.dataset.brush || '';
        board.eraser = false;
        board.fillMode = false;
        board.selectMode = false;
      }),
  );
  // Ô xem trước của từng cọ: nét mẫu đúng loại cọ, độ dày và màu đang chọn
  const paintPreviews = (c: any) => {
    $('brushCol').classList.toggle('lightC', c === '#ffffff');
    document
      .querySelectorAll('#brushCol .brush')
      .forEach((b: any) => Board.preview(b.querySelector('canvas'), b.dataset.brush || '', +b.dataset.w, c, 1.4));
  };
  paintPreviews('#1d1d1d');
  let lastW = document.querySelector('#brushCol [data-w].on');
  const defW: any = lastW;
  document.querySelectorAll('#brushCol [data-w]').forEach((b) => b.addEventListener('click', () => (lastW = b)));
  $('bEraser').onclick = () => {
    toolBtns().forEach((x) => x.classList.remove('on'));
    $('bEraser').classList.add('on');
    board.eraser = true;
    board.fillMode = false;
    board.selectMode = false;
  };
  $('bFill').onclick = () => {
    toolBtns().forEach((x) => x.classList.remove('on'));
    $('bFill').classList.add('on');
    board.fillMode = true;
    board.eraser = false;
    board.selectMode = false;
  };
  // 👆 Công cụ chọn: chạm vào hình dán đã đặt để chọn lại (vẽ bằng công cụ khác thì vẽ đè lên hình dán bình thường)
  $('bSelect').onclick = () => {
    toolBtns().forEach((x) => x.classList.remove('on'));
    $('bSelect').classList.add('on');
    board.selectMode = true;
    board.fillMode = false;
    board.eraser = false;
  };
  // Bảng màu bên trái
  const COLORS = [
    '#1d1d1d',
    '#7a7a7a',
    '#e53935',
    '#ff7a1a',
    '#ffc83d',
    '#7cd84a',
    '#1e9e4a',
    '#39b8ff',
    '#2f5bff',
    '#8b5cf6',
    '#ff6fb5',
    '#8d5a2b',
    '#f6c7a1',
    '#ffffff',
  ];
  // Mỗi màu là một cây bút sáp (SVG) chĩa vào bảng vẽ; màu đang chọn to hơn và nhô ra
  const crayon = (c: any) =>
    `<svg viewBox="0 0 100 30" aria-hidden="true"><g stroke="rgba(42,35,80,.35)" stroke-width="1.5" stroke-linejoin="round">` +
    `<rect x="1" y="3" width="66" height="24" rx="4" fill="${c}"/><rect x="14" y="3" width="34" height="24" fill="#fff" fill-opacity=".28"/>` +
    `<path d="M67 3 L88 11 L88 19 L67 27 Z" fill="#f4d3a6"/><path d="M88 11 L99 15 L88 19 Z" fill="${c}"/></g>` +
    `<rect x="4" y="6" width="58" height="3" rx="1.5" fill="#fff" opacity=".35"/></svg>`;
  $('palette').innerHTML = COLORS.map(
    (c) =>
      `<button class="swatch${c === '#1d1d1d' ? ' on' : ''}" data-c="${c}" aria-label="${c}">${crayon(c)}</button>`,
  ).join('');
  board.color = '#1d1d1d';
  $('palette').onclick = (e: any) => {
    const b = e.target.closest('.swatch');
    if (!b) return;
    document.querySelectorAll('.swatch').forEach((x) => x.classList.remove('on'));
    b.classList.add('on');
    board.color = b.dataset.c;
    paintPreviews(b.dataset.c);
    if (stk) {
      stk.color = b.dataset.c;
      board.moveSticker(stk, stk.x, stk.y, stk.size);
    }
    $('bFill').style.color = b.dataset.c;
    $('bSticker').style.color = b.dataset.c;
    if (!tray.classList.contains('hidden')) renderTray();
    // Chọn bút sáp khi đang dùng tẩy hoặc xô sơn: quay về cọ vẽ đã chọn trước đó (xô sơn chỉ đổi màu theo)
    // Đang chọn hình dán: đổi màu hình rồi dán cố định, để chạm tiếp lên bảng là vẽ được ngay
    if (stk) finishSticker();
    if (board.eraser || board.fillMode || board.selectMode)
      (lastW || (document.querySelector('#brushCol [data-w]') as any)).click();
  };
  // Chỉ hiện tuỳ chọn "bỏ qua chạm tay" khi máy thật sự dùng bút cảm ứng
  board.onpen = () => $('penOpt').classList.remove('hidden');
  board.width = 8;
  // ===== Hình dán: kéo từ khay thả vào bảng, kéo để di chuyển, kéo góc để đổi cỡ, ✖ để xoá; chạm ra ngoài là dán cố định =====
  const tray = $('stickerTray'),
    sel = $('stickerSel');
  let stk: any = null,
    stkOrig: any = null; // stkOrig: trạng thái cũ khi chọn lại hình đã đặt (để Undo)
  const renderTray = () => {
    // dựng các ô một lần rồi chỉ vẽ lại (Safari dọn canvas cũ rất chậm: không tạo 9 canvas mới mỗi lần mở khay)
    if (!tray.querySelector('.stk'))
      tray.innerHTML = Board.STICKERS.map(
        (k: any) => `<button class="stk" data-k="${k}"><canvas width="96" height="96"></canvas></button>`,
      ).join('');
    tray.querySelectorAll('.stk').forEach((b: any) => {
      const x = b.querySelector('canvas').getContext('2d');
      x.clearRect(0, 0, 96, 96);
      Board.drawSticker(x, { sticker: b.dataset.k, x: 48, y: 48, size: 84, color: board.color });
    });
    const r = $('bSticker').getBoundingClientRect();
    tray.style.left = r.right + 12 + 'px';
    tray.style.top = Math.max(8, Math.min(innerHeight - 330, r.top - 140)) + 'px';
  };
  const placeSel: any = () => {
    if (!stk) {
      sel.classList.add('hidden');
      return;
    }
    const wr = sel.parentElement.getBoundingClientRect(),
      [cx, cy, k] = board.toClient(stk.x, stk.y),
      sz = stk.size * k;
    Object.assign(sel.style, {
      left: cx - wr.left - sz / 2 + 'px',
      top: cy - wr.top - sz / 2 + 'px',
      width: sz + 'px',
      height: sz + 'px',
      transform: `rotate(${stk.rot || 0}rad)`,
    });
    sel.classList.remove('hidden');
  };
  function finishSticker() {
    if (stk) {
      stk = null;
      board.doneSticker();
    }
    stkOrig = null;
    sel.classList.add('hidden');
  }
  // Lượt vẽ mới (Activity / Tam sao thất bản): công cụ về mặc định (bút dạ, màu đen). Trước đây tẩy / màu trắng / 👆 / xô sơn
  // của lượt vẽ trước vẫn còn, nên chạm vào bảng không thấy nét nào và người chơi tưởng bị treo (playtest 20.12, chỉ tải lại trang mới hết)
  function resetTools() {
    finishSticker();
    tray.classList.add('hidden');
    if ($('bClear').dataset.arm) clearOff();
    const sw = $('palette').querySelector('.swatch[data-c="#1d1d1d"]');
    if (sw) sw.click();
    if (defW) defW.click();
  }
  $('bSticker').onclick = () => {
    finishSticker();
    if (!board.enabled) return;
    renderTray();
    tray.classList.toggle('hidden');
  };
  tray.addEventListener('pointerdown', (e: any) => {
    const b = e.target.closest('.stk');
    if (!b) return;
    e.preventDefault();
    const kind = b.dataset.k,
      x0 = e.clientX,
      y0 = e.clientY;
    let ghost: any = null;
    const mv: any = (ev: any) => {
      if (!ghost && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) {
        ghost = document.createElement('canvas');
        ghost.width = ghost.height = 96;
        ghost.className = 'stkGhost';
        ghost.getContext('2d')!.drawImage(b.querySelector('canvas'), 0, 0);
        document.body.appendChild(ghost);
        tray.classList.add('hidden');
      }
      if (ghost) {
        ghost.style.left = ev.clientX + 'px';
        ghost.style.top = ev.clientY + 'px';
      }
    };
    const up: any = (ev: any) => {
      removeEventListener('pointermove', mv);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
      tray.classList.add('hidden');
      let x = 600,
        y = 450;
      if (ghost) {
        ghost.remove();
        ghost.width = ghost.height = 0;
        const r = $('board').getBoundingClientRect();
        if (
          ev.type === 'pointercancel' ||
          ev.clientX < r.left ||
          ev.clientX > r.right ||
          ev.clientY < r.top ||
          ev.clientY > r.bottom
        )
          return;
        [x, y] = board.toLogical(ev.clientX, ev.clientY);
      }
      if (!board.enabled) return;
      finishSticker();
      stk = board.addSticker(kind, x, y, 240, board.color);
      placeSel();
    };
    addEventListener('pointermove', mv);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  });
  // Chỉnh hình đang chọn: kéo thân = di chuyển, nút ⟳ = xoay, nút góc = đổi cỡ, ✖ = xoá;
  // trên iPad: hai ngón tay để xoay + phóng to/thu nhỏ. Chạm ra ngoài (một ngón) = dán cố định.
  const ptrs = new Map();
  let gest: any = null;
  const startGesture: any = () => {
    const ps = [...ptrs.values()].map((p) => board.toLogical(p.x, p.y));
    if (ps.length >= 2) {
      const [a, b] = ps;
      gest = {
        mode: 'pinch',
        d0: Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        a0: Math.atan2(b[1] - a[1], b[0] - a[0]),
        m0: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
        x0: stk.x,
        y0: stk.y,
        s0: stk.size,
        r0: stk.rot || 0,
      };
    } else if (gest && gest.mode !== 'pinch') {
      const [x, y] = ps[0];
      Object.assign(gest, { lx: x, ly: y, x0: stk.x, y0: stk.y });
    }
  };
  const onMove: any = (ev: any) => {
    if (!stk || !gest || !ptrs.has(ev.pointerId)) return;
    ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    ev.preventDefault();
    const [x, y] = board.toLogical(ev.clientX, ev.clientY);
    if (gest.mode === 'pinch' && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()].map((p) => board.toLogical(p.x, p.y));
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]),
        ang = Math.atan2(b[1] - a[1], b[0] - a[0]),
        m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      board.moveSticker(
        stk,
        gest.x0 + m[0] - gest.m0[0],
        gest.y0 + m[1] - gest.m0[1],
        (gest.s0 * d) / gest.d0,
        gest.r0 + ang - gest.a0,
      );
    } else if (gest.mode === 'rotate')
      board.moveSticker(stk, stk.x, stk.y, stk.size, Math.atan2(y - stk.y, x - stk.x) + Math.PI / 2);
    else if (gest.mode === 'resize') {
      const r = -(stk.rot || 0),
        dx = x - stk.x,
        dy = y - stk.y;
      const rx = dx * Math.cos(r) - dy * Math.sin(r),
        ry = dx * Math.sin(r) + dy * Math.cos(r);
      board.moveSticker(stk, stk.x, stk.y, Math.max(Math.abs(rx), Math.abs(ry)) * 2);
    } else if (gest.mode === 'move') board.moveSticker(stk, gest.x0 + x - gest.lx, gest.y0 + y - gest.ly, stk.size);
    placeSel();
  };
  const onUp: any = (ev: any) => {
    if (!ptrs.delete(ev.pointerId)) return;
    if (!ptrs.size) {
      gest = null;
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp);
      removeEventListener('pointercancel', onUp);
    } else if (stk) {
      gest = { mode: 'move' };
      startGesture();
    }
  };
  $('board').parentElement.addEventListener(
    'pointerdown',
    (e: any) => {
      let fresh = false;
      if (!stk) {
        // chạm vào hình dán đã đặt (chỉ khi đang dùng công cụ 👆): chọn lại để di chuyển, đổi cỡ, xoay, đổi màu, xoá
        if (!board.enabled || !board.selectMode || e.target !== $('board')) return;
        const [x, y] = board.toLogical(e.clientX, e.clientY),
          hit = board.hitSticker(x, y);
        if (!hit) return;
        stkOrig = {
          x: hit.x,
          y: hit.y,
          size: hit.size,
          rot: hit.rot,
          color: hit.color,
          idx: board.strokes.indexOf(hit),
        };
        stk = board.editSticker(hit);
        placeSel();
        fresh = true;
      }
      const onSel = fresh || sel.contains(e.target);
      if (!onSel && !ptrs.size) {
        finishSticker();
        e.stopPropagation();
        e.preventDefault();
        return;
      } // chạm ra ngoài: dán cố định
      e.stopPropagation();
      e.preventDefault();
      const lay = e.target.closest('.stkFwd, .stkBack');
      if (lay) {
        if (!ptrs.size) {
          board.layerSticker(stk, lay.classList.contains('stkFwd') ? 1 : -1);
          placeSel();
        }
        return;
      }
      if (e.target.closest('.stkDel') && !ptrs.size) {
        board.removeSticker(stk);
        stk = null;
        stkOrig = null;
        sel.classList.add('hidden');
        return;
      }
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 1) {
        gest = { mode: e.target.closest('.stkRot') ? 'rotate' : e.target.closest('.stkResize') ? 'resize' : 'move' };
        addEventListener('pointermove', onMove, { passive: false });
        addEventListener('pointerup', onUp);
        addEventListener('pointercancel', onUp);
      }
      startGesture();
    },
    true,
  );
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!tray.classList.contains('hidden') && !tray.contains(e.target) && !(e.target as any).closest('#bSticker'))
        tray.classList.add('hidden');
    },
    true,
  );
  // chọn công cụ khác cũng là xong hình đang chỉnh
  document
    .querySelectorAll('#brushCol [data-w], #bFill, #bEraser, #bClear')
    .forEach((b) => b.addEventListener('pointerdown', finishSticker));
  window.addEventListener('resize', placeSel);
  $('bUndo').onclick = () => {
    if (stk && stkOrig) {
      const { idx, ...o } = stkOrig;
      Object.assign(stk, o);
      if (stk.rot == null) delete stk.rot;
      const i = board.strokes.indexOf(stk);
      board.strokes.splice(i, 1);
      board.strokes.splice(idx, 0, stk);
      board.redraw();
      finishSticker();
      return;
    } // chọn lại hình cũ: trả về như trước
    if (stk) {
      board.removeSticker(stk);
      stk = null;
      sel.classList.add('hidden');
      return;
    }
    board.undo();
  };
  // Xoá hết: bấm 2 lần (lần đầu nút đỏ hỏi "Chắc chưa?")
  const clearLb = () => $('bClear').querySelector('.daLb'),
    clearOff = () => {
      delete $('bClear').dataset.arm;
      $('bClear').classList.remove('arm');
      clearLb().textContent = t_('clearS');
    };
  $('bClear').onclick = () => {
    if (board.isEmpty()) return;
    if ($('bClear').dataset.arm) {
      board.clear();
      clearOff();
    } else {
      $('bClear').dataset.arm = 1;
      $('bClear').classList.add('arm');
      clearLb().textContent = t_('clearSure');
      setTimeout(clearOff, 2500);
    }
  };
  $('bPenOnly').onchange = (e: any) => (board.penOnly = e.target.checked);
  $('bFull').onclick = () => {
    const d: any = document.documentElement;
    document.fullscreenElement
      ? document.exitFullscreen()
      : (d.requestFullscreen || d.webkitRequestFullscreen || (() => {})).call(d);
    setTimeout(fit, 300);
  };
  return { board, finishSticker, fit, resetTools };
}
// Khung chat bên phải bảng vẽ (lời gợi ý chữ / giọng nói). set(list, số tin mới), play(tin thoại), reset()
function pChatUI(fit: any) {
  let chatList: any = [];
  const voice = new Audio();
  // iPad chỉ cho phát âm thanh sau một lần chạm: lần chạm đầu tiên phát một tiếng im lặng để "mở khoá" loa
  document.addEventListener(
    'pointerdown',
    () => {
      if (!vSrc) {
        voice.src = SILENT_WAV;
        voice.play().catch(() => {});
      }
    },
    { capture: true, once: true },
  );
  // Tin nhắn thoại: bấm nút ▶ thì nó mở rộng thành một bảng nhỏ có nút ⏸/▶ và thanh tiến trình dạng sóng âm (bấm vào sóng để tua)
  const VBARS = 28,
    vPeaks: any = {};
  let vKey: any = null,
    vSrc: any = null,
    vRaf = 0,
    vCtx: any = null;
  const ICO_PLAY =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
  const ICO_PAUSE =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4.5" height="14" rx="1.5" fill="currentColor"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.5" fill="currentColor"/></svg>';
  const mmss = (s: any) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  // sóng giả (khi trình duyệt không giải mã được): cố định theo mã tin nhắn để lần nào vẽ cũng giống nhau
  const fakePeaks = (k: any) => {
    let h = 7;
    for (const c of String(k)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return Array.from({ length: VBARS }, (_, i) => {
      h = (h * 1103515245 + 12345) >>> 0;
      const env = Math.sin((Math.PI * (i + 0.5)) / VBARS) * 0.6 + 0.4;
      return Math.max(0.15, env * (0.35 + (0.65 * ((h >>> 16) % 1000)) / 1000));
    });
  };
  // sóng thật: giải mã tiếng, lấy độ lớn trung bình của từng đoạn
  async function loadPeaks(m: any) {
    if (vPeaks[m.k] && !vPeaks[m.k].fake) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      vCtx = vCtx || new AC();
      const buf = await (await fetch(m.voice)).arrayBuffer();
      const ab: any = await new Promise((ok, no) => {
        const p: any = vCtx.decodeAudioData(buf, ok, no);
        if (p && p.catch) p.catch(no);
      });
      const d = ab.getChannelData(0),
        n = Math.floor(d.length / VBARS);
      if (!n) return;
      const rms = Array.from({ length: VBARS }, (_, i) => {
        let q = 0;
        for (let j = i * n; j < (i + 1) * n; j += 4) q += d[j] * d[j];
        return Math.sqrt(q / (n / 4));
      });
      const mx = Math.max(...rms) || 1;
      vPeaks[m.k] = rms.map((v) => Math.max(0.12, v / mx));
      const el = vEl(m.k);
      if (el && el.classList.contains('vPanel')) el.outerHTML = voiceHtml(m);
    } catch (e) {}
  }
  const peaksOf = (k: any) => vPeaks[k] || (vPeaks[k] = Object.assign(fakePeaks(k), { fake: true }));
  const vDur: any = (m: any) =>
    vSrc === m.k && isFinite(voice.duration) && voice.duration > 0 ? voice.duration : Math.max(1, m.dur || 1);
  const vEl = (k: any) => $('pChatLog').querySelector(`[data-k="${CSS.escape(k)}"]`);
  function voiceHtml(m: any) {
    if (m.k !== vKey) return `<button class="vMsg" data-k="${esc(m.k)}">▶ 🔊 ${Math.round(m.dur || 1)}s</button>`;
    const on: any = vSrc === m.k && !voice.paused,
      d = vDur(m),
      t: any = vSrc === m.k ? voice.currentTime : 0;
    const bars = peaksOf(m.k)
      .map((h: any) => `<i style="height:${Math.round(h * 100)}%"></i>`)
      .join('');
    return (
      `<span class="vPanel${on ? ' on' : ''}" data-k="${esc(m.k)}"><button class="vPlay" title="${esc(t_(on ? 'voicePause' : 'voicePlay'))}">${on ? ICO_PAUSE : ICO_PLAY}</button>` +
      `<span class="vWave" style="--p:${Math.min(1, t / d).toFixed(3)}"><span class="vBars">${bars}</span><span class="vBars vDone" aria-hidden="true">${bars}</span></span>` +
      `<span class="vTime">${mmss(on || t ? t : d)}</span></span>`
    );
  }
  // cập nhật bảng đang mở: nút ⏸/▶, thanh sóng, thời gian
  function vTick() {
    cancelAnimationFrame(vRaf);
    const m: any = chatList.find((x: any) => x.k === vKey),
      el: any = vKey && vEl(vKey);
    if (!m || !el || !el.classList.contains('vPanel')) return;
    const on: any = vSrc === vKey && !voice.paused,
      t: any = vSrc === vKey ? voice.currentTime : 0,
      d = vDur(m);
    if (el.classList.contains('on') !== on) {
      el.classList.toggle('on', on);
      const b = el.querySelector('.vPlay');
      b.innerHTML = on ? ICO_PAUSE : ICO_PLAY;
      b.title = t_(on ? 'voicePause' : 'voicePlay');
    }
    el.querySelector('.vWave').style.setProperty('--p', Math.min(1, t / d).toFixed(3));
    el.querySelector('.vTime').textContent = mmss(on || t ? t : d);
    if (on) vRaf = requestAnimationFrame(vTick);
  }
  ['play', 'playing', 'pause', 'ended', 'loadedmetadata', 'durationchange'].forEach((ev) =>
    voice.addEventListener(ev, vTick),
  );
  voice.addEventListener('ended', () => {
    if (vSrc) {
      voice.currentTime = 0;
      vTick();
    }
  });
  // mở bảng của tin m (bảng cũ thu lại thành nút) và phát từ đầu
  const playVoice = (m: any) => {
    if (!m || !m.voice) return;
    const old: any = vKey;
    vKey = m.k;
    vSrc = m.k;
    voice.src = m.voice;
    voice.play().catch(() => vTick());
    [old, m.k].forEach((k) => {
      const el = k && vEl(k),
        x: any = k && chatList.find((y: any) => y.k === k);
      if (el && x) el.outerHTML = voiceHtml(x);
    });
    loadPeaks(m);
  };
  // Khung chat bên phải (dạng app chat): tin cũ ở trên, tin mới nhất ở dưới cùng, to và nền vàng. Bấm tiêu đề để thu gọn / mở ra
  let chatMin = false,
    unread = 0;
  try {
    chatMin = localStorage.getItem('santa-chat-min') === '1';
  } catch (e) {}
  const setMin = (v: any) => {
    chatMin = v;
    $('pChat').classList.toggle('min', v);
    if (!v) unread = 0;
    badge();
    try {
      localStorage.setItem('santa-chat-min', v ? '1' : '');
    } catch (e) {}
    fit();
    if (!v) {
      const l = $('pChatLog');
      l.scrollTop = l.scrollHeight;
    }
  };
  const badge = () => {
    $('pChatBadge').textContent = unread > 9 ? '9+' : unread;
    $('pChatBadge').classList.toggle('hidden', !chatMin || !unread);
  };
  $('pChatHead').onclick = () => setMin(!chatMin);
  function renderPChat(ping?: any) {
    const log = $('pChatLog');
    log.innerHTML = chatList.length
      ? chatList
          .map((m: any, i: any) => chatBubble(m, 'in' + (i === chatList.length - 1 ? ' last' : ''), voiceHtml))
          .join('')
      : `<div class="chatEmpty">${esc(t_('pChatEmpty'))}</div>`;
    log.scrollTop = log.scrollHeight;
    vTick();
    if (ping) {
      if (chatMin) {
        unread += ping;
        badge();
      }
      $('pChat').classList.remove('ping');
      void $('pChat').offsetWidth;
      $('pChat').classList.add('ping');
    }
  }
  setMin(chatMin);
  $('pChatLog').onclick = (e: any) => {
    const b = e.target.closest('.vMsg');
    if (b) return playVoice(chatList.find((m: any) => m.k === b.dataset.k));
    const pn = e.target.closest('.vPanel'),
      m: any = pn && chatList.find((x: any) => x.k === pn.dataset.k);
    if (!m) return;
    const w = e.target.closest('.vWave');
    if (w) {
      // bấm vào sóng âm: tua đến chỗ đó
      const r = w.getBoundingClientRect(),
        f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      if (vSrc !== m.k) {
        vSrc = m.k;
        voice.src = m.voice;
      }
      const go = () => {
        try {
          voice.currentTime = f * vDur(m);
        } catch (er) {}
        voice.play().catch(() => {});
        vTick();
      };
      if (voice.readyState >= 1) go();
      else voice.addEventListener('loadedmetadata', go, { once: true });
      return;
    }
    if (!e.target.closest('.vPlay')) return;
    if (vSrc === m.k && !voice.paused)
      voice.pause(); // ⏸ → dừng, nút biến lại thành ▶
    else {
      if (vSrc !== m.k) {
        vSrc = m.k;
        voice.src = m.voice;
      }
      voice.play().catch(() => {});
    }
    vTick();
  };
  return {
    set(list: any, ping: any) {
      chatList = list;
      renderPChat(ping);
    },
    reset() {
      chatList = [];
      vKey = vSrc = null;
      voice.pause();
      renderPChat();
    },
    play: playVoice,
    render: () => renderPChat(),
    open: () => {
      if (chatMin) setMin(false);
    },
  };
}
// Giữ ⬅ 5 giây mới rời bảng vẽ (Quan: trẻ con bấm nhầm). Vòng quanh nút giảm dần, hết vòng thì quay lại; thả tay sớm thì thôi
function holdBack() {
  {
    const btn = $('pBack'),
      HOLD = 5000;
    let t0 = 0,
      raf = 0,
      hintTm = 0;
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      btn.classList.remove('holding');
      btn.style.setProperty('--p', 1);
    };
    const tick = () => {
      const p = 1 - (performance.now() - t0) / HOLD;
      if (p > 0) {
        btn.style.setProperty('--p', p);
        raf = requestAnimationFrame(tick);
        return;
      }
      stop();
      leaveGuard = null;
      try {
        sessionStorage.setItem('santa-noauto', '1');
      } catch (e) {}
      navBack();
    };
    btn.onpointerdown = (e: any) => {
      e.preventDefault();
      if (raf) return;
      try {
        btn.setPointerCapture(e.pointerId);
      } catch (x) {}
      t0 = performance.now();
      btn.classList.add('holding');
      $('pBackHint').classList.add('hidden');
      raf = requestAnimationFrame(tick);
    };
    btn.onpointerup = btn.onpointercancel = () => {
      if (!raf) return;
      if (performance.now() - t0 < HOLD) {
        clearTimeout(hintTm);
        $('pBackHint').classList.remove('hidden');
        hintTm = setTimeout(() => $('pBackHint').classList.add('hidden'), 2500);
      }
      stop();
    };
    btn.oncontextmenu = (e: any) => e.preventDefault();
  }
}
// Nét vẽ lưu tạm trong localStorage (để tải lại trang không mất tranh) của các phòng cũ: xoá khi vào phòng khác,
// nếu không sau vài buổi chơi localStorage (~5 MB) đầy và việc lưu tạm âm thầm hỏng
const purgeStale = (pre: any, keep: any) => {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(pre) && !k.startsWith(keep))
      .forEach((k) => localStorage.removeItem(k));
  } catch (e) {}
};
// 🚫 Vẽ mù: máy vẽ / máy gợi ý bị chặn không vẽ, không gửi gợi ý trong lượt vẽ. Bỏ chặn giữa lượt thì chơi lại từ lượt sau:
// nhớ lượt (gameId:round) mà máy còn bị chặn (sessionStorage santa-blkr:<room>, giữ qua tải lại trang)
function teamBench(room: any, getGame: any) {
  const key = 'santa-blkr:' + room;
  let r = '';
  try {
    r = sessionStorage.getItem(key) || '';
  } catch (e) {}
  const rk = () => {
    const g = getGame();
    return (g.gameId || '') + ':' + (g.round || 0);
  };
  return {
    on() {
      const g = getGame(),
        live = g.phase === 'drawing' || g.phase === 'collect';
      if (isBlk(DEVICE_ID) && g.phase && g.phase !== 'lobby' && r !== rk()) {
        r = rk();
        try {
          sessionStorage.setItem(key, r);
        } catch (e) {}
      }
      return live && (isBlk(DEVICE_ID) || r === rk());
    },
  };
}
async function startPlayer(room: any, team: any, name?: any, force?: any) {
  const game0: any = await net.get(room, 'game');
  if (!game0) throw new Error(t_('roomNotFound', { room }));
  if (!teamsOf(game0).includes(team)) throw new Error(t_('teamNotInRoom', { n: nTeams(game0) }));
  await assertOpen(room);
  // Đội đã có máy khác đang online: chặn, trừ khi bấm "Thay máy". Máy cũ đã tắt / mất mạng thì cho vào luôn (vào lại khi iPad hỏng)
  await uniqueTabId();
  const tm0: any = (await net.get(room, `teams/${team}`)) || {};
  const swap = force && tm0.swap && force === tm0.swap;
  // 🚫 máy bị chặn không lấy được chỗ vẽ của đội khác (tải lại trang ở đội của mình thì được, vẫn chỉ xem); máy vẽ cũ bị chặn thì đội coi như trống
  const blkd: any = (await net.get(room, 'blocked').catch(() => null)) || {};
  if (blkd[DEVICE_ID] && tm0.device !== DEVICE_ID) throw new Error(t_('blkJoin'));
  if (!swap && tm0.online && tm0.device && tm0.device !== DEVICE_ID && !blkd[tm0.device]) {
    const e: any = new Error(t_('teamBusy'));
    e.busy = true;
    throw e;
  }
  if (swap) await net.set(room, `teams/${team}/swap`, null); // mã chỉ dùng được một lần
  await net.set(room, `teams/${team}/device`, DEVICE_ID);
  {
    const pf = loadProfile();
    net.set(room, `teams/${team}/who`, pf ? { name: pf.name, av: pf.av || null } : null).catch(() => {});
  } // tên người vẽ hiện trên thẻ đội (Quan)
  (history.state && history.state.scr === 'player' ? navSet : navPush)('player', `?room=${room}&team=${team}`);
  if (name) await net.set(room, `teams/${team}/name`, name);
  let stopPresence: any = net.presence(room, `teams/${team}/online`),
    kicked = false;
  show('player');
  wakeLock();
  setRoomChip(room);
  const { board, finishSticker, fit } = setupBoardUI();
  let game: any = {},
    teams = {},
    myRound: any = null,
    submitted: any = {},
    myRestart: any,
    myGame: any;
  const bench = teamBench(room, () => game);
  // ⬅ trên bảng vẽ: về trang vào phòng; đang chơi thì hỏi trước. Trang trước không tự vào lại phòng (santa-noauto)
  leaveGuard = () => {
    const ok = kicked || game.phase === 'final' || confirm(t_('leaveBoard'));
    if (ok)
      try {
        sessionStorage.setItem('santa-noauto', '1');
      } catch (e) {}
    return ok;
  };
  // Giữ ⬅ 5 giây mới rời bảng vẽ (Quan: trẻ con bấm nhầm). Vòng quanh nút giảm dần, hết vòng thì quay lại; thả tay sớm thì thôi
  holdBack();
  const pTeam = $('pTeam');
  pTeam.className = 'pTeam ' + team;

  const overlay = (html: any) => {
    $('pOverlay').classList.toggle('hidden', !html);
    if (html) {
      delete $('pMsg').dataset.h;
      $('pMsg').innerHTML = html;
    }
  };
  // Bảng điểm nhỏ trên máy vẽ: đội mình in đậm, để thấy rõ khi các đội bằng điểm
  const scoreBox = (val: any, ico: any, sub?: any) => {
    const T = teamsOf(game);
    const rows = [...T]
      .sort((x, y) => val(y) - val(x) || (sub ? sub(y) - sub(x) : 0) || T.indexOf(x) - T.indexOf(y))
      .map(
        (t) =>
          `<span class="${t === team ? 'me' : ''}">${esc(teamName(teams, t))}: ${val(t)} ${ico}${sub ? ` (${sub(t)} 👏)` : ''}</span>`,
      );
    return `<div class="pScores">${rows.join('')}</div>`;
  };
  const keyPrefix = () => `santa-strokes:${room}:${team}:`;
  const saveKey = () => `${keyPrefix()}${game.gameId || ''}:${game.round}`;
  const purgeSaved = (keep?: any) => {
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith(keyPrefix()) && k !== keep)
        .forEach((k) => localStorage.removeItem(k));
    } catch (e) {}
  };
  purgeStale('santa-strokes:', `santa-strokes:${room}:`);
  board.onchange = () => {
    streamDirty = true;
    try {
      localStorage.setItem(saveKey(), board.serialize());
    } catch (e) {}
  };
  async function submit() {
    const r = game.round;
    if (kicked || !r || submitted[r] || bench.on()) return;
    submitted[r] = true;
    // vào lại sau khi đã nộp: không ghi đè bài đã gửi
    if (board.isEmpty() && (await net.get(room, `drawings/${r}/${team}`))) {
      render();
      return;
    }
    finishSticker();
    board.enabled = false;
    overlay(t_('sending'));
    await net.set(room, `drawings/${r}/${team}`, board.exportImage());
    render();
  }
  net.on(room, 'teams', (v: any) => {
    teams = v || {};
    pTeam.textContent = teamName(teams, team);
  });
  net.on(room, 'game', (v: any) => {
    game = v || {};
    if (followGame(room, 'team', game)) return;
    setHelpCtx(game, 'draw');
    render();
    chatSync();
    streamDirty = true;
  });
  // ===== Chơi online: nhận lời gợi ý (chữ / giọng nói) từ máy gợi ý của đội, gửi bản vẽ trực tiếp cho máy gợi ý =====
  let chatOff: any = null,
    chatR: any = null,
    heard: any = null,
    streamDirty = false;
  const pc = pChatUI(fit);
  function chatSync() {
    const on = isOnline(game) && !kicked && !bench.on();
    if ($('pChat').classList.contains('hidden') === on) {
      $('pChat').classList.toggle('hidden', !on);
      fit();
    }
    const r = on && game.phase && game.phase !== 'lobby' ? game.round : null;
    if (r === chatR) return;
    chatR = r;
    if (chatOff) {
      chatOff();
      chatOff = null;
    }
    heard = null;
    pc.reset();
    if (r)
      chatOff = net.on(room, `chat/${r}/${team}`, (v: any) => {
        const list = Object.entries(v || {})
          .map(([k, m]) => ({ k, ...(m as any) }))
          .sort((a, b) => (a.at || 0) - (b.at || 0));
        const fresh: any = heard ? list.filter((m) => !heard.has(m.k)) : []; // lần đầu (vào lại trang): không phát lại tin cũ
        heard = new Set(list.map((m) => m.k));
        pc.set(list, fresh.length);
        const v1 = fresh.filter((m: any) => m.voice).pop();
        if (v1 && game.phase === 'drawing') pc.play(v1);
      });
  }
  // Bản vẽ trực tiếp: ảnh nhỏ gửi tối đa ~1,5 lần mỗi giây khi bảng vẽ thay đổi
  $('board').addEventListener('pointermove', () => {
    if (board.enabled) streamDirty = true;
  });
  window.addEventListener('pointerup', () => {
    if (board.enabled) streamDirty = true;
  });
  setInterval(() => {
    if (
      !streamDirty ||
      kicked ||
      bench.on() ||
      !isOnline(game) ||
      game.phase !== 'drawing' ||
      submitted[game.round] ||
      document.hidden
    )
      return;
    streamDirty = false;
    net.set(room, `stream/${team}`, { img: board.snapshot(), r: game.round, at: net.now() }).catch(() => {});
  }, 700);
  // Máy khác đã thay chỗ máy này: dừng vẽ, không gửi bài, không báo online nữa; có nút lấy lại
  net.on(room, `teams/${team}/device`, (v: any) => {
    if (v && v !== DEVICE_ID && !kicked) {
      kicked = true;
      if (stopPresence) stopPresence();
      stopPresence = null;
      finishSticker();
      render();
      chatSync();
    }
  });
  function render() {
    const p = game.phase,
      r = game.round,
      me = teamName(teams, team);
    if (kicked) {
      board.enabled = false;
      $('pTimer').textContent = '';
      overlay(t_('replaced'));
      return;
    }
    // 🚫 bị chặn trong lượt vẽ (hoặc vừa bỏ chặn giữa lượt): không vẽ, không nộp bài, chơi lại từ lượt sau
    if (bench.on()) {
      finishSticker();
      board.enabled = false;
      $('pTimer').textContent = '';
      overlay(t_(isBlk(DEVICE_ID) ? 'blkSpect' : 'blkNext'));
      return;
    }
    // ván mới (về sảnh, hoặc máy ngủ lỡ mất sảnh rồi gặp gameId khác): xoá bảng vẽ và nét đã lưu
    const newGame: any = p !== 'lobby' && game.gameId && myGame && game.gameId !== myGame;
    if (p === 'lobby' || newGame) {
      submitted = {};
      myRound = null;
      if (!board.isEmpty()) board.clear();
      purgeSaved();
    }
    if (p !== 'lobby' && game.gameId) myGame = game.gameId;
    if (p === 'drawing') {
      // người dẫn đổi hình: xoá bảng vẽ, vẽ lại từ đầu
      const rid = game.restartId || 0;
      if (myRound === r && myRestart !== rid) {
        board.clear();
        localStorage.removeItem(saveKey());
        submitted[r] = false;
      }
      myRestart = rid;
    }
    if (p === 'drawing') {
      if (myRound !== r) {
        myRound = r;
        purgeSaved(saveKey());
        const sv = localStorage.getItem(saveKey());
        sv ? board.load(sv) : board.clear();
      } // nét của lượt trước không cần nữa (bài đã nộp)
      if (!submitted[r]) {
        if (game.paused) {
          board.enabled = false;
          overlay(t_('pausedP'));
          $('pTimer').textContent = '⏸ ' + fmt(game.remain);
          return;
        }
        board.enabled = true;
        overlay(null);
        return;
      }
    }
    if (p === 'collect' && !submitted[r]) {
      if (myRound !== r) {
        myRound = r;
        const sv = localStorage.getItem(saveKey());
        sv ? board.load(sv) : board.clear();
      }
      submit();
      return;
    }
    board.enabled = false;
    $('pTimer').textContent = '';
    const res = game.results && game.results[r];
    if (p === 'lobby' || !p)
      overlay(t_(isOnline(game) ? 'waitStartOnline' : 'waitStart', { team: esc(me), room: esc(room) }));
    else if (p === 'drawing' || p === 'collect') overlay(t_('waitOthers'));
    else if (p === 'reveal') overlay(game.revealTeam === team ? t_('judgingYou') : t_('judgingOther'));
    else if (p === 'roundEnd') {
      const won = res && res.winner && res.winner !== 'draw' ? res.winner.split('') : [];
      overlay(
        (won.includes(team)
          ? t_(won.length > 1 ? 'youTieRound' : 'youWinRound', { r })
          : res && res.winner === 'draw'
            ? t_('roundDrawP', { r })
            : t_('loseRound', { r })) + scoreBox((t: any) => (res && res[t] ? res[t].claps || 0 : 0), '👏'),
      );
    } else if (p === 'final') {
      const sc = game.scores || {},
        w = topTeams(teamsOf(game), (t: any) => sc[t] || 0);
      overlay(
        (w.includes(team) ? t_('youChamp') : w.length ? t_('otherChamp') : t_('drawP')) +
          scoreBox(
            (t: any) => sc[t] || 0,
            '⭐',
            (t: any) => totalClaps(game.results, t),
          ) +
          (game.archive
            ? `<br><a class="albLink" target="_blank" href="${esc(albumUrl(room, game.archive))}">${esc(t_('albumBtn'))}</a>`
            : '') +
          hostOwnLink(),
      );
    }
  }
  watchBlocked(room, () => {
    render();
    chatSync();
  });
  window.addEventListener('langchange', () => {
    pTeam.textContent = teamName(teams, team);
    render();
    pc.render();
  });
  setInterval(() => {
    if (kicked || bench.on() || game.phase !== 'drawing' || game.paused) return;
    const left: any = game.endsAt - net.now();
    $('pTimer').textContent = '⏱ ' + fmt(left);
    if (left <= 0) submit();
  }, 250);
}
