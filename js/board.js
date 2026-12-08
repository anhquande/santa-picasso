/* Bảng vẽ: hỗ trợ chuột, cảm ứng, bút (Apple Pencil, bút điện tử) qua Pointer Events. */
(function () {
  const W = 1200, H = 900; // độ phân giải logic của bức vẽ (4:3)
  class Board {
    constructor(canvas) {
      this.c = canvas; this.ctx = canvas.getContext('2d');
      canvas.width = W; canvas.height = H;
      this.strokes = []; this.cur = null; this.width = 6; this.color = '#111111';
      this.penOnly = false; this.enabled = true; this.eraser = false; this.redraw();
      const pos = e => { const r = canvas.getBoundingClientRect();
        return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height, e.pressure || 0.5]; };
      canvas.addEventListener('pointerdown', e => {
        if (e.pointerType === 'pen' && this.onpen) this.onpen();
        if (!this.enabled || (this.penOnly && e.pointerType === 'touch')) return;
        e.preventDefault(); canvas.setPointerCapture(e.pointerId);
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
    seg(s, from) {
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
    serialize() { return JSON.stringify(this.strokes.map(s => ({ color: s.color, width: s.width, pts: s.pts.map(p => [Math.round(p[0]), Math.round(p[1]), Math.round((p[2] || 0) * 100) / 100]) }))); }
    load(json) { try { this.strokes = JSON.parse(json) || []; } catch (e) { this.strokes = []; } this.redraw(); }
    isEmpty() { return this.strokes.length === 0; }
    exportImage() { // ảnh nhỏ gọn để gửi qua mạng
      const o = document.createElement('canvas'); o.width = 800; o.height = 600;
      o.getContext('2d').drawImage(this.c, 0, 0, 800, 600); return o.toDataURL('image/jpeg', 0.8);
    }
  }
  window.Board = Board;
})();
