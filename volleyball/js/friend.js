/* 친구와 맞대결 화면: 방 만들기와 들어가기, 방 안, 경기, 끝난 뒤 */
(function (VB) {
  'use strict';
  var K = VB.COLOR, V = VB.View, U = VB.UI, H = VB.Hud, W = VB.W, S = VB.Sound, I = VB.Input, R = VB.Room, X = VB.Duel, Sc = VB.Screens, NAVY = K.navy, SOFT = '#5C688C', again = { me: false, you: false };
  function A() { return Sc.A; } function D() { return VB.Store.d; }
  function Lx() { return -V.ox; } function Rx() { return V.w - V.ox; } function Ty() { return -V.oy; } function By() { return V.h - V.oy; }
  function show(c) { return c.slice(0, 3) + ' ' + c.slice(3); }
  // 물음 상자가 떠 있어도 친구 소식은 받아요
  function on(o) { R.on = Object.assign({ start: function (m) { A().go('vs', m); }, bye: function () { again.me = again.you = false; if (A().name === 'end') { A().toast('친구가 방에서 나갔어요'); return; } A().go('duel'); A().tell(['친구가 방에서 나갔어요.', R.role === 'host' ? '방은 그대로 열려 있어요.' : '새 방에서 다시 만나요.']); }, again: function () { again.you = true; go2(); } }, o || {}); }
  function quit(t) { A().ask([t || '방에서 나갈까요?', '친구와 하던 맞대결이 끝나요.'], '나가기', function () { R.leave(); A().go('title'); }); }

  // ---------- 방 ----------
  Sc.duel = {
    enter: function () { this.t = 0; this.pad = this.pad && R.st === 'err'; if (R.st === 'off') { this.pad = false; this.num = ''; } V.banners = null; V.cheer = [0, 0]; H.reset(); again.me = again.you = false; R.playing = false; on({ join: function () { S.play('star'); } }); this.type(); },
    exit: function () { I.type = null; },
    type: function () { var me = this; I.type = this.pad ? function (n) { if (me.pad && R.st !== 'wait' && !A().box) me.key(n); } : null; },
    key: function (n) { if (R.st === 'err') { R.leave(); this.num = n < 0 ? this.num : ''; } if (n < 0) this.num = this.num.slice(0, -1); else if (this.num.length < 6) this.num += n; S.play('click'); if (this.num.length === 6 && n >= 0) R.enter(this.num); },
    tick: function () { V.t += 1 / 60; this.t++; if (this.t % 20 === 0) R.push(); },
    draw: function (g) {
      var d = D(), st = R.st, me = this, y0 = 100, t = Sc.league()[d.team], f, o; V.backdrop(g); Sc.wash(g, 0.62);
      Sc.head(g, '맞대결', R.role && this.room() ? '방 번호 ' + show(R.code) : '두 기기에서 한 명씩 해요');
      if (this.pad && !this.room()) { this.pads(g); return; }
      // 내 팀은 늘 왼쪽
      U.paper(g, 40, y0, 1200, 178); if (VB.Mascot.button(g, 'mas', t, 248, y0 + 6, 50)) VB.Mascot.ask(t); if (U.write(g, 'tname', 308, y0 + 8, 250, 48, t.name, 30, t.color, { align: 'left' })) Sc.askTeam(d.team); U.text(g, '나', 112, y0 + 84, 20, SOFT); if (U.write(g, 'mename', 46, y0 + 96, 134, 48, t.players[0].name, 24, NAVY)) Sc.askMe();
      t.players.forEach(function (p, i) { Sc.fig(g, p, t.color, i ? 'stand' : 'cheer', 216 + i * 98, y0 + 166, 0.6, 1, { joy: !i, open: !i }); });
      if (U.button(g, 'myteam', 56, y0 + 14, 118, 46, '다른 팀', 'white', { size: 20 })) { d.team = (d.team + 1) % 4; VB.Store.save(); S.play('click'); }
      U.text(g, '대', 640, y0 + 92, 34, NAVY, { font: 'title' });
      if (R.friend && (st === 'in' || st === 'lost')) {
        o = X.apart(X.team(X.mine()), X.team(R.friend)); o.pal = true; VB.Mascot.draw(g, o, 790, y0 + 6, 50); U.text(g, o.name, 860, y0 + 32, 30, o.color, { font: 'title', max: 360, align: 'left' }); o.players.forEach(function (p, i) { Sc.fig(g, p, o.color, i ? 'stand' : 'cheer2', 778 + i * 98, y0 + 166, 0.6, -1, { joy: !i, open: !i }); }); U.text(g, '친구', 1170, y0 + 84, 20, SOFT); U.text(g, o.players[0].name, 1168, y0 + 120, 24, NAVY, { font: 'title', max: 116 });
      } else if (this.room()) {
        U.text(g, st === 'wait' ? '방을 여는 중이에요' : '친구에게 이 번호를 알려 줘요', 940, y0 + 36, 25, NAVY, { font: 'title' }); if (st !== 'wait') U.text(g, show(R.code), 940, y0 + 97, 76, K.blue, { font: 'title' }); U.text(g, '친구를 기다리고 있어요' + '...'.slice(0, 1 + Math.floor(this.t / 30) % 3), 940, y0 + 153, 20, SOFT);
      } else ['한 명이 방을 만들어요.', '다른 한 명은 방 번호를 적고 들어와요.', '두 기기 모두 인터넷이 필요해요.'].forEach(function (l, i) { U.text(g, (i + 1) + '. ' + l, 722, y0 + 46 + i * 44, 25, NAVY, { align: 'left', max: 490 }); });
      Sc.skills(g);
      if (this.room()) {
        f = R.role === 'host'; Sc.pace(g, R.cfg.speed, R.cfg.goal, function (sp, gl) { R.setup({ speed: sp, goal: gl }); if (sp) d.speed = sp; if (gl) d.goal = gl; VB.Store.save(); }, !f);
        if (f) { if (U.button(g, 'go', 932, 492, 308, 96, st === 'in' ? '경기 시작!' : st === 'lost' ? '다시 잇는 중' : '친구를 기다려요', 'yellow', { size: 38, off: st !== 'in' })) start(null); } else { U.paper(g, 932, 492, 308, 96); U.text(g, st === 'lost' ? '다시 잇고 있어요' : '곧 시작해요', 1086, 526, 28, NAVY, { font: 'title' }); U.text(g, '방을 만든 친구가 시작해요', 1086, 562, 19, SOFT, { max: 270 }); }
      } else {
        if (st === 'err') { U.paper(g, 40, 492, 676, 96); U.text(g, W.net[R.err] ? W.net[R.err][0] : W.net.network[0], 378, 524, 27, NAVY, { font: 'title', max: 640 }); U.text(g, (W.net[R.err] || W.net.network)[1], 378, 561, 21, SOFT, { max: 640 }); if (U.button(g, 'make', 728, 492, 250, 96, '방 다시 만들기', 'yellow', { size: 30 })) R.make(); if (U.button(g, 'enter', 990, 492, 250, 96, '번호로 들어가기', 'white', { size: 28 })) { R.leave(); this.pad = true; this.num = ''; this.type(); } }
        else { if (U.button(g, 'make', 160, 492, 470, 96, '방 만들기', 'yellow', { size: 38, sub: '방 번호가 나와요', subSize: 21 })) R.make(); if (U.button(g, 'enter', 650, 492, 470, 96, '방에 들어가기', 'yellow', { size: 38, sub: '친구의 방 번호를 적어요', subSize: 21 })) { this.pad = true; this.num = ''; this.type(); S.play('click'); } }
      }
      H.keysFor(g, d.skills, 626); U.text(g, '이름과 마스코트 그림은 친구 화면에도 보여요. 이름은 별명으로 써 주세요.', 640, 700, 20, NAVY, { stroke: '#FFFAF0', sw: 6 });
    },
    room: function () { return R.st === 'in' || R.st === 'lost' || (R.role === 'host' && (R.st === 'open' || R.st === 'wait')); },
    // 방 번호 여섯 자리
    pads: function (g) {
      var st = R.st, e = st === 'err' && (W.net[R.err] || W.net.network), i, me = this; U.paper(g, 250, 96, 780, 500); U.text(g, e ? e[0] : st === 'wait' ? '친구 방에 들어가는 중이에요' : '친구 화면에 나온 번호를 적어요', 640, 134, 31, e ? K.coral : NAVY, { font: 'title', max: 720 }); if (e) U.text(g, e[1], 640, 170, 21, SOFT, { max: 720 });
      for (i = 0; i < 6; i++) { var x = 318 + i * 104 + (i > 2 ? 24 : 0) - 8, cur = i === this.num.length && st !== 'wait'; g.fillStyle = '#fff'; g.strokeStyle = cur ? K.blue : K.ink; g.lineWidth = cur ? 5 : 3; g.beginPath(); if (g.roundRect) g.roundRect(x, 192, 92, 96, 14); else g.rect(x, 192, 92, 96); g.fill(); g.stroke(); if (this.num[i]) U.text(g, this.num[i], x + 46, 242, 60, NAVY, { font: 'title' }); }
      for (i = 0; i < 11; i++) { var n = i === 10 ? -1 : (i + 1) % 10; if (U.button(g, 'n' + n, 292 + (i % 6) * 118, 314 + Math.floor(i / 6) * 92, i === 10 ? 224 : 106, 80, i === 10 ? '지우기' : String(n), 'white', { size: i === 10 ? 26 : 40, off: st === 'wait' })) this.key(n); }
      if (st === 'wait') { if (U.button(g, 'stop', 500, 508, 280, 66, '그만두기', 'white', { size: 26 })) { R.leave(); this.num = ''; } } else if (e && R.err !== 'none') { if (U.button(g, 'retry', 500, 508, 280, 66, '다시 해 보기', 'yellow', { size: 28 })) R.enter(this.num); } else U.text(g, '숫자 여섯 개를 모두 적으면 바로 들어가요', 640, 542, 21, SOFT);
    },
    back: function () { if (R.st === 'in' || R.st === 'lost' || (R.role === 'host' && R.st === 'open')) { quit(); return; } if (this.pad) { R.leave(); this.pad = false; this.type(); return; } R.leave(); A().go('title'); }
  };

  // ---------- 시작: 방장이 정해서 알려요 ----------
  var gen = 0, flip = 0;
  function start(keep) {
    gen = Math.max(gen + 1, 1); flip = 1 - flip; var m = { t: 'start', g: gen + '.' + Math.floor(Math.random() * 1e6), seed: 1 + Math.floor(Math.random() * 1e9), serve: flip, c: { goal: R.cfg.goal, speed: R.cfg.speed }, P: [X.mine(), R.friend], keep: keep || null }; R.send(m); A().go('vs', m);
  }
  function go2() { if (again.me && again.you && R.role === 'host' && R.st === 'in') start(null); }
  function plain(n, max) { return n >= 0 && n <= max && n === Math.floor(n); }
  function keepOk(k, goal) { return k && Array.isArray(k.score) && k.score.length === 2 && plain(k.score[0], 199) && plain(k.score[1], 199) && VB.Rules.winner(k.score, goal) < 0 && k.sv && plain(k.sv.team, 1) && Array.isArray(k.sv.idx) && plain(k.sv.idx[0], 3) && plain(k.sv.idx[1], 3) ? Object.assign({}, k, { left: Array.isArray(k.left) && k.left.length === 2 && k.left.every(function (n) { return plain(n, 2); }) ? k.left : null, tac: Array.isArray(k.tac) && k.tac.length === 2 && k.tac.every(function (n) { return plain(n, 3); }) ? k.tac : null }) : null; }

  // 들어온 아이의 화면은 거울처럼 뒤집혀 있어서, 왼쪽과 오른쪽 단추도 함께 뒤집어야 보이는 쪽으로 움직여요
  function turned() { var i = I.read(), l = i.left; i.left = i.right; i.right = l; return i; }

  // ---------- 경기 ----------
  Sc.vs = {
    enter: function (m) {
      var me = this, my = R.role === 'host' ? 0 : 1, P = (Array.isArray(m.P) ? m.P : []).map(X.clean), goal = VB.Rules.goal(m.c && m.c.goal), speed = m.c && VB.CFG.SPEED[m.c.speed] ? m.c.speed : 'slow'; if (!P[0] || !P[1]) { A().go('duel'); return; }
      var T = P.map(X.team), G; T[1 - my] = X.apart(T[my], T[1 - my]); T[my].mas = true; T[1 - my].pal = true; again.me = again.you = false; this.my = my; this.pause = false; this.they = false; this.asked = 0; V.flip = my === 1; H.reset();
      this.d = new X({ teams: T, hu: [P[0].sk, P[1].sk], my: my, seed: plain(m.seed, 2e9) ? m.seed : 1, serve: m.serve ? 1 : 0, goal: goal, speed: speed, gen: m.g, keep: keepOk(m.keep, goal), send: R.send });
      // 그리기와 소리는 혼자 하는 경기와 같은 것을 써요
      G = this.g = Object.create(VB.Game.prototype); G.o = { teams: T }; G.m = this.d.m; G.t = 0; G.mp = -1; G.cheer = my; G.say = null; G.tac = null; G.rep = null; G.tape = new VB.Tape(); G.ended = true;
      V.banners = [T[my], T[1 - my]].map(function (t, i) { return { color: t.color, text: t.name + (i ? ' 파이팅' : ' 힘내라') }; });
      R.playing = true; R.keep = this.d.keep; R.note(this.d.keep); this.kept = this.d.keep; I.clear();
      on({ frame: function (f) { me.d.hear(f); }, pause: function (v) { me.they = v; if (v) S.play('click'); }, lost: function () { I.clear(); }, back: function () { start(me.d.keep); A().toast('다시 이어졌어요!'); }, sync: function () { if (R.role === 'host') start(me.d.keep); } });
    },
    tick: function () {
      var d = this.d, G = this.g, me = this; if (!d) return; G.t++; var stop = this.pause || this.they || R.st !== 'in'; I.enabled = !stop; if (stop) { H.update(null, 1 / 60); return; }
      if (d.bad) { if (!this.asked) { this.asked = 1; if (R.role === 'host') start(d.keep); else R.send({ t: 'sync' }); } return; }
      d.tick(V.flip ? turned : I.read); G.m = d.m; H.update(d.m, 1 / 60);
      d.takeEvents().forEach(function (q) { me.event(q.e, q.m); }); if (d.keep !== this.kept) { this.kept = d.keep; R.keep = d.keep; R.note(d.keep); }
      if (d.over) this.done();
    },
    event: function (e, m) {
      var G = this.g; H.event(m, e, { drill: false }); if (e.type === 'serve') G.say = null; if (e.type === 'point') { G.say = W.why(m, e.point); G.sayPt = e.point; } if (e.type === 'verdict') { G.say = W.why(m, e.point); G.sayPt = e.point; } if (e.type === 'rest') G.tips = W.coachTips(m, this.my); if (e.type === 'plan') VB.Show.worked(m, e, this.my); if (e.type === 'ready') { G.say = null; G.mp = [0, 1].filter(function (t) { return VB.Rules.matchPoint(m.score, t, m.goal); })[0]; if (G.mp === undefined) G.mp = -1; }
    },
    done: function () { // 끝 화면은 내 팀이 왼쪽인 것처럼 바꿔서 보여요
      var c = this.d.c, my = this.my, b = c.bests[my], w = c.winner === my ? 0 : 1, T = c.teams, one = function (a) { return [a[my], a[1 - my]]; }; R.playing = false; R.keep = null; R.note(); S.play(w ? 'cheer' : 'win'); if (!w) { D().wins++; VB.Store.save(); } this.d = null;
      A().go('end', { duel: true, w: w, G: { m: { human: true, teams: one(T), score: one(c.score), stat: c.stats[my], best: b && Object.assign({}, b, { team: 0, score: one(b.score) }) } } }); on(); H.confetti(T[c.winner].color, 60);
    },
    draw: function (g) {
      var G = this.g, d = this.d, m, me = this; if (!d) return; m = G.m; G.draw(g); var go = m.phase === 'rest' && G.rest(g, m.rdy[this.my]), sk = m.hu[this.my].skills, n = m.next, mine = n && n.human && n.team === m.my, by = Math.min(By() - 14, 760), sv = m.phase === 'serve' && m.sv.team === m.my && m.mine(m.my, 'serve');
      if (U.round(g, 'pause', Rx() - 50, Ty() + 50, 32, 'pause')) this.stop(true);
      if (G.busy()) { I.pads = []; if (go) { S.play('click'); I.call(); } this.walls(g, d); return; }
      H.steps(g, m); H.controls(g, m, { move: true, jump: sk.atk || sk.block, ball: Object.keys(sk).length > (sk.block ? 1 : 0), aim: sk.atk, ballText: sv ? '서브' : mine ? { rec: '받기', dig: '받기', set: '올리기', atk: '때리기', over: '넘기기' }[n.skill] : '공', jumpOff: m.last && m.last.skill === 'serve' && m.last.team !== m.my && m.phase === 'rally' });
      if (sv && m.power < 0) U.note(g, 640, 590, [W.keys.serve[I.touch ? 1 : 0]], 26); else if (!I.touch && m.score[0] + m.score[1] < 1 && m.phase !== 'point') H.keysFor(g, sk, by - 48);
      VB.Show.hint(g, m, by, sv && m.power < 0);
      if (m.phase === 'point' && G.say) { Sc.play.say(g, G.say, 640, by - 96, 560); if (VB.Show.ask(g, m, by)) I.call(); }
      this.walls(g, d);
    },
    walls: function (g, d) {
      if (R.st === 'lost' || R.st === 'wait') this.wall(g, '친구와 끊겼어요', '다시 잇고 있어요. 잠깐만 기다려요' + '...'.slice(0, 1 + Math.floor(Date.now() / 500) % 3), false);
      else if (this.pause) this.wall(g, '잠깐 멈췄어요', '친구 화면도 함께 멈춰 있어요.', true);
      else if (this.they) this.wall(g, '친구가 잠깐 멈췄어요', '친구가 계속하기를 누르면 이어져요.', false);
      else if (d.wait > 0.7) U.note(g, 640, 250, ['친구를 기다리고 있어요'], 27); else if (d.rtt > 420) U.text(g, '인터넷이 느려요', Lx() + 24, Ty() + 34, 21, NAVY, { align: 'left', stroke: '#FFFAF0', sw: 6 });
    },
    stop: function (v) { if (!this.d || this.pause === v) return; this.pause = v; I.clear(); R.send({ t: 'pause', on: v }); S.play('click'); },
    wall: function (g, a, b, mine) {
      Sc.wash(g, 0.55); U.hits.length = 0; U.paper(g, 370, 180, 540, mine ? 350 : 280); U.text(g, a, 640, 232, 38, NAVY, { font: 'title' }); U.text(g, b, 640, 284, 23, SOFT, { max: 490 });
      if (mine) { if (U.button(g, 'resume', 450, 322, 380, 74, '계속하기', 'yellow', { size: 32 })) this.stop(false); if (U.button(g, 'snd', 450, 412, 184, 64, D().sound ? '소리 끄기' : '소리 켜기', 'white', { size: 25 })) A().toggleSound(); if (U.button(g, 'quit', 646, 412, 184, 64, '나가기', 'white', { size: 25 })) quit(); }
      else if (U.button(g, 'quit', 520, 344, 240, 66, '나가기', 'white', { size: 26 })) quit();
    },
    back: function () { this.stop(!this.pause); }, hide: function () { this.stop(true); }, exit: function () { I.enabled = false; I.pads = []; }
  };

  // ---------- 끝난 뒤 ----------
  Sc.duelEnd = function (g, y) {
    if (U.button(g, 'again', 440, y, 400, 84, again.me ? '친구를 기다려요' : '한 판 더!', 'yellow', { size: 34, off: again.me || R.st !== 'in', sub: again.you && !again.me ? '친구가 기다리고 있어요' : null, subSize: 20 })) { again.me = true; R.send({ t: 'again' }); S.play('click'); go2(); }
    if (U.button(g, 'home', 60, y + 8, 250, 68, '나가기', 'white', { size: 27 })) quit(); if (U.button(g, 'room', 970, y + 8, 250, 68, '방으로', 'white', { size: 27, sub: '팀 바꾸기', subSize: 17 })) A().go('duel');
  };
  Sc.duelQuit = function () { quit(); };
  // 새로 고침했거나 앱이 다시 열렸을 때: 하던 맞대결로 돌아갈까요?
  Sc.duelBack = function () {
    var o = R.memo(); if (!o) return false; var k = o.keep && o.keep.score, my = o.role === 'host' ? 0 : 1;
    A().ask(['하던 맞대결로 돌아갈까요?', k ? '내 점수 ' + k[my] + ', 친구 점수 ' + k[1 - my] + '에서 멈췄어요.' : '친구가 기다리고 있을 수 있어요.'], '돌아가기', function () {
      A().go('duel'); if (o.role === 'host') { R.make({ code: o.code, who: o.who, cfg: o.cfg }); var k = keepOk(o.keep, o.cfg.goal); R.keep = o.keep; on({ join: function () { }, back: function () { start(k); } }); } else R.enter(o.code, true);
    }); return true;
  };
  VB.Friend = { start: start };
})(this.VB = this.VB || {});
