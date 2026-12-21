/* Pháo hoa bằng canvas, bắn bên trong một khung (element). */
(function () {
  const COLORS = ['#ffc83d', '#ff4d6d', '#22c55e', '#39b8ff', '#b05cff', '#ffffff', '#ff7a1a'];
  function start(box: any, ms = 7000) {
    stop(box);
    const c = document.createElement('canvas');
    c.className = 'fwCanvas';
    box.appendChild(c);
    const ctx = c.getContext('2d');
    let W: any, H: any;
    const dpr = window.devicePixelRatio || 1;
    const size = () => {
      W = box.clientWidth;
      H = box.clientHeight;
      c.width = W * dpr;
      c.height = H * dpr;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const rockets: any = [],
      sparks: any = [];
    let last = 0,
      t0 = performance.now(),
      nextLaunch = 0;
    function launch() {
      rockets.push({
        x: W * (0.15 + Math.random() * 0.7),
        y: H,
        vy: -(H * 0.9 + Math.random() * H * 0.4),
        ty: H * (0.15 + Math.random() * 0.35),
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      });
    }
    function burst(r: any) {
      const n = 50 + Math.floor(Math.random() * 30),
        sp = 80 + Math.random() * 120;
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n,
          v = sp * (0.6 + Math.random() * 0.5);
        sparks.push({
          x: r.x,
          y: r.y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: 1,
          color: Math.random() < 0.7 ? r.color : '#fff',
        });
      }
    }
    function frame(now: any) {
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      const alive = now - t0 < ms;
      if (alive && now > nextLaunch) {
        launch();
        nextLaunch = now + 250 + Math.random() * 450;
      }
      ctx!.clearRect(0, 0, W, H);
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r: any = rockets[i];
        r.y += r.vy * dt;
        ctx!.fillStyle = r.color;
        ctx!.beginPath();
        ctx!.arc(r.x, r.y, 3, 0, 7);
        ctx!.fill();
        if (r.y <= r.ty) {
          burst(r);
          rockets.splice(i, 1);
        }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p: any = sparks[i];
        p.vy += 120 * dt;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt * 0.8;
        if (p.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx!.globalAlpha = p.life;
        ctx!.fillStyle = p.color;
        ctx!.shadowColor = p.color;
        ctx!.shadowBlur = 8;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, 3.5, 0, 7);
        ctx!.fill();
        ctx!.globalAlpha = 1;
      }
      if (alive || rockets.length || sparks.length) box._fw = requestAnimationFrame(frame);
      else c.remove();
    }
    box._fw = requestAnimationFrame(frame);
  }
  function stop(box: any) {
    if (box._fw) cancelAnimationFrame(box._fw);
    box.querySelectorAll('.fwCanvas').forEach((c: any) => c.remove());
  }
  window.Fireworks = { start, stop };
})();
