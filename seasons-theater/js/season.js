// 계절 바꾸기: setSeason('봄'|'여름'|'가을'|'겨울')
// - CSS 변수 --season을 바꿔 버튼·장식·진행 표시 색이 바뀌어요.
// - 스크린 둘레 장식(SVG)이 1초 동안 부드럽게 바뀌어요.
import { SEASONS, START_SEASON, SIZES } from './config.js';

const listeners = new Set();
let current = null;

export function findSeason(nameOrId) {
  return SEASONS.find((s) => s.name === nameOrId || s.id === nameOrId) || null;
}

export function getSeason() {
  return current;
}

export function onSeasonChange(fn) {
  listeners.add(fn);
  if (current) fn(current);
}

export function setSeason(name) {
  const s = findSeason(name);
  if (!s) {
    console.warn(`계절 이름을 찾지 못했어요: ${name}`);
    return;
  }
  if (current && current.id === s.id) return;
  current = s;

  const root = document.documentElement;
  root.style.setProperty('--season', s.color);
  root.dataset.season = s.id;

  document.querySelectorAll('[data-decor]').forEach((el) => {
    el.classList.toggle('is-active', el.dataset.decor === s.id);
  });
  document.querySelectorAll('[data-set-season]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(findSeason(btn.dataset.setSeason)?.id === s.id));
  });
  document.querySelectorAll('[data-season-text]').forEach((el) => {
    el.textContent = el.dataset.seasonText === 'line' ? s.line : s.name;
  });
  listeners.forEach((fn) => fn(s));
}

export function initSeasons() {
  // 계절 색이 부드럽게 바뀌도록 --season을 "색" 변수로 등록해요.
  try {
    CSS.registerProperty({ name: '--season', syntax: '<color>', inherits: true, initialValue: SEASONS[0].color });
  } catch { /* 이미 등록됐거나 지원하지 않으면 그냥 바로 바뀌어요 */ }
  document.documentElement.style.setProperty('--fade', `${SIZES.seasonFadeMs}ms`);

  const holder = document.getElementById('decor');
  if (holder) holder.innerHTML = SEASONS.map((s) => decorSvg(s.id)).join('');

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-set-season]');
    if (btn) setSeason(btn.dataset.setSeason);
  });
  setSeason(START_SEASON);
}

/* ---------- 작은 계절 아이콘 (단추용) ---------- */
export function seasonIcon(id) {
  const icons = {
    spring: '<g fill="currentColor">' + [0, 72, 144, 216, 288].map((r) => `<ellipse cx="12" cy="6.6" rx="3.6" ry="4.8" transform="rotate(${r} 12 12)"/>`).join('') + '</g><circle cx="12" cy="12" r="2.4" fill="var(--icon-center, #fff)" opacity=".9"/>',
    summer: '<circle cx="12" cy="12" r="5" fill="currentColor"/>' + Array.from({ length: 8 }, (_, i) => `<line x1="12" y1="2" x2="12" y2="4.6" transform="rotate(${i * 45} 12 12)"/>`).join(''),
    autumn: `<path fill="currentColor" d="${MAPLE}" transform="translate(12 11) scale(.82)"/><line x1="12" y1="18" x2="12" y2="22.5"/>`,
    winter: Array.from({ length: 3 }, (_, i) => `<line x1="12" y1="2.5" x2="12" y2="21.5" transform="rotate(${i * 60} 12 12)"/>`).join('') +
      Array.from({ length: 6 }, (_, i) => `<path d="M9.6 4.6 12 6.8 14.4 4.6" fill="none" transform="rotate(${i * 60} 12 12)"/>`).join(''),
  };
  return `<svg class="season-icon" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="2" stroke-linecap="round">${icons[id]}</svg>`;
}

/* ---------- 스크린 둘레 장식 ----------
   그림판 크기 500×420. 아치 스크린은 x 50~450, 위쪽 반원(중심 250,250 / 반지름 200), 바닥 y 400. */
const CX = 250, CY = 250, BOTTOM = 400;
const f = (n) => Math.round(n * 10) / 10;
const MAPLE = 'M0-12 3-5 9-8 7-2 12 0 6 3 8 8 2 6 0 12-2 6-8 8-6 3-12 0-7-2-9-8-3-5Z';

// 아치 둘레를 따라가는 점: u는 왼쪽 바닥부터 잰 길이, r은 중심에서 떨어진 거리
function track(u, r) {
  const side = BOTTOM - CY;
  const arc = Math.PI * r;
  if (u < side) return { x: CX - r, y: BOTTOM - u, nx: -1, ny: 0, deg: 180 };
  if (u < side + arc) {
    const a = Math.PI - (u - side) / r;
    return { x: CX + r * Math.cos(a), y: CY - r * Math.sin(a), nx: Math.cos(a), ny: -Math.sin(a), deg: (a * 180) / Math.PI };
  }
  return { x: CX + r, y: CY + (u - side - arc), nx: 1, ny: 0, deg: 0 };
}
const trackLen = (r) => 2 * (BOTTOM - CY) + Math.PI * r;
const DEG = 180 / Math.PI;
const at = (deg, r) => [CX + r * Math.cos((deg * Math.PI) / 180), CY - r * Math.sin((deg * Math.PI) / 180)];

// 둘레를 따라 출렁이는 선
function wavyLine(r, amp, wave, from = 0, to = 1, phase = 0) {
  const L = trackLen(r);
  const pts = [];
  for (let u = L * from; u <= L * to; u += 4) {
    const p = track(u, r);
    const o = amp * Math.sin((u / wave) * Math.PI * 2 + phase);
    pts.push(`${f(p.x + p.nx * o)} ${f(p.y + p.ny * o)}`);
  }
  return 'M' + pts.join(' L');
}

// 여러 점을 부드럽게 잇는 선
function smooth(points) {
  let d = `M${f(points[0][0])} ${f(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i], p1 = points[i], p2 = points[i + 1], p3 = points[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

function blossom(x, y, s, rot = 0) {
  const petals = [0, 72, 144, 216, 288]
    .map((r) => `<ellipse cx="0" cy="-6.4" rx="4.8" ry="6.4" transform="rotate(${r})" class="d-season"/><ellipse cx="0" cy="-5" rx="1.8" ry="3" transform="rotate(${r})" class="d-cream" opacity=".55"/>`)
    .join('');
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${s})">${petals}<circle r="2.6" class="d-gold"/></g>`;
}

function leaf(x, y, s, rot, cls) {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${s})"><path d="${MAPLE}" class="${cls}"/><path d="M0 0V16" class="d-stem"/></g>`;
}

function decorSpring() {
  const left = smooth([[16, 412], [30, 340], at(170, 224), at(150, 232), at(130, 226), at(112, 236), at(100, 240)]);
  const right = smooth([[498, 118], at(20, 240), at(38, 232), at(56, 238), at(70, 232)]);
  const twigs = [
    smooth([at(162, 228), at(166, 250), at(160, 262)]),
    smooth([at(138, 230), at(134, 252), at(126, 260)]),
    smooth([at(118, 232), at(122, 214)]),
    smooth([at(42, 233), at(46, 254), at(52, 262)]),
  ];
  const flowers = [
    [180, 222, 1.1], [170, 236, 0.8], [160, 262, 1.25], [150, 232, 1], [140, 214, 0.8], [126, 260, 1.15],
    [120, 214, 0.9], [110, 238, 1.2], [100, 240, 0.85], [74, 232, 1.05], [62, 246, 0.8], [52, 262, 1.2],
    [40, 232, 1], [28, 246, 0.85], [18, 236, 1.1],
  ].map(([d, r, s], i) => { const [x, y] = at(d, r); return blossom(x, y, s, i * 23); }).join('');
  const sideFlowers = [[30, 318, 1.1], [26, 366, 0.8], [482, 150, 0.9]].map(([x, y, s], i) => blossom(x, y, s, i * 40)).join('');
  const fallen = [[60, 410, 20], [96, 404, -30], [420, 408, 50], [452, 396, -10], [470, 412, 70]]
    .map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="3" transform="rotate(${r} ${x} ${y})" class="d-season" opacity=".8"/>`).join('');
  return `<path d="${left}" class="d-branch" stroke-width="9"/><path d="${right}" class="d-branch" stroke-width="8"/>${twigs.map((d) => `<path d="${d}" class="d-branch" stroke-width="4"/>`).join('')}${flowers}${sideFlowers}${fallen}`;
}

function decorSummer() {
  // 아치 둘레 줄무늬 띠
  let stripes = '';
  const r1 = 207, r2 = 229;
  for (let a = 180, i = 0; a > 0; a -= 12, i++) {
    const b = a - 12;
    const [x1, y1] = at(a, r1), [x2, y2] = at(a, r2), [x3, y3] = at(b, r2), [x4, y4] = at(b, r1);
    stripes += `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}A${r2} ${r2} 0 0 1 ${f(x3)} ${f(y3)}L${f(x4)} ${f(y4)}A${r1} ${r1} 0 0 0 ${f(x1)} ${f(y1)}Z" class="${i % 2 ? 'd-cream' : 'd-season'}"/>`;
  }
  for (let y = CY, i = 1; y < BOTTOM; y += 25, i++) {
    const h = Math.min(25, BOTTOM - y);
    const cls = i % 2 ? 'd-cream' : 'd-season';
    stripes += `<rect x="${CX - r2}" y="${y}" width="${r2 - r1}" height="${h}" class="${cls}"/><rect x="${CX + r1}" y="${y}" width="${r2 - r1}" height="${h}" class="${cls}"/>`;
  }
  const waves = `<path d="${wavyLine(236, 4, 26)}" class="d-line-season" stroke-width="4"/><path d="${wavyLine(245, 3.5, 26, 0, 1, Math.PI)}" class="d-line-cream" stroke-width="3"/>`;
  const rays = Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="-36" x2="0" y2="-46" transform="rotate(${i * 30})"/>`).join('');
  const sun = `<g transform="translate(446 56)"><g class="d-line-gold" stroke-width="5">${rays}</g><circle r="28" class="d-gold"/><circle cx="-9" cy="-3" r="3" class="d-navy"/><circle cx="9" cy="-3" r="3" class="d-navy"/><path d="M-9 8Q0 16 9 8" class="d-line-navy" stroke-width="3"/></g>`;
  const corners = [0, 1, 2].map((k) => `<path d="M0 ${372 + k * 14} q12 -8 24 0 t24 0" class="${k % 2 ? 'd-line-cream' : 'd-line-season'}" stroke-width="3.5"/><path d="M452 ${372 + k * 14} q12 -8 24 0 t24 0" class="${k % 2 ? 'd-line-cream' : 'd-line-season'}" stroke-width="3.5"/>`).join('');
  return stripes + waves + sun + corners;
}

function decorAutumn() {
  const r = 218;
  const string = `<path d="${wavyLine(r, 5, 70)}" class="d-line-stem" stroke-width="3"/>`;
  const L = trackLen(r);
  const kinds = ['d-season', 'd-gold', 'd-dark'];
  let leaves = '';
  for (let u = 18, i = 0; u < L - 10; u += 30, i++) {
    const p = track(u, r);
    const o = 5 * Math.sin((u / 70) * Math.PI * 2);
    const out = i % 2 ? 10 : -6;
    const x = p.x + p.nx * (o + out), y = p.y + p.ny * (o + out);
    const outward = Math.atan2(p.ny, p.nx) * DEG + 90; // 잎 끝이 바깥을 봐요
    const rot = outward + (i % 2 ? 0 : 180) + ((i * 37) % 30) - 15;
    leaves += leaf(x, y, i % 3 === 1 ? 1.25 : 1.05, rot, kinds[i % 3]);
    if (i % 4 === 2) leaves += `<circle cx="${f(p.x + p.nx * 18)}" cy="${f(p.y + p.ny * 18)}" r="4.5" class="d-gold"/>`;
  }
  const pile = [[24, 404, -20, 'd-season'], [52, 412, 30, 'd-dark'], [448, 410, 15, 'd-gold'], [476, 402, -40, 'd-season']]
    .map(([x, y, rt, c]) => leaf(x, y, 0.9, rt, c)).join('');
  return string + leaves + pile;
}

function decorWinter() {
  const roofR = 222;
  const roof = `<path d="M${CX - roofR} ${BOTTOM + 6}V${CY}A${roofR} ${roofR} 0 0 1 ${CX + roofR} ${CY}V${BOTTOM + 6}" class="d-line-roof" stroke-width="24"/>`;
  // 지붕 위 눈: 바깥쪽은 몽글몽글, 안쪽은 지붕 선
  const outer = [], inner = [];
  for (let a = 172; a >= 8; a -= 2) {
    const bump = 4 + 5 * Math.abs(Math.sin((a * Math.PI) / 18));
    const lift = Math.sin((a * Math.PI) / 180);
    outer.push(at(a, 233 + bump * lift + 6 * lift));
    inner.push(at(a, 229));
  }
  const snow = `<path d="M${outer.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L')} L${inner.reverse().map(([x, y]) => `${f(x)} ${f(y)}`).join(' L')}Z" class="d-cream"/>`;
  const icicles = [62, 74, 86, 98, 110, 122].map((a, i) => {
    const [x, y] = at(a, 210);
    const h = 10 + (i % 3) * 5;
    return `<path d="M${f(x - 4)} ${f(y)}L${f(x + 4)} ${f(y)}L${f(x)} ${f(y + h)}Z" class="d-cream" opacity=".9"/>`;
  }).join('');
  // 털실 전구 줄
  const r = 203;
  const yarn = `<path d="${wavyLine(r, 5, 48)}" class="d-line-yarn" stroke-width="4" stroke-dasharray="7 3"/>`;
  const L = trackLen(r);
  const colors = ['d-season', 'd-gold', 'd-cream'];
  let bulbs = '';
  for (let u = 36, i = 0; u < L - 20; u += 48, i++) {
    const p = track(u + 12, r);
    const o = 5 * Math.sin(((u + 12) / 48) * Math.PI * 2) - 6;
    const x = p.x + p.nx * o, y = p.y + p.ny * o;
    const rot = Math.atan2(-p.ny, -p.nx) * DEG - 90; // 전구가 안쪽으로 매달려요
    bulbs += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><circle cy="9" r="11" class="${colors[i % 3]}" opacity=".35" filter="url(#w-glow)"/><rect x="-4" y="-3" width="8" height="6" rx="2" class="d-navy"/><ellipse cy="10" rx="6" ry="8.5" class="${colors[i % 3]}"/></g>`;
  }
  const flakes = [[24, 40, 1], [64, 18, 0.7], [470, 36, 0.9], [440, 14, 0.6], [16, 120, 0.6], [486, 110, 0.75]].map(([x, y, s]) =>
    `<g transform="translate(${x} ${y}) scale(${s})" class="d-line-cream" stroke-width="2.5">${[0, 60, 120].map((a) => `<line y1="-10" y2="10" transform="rotate(${a})"/>`).join('')}</g>`).join('');
  return `<defs><filter id="w-glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="4"/></filter></defs>${roof}${snow}${icicles}${yarn}${bulbs}${flakes}`;
}

// 상영관처럼 다른 곳에서도 스크린 둘레 장식을 쓰고 싶을 때
export function decorLayersHtml() {
  return SEASONS.map((s) => decorSvg(s.id).replace('class="decor-layer"', `class="decor-layer${current && current.id === s.id ? ' is-active' : ''}"`)).join('');
}

function decorSvg(id) {
  const body = { spring: decorSpring, summer: decorSummer, autumn: decorAutumn, winter: decorWinter }[id]();
  return `<svg class="decor-layer" data-decor="${id}" viewBox="0 0 500 420" aria-hidden="true" focusable="false">${body}</svg>`;
}
