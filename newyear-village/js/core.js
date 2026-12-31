// 화면 바탕: 캔버스 한 장, 크기 맞추기, 그림 창고, 버튼과 카드, 손가락과 키보드
(function () {
  const NY = window.NY, C = NY.C;
  const G = NY.G = { W: 1280, H: 720, S: 1, t: 0, dt: 0, port: false, scene: null, keys: {}, light: false };
  const U = NY.U = {};
  let cv, ctx;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k);
  Object.assign(G, { clamp, lerp, ease });
  G.back = (k) => { const c = 1.9; k -= 1; return 1 + (c + 1) * k * k * k + c * k * k; }; // 살짝 넘쳤다 돌아오기

  // ---------- 크기 ----------
  G.fit = () => {
    const w = window.innerWidth || 1280, h = window.innerHeight || 720;
    G.port = h > w * 1.05;
    G.S = G.port ? Math.max(w / 640, Math.min(h / 1500, w / 560)) : Math.min(h / (h < 480 ? 600 : 720), w / 1000);
    G.W = w / G.S; G.H = h / G.S;
    G.dpr = Math.min(window.devicePixelRatio || 1, G.light ? 1 : 2);
    if (w * h * G.dpr * G.dpr > 3.4e6) G.dpr = Math.max(1, Math.sqrt(3.4e6 / (w * h)));
    cv.width = Math.round(w * G.dpr); cv.height = Math.round(h * G.dpr);
    if (cv.style) { cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
    // 아이폰 노치 자리
    const cs = window.getComputedStyle && getComputedStyle(document.documentElement), px = (n) => (cs ? parseFloat(cs.getPropertyValue(n)) || 0 : 0) / G.S;
    G.L = Math.max(16, px('--sl')); G.Rt = Math.max(16, px('--sr')); G.T = Math.max(14, px('--st')); G.B = Math.max(14, px('--sb'));
  };

  // ---------- 그림 창고 ----------
  const pics = {}, dyn = new Map();
  // 그림은 몇 장씩 나눠 받고, 놓친 그림은 다시 받아요. 한꺼번에 받으면 태블릿이 얼굴이나 옷방을 놓치기도 해요
  const LOAD = { many: 8, wait: [400, 1200, 3000], later: 5000, slow: 20000, stuck: 25000 };
  let last = 0, redo = 0; const need = () => [...Object.keys(NY.ART), 'grain'];
  G.missing = () => need().filter((n) => !pics[n]); G.progress = () => 1 - G.missing().length / need().length;
  // 늦게라도 온 그림은 받아 두고, 놀이가 시작된 뒤에 왔으면 빠진 채 구워 둔 사람 그림을 새로 구워요
  const got = (n, im) => { if (pics[n]) return; pics[n] = im; last = Date.now(); if (NY.on) { clearTimeout(redo); redo = setTimeout(() => dyn.clear(), 800); } };
  const fetchPic = (n, k) => new Promise((ok) => {
    const im = new Image(), f = 'img/' + n + '.webp', own = (window.NY_PICS || {})[f], tm = setTimeout(ok, LOAD.slow), end = () => { clearTimeout(tm); ok(); };
    im.onload = () => { got(n, im); end(); }; im.onerror = end; im.src = own || (k ? f + '?r=' + k : f);
  });
  const crowd = (k) => { const list = G.missing(); let i = 0; const one = async () => { while (i < list.length) { const n = list[i++]; if (!pics[n]) await fetchPic(n, k); } }; return Promise.all(Array.from({ length: LOAD.many }, one)); };
  // 그래도 못 받은 그림은 노는 동안 조용히 다시 받아요
  const all = async () => { await crowd(0); for (let k = 1; G.missing().length; k++) { await new Promise((ok) => setTimeout(ok, LOAD.wait[k - 1] || Math.min(60000, LOAD.later * (k - 3)))); await crowd(k); if (k === LOAD.wait.length) G.enough(); } };
  // 다 받거나, 세 번 다시 받아 봤거나, 한참 동안 한 장도 안 오면 먼저 시작해요
  G.load = () => new Promise((ok) => { last = Date.now(); const w = setInterval(() => { if (Date.now() - last > LOAD.stuck) G.enough(); }, 1000); G.enough = () => { clearInterval(w); ok(); }; all().then(G.enough); });
  // 구워 둔 조각 그리기: 아래 가운데가 (x,y). o: a 진하기, sx/sy 늘이기, rot 돌리기, flip
  G.spr = (n, x, y, s = 1, o) => {
    const b = NY.ART[n], im = pics[n]; if (!im || im.bad || !im.width) return;
    const w = b[2] - b[0], h = b[3] - b[1], sx = (o && o.sx != null ? o.sx : 1) * (o && o.flip ? -1 : 1), sy = o && o.sy != null ? o.sy : 1;
    ctx.save(); ctx.translate(x, y); if (o && o.rot) ctx.rotate(o.rot); ctx.scale(s * sx, s * sy); if (o && o.a != null) ctx.globalAlpha *= o.a;
    ctx.drawImage(im, b[0], b[1], w, h); ctx.restore();
  };
  // 옷 조각 하나: { n 그림, m 놓는 자리(행렬), clip 이 모양으로 오리기, tint 물들이기 }
  const SEP = '\u0001', tinted = {};
  const dye = (n, c) => { const k = n + c; if (tinted[k]) return tinted[k]; const im = pics[n], v = document.createElement('canvas'); v.width = im.width; v.height = im.height; const x = v.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = c; x.fillRect(0, 0, v.width, v.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0); return (tinted[k] = v); };
  function paint(x, o, q, box) { const b = NY.ART[o.n], im = pics[o.n]; if (!b || !im || im.bad || !im.width) return; x.save(); x.setTransform(q, 0, 0, q, -box[0] * q, -box[1] * q); if (o.t) x.translate(...o.t); if (o.clip) { if (o.cm) x.transform(...o.cm); x.clip(new Path2D(o.clip)); } if (o.m) x.transform(...o.m); x.drawImage(o.tint ? dye(o.n, o.tint) : im, b[0], b[1], b[2] - b[0], b[3] - b[1]); x.restore(); }
  // 그때그때 만드는 그림(사람, 옷, 연): SVG 글을 한 번만 구워서 다시 써요
  G.svg = (key, make, box, q = 1.5) => {
    let e = dyn.get(key);
    if (!e) {
      const w = box[2] - box[0], h = box[3] - box[1]; e = { box, cv: null, used: G.t }; dyn.set(key, e);
      const W = Math.round(w * q), H = Math.round(h * q), part = make().split(SEP), im = []; // 짝수째는 SVG, 홀수째는 손그림 조각
      let wait = 1; const done = () => { if (--wait) return; const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H; part.forEach((s, i) => { if (i % 2) paint(x, JSON.parse(s), q, box); else if (im[i]) x.drawImage(im[i], 0, 0, W, H); }); e.cv = c; };
      part.forEach((s, i) => { if (i % 2 || !s) return; wait++; const m = im[i] = new Image(); m.onload = done; m.onerror = () => { im[i] = null; done(); }; m.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${box[0]} ${box[1]} ${w} ${h}">${s}</svg>`); }); done();
      if (dyn.size > 260) { let old = null, k = null; for (const [kk, v] of dyn) if (v.cv && (!old || v.used < old.used)) { old = v; k = kk; } if (k) dyn.delete(k); }
    }
    e.used = G.t; return e;
  };
  G.dsvg = (e, x, y, s = 1, o) => {
    if (!e || !e.cv) return false; const b = e.box, sx = (o && o.sx != null ? o.sx : 1) * (o && o.flip ? -1 : 1), sy = o && o.sy != null ? o.sy : 1;
    ctx.save(); ctx.translate(x, y); if (o && o.rot) ctx.rotate(o.rot); ctx.scale(s * sx, s * sy); if (o && o.a != null) ctx.globalAlpha *= o.a;
    ctx.drawImage(e.cv, b[0], b[1], b[2] - b[0], b[3] - b[1]); ctx.restore(); return true;
  };
  const PB = { bow: NY.people.BOX.bow, head: [-86, -40, 86, 120] };
  G.person = (code, pose, x, y, s, o) => { const k = 'p' + code + pose, q = o && o.q || 1.6; return G.dsvg(G.svg(k + (q > 1.6 ? 'H' : ''), () => NY.people.person(code, pose), PB[pose] || NY.people.BOX.std, q), x, y, s, o); };
  G.sheep = (x, y, s, o) => NY.ART.sheep_0 ? G.spr(o && o.back ? 'sheep_1' : 'sheep_0', x, y, s, o && !o.back ? Object.assign({}, o, { flip: !o.flip }) : o) : G.dsvg(G.svg('sheep' + (o && o.back ? 1 : 0), () => NY.people.sheep(o && o.back), [-60, -114, 60, 10], 1.6), x, y, s, o);

  // ---------- 글자 ----------
  const F1 = 'HanokVillageTitle, "Nanum Myeongjo", "Batang", serif', F2 = 'HanokVillageText, "Nanum Myeongjo", "Batang", serif';
  U.text = (s, x, y, size, o = {}) => { ctx.font = `${size}px ${o.body ? F2 : F1}`; ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'alphabetic'; if (o.halo) { ctx.strokeStyle = o.halo; ctx.lineWidth = size * .22; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); } ctx.fillStyle = o.c || C.ink; ctx.fillText(s, x, y); };
  U.width = (s, size, body) => { ctx.font = `${size}px ${body ? F2 : F1}`; return ctx.measureText(s).width; };
  // 너비에 맞게 글자 크기 줄이기
  U.fitText = (s, x, y, size, max, o = {}) => { const w = U.width(s, size, o.body); U.text(s, x, y, w > max ? Math.max(12, size * max / w) : size, o); };
  U.wrap = (s, size, max, body) => { const out = []; let cur = ''; for (const w of String(s).split(' ')) { const n = cur ? cur + ' ' + w : w; if (cur && U.width(n, size, body) > max) { out.push(cur); cur = w; } else cur = n; } if (cur) out.push(cur); return out; };

  // ---------- 카드와 버튼 ----------
  function notch(x, y, w, h, n) { // 모서리를 오목하게 오린 종이
    ctx.beginPath(); ctx.moveTo(x + n, y); ctx.lineTo(x + w - n, y); ctx.quadraticCurveTo(x + w - n, y + n, x + w, y + n); ctx.lineTo(x + w, y + h - n); ctx.quadraticCurveTo(x + w - n, y + h - n, x + w - n, y + h);
    ctx.lineTo(x + n, y + h); ctx.quadraticCurveTo(x + n, y + h - n, x, y + h - n); ctx.lineTo(x, y + n); ctx.quadraticCurveTo(x + n, y + n, x + n, y); ctx.closePath();
  }
  function round(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  U.round = round;
  U.shadow = (path, dy = 5) => { ctx.save(); ctx.fillStyle = 'rgba(58,36,26,.10)'; ctx.translate(0, dy); path(); ctx.fill(); ctx.translate(1, -dy * .45); ctx.fillStyle = 'rgba(58,36,26,.16)'; path(); ctx.fill(); ctx.restore(); };
  U.card = (x, y, w, h, o = {}) => {
    const n = o.n || Math.min(15, h * .2); U.shadow(() => notch(x, y, w, h, n), 6);
    notch(x, y, w, h, n); ctx.fillStyle = o.fill || C.paper; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 2.2; ctx.stroke();
    if (h > 40 && !o.plain) { notch(x + 5, y + 5, w - 10, h - 10, n * .8); ctx.lineWidth = 1.1; ctx.globalAlpha = .75; ctx.stroke(); ctx.globalAlpha = 1; }
  };
  U.oct = (x, y, r, fill = C.paper, line = C.line) => { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * 1.06, y + Math.sin(a) * r * 1.06); } ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 2; ctx.stroke(); };
  // 문살 무늬 장식(팔각 창)
  U.lattice = (x, y, r) => { ctx.save(); ctx.globalAlpha = .8; U.oct(x, y, r, 'rgba(255,253,248,.6)'); U.oct(x, y, r * .62, 'rgba(0,0,0,0)'); ctx.lineWidth = 1.6; ctx.strokeStyle = C.line; ctx.beginPath(); const q = r * .3; ctx.rect(x - q, y - q, q * 2, q * 2); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(x + a * q, y + b * q); ctx.lineTo(x + a * r * .97, y + b * r * .97); } ctx.stroke(); ctx.restore(); };

  let hits = [], shown = [], press = new Map();
  const hot = (id) => { for (const p of press.values()) if (p.id === id && p.in) return true; return false; };
  U.hot = hot;
  U.hit = (id, x, y, w, h, fn, o = {}) => { hits.push({ id, x, y, w, h, fn, r: o.r, name: o.name, main: o.main }); };
  U.held = (id) => { for (const p of press.values()) if (p.id === id) return true; return !!(U.keyHold && U.keyHold === id && (G.keys[' '] || G.keys.Enter)); };
  // 글자 버튼. kind: main(다홍) light(종이) dark(먹)
  U.btn = (id, x, y, w, h, label, fn, o = {}) => {
    const k = o.kind || 'light', on = hot(id) && !o.off, dy = on ? 3 : 0, r = o.r || 13;
    ctx.save(); if (o.off) ctx.globalAlpha *= .45;
    U.shadow(() => round(x, y, w, h, r), on ? 2 : 6);
    const [bg, fg, ln] = k === 'main' ? [C.main, '#FFF9EC', '#E9B9A0'] : k === 'dark' ? [C.ink, '#FFF9EC', C.line] : k === 'sel' ? ['#FBEFE2', C.main, C.main] : [C.paper, C.ink, C.line];
    round(x, y + dy, w, h, r); ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = k === 'main' ? C.mainLo : ln; ctx.lineWidth = k === 'sel' ? 3 : 2; ctx.stroke();
    if (k !== 'sel' && h > 44) { round(x + 5, y + 5 + dy, w - 10, h - 10, r * .7); ctx.strokeStyle = ln; ctx.globalAlpha *= .6; ctx.lineWidth = 1.2; ctx.stroke(); ctx.globalAlpha = o.off ? .45 : 1; }
    const size = o.size || Math.min(30, h * .44); let tx = x + w / 2;
    if (o.icon) { const lw = label ? Math.min(U.width(label, size), w - size * 2.6) : 0, iw = size * 1.25, wide = /^(house|door|claps|bow)$/.test(o.icon) ? size * .2 : 0; U.icon(o.icon, x + w / 2 - (lw ? (lw + 10) / 2 + wide : 0), y + h / 2 + dy, iw, fg); tx = x + w / 2 + (iw + 10) / 2 + wide * .3; if (label) U.fitText(label, tx, y + h / 2 + size * .36 + dy, size, w - iw - 34, { c: fg }); } else U.fitText(label, tx, y + h / 2 + size * .36 + dy, size, w - 22, { c: fg });
    ctx.restore(); if (!o.off) U.hit(id, x, y, w, h, fn, { name: label, main: o.kind === 'main' });
  };
  // 둥근 버튼
  U.round_ = (id, x, y, r, label, icon, fn, o = {}) => {
    const on = hot(id), main = o.main, dy = on ? 3 : 0; ctx.save(); if (o.off) ctx.globalAlpha = .5;
    U.shadow(() => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); }, on ? 2 : 6);
    ctx.beginPath(); ctx.arc(x, y + dy, r, 0, 7); ctx.fillStyle = main ? C.main : C.paper; ctx.fill(); ctx.strokeStyle = main ? C.mainLo : C.line; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y + dy, r - 6, 0, 7); ctx.strokeStyle = main ? 'rgba(255,240,220,.6)' : 'rgba(194,162,122,.6)'; ctx.lineWidth = 1.4; ctx.stroke();
    const c = main ? '#FFF9EC' : C.ink;
    if (icon) U.icon(icon, x, y + dy - (label ? r * .2 : 0), r * (label ? .82 : 1.02), c);
    if (label) U.fitText(label, x, y + dy + r * .56, r * .3, r * 1.5, { c }); ctx.restore();
    if (!o.off) U.hit(id, x - r, y - r, r * 2, r * 2, fn, { r, name: label || o.name, main: o.main });
  };
  U.shade = (a = .45) => { hits = []; ctx.fillStyle = `rgba(48,34,28,${a})`; ctx.fillRect(0, 0, G.W, G.H); };
  U.block = () => { hits = []; };
  // 이름표
  U.tag = (s, x, y, me, size = 21) => { const w = U.width(s, size, 1) + 24; round(x - w / 2, y - size * .82, w, size * 1.5, size * .75); ctx.fillStyle = me ? C.main : 'rgba(255,253,248,.94)'; ctx.fill(); ctx.strokeStyle = me ? C.mainLo : 'rgba(194,162,122,.8)'; ctx.lineWidth = 1.4; ctx.stroke(); U.text(s, x, y + size * .3, size, { body: 1, c: me ? '#FFF9EC' : C.ink }); };
  // 말풍선
  U.bubble = (s, x, y, o = {}) => { const size = o.size || 24, max = o.max || 330, L = U.wrap(s, size, max, 1), w = Math.max(...L.map((l) => U.width(l, size, 1))) + 34, h = L.length * size * 1.32 + 20, X = clamp(x, w / 2 + 10, G.W - w / 2 - 10), top = y - h - 14; const path = () => { round(X - w / 2, top, w, h, 16); }; U.shadow(path, 5); path(); ctx.fillStyle = C.paper; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.stroke(); const px = clamp(x, X - w / 2 + 24, X + w / 2 - 24); ctx.beginPath(); ctx.moveTo(px - 10, top + h - 1); ctx.lineTo(px, top + h + 13); ctx.lineTo(px + 10, top + h - 1); ctx.fillStyle = C.paper; ctx.fill(); ctx.beginPath(); ctx.moveTo(px - 10, top + h); ctx.lineTo(px, top + h + 13); ctx.lineTo(px + 10, top + h); ctx.stroke(); L.forEach((l, i) => U.text(l, X, top + 10 + size * (1 + i * 1.32), size, { body: 1 })); return top; };
  // 안내 한 줄(누르면 읽어 줘요)
  U.hint = (s, y, o = {}) => { const size = o.size || 25, max = G.W - (o.pad || 60) - 90, L = U.wrap(s, size, max, 1), w = Math.max(...L.map((l) => U.width(l, size, 1))) + 88, h = L.length * size * 1.36 + 26, x = (o.x || G.W / 2) - w / 2; U.card(x, y, w, h); L.forEach((l, i) => U.text(l, x + w / 2 - 18, y + 13 + size * (.96 + i * 1.36), size, { body: 1 })); U.icon('sound', x + w - 34, y + h / 2, 28, C.line); U.hit('say', x, y, w, h, () => NY.snd.say(s), { name: s }); U.live(s); return h; };
  let lastLive = ''; U.live = (s) => { if (s === lastLive) return; lastLive = s; const e = document.getElementById('live'); if (e) e.textContent = s; };
  // 잠깐 뜨는 알림
  let toasts = []; U.toast = (s, sec = 3, low) => { toasts = toasts.filter((q) => q.s !== s).slice(-1); toasts.push({ s, low, end: G.t + sec, at: G.t }); U.live(s); };
  const drawToasts = () => { toasts = toasts.filter((q) => q.end > G.t); toasts.forEach((q, i) => { const k = clamp(Math.min((G.t - q.at) * 5, (q.end - G.t) * 4), 0, 1), size = 27, L = U.wrap(q.s, size, G.W - 110), w = Math.max(...L.map((l) => U.width(l, size))) + 56, h = L.length * size * 1.35 + 28; ctx.save(); ctx.globalAlpha = k; const y = G.H * (q.low || (G.scene === NY.title ? .7 : G.scene.g ? .62 : .2)) + i * 84 - (1 - k) * 14; U.card(G.W / 2 - w / 2, y, w, h); L.forEach((l, j) => U.text(l, G.W / 2, y + 14 + size * (.96 + j * 1.35), size)); ctx.restore(); }); };

  // ---------- 아이콘(붓으로 그린 듯한 단순한 선) ----------
  const I = {
    menu: 'M4 7h16M4 12h16M4 17h16', close: 'M6 6l12 12M18 6L6 18', back: 'M15 5l-7 7l7 7', next: 'M9 5l7 7l-7 7', up: 'M12 20V5M5 12l7 -8l7 8', check: 'M5 13l5 5l9 -12',
    sound: 'M4 10v4h3l5 4V6L7 10ZM15.500 9q2.500 3 0 6M18 6.500q4.500 5.500 0 11', mute: 'M4 10v4h3l5 4V6L7 10ZM16 9l5 6M21 9l-5 6', people: 'M9 11a3.200 3.200 0 1 0 -.1 0M3 20q0 -7 6 -7t6 7M16 11a2.600 2.600 0 1 0 -.1 0M16.500 13q5 0 5 6', house: 'M2 11Q7 9.500 9 5H15Q17 9.500 22 11M5 11V19H19V11M10 19V14H14V19', one: 'M12 10a3.600 3.600 0 1 0 -.1 0M5 20q0 -8 7 -8t7 8',
    knife: 'M3 8h11v8q-8 0 -11 -5ZM14 8h7v3.500h-7', bowl: 'M3 11h18q-1 8 -9 8t-9 -8ZM8 7q-1.500 -2 0 -4M12 7q-1.500 -2 0 -4M16 7q-1.500 -2 0 -4', sun: 'M12 16.500a4.500 4.500 0 1 0 -.1 0M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.800 1.800M17.200 17.200L19 19M19 5l-1.800 1.800M6.800 17.200L5 19', kite: 'M12 2l7 7l-7 7l-7 -7ZM12 2v14M5 9h14M12 16q3 3 0 6', cloth: 'M8 4L3 8l2.500 3.500L8 10V20H16V10l2.500 1.500L21 8L16 4L12 9Z', bow: 'M3 19h18M6 19q0 -8 8 -8q5 0 6 8M6 15a2.600 2.600 0 1 0 -.1 0', hand: 'M7 12V6.500a1.300 1.300 0 0 1 2.600 0V11V4.500a1.300 1.300 0 0 1 2.600 0V11V5a1.300 1.300 0 0 1 2.600 0v6.500V7.500a1.300 1.300 0 0 1 2.600 0V15q0 6 -5.500 6q-4 0 -6 -4l-2.500 -4.500q1.500 -1.500 3.600 -.5',
    pouch: 'M8 7q-6 5 -4 10q2 4 8 4t8 -4q2 -5 -4 -10M7 3q2.500 2 5 0q2.500 2 5 0q-1 3 -2 4H9q-1 -1 -2 -4M8 7h8', dice: 'M5 5h14v14H5ZM9 9v.1M15 9v.1M12 12v.1M9 15v.1M15 15v.1', pen: 'M5 19l1 -4L16 5l3 3L9 18ZM14 7l3 3', link: 'M10 14l4 -4M9 11L6.500 13.500a3 3 0 0 0 4 4L13 15M15 13l2.500 -2.500a3 3 0 0 0 -4 -4L11 9', door: 'M6 21V4h12v17M3 21h18M14 12.500v.1', replay: 'M5 12a7 7 0 1 0 2.500 -5.300M8 2.500V7H3.500', down: 'M12 4v15M5 12l7 8l7 -8', stool: 'M4 13q8 -3 16 0q1 4 -1 5q-7 2 -14 0q-2 -1 -1 -5Z', heart: 'M12 20Q3 13 4 8q1.500 -4 5 -3q2 .6 3 3q1 -2.400 3 -3q3.500 -1 5 3q1 5 -8 12Z', star: 'M12 3l2.600 6l6.400 .5l-5 4.200l1.600 6.300l-5.600 -3.500l-5.600 3.500l1.600 -6.300l-5 -4.200l6.400 -.5Z', walk: 'M5 12h13M12 6l6 6l-6 6', top: 'M5 7q7 -4 14 0q0 7 -7 13q-7 -6 -7 -13ZM5 7q7 4 14 0M12 20v2', yut: 'M6 4v16M10 4v16M14 4v16M18 4v16M8.500 8h-5M16.500 14h-5', jar: 'M8 4h8M9 4q0 5 -3 8q-2 6 3 8h6q5 -2 3 -8q-3 -3 -3 -8M12 1v3', jegi: 'M7 18q5 3 10 0q-5 -3 -10 0M12 16L5 4M12 16L10 3M12 16L15 3M12 16L20 6', plank: 'M2 9L22 15M9 20l3 -7l3 7Z', left: 'M20 12H5M11 6l-6 6l6 6', right: 'M4 12h15M13 6l6 6l-6 6', trophy: 'M7 4h10v5q0 5 -5 6q-5 -1 -5 -6ZM7 6H3q0 5 5 6M17 6h4q0 5 -5 6M12 15v4M8 20h8', lock: 'M6 11h12v9H6ZM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
  };
  const P2 = {}; U.icon = (n, x, y, s, c) => { // 물건 그림이 있으면 손그림으로, 없으면 붓 선으로
    const pic = { kite: 'kite_1', knife: 'knife', bowl: 'bowl', jegi: 'jegi', hand: 'ic_hand', claps: 'ic_clap', bow: 'ic_bow', house: 'ic_home', door: 'ic_gate', one: 'ic_one', heart: 'heart' }[n], al = /^rgba/.test(c || '') ? .72 : 1; if (n === 'cloth' && NY.ART.j0_t) { G.dsvg(G.svg('ic-cloth', () => NY.people.garment('j', 0, 0), [-84, -56, 84, 76], 1.2), x, y - s * .04, s / 118, { a: al }); return; }
    if (pic && NY.ART[pic]) { const b = NY.ART[pic], k = s * 1.12 / Math.max(b[2] - b[0], b[3] - b[1]) * (n === 'knife' ? 1.15 : /^ic_/.test(pic) ? 1.22 : 1), r = n === 'knife' ? -.6 : 0, u = -(b[0] + b[2]) / 2 * k, v = -(b[1] + b[3]) / 2 * k; G.spr(pic, x + u * Math.cos(r) - v * Math.sin(r), y + u * Math.sin(r) + v * Math.cos(r), k, { rot: r, a: al }); return; }
     const p = P2[n] || (P2[n] = new Path2D(I[n])); ctx.save(); ctx.translate(x - s / 2, y - s / 2); ctx.scale(s / 24, s / 24); ctx.strokeStyle = c || C.ink; ctx.lineWidth = 2; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(p); ctx.restore(); };

  // ---------- 손가락 ----------
  const pos = (e) => [e.clientX / G.S, e.clientY / G.S];
  const inside = (h, x, y, pad = 0) => (h.r ? Math.hypot(x - h.x - h.r, y - h.y - h.r) <= h.r + pad : x >= h.x - pad && x <= h.x + h.w + pad && y >= h.y - pad && y <= h.y + h.h + pad);
  U.down = (x, y, pid = 1) => { U.focus = null;
    if (NY.snd) NY.snd.wake();
    for (let i = shown.length - 1; i >= 0; i--) { const h = shown[i]; if (inside(h, x, y, 4)) { press.set(pid, { id: h.id, h, in: true }); return true; } }
    press.set(pid, { id: null, free: true }); if (G.scene && G.scene.down) G.scene.down(x, y, pid); return false;
  };
  U.move = (x, y, pid = 1) => { const p = press.get(pid); if (!p) return; if (p.free) { if (G.scene && G.scene.move) G.scene.move(x, y, pid); } else p.in = inside(shown.find((h) => h.id === p.id) || p.h, x, y, 22); };
  U.up = (x, y, pid = 1, cancel) => { const p = press.get(pid); if (!p) return; press.delete(pid); if (p.free) { if (G.scene && G.scene.up) G.scene.up(x, y, pid, cancel); return; } const h = shown.find((q) => q.id === p.id); if (!cancel && p.in && h && h.fn) { if (NY.snd) NY.snd.tap(); h.fn(); } };
  U.tap = (id) => { const h = shown.find((q) => q.id === id); if (!h) return false; if (h.fn) h.fn(); return true; }; // 시험용
  U.ids = () => shown.map((h) => h.id);
  U.at = (id) => shown.find((q) => q.id === id);

  // ---------- 자판으로 단추 고르기: Tab이나 방향키로 옮기고 Enter나 스페이스로 눌러요 ----------
  U.focus = null; const can = () => shown.filter((h) => h.fn && h.id !== 'say' && !/^kite-/.test(h.id)), mid = (h) => [h.x + h.w / 2, h.y + h.h / 2];
  const pickF = (h) => { if (!h) return; U.focus = h.id; U.live((h.name || '') + ' 단추'); };
  U.keyFocus = (k, back) => {
    const L = can(), cur = L.find((h) => h.id === U.focus); if (!cur) U.focus = null;
    if (k === 'Tab') { if (L.length) pickF(L[cur ? (L.indexOf(cur) + (back ? L.length - 1 : 1)) % L.length : back ? L.length - 1 : 0]); return true; }
    if (/^Arrow/.test(k)) {
      if (!NY.sheet && G.scene && G.scene.arrows && G.scene.arrows()) { U.focus = null; return false; }
      if (G.scene === NY.world && !NY.sheet) { U.focus = null; return false; } if (!L.length) return false; if (!cur) { pickF(L.find((h) => h.main) || L[0]); return true; }
      const [x, y] = mid(cur), dx = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0, dy = k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : 0; let best = null, bd = 1e9;
      for (const h of L) { if (h === cur) continue; const [a, b] = mid(h), f = (a - x) * dx + (b - y) * dy, s = Math.abs((a - x) * dy) + Math.abs((b - y) * dx); if (f < 6) continue; const v = f + s * 2.4; if (v < bd) { bd = v; best = h; } } pickF(best); return true;
    }
    if ((k === 'Enter' || k === ' ') && cur) { if (NY.snd) NY.snd.tap(); if (G.scene === NY.world && !NY.sheet) U.focus = null; cur.fn(); return true; }
    return false;
  };
  const ring = () => { const h = U.focus && shown.find((q) => q.id === U.focus); if (!h) return; for (const [c, w] of [['#FFFDF8', 10], [C.ink, 4]]) { ctx.beginPath(); if (h.r) ctx.arc(h.x + h.r, h.y + h.r, h.r + 7, 0, 7); else { round(h.x - 6, h.y - 6, h.w + 12, h.h + 12, 14); } ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); } };

  // ---------- 글자 쓰는 창(진짜 입력 칸) ----------
  U.asking = false;
  U.ask = (o, cb) => {
    const box = document.getElementById('ask'), inp = document.getElementById('ask-in'); U.asking = true; G.keys = {};
    document.getElementById('ask-title').textContent = o.title; document.getElementById('ask-help').textContent = o.help || ''; inp.value = o.value || ''; inp.maxLength = o.max; inp.placeholder = o.place || '';
    const end = (v) => { box.hidden = true; U.asking = false; inp.blur(); box.onsubmit = null; cb(v); };
    box.hidden = false; box.onsubmit = (e) => { e.preventDefault(); const v = [...inp.value.replace(/\s+/g, ' ').trim()].slice(0, o.max).join(''); if (!v) { inp.focus(); return; } end(v); };
    document.getElementById('ask-no').onclick = () => end(null); setTimeout(() => inp.focus(), 30);
  };

  // ---------- 시작 ----------
  G.go = (scene, ...a) => { const old = G.scene; if (old && old.leave) old.leave(); G.scene = scene; toasts.forEach((q) => { if (G.t - q.at > .6) q.end = Math.min(q.end, G.t + .3); }); for (const p of press.values()) p.id = null; press.clear(); U.keyHold = null; U.focus = null; if (scene.enter) scene.enter(...a); };
  G.frame = (now) => {
    const t = now / 1000; G.dt = Math.min(.05, Math.max(0, t - (G.last || t))); G.last = t; G.t += G.dt;
    if (G.tick) G.tick(G.dt);
    if (G.scene && G.scene.update) G.scene.update(G.dt);
    ctx.setTransform(G.S * G.dpr, 0, 0, G.S * G.dpr, 0, 0); ctx.globalAlpha = 1; hits = [];
    if (G.scene) G.scene.draw(ctx);
    if (NY.over) NY.over(ctx);
    drawToasts();
    if (pics.grain && pics.grain.width && !G.light) { if (!G.pat) { try { G.pat = ctx.createPattern(pics.grain, 'repeat'); } catch (_) { G.pat = null; } } if (G.pat) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = .55; ctx.fillStyle = G.pat; ctx.fillRect(0, 0, G.W, G.H); ctx.restore(); } }
    shown = hits; ring();
  };
  G.boot = (canvas) => {
    cv = canvas; ctx = G.ctx = cv.getContext('2d'); G.fit(); window.addEventListener('resize', G.fit);
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); if (cv.setPointerCapture) try { cv.setPointerCapture(e.pointerId); } catch (_) { /* 괜찮아요 */ } U.down(...pos(e), e.pointerId); });
    cv.addEventListener('pointermove', (e) => { U.move(...pos(e), e.pointerId); if (e.pointerType === 'mouse') { const [x, y] = pos(e); cv.style.cursor = shown.some((h) => inside(h, x, y)) ? 'pointer' : 'default'; } });
    cv.addEventListener('pointerup', (e) => U.up(...pos(e), e.pointerId)); cv.addEventListener('pointercancel', (e) => U.up(...pos(e), e.pointerId, true));
    const K = { ㅈ: 'w', ㅁ: 'a', ㄴ: 's', ㅇ: 'd' }, name = (e) => { const c = e.code || ''; if (/^Key[WASD]$/.test(c)) return c[3].toLowerCase(); return K[e.key] || (e.key.length === 1 ? e.key.toLowerCase() : e.key); };
    window.addEventListener('keydown', (e) => { if (U.asking || e.ctrlKey || e.metaKey || e.altKey) return; const k = name(e); if (/^Arrow| |Enter|Escape|Tab/.test(k)) e.preventDefault(); if (NY.snd) NY.snd.wake(); const first = !G.keys[k]; G.keys[k] = true; if ((first && !e.repeat) || (k === 'Tab' || (/^Arrow/.test(k) && U.focus))) { if (U.keyFocus(k, e.shiftKey)) return; if (e.repeat) return; if (NY.overKey && NY.overKey(k)) return; if (G.scene && G.scene.key) G.scene.key(k); } });
    window.addEventListener('keyup', (e) => { const k = name(e); G.keys[k] = false; if (G.scene && G.scene.keyUp) G.scene.keyUp(k); }); window.addEventListener('blur', () => { G.keys = {}; });
  };
  // 느린 기기면 저절로 가볍게 보기
  let slow = 0; G.watch = (raw) => { if (G.light || document.hidden) { slow = 0; return; } slow = raw > 1 / 38 ? slow + raw : Math.max(0, slow - raw * 2); if (slow > 3) { G.light = true; G.fit(); } };
})();
