/* Bảng vẽ: hỗ trợ chuột, cảm ứng, bút (Apple Pencil, bút điện tử) qua Pointer Events. */
(function () {
  const W = 1200, H = 900; // độ phân giải logic của bức vẽ (4:3)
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
      if (p.length === 1) { ctx.beginPath(); ctx.arc(p[0][0], p[0][1], s.width / 2, 0, 7); ctx.fill(); return; }
      for (let i = Math.max(1, from); i < p.length; i++) {
        const pr = p[i][2] ? 0.6 + p[i][2] * 0.8 : 1;
        ctx.lineWidth = s.width * pr; ctx.beginPath(); ctx.moveTo(p[i - 1][0], p[i - 1][1]); ctx.lineTo(p[i][0], p[i][1]); ctx.stroke();
      }
    }
    drawLast() { const s = this.strokes[this.strokes.length - 1]; if (!s) return; this.seg(s, s.pts.length - 2); }
    redraw() { const ctx = this.ctx; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); for (const s of this.strokes) this.seg(s, 1); }
    undo() { this.strokes.pop(); this.redraw(); this.onchange && this.onchange(); }
    clear() { this.strokes = []; this.redraw(); this.onchange && this.onchange(); }
    serialize() { return JSON.stringify(this.strokes.map(s => s.fill ? s : ({ color: s.color, width: s.width, pts: s.pts.map(p => [Math.round(p[0]), Math.round(p[1]), Math.round((p[2] || 0) * 100) / 100]) }))); }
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
  window.Board = Board;
})();
