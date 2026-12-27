/* 경기 엔진. 직접 뛰기, 경기 구경, 기술 연습이 모두 이 계산 하나를 써요.
   다른 것은 선수를 누가 움직이느냐뿐이에요: 아이(input) 아니면 컴퓨터(brain.js).
   친구와 맞대결에서는 두 팀 모두에 아이가 한 명씩 있어요(hu[0], hu[1]). my는 이 화면을 보는 아이의 팀이에요. */
(function (VB) {
  'use strict';
  var C = VB.CFG, B = VB.Ball, R = VB.Rules, J = C.JUMP, JV = 2 * J.peak / J.rise, JG = JV / J.rise;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function side(t) { return t ? 1 : -1; }

  /* opt: teams, seed, human{skills,speed}, human2(맞대결의 상대), my, goal(11 또는 25), serve, score, headless, drill */
  function Match(opt) {
    this.opt = opt; this.teams = opt.teams; this.seed = opt.seed || 1; this.r = VB.rng(this.seed); this.rr = VB.rng(this.seed + 7717); // rr: 심판의 눈. 공을 정하는 주사위와 따로 굴려요
    this.hu = [opt.human || null, opt.human2 || null]; // {skills:{atk:true..}, speed:'slow'}
    this.human = this.hu[0]; this.my = opt.my || 0; this.goal = R.goal(opt.goal); this.duel = !!opt.human2;
    this.sp = C.SPEED[this.human ? this.human.speed : 'normal'];
    // 내가 맡은 기술이 많을수록 상대가 조금 더 살살 해요
    var nsk = this.human ? VB.SKILLS.filter(function (k) { return opt.human.skills[k]; }).length : 1; this.ease = this.human && !this.duel ? this.sp.ease[0] + (this.sp.ease[1] - this.sp.ease[0]) * Math.max(0, nsk - 1) / 5 : 0;
    this.score = opt.score ? opt.score.slice() : [0, 0];
    this.sv = opt.sv ? { team: opt.sv.team, idx: opt.sv.idx.slice() } : { team: opt.serve || 0, idx: [0, 0] };
    this.left = opt.left ? opt.left.slice() : [C.CALL.LEFT, C.CALL.LEFT]; this.tac = opt.tac ? opt.tac.slice() : [0, 0]; this.tacN = [0, 0]; this.picked = [false, false]; this.spots = [[], []]; this.rf = 0; this.rdy = [false, false]; // left: 남은 비디오 판독, tac: 고른 작전(C.TAC의 차례), tacN: 작전이 통한 횟수, spots: 그 팀이 공을 놓친 자리
    this.headless = !!opt.headless; this.drill = opt.drill || null;
    this.events = []; this.log = []; this.time = 0; this.real = 0; this.freeze = 0;
    this.f = null; this.bt = 0; this.ball = { x: 0, z: 3, h: 1, held: null };
    this.aim = [{ hard: 0, deep: 0, tip: 0 }, { hard: 0, deep: 0, tip: 0 }];
    this.stats = [0, 1].map(function () { return { atk: [0, 0, 0, 0], rec: [0, 0, 0, 0], set: [0, 0, 0, 0], serve: [0, 0, 0, 0], block: [0, 0, 0, 0], dig: [0, 0, 0, 0] }; }); // [한 횟수, 잘된 것, 일찍, 늦게]
    this.bests = [null, null]; this.errs = [null, null]; this.missT = [0, 0]; this.hist = []; this.winner = -1; this.point = null;
    var m = this;
    this.p = [0, 1].map(function (t) {
      return m.teams[t].players.map(function (info, i) {
        return { t: t, i: i, info: info, x: side(t) * 4, z: 3, vx: 0, vz: 0, tx: 0, tz: 0, face: -side(t), jt: -1, act: null, actT: 0, run: 0, wait: 0, mood: 0 };
      });
    });
    this.all = this.p[0].concat(this.p[1]);
    this.stars = [this.p[0][0], this.p[1][0]];      // 아이의 선수(공격수 자리)
    this.mes = [this.hu[0] ? this.stars[0] : null, this.hu[1] ? this.stars[1] : null]; // 지금 아이가 움직이는 선수
    this.rests = this.rested();
    if (!this.drill) this.toServe(true);
  }
  var P = Match.prototype;
  // 이 화면을 보는 아이의 것: m.me, m.star, m.lastErr, m.stat, m.best
  [['me', 'mes'], ['star', 'stars'], ['lastErr', 'errs'], ['stat', 'stats'], ['best', 'bests']].forEach(function (n) { Object.defineProperty(P, n[0], { get: function () { return this[n[1]][this.my]; }, set: function (v) { this[n[1]][this.my] = v; } }); });

  P.emit = function (type, d) { if (this.headless) return; d = d || {}; d.type = type; this.events.push(d); };
  P.takeEvents = function () { var e = this.events; this.events = []; return e; };
  P.mine = function (t, skill) { return !!(this.hu[t] && this.hu[t].skills[skill]); };
  P.lift = function (p) { return p.jt < 0 ? 0 : Math.max(0, JV * p.jt - 0.5 * JG * p.jt * p.jt); };
  P.win = function (human) { // 맞는 때의 넉넉함(계산 속 시간으로)
    if (!human) return C.WIN;
    var k = this.sp.win * this.sp.time; return { perfect: C.WIN.perfect * k, ok: C.WIN.ok * k };
  };
  // 때가 얼마나 맞았나요: 1이 가장 좋아요
  P.timing = function (err, w) { var e = Math.abs(err); return e <= w.perfect ? 1 : Math.max(0, 1 - 0.55 * (e - w.perfect) / (w.ok - w.perfect)); };

  // ---------- 서브 준비 ----------
  P.toServe = function (first) {
    this.phase = 'serve'; this.pt = 0; this.f = null; this.next = null; this.last = null; this.count = [0, 0]; this.power = -1; this.atkInfo = null; this.point = null; this.rally = 0; this.flown = false; this.attacker = [null, null];
    this.hist = [];
    this.server = this.p[this.sv.team][this.sv.idx[this.sv.team] % 4];
    for (var i = 0; i < 8; i++) { var p = this.all[i]; p.act = null; p.actT = 0; p.jt = -1; p.wait = 0; p.mood = 0; }
    if (first) { this.placeAll(); }
    for (i = 0; i < 2; i++) if (this.hu[i]) this.mes[i] = i === this.sv.team && this.mine(i, 'serve') ? this.server : this.stars[i];
    this.ball.held = this.server;
    this.emit('ready', { team: this.sv.team, human: this.mine(this.sv.team, 'serve') });
  };
  P.placeAll = function () { for (var i = 0; i < 8; i++) { var p = this.all[i]; this.homeOf(p); p.x = p.tx; p.z = p.tz; } };
  // 할 일이 없을 때 서 있을 자리
  var HOME = { recv: [[3.7, 5.1], [1.2, 3.1], [3.5, 1.4], [5.2, 3.3]], def: [[4.1, 5.0], [2.1, 3.4], [0.62, 3.2], [5.3, 2.4]], att: [[3.0, 4.9], [1.1, 3.1], [2.7, 1.6], [4.4, 3.2]] };
  P.homeOf = function (p) {
    var k = 'recv', s = side(p.t);
    if (this.phase === 'serve') {
      if (p === this.server) { p.tx = s * 6.95; p.tz = 3.2; return; }
      k = p.t === this.sv.team ? 'def' : 'recv';
    } else if (this.next) k = this.next.team === p.t ? 'att' : 'def';
    var h = HOME[k][p.i]; p.tx = s * h[0]; p.tz = h[1];
    if (k === 'def' && this.atkInfo && this.atkInfo.team !== p.t) { // 상대가 때리러 올 때
      var a = this.atkInfo, bl = this.blocker;
      if (p === bl) { p.tx = s * 0.6; p.tz = a.z; }
      else if (p.i === 2) { p.tx = s * 3.2; p.tz = 1.6; }
      else if (p.i === 0) { p.tx = s * 3.9; p.tz = clamp(a.z + 1.1, 3.2, 5.4); }
      else if (p.i === 3) { p.tx = s * 5.1; p.tz = clamp(a.z - 0.9, 1.4, 4); }
      if (a.cover === p) { p.tx = s * a.cx; }
      this.spread(p, s, a);
    }
  };

  // ---------- 공 띄우기 ----------
  P.launch = function (f, info) {
    this.f = f; this.bt = 0; this.ball.held = null; this.ball.spin = info.spin || 1;
    var tl = B.down(f, C.BALL), tn = B.cross(f), nh = 0;
    this.tLand = tl; this.tNet = -1; this.netHit = false;
    if (tn > 0 && tn < tl) { this.tNet = tn; nh = B.at(f, tn).h; if (nh < C.NET + C.BALL * 0.6) this.netHit = true; }
    this.netH = nh; this.blockDone = false;
    if (this.tNet > 0 && !this.netHit) this.count[1 - this.last.team] = 0;
    this.plan();
  };
  // 다음에 누가 어디서 공을 만질지 정해요
  P.plan = function () {
    var f = this.f, m = this; this.next = null; this.over = false;
    if (this.netHit) return;
    var crossing = this.tNet > 0, team = crossing ? 1 - this.last.team : this.last.team, n = this.count[team];
    if (n >= 3) return;
    var land = B.at(f, this.tLand), hot = this.last.kind === 'hard' || this.last.stuff;
    var skill = n === 0 ? (hot ? 'dig' : 'rec') : n === 1 ? 'set' : 'atk';
    var h = C.TOUCH[skill], ap = B.apex(f), t = B.down(f, h), low = false;
    if (t < 0 || (skill !== 'dig' && skill !== 'rec' && ap < h + 0.08)) { low = true; h = clamp(ap - 0.12, 0.35, h); t = B.down(f, h); if (t < 0) { h = 0.35; t = Math.max(0.05, B.down(f, h)); } }
    if (skill === 'atk' && h < 2.2) skill = 'over';
    var c = B.at(f, t), s = side(team);
    if (c.x * s < 0.3) c.x = s * 0.3;
    var p = null;
    if (skill === 'atk' || skill === 'over') p = this.attacker[team];
    if (skill === 'set') p = this.p[team][1];
    if (p && (p.off || !R.canTouch(p, this.last) || this.reachTime(p, c, skill) > t + 0.35)) p = null;
    if (!p) { // 가장 빨리 갈 수 있는 선수
      var bt = 9; this.p[team].forEach(function (q) {
        if (q.off || !R.canTouch(q, m.last)) return;
        var d = m.reachTime(q, c, skill) + (q.i === 1 && n === 0 ? 0.3 : 0) + (q.jt >= 0 ? 0.3 : 0) - (q.i === 3 && n === 0 ? 0.08 : 0);
        if (d < bt) { bt = d; p = q; }
      });
    }
    if (!p) return;
    var key = skill === 'over' ? 'atk' : skill, human = this.mine(team, key);
    var nx = { team: team, p: p, skill: skill, key: key, tc: t, c: c, human: human, err: null, done: false, from: { x: p.x, z: p.z }, manual: false, idle: 9, low: low, out: crossing && !R.isIn(land.x, land.z), t0: t };
    if (skill !== 'atk' && nx.tc < 0.12) nx.tc = 0.12;
    this.next = nx;
    if (!human) VB.Brain.touch(this, nx);
    if (this.hu[team]) {
      if (human) { this.mes[team] = p; }
      else if (!this.hu[team].skills.block || this.mes[team] === p) this.mes[team] = this.stars[team];
    }
    // 상대가 때리려고 하면 막을 선수를 정해요
    if (skill === 'atk') {
      this.atkInfo = { team: team, z: c.z, x: c.x, p: p };
      var o = this.p[1 - team], a = o[2], b = o[0];
      this.blocker = a.off ? b : b.off ? a : Math.abs(a.z - c.z) + Math.abs(a.x) * 0.5 < Math.abs(b.z - c.z) + Math.abs(b.x) * 0.5 + 0.9 ? a : b;
      if (this.mine(1 - team, 'block')) { this.mes[1 - team] = this.blocker; this.emit('cue', { skill: 'block', team: 1 - team }); }
      this.pair = this.pairOf(1 - team); VB.Brain.defend(this, 1 - team);
    } else if (skill !== 'over') this.atkInfo = null;
    if (human) this.emit('cue', { skill: skill, team: team });
  };
  P.standX = function (c, skill, team) { return c.x + side(team) * C.STEP[skill]; };
  P.reachTime = function (p, c, skill) { var dx = this.standX(c, skill, p.t) - p.x, dz = c.z - p.z; return Math.max(0, Math.sqrt(dx * dx + dz * dz) - 0.5) / C.RUN; };

  // ---------- 1초에 60번 ----------
  // inp: 아이의 버튼. 맞대결에서는 [왼쪽 팀 아이, 오른쪽 팀 아이]
  P.step = function (inp, dt) {
    dt = dt || C.DT; var i, p; inp = Array.isArray(inp) ? inp : [inp || VB.NOINPUT, VB.NOINPUT];
    this.time += dt; this.pt += dt;
    if (this.phase === 'serve') this.stepServe(inp, dt);
    else if (this.phase === 'rally') this.stepRally(inp, dt);
    else if (this.phase === 'point') { if (!this.stepCall(inp)) this.stepPoint(dt); }
    else if (this.phase === 'review') this.stepReview();
    else if (this.phase === 'rest') this.stepRest(inp);
    for (i = 0; i < 8; i++) { p = this.all[i]; if (p.off) continue; this.move(p, inp[p.t], dt); if (!this.headless && !this.duel) VB.Pose.step(this, p, dt); }
    this.moveBall(dt);
  };
  P.moveBall = function () {
    var b = this.ball, p = b.held;
    if (p) { var s = -side(p.t); if (this.power >= 0) { b.x = p.x + s * 0.12; b.h = 1.95; } else { b.x = p.x + s * 0.32; b.h = 0.95; } b.z = p.z - 0.05; return; }
    if (this.f) { var a = B.at(this.f, this.bt); b.x = a.x; b.z = a.z; b.h = Math.max(C.BALL, a.h); }
  };

  P.stepServe = function (inp, dt) {
    var h = this.mine(this.sv.team, 'serve'), s = this.server; inp = inp[this.sv.team];
    if (h) {
      if (this.pt > 0.35 && this.power < 0 && inp.ballPress) { this.power = 0; this.pw = 0; this.emit('charge'); }
      if (this.power >= 0) {
        this.pw += dt / this.sp.time; var k = this.pw / 1.45 % 2; this.power = k > 1 ? 2 - k : k;
        if (!inp.ballHeld) { var lx = VB.Match.serveX(this.power); this.serve(lx + VB.gauss(this.r) * 0.12, 0.8, true); }
      }
    } else if (this.pt > C.SERVE_WAIT && Math.abs(s.x) > 6.4) {
      if (this.power < 0) this.power = 0.5;
      if (this.pt > C.SERVE_WAIT + 0.55) VB.Brain.serve(this);
    }
  };
  Match.serveX = function (pw) { return -0.6 + 9.2 * pw; }; // 힘 0~1 → 떨어질 자리(상대 코트 안쪽 거리)
  P.serve = function (dist, q, human) {
    var s = this.server, t = this.sv.team, o = -side(t), from = { x: s.x + o * 0.3, z: s.z, h: 2.05 };
    var to = { x: o * dist, z: this.serveZ != null ? this.serveZ : 1.2 + this.r() * 4.2, h: C.BALL }; this.serveZ = null;
    var T = 1.42 - 0.05 * (s.info.힘 - 1) * (human ? 0.6 : q), f;
    if (dist < 1.0) f = B.lob(from, { x: o * Math.max(0.2, dist + 0.4), z: to.z, h: C.BALL }, 1.05); // 짧으면 네트에 걸려요
    else f = B.over(from, to, T, C.NET + 0.22);
    this.power = -1; this.phase = 'rally'; this.pt = 0; this.rally = 1; s.act = 'spike'; s.actT = 0.35;
    this.last = { p: s, team: t, skill: 'serve', kind: 'serve', q: q, human: !!human, err: 0, x: from.x, z: from.z, h: from.h };
    this.hist.push(this.last); this.count = [0, 0]; if (human) this.count2(t, 'serve', dist > 0.9 && dist < 6.5, dist > 3 ? 1 : -1);
    this.emit('serve', { p: s, human: !!human, power: q });
    this.launch(f, {});
  };

  P.stepRally = function (inp, dt) {
    this.bt += dt; var nx = this.next, t, me;
    for (t = 0; t < 2; t++) { // 점프는 언제든 할 수 있어요. 상대 서브만 빼고요
      me = this.mes[t];
      if (this.hu[t] && me && inp[t].jump && me.jt < 0 && me.actT <= 0 && !(this.last && this.last.skill === 'serve' && this.last.team !== t)) { me.jt = 0; me.jumpAt = this.bt; this.emit('jump', { p: me }); }
    }
    if (nx && !nx.done) { if (nx.human) this.humanTouch(nx, inp[nx.team]); else VB.Brain.step(this, nx); }
    else for (t = 0; t < 2; t++) {
      me = this.mes[t]; if (!this.hu[t] || !inp[t].ballPress) continue;
      if (this.missT[t] && this.time - this.missT[t] < 0.45) { this.missT[t] = 0; this.emit('late', { p: me }); }
      else if (me && me.actT <= 0 && !nx) { me.act = me.jt >= 0 ? 'spike' : 'bump'; me.actT = 0.25; }
    }
    if (this.next === nx && nx && this.atkInfo) VB.Brain.block(this);
    if (this.phase !== 'rally') return;
    // 네트 위에서 막기
    if (this.tNet > 0 && !this.blockDone && this.bt >= this.tNet) {
      this.blockDone = true;
      if (this.netHit) { this.dropAtNet(); return; }
      if (this.tryBlock()) return;
      this.fingers(this.last, 1 - this.last.team, B.at(this.f, this.tNet));
    }
    if (this.bt >= this.tLand) this.land();
  };
  P.dropAtNet = function () {
    var a = B.at(this.f, this.tNet), s = side(this.last.team);
    this.f = { x: s * 0.12, z: a.z, h: a.h, vx: s * 0.7, vz: 0, vh: Math.min(0, this.f.vh) * 0.2 }; this.bt = 0; this.tNet = -1; this.netHit = false; this.tLand = B.down(this.f, C.BALL); this.next = null; this.last.net = true;
    this.emit('net', {});
  };

  // ---------- 아이가 공을 칠 때 ----------
  P.humanTouch = function (nx, inp) {
    var w = this.win(true), t = this.bt, p = nx.p;
    if (nx.err === null && inp.ballPress) {
      var e = t - nx.tc;
      if (e < -w.ok) { this.emit('early', { p: p, err: e }); if (p.actT <= 0) { p.act = nx.skill === 'atk' && p.jt >= 0 ? 'spike' : null; p.actT = p.act ? 0.18 : 0; } }
      else if (e <= w.ok) { nx.err = e; nx.aim = inp.aim || 'hard'; }
    }
    if (nx.err !== null) {
      // 조금 일찍 눌러도 공이 손에 닿을 때까지 기다려 줘요
      if (t >= nx.tc - 0.05 || nx.err > -0.05) { nx.done = true; this.touch(nx, nx.err, nx.aim, true); }
      return;
    }
    if (t > nx.tc + w.ok || t >= this.tLand - 0.02) { nx.done = true; this.count2(nx.team, nx.key, 0, 9); this.missT[nx.team] = this.time; this.emit('miss', { p: p, skill: nx.key }); this.rescue(nx); }
  };
  P.count2 = function (t, key, good, err) { var s = this.stats[t][key]; s[0]++; if (good) s[1]++; else if (err > 0) s[3]++; else if (err < 0) s[2]++; };
  // 천천히에서는 놓친 공을 친구가 한 번 살려 줘요
  P.rescue = function (nx) {
    if (this.drill || !this.human || this.human.speed !== 'slow' || this.f.saved) return;
    var c = null, h, t, best = null, m = this;
    for (h = 1.1; h >= 0.4; h -= 0.35) { t = B.down(this.f, h); if (t > this.bt + 0.05) { c = B.at(this.f, t); break; } }
    if (!c) return;
    this.p[nx.team].forEach(function (q) { if (!q.off && q !== nx.p && R.canTouch(q, m.last)) { var d = m.reachTime(q, c, 'rec'); if (d < 1.1 && (!best || d < best.d)) best = { q: q, d: d }; } });
    if (!best) return;
    this.f.saved = true;
    this.next = { team: nx.team, p: best.q, skill: 'over', key: 'atk', tc: t, c: c, human: false, err: null, done: false, from: { x: best.q.x, z: best.q.z }, save: true, ai: 0.05, low: true };
    this.emit('save', { p: best.q });
  };

  // ---------- 공을 만지는 순간: 아이와 컴퓨터가 똑같이 써요 ----------
  P.touch = function (nx, err, aim, human) {
    var p = nx.p, sk = nx.skill, w = this.win(human), s = side(nx.team), b = B.at(this.f, this.bt), info = p.info;
    var dx = Math.abs(p.x - this.standX(nx.c, sk, nx.team)), dz = human ? 0 : Math.abs(p.z - nx.c.z), far = human ? this.sp.far : 1.0 + C.STAT.reach * (info.수비 - 3), near = human ? this.sp.near : 0.45;
    var d = human ? dx : Math.sqrt(dx * dx + dz * dz);
    if (nx.save) { far = 9; d = 0; }
    if (d > far) { if (human) { this.count2(nx.team, nx.key, 0, 0); this.emit('far', { p: p, skill: nx.key, dir: this.standX(nx.c, sk, nx.team) - p.x }); } p.act = sk === 'atk' ? 'spike' : sk === 'set' ? 'set' : 'dig'; p.actT = 0.4; this.missBy = p; if (human) this.rescue(nx); return false; }
    var q = this.timing(err, w) * (1 - 0.5 * clamp((d - near) / (far - near), 0, 1)), lf = this.lift(p);
    if (human) this.errs[nx.team] = { skill: nx.key, err: err, w: w, q: q };
    var o = { p: p, team: nx.team, skill: sk === 'over' ? 'over' : sk, kind: null, q: q, err: err, human: !!human, x: b.x, z: b.z, h: b.h, perfect: Math.abs(err) <= w.perfect && d <= near };
    var prev = this.last; this.last = o; this.hist.push(o); this.count[nx.team]++; this.rally++;
    var from = { x: b.x, z: b.z, h: b.h }, r = this.r, g = VB.gauss, f, good = false;

    if (sk === 'rec' || sk === 'dig') {
      var hard = prev.kind === 'hard' ? C.FLOW.hard + C.STAT.pow * (prev.p.info.힘 - 3) : prev.kind === 'deep' ? C.FLOW.deep : prev.kind === 'tip' ? C.FLOW.tip : prev.kind === 'serve' ? 0.13 + 0.02 * prev.p.info.힘 : prev.stuff ? 0.3 : 0.08;
      var tc = C.TAC[this.tac[nx.team]]; if (tc && tc.grip && tc.grip[prev.kind]) hard = Math.max(0.1, hard + tc.grip[prev.kind]); // 작전대로 기다린 공은 받기 쉽고, 비워 둔 쪽은 어려워요
      if (human) hard *= 0.55;
      if (this.duel && this.rally > 12) hard += (this.rally - 12) * 0.06; // 맞대결에서 둘 다 잘해 공이 오래 오가면 받기가 조금씩 어려워져요
      var e = q - hard * (prev.q || 0.7) + (human ? 0.05 : 0); o.eff = e;
      p.act = sk === 'dig' ? 'dig' : 'bump'; p.actT = 0.42;
      if (e < 0.17) { // 엉뚱한 곳으로 튀어요
        o.shank = true; f = B.lob(from, { x: b.x + s * (r() * 4.6 - 0.9), z: clamp(b.z + g(r) * 2.2, -1.5, 8), h: C.BALL }, 0.75 + r() * 0.45);
        if ((f.x + f.vx) * s < 0 && f.vx * s < 0) f.vx *= 0.3;
      } else {
        var sc = Math.max(0, 0.9 - e) * 1.55;
        f = B.lob(from, { x: s * clamp(1.15 + Math.abs(g(r)) * sc * 0.8, 0.5, 4.6), z: clamp(3.1 + g(r) * sc, 0.5, 6), h: C.TOUCH.set }, 1.08 + 0.16 * e); good = e > 0.36;
        if (prev.kind === 'deep') this.worked(nx.team, 1); else if (prev.kind === 'tip') this.worked(nx.team, 2);
      }
    } else if (sk === 'set') {
      var es = clamp(q + C.STAT.set * (human ? 0 : 0), 0, 1); o.eff = es;
      var at = this.pickAttacker(nx.team, p); this.attacker[nx.team] = at;
      var lane = at.i === 0 ? 4.7 : at.i === 2 ? 1.7 : 3.4, sc2 = (1 - es) * 1.5;
      f = B.lob(from, { x: s * clamp(1.05 + Math.abs(g(r)) * sc2, 0.75, 3.6), z: clamp(lane + g(r) * sc2 * 0.7, 0.5, 6), h: C.TOUCH.atk }, 1.17 - (1 - es) * 0.12);
      p.act = 'set'; p.actT = 0.4; good = es > 0.62;
    } else if (sk === 'atk') {
      f = this.attack(o, from, aim || 'hard', lf, human); good = human ? !o.weak && q >= 0.6 : true;
      p.act = 'spike'; p.actT = 0.34;
    } else { // 넘기기
      o.kind = 'free'; o.weak = true;
      f = B.over(from, { x: -s * clamp(4.3 + g(r) * (1.15 - q) * 0.9, 2, 6.2), z: clamp(3.2 + g(r) * 1.3, 0.8, 5.8), h: C.BALL }, 1.35, C.NET + 0.35);
      p.act = b.h > 1.5 ? 'set' : 'bump'; p.actT = 0.4; good = q > 0.5;
    }
    if (human) { this.count2(nx.team, nx.key, good, Math.abs(err) > w.perfect ? err : 0); o.good = good; }
    this.emit('touch', { p: p, skill: sk, q: q, err: err, human: !!human, perfect: o.perfect, kind: o.kind, weak: !!o.weak, good: good, shank: !!o.shank, x: b.x, z: b.z, h: b.h });
    if (human && o.perfect) this.freeze = sk === 'atk' && !o.weak ? 0.09 : 0.045; else if (human) this.freeze = 0.03;
    this.launch(f, { spin: sk === 'atk' ? 3 : 1 });
    return true;
  };
  P.pickAttacker = function (t, setter) {
    if (this.mine(t, 'atk') && setter !== this.stars[t]) return this.stars[t];
    var a = this.p[t][0], b = this.p[t][2]; if (b.off) return a; if (a.off) return b; if (a === setter) return b; if (b === setter) return a;
    return this.r() < 0.6 ? a : b;
  };
  // 때리기: 세게(hard), 깊게(deep), 살짝(tip)
  P.attack = function (o, from, kind, lf, human) {
    var s = side(o.team), q = o.q, r = this.r, g = VB.gauss, pw = o.p.info.힘, info = o.p.info, zt = o.aimZ, f, T, x;
    if (human) pw = 3;
    this.aim[o.team][kind]++;
    if (zt == null) zt = human ? VB.Brain.gap(this, 1 - o.team, 0.6) : VB.Brain.gap(this, 1 - o.team, 0.68 + C.FLOW.gap * (info.눈치 - 3));
    // 뛰지 않았거나 너무 늦으면 넘기기만 해요
    if (human && (lf < 0.22 || from.h < 1.75)) { o.weak = true; o.kind = 'free'; o.noJump = lf < 0.22; return B.over(from, { x: -s * (4.2 + g(r) * 0.7), z: clamp(zt, 0.8, 5.7), h: C.BALL }, 1.2, C.NET + 0.3); }
    var jump = clamp((lf - 0.2) / 0.5, 0, 1), eff = q * (0.6 + 0.4 * jump); o.kind = kind; o.eff = eff;
    var err = 1 - eff;
    if (kind === 'hard') { x = 3.6 + r() * 1.5 + g(r) * err * 1.1; T = 0.62 - 0.028 * (pw - 3) + err * 0.12; }
    else if (kind === 'deep') { x = 5.55 + r() * 0.45 + g(r) * err * 1.25; T = 0.86 - 0.02 * (pw - 3); }
    else { x = 1.5 + r() * 0.8 + g(r) * err * 0.9; T = 0.8; }
    if (human) x = kind === 'deep' ? 5.6 + g(r) * err * 0.9 : x;
    x = Math.max(0.7, x);
    if (kind === 'deep' && x < 6.6) x = 6.6 - (6.6 - x) * C.CALL.EDGE + (human ? 0 : r() * C.CALL.WOB); // 깊은 공은 끝선 가까이에 아슬아슬하게 떨어져요
    f = B.lob(from, { x: -s * x, z: clamp(3.25 + (zt + g(r) * err * 0.9 - 3.25) * C.CALL.WIDE, 0.05, 6.45), h: C.BALL }, T);
    var tn = B.cross(f), nh = B.at(f, tn).h, bad = human ? q < 0.5 && r() < 0.35 : r() < C.FLOW.slip + err * C.FLOW.slipErr - 0.01 * (info.높이 - 3);
    if (nh < C.NET + 0.17 && !bad) f = B.over(from, { x: -s * x, z: f.z + f.vz * T, h: C.BALL }, T, C.NET + 0.17);
    else if (bad) { if (r() < 0.45) f = B.lob(from, { x: -s * Math.max(0.6, x - 2.6), z: zt, h: C.BALL }, 0.42); else f = B.over(from, { x: -s * (6.66 + r() * r() * 1.5), z: clamp(zt, 0, 6.5), h: C.BALL }, T + 0.06, C.NET + 0.17); }
    return f;
  };

  // ---------- 막기 ----------
  P.tryBlock = function () {
    var L = this.last, team = 1 - L.team, b = B.at(this.f, this.tNet), bl = null, m = this;
    if (!R.canBlock(L.skill) || L.skill !== 'atk' || L.kind === 'free') return false;
    var fact = { late: null, by: this.blocker };
    this.p[team].forEach(function (p) {
      if (p.off || p.jt < 0) return; var hu = m.mine(team, 'block') && p === m.blocker, two = p === m.pair, reach = 2.02 + m.lift(p) + 0.05 * (p.info.높이 - 3) + (hu ? 0.12 : two ? C.TAC[3].low : 0);
      var wz = hu ? 0.75 : (0.5 + 0.04 * (p.info.눈치 - 3)) * (two ? C.TAC[3].arm : 1);
      if (Math.abs(p.x) < (hu ? 1.35 : 1.1) && Math.abs(p.z - b.z) < wz && b.h < reach && b.h > C.NET && (!bl || !bl.hu && (hu || Math.abs(p.z - b.z) / wz < bl.dz))) bl = { p: p, hu: hu, room: reach - b.h, dz: Math.abs(p.z - b.z) / wz };
    });
    var me = this.mine(team, 'block') ? this.blocker : null;
    if (me) { var je = me.jt < 0 ? null : me.jt - J.rise; this.errs[team] = { skill: 'block', err: je === null ? null : -je, hit: !!bl, w: { perfect: 0.1, ok: 0.3 } }; }
    fact.jt = this.blocker ? this.blocker.jt : -1; L.block = fact;
    if (!bl) { if (me) { this.count2(team, 'block', 0, me.jt < 0 ? 1 : me.jt > J.rise ? -1 : 1); this.emit('blockmiss', { p: me, jt: me.jt }); } return false; }
    var p = bl.p, s = side(team), g = VB.gauss, r = this.r, tm = 1 - Math.min(1, Math.abs(p.jt - J.rise) / 0.34);
    var q = bl.hu ? 0.45 + 0.55 * tm : clamp(0.34 * tm + 0.3 * (1 - bl.dz) + C.STAT.high * (p.info.높이 - 3) + C.STAT.blockT * (p.info.눈치 - 3) + 0.22 - (L.kind === 'hard' ? 0.02 * (L.p.info.힘 - 3) : 0) + g(r) * 0.12, 0, 1);
    var from = { x: s * 0.16, z: b.z, h: b.h }, f, stuff = q > (bl.hu ? 0.72 + r() * 0.36 : C.FLOW.stuff);
    var o = { p: p, team: team, skill: 'block', kind: 'block', q: q, human: bl.hu, x: from.x, z: from.z, h: from.h, stuff: stuff, victim: L.p, perfect: tm > 0.7 };
    this.hist.push(o); this.count = [0, 0]; this.rally++;
    if (bl.hu) this.count2(team, 'block', 1, 0);
    this.last = o;
    if (stuff) f = B.lob(from, { x: -s * (0.9 + r() * 2.2), z: clamp(b.z + g(r) * 0.8, 0.3, 6.2), h: C.BALL }, 0.5 + r() * 0.12);
    else f = B.lob(from, { x: s * (2 + r() * 2.8), z: clamp(b.z + g(r) * 1.2, 0.4, 6.1), h: C.BALL }, 1.05 + r() * 0.25);
    p.act = 'block'; p.actT = 0.3;
    if (this.pair && this.pair.t === team && this.pair.jt >= 0) this.worked(team, 3);
    this.emit('block', { p: p, stuff: stuff, human: bl.hu, x: from.x, z: from.z, h: from.h, perfect: o.perfect });
    if (bl.hu) this.freeze = 0.08;
    this.atkInfo = null; this.launch(f, {});
    return true;
  };

  // ---------- 바닥에 떨어졌을 때 ----------
  P.land = function () {
    var b = B.at(this.f, this.tLand), L = this.last, d = R.landing(b.x, b.z, L.team), why, who = null;
    this.f = { x: b.x, z: b.z, h: C.BALL, vx: this.f.vx * 0.45, vz: this.f.vz * 0.45, vh: Math.min(3.4, Math.abs(this.f.vh - C.G * this.tLand) * 0.42) }; this.bt = 0; // 한 번 튀어요
    this.tLand = 9; this.tNet = -1;
    if (d.win === L.team) {
      why = L.skill === 'serve' ? 'ace' : L.skill === 'block' ? 'block' : L.kind === 'tip' ? 'tip' : L.kind === 'free' ? 'free' : 'kill'; who = L.p;
    } else if (L.skill === 'serve') { why = L.net ? 'serveNet' : 'serveOut'; who = L.p; }
    else if (L.net) { why = 'atkNet'; who = L.p; }
    else if (L.skill === 'atk') { why = 'atkOut'; who = L.p; }
    else if (L.skill === 'block') { why = 'blockOut'; who = L.p; }
    else { // 우리 편에서 놓쳤어요: 바로 앞에 상대가 친 공이 까닭이에요
      var k = this.hist.length - 1; while (k >= 0 && this.hist[k].team === L.team) k--;
      var a = this.hist[k]; why = L.shank && a ? (a.skill === 'serve' ? 'ace' : 'forced') : 'drop'; who = why === 'drop' ? L.p : a.p; this.forcedBy = a;
    }
    this.finish(this.judge({ win: d.win, why: why, who: who, at: { x: b.x, z: b.z, inn: d.inn } }));
  };
  P.makePoint = function (win, why, who, at, review) {
    var L = why === 'forced' || (why === 'ace' && this.last.team !== win) ? this.forcedBy : this.last;
    return { win: win, why: why, who: who, hit: L, at: at, rally: this.rally, score: this.score.slice(), hole: VB.Brain.hole(this, 1 - win, at), review: review || null };
  };
  P.finish = function (c) { // c: 심판이 부른 판정 {win, why, who, at, review}
    var win = c.win; this.score[win]++; this.phase = 'point'; this.pt = 0; this.next = null; this.atkInfo = null;
    this.point = this.makePoint(win, c.why, c.who, c.at, c.review);
    this.log.push({ win: win, why: c.why, touches: this.rally });
    this.bests0 = this.bests.slice(); this.sv0 = this.sv; this.consider(this.point.hit); // 판독으로 판정이 바뀌면 여기로 되돌려요
    for (var i = 0; i < 8; i++) { var p = this.all[i]; p.mood = p.t === win ? 1 : -1; p.wait = 0.15 + 0.1 * p.i; }
    this.sv = R.nextServe(this.sv, win); this.winner = this.drill ? -1 : R.winner(this.score, this.goal);
    this.emit('point', { win: win, why: c.why, point: this.point, over: this.winner >= 0 });
    this.emit('land', { x: c.at.x, z: c.at.z, inn: c.at.inn });
  };
  // 오늘의 멋진 장면 후보
  P.consider = function (L) {
    var pt = this.point, v = 0, k = this.hu[pt.win] ? pt.win : 0, B0 = this.bests; if (!L || (this.human && !this.hu[pt.win])) return;
    if (L.team !== pt.win) return;
    if (L.skill === 'atk') v = 3 + L.q; else if (L.skill === 'block') v = 4 + L.q; else if (L.skill === 'serve') v = 2.5 + L.q; else return;
    if (this.human) v += L.human ? 6 : 0; v += Math.min(3, pt.rally * 0.12); if (this.winnerNow()) v += 1.5;
    if (!B0[k] || v >= B0[k].v) B0[k] = { v: v, why: pt.why, kind: L.kind, skill: L.skill, name: L.p.info.name, no: L.p.info.no, team: L.team, me: !!L.human, rally: pt.rally, last: this.winnerNow(), score: pt.score };
  };
  P.winnerNow = function () { return R.winner(this.score, this.goal) >= 0; };
  P.stepPoint = function (dt) {
    this.bt += dt; var f = this.f;
    if (f && f.h + f.vh * this.bt - 0.5 * C.G * this.bt * this.bt < C.BALL && this.bt > 0.02) { // 통통 튀다가 굴러가요
      var a = B.at(f, this.bt); this.f = { x: a.x, z: a.z, h: C.BALL, vx: f.vx * 0.6, vz: f.vz * 0.6, vh: f.vh > 0.8 ? f.vh * 0.5 : 0 }; this.bt = 0;
      if (Math.abs(this.f.vx) < 0.15 && this.f.vh === 0) { this.f.vx = this.f.vz = 0; }
    }
    if (this.drill) return;
    if (this.pt > this.pointTime() && !this.hold) this.after();
  };

  // ---------- 선수 움직임 ----------
  P.move = function (p, inp, dt) {
    if (p.jt >= 0) { p.jt += dt; if (p.jt > 0.05 && this.lift(p) <= 0) { p.jt = -1; if (!this.headless) this.emit('foot', { p: p }); } }
    if (p.actT > 0) { p.actT -= dt; if (p.actT <= 0) p.act = null; }
    var nx = this.next, hu = this.hu[p.t] && p === this.mes[p.t], run = C.RUN, s = side(p.t);
    if (this.phase === 'point' || this.phase === 'end' || this.phase === 'review' || this.phase === 'rest') { p.vx *= 0.86; p.vz *= 0.86; p.x += p.vx * dt; p.z += p.vz * dt; if (p.mood > 0 && p.jt < 0 && this.pt > p.wait && this.pt < 1.7 && (p.i % 2 === 0)) { p.jt = 0; p.wait += 0.95; } return; }
    this.homeOf(p);
    var on = nx && nx.p === p && !nx.done;
    if (on) {
      p.tx = this.standX(nx.c, nx.skill, nx.team); p.tz = nx.c.z;
      if (nx.skill === 'atk' && !nx.human && this.bt < nx.tc - 0.92) p.tx += s * 1.7;       // 뒤에서 기다렸다가 뛰어 들어가요
      else if (nx.skill === 'atk' && !nx.human) run = 4.3;
      if (!nx.human && p.wait > 0) { p.wait -= dt; p.tx = p.x; p.tz = p.z; }
    } else if (nx && !nx.human && nx.skill !== 'atk' && this.attacker[nx.team] === p) { p.tx += s * 0.4; }
    var vx, vz, dir = 0;
    if (hu && this.phase !== 'serve') dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if (hu) {
      var ideal = p.tx, k = this.sp.assist, blockNow = !on && this.atkInfo && this.atkInfo.team !== p.t && p === this.blocker && this.mine(p.t, 'block');
      if (on) {
        nx.idle = dir ? 0 : nx.idle + dt; if (dir) nx.manual = true;
        if (nx.skill === 'atk' && nx.home === undefined && this.bt < nx.tc - 0.95) ideal += s * 1.5; // 도움닫기 자리
        p.tx = nx.manual && !(this.human.speed === 'slow' && nx.idle > 0.4) ? p.x : nx.from.x + (ideal - nx.from.x) * k;
        if (this.human.speed === 'slow' && nx.idle > 0.4) p.tx = nx.from.x + (ideal - nx.from.x) * k;
      } else if (blockNow) { p.tx = p.x + (p.tx - p.x) * (k > 0.8 ? 1 : k > 0 ? 0.7 : 0); }
      else { p.idle = dir ? 0 : (p.idle || 0) + dt; if (p.idle < 0.6 && this.phase === 'rally') p.tx = p.x; }
      if (dir) { p.tx = p.x + dir; run = C.RUN + 0.3; }
    }
    if (this.phase === 'serve') run = p === this.server ? 5.4 : 3.8;
    if (p.jt >= 0) { vx = p.vx; vz = p.vz * 0.9; if (hu && dir) vx += dir * 5 * dt; vx = clamp(vx, -2.4, 2.4); }
    else {
      var dx = p.tx - p.x, dz = p.tz - p.z, d = Math.sqrt(dx * dx + dz * dz), sp = Math.min(run, d * 9);
      if (p.actT > 0.12 && p.act !== 'block') sp *= 0.25;
      vx = d > 0.01 ? dx / d * sp : 0; vz = d > 0.01 ? dz / d * sp : 0;
      vx = p.vx + (vx - p.vx) * Math.min(1, dt * 14); vz = p.vz + (vz - p.vz) * Math.min(1, dt * 14);
    }
    p.vx = vx; p.vz = vz; p.x += vx * dt; p.z += vz * dt;
    if (p.x * s < 0.42) { p.x = s * 0.42; if (p.vx * s < 0) p.vx = 0; }  // 네트 앞에서 저절로 멈춰요
    p.x = clamp(p.x, -9.4, 9.4); p.z = clamp(p.z, -0.6, 7.1);
    p.run += Math.sqrt(p.vx * p.vx + p.vz * p.vz) * dt;
  };

  // ---------- 지금 모습을 그대로 베끼기(맞대결에서 앞일을 미리 그려 볼 때 써요) ----------
  var SAME = { opt: 1, teams: 1, info: 1, hu: 1, human: 1, sp: 1, drill: 1 };
  P.copy = function () {
    var seen = new Map();
    function cp(v) {
      if (v === null || typeof v !== 'object') return v; var o = seen.get(v), k; if (o) return o;
      if (Array.isArray(v)) { o = []; seen.set(v, o); for (k = 0; k < v.length; k++) o.push(cp(v[k])); return o; }
      o = {}; seen.set(v, o); for (k in v) o[k] = SAME[k] ? v[k] : cp(v[k]); return o;
    }
    var m = Object.create(P), k; seen.set(this, m); for (k in this) if (Object.prototype.hasOwnProperty.call(this, k)) m[k] = k === 'r' || k === 'rr' ? this[k].copy() : k === 'events' || k === 'log' ? [] : SAME[k] ? this[k] : cp(this[k]); return m;
  };

  VB.NOINPUT = { left: false, right: false, jump: false, ballPress: false, ballHeld: false, call: false, pick: 0, aim: 'hard' };
  VB.Match = Match; Match.side = side; VB.clamp = clamp;
})(this.VB = this.VB || {});
