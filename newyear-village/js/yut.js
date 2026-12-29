// 윷놀이: 윷을 던져 말을 움직여요. 한 판에 네 사람까지, 빈 편은 마을 어른이 맡아요.
//   함께 할 때는 tab/y번호/s 에 지금 판을 글 한 줄로 적어요: 차례|붉은 말|푸른 말|남은 끗|던질 수|방금 한 일|이긴 편
//   차례 = 자리 번호(0~3, 짝수 붉은 편, 홀수 푸른 편). 말 자리: -1 아직, 0 참먹이, 1~19 바깥, 20~28 지름길, 29 나감
(function () {
  const NY = window.NY, G = NY.G, U = NY.U, C = NY.C, F = NY.folk, W = NY.W, S = () => NY.net.st, { clamp, lerp, ease } = G;
  const NAME = ['', '도', '개', '걸', '윷', '모'], WHO = ['', '돼지', '개', '양', '소', '말'], PIC = ['', 'y_pig', 'y_dog', 'y_sheep', 'y_ox', 'y_horse'], SIDE = ['붉은 편', '푸른 편'], COL = [C.main, '#35507E'];
  // ---------- 판의 길 ----------
  const R = 216, POS = []; for (let i = 0; i < 5; i++) { POS[i] = [R, R - i * R * .4]; POS[5 + i] = [R - i * R * .4, -R]; POS[10 + i] = [-R, -R + i * R * .4]; POS[15 + i] = [-R + i * R * .4, R]; } POS[20] = [R * .66, -R * .66]; POS[21] = [R * .33, -R * .33]; POS[22] = [0, 0]; POS[23] = [-R * .33, R * .33]; POS[24] = [-R * .66, R * .66]; POS[25] = [-R * .66, -R * .66]; POS[26] = [-R * .33, -R * .33]; POS[27] = [R * .33, R * .33]; POS[28] = [R * .66, R * .66];
  // 한 칸 앞. from 은 바로 앞 칸(가운데를 지날 때 어느 길에서 왔는지), first 는 막 떠날 때
  const step = (n, from, first) => { if (n < 0) return 1; if (n === 0) return 29; if (first) { if (n === 5) return 20; if (n === 10) return 25; if (n === 22) return 27; } if (n === 19 || n === 28) return 0; if (n === 22) return from === 21 ? 23 : 27; if (n === 24) return 15; if (n === 21 || n === 26) return 22; return n + 1; };
  const walk = (n, k) => { const p = [n]; let from = -9, cur = n; for (let i = 0; i < k && cur !== 29; i++) { const nx = step(cur, from, i === 0); from = cur; cur = nx; p.push(cur); } return p; };
  const R_ = { step, walk, POS };
  // ---------- 규칙 ----------
  const fresh = (n) => ({ turn: 0, p: [Array(n).fill(-1), Array(n).fill(-1)], q: [], can: 1, act: 's', win: -1 });
  const pack = (g) => [g.turn, g.p[0].join('.'), g.p[1].join('.'), g.q.join(''), g.can, g.act, g.win].join('|');
  const open = (s) => { const a = String(s).split('|'), nums = (t) => t.split('.').map(Number); if (a.length !== 7) return null; const g = { turn: +a[0], p: [nums(a[1]), nums(a[2])], q: [...a[3]].map(Number), can: +a[4], act: a[5], win: +a[6] }; return g.p[0].length && g.p[0].length === g.p[1].length && [...g.p[0], ...g.p[1]].every((v) => v >= -1 && v <= 29) && g.q.every((v) => v > 0 && v < 6) ? g : null; };
  const copy = (g) => ({ ...g, p: [[...g.p[0]], [...g.p[1]]], q: [...g.q] });
  const roll = () => { const f = [0, 0, 0, 0].map(() => (Math.random() < .57 ? 1 : 0)), n = f.reduce((a, b) => a + b, 0); return { f, n: n || 5 }; };
  // 던지기
  const doThrow = (g0, r = roll()) => { const g = copy(g0); g.can--; g.q.push(r.n); if (r.n >= 4 && g.q.length < 12) g.can++; g.act = 't' + r.n + '.' + r.f.join(''); return g; };
  // 움직일 수 있는 말: 자리마다 하나씩(업힌 말은 함께, 아직 안 나온 말은 하나)
  const movable = (g, sd) => { const out = [], seen = new Set(); g.p[sd].forEach((n, i) => { if (n === 29 || seen.has(n)) return; seen.add(n); out.push(i); }); return out; };
  const doMove = (g0, i, qi) => { const g = copy(g0), sd = g.turn % 2, n = g.p[sd][i], k = g.q[qi], path = walk(n, k), to = path[path.length - 1]; g.q.splice(qi, 1); const who = n < 0 ? [i] : g.p[sd].map((v, j) => (v === n ? j : -1)).filter((j) => j >= 0); for (const j of who) g.p[sd][j] = to; let hit = 0; if (to !== 29) g.p[1 - sd] = g.p[1 - sd].map((v) => { if (v === to) { hit++; return -1; } return v; }); if (hit) g.can++; g.act = `m${sd}.${i}.${n}.${k}.${hit}`; if (g.p[sd].every((v) => v === 29)) { g.win = sd; g.q = []; g.can = 0; } return g; };
  // 마을 어른의 생각: 나가기, 잡기, 업기, 지름길, 앞선 말
  const best = (g) => { const sd = g.turn % 2; let b = null; g.q.forEach((k, qi) => movable(g, sd).forEach((i) => { const n = g.p[sd][i], to = walk(n, k).pop(), team = g.p[sd].filter((v) => v === n && n >= 0).length || 1; let v = to === 29 ? 60 * team : 0; if (to !== 29) { v += g.p[1 - sd].filter((q) => q === to).length * 50; v += g.p[sd].some((q, j) => j !== i && q === to) ? 22 : 0; v += to === 5 ? 16 : to === 10 ? 12 : to === 22 ? 24 : to === 0 ? 18 : 0; v += Math.min(20, to) * .4; } if (n < 0) v += 3; if (!b || v > b.v) b = { v, i, qi }; })); return b; };
  Object.assign(R_, { fresh, pack, open, doThrow, doMove, movable, best });

  // ---------- 화면 ----------
  const Y = NY.yutGame = {
    R: R_, always: 1, noScore: 1, ownReady: 1, ownEnd: 1, menuKeys: 1, id: null, seat: 0, size: 2, table: 0,
    enter() { Y.pick(0); }, leave() { if (Y.id) { NY.net.off(Y.id, Y.seat); Y.id = null; } },
    reset() { Object.assign(Y, { g: null, line: [], anim: null, pick_: 0, hold: 0, think: 0, idle: G.t, busy: false, show: null, stat: '' }); },
    n: () => (NY.CFG.tables[S().room.mode] || { y: 1 }).y,
    here: (id) => !!(id && S().players[id] && (id === S().me || S().players[id].a === 'yut')),
    tb: (i) => S().tab['y' + i] || { seat: {} },
    async pick(skip) { // 친구가 기다리는 판 → 빈 판. skip 이면 다음 판으로
      if (!NY.is.online()) { Y.id = null; Y.seat = 0; Y.table = 0; return; }
      const n = Y.n(), free = (i) => [0, 1, 2, 3].filter((k) => !Y.here(Y.tb(i).seat[k])), busy = (i) => 4 - free(i).length; let L = [...Array(n).keys()]; if (skip) L = L.map((i) => (Y.table + 1 + i) % n).slice(0, n - 1); else L.sort((a, b) => (busy(b) % 4 ? 1 : 0) - (busy(a) % 4 ? 1 : 0) || a - b);
      if (Y.id) { NY.net.off(Y.id, Y.seat); Y.id = null; } Y.reset();
      for (const i of L) { const f = free(i); for (const k of f.slice(0, 2)) if (await NY.net.take('y' + i, k)) { if (G.scene !== NY.yut) { NY.net.off('y' + i, k); return; } Y.id = 'y' + i; Y.table = i; Y.seat = k; Y.seen = Y.sn(); const s = Y.tb(i).s, g = s && open(s.v); if (g && g.win < 0 && busy(i) > (Y.here(S().me) ? 1 : 0) && f.length < 4) { Y.g = g; NY.yut.st = 'play'; } else NY.yut.st = 'ready'; return; } }
    },
    sn: () => { const t = Y.id && S().tab[Y.id]; return t && t.s ? t.s.n : 0; },
    seats: () => (Y.id ? [0, 1, 2, 3].map((k) => { const id = Y.tb(Y.table).seat[k]; return k === Y.seat ? S().me : Y.here(id) ? id : null; }) : [S().me, null, null, null]),
    // 지금 차례인 사람(없으면 마을 어른)과, 어른 몫을 움직이는 사람
    human: () => { const id = Y.seats()[Y.g.turn]; return id && !(NY.isBot && NY.isBot(id)) ? id : null; }, runner: () => Y.seats().find((id) => id && !(NY.isBot && NY.isBot(id))) === S().me,
    my: () => Y.g && Y.g.win < 0 && Y.human() === S().me && !Y.anim && !Y.line.length && !Y.busy,
    next(g) { // 다음 차례: 다른 편에서 아까 던진 사람 다음 사람
      const sd = 1 - (g.turn % 2), s = Y.seats(), L = [sd, sd + 2], last = Y.lastSeat && Y.lastSeat[sd]; const ord = last === sd ? [sd + 2, sd] : [sd, sd + 2]; const k = ord.find((q) => s[q]); g.turn = k == null ? L[0] : k; g.can = 1; g.q = []; },
    start() { const g = fresh(Y.size); g.turn = Y.seats().findIndex((id) => id === S().me); if (g.turn < 0) g.turn = 0; Y.push(g); },
    // 새 판을 모두에게
    async push(g) { if (Y.busy) return; Y.busy = true; const n = Y.sn() + 1; if (Y.id) { Y.seen = n; const ok = await NY.net.turn(Y.id, n, pack(g)); if (!ok) { Y.seen = n - 1; Y.busy = false; return; } } Y.busy = false; Y.take(g); },
    take(g) { (Y.lastSeat = Y.lastSeat || [null, null])[g.turn % 2] = g.turn; Y.line.push(g); Y.idle = G.t; Y.think = 0; },
    throw_() { if (!Y.g || !Y.g.can) return; Y.push(doThrow(Y.g)); }, move_(i, qi) { const g = doMove(Y.g, i, qi); if (g.win < 0 && !g.can && !g.q.length) Y.next(g); Y.push(g); },
    act() { // 사람 대신 한 번(마을 어른)
      const g = Y.g; if (g.can) return Y.throw_(); const b = best(g); if (b) Y.move_(b.i, b.qi); else { const q = copy(g); q.q = []; q.act = 'p'; Y.next(q); Y.push(q); } },
    update(dt) {
      const s = NY.yut, t = Y.id && S().tab[Y.id];
      if (t && t.s && t.s.n > (Y.seen || 0)) { Y.seen = t.s.n; const g = open(t.s.v); if (g) { if (g.act === 's') { Y.line = []; Y.anim = null; } Y.take(g); } }
      if (!Y.anim && Y.line.length) { const g = Y.line.shift(), a = g.act; if (a === 's') { Y.g = g; Y.show = null; s.st = 'play'; s.at = G.t; Y.pick_ = 0; F.pop('시작!', G.W / 2, G.H * .4, C.main, 60); NY.snd.good(); } else if (a[0] === 't') { const [n, f] = a.slice(1).split('.'); Y.anim = { k: 't', n: +n, f: [...f].map(Number), t: 0, T: 1.75, g, sd: g.turn % 2 }; NY.snd.whoosh(); } else if (a[0] === 'm') { const [sd, i, from, k, hit] = a.slice(1).split('.').map(Number), path = walk(from, k), q = (path.length - 1) * .24 + .42; Y.anim = { k: 'm', sd, i, from, path, hit, t: 0, T: q, g, st: 0 }; } else { Y.g = g; } }
      const m = Y.anim; if (m) { m.t += dt * (1 + Math.min(3, Y.line.length)); // 밀린 것이 있으면 빨리 보여 줘요
        if (m.k === 't' && !m.snd && m.t > .62) { m.snd = 1; NY.snd.sticks(); } if (m.k === 't' && !m.say && m.t > .95) { m.say = 1; const [x, y] = Y.box(); F.pop(NAME[m.n] + '!', x, y - 150, C.main, 84); if (m.n >= 4) NY.snd.good(); } if (m.k === 'm') { const st = Math.min(m.path.length - 1, Math.floor(m.t / .24)); if (st > m.st) { m.st = st; NY.snd.tap(); } } if (m.t >= m.T) { Y.anim = null; Y.g = m.g; Y.pick_ = 0; Y.idle = G.t; if (m.k === 'm') { if (m.hit) { F.pop('잡았다!', ...Y.at(m.path[m.path.length - 1]), C.main, 52); NY.snd.good(); } else if (m.path[m.path.length - 1] === 29) { F.pop('나갔다!', ...Y.at(0), COL[m.sd], 48); NY.snd.good(); } } else Y.show = { n: m.n, f: m.f, end: G.t + 1.6 }; if (Y.g.win >= 0) Y.over(s); } return; }
      if (s.st !== 'play' || !Y.g || Y.g.win >= 0 || Y.busy) return;
      if (Y.hold && G.t - (Y.shk || 0) > .11) { Y.shk = G.t; NY.snd.shake(); }
      if (!Y.human() && Y.runner()) { Y.think += dt; if (Y.think > (Y.g.can ? .9 : 1.1)) { Y.think = 0; Y.act(); } }
    },
    over(s) { const sd = Y.g.win, won = Y.seat % 2 === sd; s.st = 'play'; s.end(won ? (NY.save.best.yut || 0) + 1 : 0); s.won = won; if (won) { NY.net.me({ e: 'clap', et: NY.now() }, true); } },
    // ---------- 자리 잡기 ----------
    geo() { const port = G.port, pw = port ? G.W - 24 : clamp(G.W * .31, 270, 430), z = port ? Math.min((G.W - 20) / 606, (G.H - 470) / 606) : Math.min((G.H - 20) / 606, (G.W - pw - 44) / 606); return { port, z, x: port ? G.W / 2 : (G.W - pw - 20) / 2, y: port ? G.T + 72 + 303 * z : G.H / 2, pw, px: port ? 12 : G.W - pw - 12, py: port ? G.T + 84 + 606 * z : G.T }; },
    box() { const g = Y.geo(); return [g.x, g.y]; }, at(n) { const g = Y.geo(), p = POS[n === 29 || n < 0 ? 0 : n]; return [g.x + p[0] * g.z * 1.06, g.y + p[1] * g.z * 1.06]; },
    down() {}, key(k) { if (Y.my() && Y.g.can && (k === ' ' || k === 'Enter')) Y.hold = G.t; else if (Y.my() && !Y.g.can && (k === ' ' || k === 'Enter')) { const b = best(Y.g); const i = Y.sel != null && movable(Y.g, Y.g.turn % 2).includes(Y.sel) ? Y.sel : b && b.i; if (i != null) Y.move_(i, Math.min(Y.pick_, Y.g.q.length - 1)); } }, keyUp(k) { if ((k === ' ' || k === 'Enter') && Y.hold) { Y.hold = 0; if (Y.my()) Y.throw_(); } },
    draw, 
  };
  const mal = (ctx, sd, x, y, s, n, o = {}) => { F.shadow(ctx, x, y + 2, 30 * s, 9 * s, .34); G.spr(sd ? 'mal_b' : 'mal_r', x, y, s, o); if (n > 1) { U.oct(x + 25 * s, y - 62 * s, 14, COL[sd], '#FFF6E6'); U.text(String(n), x + 25 * s, y - 56 * s, 19, { c: '#FFF9EC' }); } };
  // 던진 윷가락 넷
  function sticks(ctx, x, y, z, f, t) { const a = clamp(t / .62, 0, 1), up = Math.sin(a * Math.PI), set = a >= 1; [[-96, 8, .32], [-30, -26, 1.24], [40, 16, -.42], [104, -10, .86]].forEach(([dx, dy, r], i) => { const X = x + dx * z * (.3 + a * .85), Y0 = y + dy * z + 26 * z * (1 - a), H = up * (230 + i * 24) * z, rot = r + (1 - a) * (7 + i), face = set ? f[i] : Math.floor(t * 19 + i) % 2; F.shadow(ctx, X, y + dy * z + 40 * z, 60 * z, 13 * z, .3 - up * .18); G.spr(face ? 'yut_flat' : 'yut_back', X, Y0 - H, .78 * z, { rot, sy: set ? 1 : .55 + .45 * Math.abs(Math.cos(t * 15 + i)) }); }); }
  function draw(ctx, s) {
    const g = Y.geo(), { port, z, x, y, pw, px, py } = g, H = G.H; F.yard(ctx, port ? H * .16 : H * .2, { z: .7 });
    F.shadow(ctx, x, y + 14, 350 * z, 340 * z, .3); G.spr('yutpan', x, y, z * 1.0);
    if (s.st === 'ready' && !Y.anim) { ready(ctx, s, g); return; }
    const q = Y.g; if (!q) return; const sd = q.turn % 2, my = Y.my(), m = Y.anim, mv = my && !q.can && q.q.length ? movable(q, sd) : [], qi = Math.min(Y.pick_, q.q.length - 1);
    // 갈 곳 미리 보기
    if (mv.length) mv.forEach((i) => { const to = walk(q.p[sd][i], q.q[qi]).pop(), [X, Y1] = Y.at(to); if (to !== 29) NY.glow(ctx, X, Y1, 40 * z, .5 + .2 * Math.sin(G.t * 5), '255,196,98'); });
    // 말
    const L = []; [0, 1].forEach((k) => { const seen = {}; q.p[k].forEach((n, i) => { if (n < 0 || n === 29) return; if (m && m.k === 'm' && m.sd === k && n === m.from) return; if (seen[n]) { seen[n].c++; return; } seen[n] = { k, i, n, c: 1 }; L.push(seen[n]); }); });
    L.sort((a, b) => POS[a.n][1] - POS[b.n][1]); for (const e of L) { const [X, Y1] = Y.at(e.n), on = my && e.k === sd && mv.includes(e.i), hop = on ? Math.abs(Math.sin(G.t * 4)) * 9 : 0; if (on) NY.glow(ctx, X, Y1 - 24 * z, 56 * z, .5); mal(ctx, e.k, X, Y1 + 12 * z - hop, .92 * z, e.c); if (on) U.hit('mal-' + e.i, X - 34 * z, Y1 - 66 * z, 68 * z, 92 * z, () => Y.move_(e.i, qi), { name: SIDE[sd] + ' 말' }); }
    if (m && m.k === 'm') { const c = m.from < 0 ? 1 : q.p[m.sd].filter((n) => n === m.from).length, u = m.t / .24, i = Math.min(m.path.length - 2, Math.floor(u)), f = clamp(u - i, 0, 1), A = m.path[i] < 0 ? [x + 262 * z, y + 262 * z] : Y.at(m.path[i]), B = m.path[i + 1] === 29 ? [x + 300 * z, y + 300 * z] : Y.at(m.path[i + 1]), hop = Math.sin(f * Math.PI) * 40 * z; mal(ctx, m.sd, lerp(A[0], B[0], ease(f)), lerp(A[1], B[1], ease(f)) + 12 * z - hop, .98 * z, c); }
    // 윷 던지는 모습
    if (m && m.k === 't') { ctx.save(); ctx.globalAlpha = Math.min(1, (m.T - m.t) * 5); sticks(ctx, x, y, z * 1.12, m.f, m.t); ctx.restore(); }
    else if (Y.hold && my) { const j = Math.sin(G.t * 42) * 6; [-1.5, -.5, .5, 1.5].forEach((i, k) => G.spr(k % 2 ? 'yut_back' : 'yut_flat', x + i * 34 * z + j, y - 10 + Math.cos(G.t * 38 + k) * 7, .8 * z, { rot: i * .1 + j * .012 })); }
    panel(ctx, s, g, q, sd, my, mv, qi); if (s.st === 'end') done(ctx, s);
  }
  function who(k) { const id = Y.seats()[k]; return id ? S().players[id] : null; }
  const team = (k) => [k, k + 2].map((i) => [i, who(i)]).filter((q) => q[1]);
  function panel(ctx, s, g, q, sd, my, mv, qi) {
    const { port, pw, px, py } = g, m = Y.anim; let y = port ? py : G.T; U.btn('out', port ? G.L : px + pw - 158, port ? G.T : G.T, 158, 56, '마당으로', s.out, { icon: 'back', size: 23 }); if (Y.id) U.text((Y.table + 1) + '번 판', port ? G.W - G.Rt - 60 : px + 60, G.T + 38, 25, { halo: '#FFFDF8' });
    const cw = port ? (pw - 12) / 2 : pw, ch = 104; if (!port) y += 68;
    [0, 1].forEach((k) => { const X = port ? px + k * (cw + 12) : px, Y0 = port ? y : y + k * (ch + 10), on = q.turn % 2 === k && q.win < 0, T = team(k), names = T.length ? T.map((t) => t[1].n).join(', ') : k ? '마을 할아버지' : '마을 할머니'; U.card(X, Y0, cw, ch, { plain: 1, fill: on ? '#FFF6E4' : C.paper }); if (on) { ctx.strokeStyle = COL[k]; ctx.lineWidth = 4; U.round(X - 3, Y0 - 3, cw + 6, ch + 6, 14); ctx.stroke(); }
      const face = T.length ? (T.find((t) => t[0] === q.turn) || T[0])[1].o : NY.ELDER[k].o; G.person(face, 'head', X + 42, Y0 + 42, .5); U.fitText(names, X + 82, Y0 + 32, 21, cw - 94, { align: 'left', body: 1, c: COL[k] });
      const wait = q.p[k].filter((n) => n < 0).length - (m && m.k === 'm' && m.sd === k && m.from < 0 ? 1 : 0), out = q.p[k].filter((n) => n === 29).length, can = my && k === sd && mv.find((i) => q.p[sd][i] < 0) != null; for (let i = 0; i < wait; i++) mal(ctx, k, X + 104 + i * 38, Y0 + ch - 10 - (can && i === 0 ? Math.abs(Math.sin(G.t * 4)) * 8 : 0), .62, 1); if (!wait) U.text('모두 나왔어요', X + 84, Y0 + ch - 24, 18, { align: 'left', body: 1, c: C.soft }); U.text('도착 ' + out + '/' + q.p[k].length, X + cw - 14, Y0 + ch - 14, 19, { align: 'right', body: 1 });
      if (can) { const i = mv.find((j) => q.p[sd][j] < 0); NY.glow(ctx, X + 104, Y0 + ch - 34, 46, .5); U.hit('mal-' + i, X + 72, Y0 + 40, Math.max(70, wait * 40 + 20), 64, () => Y.move_(i, qi), { name: '새 말 내보내기' }); } });
    y = port ? y + ch + 12 : y + 2 * ch + 24; if (q.win >= 0) return;
    // 나온 끗
    const n = q.q.length, bw = port ? pw : pw; if (n) { const w = Math.min(92, (bw - (n - 1) * 8) / n); q.q.forEach((v, i) => { const X = px + i * (w + 8) + (port ? 0 : (bw - n * (w + 8) + 8) / 2); if (my && !q.can) U.btn('q-' + i, X, y, w, 84, '', () => { Y.pick_ = i; }, { kind: i === qi ? 'sel' : 'light' }); else U.card(X, y, w, 84, { plain: 1 }); if (NY.ART[PIC[v]]) G.spr(PIC[v], X + w / 2, y + 56, Math.min(.5, w / 170)); U.text(NAME[v], X + w / 2, y + 78, 21, { body: !!NY.ART[PIC[v]], c: i === qi ? C.main : C.ink }); }); }
    const hy = y + (n ? 94 : 4), H = Y.human(), turnName = H ? S().players[H].n : sd ? '마을 할아버지' : '마을 할머니', msg = m ? '' : my ? (q.can ? '윷을 꾹 눌러 흔들다가 놓아요' : n > 1 ? '쓸 끗을 고르고 말을 눌러요' : '움직일 말을 눌러요') : turnName + '의 차례예요';
    const b = port ? 74 : 82, bx = port ? G.W - G.Rt - b - 6 : px + pw / 2, by = G.H - G.B - b - 8; if (msg) { const L = U.wrap(msg, 23, (port ? pw - 190 : pw) - 20, 1).slice(0, 3); L.forEach((l, i) => U.text(l, port ? px + 8 : px + pw / 2, (my && q.can ? Math.min(hy + 28, by - b - L.length * 30 + 14) : hy + 28) + i * 30, 23, { body: 1, align: port ? 'left' : 'center', halo: '#FFFDF8' })); U.live(msg); }
    if (my && q.can) { F.pad('throw', bx, by, b, '던지기', (a, c) => { [-1.5, -.5, .5, 1.5].forEach((i, k) => G.spr(k % 2 ? 'yut_back' : 'yut_flat', a + i * b * .24, c, b / 215, { rot: i * .1 + (Y.hold ? Math.sin(G.t * 40 + k) * .1 : 0) })); }, () => { Y.hold = 0; Y.throw_(); }, { main: true }); const h = U.held('throw'); if (h && !Y.hold) Y.hold = G.t; else if (!h && Y.hold && !G.keys[' '] && !G.keys.Enter) Y.hold = 0; }
    // 오래 멈춘 사람 대신
    if (!my && !m && H && H !== S().me && G.t - Y.idle > 20) U.btn('help', bx - (port ? 110 : 120), by - 10, port ? 190 : 240, 60, '대신 해 주기', () => { Y.idle = G.t; Y.act(); }, { size: 23 });
  }
  function ready(ctx, s, g) {
    const { port, pw, px, py, x, y } = g, W0 = port ? G.W - 32 : pw, X = port ? 16 : px, q = W.folk.yut, on = NY.is.online(); U.btn('out', port ? G.L : px + pw - 158, G.T, 158, 56, '마당으로', s.out, { icon: 'back', size: 23 }); let yy = port ? py - 4 : G.T + 68; const h = port ? G.H - yy - 12 : G.H - yy - G.B; U.card(X, yy, W0, h, { n: 15 }); U.text(q.n, X + W0 / 2, yy + 46, 36); const L = U.wrap(q.how, 22, W0 - 44, 1); L.forEach((l, i) => U.text(l, X + W0 / 2, yy + 78 + i * 29, 22, { body: 1 })); yy += 84 + L.length * 29;
    const st = Y.seats(); for (let k = 0; k < (on ? 4 : 2); k++) { const cw = (W0 - 44) / 2, XX = X + 16 + (k % 2) * (cw + 12), YY = yy + Math.floor(k / 2) * 58, p = st[k] && S().players[st[k]]; U.round(XX, YY, cw, 52, 12); ctx.fillStyle = p ? '#FBEFE2' : C.paper2; ctx.fill(); ctx.strokeStyle = COL[k % 2]; ctx.lineWidth = 2.4; ctx.stroke(); if (p) G.person(p.o, 'head', XX + 28, YY + 15, .3); U.fitText(p ? p.n : k < 2 && !st[k + 2] ? (k ? '마을 할아버지' : '마을 할머니') : '빈자리', XX + (p ? 52 : 12), YY + 34, 20, cw - (p ? 60 : 24), { align: 'left', body: 1, c: p ? C.ink : C.soft }); }
    yy += (on ? 116 : 58) + 8; const bw = (W0 - 44) / 2; { const top = yy + 64, bot = G.H - (port ? 12 : G.B) - 96, hh = Math.min(bot - top, 150), cw5 = (W0 - 32) / 5; if (hh > 74 && NY.ART.y_pig) for (let i = 1; i < 6; i++) { const XX = X + 16 + cw5 * (i - .5), k = Math.min(cw5 / 150, (hh - 46) / 120); G.spr(PIC[i], XX, top + (bot - top - hh) / 2 + hh - 44, k); U.text(NAME[i], XX, top + (bot - top - hh) / 2 + hh - 22, 21); U.text(i + '칸', XX, top + (bot - top - hh) / 2 + hh - 1, 17, { body: 1, c: C.soft }); } } [2, 4].forEach((n, i) => U.btn('size-' + n, X + 16 + i * (bw + 12), yy, bw, 52, '말 ' + n + '개', () => { Y.size = n; }, { kind: Y.size === n ? 'dark' : 'light', size: 22 })); const by = G.H - (port ? 12 : G.B) - 82; if (on && Y.n() > 1) { U.btn('other', X + 16, by, W0 * .36 - 16, 64, '다른 판', () => Y.pick(1), { size: 21 }); U.btn('start', X + W0 * .36 + 10, by, W0 * .64 - 26, 64, '시작', () => Y.start(), { kind: 'main', size: 29 }); } else U.btn('start', X + 16, by, W0 - 32, 64, '시작', () => Y.start(), { kind: 'main', size: 29 });
    if (Y.id) U.text((Y.table + 1) + '번 판', port ? G.W - G.Rt - 60 : px + 60, G.T + 38, 25, { halo: '#FFFDF8' });
    const z = g.z; [['yut_flat', -84, -.24], ['yut_back', -28, .1], ['yut_flat', 30, -.06], ['yut_back', 88, .3]].forEach(([n, d, r]) => { F.shadow(ctx, x + d * z, y + 78 * z, 30 * z, 8 * z, .24); G.spr(n, x + d * z, y, .72 * z, { rot: r }); });
  }
  function done(ctx, s) { const k = clamp((G.t - s.at - .7) * 3, 0, 1); if (k <= 0) return; const w = Math.min(560, G.W - 32), h = 330, x = G.W / 2 - w / 2, y = G.H / 2 - h / 2, sd = Y.g.win; U.shade(.34 * k); ctx.save(); ctx.globalAlpha = k; U.card(x, y, w, h, { n: 17 }); mal(ctx, sd, x + 70, y + 104, 1.05, 1); mal(ctx, sd, x + w - 70, y + 104, 1.05, 1, { flip: 1 }); U.fitText(SIDE[sd] + '이 이겼어요!', x + w / 2, y + 78, 44, w - 220, { c: COL[sd] }); U.text(s.won ? '축하해요! 지금까지 ' + (NY.save.best.yut || 1) + '번 이겼어요' : '재미있었어요. 한 판 더 할까요?', x + w / 2, y + 130, 24, { body: 1 }); U.wrap(s.tip || '', 21, w - 70, 1).slice(0, 2).forEach((l, i) => U.text(l, x + w / 2, y + 178 + i * 28, 21, { body: 1, c: C.soft })); U.btn('home', x + 26, y + h - 88, w * .4 - 30, 66, '마당으로', s.out, { size: 24, icon: 'back' }); U.btn('again', x + w * .4 + 10, y + h - 88, w * .6 - 36, 66, '한 판 더', () => { if (G.t - s.at > 1) Y.start(); }, { kind: 'main', size: 29, icon: 'replay' }); ctx.restore(); }
  const sc = F.game('yut', Y); sc.start = () => Y.start(); const u0 = sc.key; sc.key = (k) => { if (sc.st !== 'play' && (k === ' ' || k === 'Enter')) { if (sc.st === 'end' && G.t - sc.at < 1.2) return; Y.start(); } else u0(k); };
})();
