/* Bảng vẽ: hỗ trợ chuột, cảm ứng, bút (Apple Pencil, bút điện tử) qua Pointer Events. */
(function () {
  const W = 1200,
    H = 900; // độ phân giải logic của bức vẽ (4:3)
  // Số ngẫu nhiên "cố định" theo hạt giống: vẽ lại (undo, khôi phục) ra đúng y như cũ
  const rnd = (n: any) => {
    const x = Math.sin(n * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  };
  // Vẽ một đoạn nét (từ điểm i-1 đến i) theo loại cọ: thường, bút chì (sần), phấn (hạt, đứt quãng)
  function segment(ctx: any, s: any, i: any) {
    const p = s.pts,
      a = p[i - 1],
      b = p[i],
      pr = b[2] ? 0.6 + b[2] * 0.8 : 1,
      w = s.width * pr;
    if (s.brush === 'chalk' || s.brush === 'pencil') {
      const chalk = s.brush === 'chalk',
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        dist = Math.hypot(dx, dy);
      const step = chalk ? Math.max(1.5, w * 0.22) : 1.2,
        n = Math.max(1, Math.ceil(dist / step));
      ctx.fillStyle = s.color;
      if (!chalk) {
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
      for (let k = 0; k < n; k++) {
        const t = k / n,
          cx = a[0] + dx * t,
          cy = a[1] + dy * t,
          seed = Math.round(cx) * 7.13 + Math.round(cy) * 3.71 + i * 0.37;
        const dots = chalk ? Math.ceil(w * 0.7) : 2;
        for (let j = 0; j < dots; j++) {
          const r1 = rnd(seed + j * 1.31),
            r2 = rnd(seed + j * 2.77 + 5),
            r3 = rnd(seed + j * 4.19 + 9);
          if (chalk && r3 < 0.3) continue; // chỗ trống của phấn
          const ang = r1 * 6.283,
            rad = (Math.sqrt(r2) * w) / 2,
            sz = chalk ? 1.2 + r3 * 2.2 : 1 + r3 * 1.2;
          ctx.globalAlpha = chalk ? 0.5 + r3 * 0.35 : 0.5;
          ctx.fillRect(cx + Math.cos(ang) * rad - sz / 2, cy + Math.sin(ang) * rad - sz / 2, sz, sz);
        }
      }
      ctx.globalAlpha = 1;
      return;
    }
    ctx.strokeStyle = s.color;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }

  /* ---------- Hình dán (sticker): vẽ trong khung 100x100, tô màu + viền đậm ---------- */
  const OUT = '#2a2350';
  const star = (() => {
    let d = '';
    for (let k = 0; k < 10; k++) {
      const r = k % 2 ? 19 : 46,
        a = -Math.PI / 2 + (k * Math.PI) / 5;
      d += (k ? 'L' : 'M') + (50 + r * Math.cos(a)).toFixed(1) + ' ' + (53 + r * Math.sin(a)).toFixed(1);
    }
    return d + 'Z';
  })();
  const STICKERS: any = {
    star: { fill: [star] },
    heart: {
      fill: [
        'M50 90 C22 70 5 52 5 32 C5 16 17 6 31 6 C40 6 47 11 50 19 C53 11 60 6 69 6 C83 6 95 16 95 32 C95 52 78 70 50 90 Z',
      ],
    },
    balloon: {
      line: ['M50 74 C44 82 56 88 48 98'],
      fill: [
        'M50 76 C28 76 16 56 16 38 C16 18 31 4 50 4 C69 4 84 18 84 38 C84 56 72 76 50 76 Z',
        'M44 82 L50 74 L56 82 Z',
      ],
    },
    tree: { fill: ['M43 80 H57 V96 H43 Z', 'M50 4 L84 50 H66 L90 82 H10 L34 50 H16 Z'] },
    gift: {
      fill: ['M12 40 H88 V94 H12 Z', 'M6 26 H94 V42 H6 Z'],
      line: ['M50 26 V94', 'M50 26 C40 6 22 10 30 22 C34 27 44 26 50 26 C56 26 66 27 70 22 C78 10 60 6 50 26'],
    },
    bell: {
      fill: [
        'M50 8 C30 8 22 26 22 46 C22 62 14 70 8 78 H92 C86 70 78 62 78 46 C78 26 70 8 50 8 Z',
        'M40 80 A10 10 0 0 0 60 80 Z',
      ],
      line: ['M50 2 V8'],
    },
    snow: {
      line: [
        'M50 6 V94',
        'M12 28 L88 72',
        'M12 72 L88 28',
        'M40 12 L50 22 L60 12',
        'M40 88 L50 78 L60 88',
        'M14 40 L26 34 L20 22',
        'M86 60 L74 66 L80 78',
        'M14 60 L26 66 L20 78',
        'M86 40 L74 34 L80 22',
      ],
      thick: 9,
    },
    cane: { line: ['M60 96 V34 C60 14 34 14 34 34'], thick: 18 },
    moon: { fill: ['M64 6 C38 10 20 30 20 54 C20 78 40 96 64 94 C46 86 36 70 36 50 C36 30 46 14 64 6 Z'] },
  };
  const P2: any = {};
  const path = (d: any) => P2[d] || (P2[d] = new Path2D(d));
  function drawSticker(ctx: any, s: any) {
    const def = STICKERS[s.sticker];
    if (!def) return;
    ctx.save();
    ctx.translate(s.x, s.y);
    if (s.rot) ctx.rotate(s.rot);
    ctx.translate(-s.size / 2, -s.size / 2);
    ctx.scale(s.size / 100, s.size / 100);
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const d of def.line || []) {
      ctx.strokeStyle = OUT;
      ctx.lineWidth = (def.thick || 3) + 5;
      ctx.stroke(path(d));
    }
    for (const d of def.fill || []) {
      ctx.fillStyle = s.color;
      ctx.fill(path(d));
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 4;
      ctx.stroke(path(d));
    }
    for (const d of def.line || []) {
      ctx.strokeStyle = s.sticker === 'gift' ? '#fff' : s.color;
      ctx.lineWidth = def.thick || 3;
      ctx.stroke(path(d));
    }
    if (s.sticker === 'cane') {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 6;
      ctx.setLineDash([7, 12]);
      ctx.stroke(path(def.line[0]));
      ctx.setLineDash([]);
    }
    ctx.restore();
  }
  // Canvas tạm dùng lại cho snapshot / exportImage. Trước đây mỗi lần gọi (0,7 giây một lần khi đang vẽ) tạo một canvas mới;
  // Safari trên iPad dọn canvas cũ rất chậm, bộ nhớ canvas đầy dần (giới hạn vài trăm MB) rồi getContext trả về null => bảng vẽ "đứng".
  const SCRATCH: any = {};
  const scratch = (w: any, h: any) => {
    const k = w + 'x' + h;
    let o = SCRATCH[k];
    if (!o) {
      o = SCRATCH[k] = document.createElement('canvas');
      o.width = w;
      o.height = h;
    }
    return o;
  };
  class Board {
    [key: string]: any;
    static [key: string]: any;
    constructor(canvas: any) {
      this.c = canvas;
      this.ctx = canvas.getContext('2d');
      canvas.width = W;
      canvas.height = H;
      this.strokes = [];
      this.cur = null;
      this.width = 6;
      this.color = '#111111';
      this.penOnly = false;
      this.enabled = true;
      this.eraser = false;
      this.fillMode = false;
      this.redraw();
      const pos = (e: any) => {
        const r = canvas.getBoundingClientRect();
        return [((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * H) / r.height, e.pressure || 0.5];
      };
      canvas.addEventListener('pointerdown', (e: any) => {
        if (e.pointerType === 'pen' && this.onpen) this.onpen();
        if (!this.enabled || (this.penOnly && e.pointerType === 'touch')) return;
        e.preventDefault();
        if (this.selectMode) return; // công cụ 👆: chỉ chọn hình dán, không vẽ
        if (this.fillMode) {
          // thùng sơn: tô kín vùng được bao quanh
          const [x, y] = pos(e);
          const f = { fill: true, color: this.color, x: Math.round(x), y: Math.round(y) };
          if (this.floodFill(f)) {
            this.strokes.push(f);
            this.onchange && this.onchange();
          }
          return;
        }
        canvas.setPointerCapture(e.pointerId);
        this.cur = {
          color: this.eraser ? '#ffffff' : this.color,
          width: this.eraser ? Math.max(30, this.width * 4) : this.width,
          pts: [pos(e)],
          id: e.pointerId,
        };
        if (this.brush && !this.eraser) this.cur.brush = this.brush;
        this.strokes.push(this.cur);
        this.drawLast();
      });
      canvas.addEventListener('pointermove', (e: any) => {
        if (!this.cur || e.pointerId !== this.cur.id) return;
        e.preventDefault();
        const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
        for (const ev of evs) this.cur.pts.push(pos(ev));
        this.drawLast();
      });
      const end = (e: any) => {
        if (this.cur && e.pointerId === this.cur.id) {
          this.cur = null;
          this.onchange && this.onchange();
        }
      };
      canvas.addEventListener('pointerup', end);
      canvas.addEventListener('pointercancel', end);
      ['touchstart', 'touchmove'].forEach((t) =>
        canvas.addEventListener(t, (e: any) => e.preventDefault(), { passive: false }),
      );
    }
    floodFill(f: any) {
      const x0 = Math.max(0, Math.min(W - 1, f.x)),
        y0 = Math.max(0, Math.min(H - 1, f.y));
      const img = this.ctx.getImageData(0, 0, W, H),
        d = img.data;
      const hex = f.color.replace('#', ''),
        fr = parseInt(hex.slice(0, 2), 16),
        fg = parseInt(hex.slice(2, 4), 16),
        fb = parseInt(hex.slice(4, 6), 16);
      const i0 = (y0 * W + x0) * 4,
        tr = d[i0],
        tg = d[i0 + 1],
        tb = d[i0 + 2];
      if (Math.abs(tr - fr) + Math.abs(tg - fg) + Math.abs(tb - fb) < 10) return false; // đã cùng màu
      const TOL = 120; // chấp nhận viền mờ (anti-alias) của nét vẽ
      const same = (i: any) => Math.abs(d[i] - tr) + Math.abs(d[i + 1] - tg) + Math.abs(d[i + 2] - tb) <= TOL;
      const seen = new Uint8Array(W * H),
        stack = [x0, y0],
        filled = [];
      while (stack.length) {
        const y = stack.pop()!;
        let x = stack.pop()!;
        while (x >= 0 && !seen[y * W + x] && same((y * W + x) * 4)) x--;
        x++;
        let up = false,
          dn = false;
        while (x < W && !seen[y * W + x] && same((y * W + x) * 4)) {
          const k = y * W + x;
          seen[k] = 1;
          filled.push(k);
          if (y > 0) {
            const u = k - W;
            if (!seen[u] && same(u * 4)) {
              if (!up) {
                stack.push(x!, y! - 1);
                up = true;
              }
            } else up = false;
          }
          if (y < H - 1) {
            const v = k + W;
            if (!seen[v] && same(v * 4)) {
              if (!dn) {
                stack.push(x!, y! + 1);
                dn = true;
              }
            } else dn = false;
          }
          x++;
        }
      }
      for (const k of filled) {
        const i = k * 4;
        d[i] = fr;
        d[i + 1] = fg;
        d[i + 2] = fb;
        d[i + 3] = 255;
      }
      this.ctx.putImageData(img, 0, 0);
      return true;
    }
    seg(s: any, from: any) {
      if (s.fill) {
        this.floodFill(s);
        return;
      }
      if (s.sticker) {
        drawSticker(this.ctx, s);
        return;
      }
      const ctx = this.ctx,
        p = s.pts;
      ctx.strokeStyle = s.color;
      ctx.fillStyle = s.color;
      ctx.lineCap = ctx.lineJoin = 'round';
      if (from === 0) {
        // chấm đầu nét (vẽ cả khi vẽ dần lẫn khi vẽ lại, để hai cách ra giống hệt nhau)
        if (s.brush) segment(ctx, { ...s, pts: [p[0], p[0]] }, 1);
        else {
          ctx.beginPath();
          ctx.arc(p[0][0], p[0][1], s.width / 2, 0, 7);
          ctx.fill();
        }
      }
      for (let i = Math.max(1, from); i < p.length; i++) segment(ctx, s, i);
      s.drawn = p.length - 1;
    }
    // vẽ dần: chỉ vẽ các đoạn mới (mỗi đoạn đúng một lần, kể cả khi trình duyệt gộp nhiều điểm)
    drawLast() {
      const s = this.strokes[this.strokes.length - 1];
      if (!s || s.fill || s.sticker) return;
      this.seg(s, s.drawn == null ? 0 : s.drawn + 1);
    }
    redraw() {
      const ctx = this.ctx;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, W, H);
      for (const s of this.strokes) this.seg(s, 0);
    }
    // Hình dán: thêm vào danh sách nét; khi đang chỉnh (di chuyển/đổi cỡ) chỉ vẽ lại hình trên ảnh nền đã chụp
    addSticker(kind: any, x: any, y: any, size: any, color: any) {
      this._under = this.ctx.getImageData(0, 0, W, H);
      this._after = [];
      const s = { sticker: kind, x: Math.round(x), y: Math.round(y), size: Math.round(size), color };
      this.strokes.push(s);
      drawSticker(this.ctx, s);
      return s;
    }
    moveSticker(s: any, x: any, y: any, size: any, rot: any) {
      if (rot != null) {
        const r = Math.atan2(Math.sin(rot), Math.cos(rot));
        s.rot = Math.round(r * 1000) / 1000;
      }
      s.x = Math.round(Math.max(0, Math.min(W, x)));
      s.y = Math.round(Math.max(0, Math.min(H, y)));
      s.size = Math.round(Math.max(40, Math.min(700, size)));
      this.paintSticker(s);
    }
    // Vẽ lại khi đang chỉnh: nền đã chụp (các nét nằm dưới hình) + hình + các nét nằm trên hình (giữ nguyên thứ tự lớp)
    paintSticker(s: any) {
      if (!this._under) {
        this.redraw();
        return;
      }
      this.ctx.putImageData(this._under, 0, 0);
      drawSticker(this.ctx, s);
      for (const t of this._after || []) this.seg(t, 0);
    }
    // Chạm vào hình dán đã đặt: tìm hình trên cùng tại điểm (x, y) theo đúng hình dạng (kể cả khi đã xoay)
    hitSticker(x: any, y: any) {
      const ctx = this.ctx;
      for (let i = this.strokes.length - 1; i >= 0; i--) {
        const s = this.strokes[i];
        if (!s.sticker) continue;
        const def = STICKERS[s.sticker];
        if (!def) continue;
        const r = -(s.rot || 0),
          dx = x - s.x,
          dy = y - s.y;
        const lx = ((dx * Math.cos(r) - dy * Math.sin(r)) / s.size) * 100 + 50,
          ly = ((dx * Math.sin(r) + dy * Math.cos(r)) / s.size) * 100 + 50;
        if (lx < -8 || lx > 108 || ly < -8 || ly > 108) continue;
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.lineCap = ctx.lineJoin = 'round';
        let hit = (def.fill || []).some((d: any) => ctx.isPointInPath(path(d), lx, ly));
        if (!hit) {
          ctx.lineWidth = (def.thick || 3) + 14;
          hit = [...(def.line || []), ...(def.fill || [])].some((d) => ctx.isPointInStroke(path(d), lx, ly));
        }
        ctx.restore();
        if (hit) return s;
      }
      return null;
    }
    // Chọn lại hình đã đặt để chỉnh: đưa lên trên cùng, chụp nền (không có hình này) để kéo/xoay mượt
    editSticker(s: any) {
      const i = this.strokes.indexOf(s);
      if (i < 0) return null;
      const ctx = this.ctx;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, W, H);
      for (let k = 0; k < i; k++) this.seg(this.strokes[k], 0);
      this._under = ctx.getImageData(0, 0, W, H);
      this._after = this.strokes.slice(i + 1);
      this.paintSticker(s);
      return s;
    }
    // Đổi lớp: dir = +1 lên trên, -1 xuống dưới; bỏ qua các nét không chạm vào hình để mỗi lần bấm đều thấy thay đổi
    layerSticker(s: any, dir: any) {
      const i = this.strokes.indexOf(s);
      if (i < 0) return false;
      const R = s.size * 0.72,
        near = (t: any) => {
          if (t.sticker) return Math.hypot(t.x - s.x, t.y - s.y) < R + t.size * 0.72;
          if (t.fill) return true;
          const w = (t.width || 6) / 2 + R;
          return (t.pts || []).some((p: any) => Math.abs(p[0] - s.x) < w && Math.abs(p[1] - s.y) < w);
        };
      let j = i + dir;
      while (j >= 0 && j < this.strokes.length && !near(this.strokes[j])) j += dir;
      if (j < 0 || j >= this.strokes.length) return false;
      this.strokes.splice(i, 1);
      this.strokes.splice(j, 0, s);
      this.editSticker(s);
      return true;
    }
    doneSticker() {
      this._under = null;
      this._after = null;
      this.onchange && this.onchange();
    }
    removeSticker(s: any) {
      const i = this.strokes.indexOf(s);
      if (i >= 0) this.strokes.splice(i, 1);
      this._under = null;
      this.redraw();
      this.onchange && this.onchange();
    }
    toLogical(clientX: any, clientY: any) {
      const r = this.c.getBoundingClientRect();
      return [((clientX - r.left) * W) / r.width, ((clientY - r.top) * H) / r.height, W / r.width];
    }
    toClient(x: any, y: any) {
      const r = this.c.getBoundingClientRect();
      return [r.left + (x * r.width) / W, r.top + (y * r.height) / H, r.width / W];
    }
    undo() {
      this._under = null;
      this.strokes.pop();
      this.redraw();
      this.onchange && this.onchange();
    }
    clear() {
      this._under = null;
      this.strokes = [];
      this.redraw();
      this.onchange && this.onchange();
    }
    serialize() {
      return JSON.stringify(
        this.strokes.map((s: any) =>
          s.fill || s.sticker
            ? s
            : {
                color: s.color,
                width: s.width,
                ...(s.brush ? { brush: s.brush } : {}),
                pts: s.pts.map((p: any) => [Math.round(p[0]), Math.round(p[1]), Math.round((p[2] || 0) * 100) / 100]),
              },
        ),
      );
    }
    load(json: any) {
      try {
        this.strokes = JSON.parse(json) || [];
      } catch (e) {
        this.strokes = [];
      }
      this.redraw();
    }
    isEmpty() {
      return this.strokes.length === 0;
    }
    exportImage() {
      // ảnh nhỏ gọn để gửi qua mạng
      // WebP nhỏ hơn ~40% nhưng Safari/iPad chưa nén được WebP, khi đó dùng JPEG chất lượng 0.65
      const o = scratch(800, 600),
        x = o.getContext('2d');
      x.fillStyle = '#fff';
      x.fillRect(0, 0, 800, 600);
      x.drawImage(this.c, 0, 0, 800, 600);
      const w = o.toDataURL('image/webp', 0.7);
      return w.startsWith('data:image/webp') ? w : o.toDataURL('image/jpeg', 0.65);
    }
    // Ảnh nhỏ cho máy gợi ý xem trực tiếp khi chơi online (gửi vài lần mỗi giây, nên nhẹ hơn exportImage)
    snapshot() {
      const o = scratch(480, 360),
        x = o.getContext('2d');
      x.fillStyle = '#fff';
      x.fillRect(0, 0, 480, 360);
      x.drawImage(this.c, 0, 0, 480, 360);
      return o.toDataURL('image/jpeg', 0.6);
    }
  }
  // Ô xem trước của cọ: vẽ một nét lượn đúng loại cọ và màu lên canvas nhỏ (k = tỉ lệ độ dày)
  Board.preview = (canvas: any, brush: any, width: any, color: any, k: any) => {
    const ctx = canvas.getContext('2d'),
      cw = canvas.width,
      ch = canvas.height;
    ctx.clearRect(0, 0, cw, ch);
    const pts = [];
    for (let t = 0; t <= 1.0001; t += 0.02)
      pts.push([cw * (0.14 + 0.72 * t), ch * (0.5 - 0.28 * Math.sin(t * 6.283)), 0]);
    const s = { brush, color, width: width * k, pts };
    ctx.lineCap = ctx.lineJoin = 'round';
    for (let i = 1; i < pts.length; i++) segment(ctx, s, i);
  };
  Board.STICKERS = Object.keys(STICKERS);
  Board.drawSticker = drawSticker;
  window.Board = Board;
})!!!!!!!!!!!!!!!();
