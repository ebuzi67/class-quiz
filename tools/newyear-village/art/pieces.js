// 해 뜨는 한옥마을: 종이로 오린 마을 조각들(SVG). node build_art.js 가 이 그림을 img/*.webp 로 구워요.
// 좌표는 모두 '아래 가운데 = (0,0)', 위로 갈수록 y가 작아져요. 사람 키가 205쯤이에요.
const K = {
  hanji: '#F0EBE3', cream: '#FBF4E4', ink: '#4A332A', gold: '#C2A878',
  tile: '#34343C', tileHi: '#55565F', tileLo: '#1F2027', navy: '#33435F', navyHi: '#556A8C', navyLo: '#222E44',
  wood: '#9A6440', woodHi: '#C08A5C', woodLo: '#6B4229', beam: '#7D4E33',
  stone: '#C9C2B8', stoneLo: '#A79F95', red: '#B9483A', green: '#47705A', jade: '#6FA592', pine: '#40684F', pineHi: '#5F8A68', pineLo: '#2C4B3B',
  bark: '#7A5138', barkLo: '#543423', snow: '#FBFAF6', sand: '#E5D6C1', hill: '#D9C7B2', sun: '#F3C969', lit: '#FFDf9A',
};
let uid = 0; const id = (p) => p + (++uid);
const f1 = (n) => +n.toFixed(1);
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('');
}
// 정해진 순서의 난수(다시 구워도 같은 그림)
function rng(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const ell = (x, y, a, b) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`;
const rr = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
// 종이 한 장: 아래로 지는 그림자 + 자른 선 + 빛 받는 쪽의 밝은 선
function pc(d, fill, o = {}) {
  const edge = o.edge || shade(fill, -0.32);
  const f = o.flat ? '' : ` filter="url(#${o.sh || 'ps'})"`;
  let s = `<g${f}><path d="${d}" fill="${o.grad || fill}" stroke="${edge}" stroke-width="${o.w ?? 1.6}" stroke-linejoin="round"/></g>`;
  if (o.lip !== false) { const c = id('c'); s += `<clipPath id="${c}"><path d="${d}"/></clipPath><path d="${d}" clip-path="url(#${c})" fill="none" stroke="#fff" stroke-opacity="${o.lipA ?? 0.42}" stroke-width="2.6" transform="translate(1.3 1.6)"/>`; }
  return s;
}
const clip = (d, inner) => { const c = id('k'); return `<clipPath id="${c}"><path d="${d}"/></clipPath><g clip-path="url(#${c})">${inner}</g>`; };
const at = (x, y, s, inner, ex = '') => `<g transform="translate(${x} ${y}) scale(${s}) ${ex}">${inner}</g>`;
const line = (d, c, w, ex = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${ex}/>`;

const DEFS = `
<filter id="ps" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="2.5" dy="4.5" stdDeviation="3" flood-color="#3A241A" flood-opacity=".30"/></filter>
<filter id="pl" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="4" dy="11" stdDeviation="7" flood-color="#3A241A" flood-opacity=".34"/></filter>
<filter id="pt" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="1" dy="1.8" stdDeviation="1.1" flood-color="#3A241A" flood-opacity=".32"/></filter>
<filter id="soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="print" x="0" y="0" width="100%" height="100%">
 <feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" seed="4" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .25  0 0 0 0 .16  0 0 0 0 .1  .8 .5 0 0 -.60" result="g"/>
 <feTurbulence type="fractalNoise" baseFrequency=".014 .3" numOctaves="2" seed="9" result="m"/><feColorMatrix in="m" type="matrix" values="0 0 0 0 1  0 0 0 0 .98  0 0 0 0 .94  .5 .3 0 0 -.44" result="h"/>
 <feComposite in="g" in2="SourceAlpha" operator="in" result="g2"/><feComposite in="h" in2="SourceAlpha" operator="in" result="h2"/>
 <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="g2"/><feMergeNode in="h2"/></feMerge></filter>`;

// ---------------- 기와지붕 ----------------
// W 처마 너비, H 높이, R 용마루 길이, G 꺾이는 곳 너비, tone 'tile'|'navy'
function roof(o) {
  const { W, H, R, G, rise = 34, sag = 10, n = 22, tone = 'tile', snow = 1 } = o;
  const [c, hi, lo] = tone === 'navy' ? [K.navy, K.navyHi, K.navyLo] : [K.tile, K.tileHi, K.tileLo];
  const top = (t) => [(-R / 2) + R * t, -H - 9 * Math.pow(2 * t - 1, 2)];
  const mid = (t) => [(-G / 2) + G * t, -H * 0.47 - 6 * Math.pow(2 * t - 1, 2)];
  const bot = (t) => [(-W / 2) + W * t, sag - (rise + sag) * Math.pow(Math.abs(2 * t - 1), 2.4)];
  const rib = (t) => { const a = top(t), m = mid(t), b = bot(t); const q = [2 * m[0] - (a[0] + b[0]) / 2, 2 * m[1] - (a[1] + b[1]) / 2]; return { a, b, q }; };
  const L = rib(0), Rr = rib(1);
  const N = 24; let eave = '';
  for (let i = 0; i <= N; i++) { const p = bot(i / N); eave += `L${f1(p[0])} ${f1(p[1])}`; }
  const d = `M${L.a[0]} ${L.a[1]}Q${L.q[0]} ${L.q[1]} ${L.b[0]} ${L.b[1]}${eave}Q${Rr.q[0]} ${Rr.q[1]} ${Rr.a[0]} ${Rr.a[1]}Q0 ${-H + 9} ${L.a[0]} ${L.a[1]}Z`;
  const g = id('g');
  let s = `<linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(c, .10)}"/><stop offset=".6" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, -.22)}"/></linearGradient>`;
  // 처마 밑: 서까래
  let raft = '';
  for (let i = 0; i <= n * 1.5; i++) { const t = 0.05 + 0.9 * i / (n * 1.5), p = bot(t); raft += pc(rr(f1(p[0] - 5), f1(p[1] + 1), 10, 15, 3), i % 2 ? K.woodHi : K.wood, { sh: 'pt', w: 1.2 }); }
  s += pc(`M${-W / 2 + 40} ${-rise + 16}Q0 ${sag * 2 + 10} ${W / 2 - 40} ${-rise + 16}L${W / 2 - 80} 26H${-W / 2 + 80}Z`, K.woodLo, { lip: false }) + raft;
  s += pc(d, c, { sh: 'pl', grad: `url(#${g})`, edge: lo, w: 2.2 });
  // 기왓골
  let ribs = '';
  for (let i = 0; i <= n; i++) {
    const r = rib(i / n), p = `M${f1(r.a[0])} ${f1(r.a[1])}Q${f1(r.q[0])} ${f1(r.q[1])} ${f1(r.b[0])} ${f1(r.b[1])}`;
    ribs += line(p, lo, 13) + line(p, hi, 9) + line(p, shade(hi, .26), 2.6, 'transform="translate(-2 0)" opacity=".9"');
    // 기와 마디
    for (let k = 1; k < 6; k++) { const u = (k + (i % 2) * .5) / 6.5, x = (1 - u) ** 2 * r.a[0] + 2 * u * (1 - u) * r.q[0] + u * u * r.b[0], y = (1 - u) ** 2 * r.a[1] + 2 * u * (1 - u) * r.q[1] + u * u * r.b[1]; ribs += `<path d="M${f1(x - 4.4)} ${f1(y)}q4.4 3.6 8.8 0" stroke="${lo}" stroke-width="1.5" fill="none" opacity=".55"/>`; }
  }
  // 골 사이 암키와 물결
  for (let i = 0; i < n; i++) { const r = rib((i + .5) / n); for (let k = 1; k < 13; k++) { const u = k / 13, x = (1 - u) ** 2 * r.a[0] + 2 * u * (1 - u) * r.q[0] + u * u * r.b[0], y = (1 - u) ** 2 * r.a[1] + 2 * u * (1 - u) * r.q[1] + u * u * r.b[1]; const w = (W / n) * (.22 + .2 * u); ribs += `<path d="M${f1(x - w)} ${f1(y)}q${f1(w)} ${f1(5)} ${f1(2 * w)} 0" stroke="${shade(c, -.38)}" stroke-width="1.8" fill="none" opacity=".55"/>`; } }
  s += clip(d, ribs + `<path d="M${-W} ${-H - 30}H${W}V${-H * .8}H${-W}Z" fill="#fff" opacity=".05"/>`);
  // 막새(처마 끝 둥근 기와)
  for (let i = 0; i <= n; i++) { const p = bot(i / n); s += pc(ell(f1(p[0]), f1(p[1] + 1), 7.6, 7.6), hi, { sh: 'pt', edge: lo }) + `<circle cx="${f1(p[0])}" cy="${f1(p[1] + 1)}" r="3.3" fill="none" stroke="${lo}" stroke-width="1.5"/>`; }
  // 추녀마루(양쪽 굵은 마루)
  for (const r of [L, Rr]) {
    const sgn = r === L ? 1 : -1, w = 9;
    const p = `M${r.a[0] - sgn * w} ${r.a[1]}Q${r.q[0] - sgn * w} ${r.q[1]} ${r.b[0] - sgn * 2} ${r.b[1] - 14}L${r.b[0] + sgn * 14} ${r.b[1] - 2}Q${r.q[0] + sgn * w * 1.5} ${r.q[1] + 6} ${r.a[0] + sgn * w * 1.3} ${r.a[1] + 6}Z`;
    s += pc(p, hi, { edge: lo }) + line(`M${r.a[0]} ${r.a[1] + 4}Q${r.q[0] + sgn * 2} ${r.q[1] + 2} ${r.b[0] + sgn * 8} ${r.b[1] - 8}`, lo, 2) + line(`M${r.a[0] + sgn * 5} ${r.a[1] + 4}Q${r.q[0] + sgn * 7} ${r.q[1] + 3} ${r.b[0] + sgn * 13} ${r.b[1] - 6}`, shade(hi, .3), 1.8);
  }
  // 용마루
  const y0 = -H - 9, rd = `M${-R / 2 - 16} ${y0 - 22}Q${-R / 2} ${y0 - 14} ${-R / 4} ${y0 - 5}Q0 ${y0 - 1} ${R / 4} ${y0 - 5}Q${R / 2} ${y0 - 14} ${R / 2 + 16} ${y0 - 22}L${R / 2 + 12} ${y0 + 10}Q0 ${y0 + 27} ${-R / 2 - 12} ${y0 + 10}Z`;
  s += pc(rd, hi, { sh: 'ps', edge: lo, w: 2 });
  s += clip(rd, line(`M${-R / 2 - 14} ${y0 - 8}Q0 ${y0 + 9} ${R / 2 + 14} ${y0 - 8}`, lo, 2.4) + line(`M${-R / 2 - 14} ${y0 - 1}Q0 ${y0 + 16} ${R / 2 + 14} ${y0 - 1}`, '#EDE6D8', 3.4) + line(`M${-R / 2 - 14} ${y0 + 5}Q0 ${y0 + 22} ${R / 2 + 14} ${y0 + 5}`, lo, 2));
  for (const x of [-1, 1]) s += pc(`M${x * (R / 2 + 4)} ${y0 - 14}q${x * 10} -22 ${x * 24} -20q${x * -4} 14 ${x * 2} 30l${x * -20} 10Z`, hi, { edge: lo, sh: 'pt' });
  if (snow) {
    const S = (d2) => pc(d2, K.snow, { sh: 'pt', edge: '#CDBfAE', w: 1.2, lipA: .9 });
    s += S(`M${-R * .34} ${y0 - 3}C${-R * .2} ${y0 - 14} ${R * .1} ${y0 - 8} ${R * .22} ${y0 - 6}C${R * .16} ${y0 + 8} ${R * .08} ${y0 - 1} 0 ${y0 + 10}C${-R * .06} ${y0 + 2} ${-R * .14} ${y0 + 16} ${-R * .2} ${y0 + 5}C${-R * .27} ${y0 + 12} ${-R * .31} ${y0 + 5} ${-R * .34} ${y0 - 3}Z`);
    for (const [t, w] of [[.23, 34], [.5, 58], [.8, 40]]) { const p = bot(t), y = p[1] - 15; s += S(`M${f1(p[0] - w)} ${f1(y - 2)}C${f1(p[0] - w * .5)} ${f1(y - 17)} ${f1(p[0] + w * .5)} ${f1(y - 16)} ${f1(p[0] + w)} ${f1(y - 1)}C${f1(p[0] + w * .6)} ${f1(y + 9)} ${f1(p[0] + w * .3)} ${f1(y + 1)} ${f1(p[0])} ${f1(y + 10)}C${f1(p[0] - w * .3)} ${f1(y + 2)} ${f1(p[0] - w * .6)} ${f1(y + 9)} ${f1(p[0] - w)} ${f1(y - 2)}Z`); }
  }
  return s;
}
// 문살 문 한 짝
function door(x, y, w, h, o = {}) {
  const paper = o.lit ? K.lit : '#FDF7E8', wood = o.wood || K.beam;
  let s = o.lit ? `<rect x="${x - 8}" y="${y - 4}" width="${w + 16}" height="${h + 8}" fill="#FFC765" opacity=".5" filter="url(#soft)"/>` : '';
  s += pc(rr(x, y, w, h, 2), wood, { sh: 'pt' });
  const m = 6, bx = x + m, by = y + m, bw = w - 2 * m, low = o.panel === false ? 0 : h * .2, bh = h - 2 * m - low;
  const g = id('d');
  s += `<linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${paper}"/><stop offset="1" stop-color="${o.lit ? '#FFC667' : '#F2E6CC'}"/></linearGradient><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="url(#${g})"/>`;
  const v = o.v || 4;
  for (let i = 1; i < v; i++) s += `<path d="M${f1(bx + i * bw / v)} ${by}v${bh}" stroke="${wood}" stroke-width="2.6"/>`;
  const rows = o.style === 'grid' ? Array.from({ length: Math.round(bh / (bw / v)) - 1 }, (_, i) => (i + 1) / Math.round(bh / (bw / v))) : [.06, .12, .18, .45, .5, .55, .82, .88, .94];
  for (const r of rows) s += `<path d="M${bx} ${f1(by + bh * r)}h${bw}" stroke="${wood}" stroke-width="2.3"/>`;
  if (low) s += pc(rr(bx, by + bh + 4, bw, low - 4, 2), K.wood, { sh: 'pt', w: 1.2 });
  s += `<circle cx="${o.knob === 'l' ? x + w - 9 : x + 9}" cy="${y + h * .55}" r="3.4" fill="none" stroke="#3B2A22" stroke-width="2"/>`;
  return s;
}
function stoneBase(w, h, y = 0, seed = 3) {
  const r = rng(seed); let s = pc(rr(-w / 2, y - h, w, h, 4), K.stone, { sh: 'ps' });
  let x = -w / 2 + 5; const rows = Math.max(1, Math.round(h / 22)), rh = (h - 6) / rows;
  for (let k = 0; k < rows; k++) { x = -w / 2 + 5 - (k % 2) * 14; while (x < w / 2 - 8) { const bw = 32 + r() * 30, x1 = Math.max(x, -w / 2 + 5), x2 = Math.min(x + bw, w / 2 - 5); if (x2 - x1 > 9) s += `<path d="${rr(f1(x1), f1(y - h + 4 + k * rh), f1(x2 - x1 - 4), f1(rh - 4), 4)}" fill="${['#DAD3C8', '#C4BBAF', '#D1C8BB', '#B9B0A4'][Math.floor(r() * 4)]}" stroke="#9A9085" stroke-width="1.1"/>`; x += bw; } }
  return s;
}
const pillar = (x, y, h, w = 15) => pc(rr(x - w / 2, y - h, w, h, 2), K.wood, { sh: 'ps' }) + `<path d="M${x - w / 2 + 4} ${y - h + 5}v${h - 10}" stroke="${K.woodHi}" stroke-width="2.4" opacity=".8"/>` + pc(rr(x - w / 2 - 5, y - 7, w + 10, 10, 3), K.stoneLo, { sh: 'pt' });

// 안채(세배하는 집): 5칸, 가운데 대청마루
function hanokMain(lit) {
  const W = 760, by = -40, H = 178; let s = stoneBase(W + 60, 42, 0, 5);
  s += pc(rr(-W / 2, by - H, W, H, 2), K.cream, { sh: 'ps' });
  // 화방벽 아래쪽
  s += pc(rr(-W / 2 + 4, by - 40, W - 8, 40, 2), '#D9CDB9', { sh: 'pt', lip: false });
  const xs = [-W / 2 + 8, -232, -84, 84, 232, W / 2 - 8];
  // 대청(가운데): 안이 보이는 마루
  s += pc(rr(-84, by - H + 14, 168, H - 14, 0), lit ? '#D79A55' : '#A87B54', { sh: 'pt', lip: false });
  s += `<path d="M-84 ${by - 34}H84V${by}H-84Z" fill="${lit ? '#C98B4E' : '#94683F'}"/>` + [-60, -30, 0, 30, 60].map((x) => `<path d="M${x * .7} ${by - 34}L${x} ${by}" stroke="#6B4229" stroke-width="1.8"/>`).join('');
  if (lit) s += `<ellipse cx="0" cy="${by - 90}" rx="80" ry="62" fill="#FFE0A0" opacity=".65" filter="url(#soft)"/>`;
  // 병풍이 살짝 보임
  for (let i = 0; i < 4; i++) s += pc(`M${-56 + i * 28} ${by - 122 + (i % 2) * 5}l28 ${i % 2 ? -5 : 5}v84l-28 ${i % 2 ? 5 : -5}Z`, ['#EFE3CB', '#E4EBDD', '#F3DFD2', '#E6E3EE'][i], { sh: 'pt', edge: K.beam }) + line(`M${-46 + i * 28} ${by - 48}q8 -30 ${i % 2 ? 8 : 0} -58`, K.bark, 2) + [0, 1, 2].map((k) => `<circle cx="${-44 + i * 28 + (k % 2) * 8}" cy="${by - 66 - k * 14}" r="3.2" fill="${K.red}" opacity=".85"/>`).join('');
  // 문
  for (const [x, w] of [[-222, 62], [-156, 62], [94, 62], [160, 62]]) s += door(x, by - H + 26, w, H - 34, { lit, knob: x === -222 || x === 94 ? 'l' : 'r' });
  // 바깥 칸 창
  for (const x of [-340, 256]) { s += door(x + 0, by - H + 34, 44, 74, { lit, panel: false, style: 'grid', v: 3 }) + door(x + 44, by - H + 34, 44, 74, { lit, panel: false, style: 'grid', v: 3 }); }
  // 도리와 기둥
  s += pc(rr(-W / 2 - 8, by - H - 4, W + 16, 18, 3), K.beam, { sh: 'ps' });
  for (const x of xs) s += pillar(x, by, H + 2, 17);
  // 툇마루
  s += pc(rr(-W / 2 + 60, by - 16, W - 120, 16, 3), K.woodHi, { sh: 'ps' }) + Array.from({ length: 22 }, (_, i) => `<path d="M${-W / 2 + 74 + i * 28} ${by - 14}v12" stroke="${K.wood}" stroke-width="1.6"/>`).join('');
  // 디딤돌
  s += pc(rr(-58, -22, 116, 24, 8), '#D8D0C4', { sh: 'ps' });
  // 입춘첩 같은 덕담 종이
  for (const [x, t] of [[-84, '새해'], [84, '복']]) s += '';
  s += at(0, by - H - 2, 1, roof({ W: W + 190, H: 158, R: 540, G: 690, rise: 44, sag: 12, n: 27, tone: 'tile' }));
  // 처마 등불
  for (const x of [-292, 292]) s += at(x, by - H + 14, 1, lantern(lit));
  return s;
}
function lantern(lit = true) { // 청사초롱: 위 붉은 천, 아래 푸른 천
  let s = lit ? `<ellipse cx="0" cy="36" rx="34" ry="40" fill="#FFCf70" opacity=".55" filter="url(#soft)"/>` : '';
  s += line('M0 -6V8', K.woodLo, 2.6) + pc(rr(-14, 6, 28, 5, 2), K.beam, { sh: 'pt' }) + pc('M-15 11H15L17 36H-17Z', lit ? '#D9604A' : '#B9483A', { sh: 'pt' }) + pc('M-17 36H17L15 60H-15Z', lit ? '#4F76A8' : '#3D5C88', { sh: 'pt' }) + pc(rr(-14, 59, 28, 5, 2), K.beam, { sh: 'pt' });
  for (const x of [-7, 0, 7]) s += `<path d="M${x} 12v46" stroke="#fff" stroke-opacity=".35" stroke-width="1.4"/>`;
  return s + line('M0 64v16', K.red, 3) + line('M-3 72l-2 12M3 72l2 12', K.red, 2);
}
// 부엌채
function hanokKitchen(lit) {
  const W = 400, by = -30, H = 158; let s = stoneBase(W + 40, 32, 0, 8);
  // 굴뚝
  s += pc(rr(W / 2 - 26, -330, 40, 160, 3), '#B9785A', { sh: 'ps' }) + Array.from({ length: 9 }, (_, i) => `<path d="M${W / 2 - 24} ${-316 + i * 16}h36" stroke="#E9D8C4" stroke-width="2.4"/>`).join('') + pc(`M${W / 2 - 36} -330q26 -22 60 0Z`, K.tile, { sh: 'pt' });
  s += pc(rr(-W / 2, by - H, W, H, 2), K.cream, { sh: 'ps' }) + pc(rr(-W / 2 + 4, by - 44, W - 8, 44, 2), '#D9CDB9', { sh: 'pt', lip: false });
  // 판문(열린 부엌)
  s += pc(rr(-66, by - H + 24, 132, H - 24, 0), lit ? '#7A4322' : '#5A3A27', { lip: false }) + (lit ? `<ellipse cx="0" cy="${by - 46}" rx="58" ry="46" fill="#FFB657" opacity=".8" filter="url(#soft)"/>` : '');
  // 안쪽 선반과 그릇
  s += pc(rr(-56, by - 96, 112, 7, 1), K.wood, { sh: 'pt' }) + [-42, -18, 8, 34].map((x, i) => pc(`M${x - 10} ${by - 108}h20q-1 12 -6 12h-8q-5 0 -6 -12Z`, ['#EFE9DC', '#DCE4E0', '#EFE9DC', '#D6B48C'][i], { sh: 'pt', w: 1.1 })).join('');
  for (const [x, k] of [[-112, 1], [66, -1]]) { s += pc(rr(x, by - H + 24, 46, H - 24, 2), K.wood, { sh: 'ps' }) + [11, 23, 35].map((q) => `<path d="M${x + q} ${by - H + 28}v${H - 32}" stroke="${K.woodLo}" stroke-width="1.6"/>`).join('') + [30, 84].map((q) => pc(rr(x - 1, by - H + 24 + q, 48, 8, 2), K.woodLo, { sh: 'pt' })).join('') + `<circle cx="${k > 0 ? x + 38 : x + 8}" cy="${by - 62}" r="4" fill="none" stroke="#2B211C" stroke-width="2.4"/>`; }
  for (const x of [-182, 130]) s += door(x, by - H + 36, 50, 62, { lit, panel: false, style: 'grid', v: 3 });
  s += pc(rr(-W / 2 - 6, by - H - 4, W + 12, 16, 3), K.beam, { sh: 'ps' });
  for (const x of [-W / 2 + 8, -118, 118, W / 2 - 8]) s += pillar(x, by, H + 2, 15);
  // 시래기·곶감 매달기
  for (let i = 0; i < 5; i++) s += pc(ell(-190 + 0 + i * 0, by - H + 24 + i * 15, 6.4, 7), '#D9783C', { sh: 'pt', w: 1.1 });
  s += line(`M-190 ${by - H + 10}v84`, K.barkLo, 1.8);
  s += at(0, by - H - 2, 1, roof({ W: W + 140, H: 122, R: 270, G: 360, rise: 36, sag: 9, n: 16, tone: 'navy' }));
  return s;
}
// 솟을대문
function gate() {
  let s = '';
  for (const k of [-1, 1]) s += at(k * 178, 0, 1, wallPiece(190, k > 0 ? 21 : 22, false));
  s += stoneBase(240, 18, 0, 11) + pc(rr(-104, -224, 208, 208, 0), '#6E4A33', { sh: 'ps', lip: false });
  // 문 너머로 언덕길이 보임
  s += `<path d="M-62 -206H62V-16H-62Z" fill="#E9D9C2"/><path d="M-62 -120Q0 -160 62 -112V-16H-62Z" fill="#D7C4AC"/><path d="M-62 -134Q-34 -158 -6 -136T62 -140V-112Q0 -146 -62 -112Z" fill="#B9B7AE" opacity=".6"/><path d="M-44 -16Q-22 -64 -8 -92Q0 -112 6 -128Q12 -112 14 -92Q22 -58 48 -16Z" fill="#EFE3CF"/>`;
  // 활짝 열린 문짝
  for (const k of [-1, 1]) { const d = k < 0 ? 'M-62 -206L-100 -218V-6L-62 -16Z' : 'M62 -206L100 -218V-6L62 -16Z'; s += pc(d, K.wood, { sh: 'ps' }) + clip(d, [70, 79, 88].map((x) => `<path d="M${k * x} -220V0" stroke="${K.woodLo}" stroke-width="2"/>`).join('') + [-170, -60].map((y) => `<path d="M${k * 60} ${y}l${k * 42} ${-3}" stroke="${K.woodLo}" stroke-width="9"/>`).join('')) + `<circle cx="${k * 70}" cy="-112" r="6" fill="none" stroke="#2B211C" stroke-width="3"/>`; }
  s += pc(rr(-114, -234, 228, 22, 3), K.beam, { sh: 'ps' });
  // 현판
  s += pc(rr(-48, -240, 96, 32, 3), '#3A2A22', { sh: 'ps', edge: '#8F6B3D', w: 3 }) + `<text x="0" y="-216" font-family="Song Myung" font-size="22" fill="#F3E3BE" text-anchor="middle">한옥마을</text>`;
  s += pillar(-108, -14, 218, 18) + pillar(108, -14, 218, 18);
  s += at(0, -238, 1, roof({ W: 330, H: 88, R: 160, G: 222, rise: 32, sag: 7, n: 12, tone: 'tile' }));
  return s;
}
// 기와 얹은 담 한 조각(가로로 이어 붙여요)
function wallPiece(w = 320, seed = 5, snow = true) {
  const h = 66; let s = pc(rr(-w / 2, -h, w, h, 1), '#E8DAC2', { sh: 'ps', lip: false }); const r = rng(seed);
  for (let k = 0; k < 3; k++) { let x = -w / 2 + 4 - (k % 2) * 12; while (x < w / 2 - 6) { const bw = 24 + r() * 20, x1 = Math.max(x, -w / 2 + 3), x2 = Math.min(x + bw, w / 2 - 3); if (x2 - x1 > 8) s += `<path d="${rr(f1(x1), f1(-h + 8 + k * 19), f1(x2 - x1 - 4), 14, 6)}" fill="${['#CFC5B8', '#BDB2A4', '#DAD0C1', '#C5A98F'][Math.floor(r() * 4)]}" stroke="#9C9083" stroke-width="1"/>`; x += bw; } }
  // 기와 지붕
  s += pc(`M${-w / 2 - 1} ${-h - 24}H${w / 2 + 1}V${-h + 2}H${-w / 2 - 1}Z`, K.tile, { sh: 'ps', edge: K.tileLo });
  const n = Math.round(w / 20);
  for (let i = 0; i < n; i++) { const x = -w / 2 + (i + .5) * w / n; s += line(`M${f1(x)} ${-h - 22}V${-h + 1}`, K.tileHi, 8) + line(`M${f1(x - 1.6)} ${-h - 20}V${-h}`, shade(K.tileHi, .25), 2) + pc(ell(f1(x), -h + 3, 6, 6), K.tileHi, { sh: 'pt', edge: K.tileLo, w: 1.2 }); }
  s += pc(rr(-w / 2 - 1, -h - 33, w + 2, 13, 5), K.tileHi, { sh: 'pt', edge: K.tileLo });
  if (snow) s += pc(`M${-w * .4} ${-h - 32}C${-w * .3} ${-h - 46} ${w * .05} ${-h - 44} ${w * .16} ${-h - 32}C${w * .08} ${-h - 22} ${w * .02} ${-h - 32} ${-w * .06} ${-h - 23}C${-w * .15} ${-h - 32} ${-w * .3} ${-h - 20} ${-w * .4} ${-h - 32}Z`, K.snow, { sh: 'pt', edge: '#CDBFAE', w: 1.2 });
  return s;
}
// 소나무: 휘어진 줄기 + 구름 모양 솔잎 뭉치
function pineClump(x, y, a, seed, hi = 0) {
  const r = rng(seed * 97 + 13), n = 7; let d = '';
  const pts = []; for (let i = 0; i <= n; i++) { const t = Math.PI - Math.PI * i / n; pts.push([x + Math.cos(t) * a, y - Math.sin(t) * a * .52]); }
  d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 1; i <= n; i++) { const w = a * .3; d += `A${f1(w)} ${f1(w)} 0 0 1 ${f1(pts[i][0])} ${f1(pts[i][1])}`; }
  for (let i = 0; i < 4; i++) d += `a${f1(a * .27)} ${f1(a * .15)} 0 0 1 ${f1(-a / 2)} 0`;
  d += 'Z'; const c = shade(K.pine, hi);
  let s = pc(d, c, { sh: 'ps', edge: K.pineLo });
  let ndl = ''; const m = Math.round(a / 7);
  for (let i = 0; i < m * 2.2; i++) { const px = x + (r() * 2 - 1) * a * .86, py = y - r() * a * .5 + 3; const u = a * .15; ndl += line(`M${f1(px)} ${f1(py)}l${f1(-u)} ${f1(-u * .55)}M${f1(px)} ${f1(py)}l${f1(-u * .55)} ${f1(-u)}M${f1(px)} ${f1(py)}v${f1(-u * 1.15)}M${f1(px)} ${f1(py)}l${f1(u * .55)} ${f1(-u)}M${f1(px)} ${f1(py)}l${f1(u)} ${f1(-u * .55)}`, i % 3 ? shade(c, .28) : shade(c, -.3), 1.9); }
  return s + clip(d, ndl);
}
const snowCap = (x, y, a) => pc(`M${f1(x - a * .62)} ${f1(y - a * .36)}C${f1(x - a * .4)} ${f1(y - a * .74)} ${f1(x + a * .35)} ${f1(y - a * .78)} ${f1(x + a * .6)} ${f1(y - a * .36)}C${f1(x + a * .4)} ${f1(y - a * .2)} ${f1(x + a * .2)} ${f1(y - a * .42)} ${f1(x)} ${f1(y - a * .26)}C${f1(x - a * .2)} ${f1(y - a * .42)} ${f1(x - a * .4)} ${f1(y - a * .18)} ${f1(x - a * .62)} ${f1(y - a * .36)}Z`, K.snow, { sh: 'pt', edge: '#CDBFAE', w: 1.2 });
function pineBig() {
  const tr = 'M-26 0C-18 -40 -34 -84 -14 -124C2 -160 -26 -186 -44 -222L-32 -230C-14 -200 6 -186 14 -196C20 -232 46 -262 40 -310L54 -312C62 -268 44 -232 40 -198C36 -160 16 -130 18 -96C20 -56 22 -30 34 0Z';
  let s = pineClump(66, -296, 62, 1, .06) + pineClump(-10, -322, 70, 2, .1);
  s += pc(tr, K.bark, { sh: 'ps', edge: K.barkLo }) + pc('M20 -150C52 -160 70 -186 104 -190L106 -182C78 -174 62 -146 24 -134Z', K.bark, { edge: K.barkLo });
  s += clip(tr, Array.from({ length: 26 }, (_, i) => line(`M${-24 + (i * 37) % 60} ${-6 - i * 12}q9 -7 18 0`, i % 2 ? K.barkLo : shade(K.bark, .25), 2.2)).join(''));
  s += pineClump(-72, -222, 72, 3) + pineClump(112, -186, 64, 4) + pineClump(8, -212, 44, 6, .1) + pineClump(44, -350, 50, 5, .14);
  return s + snowCap(-72, -222, 72) + snowCap(112, -186, 64) + snowCap(44, -350, 50);
}
function pineSmall() {
  const tr = 'M-14 0C-10 -34 -20 -62 -2 -92C10 -112 0 -132 -6 -150L4 -154C16 -132 24 -112 14 -88C6 -60 12 -30 18 0Z';
  let s = pineClump(4, -168, 48, 11, .1) + pc(tr, K.bark, { edge: K.barkLo }) + clip(tr, Array.from({ length: 12 }, (_, i) => line(`M${-12 + (i * 17) % 26} ${-6 - i * 12}q6 -5 12 0`, K.barkLo, 1.8)).join('')) + pineClump(-34, -112, 46, 12) + pineClump(42, -98, 42, 13, .05);
  return s + snowCap(4, -168, 48) + snowCap(42, -98, 42);
}
function persimmon() {
  const tr = 'M-16 0C-9 -54 -14 -96 -34 -138L-84 -182L-77 -189L-38 -160L-45 -216L-34 -218L-22 -158L-5 -128L5 -206L-16 -256L-7 -260L11 -222L20 -270L29 -269L23 -194L18 -136L41 -169L88 -192L92 -184L52 -153L20 -104C13 -64 13 -32 20 0Z';
  let s = pc(tr, '#6B4A3E', { sh: 'ps', edge: '#432B22' }) + clip(tr, Array.from({ length: 14 }, (_, i) => line(`M${-16 + (i * 11) % 24} ${-4 - i * 11}q5 -8 3 -16`, '#8E6A58', 2)).join(''));
  for (const [x, y] of [[-82, -172], [-41, -206], [24, -258], [88, -176], [3, -190], [50, -148], [-58, -150], [-10, -248]]) s += pc(`M${x - 12} ${y + 2}q-1 -11 12 -12q13 1 12 12q-3 11 -12 11q-9 0 -12 -11Z`, '#DB6F35', { sh: 'pt' }) + `<path d="M${x - 7} ${y - 9}l7 5l7 -5l-3 7h-8Z" fill="#5B7350"/><ellipse cx="${x - 5}" cy="${y + 1}" rx="2.6" ry="3.6" fill="#fff" opacity=".45"/>`;
  return s + pc('M-38 -138q12 -12 25 -5l-2 7q-12 -5 -21 4ZM20 -108q14 -20 31 -31l3 7q-17 10 -27 29Z', K.snow, { sh: 'pt', edge: '#CDBFAE' });
}
function jar(col = '#7A4A36', s0 = 1) {
  let b = 'M-20 0C-42 -20 -40 -58 -22 -67H22C40 -58 42 -20 20 0Z';
  return at(0, 0, s0, pc(b, col, { sh: 'ps' }) + clip(b, `<ellipse cx="-16" cy="-40" rx="7" ry="20" fill="#fff" opacity=".2"/>`) + line('M-31 -38q31 10 62 0M-29 -29q29 10 58 0', shade(col, .34), 2.4) + line('M-14 -20q14 -9 28 0', shade(col, .34), 2) + pc('M-29 -66q29 -12 58 0l-4 -11q-25 -10 -50 0Z', shade(col, -.18), { sh: 'pt' }) + pc('M-25 -75q25 -17 50 0q-25 8 -50 0Z', K.snow, { sh: 'pt', edge: '#CDBFAE' }));
}
function jars() { return stoneBase(230, 16, 0, 31) + at(-72, -14, 1.25, jar()) + at(4, -14, 1.5, jar('#6A4032')) + at(78, -14, 1.1, jar('#8A5840')) + at(-34, -2, .8, jar('#94604A')) + at(48, -1, .72, jar('#7A4A36')); }
function gamasot() { // 마당의 큰 솥(불은 앱에서 그려요)
  let s = pc('M-104 0C-110 -44 -102 -70 -84 -80H84C102 -70 110 -44 104 0Z', '#CFA784', { sh: 'ps' });
  const r = rng(77); for (let i = 0; i < 17; i++) { const x = -88 + r() * 160, y = -68 + r() * 58; if (Math.abs(x + 8) < 50 && y > -52) continue; s += `<path d="${rr(f1(x), f1(y), 22 + r() * 12, 12, 6)}" fill="${['#BC9270', '#DDBB9A', '#C79E7C'][i % 3]}" stroke="#A17A5B" stroke-width="1"/>`; }
  s += pc('M-36 0V-34Q0 -62 36 -34V0Z', '#33221C', { sh: 'pt', lip: false });
  s += pc('M-86 -88C-78 -54 78 -54 86 -88Z', '#2E2D33', { sh: 'ps' }) + pc(ell(0, -90, 96, 19), '#4A4950', { sh: 'ps' }) + pc(ell(0, -91, 80, 13.5), '#FBF5E6', { sh: 'pt', edge: '#2E2D33', w: 2 });
  for (const [x, y, a] of [[-50, -92, 10], [-24, -87, -20], [4, -94, 14], [30, -88, -8], [54, -93, 24], [-36, -97, 0], [18, -85, 30]]) s += `<ellipse cx="${x}" cy="${y}" rx="12" ry="5" fill="#fff" stroke="#D8CDB6" stroke-width="1.4" transform="rotate(${a} ${x} ${y})"/>`;
  return s;
}
function pyeongsang() { // 옷방 평상: 병풍과 횃대에 걸린 한복
  let s = '';
  for (let i = 0; i < 4; i++) { const x = -152 + i * 76, dy = i % 2 ? 9 : 0; s += pc(`M${x} ${-212 + dy}L${x + 76} ${-203 - dy}V${-40}H${x}Z`, '#5D3B2A', { sh: 'ps' }) + `<path d="M${x + 7} ${-203 + dy}L${x + 69} ${-195 - dy}V-74H${x + 7}Z" fill="${['#F3E9D2', '#E9EEE0', '#F5E4D8', '#ECE8F0'][i]}"/><path d="M${x + 7} -66h62v18h-62Z" fill="${[K.red, K.jade, K.gold, K.navy][i]}"/>`; const cx = x + 38; s += line(`M${cx - 16} -76C${cx - 6} -110 ${cx + 18} -130 ${cx + (i % 2 ? -8 : 8)} -184`, K.bark, 4.4) + [0, 1, 2, 3, 4, 5].map((k) => flower(f1(cx + Math.sin(k * 2.1 + i) * 19), -180 + k * 17, 7, i % 2 ? '#C95B4C' : '#E39A8B')).join(''); }
  s += line('M-128 -168H128', K.woodLo, 7) + line('M-128 -170H128', K.woodHi, 2.4) + line('M-118 -168V-40M118 -168V-40', K.woodLo, 7);
  const jeo = (x, c, g, sk) => { const sl = (k) => `M${x + k * 12} -166L${x + k * 52} -130L${x + k * 40} -112L${x + k * 16} -138Z`; return pc(sl(-1), c) + pc(sl(1), c) + (sk ? [-1, 1].map((k) => clip(sl(k), ['#C8503F', '#E6B84C', '#4F8A74', '#FFFDF6', '#35507E'].map((q, i) => `<path d="M${x + k * (24 + i * 6)} -170l${k * -4} 70" stroke="${q}" stroke-width="6.4"/>`).join(''))).join('') : '') + pc(`M${x - 15} -168L${x + 15} -168L${x + 19} -118H${x - 19}Z`, c) + line(`M${x - 9} -168L${x + 1} -148L${x + 9} -168`, '#fff', 4) + pc(`M${x + 1} -148l8 0l5 42l-9 2Z`, g, { sh: 'pt' }); };
  s += jeo(-62, '#E9C46A', '#B9483A', true) + jeo(60, '#A9CDBE', '#33507E', false);
  // 평상
  s += pc('M-176 -44H176L188 -18H-188Z', K.woodHi, { sh: 'ps' }) + Array.from({ length: 9 }, (_, i) => `<path d="M${-140 + i * 35} -43L${-150 + i * 37.5} -19" stroke="${K.wood}" stroke-width="2"/>`).join('') + pc(rr(-190, -20, 380, 13, 3), K.wood, { sh: 'ps' }) + [-168, 0, 168].map((x) => pc(rr(x - 9, -10, 18, 12, 2), K.woodLo, { sh: 'pt' })).join('');
  return s;
}
function flower(x, y, r, col) { let s = ''; for (let i = 0; i < 5; i++) { const a = i * 72 * Math.PI / 180; s += `<circle cx="${f1(x + Math.sin(a) * r * .8)}" cy="${f1(y - Math.cos(a) * r * .8)}" r="${f1(r * .6)}" fill="${col}"/>`; } return s + `<circle cx="${x}" cy="${y}" r="${f1(r * .4)}" fill="#FFE9B8"/>`; }
function pavilion() { // 언덕 정자
  let s = stoneBase(300, 24, 0, 41);
  for (const x of [-116, 116]) s += pillar(x * .72, -40, 170, 11);
  s += pc('M-138 -50H138L146 -30H-146Z', K.woodHi, { sh: 'ps' }) + pc(rr(-148, -32, 296, 12, 3), K.wood);
  for (const x of [-128, -43, 43, 128]) s += pillar(x, -30, 184, 14);
  // 난간
  for (const [a, b] of [[-128, -43], [43, 128]]) { s += line(`M${a} -88H${b}M${a} -58H${b}`, K.red, 7); for (let x = a + 16; x < b; x += 17) s += line(`M${x} -86V-60`, K.green, 4.6); }
  s += pc(rr(-140, -222, 280, 18, 3), K.green, { sh: 'ps' }) + Array.from({ length: 9 }, (_, i) => flower(-120 + i * 30, -213, 5.4, i % 2 ? '#E9C46A' : '#F1E6D0')).join('') + pc(rr(-138, -206, 276, 8, 2), K.red);
  s += at(0, -218, 1, roof({ W: 390, H: 118, R: 70, G: 200, rise: 40, sag: 8, n: 15, tone: 'navy' }));
  s += pc('M-9 -352q-4 -13 9 -26q13 13 9 26Z', K.navyHi, { edge: K.navyLo });
  return s;
}
function lampPost(lit) { return stoneBase(34, 10, 0, 51) + pc(rr(-5, -176, 10, 170, 2), K.wood) + line('M0 -170Q22 -186 34 -166', K.woodLo, 6) + at(34, -164, .95, lantern(lit)); }
function rock() { return pc('M-46 0C-54 -22 -36 -44 -14 -42C2 -60 34 -50 38 -28C54 -22 54 -4 46 0Z', '#BDB2A6', { sh: 'ps' }) + pc('M-30 -28C-22 -40 -10 -40 -6 -34C-14 -28 -20 -22 -30 -28Z', '#D9D0C5', { flat: true, lip: false, edge: '#D9D0C5' }) + line('M-6 -20q14 -6 26 4M-34 -10q10 -6 20 0', '#8F8478', 2) + pc('M-24 -42C-6 -60 26 -56 36 -34C22 -28 16 -42 4 -36C-6 -32 -14 -44 -24 -42Z', K.snow, { sh: 'pt', edge: '#CDBFAE' }); }
function reed() { const r = rng(9); let s = ''; for (let i = 0; i < 13; i++) { const x = -30 + r() * 60, h = 46 + r() * 46, b = (r() - .4) * 30; s += line(`M${f1(x)} 0Q${f1(x)} ${f1(-h * .6)} ${f1(x + b)} ${f1(-h)}`, i % 2 ? '#B08A58' : '#C9A772', 3); if (i % 2) s += pc(`M${f1(x + b)} ${f1(-h - 16)}q9 10 2 26q-10 -8 -2 -26Z`, '#E4CFA6', { sh: 'pt', w: 1 }); } return s; }
// 뒤쪽 마을 지붕 줄(멀리)
function farRoofs(seed, col) {
  const r = rng(seed); let s = ''; const N = 7;
  for (let i = 0; i < N; i++) { const x = -720 + i * 238 + r() * 50, y = -10 - r() * 46, w = 190 + r() * 90, h = 52 + r() * 22, c = shade(col, r() * .14);
    s += pc(rr(x - w * .36, y - 44, w * .72, 60, 2), shade('#E9DCC6', -.03), { sh: 'pt', lip: false }); for (let k = -1; k <= 1; k++) s += `<path d="${rr(x + k * w * .2 - 11, y - 34, 22, 26, 1)}" fill="#F8E2AE" stroke="#A98A6A" stroke-width="2.5"/><path d="M${x + k * w * .2} ${y - 34}v26M${x + k * w * .2 - 11} ${y - 21}h22" stroke="#A98A6A" stroke-width="1.6"/>`;
    const d = `M${x - w * .3} ${y - 44 - h}Q${x} ${y - 36 - h} ${x + w * .3} ${y - 44 - h}Q${x + w * .4} ${y - 52} ${x + w * .62} ${y - 50}Q${x} ${y - 24} ${x - w * .62} ${y - 50}Q${x - w * .4} ${y - 52} ${x - w * .3} ${y - 44 - h}Z`;
    s += pc(d, c, { sh: 'ps' }); let g = ''; for (let k = -12; k <= 12; k++) g += line(`M${x + k * w * .026} ${y - 46 - h}Q${x + k * w * .034} ${y - 56} ${x + k * w * .052} ${y - 34}`, shade(c, k % 2 ? .22 : -.2), 2.6); s += clip(d, g) + line(`M${x - w * .32} ${y - 48 - h}Q${x} ${y - 39 - h} ${x + w * .32} ${y - 48 - h}`, shade(c, -.25), 8); }
  return s;
}
// 겹겹이 산(가로 2400, 한지 느낌으로 아래가 옅어짐)
function hills(seed, col, amp, base) {
  const r = rng(seed), pts = [[-1200, -base]]; let x = -1200, up = true;
  while (x < 1000) { x += 130 + r() * 190; pts.push([Math.min(x, 1080), -base - (up ? amp * (.45 + r() * .55) : amp * r() * .3)]); up = !up; }
  pts.push([1200, -base]);
  let d = `M-1200 0V${-base}`;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], w = b[0] - a[0], peak = b[1] < a[1]; d += `C${f1(a[0] + w * (peak ? .55 : .34))} ${f1(a[1])} ${f1(b[0] - w * (peak ? .34 : .55))} ${f1(b[1])} ${f1(b[0])} ${f1(b[1])}`; }
  d += 'V0Z';
  const g = id('h'); let rib = ''; // 산등성이 붓 자국
  for (let i = 1; i < pts.length - 1; i++) if (pts[i][1] < pts[i - 1][1]) for (let k = 0; k < 3; k++) rib += line(`M${f1(pts[i][0] - 8 + k * 15)} ${f1(pts[i][1] + 14 + k * 9)}q${f1(-10 + k * 18)} 30 ${f1(-26 + k * 32)} ${f1(58 + r() * 26)}`, shade(col, -.12), 2, 'opacity=".5"');
  return `<linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}"/><stop offset=".8" stop-color="${shade(col, .5)}"/><stop offset="1" stop-color="${shade(col, .62)}"/></linearGradient><g filter="url(#ps)"><path d="${d}" fill="url(#${g})" stroke="${shade(col, -.16)}" stroke-width="1.4"/></g><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" transform="translate(0 2.5)"/>` + rib;
}
// 전통 구름
function cloud() { const b = (x, y, w, h) => `<path d="${rr(x, y, w, h, h / 2)}" fill="#FFFDF8"/>`; return `<g filter="url(#ps)">${b(-90, -34, 120, 15)}${b(-50, -50, 100, 17)}${b(-120, -18, 210, 17)}${b(-20, -34, 130, 17)}</g>` + line('M-84 -26H20M-104 -9H76M-38 -41H40', '#D9CDB9', 1.8); }
function crane(frame) { // 두루미, 오른쪽으로 날아가요. 날개 두 장면
  const wing = frame ? 'M-8 2C-28 26 -62 48 -104 54C-96 46 -92 42 -90 36C-78 36 -76 30 -72 26C-62 26 -60 20 -56 14C-46 14 -40 6 -34 -6Z' : 'M-10 -6C-22 -44 -52 -84 -96 -104C-92 -92 -90 -86 -92 -78C-82 -74 -82 -66 -82 -58C-72 -56 -70 -48 -68 -40C-58 -38 -54 -28 -46 -12Z';
  const tip = frame ? 'M-62 41C-78 50 -92 54 -104 54C-96 46 -92 42 -90 36C-78 36 -76 30 -72 26Z' : 'M-60 -80C-74 -94 -86 -100 -96 -104C-92 -92 -90 -86 -92 -78C-82 -74 -82 -66 -82 -58C-72 -56 -70 -48 -68 -40C-66 -56 -62 -70 -60 -80Z';
  const back = frame ? 'M6 0C2 24 -14 44 -34 52C-34 40 -30 14 -18 -2Z' : 'M8 -8C10 -46 -6 -86 -34 -110C-36 -84 -34 -40 -18 -8Z';
  return line('M-50 6L-128 22M-50 10L-124 30', '#4A3A34', 3.4) + pc(back, '#ECE6DA', { sh: 'pt' }) + pc('M-60 4C-40 -14 0 -18 30 -8C52 -2 74 -22 98 -24L100 -17C78 -12 60 10 32 12C2 18 -36 18 -60 4Z', '#FFFDF8', { sh: 'ps', edge: '#A89B8A' }) + pc('M44 -5C62 -10 76 -22 98 -24L100 -17C82 -13 66 2 50 5Z', '#3A3536', { sh: 'pt', lip: false }) + pc(ell(103, -22, 9, 7), '#FFFDF8', { sh: 'pt', edge: '#A89B8A' }) + pc('M97 -28q7 -6 14 0l-3 4h-9Z', K.red, { sh: 'pt', lip: false }) + `<circle cx="106" cy="-22" r="1.7" fill="#222"/>` + pc('M111 -23L136 -17L111 -17Z', '#C99A4A', { sh: 'pt', lip: false }) + pc(wing, '#FFFDF8', { sh: 'ps', edge: '#A89B8A' }) + pc(tip, '#3A3536', { sh: 'pt', lip: false });
}
function magpie() { return pc('M-30 6L-70 22L-66 11L-28 -8Z', '#26263A') + pc('M-32 4C-30 -20 -4 -26 8 -30C14 -44 36 -42 38 -28L52 -24L38 -20C36 4 10 18 -8 16C-20 16 -30 12 -32 4Z', '#26263A') + pc('M-4 14C4 -6 22 -14 32 -12C28 6 12 16 -4 14Z', '#fff', { sh: 'pt', edge: '#999' }) + pc('M-26 0C-16 -14 2 -14 8 -8C0 6 -16 8 -26 0Z', '#4A6CA6', { sh: 'pt' }) + '<circle cx="28" cy="-29" r="3" fill="#fff"/><circle cx="28.5" cy="-29" r="1.5" fill="#111"/>' + line('M0 16v12M10 13v14', '#26263A', 3); }
// 종이 물결 한 줄(가로 1600, 이어 붙여요)
function wave(col, k) { const w = 80; let d = 'M-800 90V0'; for (let x = -800; x < 800; x += w) d += `c${w * .25} -26 ${w * .5} -26 ${w * .5} -10s${w * .3} 18 ${w * .5} 10`; d += 'V90Z'; let s = pc(d, col, { sh: 'ps', edge: shade(col, -.2) }); let g = ''; for (let x = -800; x < 820; x += w) for (let i = 0; i < 3; i++) g += `<path d="M${x + 6 + i * 7 + k} ${38 + (i ? 0 : 0)}a${26 - i * 8} ${26 - i * 8} 0 0 1 ${52 - i * 16} 0" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3"/>`; return s + clip(d, g); }
function island() { return pc('M-150 0C-140 -40 -110 -58 -92 -96C-78 -120 -50 -112 -40 -86C-24 -100 -2 -84 8 -58C40 -70 90 -30 130 0Z', '#A8998A', { sh: 'ps' }) + line('M-96 -80q14 26 4 60M-46 -80q18 30 12 66M10 -50q14 20 12 40', '#8B7C6E', 2.6) + at(-66, -100, .46, pineSmall()) + at(26, -54, .36, pineSmall()); }
// 밥상 위에서 쓰는 것들
function cushion(col) { return pc('M-92 0C-104 -6 -104 -30 -90 -36Q0 -46 90 -36C104 -30 104 -6 92 0Q0 10 -92 0Z', col, { sh: 'ps' }) + pc('M-74 -10Q0 -2 74 -10L68 -28Q0 -35 -68 -28Z', shade(col, .3), { sh: 'pt', lip: false }) + flower(0, -19, 8, '#F7E7C4') + [-1, 1].map((k) => line(`M${k * 92} -4l${k * 12} 9`, K.gold, 4)).join(''); }
function envelope(open) { let s = pc(rr(-62, -170, 124, 170, 5), '#FFFDF6', { sh: 'ps', edge: '#C9B48E' }) + clip(rr(-62, -170, 124, 170, 5), `<path d="M-62 -28H62V0H-62Z" fill="${K.red}"/>` + line('M-62 -32H62', K.gold, 2.6)); s += open ? pc('M-62 -170L0 -226L62 -170Z', shade(K.red, .1), { sh: 'pt' }) : pc('M-62 -170H62L0 -112Z', K.red, { sh: 'ps' }) + flower(0, -122, 15, K.sun); return s + `<text x="0" y="-60" font-family="Song Myung" font-size="38" fill="${K.ink}" text-anchor="middle">복돈</text>`; }
function coin() { return pc(ell(0, 0, 54, 54), '#C99A4A', { sh: 'ps' }) + `<circle r="46" fill="none" stroke="#8F6B2E" stroke-width="3"/>` + pc(rr(-13, -13, 26, 26, 2), '#7A5722', { sh: 'pt', lip: false }) + [['만', 0, -21], ['복', 0, 40], ['가', 31, 9], ['득', -31, 9]].map(([t, x, y]) => `<text x="${x}" y="${y}" font-family="Song Myung" font-size="24" fill="#5A3E14" text-anchor="middle">${t}</text>`).join(''); }
function pouch(col = K.red) { return pc('M-34 -58C-74 -30 -68 10 0 12C68 10 74 -30 34 -58Z', col, { sh: 'ps' }) + pc('M-44 -96q14 10 22 3q10 10 22 0q12 10 22 0q8 7 22 -3q-7 27 -14 38h-60q-7 -11 -14 -38Z', shade(col, .14), { sh: 'pt' }) + line('M-33 -57H33', K.sun, 9) + line('M-10 -54q-24 22 -30 48M8 -54q30 16 36 40', K.sun, 4) + flower(0, -18, 0, K.sun) + `<text x="0" y="-4" font-family="Song Myung" font-size="42" fill="#FFF3D6" text-anchor="middle">복</text>`; }
function bowl() { return pc('M-120 -84C-112 -20 -66 0 0 0S112 -20 120 -84Z', '#F7F1E4', { sh: 'ps', edge: '#B9A78A' }) + line('M-108 -52Q0 -16 108 -52', '#6C8FB0', 5) + [-70, -30, 12, 54].map((x, i) => flower(x, -30 + Math.abs(x) * -.12, 8, '#6C8FB0')).join('') + pc(ell(0, -86, 122, 34), '#EFE6D3', { sh: 'pt', edge: '#B9A78A' }) + pc(ell(0, -85, 106, 27), '#FBF3DD', { sh: 'pt', edge: '#D8C9A8' }) + [[-62, -88, 8], [-34, -76, -12], [-6, -96, 4], [24, -80, 20], [52, -92, -14], [-26, -98, 30], [40, -72, -30], [8, -70, 10], [72, -80, 10]].map(([x, y, a]) => `<g filter="url(#pt)"><ellipse cx="${x}" cy="${y}" rx="19" ry="8.5" fill="#fff" stroke="#D8CDB6" stroke-width="1.5" transform="rotate(${a} ${x} ${y})"/></g>`).join(''); }
function board() { return pc('M-250 0L-230 -92H230L250 0Z', '#C99763', { sh: 'pl' }) + pc(rr(-251, -2, 502, 22, 5), '#A97746', { sh: 'ps' }) + [-70, -46, -22].map((y) => line(`M${-232 - (y + 92) * .2} ${y}Q0 ${y - 7} ${232 + (y + 92) * .2} ${y}`, '#B5834F', 2.2)).join(''); }
function knife() { return pc('M-120 -34H40V26C-10 34 -84 30 -112 6Z', '#D9DDE0', { sh: 'ps', edge: '#8C9399' }) + line('M-108 6C-80 26 -10 30 38 22', '#fff', 3) + pc(rr(38, -36, 108, 28, 10), K.beam, { sh: 'ps' }) + `<circle cx="66" cy="-22" r="3.6" fill="#E3C38E"/><circle cx="114" cy="-22" r="3.6" fill="#E3C38E"/>`; }
// 병풍(세배방, 옷방)
function screen(n = 8) { let s = ''; const w = 116, W = n * w, H = 400, tone = ['#F3E9D2', '#E9EEE0', '#F5E4D8', '#E6EAF0'];
  for (let i = 0; i < n; i++) { const x = -W / 2 + i * w, k = i % 2 ? 14 : 0, k2 = 14 - k; s += pc(`M${x} ${-H + k}L${x + w} ${-H + k2}V${-k2}L${x} ${-k}Z`, '#5D3B2A', { sh: 'ps' }) + pc(`M${x + 9} ${-H + k + 11}L${x + w - 9} ${-H + k2 + 9}V-82L${x + 9} -82Z`, tone[i % 4], { sh: 'pt', lip: false, edge: '#8F6B4B' }) + pc(rr(x + 9, -72, w - 18, 44, 2), [K.red, K.jade, K.gold, '#4B658F'][i % 4], { sh: 'pt', lip: false }) + flower(x + w / 2, -50, 11, '#F7ECD2');
    const cx = x + w / 2, m = i % 2 ? -1 : 1; s += line(`M${cx - m * 30} -86C${cx - m * 10} -150 ${cx + m * 34} -190 ${cx + m * 4} -262S${cx - m * 14} -330 ${cx - m * 4} -350`, K.bark, 6.5) + line(`M${cx + m * 14} -196q${m * 16} -14 ${m * 26} -40M${cx + m * 6} -262q${-m * 22} -8 ${-m * 32} -36`, K.bark, 4);
    const r = rng(i * 31 + 7); for (let q = 0; q < 12; q++) { const t = q / 12, bx = cx + Math.sin(t * 5 + i) * 26 + (r() - .5) * 30, by = -104 - t * 252; s += (q % 4 === 3 ? pc(ell(f1(bx), f1(by), 5, 5), '#C95B4C', { sh: 'pt', lip: false, w: 1 }) : `<g filter="url(#pt)">${flower(f1(bx), f1(by), 9 + r() * 4, (q + i) % 3 ? '#D5655A' : '#F0B2A6')}</g>`); }
    if (i % 4 === 1) s += at(cx + m * 16, -352, .5, magpie()); }
  return s; }
function shelf() { let s = pc(rr(-420, -14, 840, 20, 3), K.woodHi, { sh: 'pl' }) + line('M-410 -5H410', K.wood, 2); for (const x of [-330, 330]) s += pc(`M${x - 8} 6h16v24q-14 -4 -16 -24Z`, K.woodLo, { sh: 'pt' });
  s += at(-350, -14, 1.05, jar()) + at(-272, -14, .85, jar('#8A5840')) + at(352, -14, 1, jar('#6A4032'));
  [-196, -132, 176, 246].forEach((x, i) => { for (let k = 0; k < 3; k++) s += pc(`M${x - 28} ${-28 - k * 11}h56q-3 14 -16 14h-24q-13 0 -16 -14Z`, ['#F3ECDD', '#DCE5E2', '#F3ECDD', '#E9D9C0'][i], { sh: 'pt' }); });
  for (const [x, c] of [[-60, K.red], [-20, K.jade], [20, K.gold], [60, '#4B658F']]) s += line(`M${x} 6v20`, K.woodLo, 2.4) + pc(`M${x - 13} 26h26v14q-13 18 -26 0Z`, c, { sh: 'pt' }) + `<path d="M${x - 9} 31h18" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>`;
  return s; }
const garnish = {
  egg: () => [0, 1, 2, 3, 4, 5].map((i) => pc(rr(-26 + i * 9, -8 + (i % 3) * 4, 7, 34, 2), i % 3 === 1 ? '#FFFBEF' : '#F6C445', { sh: 'pt' })).join(''),
  meat: () => [[-18, 4], [4, -4], [20, 8], [-4, 14]].map(([x, y]) => pc(ell(x, y, 12, 8), '#8A4B33', { sh: 'pt' }) + line(`M${x - 6} ${y - 1}q6 -4 12 0`, '#B87352', 2)).join(''),
  gim: () => [0, 1, 2, 3, 4].map((i) => pc(rr(-24 + i * 10, -10 + (i % 2) * 7, 6, 32, 1), '#26352E', { sh: 'pt' })).join(''),
  pa: () => [[-18, 0], [2, -8], [18, 4], [-4, 12], [12, 18]].map(([x, y]) => pc(ell(x, y, 9, 9), '#8FBF63', { sh: 'pt' }) + `<circle cx="${x}" cy="${y}" r="4.4" fill="#EAF5D3" stroke="#6E9D49" stroke-width="1.6"/>`).join(''),
};
function spoon() { return pc('M-10 -8C-34 -30 -84 -30 -92 0C-84 30 -34 30 -10 8L150 5V-5Z', '#D9B45E', { sh: 'ps', edge: '#94712C' }) + `<ellipse cx="-54" cy="0" rx="28" ry="16" fill="#C39A41"/>` + line('M0 -1H142', '#F2D997', 2.4); }

// ---------- 놀이마당 ----------
const SD5 = ['#C8503F', '#E6B84C', '#4F8A74', '#FFFDF6', '#35507E'];
function jegi() { // 제기: 엽전을 한지로 싸고 술을 갈래갈래 찢어요
  let s = ''; const r = rng(17); for (let i = 0; i < 11; i++) { const a = -52 + i * 10.4, L = 74 + r() * 22, x = Math.sin(a * Math.PI / 180) * L, y = -12 - Math.cos(a * Math.PI / 180) * L, c = ['#FFFDF6', '#E8776A', '#FFFDF6', '#7FB2A0', '#F3CE6E'][i % 5]; s += pc(`M-5 -10Q${f1(x * .3 - 7)} ${f1(y * .6)} ${f1(x - 6)} ${f1(y)}l12 ${f1(3 + r() * 5)}Q${f1(x * .3 + 8)} ${f1(y * .55)} 5 -10Z`, c, { sh: 'pt', w: 1.1 }); }
  return s + pc('M-15 -18Q0 -26 15 -18L11 -4H-11Z', '#FBF4E4', { sh: 'pt' }) + pc('M-12 -16h24v6h-24Z', K.red, { sh: 'pt', lip: false }) + pc(ell(0, 2, 21, 9), '#D9B45E', { sh: 'pt', edge: '#8F6B2E' }) + `<ellipse cx="0" cy="1" rx="14" ry="5" fill="none" stroke="#8F6B2E" stroke-width="1.8"/>`;
}
function topBody() { // 나무 팽이: 옆에서 본 모습(윗면 무늬는 앱이 돌려요)
  const d = 'M-60 -74C-60 -40 -44 -22 -14 -6L0 4L14 -6C44 -22 60 -40 60 -74Z'; let s = pc(d, '#D79B5E', { sh: 'ps' });
  s += clip(d, `<path d="M-64 -56Q0 -34 64 -56V-42Q0 -18 -64 -42Z" fill="${K.red}"/><path d="M-64 -40Q0 -16 64 -40V-33Q0 -8 -64 -33Z" fill="#F3CE6E"/>` + [0, 1, 2].map((i) => line(`M${-40 + i * 9} ${-26 + i * 6}Q0 ${-8 + i * 5} ${40 - i * 9} ${-26 + i * 6}`, '#A9703C', 2)).join('') + '<path d="M-56 -74C-54 -44 -42 -26 -20 -12L-32 -12C-52 -26 -62 -50 -62 -74Z" fill="#fff" opacity=".28"/>');
  return s + pc('M-5 -4L0 8L5 -4Z', '#8C9399', { sh: 'pt', lip: false });
}
function whip() { return line('M-4 0Q-60 20 -110 -4T-196 14', '#EFE2C6', 7) + line('M-4 0Q-60 20 -110 -4T-196 14', '#B99A6B', 2, 'stroke-dasharray="7 7"') + line('M-196 14l-22 -8M-196 14l-24 4M-196 14l-18 14', '#D9C39A', 3) + pc(rr(-10, -9, 170, 18, 8), K.woodHi, { sh: 'ps' }) + [0, 1, 2, 3].map((i) => pc(rr(100 + i * 13, -10, 8, 20, 2), SD5[i], { sh: 'pt', lip: false })).join(''); }
function icePatch() { const d = 'M-250 -26C-262 -62 -170 -84 -90 -80C-10 -92 120 -90 190 -72C262 -62 270 -24 210 -8C130 12 -40 8 -120 4C-190 4 -240 -2 -250 -26Z'; return pc(d, '#C5DCE6', { sh: 'ps', edge: '#8FB0C0' }) + clip(d, line('M-190 -40Q-60 -70 70 -58M-110 -18Q30 -34 170 -40M-20 -74Q60 -78 140 -66', '#fff', 5, 'opacity=".75"') + line('M-160 -60l30 14l16 -10M90 -24l34 -12l10 12M10 -10l24 -10', '#9FC0CE', 2.4)) + [[-226, -52, 34], [206, -58, 30], [150, -4, 36], [-140, 0, 40]].map(([x, y, a]) => pc(`M${x - a} ${y}q${a * .4} ${-a * .5} ${a} ${-a * .34}q${a * .7} ${-a * .1} ${a} ${a * .34}q${-a} ${a * .3} ${-2 * a} 0Z`, K.snow, { sh: 'pt', edge: '#CDBFAE' })).join(''); }
function tuhoJar(front) { // 투호 항아리: 뒤쪽(입 안)과 앞쪽을 따로 구워 화살이 사이에 꽂혀요
  const B = 'M-34 -168C-32 -132 -40 -118 -66 -92C-92 -62 -78 -16 -48 0H48C78 -16 92 -62 66 -92C40 -118 32 -132 34 -168Z';
  if (!front) return pc(ell(0, -170, 44, 14), '#4E3329', { sh: 'pt' }) + [-1, 1].map((k) => pc(ell(k * 66, -168, 19, 8), '#4E3329', { sh: 'pt' })).join('');
  let s = [-1, 1].map((k) => pc(`M${k * 48} -166C${k * 50} -136 ${k * 48} -126 ${k * 34} -116L${k * 46} -100C${k * 70} -110 ${k * 82} -130 ${k * 84} -166Q${k * 66} -156 ${k * 48} -166Z`, '#8E5A41', { sh: 'ps' }) + pc(`M${k * 47} -169Q${k * 66} -156 ${k * 85} -169L${k * 85} -160Q${k * 66} -148 ${k * 47} -160Z`, '#B27A58', { sh: 'pt' })).join('');
  s += pc(B, '#7A4A36', { sh: 'ps' }) + clip(B, '<path d="M-90 -84Q0 -56 90 -84V-66Q0 -38 -90 -66Z" fill="#5E3627" opacity=".7"/><path d="M-62 -90C-80 -64 -72 -30 -52 -12L-40 -14C-58 -34 -62 -62 -46 -88Z" fill="#fff" opacity=".2"/>' + line('M-30 -140Q0 -132 30 -140M-32 -130Q0 -121 32 -130', '#5E3627', 3)) + [-30, 0, 30].map((x) => flower(x, -46 + Math.abs(x) * -.06, 8, '#E6CFA6')).join('');
  return s + pc('M-46 -174Q0 -152 46 -174L45 -160Q0 -138 -45 -160Z', '#9C664A', { sh: 'pt' });
}
function arrow(c) { return pc(rr(-108, -3.6, 190, 7.2, 3), '#C99763', { sh: 'pt' }) + pc('M78 -7L112 0L78 7Z', '#8C9399', { sh: 'pt' }) + pc('M-112 0L-124 -17L-66 -13L-54 0Z', c, { sh: 'pt' }) + pc('M-112 0L-124 17L-66 13L-54 0Z', shade(c, .18), { sh: 'pt' }) + [-102, -90, -78].map((x) => line(`M${x} -13l10 11M${x} 13l10 -11`, '#fff', 1.6, 'opacity=".6"')).join('') + pc(rr(58, -5, 10, 10, 2), '#F3CE6E', { sh: 'pt', lip: false }); }
function plank() { let s = pc('M-300 -14L-288 -26H288L300 -14V-2H-300Z', K.woodHi, { sh: 'ps' }) + `<path d="M-300 -13H300V-2H-300Z" fill="${K.wood}"/>` + [-19, -22].map((y, i) => line(`M${-280 + i * 40} ${y}H${270 - i * 60}`, '#A9764A', 1.8)).join(''); for (const k of [-1, 1]) s += pc(`M${k * 292} -25H${k * 216}L${k * 220} -14H${k * 300}Z`, k < 0 ? K.red : '#35507E', { sh: 'pt', lip: false }) + flower(k * 256, -19.500, 0, '#fff'); return s; }
function straw() { let s = pc('M-62 0C-74 -18 -58 -44 0 -46S74 -18 62 0Z', '#D9B877', { sh: 'ps', edge: '#9C7A3E' }); for (let i = 0; i < 13; i++) s += line(`M${-56 + i * 9.4} -3Q${-44 + i * 7.4} -34 ${-14 + i * 2.4} -44`, i % 2 ? '#B8924E' : '#EBD39C', 2.2); return s + line('M-56 -26Q0 -16 56 -26', '#8F6B3D', 6) + line('M-60 -11Q0 0 60 -11', '#8F6B3D', 6); }
function yutStick(flat) { // 윷가락: 배(평평한 쪽)는 하얗고, 등(둥근 쪽)에는 가위표가 있어요
  const d = 'M-17 -92Q0 -106 17 -92Q22 0 17 92Q0 106 -17 92Q-22 0 -17 -92Z'; if (flat) return pc(d, '#F4DFB4', { sh: 'ps', edge: '#A07A45' }) + clip(d, line('M-8 -88Q-4 0 -9 88M3 -90Q8 0 4 90M11 -70Q14 0 11 70', '#DDBF8A', 2.4)) + line('M-12 -84Q0 -92 12 -84', '#fff', 2, 'opacity=".8"');
  return pc(d, '#7D4E33', { sh: 'ps', edge: '#472A1B' }) + clip(d, '<path d="M-20 -100H-6Q-12 0 -6 100H-20Z" fill="#fff" opacity=".18"/><path d="M10 -100H22V100H10Q14 0 10 -100Z" fill="#3A2216" opacity=".28"/>') + [-52, 0, 52].map((y) => line(`M-9 ${y - 9}L9 ${y + 9}M9 ${y - 9}L-9 ${y + 9}`, '#F0D9A8', 4.6)).join('');
}
function strawMat() { // 멍석: 바닥에 깔린 모습
  const d = 'M-206 -84H206L262 0H-262Z'; let g = ''; for (let i = 1; i < 12; i++) { const y = -84 + i * 7, w = 206 + i * 4.7; g += line(`M${-w} ${y}H${w}`, i % 2 ? '#C9A565' : '#EBD39C', 2.6); } for (let i = -8; i <= 8; i++) g += line(`M${i * 25} -84L${i * 32} 0`, '#B8924E', 1.6, 'opacity=".6"');
  return pc(d, '#DDBE81', { sh: 'ps', edge: '#9C7A3E' }) + clip(d, g) + line('M-203 -81H203M-256 -4H256', K.red, 5) + [-1, 1].map((k) => Array.from({ length: 7 }, (_, i) => line(`M${k * (208 + i * 8)} ${-78 + i * 12}l${k * 11} 3`, '#C9A565', 3)).join('')).join('');
}
function boardPaper() { let s = pc(rr(-300, -300, 600, 600, 16), '#F7EBCF', { sh: 'ps', edge: '#B08A4E', w: 3 }) + `<path d="${rr(-280, -280, 560, 560, 8)}" fill="none" stroke="${K.red}" stroke-width="3"/><path d="${rr(-272, -272, 544, 544, 5)}" fill="none" stroke="#B08A4E" stroke-width="1.6"/>`; const r = rng(77); for (let i = 0; i < 60; i++) { const x = -260 + r() * 520, y = -260 + r() * 520; s += line(`M${f1(x)} ${f1(y)}q${f1(6 + r() * 14)} ${f1(-6 + r() * 12)} ${f1(16 + r() * 18)} ${f1(-4 + r() * 8)}`, '#DCC79A', 1.5, 'opacity=".7"'); } return s + [[-140, 0], [140, 0], [0, -140], [0, 140]].map(([x, y]) => `<g opacity=".28">${flower(x, y, 26, '#C8503F')}</g>`).join(''); }
function playSign() { // 놀이마당 깃대와 나무 간판
  let s = stoneBase(46, 12, 0, 61) + pc(rr(-6, -300, 12, 294, 3), K.wood, { sh: 'ps' }) + pc('M0 -324q14 12 0 26q-14 -14 0 -26Z', K.red, { sh: 'pt' });
  SD5.forEach((c, i) => { const y = -286 + i * 5; s += pc(`M6 ${y}C${40 + i * 10} ${y - 14 + i * 6} ${66 + i * 6} ${y + 26 + i * 9} ${112 - i * 4} ${y + 10 + i * 17}L${104 - i * 5} ${y + 24 + i * 17}C${64 + i * 4} ${y + 42 + i * 8} ${38 + i * 8} ${y + 4 + i * 7} 6 ${y + 14}Z`, c, { sh: 'pt' }); });
  return s + line('M-52 -176L0 -204L52 -176', K.woodLo, 4) + pc(rr(-74, -178, 148, 54, 6), K.woodHi, { sh: 'ps' }) + `<path d="${rr(-67, -171, 134, 40, 4)}" fill="none" stroke="${K.woodLo}" stroke-width="2"/><text x="0" y="-139" font-family="Song Myung" font-size="34" fill="#3A2216" text-anchor="middle">놀이마당</text>`;
}
function jegiStand() { let s = pc(rr(-70, -14, 140, 12, 3), K.wood, { sh: 'ps' }); for (const x of [-60, 60]) s += pc(rr(x - 5, -140, 10, 130, 2), K.wood, { sh: 'pt' }); s += pc('M-82 -140H82L70 -152H-70Z', K.tile, { sh: 'ps' }) + line('M-58 -96H58', K.woodLo, 6); [-38, 0, 38].forEach((x) => { s += line(`M${x} -96v14`, K.gold, 2.4) + at(x, -34, .62, jegi(), `rotate(${x * .1})`); }); return s; }
const spots = {
  jegi: () => jegiStand(),
  top: () => at(0, 4, .66, icePatch()) + at(-30, -14, .52, topBody() + `<ellipse cx="0" cy="-74" rx="60" ry="15" fill="#E8B77C" stroke="#8F5E40" stroke-width="2"/><ellipse cx="0" cy="-74" rx="38" ry="9" fill="${K.red}"/><ellipse cx="0" cy="-74" rx="18" ry="4.500" fill="#F3CE6E"/>`) + at(60, -10, .5, whip(), 'rotate(-8)'),
  tuho: () => at(0, 0, .74, tuhoJar(false)) + [[-12, -14], [6, 10], [48, 6]].map(([x, a], i) => at(x, -150, .7, arrow([K.red, '#35507E', K.red][i]), `rotate(${90 + a})`)).join('') + at(0, 0, .74, tuhoJar(true)),
  neol: () => at(0, 0, .74, straw()) + at(0, -34, .62, plank(), 'rotate(-7)'),
  yut: () => at(0, 0, .82, strawMat()) + at(-76, -34, .3, `<g transform="scale(1 .42)">${boardPaper()}</g>`) + [[62, -38, 64], [96, -22, 98], [128, -44, 40], [92, -52, 112]].map(([x, y, a], i) => at(x, y, .3, yutStick(i % 3 !== 1), `scale(1 .62) rotate(${a})`)).join(''),
};
module.exports = { jegi, topBody, whip, icePatch, tuhoJar, arrow, plank, straw, yutStick, strawMat, boardPaper, playSign, spots, screen, shelf, garnish, spoon, K, DEFS, shade, pc, clip, at, line, ell, rr, flower, rng, roof, door, stoneBase, pillar, hanokMain, hanokKitchen, gate, wallPiece, pineBig, pineSmall, persimmon, jars, jar, gamasot, pyeongsang, pavilion, lampPost, lantern, rock, reed, farRoofs, hills, cloud, crane, magpie, wave, island, cushion, envelope, coin, pouch, bowl, board, knife };
