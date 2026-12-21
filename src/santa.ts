/* Bộ hình ông già Noel đơn giản, vẽ bằng SVG (hình gốc tự tạo).
   Mỗi tư thế = góc tay, góc chân + món đồ cầm trên tay. */
(function () {
  const OUT = '#2b2b2b',
    RED = '#d62828',
    WHITE = '#ffffff',
    SKIN = '#f6c7a1',
    BLACK = '#2b2b2b',
    GOLD = '#f4b400',
    GREEN = '#2e9d4a',
    BROWN = '#a0662b';
  const L1 = 55,
    L2 = 50; // cánh tay trên / cẳng tay
  const LEG1 = 50,
    LEG2 = 48;
  const rad = (d: any) => (d * Math.PI) / 180;
  const pt = (p: any, a: any, l: any) => [p[0] + l * Math.cos(rad(a)), p[1] + l * Math.sin(rad(a))];
  const f = (n: any) => n.toFixed(1);

  function limb(start: any, a1: any, a2: any, len1: any, len2: any, color: any, w: any) {
    const e = pt(start, a1, len1),
      h = pt(e, a2, len2);
    const d = `M${f(start[0])},${f(start[1])} L${f(e[0])},${f(e[1])} L${f(h[0])},${f(h[1])}`;
    return {
      svg:
        `<path d="${d}" fill="none" stroke="${OUT}" stroke-width="${w + 8}" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`,
      end: h,
      elbow: e,
    };
  }
  const mitten = (h: any) =>
    `<circle cx="${f(h[0])}" cy="${f(h[1])}" r="15" fill="${BLACK}" stroke="${OUT}" stroke-width="4"/>`;
  const cuff = (e: any, h: any) => {
    const c = [e[0] + (h[0] - e[0]) * 0.8, e[1] + (h[1] - e[1]) * 0.8];
    return `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="16" fill="${WHITE}" stroke="${OUT}" stroke-width="4"/>`;
  };

  const ITEMS: any = {
    gift: ([
      x,
      y,
    ]: any) => `<g><rect x="${x - 38}" y="${y - 10}" width="76" height="62" rx="4" fill="${GREEN}" stroke="${OUT}" stroke-width="4"/>
      <rect x="${x - 7}" y="${y - 10}" width="14" height="62" fill="${GOLD}" stroke="${OUT}" stroke-width="3"/>
      <path d="M${x},${y - 10} q-26,-28 -30,-4 q4,10 30,4 q26,-28 30,-4 q-4,10 -30,4" fill="${GOLD}" stroke="${OUT}" stroke-width="3"/></g>`,
    star: ([x, y]: any) => {
      const c = [x, y - 48],
        pts = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 18 : 42,
          a = -90 + i * 36;
        pts.push(pt(c, a, r).map(f).join(','));
      }
      return `<line x1="${x}" y1="${y}" x2="${x}" y2="${y - 20}" stroke="${OUT}" stroke-width="6"/><polygon points="${pts.join(' ')}" fill="${GOLD}" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/>`;
    },
    cane: ([x, y]: any) => {
      const d = `M${x},${y + 150} L${x},${y - 30} q0,-34 -28,-34 q-26,0 -26,26`;
      return `<path d="${d}" fill="none" stroke="${OUT}" stroke-width="20" stroke-linecap="round"/>
        <path d="${d}" fill="none" stroke="${WHITE}" stroke-width="12" stroke-linecap="round"/>
        <path d="${d}" fill="none" stroke="${RED}" stroke-width="12" stroke-dasharray="12 12"/>`;
    },
    bell: ([x, y]: any) => `<g><line x1="${x}" y1="${y}" x2="${x}" y2="${y + 14}" stroke="${OUT}" stroke-width="4"/>
      <path d="M${x - 30},${y + 64} q4,-50 30,-50 q26,0 30,50 z" fill="${GOLD}" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="${x}" cy="${y + 70}" r="8" fill="${GOLD}" stroke="${OUT}" stroke-width="4"/>
      <path d="M${x - 14},${y + 6} q14,-14 28,0" fill="none" stroke="${RED}" stroke-width="8" stroke-linecap="round"/></g>`,
    balloon: ([x, y]: any) => `<g><path d="M${x},${y} q-14,-50 10,-100" fill="none" stroke="${OUT}" stroke-width="3"/>
      <ellipse cx="${x + 14}" cy="${y - 150}" rx="40" ry="50" fill="${RED}" stroke="${OUT}" stroke-width="4"/>
      <path d="M${x + 6},${y - 100} l8,8 l8,-8 z" fill="${RED}" stroke="${OUT}" stroke-width="3"/>
      <ellipse cx="${x}" cy="${y - 168}" rx="9" ry="15" fill="#ffffff" opacity=".6"/></g>`,
    tree: ([
      x,
      y,
    ]: any) => `<g><rect x="${x - 10}" y="${y + 50}" width="20" height="24" fill="${BROWN}" stroke="${OUT}" stroke-width="4"/>
      <polygon points="${x},${y - 90} ${x - 40},${y - 20} ${x + 40},${y - 20}" fill="${GREEN}" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="${x},${y - 50} ${x - 52},${y + 52} ${x + 52},${y + 52}" fill="${GREEN}" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="${x - 14}" cy="${y + 20}" r="6" fill="${RED}"/><circle cx="${x + 18}" cy="${y + 36}" r="6" fill="${GOLD}"/><circle cx="${x + 8}" cy="${y - 34}" r="6" fill="${RED}"/></g>`,
    cocoa: ([hx, y]: any) => {
      const x = hx - 46;
      return `<g><path d="M${x + 22},${y - 4} q26,0 26,20 q0,20 -26,20" fill="none" stroke="${OUT}" stroke-width="8"/>
      <rect x="${x - 26}" y="${y - 20}" width="50" height="60" rx="6" fill="${WHITE}" stroke="${OUT}" stroke-width="4"/>
      <rect x="${x - 26}" y="${y}" width="50" height="14" fill="${RED}"/>
      <path d="M${x - 10},${y - 28} q8,-12 0,-24 M${x + 8},${y - 28} q8,-12 0,-24" fill="none" stroke="#999" stroke-width="4" stroke-linecap="round"/></g>`;
    },
    sack: () => `<g><path d="M262,190 q80,-50 105,25 q22,90 -34,105 q-50,8 -58,-50 z" fill="${BROWN}" stroke="${OUT}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M272,198 q10,-8 20,-2" fill="none" stroke="${OUT}" stroke-width="4"/></g>`,
    brush: ([
      x,
      y,
    ]: any) => `<g transform="rotate(35 ${x} ${y})"><rect x="${x - 6}" y="${y - 70}" width="12" height="100" rx="6" fill="${BROWN}" stroke="${OUT}" stroke-width="4"/>
      <rect x="${x - 8}" y="${y - 84}" width="16" height="18" fill="#c0c0c0" stroke="${OUT}" stroke-width="4"/>
      <path d="M${x - 9},${y - 84} q9,-40 18,0 z" fill="#2f80ff" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/></g>
      <circle cx="${x + 70}" cy="${y - 80}" r="9" fill="#2f80ff"/><circle cx="${x + 86}" cy="${y - 54}" r="6" fill="#ff4d6d"/><circle cx="${x + 62}" cy="${y - 108}" r="5" fill="${GOLD}"/>`,
    palette: ([
      x,
      y,
    ]: any) => `<g><path d="M${x - 70},${y - 10} q-10,-50 50,-52 q60,0 62,40 q0,26 -26,22 q-18,-2 -16,14 q2,22 -30,22 q-50,0 -40,-46 z" fill="#f3d9a4" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="${x - 40}" cy="${y - 38}" r="9" fill="#ff4d6d" stroke="${OUT}" stroke-width="2"/><circle cx="${x - 12}" cy="${y - 46}" r="9" fill="${GOLD}" stroke="${OUT}" stroke-width="2"/>
      <circle cx="${x + 16}" cy="${y - 38}" r="9" fill="#22c55e" stroke="${OUT}" stroke-width="2"/><circle cx="${x - 48}" cy="${y - 12}" r="9" fill="#2f80ff" stroke="${OUT}" stroke-width="2"/>
      <circle cx="${x - 28}" cy="${y + 12}" r="9" fill="#b05cff" stroke="${OUT}" stroke-width="2"/></g>`,
    none: () => '',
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

  const LEGS: any = {
    stand: { L: [100, 95], R: [80, 85] },
    walk: { L: [115, 80], R: [70, 100] },
    oneleg: { L: [95, 90], R: [20, 110] },
    jump: { L: [140, 60], R: [40, 120] },
  };

  const LOGO = { L: [140, 100], R: [-15, -55], legs: 'walk', itemL: 'palette', itemR: 'brush' };
  function draw(p: any) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 500 580" class="santa-svg">${inner(p)}</svg>`;
  }
  function inner(p: any) {
    const shL = [150, 235],
      shR = [250, 235];
    let s = '';
    if (p.itemBack) s += ITEMS[p.itemBack]();
    // chân
    const lg = LEGS[p.legs];
    for (const [hip, ang] of [
      [[175, 360], lg.L],
      [[225, 360], lg.R],
    ]) {
      const l = limb(hip, ang[0], ang[1], LEG1, LEG2, RED, 32);
      s +=
        l.svg +
        `<ellipse cx="${f(l.end[0])}" cy="${f(l.end[1] + 6)}" rx="24" ry="14" fill="${BLACK}" stroke="${OUT}" stroke-width="4"/>`;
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
    if (p.itemTop)
      s += ITEMS[p.itemTop]([Math.round((aL.end[0] + aR.end[0]) / 2), Math.round(Math.min(aL.end[1], aR.end[1]))]);
    if (p.itemMid)
      s += ITEMS[p.itemMid]([Math.round((aL.end[0] + aR.end[0]) / 2), Math.round((aL.end[1] + aR.end[1]) / 2)]);
    s += mitten(aL.end) + mitten(aR.end);
    return s;
  }

  /* ---------- Nhóm Medium: ông già Noel + cảnh nền (khung 800x600) ---------- */
  const SKY = '#bfe6ff',
    NIGHT = '#24346b',
    SNOW = '#ffffff',
    BRICK = '#c0583a',
    WOOD = '#8a5a2b';
  const santaAt = (p: any, cx: any, ground: any, sc: any) =>
    `<g transform="translate(${f(cx - 200 * sc)},${f(ground - 480 * sc)}) scale(${sc})">${inner(p)}</g>`;
  const snowGround = (y = 500) =>
    `<path d="M0,${y} q200,-30 400,0 t400,0 V600 H0 z" fill="${SNOW}" stroke="${OUT}" stroke-width="4"/>`;
  const stars = (pts: any) =>
    pts.map(([x, y, r]: any) => `<circle cx="${x}" cy="${y}" r="${r || 4}" fill="#fff6c8"/>`).join('');
  const flakes = (pts: any) =>
    pts
      .map(([x, y]: any) => `<circle cx="${x}" cy="${y}" r="6" fill="${SNOW}" stroke="#9ab" stroke-width="1.5"/>`)
      .join('');
  const pine = (
    x: any,
    y: any,
    h: any,
  ) => `<rect x="${x - 6}" y="${y - 14}" width="12" height="16" fill="${WOOD}" stroke="${OUT}" stroke-width="3"/>
    <polygon points="${x},${y - h} ${x - h * 0.4},${y - 12} ${x + h * 0.4},${y - 12}" fill="${GREEN}" stroke="${OUT}" stroke-width="3" stroke-linejoin="round"/>`;
  const SCENES: any = {
    roof: () => `<rect width="800" height="600" fill="${NIGHT}"/>${stars([
      [60, 60],
      [180, 120, 3],
      [300, 50],
      [420, 110, 3],
      [520, 40],
      [760, 200, 3],
      [90, 250, 3],
    ])}
      <circle cx="690" cy="90" r="44" fill="#fff6c8" stroke="${OUT}" stroke-width="4"/>
      <rect x="560" y="200" width="90" height="190" fill="${BRICK}" stroke="${OUT}" stroke-width="4"/>
      <path d="M560,240 H650 M560,280 H650 M560,320 H650 M590,200 V240 M620,240 V280 M590,280 V320" stroke="${OUT}" stroke-width="2.5"/>
      <rect x="548" y="186" width="114" height="24" rx="4" fill="${BRICK}" stroke="${OUT}" stroke-width="4"/>
      <circle cx="600" cy="160" r="18" fill="#ddd" stroke="#999" stroke-width="3"/><circle cx="625" cy="122" r="24" fill="#ddd" stroke="#999" stroke-width="3"/><circle cx="598" cy="80" r="16" fill="#ddd" stroke="#999" stroke-width="3"/>
      <polygon points="0,430 800,330 800,600 0,600" fill="#9c3d2a" stroke="${OUT}" stroke-width="4"/>
      <path d="M0,480 L800,380 M0,530 L800,430 M0,580 L800,480" stroke="#6e2a1c" stroke-width="4"/>
      <path d="M0,430 L800,330" stroke="${SNOW}" stroke-width="14" stroke-linecap="round"/>`,
    fireplace:
      () => `<rect width="800" height="600" fill="#f3e3c3"/><path d="M80,0 V500 M200,0 V500 M320,0 V500 M440,0 V500" stroke="#ead3a8" stroke-width="18"/>
      <rect y="500" width="800" height="100" fill="${WOOD}" stroke="${OUT}" stroke-width="4"/>
      <rect x="470" y="235" width="290" height="265" fill="${BRICK}" stroke="${OUT}" stroke-width="4"/>
      <path d="M470,290 H760 M470,345 H760 M470,400 H760 M470,455 H760" stroke="${OUT}" stroke-width="2.5"/>
      <rect x="450" y="212" width="330" height="28" rx="4" fill="#6b3f1f" stroke="${OUT}" stroke-width="4"/>
      <path d="M530,500 V360 q85,-60 170,0 V500 z" fill="${BLACK}" stroke="${OUT}" stroke-width="4"/>
      <rect x="560" y="470" width="110" height="18" rx="8" fill="${WOOD}" stroke="${OUT}" stroke-width="3"/>
      <path d="M570,472 q-6,-50 22,-80 q-2,30 18,40 q4,-40 28,-60 q4,50 26,60 q10,-20 16,-36 q14,40 -6,76 z" fill="#ff8c1a" stroke="${OUT}" stroke-width="3"/>
      <path d="M592,472 q0,-30 16,-44 q6,24 18,26 q8,-14 12,-22 q10,24 -4,40 z" fill="${GOLD}"/>
      <path d="M510,240 v46 q0,22 -24,22 q-14,0 -14,-14 q0,-12 18,-14 v-40 z" fill="${RED}" stroke="${OUT}" stroke-width="3"/><rect x="488" y="238" width="28" height="12" fill="${SNOW}" stroke="${OUT}" stroke-width="3"/>
      <path d="M730,240 v46 q0,22 -24,22 q-14,0 -14,-14 q0,-12 18,-14 v-40 z" fill="${GREEN}" stroke="${OUT}" stroke-width="3"/><rect x="708" y="238" width="28" height="12" fill="${SNOW}" stroke="${OUT}" stroke-width="3"/>`,
    snowman: () => `<rect width="800" height="600" fill="${SKY}"/>${flakes([
      [60, 80],
      [160, 200],
      [300, 60],
      [430, 150],
      [720, 70],
      [520, 40],
      [760, 260],
      [40, 330],
    ])}${snowGround(500)}
      <path d="M520,330 L440,270 M455,282 L440,250 M660,330 L740,260 M725,272 L750,245" stroke="${WOOD}" stroke-width="8" stroke-linecap="round"/>
      <circle cx="590" cy="460" r="90" fill="${SNOW}" stroke="${OUT}" stroke-width="4"/><circle cx="590" cy="320" r="66" fill="${SNOW}" stroke="${OUT}" stroke-width="4"/><circle cx="590" cy="212" r="48" fill="${SNOW}" stroke="${OUT}" stroke-width="4"/>
      <circle cx="590" cy="300" r="7" fill="${BLACK}"/><circle cx="590" cy="335" r="7" fill="${BLACK}"/><circle cx="590" cy="440" r="8" fill="${BLACK}"/><circle cx="590" cy="480" r="8" fill="${BLACK}"/>
      <circle cx="574" cy="200" r="6" fill="${BLACK}"/><circle cx="606" cy="200" r="6" fill="${BLACK}"/><polygon points="590,214 590,230 640,222" fill="#ff8c1a" stroke="${OUT}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M548,258 q42,22 84,0 l4,16 q-46,24 -92,0 z" fill="${RED}" stroke="${OUT}" stroke-width="3"/><rect x="606" y="268" width="18" height="50" fill="${RED}" stroke="${OUT}" stroke-width="3"/>
      <rect x="548" y="160" width="84" height="12" fill="${BLACK}"/><rect x="560" y="108" width="60" height="56" fill="${BLACK}"/>`,
    mountain: () => `<rect width="800" height="600" fill="${SKY}"/>
      <circle cx="110" cy="100" r="46" fill="${GOLD}" stroke="${OUT}" stroke-width="4"/>
      <path d="M110,30 V10 M110,170 V190 M40,100 H20 M180,100 H200 M60,50 L45,35 M160,150 L175,165 M160,50 L175,35 M60,150 L45,165" stroke="${GOLD}" stroke-width="6" stroke-linecap="round"/>
      <polygon points="-40,520 170,230 380,520" fill="#94a7cc" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="420,520 640,210 860,520" fill="#94a7cc" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="150,520 400,120 650,520" fill="#7b8fb8" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="400,120 350,200 375,190 400,215 425,190 450,200" fill="${SNOW}" stroke="${OUT}" stroke-width="3" stroke-linejoin="round"/>
      <polygon points="640,210 600,266 620,258 640,276 660,258 680,266" fill="${SNOW}" stroke="${OUT}" stroke-width="3" stroke-linejoin="round"/>
      <polygon points="170,230 132,282 152,274 170,292 188,274 208,282" fill="${SNOW}" stroke="${OUT}" stroke-width="3" stroke-linejoin="round"/>
      ${snowGround(510)}${pine(70, 560, 110)}${pine(730, 560, 120)}`,
    bigtree:
      () => `<rect width="800" height="600" fill="#ffe9d6"/><rect y="500" width="800" height="100" fill="${WOOD}" stroke="${OUT}" stroke-width="4"/>
      <rect x="580" y="440" width="40" height="64" fill="#6b3f1f" stroke="${OUT}" stroke-width="4"/>
      <polygon points="600,250 460,460 740,460" fill="${GREEN}" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="600,170 490,340 710,340" fill="${GREEN}" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="600,100 520,230 680,230" fill="${GREEN}" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M540,210 q60,30 120,0 M512,320 q90,36 176,0 M486,440 q114,40 228,0" fill="none" stroke="${GOLD}" stroke-width="6"/>
      ${[
        [570, 180, RED],
        [630, 260, '#2f80ff'],
        [540, 290, GOLD],
        [660, 320, RED],
        [520, 410, '#b05cff'],
        [600, 390, GOLD],
        [690, 420, '#2f80ff'],
      ]
        .map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="12" fill="${c}" stroke="${OUT}" stroke-width="3"/>`)
        .join('')}
      <rect x="470" y="470" width="70" height="56" fill="${RED}" stroke="${OUT}" stroke-width="4"/><rect x="498" y="470" width="14" height="56" fill="${GOLD}"/>
      <rect x="660" y="480" width="90" height="46" fill="#2f80ff" stroke="${OUT}" stroke-width="4"/><rect x="698" y="480" width="14" height="46" fill="${GOLD}"/>`,
    sleigh: () => `<rect width="800" height="600" fill="${SKY}"/>${flakes([
      [80, 60],
      [250, 110],
      [400, 50],
      [560, 120],
      [740, 60],
      [680, 220],
    ])}
      <path d="M0,360 q150,-80 300,-20 q160,60 280,-30 q120,-70 220,-10 V600 H0 z" fill="#e8f4ff" stroke="${OUT}" stroke-width="3"/>${snowGround(500)}
      <path d="M440,510 H760 q30,0 30,-30" fill="none" stroke="${GOLD}" stroke-width="10" stroke-linecap="round"/>
      <path d="M470,510 V480 M720,510 V480" stroke="${GOLD}" stroke-width="8"/>
      <path d="M450,480 V360 q0,-20 20,-20 h40 v60 h200 q50,0 60,-60 l20,0 q0,120 -80,120 z" fill="${RED}" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M470,460 h250" stroke="${GOLD}" stroke-width="6"/>
      <path d="M520,400 q-10,-90 60,-100 q80,-6 90,100 z" fill="${BROWN}" stroke="${OUT}" stroke-width="4"/>
      <rect x="600" y="290" width="44" height="40" fill="${GREEN}" stroke="${OUT}" stroke-width="3"/><rect x="540" y="304" width="40" height="34" fill="#2f80ff" stroke="${OUT}" stroke-width="3"/>`,
    house: () => `<rect width="800" height="600" fill="#5b4b9a"/>${stars([
      [60, 50],
      [200, 90, 3],
      [330, 40],
      [470, 80, 3],
      [760, 40],
    ])}${snowGround(510)}
      <rect x="430" y="260" width="320" height="260" fill="#e8c07a" stroke="${OUT}" stroke-width="4"/>
      <polygon points="400,270 590,110 780,270" fill="${RED}" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M404,266 L590,114 L776,266" fill="none" stroke="${SNOW}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="470" y="320" width="90" height="80" fill="${GOLD}" stroke="${OUT}" stroke-width="4"/><path d="M515,320 V400 M470,360 H560" stroke="${OUT}" stroke-width="4"/>
      <rect x="610" y="340" width="90" height="180" rx="8" fill="${WOOD}" stroke="${OUT}" stroke-width="4"/><circle cx="685" cy="430" r="6" fill="${GOLD}" stroke="${OUT}" stroke-width="2"/>
      <circle cx="655" cy="385" r="28" fill="none" stroke="${GREEN}" stroke-width="14"/><circle cx="655" cy="385" r="35" fill="none" stroke="${OUT}" stroke-width="2"/><circle cx="655" cy="385" r="21" fill="none" stroke="${OUT}" stroke-width="2"/>
      <path d="M643,360 l12,8 l12,-8 l-4,14 h-16 z" fill="${RED}" stroke="${OUT}" stroke-width="2"/>`,
    lamp: () => `<rect width="800" height="600" fill="${NIGHT}"/>${stars([
      [50, 60],
      [170, 140, 3],
      [300, 40],
      [420, 100, 3],
      [560, 50],
      [740, 110, 3],
    ])}${snowGround(500)}
      <circle cx="620" cy="140" r="70" fill="#fff6c8" opacity=".35"/>
      <rect x="610" y="150" width="20" height="360" fill="${BLACK}" stroke="${OUT}" stroke-width="3"/><rect x="590" y="500" width="60" height="16" rx="4" fill="${BLACK}"/>
      <polygon points="590,110 650,110 640,160 600,160" fill="${GOLD}" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/><polygon points="582,110 620,80 658,110" fill="${BLACK}"/>
      ${pine(740, 540, 150)}`,
  };
  const MEDIUM = [
    { scene: 'roof', cx: 260, ground: 399, sc: 0.72, p: POSES[3] },
    { scene: 'fireplace', cx: 230, ground: 560, sc: 0.78, p: POSES[7] },
    { scene: 'snowman', cx: 230, ground: 545, sc: 0.75, p: { L: [-130, -100], R: [-5, -15], legs: 'stand' } },
    { scene: 'mountain', cx: 330, ground: 560, sc: 0.7, p: POSES[2] },
    { scene: 'bigtree', cx: 250, ground: 560, sc: 0.78, p: POSES[1] },
    {
      scene: 'sleigh',
      cx: 230,
      ground: 545,
      sc: 0.75,
      p: { L: [150, 100], R: [-50, -90], legs: 'stand', itemR: 'bell' },
    },
    { scene: 'house', cx: 240, ground: 555, sc: 0.75, p: POSES[0] },
    { scene: 'lamp', cx: 320, ground: 540, sc: 0.72, p: POSES[5] },
  ];
  const drawMedium = (m: any) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" class="santa-svg scene">${SCENES[m.scene]()}${santaAt(m.p, m.cx, m.ground, m.sc)}</svg>`;
  const ALL = [...POSES.map((p) => () => draw(p)), ...MEDIUM.map((m) => () => drawMedium(m))];
  function render(i: any) {
    if (typeof i === 'string') {
      const c = CUSTOM.get(i),
        src = c ? c.src : i.startsWith('f:') ? '' : customSrc(i);
      if (c && !src && c.ref) fetchPic(c); // ảnh trên Firebase chưa tải về: tải rồi điền vào các <img data-pic>
      return `<img class="santa-svg custom-pic" alt="" draggable="false" data-pic="${escA(i)}"${src ? ` src="${escA(src)}"` : ''}>`;
    }
    return ALL[((i % ALL.length) + ALL.length) % ALL.length]();
  }

  /* ---------- Bộ "Ảnh của bạn": ảnh người dẫn trò tự thêm, nằm trong thư mục assets/custom/ ----------
     Danh sách ảnh ghi trong assets/custom/manifest.json: { "images": [ { "file": "abc.jpg", "name": "..." }, { "url": "https://...", "name": "..." } ] }
     Mã hình (pose id) của ảnh tự thêm là chuỗi "c:<tên file>" (hoặc "u:<url>"), hình có sẵn vẫn là số 0, 1, 2... */
  const CUSTOM_DIR = 'assets/custom/';
  const CUSTOM = new Map(); // id -> { id, name, src, file?, url? }
  const escA = (x: any) =>
    String(x).replace(
      /[&<>"]/g,
      (c) => (({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }) as Record<string, string>)[c],
    );
  const customId = (e: any) => (e.file ? 'c:' + e.file : 'u:' + e.url);
  const customSrc = (id: any) => (id.startsWith('u:') ? id.slice(2) : CUSTOM_DIR + encodeURIComponent(id.slice(2)));
  const customName = (e: any) =>
    e.name ||
    (e.file || e.url || '')
      .split('/')
      .pop()
      .replace(/\.[a-z0-9]+$/i, '')
      .replace(/[-_]+/g, ' ');
  let BASE: any = [],
    CLOUD: any = []; // BASE: assets/custom/manifest.json; CLOUD: ảnh lưu trên Firebase (bản online)
  function rebuild() {
    CUSTOM.clear();
    for (const e of BASE) {
      if (!e || !(e.file || e.url)) continue;
      const id = customId(e);
      CUSTOM.set(id, {
        ...e,
        id,
        name: customName(e),
        src: e.file ? CUSTOM_DIR + encodeURIComponent(e.file) + (e.v ? '?v=' + e.v : '') : e.url,
      });
    }
    // ảnh Firebase: { key, ref: 'pics/<thư viện>/<key>', name, data?, url? }; mã hình "f:<thư viện>/<key>"
    for (const e of CLOUD) {
      if (!e || !e.key || !(e.data || e.url)) continue;
      const id = 'f:' + e.ref.slice(5);
      CUSTOM.set(id, {
        id,
        name: e.name || '',
        src: e.data || e.url,
        ref: e.ref,
        cloud: true,
        url: e.data ? undefined : e.url,
      });
    }
    GROUPS[2].ids = [...CUSTOM.keys()];
  }
  function setCustom(list: any) {
    BASE = list || [];
    rebuild();
  }
  function setCloud(list: any) {
    CLOUD = list || [];
    rebuild();
  }
  // Tải ảnh Firebase cho máy khác (khán giả): js/app/loader.js gán Santa.picLoader = path => Promise<{data, url}>
  const pending = new Map();
  function fetchPic(c: any) {
    if (!api.picLoader || pending.has(c.id)) return;
    pending.set(
      c.id,
      api
        .picLoader(c.ref)
        .then((v: any) => {
          const src = v && (v.data || v.url);
          if (!src) return;
          c.src = src;
          document.querySelectorAll('img[data-pic]').forEach((im: any) => {
            if (im.dataset.pic === c.id) im.src = src;
          });
        })
        .catch(() => {})
        .finally(() => pending.delete(c.id)),
    );
  }
  // Đọc manifest khi tải trang. Không có file (404) = chưa có ảnh nào.
  async function loadCustom() {
    try {
      const r = await fetch(CUSTOM_DIR + 'manifest.json', { cache: 'no-store' });
      setCustom(r.ok ? (await r.json()).images || [] : []);
    } catch (e) {
      setCustom([]);
    }
    return CUSTOM.size;
  }
  // Máy khác (khán giả, iPad) có thể chưa biết ảnh mới: máy C gửi kèm tên + đường dẫn trong dữ liệu trò chơi
  // Ảnh Firebase gửi kèm đường dẫn "fb:pics/..." thay cho dữ liệu ảnh (để phòng chơi không bị nặng)
  function learn(list: any) {
    for (const c of list || [])
      if (c && c.id && c.src && !CUSTOM.has(c.id)) {
        const fb = c.src.startsWith('fb:'),
          e = { id: c.id, name: c.name || '', src: fb ? '' : c.src, ref: fb ? c.src.slice(3) : undefined };
        CUSTOM.set(c.id, e);
        if (fb) fetchPic(e);
      }
  }
  const info = (id: any) => {
    const c = CUSTOM.get(id);
    return c ? { name: c.name, src: c.ref ? 'fb:' + c.ref : c.src } : null;
  };

  const range = (a: any, b: any) => [...Array(b - a).keys()].map((k) => a + k);
  const GROUPS = [
    { id: 'easy', ids: range(0, POSES.length) },
    { id: 'medium', ids: range(POSES.length, POSES.length + MEDIUM.length) },
    { id: 'custom', ids: [] },
  ];
  const ids = () => GROUPS.flatMap((g) => g.ids);
  const name = (i: any) =>
    typeof i === 'string'
      ? (CUSTOM.get(i) || {}).name || ''
      : window.I18N
        ? I18N.pose(i % ALL.length)
        : (POSES[i % ALL.length] || {}).name || '';
  const isWide = (i: any) => typeof i === 'string' || i >= POSES.length; // hình Medium và ảnh tự thêm: khung hình mẫu rộng hơn

  const api: any = (window.Santa = {
    builtinCount: ALL.length,
    groups: GROUPS,
    ids,
    name,
    render,
    isWide,
    logo: () => draw(LOGO),
    customDir: CUSTOM_DIR,
    loadCustom,
    setCustom,
    setCloud,
    learn,
    info,
    customList: () => [...CUSTOM.values()],
    picLoader: null,
  });
})();
