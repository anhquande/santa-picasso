/* Bộ hình ông già Noel đơn giản, vẽ bằng SVG (hình gốc tự tạo).
   Mỗi tư thế = góc tay, góc chân + món đồ cầm trên tay. */
(function () {
  const OUT = '#2b2b2b', RED = '#d62828', WHITE = '#ffffff', SKIN = '#f6c7a1',
        BLACK = '#2b2b2b', GOLD = '#f4b400', GREEN = '#2e9d4a', BROWN = '#a0662b';
  const L1 = 55, L2 = 50;  // cánh tay trên / cẳng tay
  const LEG1 = 50, LEG2 = 48;
  const rad = d => d * Math.PI / 180;
  const pt = (p, a, l) => [p[0] + l * Math.cos(rad(a)), p[1] + l * Math.sin(rad(a))];
  const f = n => n.toFixed(1);

  function limb(start, a1, a2, len1, len2, color, w) {
    const e = pt(start, a1, len1), h = pt(e, a2, len2);
    const d = `M${f(start[0])},${f(start[1])} L${f(e[0])},${f(e[1])} L${f(h[0])},${f(h[1])}`;
    return {
      svg: `<path d="${d}" fill="none" stroke="${OUT}" stroke-width="${w + 8}" stroke-linecap="round" stroke-linejoin="round"/>` +
           `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`,
      end: h, elbow: e
    };
  }
  const mitten = (h) => `<circle cx="${f(h[0])}" cy="${f(h[1])}" r="15" fill="${BLACK}" stroke="${OUT}" stroke-width="4"/>`;
  const cuff = (e, h) => { const c = [e[0] + (h[0] - e[0]) * 0.8, e[1] + (h[1] - e[1]) * 0.8];
    return `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="16" fill="${WHITE}" stroke="${OUT}" stroke-width="4"/>`; };

  const ITEMS = {
    gift: ([x, y]) => `<g><rect x="${x - 38}" y="${y - 10}" width="76" height="62" rx="4" fill="${GREEN}" stroke="${OUT}" stroke-width="4"/>
      <rect x="${x - 7}" y="${y - 10}" width="14" height="62" fill="${GOLD}" stroke="${OUT}" stroke-width="3"/>
      <path d="M${x},${y - 10} q-26,-28 -30,-4 q4,10 30,4 q26,-28 30,-4 q-4,10 -30,4" fill="${GOLD}" stroke="${OUT}" stroke-width="3"/></g>`,
    star: ([x, y]) => { const c = [x, y - 48], pts = [];
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 18 : 42, a = -90 + i * 36; pts.push(pt(c, a, r).map(f).join(',')); }
      return `<line x1="${x}" y1="${y}" x2="${x}" y2="${y - 20}" stroke="${OUT}" stroke-width="6"/><polygon points="${pts.join(' ')}" fill="${GOLD}" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/>`; },
    cane: ([x, y]) => { const d = `M${x},${y + 150} L${x},${y - 30} q0,-34 -28,-34 q-26,0 -26,26`;
      return `<path d="${d}" fill="none" stroke="${OUT}" stroke-width="20" stroke-linecap="round"/>
        <path d="${d}" fill="none" stroke="${WHITE}" stroke-width="12" stroke-linecap="round"/>
        <path d="${d}" fill="none" stroke="${RED}" stroke-width="12" stroke-dasharray="12 12"/>`; },
    bell: ([x, y]) => `<g><line x1="${x}" y1="${y}" x2="${x}" y2="${y + 14}" stroke="${OUT}" stroke-width="4"/>
      <path d="M${x - 30},${y + 64} q4,-50 30,-50 q26,0 30,50 z" fill="${GOLD}" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="${x}" cy="${y + 70}" r="8" fill="${GOLD}" stroke="${OUT}" stroke-width="4"/>
      <path d="M${x - 14},${y + 6} q14,-14 28,0" fill="none" stroke="${RED}" stroke-width="8" stroke-linecap="round"/></g>`,
    balloon: ([x, y]) => `<g><path d="M${x},${y} q-14,-50 10,-100" fill="none" stroke="${OUT}" stroke-width="3"/>
      <ellipse cx="${x + 14}" cy="${y - 150}" rx="40" ry="50" fill="${RED}" stroke="${OUT}" stroke-width="4"/>
      <path d="M${x + 6},${y - 100} l8,8 l8,-8 z" fill="${RED}" stroke="${OUT}" stroke-width="3"/>
      <ellipse cx="${x}" cy="${y - 168}" rx="9" ry="15" fill="#ffffff" opacity=".6"/></g>`,
    tree: ([x, y]) => `<g><rect x="${x - 10}" y="${y + 50}" width="20" height="24" fill="${BROWN}" stroke="${OUT}" stroke-width="4"/>
      <polygon points="${x},${y - 90} ${x - 40},${y - 20} ${x + 40},${y - 20}" fill="${GREEN}" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="${x},${y - 50} ${x - 52},${y + 52} ${x + 52},${y + 52}" fill="${GREEN}" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="${x - 14}" cy="${y + 20}" r="6" fill="${RED}"/><circle cx="${x + 18}" cy="${y + 36}" r="6" fill="${GOLD}"/><circle cx="${x + 8}" cy="${y - 34}" r="6" fill="${RED}"/></g>`,
    cocoa: ([hx, y]) => { const x = hx - 46; return `<g><path d="M${x + 22},${y - 4} q26,0 26,20 q0,20 -26,20" fill="none" stroke="${OUT}" stroke-width="8"/>
      <rect x="${x - 26}" y="${y - 20}" width="50" height="60" rx="6" fill="${WHITE}" stroke="${OUT}" stroke-width="4"/>
      <rect x="${x - 26}" y="${y}" width="50" height="14" fill="${RED}"/>
      <path d="M${x - 10},${y - 28} q8,-12 0,-24 M${x + 8},${y - 28} q8,-12 0,-24" fill="none" stroke="#999" stroke-width="4" stroke-linecap="round"/></g>`; },
    sack: () => `<g><path d="M262,190 q80,-50 105,25 q22,90 -34,105 q-50,8 -58,-50 z" fill="${BROWN}" stroke="${OUT}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M272,198 q10,-8 20,-2" fill="none" stroke="${OUT}" stroke-width="4"/></g>`,
    brush: ([x, y]) => `<g transform="rotate(35 ${x} ${y})"><rect x="${x - 6}" y="${y - 70}" width="12" height="100" rx="6" fill="${BROWN}" stroke="${OUT}" stroke-width="4"/>
      <rect x="${x - 8}" y="${y - 84}" width="16" height="18" fill="#c0c0c0" stroke="${OUT}" stroke-width="4"/>
      <path d="M${x - 9},${y - 84} q9,-40 18,0 z" fill="#2f80ff" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/></g>
      <circle cx="${x + 70}" cy="${y - 80}" r="9" fill="#2f80ff"/><circle cx="${x + 86}" cy="${y - 54}" r="6" fill="#ff4d6d"/><circle cx="${x + 62}" cy="${y - 108}" r="5" fill="${GOLD}"/>`,
    palette: ([x, y]) => `<g><path d="M${x - 70},${y - 10} q-10,-50 50,-52 q60,0 62,40 q0,26 -26,22 q-18,-2 -16,14 q2,22 -30,22 q-50,0 -40,-46 z" fill="#f3d9a4" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="${x - 40}" cy="${y - 38}" r="9" fill="#ff4d6d" stroke="${OUT}" stroke-width="2"/><circle cx="${x - 12}" cy="${y - 46}" r="9" fill="${GOLD}" stroke="${OUT}" stroke-width="2"/>
      <circle cx="${x + 16}" cy="${y - 38}" r="9" fill="#22c55e" stroke="${OUT}" stroke-width="2"/><circle cx="${x - 48}" cy="${y - 12}" r="9" fill="#2f80ff" stroke="${OUT}" stroke-width="2"/>
      <circle cx="${x - 28}" cy="${y + 12}" r="9" fill="#b05cff" stroke="${OUT}" stroke-width="2"/></g>`,
    none: () => ''
  };

  // L/R = tay bên trái/phải màn hình: [góc cánh tay trên, góc cẳng tay] (độ, 0 = sang phải, 90 = xuống)
  const POSES = [
    { name: 'Vẫy tay chào, tay kia ôm hộp quà', L: [120, 60], R: [-40, -80], legs: 'stand', itemL: 'gift' },
    { name: 'Dang tay trái, tay phải giơ cao ngôi sao', L: [170, 190], R: [-30, -50], legs: 'stand', itemR: 'star' },
    { name: 'Chống gậy kẹo, tay kia xoa bụng', L: [100, 0], R: [60, 90], legs: 'stand', itemR: 'cane' },
    { name: 'Vác bao quà trên vai, tay kia vẫy', L: [-140, -100], R: [-20, -150], legs: 'walk', itemBack: 'sack' },
    { name: 'Đứng một chân, giơ cao cái chuông', L: [150, 100], R: [-50, -90], legs: 'oneleg', itemR: 'bell' },
    { name: 'Nhảy lên, cầm bóng bay', L: [-150, -110], R: [40, 10], legs: 'jump', itemL: 'balloon' },
    { name: 'Hai tay ôm cây thông nhỏ', L: [70, 0], R: [110, 180], legs: 'stand', itemMid: 'tree' },
    { name: 'Cầm cốc cacao nóng, tay kia chống hông', L: [130, 170], R: [60, 150], legs: 'stand', itemL: 'cocoa' },
  ];

  const LEGS = {
    stand:  { L: [100, 95], R: [80, 85] },
    walk:   { L: [115, 80], R: [70, 100] },
    oneleg: { L: [95, 90], R: [20, 110] },
    jump:   { L: [140, 60], R: [40, 120] },
  };

  const LOGO = { L: [140, 100], R: [-15, -55], legs: 'walk', itemL: 'palette', itemR: 'brush' };
  function render(i) { return draw(POSES[((i % POSES.length) + POSES.length) % POSES.length]); }
  function draw(p) {
    const shL = [150, 235], shR = [250, 235];
    let s = '';
    if (p.itemBack) s += ITEMS[p.itemBack]();
    // chân
    const lg = LEGS[p.legs];
    for (const [hip, ang] of [[[175, 360], lg.L], [[225, 360], lg.R]]) {
      const l = limb(hip, ang[0], ang[1], LEG1, LEG2, RED, 32);
      s += l.svg + `<ellipse cx="${f(l.end[0])}" cy="${f(l.end[1] + 6)}" rx="24" ry="14" fill="${BLACK}" stroke="${OUT}" stroke-width="4"/>`;
    }
    // thân
    s += `<ellipse cx="200" cy="300" rx="78" ry="85" fill="${RED}" stroke="${OUT}" stroke-width="5"/>
      <line x1="200" y1="225" x2="200" y2="380" stroke="${WHITE}" stroke-width="14"/>
      <rect x="123" y="300" width="154" height="22" fill="${BLACK}"/>
      <rect x="186" y="296" width="28" height="30" rx="3" fill="${GOLD}" stroke="${OUT}" stroke-width="3"/>
      <rect x="194" y="304" width="12" height="14" fill="${BLACK}"/>`;
    // đầu, râu, mũ
    s += `<circle cx="200" cy="150" r="46" fill="${SKIN}" stroke="${OUT}" stroke-width="5"/>
      <path d="M150,150 q-6,80 50,92 q56,-12 50,-92 q-20,30 -50,20 q-30,10 -50,-20 z" fill="${WHITE}" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M176,176 q24,-14 48,0" fill="none" stroke="${OUT}" stroke-width="3"/>
      <circle cx="200" cy="162" r="9" fill="#e88a8a" stroke="${OUT}" stroke-width="3"/>
      <circle cx="184" cy="146" r="5" fill="${OUT}"/><circle cx="216" cy="146" r="5" fill="${OUT}"/>
      <path d="M156,118 q30,-90 100,-60 q20,14 22,40 l-12,4 q-8,-30 -40,-30 q-30,4 -60,48 z" fill="${RED}" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/>
      <rect x="150" y="104" width="100" height="22" rx="11" fill="${WHITE}" stroke="${OUT}" stroke-width="4"/>
      <circle cx="270" cy="104" r="13" fill="${WHITE}" stroke="${OUT}" stroke-width="4"/>`;
    // tay
    const aL = limb(shL, p.L[0], p.L[1], L1, L2, RED, 26);
    const aR = limb(shR, p.R[0], p.R[1], L1, L2, RED, 26);
    s += aL.svg + aR.svg + cuff(aL.elbow, aL.end) + cuff(aR.elbow, aR.end);
    if (p.itemL) s += ITEMS[p.itemL](aL.end.map(Math.round));
    if (p.itemR) s += ITEMS[p.itemR](aR.end.map(Math.round));
    if (p.itemTop) s += ITEMS[p.itemTop]([Math.round((aL.end[0] + aR.end[0]) / 2), Math.round(Math.min(aL.end[1], aR.end[1]))]);
    if (p.itemMid) s += ITEMS[p.itemMid]([Math.round((aL.end[0] + aR.end[0]) / 2), Math.round((aL.end[1] + aR.end[1]) / 2)]);
    s += mitten(aL.end) + mitten(aR.end);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 500 580" class="santa-svg">${s}</svg>`;
  }

  window.Santa = { count: POSES.length, name: i => (window.I18N ? I18N.pose(i % POSES.length) : POSES[i % POSES.length].name), render, logo: () => draw(LOGO) };
})();
