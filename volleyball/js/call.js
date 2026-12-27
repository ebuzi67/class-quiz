/* 심판의 판정, 비디오 판독, 테크니컬 타임. 경기 계산(match.js)에 붙는 규칙이에요. 화면은 show.js가 그려요.
   실제 규칙(국제배구연맹 비디오 판독 규정 2026, V리그)을 본떴어요:
   - 한 세트에 팀마다 두 번 부를 수 있어요. 판정이 바뀌면 횟수가 그대로고, 처음 판정이 맞으면 한 번 줄어요.
   - 앞선 팀이 8점과 16점에 닿으면 테크니컬 타임이에요. 11점 경기는 짧아서 6점에 한 번만 쉬어요(우리 놀이의 규칙).
   맞대결에서도 두 기기가 똑같이 계산해야 해서, 여기서도 Math.random과 Math.sin은 쓰지 않아요. */
(function (VB) {
  'use strict';
  var C = VB.CFG, K = C.CALL, T = C.REST, B = VB.Ball, R = VB.Rules, P = VB.Match.prototype, HIT = { serve: 1, atk: 1, block: 1, over: 1 };

  // 바닥 선의 바깥 끝에서 공까지의 거리(미터). 0보다 크면 나간 공, 0이거나 작으면 선에 닿았거나 안쪽이에요
  R.margin = function (x, z) { return Math.max(Math.abs(x) - C.COURT, z - C.DEPTH, -z) - C.BALL; };
  function got(L) { return L.skill === 'serve' ? 'ace' : L.skill === 'block' ? 'block' : L.kind === 'tip' ? 'tip' : L.kind === 'free' ? 'free' : 'kill'; }

  // 때린 공이 막는 손 바로 위로 지나갔나요? 스쳤으면 touched
  P.fingers = function (L, team, b) {
    var m = this, best = null; if (L.skill !== 'atk' || L.kind === 'free') return;
    this.p[team].forEach(function (p) { if (p.off || p.jt < 0 || Math.abs(p.x) > 1.2 || Math.abs(p.z - b.z) > 0.6) return; var gap = b.h - C.BALL - (1.9 + m.lift(p) + 0.05 * (p.info.높이 - 3)); if (gap > -0.3 && (!best || gap < best.gap)) best = { p: p, gap: gap }; });
    if (best && best.gap < K.HAND) L.graze = { p: best.p, gap: Math.max(best.gap, 0), touched: best.gap < K.GRAZE };
  };

  /* 공이 떨어졌을 때. t는 정말 일어난 일 {win, why, who, at}.
     심판은 거의 늘 맞지만, 아주 아슬아슬한 공은 가끔 잘못 봐요. 돌려주는 것은 심판이 부른 판정이에요. */
  P.judge = function (t) {
    var L = this.last, at = t.at, g = L.graze, out = R.margin(at.x, at.z), r = this.rr, o = null, c;
    if (this.drill || L.net || !HIT[L.skill]) return t;
    if (g && !at.inn && L.skill === 'atk') {              // 막는 손에 맞고 나갔나요?
      if (g.touched) { t.win = L.team; t.why = 'blockOut'; t.who = g.p; }
      if (g.touched || out > K.SEE) o = { type: 'touch', gap: g.gap, yes: g.touched, near: true, wrong: r() < (g.touched ? K.MISS : K.GHOST), alt: g.touched ? { win: 1 - L.team, why: 'atkOut', who: L.p } : { win: L.team, why: 'blockOut', who: g.p } };
    }
    if (!o && Math.abs(out) < K.SEE) {                    // 선 안인가요, 밖인가요?
      c = at.inn ? { win: 1 - L.team, why: L.skill === 'serve' ? 'serveOut' : L.skill === 'block' ? 'blockOut' : 'atkOut', who: L.p } : { win: 1 - R.sideOf(at.x), why: got(L), who: L.p };
      if (c.win !== t.win) o = { type: 'line', out: out, yes: at.inn, near: Math.abs(out) < K.NEAR, alt: c }; if (o) o.wrong = o.near && r() < K.WRONG;
    }
    if (!o) return t;
    c = o.wrong ? o.alt : t; o.truth = { win: t.win, why: t.why, who: t.who }; delete o.alt; // 맞은편 이야기는 여기서만 써요
    o.team = 1 - c.win;                                   // 판독을 부를 수 있는 팀: 점수를 잃은 쪽
    // 컴퓨터 팀은 감독이 스스로 정해요. 사람이 있는 팀은 아이가 정해요
    if (!this.hu[o.team] && this.left[o.team] > 0 && r() < (o.wrong ? K.ASK : o.near ? K.TRY : 0)) o.ask = 1.1 + r() * 0.5;
    return { win: c.win, why: c.why, who: c.who, at: at, review: o };
  };

  // 지금 이 팀이 비디오 판독을 부를 수 있나요?
  P.canCall = function (t) { var o = this.phase === 'point' && this.point && this.point.review; return !!(o && !o.done && o.team === t && this.left[t] > 0); };
  P.stepCall = function (inp) { // 점수가 난 뒤, 판독을 부르는지 봐요
    var o = this.point && this.point.review; if (!o || o.done || this.hold) return false;
    if (this.canCall(o.team) && (this.hu[o.team] ? inp[o.team].call && this.pt > 0.15 : o.ask && this.pt > o.ask)) { o.done = true; this.phase = 'review'; this.rf = 0; for (var i = 0; i < 8; i++) this.all[i].mood = 0; this.emit('review', { team: o.team, kind: o.type }); return true; }
    return false;
  };
  P.pointTime = function () { var o = this.point && this.point.review; return o && !o.done && this.hu[o.team] && this.left[o.team] > 0 ? Math.max(C.POINT_TIME + (o.near ? K.MORE : 0), K.READ * this.sp.time) : C.POINT_TIME; };
  P.stepReview = function () {
    var o = this.point.review; this.rf++;
    if (this.rf === K.SHOW) this.verdict(o);
    if (this.rf >= K.END || (this.headless && this.rf > K.SHOW)) this.after();
  };
  P.verdict = function (o) {
    var i, p, w; o.changed = o.wrong; this.pt = 0;
    if (o.changed) {
      this.score[this.point.win]--; w = o.truth.win; this.score[w]++; this.sv = R.nextServe(this.sv0, w); this.bests = this.bests0;
      this.point = this.makePoint(w, o.truth.why, o.truth.who, this.point.at, o); this.log[this.log.length - 1] = { win: w, why: o.truth.why, touches: this.rally }; this.consider(this.point.hit); this.winner = R.winner(this.score, this.goal);
    } else this.left[o.team]--;
    w = this.point.win; for (i = 0; i < 8; i++) { p = this.all[i]; p.mood = p.t === w ? 1 : -1; p.wait = 0.15 + 0.1 * p.i; }
    this.emit('verdict', { changed: o.changed, team: o.team, kind: o.type, yes: o.yes, left: this.left[o.team], win: w, point: this.point });
  };

  // ---------- 테크니컬 타임 ----------
  // 이 점수까지 이미 쉰 때. 하던 경기를 이어 할 때도 같은 자리에서 두 번 쉬지 않아요
  P.rested = function () { var hi = Math.max(this.score[0], this.score[1]); return T.AT[this.goal].filter(function (n) { return n <= hi; }).length; };
  // 한 점이 다 끝났어요: 경기 끝, 쉬는 때, 다음 서브 가운데 하나로 가요
  P.after = function () {
    var a = this.point && this.point.at, n;
    if (a && a.inn && !this.drill) this.spots[1 - this.point.win].push(this.point.hole.where);
    if (this.winner >= 0) { this.phase = 'end'; this.emit('end', { win: this.winner }); return; }
    n = this.rested(); if (n > this.rests && !this.drill) { this.rests = n; this.picked = [false, false]; if (this.headless) this.plans(); else { this.phase = 'rest'; this.rf = 0; this.rdy = [false, false]; for (var i = 0; i < 8; i++) this.all[i].mood = 0; this.emit('rest', { n: n }); return; } }
    this.toServe(false);
  };
  // ---------- 작전 고르기 ----------
  // 감독님의 생각: 우리가 공을 놓친 자리와 상대가 때린 버릇으로 정해요. 아이가 고르지 않으면 이 작전으로 해요
  P.coach = function (t) {
    var c = { back: 0, front: 0, mid: 0 }, a = this.aim[1 - t]; this.spots[t].forEach(function (w) { c[w]++; });
    var b = c.back + a.deep * 0.5, f = c.front + a.tip * 0.5, w = c.mid + a.hard * 0.5; return b > w && b >= f ? 1 : f > w ? 2 : 3;
  };
  P.pick = function (t, n) { if (!(n >= 1 && n <= 3)) return; if (this.tac[t] !== n || !this.picked[t]) { this.tac[t] = n; this.picked[t] = true; this.emit('pick', { team: t, n: n }); } };
  P.plans = function () { for (var t = 0; t < 2; t++) if (!this.picked[t]) this.tac[t] = this.coach(t); this.tacN = this.headless ? this.tacN : [0, 0]; };
  P.pairOf = function (t) { var c = C.TAC[this.tac[t]], p = this.p[t][1]; return c && c.pair && !this.drill && p !== this.blocker && !p.off ? p : null; };
  // 상대가 때리러 올 때 작전대로 서요
  P.spread = function (p, s, a) {
    var c = C.TAC[this.tac[p.t]]; if (!c || p === this.blocker) return;
    if (p !== this.pair) p.tx = s * c.x[p.i]; else { p.tx = s * 0.6; p.tz = a.z + (a.z > 3.25 ? -c.pair : c.pair); }
  };
  P.worked = function (t, n) { if (this.tac[t] === n) { this.tacN[t]++; this.emit('plan', { team: t, n: n }); } };

  P.stepRest = function (inp) {
    var t, h = 0, y = 0; this.rf++;
    if (this.rf > 40) for (t = 0; t < 2; t++) if (inp[t].call) { if (this.hu[0] || this.hu[1]) this.rdy[t] = true; else this.rdy = [true, true]; }
    if (this.rf < T.TIME - T.BYE) for (t = 0; t < 2; t++) if (inp[t].pick) this.pick(t, inp[t].pick);
    for (t = 0; t < 2; t++) if (this.hu[t]) { h++; if (this.rdy[t]) y++; }
    if (this.rf < T.TIME - T.BYE && (h ? y === h : this.rdy[0])) this.rf = T.TIME - T.BYE; // 모두 준비되면 '파이팅!'을 외치고 나가요
    if (this.rf === T.TIME - T.BYE) { this.plans(); this.emit('bye', {}); }
    if (this.rf >= T.TIME) this.toServe(false);
  };
})(this.VB = this.VB || {});
