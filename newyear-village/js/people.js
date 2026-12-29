// 치비 사람 그림: 고른 모습(여섯 숫자)과 자세로 종이 인형(SVG 글)을 만들어요.
// 모습 글자 = 얼굴 · 저고리 · 고름 색 · 아래옷 · 겉옷 · 머리 장식 (예: '000001')
(function (root) {
  const C = { ink: '#3E2F2A', pink: '#E0457B', red: '#A93F36', yellow: '#FFC83D', jade: '#36B5A2', navy: '#2B3F87', white: '#FFFFFF', skin: '#FFE3CF', hair: '#2A2430', gray: '#C9C6CE', skinEdge: '#D9A98F' };
  const GOREUM = ['#E0457B', '#2B3F87', '#36B5A2', '#F2B52E', '#7A4E9E', '#A93F36'];
  // 저고리: 바탕색, 색동 소매, 깃 색(없으면 고름 색)
  const JEOGORI = [
    { c: '#FBDD84', sd: 1 }, { c: '#C9EDE3', sd: 1 }, { c: '#FFD3DF' }, { c: '#DFD5F6' }, { c: '#FFFDF6' }, { c: '#BFD7F7', sd: 1 },
  ];
  const BOTTOM = [
    { k: 'skirt', c: '#E0457B', p: '#FFC83D' }, { k: 'skirt', c: '#4F62BE', p: '#DCE6FF' }, { k: 'skirt', c: '#36A08F', p: '#FFF1B8' },
    { k: 'pants', c: '#8FA7E3', p: '#FFC83D' }, { k: 'pants', c: '#D9C3A0', p: '#A93F36' }, { k: 'pants', c: '#7E6BB3', p: '#FFC83D' },
  ];
  // 겉옷: 없음, 배자(소매 없는 덧옷), 마고자(단추 덧저고리), 두루마기, 까치두루마기(색동 소매)
  const COAT = [null, { k: 'baeja', c: '#2B3F87' }, { k: 'magoja', c: '#B4483C' }, { k: 'duru', c: '#6E8FB8' }, { k: 'kkachi', c: '#3E7C80' }];
  const FACES = 7, HATS = 5;
  let uid = 0; const id = (p) => p + (++uid);
  const f1 = (n) => +n.toFixed(1);
  function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join(''); }
  const ell = (x, y, a, b) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`;
  // 종이 한 장(필터 없이 그림자 종이를 아래에 겹쳐요: 느린 태블릿에서도 빨라요)
  function pc(d, fill, o = {}) {
    const e = o.edge || shade(fill, -0.32), s = o.sh ?? 1;
    return (s ? `<path d="${d}" transform="translate(${1.3 * s} ${2.4 * s})" fill="#3A241A" stroke="#3A241A" stroke-width="2" stroke-linejoin="round" opacity=".17"/>` : '') +
      `<path d="${d}" fill="${fill}" stroke="${e}" stroke-width="${o.w ?? 1.7}" stroke-linejoin="round"/>` + (o.lip === false ? '' : `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.3" transform="translate(1 1.5)" stroke-linejoin="round"/>`);
  }
  // 손그림 조각(img/…webp)이 있으면 그 조각으로 옷을 입혀요. SVG 글 사이에 표시를 끼워 두면 core.js 가 차례대로 겹쳐 그려요
  const SEP = '\u0001', has = (n) => !!(root.NY && root.NY.ART && root.NY.ART[n]), put = (o) => SEP + JSON.stringify(o) + SEP;
  const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]].map((v) => +v.toFixed(4));
  // 세 점을 세 점으로 옮기는 행렬
  const aff = ([a, b, c], [A, B, D]) => { const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - a[0], c[1] - a[1]], k = u[0] * v[1] - u[1] * v[0], U = [B[0] - A[0], B[1] - A[1]], V = [D[0] - A[0], D[1] - A[1]], m0 = (U[0] * v[1] - V[0] * u[1]) / k, m2 = (V[0] * u[0] - U[0] * v[0]) / k, m1 = (U[1] * v[1] - V[1] * u[1]) / k, m3 = (V[1] * u[0] - U[1] * v[0]) / k; return [m0, m1, m2, m3, A[0] - m0 * a[0] - m2 * a[1], A[1] - m1 * a[0] - m3 * a[1]].map((q) => +q.toFixed(4)); };
  // 모양 d 를 천 n 으로 채우기. box = [왼쪽, 위, 너비, 높이]
  const SEAT = 'M-27 -62C-40 -52 -58 -44 -69 -32C-77 -22 -74 -9 -61 -5C-48 -1 -36 -3 -26 -1C-16 3 -8 4 0 2C8 4 16 3 26 -1C36 -3 48 -1 61 -5C74 -9 77 -22 69 -32C58 -44 40 -52 27 -62Z', LAP = 'M-28 -84C-37 -60 -60 -42 -72 -26C-78 -14 -66 -8 -50 -9C-36 -8 -30 -13 -18 -10C-8 -7 4 -7 14 -11C26 -13 38 -7 52 -9C68 -8 78 -15 72 -26C60 -42 37 -60 28 -84Z', fit = (n, [x, y, w, h]) => { const b = root.NY.ART[n], a = w / (b[2] - b[0]), c = h / (b[3] - b[1]); return [a, 0, 0, c, x - b[0] * a, y - b[1] * c]; };
  const fab = (n, d, [x, y, w, h], edge) => { const b = root.NY.ART[n]; return put({ n, clip: d, m: [w / (b[2] - b[0]), 0, 0, h / (b[3] - b[1]), x - b[0] * w / (b[2] - b[0]), y - b[1] * h / (b[3] - b[1])] }) + `<path d="${d}" fill="none" stroke="${edge}" stroke-width="1.700" stroke-linejoin="round"/>`; };
  const at = (x, y, s, inner, ex = '') => { const g = (t) => (t ? `<g transform="translate(${x} ${y}) scale(${s}) ${ex}">${t}</g>` : ''); if (!inner.includes(SEP)) return g(inner); const q = /rotate\((-?[\d.]+)\)/.exec(ex), R = q ? +q[1] * Math.PI / 180 : 0, T = [s * Math.cos(R), s * Math.sin(R), -s * Math.sin(R), s * Math.cos(R), x, y]; return inner.split(SEP).map((t, i) => { if (!(i % 2)) return g(t); const o = JSON.parse(t); if (o.clip) o.cm = o.cm ? mul(T, o.cm) : T; else o.m = mul(T, o.m || [1, 0, 0, 1, 0, 0]); return put(o); }).join(''); };
  const clip = (d, inner) => { const c = id('k'); return `<clipPath id="${c}"><path d="${d}"/></clipPath><g clip-path="url(#${c})">${inner}</g>`; };
  function flower(x, y, r, col) { let s = ''; for (let i = 0; i < 5; i++) { const a = i * 72 * Math.PI / 180; s += `<circle cx="${f1(x + Math.sin(a) * r * .8)}" cy="${f1(y - Math.cos(a) * r * .8)}" r="${f1(r * .58)}" fill="${col}"/>`; } return s + `<circle cx="${x}" cy="${y}" r="${f1(r * .42)}" fill="#fff"/>`; }

  function parse(code) {
    const c = /^[0-6]{6}$/.test(code || '') ? code : '000001', n = (i, m) => Math.min(m - 1, +c[i]);
    return { ji: n(1, 6), bi: n(3, 6), ci: n(4, 5), f: n(0, FACES), j: JEOGORI[n(1, 6)], g: GOREUM[n(2, 6)], b: BOTTOM[n(3, 6)], c: COAT[n(4, 5)], h: n(5, HATS) };
  }

  // ---------- 얼굴 ----------
  function face(o) {
    let s = '';
    if (o.eyes === 'smile') for (const x of [-20, 20]) s += `<path d="M${x - 8} 5q8 -9 16 0" fill="none" stroke="#2A2238" stroke-width="3.4" stroke-linecap="round"/>`;
    else for (const x of [-20, 20]) s += `<ellipse cx="${x}" cy="4" rx="7.4" ry="9.6" fill="#2A2238"/><circle cx="${x + 2.6}" cy="0" r="3" fill="#fff"/><circle cx="${x - 2.4}" cy="7.6" r="1.5" fill="#fff" opacity=".8"/>`;
    s += `<path d="M-28 -12q8 -5 15 -1M28 -12q-8 -5 -15 -1" stroke="${o.brow || '#3a2f3c'}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
    s += `<ellipse cx="-31" cy="17" rx="8" ry="5" fill="#FF8FA0" opacity=".55"/><ellipse cx="31" cy="17" rx="8" ry="5" fill="#FF8FA0" opacity=".55"/>`;
    s += o.mouth === 'big' ? '<path d="M-9 15q9 3 18 0q-1 13 -9 13t-9 -13Z" fill="#C8375A"/><path d="M-5 25q5 -4 10 0q-5 5 -10 0Z" fill="#FF9DAE"/>' : '<path d="M-7 17q7 7 14 0" fill="none" stroke="#B8405A" stroke-width="2.8" stroke-linecap="round"/>';
    if (o.glasses) s += '<g fill="none" stroke="#6B5A48" stroke-width="2.6"><circle cx="-20" cy="4" r="13.5"/><circle cx="20" cy="4" r="13.5"/><path d="M-6.5 3q6.500 -4 13 0"/></g>';
    return s;
  }
  // 얼굴 종류: 0 땋은 머리 1 짧은 머리 2 단발 3 쪽진 머리 4 곱슬 짧은 머리 5 할머니 6 할아버지
  const hairOf = (f) => (f >= 5 ? C.gray : f === 4 ? '#4A3428' : f === 2 ? '#3B2A26' : C.hair);
  const FRONT = {
    part: 'M0 -46C-34 -50 -52 -28 -49 4C-40 -4 -22 -14 0 -38C22 -14 40 -4 49 4C52 -28 34 -50 0 -46Z',
    crop: 'M-49 0C-54 -56 54 -56 49 0C44 -8 40 -16 34 -20C24 -14 10 -14 2 -22C-8 -12 -28 -12 -36 -18C-42 -14 -46 -8 -49 0Z',
    bang: 'M-50 6C-56 -58 56 -58 50 6C46 2 44 -6 42 -13Q0 -25 -42 -13C-44 -6 -46 2 -50 6Z',
    curl: 'M-50 2C-60 -10 -54 -28 -44 -32C-42 -48 -24 -54 -12 -48C-4 -58 16 -56 20 -47C34 -50 46 -38 45 -30C56 -24 58 -8 50 2C44 0 42 -8 40 -14C32 -8 24 -12 20 -18C12 -10 0 -12 -4 -19C-12 -10 -24 -10 -28 -17C-36 -12 -44 -6 -50 2Z',
  };
  function head(p, o) {
    const H = hairOf(p.f), back = o.back, f = p.f; let s = '';
    if (has('f' + f + '_f')) { // 손그림 얼굴: 표정마다 한 장
      if (back) return p.h === 3 ? bokgeon(true) : put({ n: 'f' + f + '_b' }) + hatBack(p.h);
      return put({ n: 'f' + f + (o.big ? '_o' : o.smile ? '_s' : '_f'), ...(p.h === 3 ? { clip: 'M-60 -40H60V20C52 34 40 44 30 80H-30C-40 44 -52 34 -60 20Z' } : p.h ? { clip: 'M-70 -' + [0, 66, 50, 40, 46][p.h] + 'H70V80H-70Z' } : {}) }) + hatFront(p.h);
    }
    const cap = 'M-50 -4C-54 -56 54 -56 50 -4C50 34 28 46 0 46S-50 34 -50 -4Z';
    if (back) {
      if (p.h === 3) return bokgeon(true);
      s += pc(f === 4 ? 'M-50 0C-62 -14 -54 -34 -42 -36C-34 -54 -10 -56 0 -50C12 -58 36 -52 42 -36C54 -32 62 -14 50 0C52 26 28 46 0 46S-52 26 -50 0Z' : f === 2 ? 'M-51 -4C-56 -58 56 -58 51 -4C53 26 50 46 40 50H-40C-50 46 -53 26 -51 -4Z' : cap, H);
      if (f === 0) s += `<path d="M0 -46V44" stroke="${shade(H, .28)}" stroke-width="2"/>` + pc('M-11 34q11 10 22 0l-2 18q8 8 0 18q6 8 -1 17l-8 8l-8 -8q-7 -9 -1 -17q-8 -10 0 -18Z', H) + (has('b0_p') ? silk('M-12 82q12 -8 24 0l6 30l-18 -8l-18 8Z', [-20, 76, 40, 38]) : pc('M-12 82q12 -8 24 0l6 30l-18 -8l-18 8Z', C.pink));
      else if (f === 3 || f === 5) s += pc(ell(0, 30, 22, 15), H) + (has('spoon') ? pin(0, 30, 68, 0, f === 5) : `<path d="M-32 30h64" stroke="${f === 5 ? '#8FB8AE' : C.yellow}" stroke-width="5" stroke-linecap="round"/>`);
      else s += `<path d="M-30 -30q30 -16 60 0" stroke="${shade(H, .25)}" stroke-width="2.4" fill="none"/>`;
      return s + hatBack(p.h);
    }
    // 뒷머리(복건을 쓰면 머리를 안으로 넣어요)
    if (p.h === 3 && has('h3_k')) s += pc('M-46 0C-50 -50 50 -50 46 0C46 14 42 22 34 26H-34C-42 22 -46 14 -46 0Z', H);
    else if (f === 0) s += pc('M-54 -2C-60 -62 60 -62 54 -2C56 20 48 34 34 38H-34C-48 34 -56 20 -54 -2Z', H);
    else if (f === 2) s += pc('M-55 -2C-62 -64 62 -64 55 -2C57 26 54 44 44 48H-44C-54 44 -57 26 -55 -2Z', H);
    else if (f === 3 || f === 5) s += (p.h === 0 || p.h === 1 ? pc(ell(0, -49, 18, 12), H) : '') + pc('M-53 0C-58 -60 58 -60 53 0C52 20 44 30 34 34H-34C-44 30 -52 20 -53 0Z', H);
    else s += pc('M-52 0C-58 -60 58 -60 52 0C52 16 46 24 38 26H-38C-46 24 -52 16 -52 0Z', H);
    // 귀와 얼굴
    for (const x of [-47, 47]) s += `<ellipse cx="${x}" cy="8" rx="8" ry="10" fill="${C.skin}" stroke="${C.skinEdge}" stroke-width="1.4"/>`;
    s += pc('M-46 2C-48 -44 48 -44 46 2C46 30 26 44 0 44S-46 30 -46 2Z', C.skin, { edge: C.skinEdge });
    s += face({ eyes: o.smile || f >= 5 ? 'smile' : 'open', mouth: o.big ? 'big' : '', brow: f >= 5 ? '#9A95A0' : null, glasses: f === 5 });
    s += pc(FRONT[f === 0 || f === 3 || f === 5 ? 'part' : f === 2 ? 'bang' : f === 4 ? 'curl' : 'crop'], H);
    if (f === 6) s += pc('M-31 20q31 17 62 0q-3 32 -31 41q-28 -9 -31 -41Z', '#EDEAEE', { edge: '#AFA9B5' }) + '<path d="M-14 24q7 -6 14 0q7 -6 14 0" stroke="#AFA9B5" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M-6 30q6 4 12 0" stroke="#B8405A" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M-10 40q2 8 7 13M10 40q-2 8 -7 13" stroke="#C9C4CE" stroke-width="2" fill="none"/>';
    return s + hatFront(p.h);
  }
  function hatFront(h) {
    if (h && has('h' + h)) return put({ n: 'h' + h });
    if (h === 1) return `<path d="M-50 -12Q-34 -38 -9 -41M50 -12Q34 -38 9 -41" stroke="#8E2A4E" stroke-width="7" fill="none"/><path d="M-50 -12Q-34 -38 -9 -41M50 -12Q34 -38 9 -41" stroke="${C.pink}" stroke-width="5" fill="none"/>` + pc('M-7 -54q7 -6 14 0v15q-7 5 -14 0Z', C.pink) + pc(ell(0, -38, 12, 9.500), C.yellow) + `<circle cx="0" cy="-38" r="4" fill="${C.pink}"/>`;
    if (h === 2) return pc('M-58 12C-65 -68 65 -68 58 12C51 16 46 9 45 -2C40 -30 22 -36 0 -28C-22 -36 -40 -30 -45 -2C-46 9 -51 16 -58 12Z', '#33426E') + pc(ell(0, -56, 9, 7), C.pink) + `<path d="M-34 -37l6 -6l6 6l-6 6ZM22 -37l6 -6l6 6l-6 6Z" fill="${C.yellow}"/><path d="M-45 -2C-40 -30 -22 -36 0 -28C22 -36 40 -30 45 -2" stroke="#F4E6C8" stroke-width="3" fill="none"/><path d="M-51 13v20M51 13v20" stroke="${C.pink}" stroke-width="4" stroke-linecap="round"/><circle cx="-51" cy="34" r="4" fill="${C.yellow}"/><circle cx="51" cy="34" r="4" fill="${C.yellow}"/>`;
    if (h === 3) return bokgeon(false);
    if (h === 4) return pc(ell(0, -33, 80, 13.500), '#2B2833') + pc('M-30 -36L-25 -78q25 -8 50 0L30 -36q-30 9 -60 0Z', '#38343F') + '<path d="M-29 -46q29 9 58 0" stroke="#57515F" stroke-width="3" fill="none"/><path d="M-40 -26Q-42 20 -18 46M40 -26Q42 20 18 46" stroke="#4A4452" stroke-width="2.4" fill="none"/>' + [[-41, 0], [-37, 18], [41, 0], [37, 18]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#E7B45A"/>`).join('');
    return '';
  }
  function hatBack(h) {
    if (has('h' + h + '_b') && h < 3) return put({ n: 'h' + h + '_b' });
    if (h === 1 && has('b0_p')) return silk('M-49 -24Q0 -51 49 -24L48 -17Q0 -44 -48 -17Z', [-50, -50, 100, 36]);
    if (h === 2 && has('h2_p')) return fab('h2_p', 'M-56 14C-64 -66 64 -66 56 14C40 24 20 14 0 6C-20 14 -40 24 -56 14Z', [-62, -62, 124, 84], '#1B2340');
    if (h === 4 && has('h4_b')) return put({ n: 'h4_b' });
    if (h === 1) return `<path d="M-48 -22Q0 -48 48 -22" stroke="${C.pink}" stroke-width="5" fill="none"/>`;
    if (h === 2) return pc('M-56 14C-64 -66 64 -66 56 14C40 24 20 14 0 6C-20 14 -40 24 -56 14Z', '#33426E') + pc(ell(0, -55, 9, 7), C.pink) + `<path d="M-6 -20l6 -6l6 6l-6 6Z" fill="${C.yellow}"/>`;
    if (h === 4) return pc('M-30 -38L-25 -78q25 -8 50 0L30 -38Z', '#38343F') + pc(ell(0, -33, 80, 13.500), '#2B2833');
    return '';
  }
  function bokgeon(back) {
    const k = '#2F3350';
    if (back && has('h3_b')) return put({ n: 'h3_b' });
    if (back && has('h3_p')) return fab('h3_p', 'M-54 6C-60 -64 60 -64 54 6L42 88H-42Z', [-60, -60, 120, 150], '#15182B') + `<path d="M0 -44V84" stroke="#15182B" stroke-width="1.600" opacity=".7"/><path d="M-54 2Q0 22 54 2" stroke="#D9A94E" stroke-width="3" fill="none"/>`;
    if (back) return pc('M-54 6C-60 -64 60 -64 54 6L42 88H-42Z', k) + `<path d="M0 -44V84" stroke="${shade(k, .2)}" stroke-width="2"/><path d="M-54 2Q0 22 54 2" stroke="${C.yellow}" stroke-width="3.5" fill="none"/>`;
    return pc('M-56 18C-64 -68 64 -68 56 18C50 20 46 10 45 -4C36 -28 20 -30 0 -30S-36 -28 -45 -4C-46 10 -50 20 -56 18Z', k) + `<path d="M-43 -9C-34 -31 34 -31 43 -9" stroke="${C.yellow}" stroke-width="3" fill="none"/><path d="M-10 -42q10 -6 20 0" stroke="${shade(k, .35)}" stroke-width="2.4" fill="none"/>`;
  }

  // 비녀(놋쇠 손그림을 막대로), 옥비녀는 빛깔만 입혀요. (x, y) 가운데, 길이 w, 기울기
  const pin = (x, y, w, deg, jade) => { const k = w / 170, a = deg * Math.PI / 180, c = Math.cos(a) * k, q = Math.sin(a) * k; return put({ n: 'spoon', clip: 'M-12 -40H170V40H-12Z', cm: [c, q, -q * 1.15, c * 1.15, x - 74 * c, y - 74 * q], ...(jade ? { tint: '#9CCFBE' } : {}) }) + `<circle cx="${f1(x - w * .5 * Math.cos(a))}" cy="${f1(y - w * .5 * Math.sin(a))}" r="4.600" fill="${jade ? '#8FC4B2' : '#D9A441'}" stroke="${jade ? '#4F7F70' : '#7A5320'}" stroke-width="1.200"/><circle cx="${f1(x - w * .5 * Math.cos(a) - 1.4)}" cy="${f1(y - w * .5 * Math.sin(a) - 1.6)}" r="1.400" fill="#fff" opacity=".7"/>`; };
  const silk = (d, box) => fab('b0_p', d, box, '#7A2440');

  // ---------- 몸 ----------
  const SD = [C.pink, C.yellow, C.jade, C.white, C.navy];
  function stripes(d, pose) {
    let s = '';
    for (let i = 0; i < 5; i++) s += pose === 'up' ? `<path d="M${30 + i * 9} -140v100" stroke="${SD[i]}" stroke-width="9.500" transform="rotate(40 ${30 + i * 9} -90)"/>` : pose === 'hold' ? `<path d="M${48 - i * 8} -96v70" stroke="${SD[i]}" stroke-width="8.500"/>` : `<path d="M10 ${-72 + i * 9}h70" stroke="${SD[i]}" stroke-width="9.500" transform="rotate(-24 40 ${-72 + i * 9})"/>`;
    return clip(d, s);
  }
  // 손그림 소매: 어깨, 겨드랑이, 소매 끝을 자세에 맞는 자리로 옮겨요
  const SRC = [[17, -90], [19, -60], [55, -26]], UP = [[16, -82], [46, -80], [73, -122]], HOLD = [[56, -92], [22, -100], [3, -49]], HD = 'M16 -88C44 -86 55 -66 51 -50C38 -36 20 -36 0 -40L-1 -58C16 -56 24 -60 22 -68Z';
  function sleeve(sx, col, sd, pose, key) {
    if (key && pose === 'hold' && has(key + '_h')) return put({ n: key + '_h', m: [sx, 0, 0, 1, 0, 0] });
    if (key && has(key + '_s')) {
      if (pose === 'hold') return put({ n: key + '_p', clip: HD, cm: [sx, 0, 0, 1, 0, 0], m: [1, 0, 0, 1.3, -4, -90] }) + put({ n: key + '_s', clip: HD, cm: [sx, 0, 0, 1, 0, 0], m: aff(SRC, HOLD) }) + `<path transform="scale(${sx} 1)" d="${HD}" fill="none" stroke="${shade(col || '#8F7A60', -.45)}" stroke-width="1.700" stroke-linejoin="round"/>`;
      const hand = pose === 'up' ? [78, -124] : [58, -19]; return (has('palm') && pose === 'up' ? put({ n: 'palm', clip: 'M-60 -60H60V27H-60Z', cm: mul([sx, 0, 0, 1, 0, 0], [.31, .2, -.2, .31, 76, -128]) }) : has('hand') ? put({ n: 'hand', m: mul([sx, 0, 0, 1, 0, 0], pose === 'up' ? [-.5, -.8, .8, -.5, hand[0], hand[1] - 1] : [.9, -.35, .35, .9, hand[0], hand[1] + 1]) }) : `<circle cx="${hand[0] * sx}" cy="${hand[1]}" r="8.500" fill="${C.skin}" stroke="${C.skinEdge}" stroke-width="1.500"/>`) + put({ n: key + '_s', m: mul([sx, 0, 0, 1, 0, 0], pose === 'up' ? aff(SRC, UP) : [1, 0, 0, 1, 0, 0]) });
    }
    let d, cuff, hand;
    if (pose === 'up') { d = 'M14 -86C34 -92 52 -108 60 -124L80 -108C74 -80 52 -60 24 -58Z'; cuff = 'M60 -124L68 -134L90 -116L80 -108Z'; hand = [80, -128]; }
    else if (pose === 'hold') { d = 'M16 -86C44 -84 54 -64 50 -48C38 -36 22 -36 6 -40L6 -58C20 -56 26 -60 24 -68Z'; cuff = 'M6 -58L-2 -58L-2 -40L6 -40Z'; hand = null; }
    else { d = 'M16 -87C40 -84 56 -62 62 -40C54 -28 42 -26 34 -28C30 -44 24 -54 18 -60Z'; cuff = 'M62 -40L64 -30C54 -20 42 -18 35 -19L34 -28C42 -26 54 -28 62 -40Z'; hand = [50, -16]; }
    return `<g transform="scale(${sx} 1)">` + (hand ? `<circle cx="${hand[0]}" cy="${hand[1]}" r="8.500" fill="${C.skin}" stroke="${C.skinEdge}" stroke-width="1.500"/>` : '') + pc(d, col) + (sd ? stripes(d, pose) : '') + pc(cuff, C.white) + '</g>';
  }
  // 제기 차는 다리: 무릎을 벌리고 발 안쪽을 위로
  const kickLeg = (p) => pc('M10 -34C24 -44 46 -44 54 -34C58 -26 50 -20 40 -22L18 -30Z', p.b.k === 'pants' ? p.b.c : '#FFFDF6') + pc('M46 -26C40 -40 22 -46 8 -44C0 -42 0 -34 8 -32C20 -30 30 -24 36 -18Z', '#FFFDF6') + pc('M20 -46C10 -52 -8 -52 -14 -44C-16 -36 -4 -32 10 -33L20 -36Z', p.b.k === 'skirt' ? '#E0457B' : '#5B4A63');
  function legs(p, sit, kick) {
    const b = p.b, c = b.c, art = has('b' + p.bi); let s = '';
    if (sit && art) { const d = 'M-28 -62C-46 -50 -72 -34 -70 -14C-56 0 56 0 70 -14C72 -34 46 -50 28 -62Z'; return b.k === 'skirt' ? put({ n: 'b' + p.bi, m: [1.22, 0, 0, .93, 0, 2] }) : has('seat_f') ? put({ n: 'b' + p.bi + '_p', clip: SEAT, m: fit('b' + p.bi + '_p', [-78, -64, 156, 70]) }) + put({ n: 'seat_f' }) : fab('b' + p.bi + '_p', d, [-74, -64, 148, 66], shade(c, -.4)) + `<path d="M-52 -22Q-20 -34 0 -14Q20 -34 52 -22M0 -14V-4" stroke="${shade(c, -.35)}" stroke-width="2" fill="none" opacity=".7"/>`; }
    if (sit) { // 앉은 모습: 아래옷이 넓게 퍼져요
      s += pc(b.k === 'skirt' ? 'M-27 -64C-44 -48 -74 -34 -78 -12C-60 2 60 2 78 -12C74 -34 44 -48 27 -64Z' : 'M-28 -62C-46 -50 -72 -34 -70 -14C-56 0 56 0 70 -14C72 -34 46 -50 28 -62Z', c);
      s += `<g stroke="${shade(c, -.22)}" stroke-width="2" fill="none" opacity=".8">` + (b.k === 'skirt' ? '<path d="M-18 -58Q-34 -34 -50 -8M-6 -58Q-12 -32 -16 -5M6 -58Q12 -32 16 -5M18 -58Q34 -34 50 -8"/>' : '<path d="M-52 -22Q-20 -34 0 -14Q20 -34 52 -22M0 -14V-4"/>') + '</g>';
      if (b.k === 'skirt') s += [-52, -26, 0, 26, 52].map((x, i) => flower(x, -13 + (i % 4 ? 2 : 0), 5.4, b.p)).join('');
      return s;
    }
    const shoe = b.k === 'skirt' ? '#E0457B' : '#5B4A63';
    if (kick && has('foot')) s += put({ n: 'foot' }); const sn = b.k === 'skirt' ? 'shoe_r' : 'shoe_n'; if (has(sn)) s += put({ n: sn }) + (kick ? '' : put({ n: sn, m: [-1, 0, 0, 1, 0, 0] })); else s += pc('M-26 -6q-2 -10 10 -10q12 0 12 10v5h-22Z', shoe) + (kick ? '' : pc('M4 -6q0 -10 12 -10q12 0 10 10v5h-22Z', shoe));
    if (art) return s + put({ n: 'b' + p.bi });
    if (b.k === 'skirt') {
      s += pc('M-27 -72C-36 -48 -62 -30 -64 -8C-50 -2 -38 -7 -26 -4C-12 0 12 0 26 -4C38 -7 50 -2 64 -8C62 -30 36 -48 27 -72Z', c);
      s += `<g stroke="${shade(c, -.22)}" stroke-width="2" fill="none" opacity=".8"><path d="M-18 -66Q-24 -34 -38 -10M-6 -66Q-8 -34 -12 -8M6 -66Q8 -34 12 -8M18 -66Q24 -34 38 -10"/></g>`;
      s += [-48, -24, 0, 24, 48].map((x, i) => flower(x, -15 - (i % 2) * 3, 5.200, b.p)).join('');
    } else {
      s += pc('M-28 -66C-40 -46 -40 -24 -30 -14H-4L0 -42L4 -14H30C40 -24 40 -46 28 -66Z', c) + `<path d="M-18 -60Q-22 -38 -18 -22M18 -60Q22 -38 18 -22" stroke="${shade(c, -.2)}" stroke-width="2" fill="none" opacity=".8"/>`;
      s += pc('M-31 -20h28v7h-28Z', b.p) + pc('M3 -20h28v7h-28Z', b.p);
    }
    return s;
  }
  // 고름
  const knot = (g) => (has('goreum') ? put({ n: 'goreum', tint: g }) : pc('M4 -70q12 -8 18 -1q-5 8 -17 5Z', g) + pc('M2 -67L10 -67L15 -26L6 -22Z', g) + pc('M8 -67L16 -68L26 -34L18 -30Z', g));
  function body(p, o) { // o: pose stand|up|hold, back, sit
    const j = p.j, co = p.c, long = co && (co.k === 'duru' || co.k === 'kkachi'), over = co && co.k !== 'baeja';
    const top = over ? co.c : j.c, sd = co ? (co.k === 'kkachi' || (co.k === 'baeja' && j.sd)) : j.sd;
    const key = over ? 'c' + p.ci : 'j' + p.ji, art = has(key + '_t'), TOP = 'M-27 -90Q0 -98 27 -90L31 -58Q0 -49 -31 -58Z', dark = shade(top, -.4);
    const sl = () => sleeve(-1, top, sd, o.pose, key) + sleeve(1, top, sd, o.pose, key);
    let s = legs(p, o.sit, o.kick);
    if (long && art) { const d = o.sit ? 'M-28 -84C-36 -58 -62 -40 -68 -22C-40 -8 40 -8 68 -22C62 -40 36 -58 28 -84Z' : 'M-28 -88C-34 -60 -48 -36 -50 -20C-30 -11 30 -11 50 -20C48 -36 34 -60 28 -88Z'; if (o.sit && has('lap_f')) s += put({ n: key + '_p', clip: LAP, m: fit(key + '_p', [-80, -86, 160, 82]) }) + put({ n: 'lap_f' }); else if (o.back && has('tail_f')) s += put({ n: key + '_p', clip: d, m: fit(key + '_p', [-52, -90, 104, 78]) }) + put({ n: 'tail_f' }); else if (o.sit || o.back) s += fab(key + '_p', d, o.sit ? [-70, -86, 140, 76] : [-52, -90, 104, 78], dark) + `<path d="M${o.back ? 0 : 5} -58Q${o.back ? 0 : 8} -34 ${o.back ? 0 : 6} -14" stroke="${dark}" stroke-width="2" fill="none" opacity=".6"/>`; } else if (long) s += o.sit ? pc('M-28 -84C-36 -58 -62 -40 -68 -22C-40 -8 40 -8 68 -22C62 -40 36 -58 28 -84Z', co.c) + `<path d="M4 -58Q8 -34 6 -15" stroke="${shade(co.c, -.24)}" stroke-width="2.200" fill="none"/>` : pc('M-28 -88C-34 -60 -48 -36 -50 -20C-30 -11 30 -11 50 -20C48 -36 34 -60 28 -88Z', co.c) + `<path d="M5 -58Q8 -34 6 -14" stroke="${shade(co.c, -.24)}" stroke-width="2.200" fill="none"/>`;
    if (o.kick && !has('foot')) s += kickLeg(p);
    if (o.pose !== 'hold') s += sl();
    if (!art) s += pc(TOP, top); else if (o.back) s += has('back_f') ? put({ n: key + '_p', clip: TOP, m: fit(key + '_p', [-32, -98, 64, 48]) }) + put({ n: 'back_f' }) : fab(key + '_p', TOP, [-32, -98, 64, 48], dark); else s += put(long && o.sit ? { n: key + '_t', clip: 'M-40 -110H40V-54Q0 -44 -40 -54Z' } : { n: key + '_t' });
    if (o.back) {
      s += '<path d="M-14 -94Q0 -82 14 -94" stroke="#fff" stroke-width="4.500" fill="none"/>';
      if (co && co.k === 'baeja') s += (has('c1_p') ? fab('c1_p', 'M-25 -91Q0 -84 25 -91L30 -52Q0 -44 -30 -52Z', [-32, -92, 64, 46], shade(co.c, -.4)) : pc('M-25 -91Q0 -84 25 -91L30 -52Q0 -44 -30 -52Z', co.c)) + '<path d="M-30 -52Q0 -44 30 -52" stroke="#F3E8D2" stroke-width="5" fill="none"/>';
    } else {
      if (art) { if (co && co.k === 'baeja') s += has('c1_t') ? put({ n: 'c1_t' }) : ''; else if (!co || co.k !== 'magoja') s += knot(p.g); }
      else if (co && co.k === 'magoja') { // 고름 없이 단추
        s += `<path d="M-13 -95L0 -72L13 -95" stroke="#fff" stroke-width="5" fill="none" stroke-linejoin="round"/><path d="M0 -72V-54" stroke="${shade(co.c, -.3)}" stroke-width="2.400"/><circle cx="0" cy="-67" r="3.600" fill="#F2B95A" stroke="#9C6B22" stroke-width="1.200"/><circle cx="0" cy="-57" r="3.600" fill="#F2B95A" stroke="#9C6B22" stroke-width="1.200"/>`;
      } else {
        const git = p.g;
        s += pc('M-15 -95L3 -68L10 -72L-4 -96Z', git, { sh: 0 }) + pc('M15 -95L-2 -70L-7 -76L4 -96Z', git, { sh: 0 });
        s += '<path d="M-11 -96L2 -76L12 -96" stroke="#fff" stroke-width="4.500" fill="none" stroke-linejoin="round"/>';
        if (co && co.k === 'baeja') s += pc('M-25 -91L-8 -89L-3 -66L-3 -50Q-18 -49 -30 -54Z', co.c) + pc('M25 -91L8 -89L3 -66L3 -50Q18 -49 30 -54Z', co.c) + '<path d="M-8 -89L-3 -66L-3 -50M8 -89L3 -66L3 -50M-30 -54Q-16 -49 -3 -50M30 -54Q16 -49 3 -50" stroke="#F3E8D2" stroke-width="4" fill="none" stroke-linecap="round"/>';
        else s += pc('M4 -70q12 -8 18 -1q-5 8 -17 5Z', p.g) + pc('M2 -67L10 -67L15 -26L6 -22Z', p.g) + pc('M8 -67L16 -68L26 -34L18 -30Z', p.g);
      }
    }
    if (o.pose === 'hold') s += sl() + (has('hands2') ? put({ n: 'hands2', m: [1, 0, 0, 1, 0, -48] }) : `<ellipse cx="0" cy="-49" rx="11" ry="8" fill="${C.skin}" stroke="${C.skinEdge}" stroke-width="1.500"/><path d="M-6 -50h11" stroke="${C.skinEdge}" stroke-width="1.400"/>`);
    return s;
  }
  // 엎드려 절하는 옆모습(왼쪽을 봐요)
  const inv = ([a, b, c, d, e, f]) => { const k = a * d - b * c; return [d / k, -b / k, -c / k, a / k, (c * f - d * e) / k, (b * e - a * f) / k]; };
  // 숙인 머리에 모자 씌우기: [몸 뒤, 머리를 자를 모양, 머리 앞]
  function hatBow(h, M) {
    if (h === 3) return [put({ n: 'h3_k', m: M }), { clip: 'M-60 -40H60V20C52 34 40 44 30 80H-30C-40 44 -52 34 -60 20Z', cm: M, m: inv(M) }, put({ n: 'h3', m: M })];
    return ['', h ? { clip: 'M-90 -' + [0, 80, 50, 40, 46][h] + 'H150V90H-90Z', cm: M, m: inv(M) } : {}, h ? put({ n: 'h' + h, m: M }) : ''];
  }
  function bow(p) {
    // 손그림 절: 아래옷(손과 버선까지) → 저고리 → 배자 → 고름 → 머리 → 모자
    const f = p.f, co = p.c, long = co && (co.k === 'duru' || co.k === 'kkachi'), k = long ? 'l' : p.b.k === 'skirt' ? 's' : 'p', [hx, hy] = [[15, -166], [12, -168], [20, -168], [12, -167], [15, -166], [14, -164], [12, -167]][f], M = [1.31, -.33, .33, 1.31, hx, hy];
    let q = long ? put({ n: 'wc' + p.ci }) : put({ n: 'wb' + p.bi }) + put({ n: 'w' + k + (co && co.k === 'magoja' ? 'm' : p.ji) }) + (co && co.k === 'baeja' ? put({ n: `w${k}v` }) : '');
    if (!co || co.k !== 'magoja') q += put({ n: `w${k}g`, tint: p.g }); const H = hatBow(p.h, M);
    return at(-52, 0, .74, H[0] + q + put({ n: 'wf' + f, ...H[1] }) + H[2]);
  }
  // 자세마다 그림. 발밑(또는 방석 위) 가운데가 (0,0)
  const BOX = { std: [-100, -236, 100, 16], bow: [-134, -216, 116, 16] };
  function person(code, pose = 'front') {
    const p = parse(code), H = (o) => at(0, -136, 1, head(p, o)), hood = p.h === 3 && has('h3_k'), K = hood ? at(0, -136, 1, put({ n: 'h3_k' })) : '';
    switch (pose) {
      case 'back': return body(p, { pose: 'stand', back: 1 }) + H({ back: 1 });
      case 'up': return K + body(p, { pose: 'up' }) + H({ big: 1 });
      case 'upback': return body(p, { pose: 'up', back: 1 }) + H({ back: 1 });
      case 'kick': return K + body(p, { pose: 'stand', kick: 1 }) + H({});
      case 'hold': return K + body(p, { pose: 'hold' }) + H({});
      case 'smile': return K + body(p, { pose: 'hold' }) + H({ smile: 1 });
      case 'sit': return at(0, 12, 1, K + body(p, { pose: 'hold', sit: 1 }) + H({ smile: 1 }));
      case 'bow': return bow(p);
      case 'head': return hood ? at(0, 50, .9, put({ n: 'h3_k' }) + head(p, {})) : at(0, 60, 1, head(p, {}));
      default: return K + body(p, { pose: 'stand' }) + H({});
    }
  }
  // 새해 양 '복실이'
  function sheep(back) {
    let s = pc('M-22 -14h12v14h-12Z', '#5A4A5E') + pc('M10 -14h12v14h-12Z', '#5A4A5E');
    s += pc('M-34 -14C-52 -18 -52 -40 -38 -46C-38 -62 -16 -68 -6 -58C6 -70 30 -64 34 -48C52 -44 50 -18 34 -14C22 -6 -22 -6 -34 -14Z', '#FFFDF8', { edge: '#C4B8A6' });
    s += '<path d="M-28 -34q8 -8 14 0M4 -28q8 -8 14 0M-8 -46q8 -8 14 0M22 -44q6 -6 10 0" stroke="#DCD2C2" stroke-width="3" fill="none" stroke-linecap="round"/>';
    if (back) return s + at(0, -66, 1, pc('M-30 -4C-34 -34 34 -34 30 -4C28 18 16 24 0 24S-28 18 -30 -4Z', '#FFFDF8', { edge: '#C4B8A6' })) + pc(ell(0, -26, 9, 8), '#FFFDF8', { edge: '#C4B8A6' });
    s += at(0, -66, 1, pc('M-34 -4q-18 -4 -20 10q14 8 24 0Z', '#F3C9BE', { edge: '#C59486' }) + pc('M34 -4q18 -4 20 10q-14 8 -24 0Z', '#F3C9BE', { edge: '#C59486' }) + pc('M-28 -6C-30 -30 30 -30 28 -6C28 18 16 26 0 26S-28 18 -28 -6Z', '#F9DDD0', { edge: '#C59486' }) +
      '<ellipse cx="-11" cy="2" rx="4.500" ry="6" fill="#2A2238"/><ellipse cx="11" cy="2" rx="4.500" ry="6" fill="#2A2238"/><circle cx="-9.500" cy="0" r="1.700" fill="#fff"/><circle cx="12.500" cy="0" r="1.700" fill="#fff"/><path d="M-5 13q5 5 10 0" stroke="#B8405A" stroke-width="2.400" fill="none" stroke-linecap="round"/><ellipse cx="-19" cy="11" rx="5" ry="3" fill="#FF8FA0" opacity=".6"/><ellipse cx="19" cy="11" rx="5" ry="3" fill="#FF8FA0" opacity=".6"/>' +
      pc('M-26 -14C-36 -26 -22 -40 -12 -34C-6 -44 10 -44 14 -34C26 -38 36 -24 26 -14C14 -20 -14 -20 -26 -14Z', '#FFFDF8', { edge: '#C4B8A6' }));
    return s + pc('M-24 -44q24 14 48 0l2 9q-26 14 -52 0Z', C.red) + pc(ell(0, -31, 7, 7), C.yellow);
  }
  // 옷장 카드에 넣는 옷만 그린 그림
  function garment(kind, i, g) {
    const base = ['0', '0', '0', '0', '0', '0'];
    if (kind === 'j' && has('j' + i + '_t')) return at(0, 78, 1, (sleeve(-1, '', 0, 'stand', 'j' + i) + sleeve(1, '', 0, 'stand', 'j' + i) + put({ n: 'j' + i + '_t' }) + knot(GOREUM[g])).replace(/<circle[^>]*>/g, ''));
    if (kind === 'j') { const j = JEOGORI[i], c = GOREUM[g]; return at(0, 78, 1, sleeve(-1, j.c, j.sd, 'stand') + sleeve(1, j.c, j.sd, 'stand') + pc('M-27 -90Q0 -98 27 -90L31 -58Q0 -49 -31 -58Z', j.c) + pc('M-15 -95L3 -68L10 -72L-4 -96Z', c, { sh: 0 }) + pc('M15 -95L-2 -70L-7 -76L4 -96Z', c, { sh: 0 }) + '<path d="M-11 -96L2 -76L12 -96" stroke="#fff" stroke-width="4.500" fill="none" stroke-linejoin="round"/>' + pc('M4 -70q12 -8 18 -1q-5 8 -17 5Z', c) + pc('M2 -67L10 -67L15 -26L6 -22Z', c) + pc('M8 -67L16 -68L26 -34L18 -30Z', c)).replace(/<circle cx="50" cy="-16"[^>]*>/g, ''); }
    base[kind === 'b' ? 3 : 4] = String(i); const p = parse(base.join(''));
    if (kind === 'b') return at(0, 42, 1.050, legs(p, false));
    if (kind === 'c') { if (!i) return `<path d="M-26 -26L26 26M26 -26L-26 26" stroke="#C2A27A" stroke-width="7" stroke-linecap="round"/>`; return at(0, 66, 1, body(p, { pose: 'stand' }).replace(/<circle cx="-?5\d" cy="-1\d"[^>]*>/g, '')); }
    return '';
  }
  const api = { person, sheep, garment, parse, shade, BOX, GOREUM, JEOGORI, BOTTOM, COAT, FACES, HATS, SKIN: C.skin, put };
  root.NY = root.NY || {}; root.NY.people = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
