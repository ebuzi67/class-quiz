// 마을: 종이 조각을 팝업북처럼 세워 두고 걸어 다녀요. x 오른쪽, z 앞(보는 쪽), 언덕은 오른쪽 끝에서 높아져요.
(function () {
  const NY = window.NY, G = NY.G, U = NY.U, W = NY.W, CFG = NY.CFG, C = NY.C, S = () => NY.net.st;
  const { clamp, lerp, ease } = G;
  const X0 = -1600, X1 = 4130, Z1 = 380, D = 1131, F = 746;
  const hill = (x) => 300 * ease(clamp((x - 2850) / 620, 0, 1));
  // 세워 둔 조각: [그림, x, z, 크기, 옵션]
  const P = [];
  for (const x of [-2473, -2157, -1841, -1525, -1209, -893, -577, -261]) P.push(['wall', x, -34, 1]); for (let x = 601; x < 2860; x += 316) P.push(['wall', x, -34, 1]);
  P.push(['gate', 170, -30, 1], ['persimmon', 455, 6, 1], ['dress', 700, 22, 1], ['pine_big', 935, -14, .96], ['lamp', 985, 62, .9], ['main', 1480, 0, 1], ['jars', 2040, 34, .92], ['kitchen', 2430, 0, 1], ['pot', 2430, 122, .86], ['lamp', 2215, 70, .9], ['rock', 2120, 350, .8], ['pine_small', 60, 24, 1.15], ['reed', 1130, 366, .8], ['rock', 545, 368, .7], ['reed', 2790, 340, 1],
    ['pine_big', 2835, -8, 1, 1], ['pine_small', 3010, 20, 1.05], ['rock', 3105, 40, .9], ['pine_small', 3180, 392, .95, 1], ['lamp', 3290, 34, .9], ['pine_big', 3430, 2, .92], ['reed', 3525, 16, .9], ['rock', 3590, 12, .72], ['reed', 3985, 352, .8], ['pavilion', 4010, 20, .9], ['pine_big', 4235, 60, 1.05, 1], ['p_sign', -96, 40, 1.02], ['p_tuho', -330, 44, 1.05], ['p_jegi', -590, 34, 1.15], ['p_top', -850, 66, 1.12], ['p_neol', -1150, 58, .98], ['p_yut', -1470, 74, 1.02],
    ['persimmon', -462, -4, .9, 1], ['lamp', -728, 26, .9, 1], ['pine_big', -990, -12, .94, 1], ['jars', -1310, -2, .7], ['lamp', -1640, 30, .9, 1], ['pine_small', -1700, 10, 1.2], ['pine_big', -1860, 0, 1], ['rock', -1610, 350, .8], ['reed', -480, 364, .8], ['rock', -930, 366, .66], ['reed', -1270, 362, .9]);
  const w0 = (a) => { NY.YARD = a; for (const [k, x] of a) SPOT[k] = [x, 150]; };
  const SPOT = { dress: [700, 118], sebae: [1480, 80], pot: [2275, 190], hill: [3760, 190], play: [-590, 200] };
  const YARD = [['tuho', -330, '투호', 'p_tuho'], ['jegi', -590, '제기차기', 'jegi'], ['top', -850, '팽이치기', 'top'], ['neol', -1150, '널뛰기', 'p_neol'], ['yut', -1470, '윷놀이', 'mal_r']]; w0(YARD);
  NY.SPOT = SPOT;
  const w = NY.world = {
    name: 'world', cam: { x: 300, e: 0 }, vis: new Map(), sheep: { x: 390, z: 170, d: -1, m: 0 }, auto: null, say: null, tapKite: null, born: 0,
    enter(o = {}) { w.auto = null; w.stick = null; w.emo = false; if (o.pop) { w.born = G.t; NY.snd.paper(); } const m = me(); w.cam.x = m.x; w.cam.e = hill(m.x); if (m.a && m.a !== 'b') NY.net.me({ a: '' }, true); },
    down(x, y, pid) { if (w.stick) return; if (x < G.W * .55 || G.port) { w.stick = { pid, x, y, dx: 0, dy: 0 }; w.auto = null; } },
    move(x, y, pid) { const s = w.stick; if (!s || s.pid !== pid) return; const d = Math.hypot(x - s.x, y - s.y), k = d > 70 ? 70 / d : 1; s.dx = (x - s.x) * k / 70; s.dy = (y - s.y) * k / 70; },
    up(x, y, pid) { if (w.stick && w.stick.pid === pid) w.stick = null; },
    key(k) { if (k === ' ' || k === 'Enter') { const a = action(); if (a && a.fn) { NY.snd.tap(); a.fn(); } } else if (k === 'Escape') NY.menu.open(); else if (/^[1-4]$/.test(k)) emote(W.emote[k - 1][0]); },
    update, draw, emote, go,
  };
  const me = () => S().players[S().me] || NY.meData();
  w.me = me;
  function emote(e) { w.emo = false; NY.net.me({ e, et: NY.now() }, true); if (e === 'clap') NY.snd.tap(); else NY.snd.good(); }
  function go(where) { const s = SPOT[where]; w.auto = { x: s[0] + (where === 'hill' ? (Math.random() - .5) * 200 : 0), z: s[1], where }; }

  // ---------- 움직이기 ----------
  function block(x, z) { // 솥과 평상 앞은 비켜 가요
    let zz = clamp(z, 78, Z1); const dx = (x - 2430) / 128, dz = (zz - 122) / 62; if (dx * dx + dz * dz < 1) zz = 122 + 62 * Math.sqrt(1 - dx * dx) * (dz >= -.2 ? 1 : -1); return clamp(zz, 78, Z1);
  }
  function update(dt) {
    const m = me(); let vx = 0, vz = 0; const K = G.keys, f = (a, b) => (K[a] || K[b] ? 1 : 0);
    if (!U.asking && !NY.sheet) { vx = f('ArrowRight', 'd') - f('ArrowLeft', 'a'); vz = f('ArrowDown', 's') - f('ArrowUp', 'w'); if (vx && vz) { vx *= .75; vz *= .75; } if (w.stick && (Math.abs(w.stick.dx) > .16 || Math.abs(w.stick.dy) > .16)) { vx = w.stick.dx; vz = w.stick.dy; } }
    if (vx || vz) w.auto = null;
    else if (w.auto) { const a = w.auto, dx = a.x - m.x, dz = a.z - m.z, d = Math.hypot(dx, dz * 1.4); if (d < 14) { w.auto = null; } else { vx = dx / Math.max(d, 60); vz = dz / Math.max(d, 60); if (d > 700) { vx *= 1.6; } } }
    const mv = Math.hypot(vx, vz) > .05;
    if (mv) { const x = clamp(m.x + vx * CFG.walk * dt, X0, X1), z = block(x, m.z + vz * CFG.walk * .72 * dt); NY.net.me({ x, z, d: vx < -.12 ? -1 : vx > .12 ? 1 : m.d, a: vz < -.3 && Math.abs(vz) > Math.abs(vx) * .9 ? 'b' : vz > .2 || Math.abs(vx) > .2 ? '' : m.a }); w.still = 0; if ((w.stp = (w.stp || 0) + dt) > .34) { w.stp = 0; NY.snd.step(); } }
    else { w.still = (w.still || 0) + dt; if (w.still > .5 && m.x > 3480 && m.a !== 'b' && NY.sunK() > 0 && NY.sunK() < 1) NY.net.me({ a: 'b' }); }
    w.mv = mv;
    w.cam.x += (clamp(m.x, -1470, 3960) - w.cam.x) * Math.min(1, dt * 5); w.cam.e += (hill(w.cam.x) - w.cam.e) * Math.min(1, dt * 4);
    // 친구들 자리를 부드럽게
    for (const id in S().players) { const p = S().players[id]; let v = w.vis.get(id); if (!v) { v = { x: p.x, z: p.z, m: 0, at: G.t }; w.vis.set(id, v); } if (id === S().me) { v.x = p.x; v.z = p.z; v.m = mv ? 1 : 0; continue; } const dx = p.x - v.x, dz = p.z - v.z, d = Math.hypot(dx, dz); if (d > 900) { v.x = p.x; v.z = p.z; } else if (d > 1.5) { const st = Math.min(d, Math.max(CFG.walk * 1.15, d * 4) * dt); v.x += dx / d * st; v.z += dz / d * st; } v.m = d > 6 ? 1 : 0; }
    for (const id of w.vis.keys()) if (!S().players[id]) w.vis.delete(id);
    // 복실이: 나를 졸졸
    const s = w.sheep, tx = m.x + (s.x < m.x ? -104 : 104), tz = Math.min(Z1, m.z + 26), d = Math.hypot(tx - s.x, tz - s.z); s.m = 0; if (d > 60 || (s.go && d > 12)) { s.go = d > 12; const st = Math.min(d, Math.max(210, d * 1.5) * dt); s.d = tx < s.x ? -1 : 1; s.x += (tx - s.x) / d * st; s.z += (tz - s.z) / d * st; s.m = 1; } else s.go = false;
    if (Math.abs(m.x - 2430) < 500) NY.snd.fire(.3 * (1 - Math.abs(m.x - 2430) / 500));
    if (NY.sunK() > .6 && Math.random() < dt * .05) NY.snd.magpie();
  }

  // ---------- 그리기 ----------
  let gy = 0; const K = () => (G.port ? 1.02 : 1);
  const sc = (z) => K() * F / (D - z), sx = (x, z) => G.W / 2 + (x - w.cam.x) * sc(z), sy = (z, e = 0) => gy + 770 * (sc(z) - sc(0)) - (e - w.cam.e) * sc(z);
  w.proj = (x, z) => [sx(x, z), sy(z, hill(x)), sc(z)];
  function layer(n, par, y, s, a = 1) { const b = NY.ART[n], wd = (b[2] - b[0]) * s; if (a <= .01) return; let x = -((w.cam.x * par) % wd); while (x > -wd / 2) x -= wd; for (x += wd / 2; x < G.W + wd / 2; x += wd - 1.5) G.spr(n, x, y, s, { a }); }
  function lay(n, x, z, k, f = 1) { const [X, Y, s] = w.proj(x, z); if (X > -120 && X < G.W + 120) G.spr(n, X, Y, s * k, { sx: f }); } // 땅에 놓인 그림
  function ground(ctx) {
    const N = 34, top = [], xl = w.cam.x - G.W / 2 / sc(0) - 60, xr = w.cam.x + G.W / 2 / sc(0) + 60;
    for (let i = 0; i <= N; i++) { const x = lerp(xl, xr, i / N); top.push([sx(x, -40), sy(-40, hill(x))]); }
    const path = () => { ctx.beginPath(); ctx.moveTo(-40, G.H + 40); for (const [x, y] of top) ctx.lineTo(x, y); ctx.lineTo(G.W + 40, G.H + 40); ctx.closePath(); };
    ctx.save(); ctx.translate(0, -5); ctx.fillStyle = 'rgba(58,36,26,.15)'; path(); ctx.fill(); ctx.restore();
    const g = ctx.createLinearGradient(sx(2700, 200), 0, sx(3500, 200), 0); g.addColorStop(0, '#EADDC8'); g.addColorStop(1, '#D8CFAF'); path(); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#FFF9EC'; ctx.lineWidth = 3; ctx.stroke();
    // 앞쪽은 조금 어둡게
    const v = ctx.createLinearGradient(0, gy, 0, G.H); v.addColorStop(0, 'rgba(120,84,50,0)'); v.addColorStop(1, 'rgba(120,84,50,.17)'); ctx.fillStyle = v; path(); ctx.fill();
    // 길
    const road = (z0, z1, col, ln) => { ctx.beginPath(); for (let i = 0; i <= N; i++) { const x = lerp(xl, xr, i / N), wv = Math.sin(x * .0042) * 22; const X = sx(x, z0 + wv), Y = sy(z0 + wv, hill(x)); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } for (let i = N; i >= 0; i--) { const x = lerp(xl, xr, i / N), wv = Math.sin(x * .0042 + .5) * 22; ctx.lineTo(sx(x, z1 + wv), sy(z1 + wv, hill(x))); } ctx.closePath(); ctx.fillStyle = col; ctx.fill(); if (ln) { ctx.strokeStyle = ln; ctx.lineWidth = 2; ctx.stroke(); } };
    road(170, 306, 'rgba(120,84,50,.13)'); road(164, 298, '#F6ECDC', '#CDB591');
    for (let x = Math.ceil((xl - 60) / 128) * 128; x < xr; x += 152) { const k = Math.abs(Math.sin(x * 12.9)) % 1, z = 232 + Math.sin(x * .0042) * 22 + (k - .5) * 34; if (x > -1580 && x < 4080) { lay('step_' + (Math.abs(x / 128 | 0) % 6), x, z - 10, .84 + k * .22, x % 304 ? -1 : 1); lay('step_' + (Math.abs(x / 128 | 0) * 5 + 2) % 6, x + 66, z + 22, .62 + k * .18); } }
    // 마당 빗자루 자국, 눈 자리, 풀
    ctx.lineCap = 'round'; for (let x = Math.ceil(xl / 210) * 210; x < xr; x += 210) { const [X, Y, s] = w.proj(x, 118 + (x % 420 ? 26 : 0)); ctx.strokeStyle = 'rgba(150,112,74,.22)'; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(X, Y + i * 6, (58 - i * 5) * s, (15 - i * 2) * s, 0, Math.PI * 1.08, Math.PI * 1.9); ctx.stroke(); } if (x % 840 === 0) lay('drift_0', x + 60, 356, .95); }
    [[330, 96, 74], [-210, 116, 80], [-720, 104, 86], [-1260, 112, 84], [-1520, 330, 100], [-460, 336, 90], [1010, 110, 60], [2010, 100, 90], [2700, 104, 80], [2960, 110, 90], [3330, 340, 110], [3700, 60, 90], [3860, 350, 100]].forEach(([x, z, a]) => { lay('drift_' + (a / 10 | 0) % 3, x, z, a * .0112, a % 20 ? 1 : -1); });
  }
  // 앞에서 뒤로 넘어지는 그림자: 해가 뒤에서 비쳐요
  const shade = (ctx, X, Y, a, s, k) => { ctx.fillStyle = `rgba(58,36,26,${.2 + .05 * k})`; ctx.beginPath(); ctx.ellipse(X, Y + 1, a * s, a * .19 * s + 2, 0, 0, 7); ctx.fill(); if (k > .05) { ctx.fillStyle = `rgba(74,48,34,${.13 * k})`; ctx.beginPath(); ctx.moveTo(X - a * .78 * s, Y); ctx.lineTo(X + a * .78 * s, Y); ctx.lineTo(X + a * .55 * s - a * .5 * s, Y + a * 1.25 * s); ctx.quadraticCurveTo(X - a * .6 * s, Y + a * 1.5 * s, X - a * 1.25 * s, Y + a * 1.15 * s); ctx.closePath(); ctx.fill(); } };
  const open = (x) => { if (!w.born) return 1; const t = (G.t - w.born - .15 - Math.abs(x - w.cam.x) * .00055) / .62; return t >= 1 ? 1 : t <= 0 ? 0 : G.back(t); };
  const WIDE = { main: 460, kitchen: 250, gate: 280, wall: 160, pine_big: 60, pine_small: 40, persimmon: 46, dress: 190, jars: 112, pot: 104, pavilion: 150, lamp: 22, rock: 46, reed: 30, p_sign: 40, p_tuho: 70, p_jegi: 90, p_top: 0, p_neol: 0, p_yut: 0 };

  function poseOf(p, id, v) {
    const now = NY.now(), e = p.e && now - p.et < 2600 && now - p.et > -1500 ? p.e : ''; const back = p.a === 'b';
    if (e === 'wave' || e === 'clap') return [back ? 'upback' : 'up', e]; if (e === 'bok') return ['smile', e]; if (p.k3 && now - p.k3 < 900) return [back ? 'upback' : 'up', e]; return [back ? 'back' : 'front', e];
  }
  function person(ctx, p, id, v) {
    const [X, Y, s0] = w.proj(v.x, v.z); if (X < -120 || X > G.W + 120) return; const s = s0 * .95, [pose, e] = poseOf(p, id, v), pop = open(v.x);
    const hop = v.m ? Math.abs(Math.sin(G.t * 9 + v.at)) * 9 : Math.sin(G.t * 2.2 + v.at) * 1.2, tilt = v.m ? Math.sin(G.t * 9 + v.at) * .05 : 0;
    if (pop) G.person(p.o, pose, X, Y - hop * s, s, { flip: p.d < 0, rot: tilt, sy: pop });
    v.X = X; v.Y = Y; v.s = s; v.e = e;
  }
  function draw(ctx) {
    const p = NY.dawn(), k = NY.sunK(), sea = ease(clamp((w.cam.x - 2620) / 620, 0, 1)), H = G.H; gy = Math.round(G.port ? H * .56 : H * .565); w.gy = gy;
    ctx.clearRect(0, 0, G.W, H);
    const lift = w.cam.e * .22; // 언덕에 오르면 먼 마을이 내려가요
    layer('hill3', .05, gy + 36 + lift * .3, .9, 1 - sea); layer('hill2', .09, gy + 44 + lift * .5, .85, 1 - sea); layer('hill1', .15, gy + 52 + lift, .8, 1 - sea);
    layer('roofs2', .3, gy + 6 + lift * 1.6, .62, 1 - sea); layer('roofs1', .42, gy + 34 + lift * 2, .82, 1 - sea);
    const hor = gy - 96;
    if (sea > .01) { // 바다: 종이 물결 세 겹
      ctx.save(); ctx.globalAlpha = sea; const g = ctx.createLinearGradient(0, hor, 0, gy + 40); g.addColorStop(0, NY.mix('#6E7F9C', '#EBC49A', Math.min(1, k * 1.5))); g.addColorStop(1, NY.mix('#4B6484', '#7FA0B4', k)); ctx.fillStyle = g; ctx.fillRect(0, hor, G.W, H - hor); ctx.restore();
      G.spr('island', G.W * .5 + (3420 - w.cam.x) * .3, hor + 26, .95, { a: sea }); G.spr('island', G.W * .5 + (4380 - w.cam.x) * .3, hor + 20, .62, { a: sea, flip: 1 });
      if (k > .02) { const X = sunAt(); ctx.save(); ctx.globalAlpha = sea * Math.min(1, k * 2) * .85; for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? '#FFE6A8' : '#F6B56A'; const ww = 128 - i * 9 + Math.sin(G.t * 1.6 + i * 1.7) * 26; U.round(X - ww / 2, hor + 6 + i * 13, ww, 6, 3); ctx.fill(); } ctx.restore(); }
      [['wave1', 30, 14, .8], ['wave2', 58, -20, .95], ['wave3', 92, 26, 1.1], ['wave3', 146, -22, 1.25], ['wave3', 206, 24, 1.4], ['wave3', 272, -20, 1.55]].forEach(([n, y, v, s], i) => { const b = 1600 * s; for (let x = -((w.cam.x * (.3 + i * .08) + Math.sin(G.t * .6 + i) * v) % (80 * s)) - 100; x < G.W + b / 2; x += b - 1) G.spr(n, x + b / 2, hor + y + Math.sin(G.t * .9 + i * 2) * 3, s, { a: sea }); });
    }
    ground(ctx);
    ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = `rgba(46,44,92,${.42 * (1 - clamp((p - .1) / .6, 0, 1))})`; ctx.fillRect(0, 0, G.W, H); if (p > .3 && p < 1) { ctx.fillStyle = `rgba(228,120,80,${.2 * Math.sin((p - .3) / .7 * Math.PI)})`; ctx.fillRect(0, 0, G.W, H); } ctx.restore();
    // 조각과 사람을 뒤에서 앞으로
    const list = P.map((q) => ({ z: q[2], q })), pl = S().players;
    for (const id in pl) { const v = w.vis.get(id); if (v) list.push({ z: v.z, id, v }); }
    list.push({ z: w.sheep.z, sheep: 1 }); if (NY.net.kind === 'local' || !NY.is.klass()) for (const e of elders()) list.push({ z: 16, elder: e });
    if (S().room.mode !== 'solo' || w.kid) { /* 함께일 때는 마을 아이가 없어도 돼요 */ }
    list.sort((a, b) => a.z - b.z);
    for (const it of list) { if (it.q) { const [n, x, z] = it.q, [X, Y, s] = w.proj(x, z), r = (WIDE[n] || 60) * it.q[3]; if (X < -r * 1.4 - 160 || X > G.W + r * 1.4 + 160) continue; if (n !== 'wall') shade(ctx, X, Y, r, s, k * open(x)); } else if (it.v) { const [X, Y, s] = w.proj(it.v.x, it.v.z); shade(ctx, X, Y, 50, s, k); } else if (it.sheep) { const [X, Y, s] = w.proj(w.sheep.x, w.sheep.z); shade(ctx, X, Y, 34, s, k); } }
    for (const it of list) {
      if (it.q) {
        const [n, x, z, q, fl] = it.q, [X, Y, s0] = w.proj(x, z), s = s0 * q, r = (WIDE[n] || 60) * s; if (X < -r - 260 || X > G.W + r + 260) continue; const o = open(x); if (!o) continue;
        const sway = /pine|reed|persimmon/.test(n) ? Math.sin(G.t * .9 + x) * .006 : 0, op = { sy: o, flip: fl, rot: sway };
        if (n === 'main' || n === 'kitchen' || n === 'lamp') { const lit = 1 - clamp((p - .55) / .3, 0, 1); if (lit < 1) G.spr(n + '_day', X, Y, s, op); if (lit > 0) G.spr(n + '_lit', X, Y, s, { ...op, a: lit }); } else G.spr(n, X, Y, s, op);
        if (n[1] === '_' && o >= .98) { const y = YARD.find((q) => 'p_' + q[0] === n); if (y) U.tag(y[2], X, Y + 36 * s0, false, 21); }
        if (n === 'pot' && o >= .98) { NY.fire(ctx, X, Y - 2, s * .92); NY.steam(ctx, X, Y - 142 * s, s, NY.is.potHave() >= NY.is.potNeed() ? .8 : .4); }
      } else if (it.id) person(ctx, pl[it.id], it.id, it.v);
      else if (it.sheep) { const h = w.sheep, [X, Y, s] = w.proj(h.x, h.z); G.sheep(X, Y - (h.m ? Math.abs(Math.sin(G.t * 11)) * 8 : 0), s, { flip: h.d < 0, sy: open(h.x) }); h.X = X; h.Y = Y; h.s = s; }
      else if (it.elder) { const [X, Y, s] = w.proj(it.elder.x, 0), o = open(it.elder.x); G.person(it.elder.o, 'sit', X, Y - 50 * s, s * .84, { sy: o, flip: it.elder.f }); it.elder.X = X; it.elder.Y = Y; }
    }
    ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = `rgba(40,48,86,${.17 * (1 - clamp((p - .1) / .55, 0, 1))})`; ctx.fillRect(0, 0, G.W, H); ctx.restore();
    kites(ctx);
    NY.drawSky(ctx, { p, hor: sea > .5 ? hor : gy - 60, sunX: sunAt(), par: w.cam.x / 900, up: G.port ? 210 : 128, r: G.port ? 96 : 104 });
    // 불빛 번짐
    const n = 1 - clamp((p - .35) / .4, 0, 1); if (n > .02) { for (const [x, z, y, r, a] of [[1480, 0, 110, 330, .3], [1210, 0, 120, 200, .2], [1750, 0, 120, 200, .2], [2430, 0, 80, 240, .16], [2430, 122, 20, 170, .12], [985 + 34, 62, 130, 130, .34], [2215 + 34, 70, 130, 130, .34], [3290 + 34, 34, 130, 130, .34]]) { const [X, Y, s] = w.proj(x, z); if (X > -r && X < G.W + r) NY.glow(ctx, X, Y - y * s, r * s, a * n * (.93 + .07 * Math.sin(G.t * 5 + x))); } }
    if (k > .15 && k < 1) NY.confetti(ctx, Math.min(1, (k - .15) * 5, (1 - k) * 5));
    names(ctx); hud(ctx);
  }
  const sunAt = () => G.W * .5 + (3790 - w.cam.x) * .1;
  const EL = [{ s: 'l', n: '할머니', o: '532200', x: 1392, f: 0 }, { s: 'r', n: '할아버지', o: '641434', x: 1568, f: 1 }];
  NY.ELDER = EL; const elders = () => EL.filter((e) => !S().seats[e.s]);

  // 하늘의 연
  w.kiteAt = (id) => { const ids = Object.keys(S().wishes).sort(), i = ids.indexOf(id), n = ids.length, col = Math.ceil(Math.sqrt(n * 2.6)), r = Math.floor(i / col), c = i % col, big = n > 12 ? .52 : n > 5 ? .68 : .84; const X = 3790 + (c - (Math.min(col, n - r * col) - 1) / 2) * Math.min(330, 1500 / col) + (r % 2) * 46, Y = 330 + r * (n > 12 ? 92 : 122) + (c % 2) * 42; return [X, Y, big]; };
  function kites(ctx) {
    const ws = S().wishes; ctx.save(); ctx.globalCompositeOperation = 'destination-over';
    w.kh = [];
    for (const id in ws) {
      const q = ws[id], [kx, ky, s] = w.kiteAt(id), age = w.flew && w.flew[id] != null ? G.t - w.flew[id] : 99, up = ease(clamp(age / 2.4, 0, 1)), sway = Math.sin(G.t * .9 + kx) * 12;
      const x = G.W / 2 + (kx - w.cam.x) * .74 + sway, y1 = Math.max(118, gy - ky * (G.port ? 1.25 : 1)) + Math.cos(G.t * 1.2 + kx) * 7, y = lerp(gy - 40, y1, up); if (x < -120 || x > G.W + 120) continue;
      NY.kite(q.k, q.c, x, y, s * (.55 + .45 * up), { rot: Math.sin(G.t * 1.1 + kx) * .07 });
      const v = w.vis.get(id), on = v && S().players[id] && v.x > 3380, bx = on ? sx(v.x, v.z) + 34 * sc(v.z) : G.W / 2 + (kx * .6 + 3790 * .4 - w.cam.x) * .8, by = on ? sy(v.z, hill(v.x)) - 120 * sc(v.z) : gy + 6;
      ctx.strokeStyle = 'rgba(255,253,244,.9)'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x, y + 30 * s); ctx.quadraticCurveTo(lerp(x, bx, .3), lerp(y, by, .75), bx, by); ctx.stroke();
      w.kh.push({ id, x, y, s });
    }
    ctx.restore();
  }
  // ---------- 이름표, 인사 ----------
  function names(ctx) {
    const now = NY.now(), many = Object.keys(S().players).length > 12, size = G.W < 700 ? 22 : many ? 18 : 21;
    if (w.cam.x < 2300 && w.cam.x > 700) for (const e of elders()) if (e.X != null && open(e.x) >= 1) U.tag(e.n, e.X, e.Y - 238 * sc(0), false, 18);
    const D0 = { dress: '옷 고르는 중', cook: '떡 써는 중', eat: '떡국 먹는 중', bow: '세배하는 중', sit: '어른 자리', wish: '소원 쓰는 중', jegi: '제기 차는 중', top: '팽이 치는 중', neol: '널 뛰는 중', tuho: '투호 하는 중', yut: '윷놀이 하는 중' };
    // 사람이 많으면 내 가까이 있는 친구 이름만 보여 줘요
    const m0 = me(), far = (v) => Math.abs(v.x - m0.x) + Math.abs(v.z - m0.z) * 1.6, close = many ? new Set(Object.keys(S().players).filter((id) => w.vis.get(id)).sort((a, b) => far(w.vis.get(a)) - far(w.vis.get(b))).slice(0, 7)) : null;
    const put = [], ids = Object.keys(S().players).filter((id) => w.vis.get(id)).sort((x, y) => (y === S().me) - (x === S().me) || far(w.vis.get(x)) - far(w.vis.get(y)));
    // 이름표가 겹치면 한 칸 위로 올려요
    const spot = (n, x, y) => { const hw = U.width(n, size, 1) / 2 + 12; for (let i = 0; i < (many ? 2 : 4); i++, y -= size + 14) if (!put.some((q) => Math.abs(q[0] - x) < q[2] + hw && Math.abs(q[1] - y) < size + 12)) { put.push([x, y, hw]); return y; } return null; };
    for (const id of ids) {
      const p = S().players[id], v = w.vis.get(id); if (!v || v.X == null || v.X < -80 || v.X > G.W + 80) continue; const mine = id === S().me, top = v.Y - (214 + [0, 0, 12, 20, 14][+(p.o || '')[5] || 0]) * v.s; // 모자를 쓰면 이름표를 모자 위로 올려요
      const ty = !close || close.has(id) ? spot(p.n, v.X, top) : null, near = ty != null; if (near) U.tag(p.n, v.X, ty, mine, size); const st = near && !mine && D0[p.a]; if (st) U.text(st, v.X, ty - 26, 18, { body: 1, c: '#FFF9EC', halo: 'rgba(62,47,42,.75)' });
      const t = (now - p.et) / 1000; if (v.e === 'bok') U.bubble('새해 복 많이 받으세요!', v.X, top - 20, { size: 23 }); else if (v.e === 'wave') U.bubble('안녕!', v.X, top - 20, { size: 23 });
      else if (v.e === 'heart') for (let i = 0; i < 4; i++) { const u = t / 2.4 - i * .12; if (u > 0 && u < 1) { ctx.save(); ctx.globalAlpha = 1 - u; U.icon('heart', v.X + Math.sin(u * 8 + i * 2) * 20 + (i - 1.5) * 16, top - 20 - u * 90, 34, '#D9485E'); ctx.restore(); } }
      else if (v.e === 'clap') for (let i = 0; i < 3; i++) { const u = (t * 1.6 + i / 3) % 1; ctx.save(); ctx.globalAlpha = 1 - u; U.icon('star', v.X + (i - 1) * 46, top + 40 - u * 60, 26, C.gold); ctx.restore(); }
    }
    // 누른 연의 소원
    if (w.tapKite && G.t < w.tapKite.end) { const h = (w.kh || []).find((q) => q.id === w.tapKite.id), q = S().wishes[w.tapKite.id]; if (h && q) U.bubble(q.p ? '마음속에 간직한 소원이에요' : q.t || W.wish[q.w] || '', h.x, h.y - 62 * h.s, { size: 25 }); }
  }

  // ---------- 화면 위 버튼 ----------
  // 다음에 하면 좋은 것 하나
  NY.next = () => {
    const g = NY.prog, sun = NY.is.risen();
    if (!g.dress) return ['dress', '옷방에서 한복을 입어 봐요']; if (!g.cut && !(g.eat)) return ['pot', '솥 앞에서 떡을 썰어요'];
    if (!sun) return ['hill', NY.is.canSun() ? '언덕에 올라 해를 띄워요' : '언덕에 올라 해를 기다려요']; if (!g.wish) return ['hill', '언덕에서 소원 연을 날려요'];
    if (!g.eat) return ['pot', '떡국이 끓었어요. 먹으러 가요']; if (!g.sebae) return ['sebae', '집에 들어가 세배해요']; if (!g.play) return ['play', '놀이마당에서 놀아요']; return [null, '다 했어요! 마을에서 더 놀아도 돼요'];
  };
  function action() {
    const m = me(), sun = NY.is.risen(), T = NY.is.sunT(), near = (n, dx, dz) => Math.abs(m.x - SPOT[n][0]) < dx && m.z < dz;
    if (near('dress', 175, 290)) return { t: '옷 입기', i: 'cloth', fn: () => G.go(NY.dress) };
    for (const [k, x, t, ic] of YARD) if (Math.abs(m.x - x) < 128 && m.z < 330) return { t, pic: ic, fn: () => G.go(NY[k]) };
    if (near('sebae', 185, 290)) return { t: '들어가기', i: 'house', fn: () => G.go(NY.sebae) };
    if (Math.abs(m.x - 2430) < 235) return NY.prog.cut && NY.kitchen.ready() ? { t: '떡국 먹기', pic: 'bowl', fn: () => G.go(NY.kitchen) } : { t: '떡 썰기', pic: 'log', fn: () => G.go(NY.kitchen) };
    if (m.x > 3400) {
      if (!sun && T < -900) return NY.is.canSun() ? { t: '해 띄우기', i: 'sun', fn: () => { NY.net.sun(NY.now() + CFG.count * 1000); } } : { t: '기다려요', i: 'sun', fn: () => U.toast('마을을 연 사람이 해를 띄워요') };
      if (w.pull) return { t: '당기기', pic: 'reel', fn: NY.pullKite }; if (sun || T >= 0) return S().wishes[S().me] ? { t: '소원 바꾸기', i: 'pen', fn: () => NY.wish.open() } : { t: '소원 쓰기', pic: 'kite_0', fn: () => NY.wish.open() };
    }
    return null;
  }
  w.action = action;
  function hud(ctx) {
    const st = S(), m = me(), L = G.L, T0 = G.T, R = G.W - G.Rt, port = G.port;
    // 연 누르기
    for (const h of w.kh || []) U.hit('kite-' + h.id, h.x - 52 * h.s, h.y - 60 * h.s, 104 * h.s, 124 * h.s, () => { w.tapKite = { id: h.id, end: G.t + 5 }; NY.snd.pop(); }, { name: '소원 연' });
    // 왼쪽 위: 마을 이름과 할 일 도장
    const nm = st.room.mode === 'solo' ? '혼자 노는 마을' : (st.room.mode === 'family' ? '가족 마을 ' : '학급 마을 ') + NY.is.count() + '명', done = [['dress', 'cloth'], ['cut', 'knife'], ['sun', 'sun'], ['wish', 'kite'], ['eat', 'bowl'], ['sebae', 'bow'], ['play', 'jegi']], cw = 337;
    U.card(L, T0, cw, 98); U.text(nm, L + 20, T0 + 36, 23, { align: 'left' }); done.forEach(([k, ic], i) => { const x = L + 34 + i * 45, y = T0 + 67, on = NY.prog[k]; U.oct(x, y, 18, on ? C.main : C.paper, on ? C.mainLo : C.line); U.icon(ic, x, y, 23, on ? '#FFF3DF' : 'rgba(122,101,90,.6)'); U.hit('st-' + k, x - 21, y - 22, 42, 44, () => go({ dress: 'dress', cut: 'pot', eat: 'pot', sun: 'hill', wish: 'hill', sebae: 'sebae', play: 'play' }[k]), { name: { dress: '옷방으로', cut: '떡국 솥으로', eat: '떡국 솥으로', sun: '언덕으로', wish: '언덕으로', sebae: '세배하는 집으로', play: '놀이마당으로' }[k] }); });
    U.round_('menu', R - 34, T0 + 36, 34, '', 'menu', () => NY.menu.open(), { name: '메뉴' });
    U.round_('bag', R - 112, T0 + 36, 34, '', null, () => NY.bag.open(), { name: '복주머니' }); G.spr('pouch', R - 112, T0 + 58, .44); if (NY.newBag) { ctx.fillStyle = C.main; ctx.beginPath(); ctx.arc(R - 88, T0 + 13, 10, 0, 7); ctx.fill(); }
    // 다음 할 일 표시: 화살표와 길잡이
    const [where, msg] = NY.next(), busy = w.pull; let y = G.H - G.B;
    if (where && !busy) { const s = SPOT[where], [X, Y] = w.proj(s[0], where === 'hill' ? 150 : 60), dist = Math.abs(m.x - s[0]); if (dist > (where === 'hill' ? 420 : where === 'play' ? 860 : 250)) { const rt = X > G.W - 80, lt = X < 80, bx = clamp(X, L + 90, R - 90), by = rt || lt ? gy - (port ? 60 : 30) : Math.max(T0 + 150, Y - (where === 'hill' ? 150 : 250) * sc(60)); const lab = { dress: '옷방', pot: '떡국 솥', hill: '해맞이 언덕', sebae: '세배하는 집', play: '놀이마당' }[where], bw = U.width(lab, 25) + 78, xx = clamp(bx, L + bw / 2, R - bw / 2), bob = Math.sin(G.t * 3) * 5; U.btn('go', xx - bw / 2, by + bob - 27, bw, 54, lab, () => go(where), { icon: rt ? 'next' : lt ? 'back' : 'down', kind: 'main', size: 25, r: 27 }); } }
    // 오른쪽 아래: 큰 버튼과 인사
    const a = action(), r = port ? 78 : 76, ax = R - r - 4, ay = y - r - 6;
    if (a && a.pic) NY.folk.pic('act', ax, ay, r, a.t, a.pic, a.fn, { main: true }); else if (a) U.round_('act', ax, ay, r, a.t, a.i, a.fn, { main: true });
    const ex = ax - (a ? r + 52 : -r + 44), ey = y - 48; U.round_('emo', ex, ey, 42, '', 'hand', () => { w.emo = !w.emo; }, { name: '인사' });
    if (w.emo) { const ic = { wave: 'hand', heart: 'heart', clap: 'claps', bok: 'bow' }; W.emote.forEach(([k, t], i) => U.btn('emo-' + k, Math.min(ex - 92, R - 184), ey - 122 - i * 64, 184, 56, t, () => emote(k), { icon: ic[k], size: 24 })); }
    // 조이스틱 자리
    if (G.touch || w.stick) { const j = w.stick || { x: L + 96, y: y - 96, dx: 0, dy: 0 }; ctx.save(); ctx.globalAlpha = w.stick ? .95 : .6; ctx.beginPath(); ctx.arc(j.x, j.y, 74, 0, 7); ctx.fillStyle = 'rgba(255,253,248,.4)'; ctx.fill(); ctx.strokeStyle = '#FFFDF8'; ctx.lineWidth = 3; ctx.stroke(); ctx.beginPath(); ctx.arc(j.x + j.dx * 56, j.y + j.dy * 56, 34, 0, 7); ctx.fillStyle = C.paper; ctx.fill(); ctx.strokeStyle = C.line; ctx.stroke(); ctx.restore(); }
    // 안내 한 줄
    const h = w.sheep, tip = busy ? '세 번 당겨서 연을 올려요' : NY.is.sunT() > -900 && NY.sunK() < 1 && NY.sunK() > 0 ? '' : msg;
    if (tip && !w.emo) { if (port) U.hint(tip, T0 + 112, { pad: 40 }); else if (G.W > 1180) U.hint(tip, y - 64, { pad: 760, x: G.W / 2 - 40 }); else U.hint(tip, T0 + 8, { pad: 560, x: (L + cw + R - 150) / 2, size: 23 }); }
    if (!G.touch && !w.keyed && G.t - w.born < 12 && w.born) U.text('방향키로 걷고, 스페이스로 눌러요', L + 6, y - 14, 21, { align: 'left', body: 1, c: '#FFF9EC', halo: 'rgba(62,47,42,.7)' });
  }
})();
