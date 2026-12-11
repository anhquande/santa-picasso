/* Bảng vẽ: hỗ trợ chuột, cảm ứng, bút (Apple Pencil, bút điện tử) qua Pointer Events. */
(function () {
  const W = 1200, H = 900; // độ phân giải logic của bức vẽ (4:3)
  // Số ngẫu nhiên "cố định" theo hạt giống: vẽ lại (undo, khôi phục) ra đúng y như cũ
  const rnd = n => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };
  // Vẽ một đoạn nét (từ điểm i-1 đến i) theo loại cọ: thường, bút chì (sần), phấn (hạt, đứt quãng)
  function segment(ctx, s, i) {
    const p = s.pts, a = p[i - 1], b = p[i], pr = b[2] ? 0.6 + b[2] * 0.8 : 1, w = s.width * pr;
    if (s.brush === 'chalk' || s.brush === 'pencil') {
      const chalk = s.brush === 'chalk', dx = b[0] - a[0], dy = b[1] - a[1], dist = Math.hypot(dx, dy);
      const step = chalk ? Math.max(1.5, w * 0.22) : 1.2, n = Math.max(1, Math.ceil(dist / step));
      ctx.fillStyle = s.color;
      if (!chalk) { ctx.globalAlpha = 0.55; ctx.strokeStyle = s.color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
      for (let k = 0; k < n; k++) {
        const t = k / n, cx = a[0] + dx * t, cy = a[1] + dy * t, seed = Math.round(cx) * 7.13 + Math.round(cy) * 3.71 + i * 0.37;
        const dots = chalk ? Math.ceil(w * 0.7) : 2;
        for (let j = 0; j < dots; j++) {
          const r1 = rnd(seed + j * 1.31), r2 = rnd(seed + j * 2.77 + 5), r3 = rnd(seed + j * 4.19 + 9);
          if (chalk && r3 < 0.3) continue; // chỗ trống của phấn
          const ang = r1 * 6.283, rad = Math.sqrt(r2) * w / 2, sz = chalk ? 1.2 + r3 * 2.2 : 1 + r3 * 1.2;
          ctx.globalAlpha = chalk ? 0.5 + r3 * 0.35 : 0.5;
          ctx.fillRect(cx + Math.cos(ang) * rad - sz / 2, cy + Math.sin(ang) * rad - sz / 2, sz, sz);
        }
      }
      ctx.globalAlpha = 1; return;
    }
    ctx.strokeStyle = s.color; ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  }
  class Board {
    constructor(canvas) {
      this.c = canvas; this.ctx = canvas.getContext('2d');
      canvas.width = W; canvas.height = H;
      this.strokes = []; this.cur = null; this.width = 6; this.color = '#111111';
      this.penOnly = false; this.enabled = true; this.eraser = false; this.fillMode = false; this.redraw();
      const pos = e => { const r = canvas.getBoundingClientRect();
        return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height, e.pressure || 0.5]; };
      canvas.addEventListener('pointerdown', e => {
        if (e.pointerType === 'pen' && this.onpen) this.onpen();
        if (!this.enabled || (this.penOnly && e.pointerType === 'touch')) return;
        e.preventDefault();
        if (this.fillMode) { // thùng sơn: tô kín vùng được bao quanh
          const [x, y] = pos(e); const f = { fill: true, color: this.color, x: Math.round(x), y: Math.round(y) };
          if (this.floodFill(f)) { this.strokes.push(f); this.onchange && this.onchange(); }
          return;
        }
        canvas.setPointerCapture(e.pointerId);
        this.cur = { color: this.eraser ? '#ffffff' : this.color, width: this.eraser ? Math.max(30, this.width * 4) : this.width, pts: [pos(e)], id: e.pointerId };
        if (this.brush && !this.eraser) this.cur.brush = this.brush;
        this.strokes.push(this.cur); this.drawLast();
      });
      canvas.addEventListener('pointermove', e => {
        if (!this.cur || e.pointerId !== this.cur.id) return; e.preventDefault();
        const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
        for (const ev of evs) this.cur.pts.push(pos(ev)); this.drawLast();
      });
      const end = e => { if (this.cur && e.pointerId === this.cur.id) { this.cur = null; this.onchange && this.onchange(); } };
      canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
      ['touchstart', 'touchmove'].forEach(t => canvas.addEventListener(t, e => e.preventDefault(), { passive: false }));
    }
    floodFill(f) {
      const x0 = Math.max(0, Math.min(W - 1, f.x)), y0 = Math.max(0, Math.min(H - 1, f.y));
      const img = this.ctx.getImageData(0, 0, W, H), d = img.data;
      const hex = f.color.replace('#', ''), fr = parseInt(hex.slice(0, 2), 16), fg = parseInt(hex.slice(2, 4), 16), fb = parseInt(hex.slice(4, 6), 16);
      const i0 = (y0 * W + x0) * 4, tr = d[i0], tg = d[i0 + 1], tb = d[i0 + 2];
      if (Math.abs(tr - fr) + Math.abs(tg - fg) + Math.abs(tb - fb) < 10) return false; // đã cùng màu
      const TOL = 120; // chấp nhận viền mờ (anti-alias) của nét vẽ
      const same = i => Math.abs(d[i] - tr) + Math.abs(d[i + 1] - tg) + Math.abs(d[i + 2] - tb) <= TOL;
      const seen = new Uint8Array(W * H), stack = [x0, y0], filled = [];
      while (stack.length) {
        const y = stack.pop(); let x = stack.pop();
        while (x >= 0 && !seen[y * W + x] && same((y * W + x) * 4)) x--;
        x++; let up = false, dn = false;
        while (x < W && !seen[y * W + x] && same((y * W + x) * 4)) {
          const k = y * W + x; seen[k] = 1; filled.push(k);
          if (y > 0) { const u = k - W; if (!seen[u] && same(u * 4)) { if (!up) { stack.push(x, y - 1); up = true; } } else up = false; }
          if (y < H - 1) { const v = k + W; if (!seen[v] && same(v * 4)) { if (!dn) { stack.push(x, y + 1); dn = true; } } else dn = false; }
          x++;
        }
      }
      for (const k of filled) { const i = k * 4; d[i] = fr; d[i + 1] = fg; d[i + 2] = fb; d[i + 3] = 255; }
      this.ctx.putImageData(img, 0, 0); return true;
    }
    seg(s, from) {
      if (s.fill) { this.floodFill(s); return; }
      const ctx = this.ctx, p = s.pts; ctx.strokeStyle = s.color; ctx.fillStyle = s.color; ctx.lineCap = ctx.lineJoin = 'round';
      if (from === 0) { // chấm đầu nét (vẽ cả khi vẽ dần lẫn khi vẽ lại, để hai cách ra giống hệt nhau)
        if (s.brush) segment(ctx, { ...s, pts: [p[0], p[0]] }, 1);
        else { ctx.beginPath(); ctx.arc(p[0][0], p[0][1], s.width / 2, 0, 7); ctx.fill(); } }
      for (let i = Math.max(1, from); i < p.length; i++) segment(ctx, s, i);
      s.drawn = p.length - 1;
    }
    // vẽ dần: chỉ vẽ các đoạn mới (mỗi đoạn đúng một lần, kể cả khi trình duyệt gộp nhiều điểm)
    drawLast() { const s = this.strokes[this.strokes.length - 1]; if (!s || s.fill) return; this.seg(s, s.drawn == null ? 0 : s.drawn + 1); }
    redraw() { const ctx = this.ctx; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); for (const s of this.strokes) this.seg(s, 0); }
    undo() { this.strokes.pop(); this.redraw(); this.onchange && this.onchange(); }
    clear() { this.strokes = []; this.redraw(); this.onchange && this.onchange(); }
    serialize() { return JSON.stringify(this.strokes.map(s => s.fill ? s : ({ color: s.color, width: s.width, ...(s.brush ? { brush: s.brush } : {}), pts: s.pts.map(p => [Math.round(p[0]), Math.round(p[1]), Math.round((p[2] || 0) * 100) / 100]) }))); }
    load(json) { try { this.strokes = JSON.parse(json) || []; } catch (e) { this.strokes = []; } this.redraw(); }
    isEmpty() { return this.strokes.length === 0; }
    exportImage() { // ảnh nhỏ gọn để gửi qua mạng
      // WebP nhỏ hơn ~40% nhưng Safari/iPad chưa nén được WebP, khi đó dùng JPEG chất lượng 0.65
      const o = document.createElement('canvas'); o.width = 800; o.height = 600; const x = o.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, 800, 600); x.drawImage(this.c, 0, 0, 800, 600);
      const w = o.toDataURL('image/webp', 0.7);
      return w.startsWith('data:image/webp') ? w : o.toDataURL('image/jpeg', 0.65);
    }
  }
  // Ô xem trước của cọ: vẽ một nét lượn đúng loại cọ và màu lên canvas nhỏ (k = tỉ lệ độ dày)
  Board.preview = (canvas, brush, width, color, k) => {
    const ctx = canvas.getContext('2d'), cw = canvas.width, ch = canvas.height; ctx.clearRect(0, 0, cw, ch);
    const pts = []; for (let t = 0; t <= 1.0001; t += 0.02) pts.push([cw * (0.14 + 0.72 * t), ch * (0.5 - 0.28 * Math.sin(t * 6.283)), 0]);
    const s = { brush, color, width: width * k, pts }; ctx.lineCap = ctx.lineJoin = 'round';
    for (let i = 1; i < pts.length; i++) segment(ctx, s, i);
  };
  window.Board = Board;
})();
