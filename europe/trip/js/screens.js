// 화면들: 공항, 새 여권, 지도, 그림 거리, 놀이, 가방 싸기, 도장, 여권
const SCREENS = {};
const TRIP = { id: null, p: 0 };                        // 지금 여행하는 나라와 장소 번호
const today = () => { const d = new Date(), z = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
const icon = (id, name, ic, x, y, s, fn, col = C.teal) => UI.button(id, '', x, y, s, s, fn, { icon: ic, col, name });
const soundBtn = (x, y, s) => icon('sound', Snd.on ? '소리 끄기' : '소리 켜기', Snd.on ? 'sound' : 'mute', x, y, s, () => { Snd.set(!Snd.on); Store.data.sound = Snd.on ? 1 : 0; Store.save(); App.say(Snd.on ? '소리를 켰어요' : '소리를 껐어요', 1.6); });
const panel = (key, w, h, t, fn, o = {}) => { const u = UI.u, x = (UI.w - w) / 2, y = o.y ?? (UI.h - h) / 2; if (!o.clear) UI.dim(o.dim); UI.rise(App.still ? 9 : t, y + h, () => { UI.keep('panel' + key + w + 'x' + h, x - 8 * u, y - 8 * u, w + 16 * u, h + 16 * u, (q, P) => { UI.sheet(P, 0, 0, w + 16 * u, h + 16 * u, o.rim || C.teal, 1.5); UI.sheet(P, 8 * u, 8 * u, w, h, '#fdf6e6', .5); }); fn(x, y, w, h); }); };
const closeX = (id, x, y, w, fn) => icon(id, '닫기', 'close', x + w - 62 * UI.u, y + 14 * UI.u, 48 * UI.u, fn, C.brick);
const para = (t, x, y, w, px, lh, col = C.ink, font = 'TripText') => { const g = UI.g, ls = UI.wrap(t, px, w, font); ls.forEach((l, i) => UI.text(g, l, x, y + i * lh, px, col, 'left', font)); return ls.length * lh; };
const prep = (key, def, kid, then) => { const S = App.stage; if (S.def === def && S.ready && S.kid === kid && S.w) { then?.(); return; } S.kid = kid; S.still = App.still; S.key = key; App.work = S.build(def); S.then = then; };

// ── 공항(시작 화면): 여권 네 권 ──
SCREENS.title = {
  enter() { this.t = 0; this.menu = 0; this.taps = 0; this.del = null; this.size(); },
  size() { const S = App.stage; S.size(UI.w, UI.h, UI.D); const b = Store.data.books.find(Boolean); prep('title', AIRPORT, b ? b.kid : 0, null); this.up = 0; },
  ready() {},
  update(dt) { const S = App.stage; this.t += dt; if (S.ready && S.phase === 'wait') { App.still ? S.settle() : S.unfold(); } if (S.ready) S.update(dt); },
  draw(g) {
    const S = App.stage, u = UI.u, w = UI.w, h = UI.h; if (S.ready) { S.draw(g); UI.begin(g); } else { g.fillStyle = '#a9d0d8'; g.fillRect(0, 0, w, h); }
    const px = (UI.tall ? 50 : 54) * u; UI.label('비행기로 떠나는 유럽 여행', w / 2, 62 * u, px); const tw = UI.width('비행기로 떠나는 유럽 여행', px) + px; UI.hit('titleTap', '비행기로 떠나는 유럽 여행', w / 2 - tw / 2, 20 * u, tw, 84 * u, () => { if (++this.taps >= 5) { this.taps = 0; this.menu = .001; } }, { quiet: 1 });
    soundBtn(w - 70 * u, (UI.tall ? 124 : 22) * u, 52 * u);
    if (!S.ready) { const k = S.progress || 0, bw = 380 * u; UI.label('종이를 오리고 있어요', w / 2, h * .46, 28 * u); g.fillStyle = 'rgba(44,61,92,.25)'; g.fillRect(w / 2 - bw / 2, h * .53, bw, 14 * u); g.fillStyle = C.brick; g.fillRect(w / 2 - bw / 2, h * .53, bw * k, 14 * u); return; }
    // 여권 고르기
    const n = 4, per = UI.tall ? 2 : 4, cw = (UI.tall ? 300 : 236) * u, ch = 118 * u, gap = 18 * u, rows = n / per, x0 = w / 2 - (per * cw + (per - 1) * gap) / 2, y0 = h - rows * (ch + gap) - 12 * u;
    UI.label('누구의 여권으로 떠날까요?', w / 2, y0 - 28 * u, 25 * u, '#f0b93f');
    Store.data.books.forEach((b, i) => {
      const x = x0 + (i % per) * (cw + gap), y = y0 + (i / per | 0) * (ch + gap), st = b ? ORDER.filter((id) => b.land[id] && b.land[id].st).length : 0;
      UI.keep(`pass${i}|${b ? b.nick + '/' + b.kid + '/' + st : 'x'}|${cw}`, x, y, cw, ch, (q, P) => { const col = [C.brick, C.navy, '#4f8a6b', C.plum][i]; UI.sheet(P, 0, 0, cw, ch, b ? col : '#e6dabf', 1.3); if (!b) { UI.text(q, '새 여권', cw / 2, ch / 2 + 2 * u, 28 * u, '#7c6b58', 'center'); return; } P.line(round(9 * u, 9 * u, cw - 18 * u, ch - 18 * u, 8 * u), lit(col, .4), 2 * u, .7); q.save(); const R = 38 * u, cx = 54 * u, cy = ch / 2; P.L(oval(cx, cy, R, R), C.cream, { d: 30 * u, e: 1.2 }); q.clip(oval(cx, cy, R * .93, R * .93)); q.fillStyle = '#bcd9dc'; q.fillRect(cx - R, cy - R, R * 2, R * 2); q.translate(cx, cy + 92 * u); q.scale(39 * u, 39 * u); person({ ...KIDS[b.kid], v: 'f' })[1](new Paper(q, 39 * u * UI.D), rng(3)); q.restore(); UI.text(q, NICKS[b.nick], 104 * u, ch * .36, 28 * u, '#fffaf0'); UI.text(q, `도장 ${st}개`, 104 * u, ch * .69, 21 * u, lit(col, .7)); });
      UI.hit('pass' + i, b ? NICKS[b.nick] + '의 여권 펴기' : '새 여권 만들기', x, y, cw, ch, () => { Store.data.now = i; Store.save(); if (b) { App.stage.free(); App.turn('map', {}); } else App.go('fresh', { i }); });
    });
    if (this.menu) this.teacher(g);
  },
  teacher(g) {
    const u = UI.u; this.menu += .016; panel('teacher', 640 * u, 530 * u, this.menu, (x, y, w) => {
      UI.text(g, '선생님 메뉴', x + 34 * u, y + 50 * u, 34 * u, C.brick2); closeX('tClose', x, y, w, () => { this.menu = 0; this.del = null; });
      UI.button('tAll', this.got || '갈 수 있는 나라 미리 받기', x + 34 * u, y + 96 * u, w - 68 * u, 62 * u, async () => { this.got = '받고 있어요'; const r = await Promise.all(ORDER.filter((id) => NATION[id].open).map((id) => Loader.land(id))); this.got = r.every(Boolean) ? '모두 받았어요' : '못 받은 나라가 있어요. 다시 누르기'; }, { col: C.teal });
      UI.text(g, this.del == null ? '지울 여권을 고르세요' : `${this.del + 1}번 여권을 지울까요? 되돌릴 수 없어요`, x + 34 * u, y + 200 * u, 24 * u, C.ink);
      if (this.del == null) Store.data.books.forEach((b, i) => UI.button('tDel' + i, b ? NICKS[b.nick] : '비었음', x + 34 * u + i * 146 * u, y + 232 * u, 134 * u, 62 * u, () => { this.del = i; }, { off: !b, px: 23 * u, col: C.navy }));
      else { UI.button('tYes', '지우기', x + 34 * u, y + 232 * u, 200 * u, 62 * u, () => { Store.wipe(this.del); this.del = null; App.say('여권을 지웠어요'); }); UI.button('tNo', '그대로 두기', x + 250 * u, y + 232 * u, 230 * u, 62 * u, () => { this.del = null; }, { col: C.teal }); }
      para(Store.ok ? '기록은 이 기기에만 남아요. 이름은 받지 않고 어디로도 보내지 않아요.' : '이 창에서는 기록을 남길 수 없어요. 창을 닫으면 처음부터 시작해요.', x + 34 * u, y + 340 * u, w - 68 * u, 22 * u, 34 * u);
      UI.button('tSpeed', App.meter ? '그림 빠르기 숨기기' : '그림 빠르기 보기', x + 34 * u, y + 436 * u, 290 * u, 62 * u, () => { App.meter = !App.meter; }, { col: C.navy, px: 23 * u });
    });
  },
};

// ── 새 여권: 어린이와 별명 고르기 ──
SCREENS.fresh = {
  enter({ i }) { this.i = i; this.t = 0; this.kid = 0; this.nick = null; }, update(dt) { this.t += dt; if (App.stage.ready) App.stage.update(dt); },
  size() { SCREENS.title.size(); },
  draw(g) {
    const u = UI.u, T = UI.tall, W = (T ? 640 : 980) * u, H = (T ? 900 : 620) * u; if (App.stage.ready) { App.stage.draw(g); UI.begin(g); } else { g.fillStyle = '#a9d0d8'; g.fillRect(0, 0, UI.w, UI.h); }
    panel('fresh', W, H, this.t, (x, y, w, h) => {
      UI.text(g, '새 여권을 만들어요', x + 34 * u, y + 50 * u, 34 * u, C.brick2); closeX('fClose', x, y, w, () => App.go('title'));
      UI.text(g, '함께 떠날 친구', x + 34 * u, y + 108 * u, 24 * u, C.ink); for (const k of [0, 1]) { const a = x + (34 + k * (T ? 200 : 180)) * u, b = y + 132 * u, cw = (T ? 184 : 164) * u, ch = (T ? 250 : 292) * u, on = this.kid === k; UI.keep('kidc' + k + on + cw, a, b, cw, ch, (q, P) => { UI.sheet(P, 0, 0, cw, ch, on ? '#f0b93f' : '#d5e4df', on ? 1.4 : .8); }); Bits.put(g, 'kidp' + k, person({ ...KIDS[k], v: 'f', arms: [[-.2, .1], on ? [2.5, .3] : [.2, -.1]] }), a + cw / 2, b + ch - 26 * u, (T ? 62 : 70) * u, { s: 1, seed: 3 + (on ? 9 : 0) }); UI.hit('kid' + k, `친구 ${k + 1}`, a, b, cw, ch, () => { this.kid = k; Snd.play('tap'); }); }
      const nx = T ? x + 34 * u : x + 424 * u, ny = T ? y + 424 * u : y + 108 * u, per = 3, nw = (T ? 184 : 164) * u, nh = (T ? 66 : 62) * u; UI.text(g, '여권에 적을 별명', nx, ny, 24 * u, C.ink);
      NICKS.forEach((n, i) => UI.button('nick' + i, n, nx + (i % per) * (nw + 10 * u), ny + 24 * u + (i / per | 0) * (nh + 11 * u), nw, nh, () => { this.nick = i; Snd.play('tap'); }, { col: this.nick === i ? '#f0b93f' : C.teal, ink: this.nick === i ? C.navy : '#fffaf0', px: 25 * u }));
      UI.button('fOk', '여권 만들기', x + w - 320 * u, y + h - 96 * u, 286 * u, 72 * u, () => { Store.data.books[this.i] = { kid: this.kid, nick: this.nick, at: null, last: null, land: {} }; Store.data.now = this.i; Store.save(); Snd.play('stamp'); App.stage.free(); App.turn('map', {}); }, { off: this.nick == null, icon: 'check' });
    });
  },
};

// ── 지도와 비행 ──
SCREENS.map = {
  enter({ pick } = {}) { this.t = 0; this.st = 'pick'; this.to = null; this.ticketT = 0; this.fail = false; this.trail = []; const b = Store.book(); this.fromId = b.at || 'home'; this.size(); if (pick) this.choose(pick); },
  size() { Chart.key = ''; Chart.fit(); const [x, y] = this.fromId === 'home' ? [UI.w - 130 * UI.u, UI.h * .44] : Chart.at(...MAP.city[this.fromId]); this.x = x; this.y = y; this.flip = -1; this.rot = 0; this.goal = null; if (this.st === 'fly' || this.st === 'wait') this.st = 'fly'; },
  from() { return this.fromId === 'home' ? HOME : NATION[this.fromId]; },
  choose(id) { const N = NATION[id]; if (!N.open) { App.say(`${josa(N.ko, '은', '는')} 아직 준비하고 있어요`); Snd.play('tap'); return; } this.to = id; this.ticketT = 0; this.st = 'ticket'; Snd.play('flap'); Loader.land(id); },
  board() {                                             // 타기: 나는 동안 그 나라의 종이 조각을 오려요
    this.st = 'fly'; this.flyT = 0; this.trail = []; this.auto = App.still; this.fail = false; TRIP.id = this.to; const b = Store.book(); TRIP.p = b.last && b.last[0] === this.to ? b.last[1] : Math.max(0, Store.land(this.to).s.findIndex((a) => a.includes(0))); this.fetch(); Snd.play('puff'); App.live(`${josa(NATION[this.to].city, '으로')} 떠나요`);
  },
  async fetch() { this.fail = false; const id = this.to, ok = await Loader.land(id); if (App.screen !== this || this.to !== id) return; if (!ok) { this.fail = true; return; } Loader.prep = true; SCREENS.place.size(); },
  update(dt) {
    this.t += dt; this.ticketT += dt; if (this.st !== 'fly') return; this.flyT += dt; const [tx, ty] = Chart.at(...MAP.city[this.to]), u = UI.u, K = App.keys; let gx = null, gy = null;
    if (this.auto) { gx = tx; gy = ty; } else if (this.goal) [gx, gy] = this.goal; const kx = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0), ky = (K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0); if (kx || ky) { gx = this.x + kx * 90 * u; gy = this.y + ky * 90 * u; }
    if (gx != null && !this.there) { const dx = gx - this.x, dy = gy - this.y, d = Math.hypot(dx, dy), v = Math.min(d, 230 * u * dt * (this.auto ? .9 : 1.25)); if (d > 2) { this.x = clamp(this.x + dx / d * v, 20, UI.w - 20); this.y = clamp(this.y + dy / d * v, 60 * u, UI.h - 20); if (Math.abs(dx) > 4) this.flip = Math.sign(dx); const r = clamp(Math.atan2(dy, Math.abs(dx)), -.6, .6) * this.flip; this.rot += (r - this.rot) * Math.min(1, dt * 6); const q = this.trail[this.trail.length - 1]; if (!q || Math.hypot(q[0] - this.x, q[1] - this.y) > 20 * u) this.trail.push([this.x, this.y]); } } else this.rot *= .95;
    this.there = Math.hypot(tx - this.x, ty - this.y) < 46 * u || this.there; if (this.there && this.flyT > 2.6) { const S = App.stage; if (S.ready && S.def === LANDS[this.to]?.places[TRIP.p]) { this.there = false; const b = Store.book(); b.at = this.to; b.last = [this.to, TRIP.p]; Store.land(this.to); Store.save(); App.turn('place', { kept: 1 }); } }
  },
  draw(g) {
    Chart.draw(g); const u = UI.u, b = Store.book(), pick = this.st === 'pick';
    if (this.to && this.st !== 'pick') { const [x1, y1] = [this.st === 'fly' ? (this.trail[0] || [this.x, this.y])[0] : this.x, this.st === 'fly' ? (this.trail[0] || [this.x, this.y])[1] : this.y], [x2, y2] = Chart.at(...MAP.city[this.to]), mx = (x1 + x2) / 2, my = Math.min(y1, y2) - Math.hypot(x2 - x1, y2 - y1) * .22 - 10 * u; g.lineCap = 'round'; g.setLineDash([.1, 14 * u]); for (const [c, o] of [[rgba(SHADOW, .35), 2], [C.cream, 0]]) { g.strokeStyle = c; g.lineWidth = 5.5 * u; g.beginPath(); g.moveTo(x1 + o, y1 + o); g.quadraticCurveTo(mx + o, my + o, x2 + o, y2 + o); g.stroke(); } g.setLineDash([]); }
    if (this.trail.length && this.st === 'fly') { g.fillStyle = '#f0b93f'; for (const [x, y] of this.trail) { g.beginPath(); g.arc(x, y, 3.4 * u, 0, 7); g.fill(); } }
    Bits.clouds(g, this.t, [[.08, .2, 1.1, 8], [.72, .14, .9, 11], [.8, .93, 1.2, 6]]);
    const pins = []; for (const id of ORDER) { const N = NATION[id], [x, y] = Chart.at(...MAP.city[id]), L = b.land[id], done = L && L.st, aim = id === this.to, s = (N.open ? 1 : .72) * (aim ? 1.18 : 1) * u, bob = pick && N.open && !done && !App.still ? Math.sin(this.t * 2.6 + x) * 4 * u : 0;
      UI.keep('pin' + (N.open ? (done ? 2 : 1) : 0) + s, x - 24 * s, y - 64 * s + bob, 48 * s, 68 * s, (q, P) => { q.translate(24 * s, 64 * s); q.scale(s, s); const P2 = new Paper(q, s * UI.D), p = new Path2D(); p.moveTo(0, 0); p.bezierCurveTo(-7, -14, -21, -20, -21, -38); p.arc(0, -38, 21, Math.PI, 0); p.bezierCurveTo(21, -20, 7, -14, 0, 0); p.closePath(); J = rng(1); P2.L(p, done ? C.teal : N.open ? '#f0b93f' : '#b9ad98', { d: 24, e: 1.3 }); if (N.open) P2.L(oval(0, -38, 11, 11), C.cream, { d: 10, e: .7 }); else { q.save(); q.translate(0, -37); q.scale(25, 25); ICON.lock(new Paper(q, 25 * s * UI.D), C.cream); q.restore(); } if (done) P2.way((w) => { w.moveTo(-5, -38); w.lineTo(-1, -33); w.lineTo(6, -43); }, C.teal, 3.4); });
      if (N.open || !UI.tall || pick) { const px = (N.open ? 22 : 16) * u, [ox, oy] = { hu: [40, 0], at: [-16, 3], cz: [-44, -3], de: [-30, 0], dk: [66, -24], uk: [-38, 0] }[id] || [0, 0]; const [lx, lw] = UI.label(N.ko, x + ox * u, y + (17 + oy) * u, px, N.open ? C.cream : '#e4dac4', N.open ? C.navy : '#8b7d69'); if (pick) { UI.hit('name-' + id, N.ko + ' 이름표', lx, y + (17 + oy) * u - px, lw, px * 2, () => this.choose(id)); pins.push(['land-' + id, N.ko + (N.open ? done ? ', 도장을 받은 나라' : '' : ', 준비하고 있어요'), x - 26 * s, y - 62 * s, 52 * s, 66 * s, () => this.choose(id)]); } } }
    for (const a of pins) UI.hit(...a);                 // 이름표보다 핀이 먼저 눌려요
    const fly = this.st === 'fly', [px0, py0] = this.fromId === 'home' ? [0, 0] : ({ de: [-82, -12], at: [-80, 40], cz: [92, -26], hu: [84, 6], no: [88, -6] }[this.fromId] || [66, -8]), pk = (fly ? Math.max(0, 1 - this.flyT * 1.6) : 1) * u, k = 17 * u * (fly ? 1.12 : .9); Bits.plane(g, this.x + px0 * pk + (this.there ? Math.cos(this.t * 1.8) * 34 * u : 0), this.y + py0 * pk - (fly ? 18 : 34) * u + (this.there ? Math.sin(this.t * 1.8) * 16 * u : Math.sin(this.t * 2) * 4 * u), k, this.rot, this.there ? (Math.sin(this.t * 1.8) > 0 ? -1 : 1) : this.flip, this.t, fly ? .8 : .35);
    icon('home', '공항으로', 'home', 18 * u, 18 * u, 56 * u, () => { Chart.base = null; App.turn('title'); }, C.navy); if (!fly) UI.button('book', '여권', UI.w - 212 * u, 18 * u, 136 * u, 56 * u, () => App.go('book', { back: 'map' }), { icon: 'book', col: C.brick, px: 25 * u }); soundBtn(UI.w - 68 * u, 18 * u, 52 * u);
    // 말풍선은 여행할 나라가 없는 오른쪽 아래에 세워요. 세로 화면에서는 아래 가득
    const bw = Math.min(UI.w - 36 * u, (UI.tall ? 640 : 500) * u), by = UI.h - 18 * u, bx = UI.tall ? 18 * u : UI.w - bw - 18 * u;
    if (pick) { const n = Store.stamps(); naraeSays(g, this.fromId === 'home' ? [`${NICKS[b.nick]}, 어느 나라로 갈까요?`, '노란 핀을 눌러 봐요.'] : n >= ORDER.length ? ['열 나라를 모두 다녀왔어요!', '다시 가고 싶은 나라를 골라 봐요.'] : n ? [`도장을 ${n}개 모았어요!`, '다음 나라를 골라 봐요.'] : ['어느 나라로 갈까요?', '노란 핀을 눌러 봐요.'], bx, by, bw, { two: 1 }); }
    if (this.st === 'ticket') this.ticket(g);
    if (fly) {
      const N = NATION[this.to], hi = N.hi, wait = this.there && !App.stage.ready; if (this.fail) { panel('fail', 560 * u, 250 * u, 9, (x, y, w) => { UI.text(g, '인터넷이 느려요', x + 34 * u, y + 52 * u, 32 * u, C.brick2); para(`${N.ko} 그림을 아직 못 받았어요. 다시 받아 볼까요?`, x + 34 * u, y + 104 * u, w - 68 * u, 24 * u, 36 * u); UI.button('retry', '다시 받기', x + 34 * u, y + 164 * u, 220 * u, 62 * u, () => this.fetch(), { icon: 'again' }); UI.button('tomap', '다른 나라로', x + 272 * u, y + 164 * u, 230 * u, 62 * u, () => this.enter(), { col: C.teal }); }); return; }
      naraeSays(g, wait ? [`${N.city}에 다 왔어요!`, `종이를 오리고 있어요 ${Math.round((App.stage.progress || 0) * 100)}%`] : this.flyT < 3.4 && !this.auto ? ['비행기를 손가락으로 끌어요.', `노란 길을 따라 ${josa(N.city, '으로')} 가요.`] : [`${josa(N.ko, '에서는', '에서는')} 이렇게 인사해요.`, `${hi[0]} [${hi[1]}] ${hi[2]}`], bx, by, bw, { two: 1 });
      if (!this.auto) UI.button('auto', '자동으로 날기', UI.w - 262 * u, UI.h - 190 * u, 244 * u, 64 * u, () => { this.auto = true; }, { icon: 'plane', col: C.teal, px: 25 * u });
      UI.hit('sayhi', '인사말 듣기', bx, by - 92 * u, bw, 92 * u, () => Snd.say(hi[0], N.lang), { quiet: 1 });
    }
  },
  ticket(g) {
    const u = UI.u, a = this.from(), b = NATION[this.to], L = Store.book().land[this.to], same = this.fromId === this.to, R = routeOf(a, b), W = Math.min(UI.w - 30 * u, 700 * u), H = 330 * u;
    panel('ticket', W, H, this.ticketT, (x, y, w, h) => {
      g.fillStyle = C.navy; g.fillRect(x, y, w, 62 * u); UI.text(g, '탑승권', x + 30 * u, y + 32 * u, 30 * u, '#fffaf0'); UI.text(g, `${NICKS[Store.book().nick]} 승객님`, x + w - 84 * u, y + 32 * u, 22 * u, '#e9d9b4', 'right'); icon('tkClose', '닫기', 'close', x + w - 62 * u, y + 8 * u, 46 * u, () => { this.st = 'pick'; this.to = null; }, C.brick);
      const c1 = x + w * .2, c2 = x + w * .68; for (const [c, n, k, s] of [[c1, a.city, a.ko, '타는 곳'], [c2, b.city, b.ko, '내리는 곳']]) { UI.text(g, s, c, y + 92 * u, 19 * u, '#8b7d69', 'center'); let px = 42 * u; while (UI.width(n, px) > w * .34) px *= .94; UI.text(g, n, c, y + 132 * u, px, C.brick2, 'center'); UI.text(g, k, c, y + 170 * u, 22 * u, C.ink, 'center'); }
      Bits.put(g, 'miniP', A.plane, x + w * .44, y + 156 * u, 9 * u, { rot: -.08 });
      if (!same) { const cx = x + w * .885, cy = y + 130 * u, r = 40 * u; UI.keep('compass' + R.way, cx - r, cy - r, r * 2, r * 2, (q, P) => { P.L(oval(r, r, r, r), C.gold, { d: 20 * u, e: 1.2 }); P.L(oval(r, r, r * .82, r * .82), C.cream, { d: 8 * u, e: .8 }); UI.text(q, '북', r, r * .4, 13 * u, C.navy, 'center'); q.translate(r, r); q.rotate(Math.round(R.deg / 45) * Math.PI / 4); q.scale(r, r); const P2 = new Paper(q, r); P2.ink(poly([[0, -.62], [.16, 0], [-.16, 0]], 0), C.brick); P2.ink(poly([[0, .55], [.14, 0], [-.14, 0]], 0), '#b9ad98'); }); }
      UI.text(g, same ? '지금 이 도시에 있어요' : `${R.way}으로 약 ${R.km.toLocaleString('ko-KR')}km`, x + 30 * u, y + 222 * u, 25 * u, C.navy);
      if (L) { const n = Store.count(L); UI.text(g, L.st ? '도장을 받은 나라예요' : `이야기 ${n}개를 찾았어요`, x + 30 * u, y + 262 * u, 21 * u, C.teal); }
      UI.button('board', same ? '이어서 걷기' : '비행기 타기', x + w - 270 * u, y + h - 92 * u, 240 * u, 68 * u, () => this.board(), { icon: 'plane', px: 27 * u });
    }, { dim: .2 });
  },
  down(x, y) { if (this.st === 'fly' && !this.auto) { this.goal = [x, y]; return true; } }, move(x, y) { if (this.goal) this.goal = [x, y]; }, up() { this.goal = null; },
  key(k) { if (k === 'Escape' && this.st === 'ticket') { this.st = 'pick'; this.to = null; return true; } },
};

// ── 그림 거리 ──
SCREENS.place = {
  enter({ p, kept } = {}) { if (p != null) TRIP.p = p; this.card = null; this.list = false; this.bye = false; this.cardT = 0; this.t = 0; this.msg = 0; this.load = false; if (!kept) this.size(); const b = Store.book(); b.last = [TRIP.id, TRIP.p]; Store.save(); },
  def() { return LANDS[TRIP.id].places[TRIP.p]; }, text() { return TEXT[TRIP.id].places[TRIP.p]; }, L() { return Store.land(TRIP.id); },
  size() { const S = App.stage, D = LANDS[TRIP.id].places[TRIP.p]; S.size(UI.w, UI.tall ? Math.round(UI.h * TALL) : UI.h, UI.D); if (S.def === D && S.ready && App.screen === this) { S.bakes = S.lampB = null; } this.rebuild = S.def !== D || !S.ready || S.qh !== UI.w + 'x' + UI.h; if (this.rebuild) { S.def = null; prep('place', D, Store.book().kid); S.qh = UI.w + 'x' + UI.h; } },
  // 옆 장소로: 지금 모습을 세워 두고 새 장소의 종이를 다 오린 다음에 넘겨요
  next(p) { const c = mk(App.cv.width, App.cv.height); c.getContext('2d').drawImage(App.cv, 0, 0); this.snap = c; this.load = true; this.card = null; this.list = false; TRIP.p = p; App.stage.free(); App.stage.lampB = null; this.size(); },
  ready() { const S = App.stage; if (S.phase === 'wait' && S.ready) { S.found = {}; this.L().s[TRIP.p].forEach((v, i) => { if (v) S.found[i] = 1; }); App.still ? S.settle() : S.unfold(); App.live(`${NATION[TRIP.id].ko}, ${this.text().name}`); } },
  update(dt) {
    const S = App.stage; this.t += dt; this.cardT += dt; if (this.load) { if (S.ready) { this.load = false; App.turnSnap = this.snap; this.snap = null; const b = Store.book(); b.last = [TRIP.id, TRIP.p]; Store.save(); this.t = 0; this.msg = 0; App.turn('place', { kept: 1 }); } return; }
    if (!S.ready) return; if (S.phase === 'wait') this.ready(); S.update(dt);
  },
  state() { const L = this.L(), n = Store.count(L); return { L, n, here: L.s[TRIP.p].reduce((a, b) => a + b, 0), hi: L.h[TRIP.p] }; },
  story(i) { this.card = i; this.cardT = 0; App.stage.story(i); const s = this.text().spots[i]; App.live(`${s[0]}. ${s[1]}`); const L = this.L(), fresh = !L.s[TRIP.p][i]; L.s[TRIP.p][i] = 1; Store.save(); this.fresh = fresh; Snd.play('pop'); const e = this.def().sound?.[i]; if (e) for (const [k, v, at] of e) Snd.play(k, v, at); },
  hello() { this.card = 'hi'; this.cardT = 0; App.stage.talk(); this.L().h[TRIP.p] = 1; Store.save(); const h = this.text().hello; App.live(`${h[0]}. ${h[1]} ${h[3]}`); Snd.play('pop'); setTimeout(() => Snd.say(h[1], NATION[TRIP.id].lang), 350); },
  shut() { this.card = null; App.stage.shut(); App.stage.cheer = 1.2; this.msg = 1; Snd.hush(); },
  draw(g) {
    const S = App.stage, u = UI.u, w = UI.w, h = UI.h, T = UI.tall; if (this.load) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.snap, 0, 0); UI.begin(g); UI.dim(.3); UI.label(`종이를 오리고 있어요 ${Math.round((S.progress || 0) * 100)}%`, w / 2, h / 2, 28 * u); return; }
    if (T) { UI.keep('tallbg' + w, -20, h * TALL - 6 * u, w + 40, h * (1 - TALL) + 30 * u, (q, P) => UI.sheet(P, 0, 0, w + 40, h * (1 - TALL) + 30 * u, '#e9dcc0', 1)); g.save(); g.beginPath(); g.rect(0, 0, w, h * TALL); g.clip(); }
    if (S.ready) S.draw(g); else { g.fillStyle = '#a9d0d8'; g.fillRect(0, 0, w, h); UI.label(`종이를 오리고 있어요 ${Math.round((S.progress || 0) * 100)}%`, w / 2, h * .4, 28 * u); }
    if (T) g.restore(); g.setTransform(UI.D, 0, 0, UI.D, 0, 0); g.globalAlpha = 1; if (!S.ready) return; const X = this.state(), tx = this.text();
    // 위쪽: 장소 이름과 찾은 이야기
    const nm = `${NATION[TRIP.id].ko} · ${tx.name}`, px = 25 * u, nw = UI.width(nm, px) + 112 * u; UI.keep('head' + nm + X.here, 16 * u, 16 * u, nw, 52 * u, (q, P) => { UI.sheet(P, 0, 0, nw, 52 * u, C.cream); UI.text(q, nm, 20 * u, 27 * u, px, C.navy); for (let i = 0; i < 3; i++) P.L(oval(nw - 72 * u + i * 24 * u, 26 * u, 8.5 * u, 8.5 * u), i < X.here ? C.teal : '#dccfae', { d: 9 * u, e: .8 }); });
    soundBtn(w - 66 * u, 16 * u, 50 * u); icon('map', '지도로', 'map', w - 124 * u, 16 * u, 50 * u, () => { Snd.hush(); S.free(); S.def = null; App.turn('map', {}); }, C.navy); UI.button('list', '할 일', w - 258 * u, 16 * u, 126 * u, 50 * u, () => { this.list = true; this.cardT = 0; }, { icon: 'list', col: C.teal, px: 23 * u });
    if (S.phase !== 'play') return;
    if (this.card == null) {
      // 물음표 셋과 말 걸기가 겹치면 서로 밀어내서 하나하나 눌리게 해요
      const at = [0, 1, 2].map((i) => S.tagAt(i)).concat([S.helloAt()]).map(([x, y], i) => [x, i < 3 ? Math.max(y, 104 * u) : y]), keepIn = () => at.forEach((a) => { a[0] = clamp(a[0], 38 * u, w - 38 * u); a[1] = Math.max(a[1], 104 * u); }); keepIn();
      for (let n = 0; n < 8; n++) { for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const a = at[i], c = at[j], dx = c[0] - a[0], dy = c[1] - a[1], d = Math.hypot(dx, dy), q = 66 * u - d; if (q > 0) { const vx = d < 1 ? 1 : dx / d, vy = d < 1 ? 0 : dy / d; a[0] -= vx * q / 2; a[1] -= vy * q / 2; c[0] += vx * q / 2; c[1] += vy * q / 2; } } keepIn(); }
      [0, 1, 2].forEach((i) => { const done = X.L.s[TRIP.p][i], [x, y] = at[i], R = 27 * u, b = App.still || done ? 0 : Math.sin(App.clock * 2.6 + x) * 4 * u, k = done ? .72 : 1; UI.keep('tag' + done + u, x - R * k, y - R * k + b, R * 2 * k, R * 2 * k, (q, P) => { q.translate(R * k, R * k); q.scale(u * k, u * k); const P2 = new Paper(q, UI.D * u); J = rng(4); P2.L(crown(0, 0, 26, 26, 10, rng(3), .12), done ? C.teal : '#f0b93f', { d: 40, e: 1.3 }); P2.ink(oval(0, 0, 20, 20), done ? lit(C.teal, .12) : lit('#f0b93f', .3)); if (done) P2.way((p) => { p.moveTo(-10, 0); p.lineTo(-2, 8); p.lineTo(11, -9); }, '#fffaf0', 5.4); else UI.text(q, '?', 0, 2, 34, C.navy, 'center'); }); UI.hit('tag' + i, `${tx.spots[i][0]} 이야기${done ? ' 다시 보기' : ''}`, x - 32 * u, y - 32 * u, 64 * u, 64 * u, () => this.story(i)); });
      const [hx, hy] = at[3], R = 24 * u; UI.keep('hi' + X.hi + u, hx - R, hy - R, R * 2, R * 2, (q, P) => { q.translate(R, R); q.scale(u * 42, u * 42); const P2 = new Paper(q, UI.D * u * 42); P2.L(round(-.5, -.44, 1, .74, .24), X.hi ? C.teal : '#fffaf0', { d: .6, e: .03 }); P2.ink(poly([[-.16, .26], [.1, .26], [-.14, .54]], 0), X.hi ? C.teal : '#fffaf0'); for (const k of [-.24, 0, .24]) P2.ink(oval(k, -.07, .075, .075), X.hi ? '#fffaf0' : C.brick); }); UI.hit('hello', `${tx.hello[0]}에게 말 걸기`, hx - 30 * u, hy - 30 * u, 60 * u, 60 * u, () => this.hello());
      const last = TRIP.p === 2, by = h - 16 * u, bh = 66 * u, all = X.here === 3; let bx = w - 16 * u; const put = (id, t, o, fn, ww) => { bx -= ww; UI.button(id, t, bx, by - bh, ww, bh, fn, { px: 25 * u, ...o }); bx -= 12 * u; };
      if (!last) put('next', '다음 장소', { icon: 'next', after: 1, col: all ? C.brick : C.teal }, () => this.next(TRIP.p + 1), 206 * u); else if (!X.L.g) put('play', '놀이 하러 가기', { icon: 'play', col: all ? C.brick : C.teal }, () => this.leaveTo('game'), 246 * u); else if (!X.L.q) put('pack', '가방 싸러 가기', { icon: 'bag' }, () => this.leaveTo('pack'), 246 * u); else put('list2', X.L.st ? '도장 받은 나라' : '할 일 보기', { icon: X.L.st ? 'check' : 'list', col: C.teal }, () => { this.list = true; this.cardT = 0; }, 246 * u);
      if (TRIP.p) put('prev', '', { icon: 'back', col: C.navy, name: '앞 장소' }, () => this.next(TRIP.p - 1), 66 * u);
      const m = X.here === 3 && X.hi ? ['이곳 이야기를 다 찾았어요!', last ? X.L.g ? '이제 가방을 싸요.' : '재미있는 놀이가 기다려요.' : '다음 장소로 가 볼까요?'] : X.here === 3 ? ['이야기를 다 찾았어요!', `${tx.hello[0]}에게도 말을 걸어 봐요.`] : this.msg ? ['좋아요!', `물음표가 ${3 - X.here}개 남았어요.`] : [`${josa(tx.name, '이에요', '예요')}!`, '노란 물음표를 눌러 봐요.'];
      if (T) naraeSays(g, m, 16 * u, h * TALL + 118 * u, w - 32 * u, { two: 1 }); else { const ww = Math.min(500 * u, bx - 30 * u); if (ww > 300 * u) naraeSays(g, m, 16 * u, by, ww, { two: 1, px: 22 }); }
    } else this.sheet(g, tx);
    if (this.list) this.todo(g, X);
  },
  sheet(g, tx) {                                        // 이야기 카드: 그림을 가리지 않게 아래쪽에서 일어서요
    const u = UI.u, T = UI.tall, w = Math.min(UI.w - 28 * u, 900 * u), hi = this.card === 'hi', s = hi ? null : tx.spots[this.card], px = (T ? 25 : 25) * u, ls = hi ? [] : UI.wrap(s[1], px, w - 60 * u), h = hi ? 176 * u : (104 + ls.length * 38) * u, x = (UI.w - w) / 2, y = T ? UI.h * TALL + 18 * u : UI.h - h - 20 * u;
    if (UI.tall || true) UI.hits = UI.hits.filter((q) => q.id === 'sound');
    UI.rise(App.still ? 9 : this.cardT, y + h, () => {
      UI.keep('card' + TRIP.id + TRIP.p + this.card + w, x - 7 * u, y - 7 * u, w + 14 * u, h + 14 * u, (q, P) => { UI.sheet(P, 0, 0, w + 14 * u, h + 14 * u, hi ? '#f0b93f' : C.teal, 1.5); UI.sheet(P, 7 * u, 7 * u, w, h, '#fdf6e6', .5); q.translate(7 * u, 7 * u); if (hi) { const H2 = tx.hello; UI.text(q, H2[0], 30 * u, 38 * u, 24 * u, C.brick2); let p2 = 44 * u; q.font = `${p2}px ${UI.face(H2[1])}, sans-serif`; while (q.measureText(H2[1]).width > w - 250 * u) { p2 *= .93; q.font = `${p2}px ${UI.face(H2[1])}, sans-serif`; } UI.text(q, H2[1], 30 * u, 88 * u, p2, C.navy); UI.text(q, `[${H2[2]}]  ${H2[3]}`, 30 * u, 138 * u, 26 * u, C.ink, 'left', 'TripText'); } else { UI.text(q, s[0], 30 * u, 42 * u, 31 * u, C.brick2); ls.forEach((l, i) => UI.text(q, l, 30 * u, (90 + i * 38) * u, px, C.ink, 'left', 'TripText')); } });
      icon('cClose', '카드 닫기', 'close', x + w - 64 * u, y + 14 * u, 50 * u, () => this.shut(), C.brick); icon('cRead', hi ? '말 듣기' : '읽어 주기', 'sound', x + w - 124 * u, y + 14 * u, 50 * u, () => { const ok = hi ? Snd.say(tx.hello[1], NATION[TRIP.id].lang) : Snd.say(`${s[0]}. ${s[1]}`); if (!ok) App.say(Snd.on ? '이 기기에는 읽어 줄 목소리가 없어요' : '소리를 켜면 읽어 줘요', 2); }, C.teal);
    });
  },
  todo(g, X) {                                          // 할 일: 이야기 9개, 놀이, 가방, 도장. 눌러서 바로 가요
    const u = UI.u, L = X.L, W = Math.min(UI.w - 30 * u, 640 * u), H = 500 * u, go = (n) => this.leaveTo(n); panel('todo', W, H, this.cardT, (x, y, w) => {
      UI.text(g, `${NATION[TRIP.id].ko}에서 할 일`, x + 34 * u, y + 48 * u, 32 * u, C.brick2); closeX('lClose', x, y, w, () => { this.list = false; });
      const row = (i, id, t, done, extra, fn, off) => { const b = y + (88 + i * 64) * u; UI.button(id, t, x + 30 * u, b, w - 230 * u, 54 * u, fn, { col: done ? C.teal : off ? null : C.navy, off, px: 24 * u, icon: done ? 'check' : null }); UI.text(g, extra, x + w - 186 * u, b + 28 * u, 21 * u, done ? C.teal : '#7c6b58'); };
      TEXT[TRIP.id].places.forEach((p, i) => { const n = L.s[i].reduce((a, b) => a + b, 0); row(i, 'go' + i, p.name, n === 3, `이야기 ${n} / 3`, () => { this.list = false; if (i !== TRIP.p) this.next(i); }); });
      row(3, 'goG', LANDS[TRIP.id].game.name, L.g > 0, L.g ? `${L.g}판 했어요` : '아직', () => go('game')); row(4, 'goQ', '가방 싸기', L.q > 0, L.q ? '다 쌌어요' : L.g ? '아직' : '놀이 뒤에', () => go('pack'), !L.g);
      const rd = Store.ready(L); row(5, 'goS', L.st ? '도장을 받았어요' : '도장 찍기', !!L.st, L.st ? '' : rd ? '찍을 수 있어요' : '다 하면 열려요', () => { if (L.st) App.go('book', { back: 'place' }); else go('stamp'); }, !L.st && !rd);
    });
  },
  // 세로 화면: 그림을 손가락으로 밀어 옆을 봐요
  down(x, y) { if (!UI.tall || this.card != null || this.list || this.load || y > UI.h * TALL || App.stage.phase !== 'play') return false; this.px = x; return true; }, move(x) { if (this.px == null) return; App.stage.slide(x - this.px); this.px = x; }, up() { this.px = null; },
  leaveTo(n) { Snd.hush(); const S = App.stage; S.free(); S.def = null; S.lampB = null; App.turn(n, {}); },
  key(k) { if (k === 'Escape') { if (this.list) { this.list = false; return true; } if (this.card != null) { this.shut(); return true; } } },
};

// ── 가방 싸기: 벨트 위의 기념품마다 문제가 하나씩 붙어 있어요 ──
SCREENS.pack = {
  enter() {
    const Q = TEXT[TRIP.id].places, seen = (this.seen ||= {}), pool = Q.map((p, i) => p.quiz.map((q, j) => [i, j, q, (seen[TRIP.id + i + j] || 0) + Math.random() * .9]).sort((a, b) => a[3] - b[3])), two = [0, 1, 2].sort(() => Math.random() - .5); const pick = [...pool[two[0]].slice(0, 2), ...pool[two[1]].slice(0, 2), pool[two[2]][0]].sort(() => Math.random() - .5);
    this.items = pick.map(([i, j, q], n) => { seen[TRIP.id + i + j] = (seen[TRIP.id + i + j] || 0) + 1; const o = [0, 1, 2].sort(() => Math.random() - .5); return { n, q: q[0], opts: o.map((k) => q[1][k]), ans: o.indexOf(q[2]), why: q[3], x: n * .2 + .1, in: 0, place: Q[i].name }; }); this.t = 0; this.open = null; this.res = null; this.cardT = 0; this.stuck = {};
  },
  // 기념품을 누르고 있는 동안에는 벨트가 멈춰서, 손가락이나 마우스 밑에서 달아나지 않아요
  update(dt) { this.t += dt; this.cardT += dt; const go = this.open == null && !/^item/.test(App.held || ''); if (go) this.ran = (this.ran || 0) + dt; for (const a of this.items) { if (a.in) a.in = Math.min(1, a.in + dt * 1.6); else if (go) a.x = (a.x + dt * .028) % 1; } },
  geo() { const T = UI.tall, u = UI.u; return { by: UI.h * (T ? .36 : .44), x0: -40 * u, x1: UI.w + 40 * u, bagX: UI.w * (T ? .5 : .5), bagY: UI.h - (T ? 210 : 108) * u, k: (T ? 62 : 66) * u }; },
  back() {
    const key = UI.w + 'x' + UI.h; if (this.bgK === key && this.bg) return; this.bgK = key; const D = UI.D, c = this.bg = mk(UI.w * D, UI.h * D), x = c.getContext('2d'), u = UI.u, { by } = this.geo(); x.setTransform(D * u, 0, 0, D * u, 0, 0); const P = new Paper(x, D * u), W = UI.w / u, H = UI.h / u, Y = by / u, r = rng(5); J = rng(8);
    P.ink(box(0, 0, W, H, 0), '#f1e4c6'); for (let i = 0; i < W / 44; i++) P.ink(box(i * 44, 0, 22, Y + 40, 0), '#ecdcb8', .7);                                                         // 벽지와 창
    for (let i = 0; i < 4; i++) { const a = W * (i + .5) / 4; P.L(round(a - 92, 26, 184, Y * .42, 20), C.cream, { d: 30, e: 1.6 }); P.ink(round(a - 80, 38, 160, Y * .42 - 24, 14), '#a5cfda'); P.ink(soft([[a - 60, Y * .36], [a - 20, Y * .3], [a + 20, Y * .33], [a + 70, Y * .28], [a + 78, Y * .42], [a - 78, Y * .42]]), '#bccb92', .9); P.at(a - 20 + i * 12, Y * .2, () => A.cloud(i % 3)[1](new Paper(x, D * u * 12), rng(i + 2)), 0, 12); P.ink(box(a - 3, 38, 6, Y * .42 - 24, 0), C.cream); }
    P.L(box(-10, Y + 62, W + 20, H), '#cbb994', { d: 30, e: 1.4 }); for (let i = 0; i < 26; i++) P.ink(box((i % 9) * W / 8 - 40 + (i % 2) * 50, Y + 90 + (i / 9 | 0) * 74, W / 8 - 8, 66, 2), r() < .5 ? '#d6c6a2' : '#c2ae86', .6);
    P.L(round(-30, Y - 4, W + 60, 88, 20), '#4b5d72', { d: 50, e: 2 }); P.L(box(-30, Y + 6, W + 60, 44, 0), '#39485c', { d: 14, e: 1 }); for (const a of [0, 1, 2, 3, 4, 5, 6, 7]) P.L(oval(W * (a + .5) / 8, Y + 68, 13, 11), C.stone2, { d: 12, e: 1 });
    x.setTransform(1, 0, 0, 1, 0, 0); Stage.prototype.paperOver.call({ dpr: D }, c);
  },
  draw(g) {
    this.back(); const u = UI.u, { by, bagX, bagY, k } = this.geo(), G = LANDS[TRIP.id].gifts, n = this.items.filter((a) => a.in).length; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.bg, 0, 0); g.setTransform(UI.D, 0, 0, UI.D, 0, 0);
    g.strokeStyle = 'rgba(248,239,220,.28)'; g.lineWidth = 3 * u; const roll = (this.ran || 0) * .028 * (UI.w + 120 * u); for (let x = (roll % (60 * u)) - 60 * u; x < UI.w + 60 * u; x += 60 * u) { g.beginPath(); g.moveTo(x + 8 * u, by + 8 * u); g.lineTo(x, by + 48 * u); g.stroke(); }
    // 가방: 열린 뚜껑과 이미 넣은 물건
    const bk = (UI.tall ? 92 : 80) * u; Bits.put(g, 'bagBack', BAG.back, bagX, bagY, bk, { seed: 3 });
    this.items.forEach((a, i) => { if (!a.in) return; const s = a.in >= 1 ? 1 : ease(a.in), sx = this.from?.[i] ?? bagX, tx = bagX + (i - 2) * bk * .62, ty = bagY - bk * .5 - (i % 2) * bk * .12, x = sx + (tx - sx) * s, y = by + (ty - by) * s - Math.sin(s * Math.PI) * 130 * u; Bits.put(g, 'gift' + TRIP.id + a.n, G[a.n][1], x, y, k * (1 - .28 * s), { rot: (i - 2) * .09 * s }); });
    Bits.put(g, 'bagFront', BAG.front, bagX, bagY, bk, { seed: 4, sh: false });
    this.items.forEach((a, i) => { if (a.in) return; const x = -60 * u + a.x * (UI.w + 120 * u), y = by + 20 * u, big = this.open === i; Bits.put(g, 'gift' + TRIP.id + a.n, G[a.n][1], x, y, k, { lift: .08, rot: App.still ? 0 : Math.sin(this.t * 2 + i) * .03 }); if (!big) { UI.keep('qtag' + !!this.stuck[i], x - 21 * u, y - k * 2.1 - 30 * u, 42 * u, 42 * u, (q, P) => { q.translate(21 * u, 21 * u); q.scale(u * .8, u * .8); const P2 = new Paper(q, UI.D * u * .8); P2.L(crown(0, 0, 25, 25, 10, rng(3), .12), '#f0b93f', { d: 30, e: 1.3 }); UI.text(q, this.stuck[i] ? '!' : '?', 0, 2, 32, C.navy, 'center'); }); if (x > 20 * u && x < UI.w - 20 * u) UI.hit('item' + i, G[a.n][0] + ' 문제 풀기', clamp(x - 52 * u, 4, UI.w - 108 * u), y - k * 2.05, 104 * u, k * 2.05 + 20 * u, () => this.ask(i)); } });
    UI.label(`기념품 ${n} / 5`, UI.tall ? UI.w / 2 : 120 * u, 44 * u, 26 * u); soundBtn(UI.w - 66 * u, 16 * u, 50 * u); icon('back', '그림 거리로', 'back', 16 * u, UI.h - 76 * u, 60 * u, () => App.turn('place', { p: TRIP.p }), C.navy);
    if (n === 5 && this.items.every((a) => a.in >= 1)) this.fin(g); else if (this.open == null) { if (UI.tall) naraeSays(g, n ? '하나 더 눌러 봐요!' : ['기념품을 눌러 문제를 풀어요.', '맞히면 가방에 쏙 들어가요.'], 90 * u, UI.h - 14 * u, UI.w - 104 * u, { two: 1, px: 21 }); else naraeSays(g, n ? '하나 더 눌러 봐요!' : ['기념품을 눌러', '문제를 풀어 봐요.'], 92 * u, UI.h - 14 * u, 330 * u, { two: 1, px: 21 }); }
    if (this.open != null) this.quiz(g);
  },
  ask(i) { this.open = i; this.res = null; this.cardT = 0; Snd.play('flap'); App.live(this.items[i].q); },
  quiz(g) {
    const u = UI.u, a = this.items[this.open], G = LANDS[TRIP.id].gifts[a.n], T = UI.tall, W = Math.min(UI.w - 28 * u, 860 * u), px = 28 * u, ls = UI.wrap(a.q, px, W - 210 * u, 'TripTitle'), ch = 62 * u, why = this.res != null ? UI.wrap(a.why, 24 * u, W - 68 * u) : [], H = Math.max(172 * u, 70 * u + ls.length * 38 * u) + 3 * (ch + 12 * u) + (this.res != null ? why.length * 35 * u + 124 * u : 34 * u);
    panel('quiz' + this.open + (this.res != null), W, H, this.res != null ? 9 : this.cardT, (x, y, w) => {
      Bits.put(g, 'giftQ' + TRIP.id + a.n, G[1], x + w - 84 * u, y + 138 * u, 54 * u); ls.forEach((l, i) => UI.text(g, l, x + 32 * u, y + (52 + i * 38) * u, px, C.navy)); let b = y + 50 * u + ls.length * 38 * u + 14 * u; b = Math.max(b, y + 166 * u);
      a.opts.forEach((t, i) => { const on = this.res === i, right = this.res != null && i === a.ans && this.res === a.ans; UI.button('opt' + i, t, x + 32 * u, b, w - 64 * u, ch, this.res != null ? null : () => this.pick(i), { col: right ? '#4f9a6b' : on ? '#b9826c' : this.res != null ? '#86a0a6' : C.teal, px: 26 * u, icon: right ? 'check' : on ? 'close' : null }); b += ch + 12 * u; });
      if (this.res != null) { const ok = this.res === a.ans; why.forEach((l, i) => UI.text(g, l, x + 34 * u, b + (22 + i * 35) * u, 24 * u, C.ink, 'left', 'TripText')); const yy = b + why.length * 35 * u + 18 * u; UI.text(g, ok ? '맞았어요!' : '괜찮아요. 다시 돌아와요.', x + 34 * u, yy + 32 * u, 28 * u, ok ? '#3f8a5b' : C.brick2); UI.button('qOk', ok ? '가방에 넣기' : '알았어요', x + w - 262 * u, yy, 230 * u, 64 * u, () => this.done(ok), { icon: ok ? 'bag' : 'again' }); }
      else if (!T || true) icon('qClose', '닫기', 'close', x + w - 60 * u, y + 12 * u, 46 * u, () => { this.open = null; }, C.brick);
    });
  },
  pick(i) { const a = this.items[this.open], ok = i === a.ans; this.res = i; Snd.play(ok ? 'good' : 'oops'); App.live((ok ? '맞았어요. ' : '괜찮아요. ') + a.why); },
  done(ok) { const i = this.open, a = this.items[i]; if (ok) { a.in = .001; (this.from ||= {})[i] = -60 * UI.u + a.x * (UI.w + 120 * UI.u); Snd.play('pop'); } else { this.stuck[i] = 1; a.x = 0; const o = [0, 1, 2].sort(() => Math.random() - .5), old = a.opts, an = a.ans; a.opts = o.map((k) => old[k]); a.ans = o.indexOf(an); } this.open = null; this.res = null; if (this.items.every((b) => b.in)) { const L = Store.land(TRIP.id); L.q = 1; Store.save(); this.finT = 0; Snd.play('great', 1, .5); } },
  fin(g) {
    const u = UI.u, L = Store.land(TRIP.id), n = 9 - Store.count(L), rd = Store.ready(L); this.finT = (this.finT || 0) + .016; panel('fin', Math.min(UI.w - 30 * u, 620 * u), 250 * u, this.finT, (x, y, w) => { UI.text(g, '가방을 다 쌌어요!', x + 34 * u, y + 54 * u, 36 * u, C.brick2); para(L.st ? '기념품 다섯 개를 모두 담았어요.' : rd ? '이제 여권에 도장을 찍어요.' : n ? `이야기가 ${n}개 남았어요. 다 찾으면 도장을 찍어요.` : '놀이를 한 판 하면 도장을 찍어요.', x + 34 * u, y + 108 * u, w - 68 * u, 25 * u, 36 * u);
      if (rd && !L.st) UI.button('toStamp', '도장 찍으러 가기', x + w - 330 * u, y + 164 * u, 296 * u, 66 * u, () => App.turn('stamp', {}), { icon: 'next', after: 1 }); else { const p = L.s.findIndex((a) => a.includes(0)); UI.button('toPlace', n ? '이야기 찾으러 가기' : '그림 거리로', x + w - 330 * u, y + 164 * u, 296 * u, 66 * u, () => App.turn('place', { p: n ? p : TRIP.p }), { icon: 'next', after: 1 }); } });
  },
  key(k) { if (k === 'Escape' && this.open != null && this.res == null) { this.open = null; return true; } },
};
const BAG = {
  back: [[-2.6, -2.9, 2.6, .2], (P) => { P.L(round(-2.3, -2.7, 4.6, 2.2, .25), lit(C.brick, -.12), { d: 1.2, e: .035 }); P.ink(round(-2.1, -2.5, 4.2, 1.9, .2), '#f0dcb4'); for (let i = 0; i < 6; i++) P.way((p) => { p.moveTo(-2 + i * .8, -2.45); p.lineTo(-2 + i * .8, -.7); }, '#e2c894', .05); }],
  front: [[-2.6, -1.2, 2.6, .5], (P) => { P.L(round(-2.4, -.95, 4.8, 1.3, .2), C.brick, { d: 1.3, e: .04, g: [-.95, .35, .14] }); for (const x of [-1.5, 1.28]) { P.L(box(x, -.95, .24, 1.3, .01), C.brick2, { d: .5, e: .02 }); P.L(box(x - .04, -.55, .32, .24, .01), C.gold, { d: .5, e: .02 }); } P.L(round(-.55, -.78, 1.1, .2, .08), C.brick2, { d: .6, e: .022 }); P.L(oval(.62, -.15, .3, .26), C.teal, { d: .4, e: .02 }); P.L(box(-.9, -.34, .7, .42, .01), C.cream, { d: .4, e: .02 }); }],
};

// ── 도장: 꾹 눌러 여권에 직접 찍어요 ──
const stampArt = (id, date) => [[-2.3, -2.3, 2.3, 2.3], (P, r) => { const col = { uk: '#a8392c', fr: '#2f5d8a', it: '#3f7a4f', de: '#6a4a86', es: '#c2562f', at: '#a33f5a', hu: '#8a3a2c', no: '#2f6a86', dk: '#b0392f', cz: '#3f5a96' }[id] || C.navy, { c } = P; P.line(oval(0, 0, 2.05, 2.05), col, .11); P.line(oval(0, 0, 1.82, 1.82), col, .05); LANDS[id] && P.at(0, id === 'de' ? .2 : .08, () => LANDS[id].stamp(P, col), 0, id === 'de' ? .76 : .9); c.save(); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 90; i++) { c.globalAlpha = .25 + r() * .5; c.fill(oval(-2.1 + r() * 4.2, -2.1 + r() * 4.2, .02 + r() * .07, .02 + r() * .04, r() * 3)); } c.restore(); c.save(); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '.44px TripTitle, TripText, sans-serif'; c.fillText(NATION[id].ko, 0, -1.42); c.font = '.34px TripTitle, TripText, sans-serif'; c.fillText((date || '').replace(/-/g, '.'), 0, 1.44); c.restore(); }];
const passportBg = (w, h, key) => { const g = UI.g, u = UI.u, x = (UI.w - w) / 2, y = (UI.h - h) / 2; UI.keep('ppt' + key + w + 'x' + h, x, y, w, h, (q, P) => { UI.sheet(P, -14 * u, -12 * u, w + 28 * u, h + 24 * u, C.brick2, 1.6); UI.sheet(P, 0, 0, w, h, '#f7eed7', .6); q.save(); q.beginPath(); q.rect(4, 4, w - 8, h - 8); q.clip(); for (let i = 0; i < 26; i++) P.way((p) => { const b = i * h / 24; p.moveTo(0, b); for (let k = 1; k <= 12; k++) p.quadraticCurveTo((k - .5) * w / 12, b + (k % 2 ? 1 : -1) * 16 * u, k * w / 12, b); }, '#ecdcb6', 1.4 * u, .8); q.restore(); const sh = q.createLinearGradient(w / 2 - 40 * u, 0, w / 2 + 40 * u, 0); sh.addColorStop(0, 'rgba(75,58,85,0)'); sh.addColorStop(.5, 'rgba(75,58,85,.2)'); sh.addColorStop(1, 'rgba(75,58,85,0)'); q.fillStyle = sh; if (!UI.tall) q.fillRect(w / 2 - 40 * u, 0, 80 * u, h); }); return [x, y]; };
const deskBg = (g) => { const u = UI.u; UI.keep('desk', -14 * u, -14 * u, UI.w + 28 * u, UI.h + 28 * u, (q, P) => { q.fillStyle = '#b98b5e'; q.fillRect(-20 * u, -20 * u, UI.w + 70 * u, UI.h + 70 * u); const r = rng(4); for (let y = 0; y < UI.h + 60 * u; y += 92 * u) { P.ink(box(-20 * u, y, UI.w + 70 * u, 4 * u, 0), '#96693f', .8); for (let i = 0; i < 9; i++) { const a = r() * UI.w, b = y + 16 * u + r() * 60 * u; P.way((p) => { p.moveTo(a, b); p.quadraticCurveTo(a + 90 * u, b + (r() - .5) * 20 * u, a + 200 * u, b + 2); }, r() < .5 ? '#a87a4e' : '#c99c6c', 2.4 * u, .6); } } q.globalCompositeOperation = 'multiply'; q.fillStyle = q.createPattern(sheet(), 'repeat'); q.fillRect(-20 * u, -20 * u, UI.w + 70 * u, UI.h + 70 * u); }); };
SCREENS.stamp = {
  enter() { this.t = 0; this.press = 0; this.hold = false; this.done = !!Store.land(TRIP.id).st; this.doneT = this.done ? 9 : 0; },
  update(dt) { this.t += dt; if (this.done) { this.doneT += dt; return; } if (this.hold) { this.press += dt / .7; if (this.press >= 1) { this.done = true; this.hold = false; this.doneT = 0; const L = Store.land(TRIP.id); L.st ||= today(); Store.save(); Snd.play('stamp'); Snd.play('great', 1, .35); App.live(`${NATION[TRIP.id].ko} 도장을 찍었어요`); } } else this.press = Math.max(0, this.press - dt * 3); },
  draw(g) {
    const u = UI.u, T = UI.tall, N = NATION[TRIP.id], w = Math.min(UI.w - 60 * u, (T ? 620 : 940) * u), h = Math.min(UI.h - 150 * u, (T ? 860 : 560) * u); deskBg(g); const [x, y] = passportBg(w, h, 'st'), cx = T ? x + w / 2 : x + w * .74, cy = T ? y + h * .45 : y + h * .46, k = (T ? 84 : 78) * u;
    const px = 25 * u, ty = T ? y + h * .77 : y + 118 * u; UI.text(g, `${N.ko} 여행을 마쳤어요!`, x + 34 * u, T ? ty - 46 * u : y + 52 * u, 33 * u, C.brick2); para(this.done ? `${josa(NICKS[Store.book().nick], '이', '가')} 도장을 찍었어요. 기념품 다섯 개도 가방에 담겼어요.` : '도장을 꾹 누르고 있으면 여권에 찍혀요.', x + 34 * u, ty, T ? w - 68 * u : w * .42, px, 38 * u);
    LANDS[TRIP.id].gifts.forEach((q, i) => Bits.put(g, 'gs' + TRIP.id + i, q[1], x + (T ? 74 + i * 112 : 70 + (i % 3) * 118) * u, T ? y + h - 44 * u : y + h - (i < 3 ? 170 : 48) * u, 44 * u));
    if (!this.done) { g.strokeStyle = 'rgba(124,107,88,.5)'; g.lineWidth = 3 * u; g.setLineDash([10 * u, 9 * u]); g.beginPath(); g.arc(cx, cy, 2.05 * k, 0, 7); g.stroke(); g.setLineDash([]); }
    else Bits.put(g, 'stamp' + TRIP.id + Store.land(TRIP.id).st, stampArt(TRIP.id, Store.land(TRIP.id).st), cx, cy, k, { sh: false, edge: false, rot: -.1, a: clamp(this.doneT * 8) });
    const lift = this.done ? clamp(this.doneT * 1.6) * 420 * u + 20 * u : (1 - ease(clamp(this.press))) * 120 * u + Math.sin(this.t * 2) * 4 * u * (this.hold ? 0 : 1); if (!this.done || this.doneT < .8) { g.globalAlpha = .13; g.fillStyle = SHADOW; g.beginPath(); g.ellipse(cx + lift * .2, cy + lift * .1, 2.1 * k, 1.1 * k, 0, 0, 7); g.fill(); g.globalAlpha = 1; Bits.put(g, 'stamper', [[-2.4, -4.6, 2.4, 1.2], (P) => { P.L(soft([[-.5, -.9], [-.34, -2.4], [-.86, -3.3], [-.6, -4.2], [0, -4.45], [.6, -4.2], [.86, -3.3], [.34, -2.4], [.5, -.9]]), '#a8693c', { d: 1.4, e: .05, g: [-4.4, -.9, .18] }); P.ink(soft([[-.5, -3.8], [-.3, -4.1], [-.2, -3.3], [-.45, -3.1]]), '#d59a68', .8); P.L(round(-1.95, -1.05, 3.9, .75, .2), '#8a4f2c', { d: 1.2, e: .05 }); P.L(round(-2.1, -.42, 4.2, .6, .12), C.ink, { d: 1, e: .04 }); }], cx, cy - lift + .2 * k, k * .96, { lift: .2 }); }
    icon('back', '그림 거리로', 'back', 18 * u, UI.h - 78 * u, 60 * u, () => App.turn('place', { p: TRIP.p }), C.navy); soundBtn(UI.w - 66 * u, 16 * u, 50 * u);
    if (!this.done) { UI.button('push', '꾹 누르기', UI.w / 2 - 170 * u, UI.h - 92 * u, 340 * u, 76 * u, null, { icon: 'book', col: this.hold ? C.brick2 : C.brick, px: 32 * u }); UI.hit('push', '도장 꾹 누르기', UI.w / 2 - 170 * u, UI.h - 92 * u, 340 * u, 76 * u, null, { hold: (on) => { this.hold = on; if (on) Snd.play('tap'); } }); UI.hit('push2', '도장 찍기', cx - 2 * k, cy - 2 * k, 4 * k, 4 * k, null, { hold: (on) => { this.hold = on; }, quiet: 1 }); }
    else if (this.doneT > .7) { UI.button('toMap', '다음 나라로', UI.w - 292 * u, UI.h - 88 * u, 270 * u, 72 * u, () => App.turn('map', {}), { icon: 'plane' }); UI.button('toBook', '여권 보기', UI.w - (T ? 292 : 540) * u, UI.h - (T ? 168 : 88) * u, 230 * u, 72 * u, () => App.go('book', { back: 'map' }), { icon: 'book', col: C.navy }); if (N.more) UI.button('more', '3D로 더 걷기', T ? 92 * u : 92 * u, UI.h - 88 * u, 230 * u, 60 * u, () => App.open3d(N.more), { col: C.teal, px: 24 * u }); }
  },
};

// ── 여권 보기 ──
SCREENS.book = {
  enter({ back }) { this.back = back; this.t = 0; this.pick = null; }, update(dt) { this.t += dt; },
  draw(g) {
    const u = UI.u, T = UI.tall, b = Store.book(), w = Math.min(UI.w - 60 * u, (T ? 640 : 1060) * u), h = Math.min(UI.h - 120 * u, (T ? 930 : 590) * u); deskBg(g); const [x, y] = passportBg(w, h, 'bk'), K = { ...KIDS[b.kid], v: 'f', arms: [[-.2, .1], [2.5, .3]] }, lw = T ? w : w / 2, fx = x + 34 * u, fw = 150 * u, fh = (T ? 176 : 210) * u;
    UI.keep('photo' + b.kid, fx, y + 84 * u, fw, fh, (q, P) => { UI.sheet(P, 0, 0, fw, fh, C.cream, .8); P.ink(box(9 * u, 9 * u, fw - 18 * u, fh - 18 * u, 0), '#b5d6da'); q.save(); q.beginPath(); q.rect(9 * u, 9 * u, fw - 18 * u, fh - 18 * u); q.clip(); q.translate(fw / 2, fh + 40 * u); q.scale(64 * u, 64 * u); person(K)[1](new Paper(q, 64 * u * UI.D), rng(3)); q.restore(); });
    UI.text(g, '여권', fx, y + 48 * u, 34 * u, C.brick2); const tx = fx + fw + 24 * u; UI.text(g, '별명', tx, y + 104 * u, 19 * u, '#8b7d69'); UI.text(g, NICKS[b.nick], tx, y + 138 * u, 34 * u, C.navy); UI.text(g, '모은 도장', tx, y + 190 * u, 19 * u, '#8b7d69'); UI.text(g, `${Store.stamps()} / 10`, tx, y + 224 * u, 34 * u, C.navy);
    const sel = this.pick, ly = y + (T ? 292 : 330) * u; if (sel) { UI.text(g, `${NATION[sel].ko}에서 담아 온 기념품`, fx, ly, 24 * u, C.brick2); LANDS[sel].gifts.forEach((q, i) => { const a = fx + (T ? 50 + i * 108 : 48 + i * 90) * u, c = ly + (T ? 112 : 130) * u; Bits.put(g, 'gb' + sel + i, q[1], a, c, (T ? 42 : 38) * u); const ws = q[0].split(' '); ws.forEach((t, j) => UI.text(g, t, a, c + (20 + j * 22) * u, 18 * u, C.ink, 'center')); }); } else para(Store.stamps() ? '도장을 누르면 기념품이 보여요. 하나를 골라 친구에게 소개해 봐요.' : '나라마다 이야기를 찾고, 놀이를 하고, 가방을 싸면 도장을 받아요.', fx, ly, lw - 76 * u, 24 * u, 38 * u);
    const sx = T ? x + 20 * u : x + w / 2 + 16 * u, sy = T ? y + 500 * u : y + 20 * u, cw = (lw - 40 * u) / (T ? 4 : 3), chh = T ? 140 * u : (h - 30 * u) / 4, R = Math.min(cw, chh) * .42;
    ORDER.forEach((id, i) => { const a = sx + (i % (T ? 4 : 3) + .5) * cw + (!T && i === 9 ? cw : 0), c = sy + ((i / (T ? 4 : 3) | 0) + .5) * chh, st = b.land[id] && b.land[id].st; if (st && LANDS[id]) { Bits.put(g, 'stamp' + id + st, stampArt(id, st), a, c, R / 2.1, { sh: false, edge: false, rot: ((i * 37) % 7 - 3) * .05 }); UI.hit('st-' + id, NATION[id].ko + ' 기념품 보기', a - R, c - R, R * 2, R * 2, () => { this.pick = id; Snd.play('tap'); }); } else { g.strokeStyle = 'rgba(124,107,88,.38)'; g.lineWidth = 2 * u; g.setLineDash([7 * u, 7 * u]); g.beginPath(); g.arc(a, c, R, 0, 7); g.stroke(); g.setLineDash([]); UI.text(g, NATION[id].ko, a, c, 18 * u, '#a3947d', 'center'); if (st) Loader.land(id); } });
    UI.button('bkOk', '덮기', UI.w - 200 * u, UI.h - 82 * u, 178 * u, 64 * u, () => (this.back === 'place' ? App.turn('place', { p: TRIP.p }) : App.turn('map', {})), { icon: 'book' });
  },
  key(k) { if (k === 'Escape') { App.turn('map', {}); return true; } },
};
