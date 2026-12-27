/* 화면들: 시작, 직접 뛰기 고르기, 경기, 팀과 선수, 연습, 수첩, 경기 끝 */
(function (VB) {
  'use strict';
  var K = VB.COLOR, V = VB.View, U = VB.UI, H = VB.Hud, W = VB.W, S = VB.Sound, I = VB.Input, P = VB.Puppet, A, Sc = {}, NAVY = K.navy, SOFT = '#5C688C';
  function D() { return VB.Store.d; }
  function L() { return -V.ox; } function R() { return V.w - V.ox; } function T() { return -V.oy; } function B() { return V.h - V.oy; }
  function fig(g, info, color, pose, x, y, s, face, o) { o = o || {}; P.draw(g, { x: x, y: y, s: s, face: face || 1, a: VB.Pose.A[pose], info: info, color: color, joy: o.joy, fist: !!VB.Pose.FIST[pose], open: o.open }); }
  function meInfo() { var m = D().me; return { name: m.name || VB.NICKS[m.nick], no: m.no, look: m.look, left: m.left, dye: m.dye }; }
  function withMe(t) { var o = VB.Teams.join(t, meInfo()); o.mas = true; return o; } // 내가 들어간 팀. mas: 내가 고른 마스코트가 나오는 팀
  // ---------- 내가 지은 이름 ----------
  // 첫 팀은 팀을 다시 뽑아도 남아서 'a', 다른 팀은 팀 번호로 적어 둬요
  function nkey(l, k) { return k ? String(l * 10 + k) : 'a'; }
  function named(l, k, t) { var n = D().names[nkey(l, k)], o = {}, q; t = t || VB.Teams.league(l)[k]; if (!n) return t; for (q in t) o[q] = t[q]; o.name = n.t || t.name; o.players = t.players.map(function (p, i) { return n.p[i] ? Object.assign({}, p, { name: n.p[i] }) : p; }); return o; }
  function setName(k, i, v) { var d = D(), key = nkey(d.league, k), n = d.names[key] || (d.names[key] = { t: '', p: ['', '', '', ''] }); if (i < 0) n.t = v; else n.p[i] = v; if (!n.t && !n.p.join('')) delete d.names[key]; changed(); }
  function changed() { ver++; VB.Store.save(); S.play('star'); }
  var ver = 0, HINT = '이 기기에만 저장돼요. 친구와 맞대결할 때는 친구 화면에도 보여요. 진짜 이름 대신 별명을 써 주세요.';
  function askMe() { VB.Names.ask({ title: '내 선수 이름', hint: HINT, value: D().me.name, base: VB.NICKS[D().me.nick], max: VB.Names.MAX.player, reset: '별명으로', done: function (v) { D().me.name = v; changed(); } }); }
  function askTeam(k) { var t = VB.Teams.league(D().league)[k], n = D().names[nkey(D().league, k)]; VB.Names.ask({ title: '팀 이름', hint: HINT, value: n ? n.t : '', base: t.name, max: VB.Names.MAX.team, reset: '원래 이름으로', done: function (v) { setName(k, -1, v); } }); }
  function askPlayer(k, i) { if (k === D().team && i === 0) { askMe(); return; } var t = VB.Teams.league(D().league)[k], n = D().names[nkey(D().league, k)]; VB.Names.ask({ title: t.players[i].no + '번 선수 이름', hint: HINT, value: n ? n.p[i] : '', base: t.players[i].name, max: VB.Names.MAX.player, reset: '원래 이름으로', done: function (v) { setName(k, i, v); } }); }
  // 오늘의 네 팀. raw는 지은 이름까지, league는 내 팀에 내 선수까지 넣은 것이에요
  function raw() { var d = D(), c = Sc._l; if (!c || c.seed !== d.league || c.d !== d || c.v !== ver) c = Sc._l = { seed: d.league, d: d, v: ver, t: VB.Teams.league(d.league).map(function (t, k) { return named(d.league, k, t); }) }; return c.t; }
  function league() { var d = D(), m = d.me, t = raw(), id = [ver, d.league, d.team, m.name, m.nick, m.no, m.look, m.left, m.dye].join('|'), c = Sc._m; if (!c || c.id !== id || c.raw !== t) c = Sc._m = { id: id, raw: t, t: t.map(function (o, k) { return k === d.team ? withMe(o) : o; }) }; return c.t; }
  // 몇 점 경기인지 고르는 단추 한 쌍
  function goals(g, x, y, w, h, cur, o) { o = o || {}; var r = 0; VB.CFG.GOALS.forEach(function (n, i) { if (U.button(g, 'g' + n, x + i * (w + 8), y, w, h, W.goal[n] + (o.word || ''), cur === n ? 'blue' : 'white', { sub: o.sub ? W.goalSub[n] : null, size: o.size || 24, subSize: o.subSize, off: o.lock && cur !== n })) { r = n; S.play('click'); } }); return r; }
  // 내가 할 기술 고르기
  function skills(g) {
    var d = D();
    U.paper(g, 40, 296, 1200, 176); U.text(g, '내가 할 기술', 66, 326, 27, NAVY, { font: 'title', align: 'left' }); U.text(g, '나머지는 친구들이 해 줘요', 236, 328, 21, SOFT, { align: 'left' });
    VB.SKILLS.forEach(function (s, i) { var on = !!d.skills[s], x = 62 + i * 193; if (U.button(g, 'sk_' + s, x, 352, 184, 102, W.skill[s], on ? 'blue' : 'white', { sub: d.stars[s] ? '별 ' + d.stars[s] + '개' : W.short[s], size: 27, subSize: 17 })) { if (on) delete d.skills[s]; else d.skills[s] = 1; if (!Object.keys(d.skills).length) d.skills[s] = 1; S.play('click'); VB.Store.save(); } if (on) { g.save(); g.fillStyle = K.yellow; g.strokeStyle = K.ink; g.lineWidth = 2; g.beginPath(); g.arc(x + 170, 360, 14, 0, 6.3); g.fill(); g.stroke(); U.icon(g, 'check', x + 170, 360, 7.5, NAVY); g.restore(); } });
    if (U.button(g, 'all', 1004, 304, 220, 42, Object.keys(d.skills).length === 6 ? '때리기만 하기' : '모두 내가 하기', 'white', { size: 21 })) { var all = Object.keys(d.skills).length === 6; d.skills = {}; if (all) d.skills.atk = 1; else VB.SKILLS.forEach(function (s) { d.skills[s] = 1; }); S.play('click'); VB.Store.save(); }
  }
  // 빠르기와 몇 점 경기. lock이면 보여 주기만 해요
  function pace(g, speed, goal, set, lock) {
    VB.CFG.SPEEDS.forEach(function (s, i) { if (U.button(g, 'sp_' + s, 40 + i * 184, 492, 176, 96, W.speed[s], speed === s ? 'blue' : 'white', { sub: W.speedSub[s], size: 29, subSize: 18, off: lock && speed !== s }) && !lock) { S.play('click'); set(s, 0); } });
    var gl = goals(g, 608, 492, 148, 96, goal, { sub: true, size: 32, subSize: 18, lock: lock }); if (gl && !lock) set(null, gl);
  }
  function wash(g, a) { g.fillStyle = 'rgba(244,236,218,' + a + ')'; g.fillRect(L() - 2, T() - 2, V.w + 4, V.h + 4); }
  function head(g, title, sub) { U.text(g, title, 96, 52, 42, NAVY, { font: 'title', align: 'left', stroke: '#FFFAF0', sw: 10 }); if (sub) U.text(g, sub, 1244, 54, 23, NAVY, { align: 'right', stroke: '#FFFAF0', sw: 6 }); if (U.round(g, 'back', 48, 50, 32, 'back')) A.back(); }

  // ---------- 1. 시작 ----------
  Sc.title = {
    enter: function () { V.banners = null; H.reset(); this.t = 0; this.info = league()[D().team]; this.opp = league()[(D().team + 2) % 4]; },
    tick: function () { this.t += 1 / 60; V.t += 1 / 60; V.cheer[0] = V.cheer[1] = 0.55; },
    draw: function (g) {
      var t = this.t, me = this.info, o = this.opp, bob = Math.sin(t * 1.6) * 0.05, self = this; V.backdrop(g);
      g.save(); g.translate(730, 640); g.scale(1.72, 1.72); g.translate(-640, -600);
      var A1 = VB.Pose.A.windup.slice(), sw = Math.sin(t * 1.6) * 7; A1[me.players[0].left ? 2 : 4] += sw; A1[6] += sw; A1[8] -= sw;
      if (me.players[0].left) { var q = A1.slice(2, 4); A1[2] = A1[4]; A1[3] = A1[5]; A1[4] = q[0]; A1[5] = q[1]; }
      V.scene(g, { phase: 'rally', ball: { x: -0.92, z: 2.2, h: 2.6 + bob, rot: t * 0.8 }, pl: [
        { x: -1.75, z: 2.2, l: 0.62 + bob, a: A1, face: 1, info: me.players[0], color: me.color, open: true },
        { x: 0.75, z: 3.6, l: 0.55 - bob, a: VB.Pose.A.block, face: -1, info: o.players[2], color: o.color, open: true },
        { x: 1.35, z: 1.5, l: 0.42 + bob * 0.7, a: VB.Pose.A.block, face: -1, info: o.players[0], color: o.color, open: true }] });
      g.restore();
      U.text(g, W.title[0], 56, 112, 112, K.blue, { font: 'title', align: 'left', stroke: '#FFFAF0', sw: 26 }); U.text(g, W.title[1], 56, 226, 112, NAVY, { font: 'title', align: 'left', stroke: '#FFFAF0', sw: 26 });
      var y = Math.max(552, Math.min(B() - 168, 640)), mini = [['play', 40, '직접 뛰기', '내가 경기해요', 'yellow'], ['duel', 344, '맞대결', '친구와 겨뤄요', 'yellow'], ['watch', 648, '경기 구경', '팀끼리 겨뤄요', 'white'], ['practice', 952, '기술 연습', '하나씩 배워요', 'white']];
      mini.forEach(function (b, i) {
        if (U.button(g, b[0], b[1], y, 288, 132, b[2], b[4], { sub: b[3], size: 36, subSize: 21, left: 100, draw: function (g, x, yy) { var c = me.color; if (i === 0) fig(g, me.players[0], c, 'spike', x + 62, yy + 118, 0.6, 1, { open: true }); if (i === 1) { fig(g, me.players[0], c, 'ready', x + 40, yy + 118, 0.55, 1, { open: true }); fig(g, o.players[0], o.color, 'ready', x + 90, yy + 118, 0.55, -1, { open: true }); } if (i === 2) { fig(g, o.players[1], o.color, 'cheer', x + 42, yy + 118, 0.55, 1, { joy: true, open: true }); fig(g, league()[1].players[2], league()[1].color, 'cheer2', x + 86, yy + 118, 0.55, -1, { joy: true, open: true }); } if (i === 3) { fig(g, me.players[3], c, 'bump', x + 46, yy + 118, 0.62); V.drawBall(g, x + 98, yy + 40, 11, 0.4); } } })) A.go({ play: 'setup', duel: 'duel', watch: 'teams', practice: 'practice' }[b[0]]);
      });
      if (U.round(g, 'book', R() - 58, T() + 50, 34, 'book', '수첩')) A.go('book');
      if (U.round(g, 'sound', R() - 152, T() + 50, 34, D().sound ? 'sound' : 'mute', D().sound ? '소리 켜짐' : '소리 꺼짐')) A.toggleSound();
      if (U.round(g, 'reset', R() - 258, T() + 50, 34, 'again', '처음부터 다시', { color: K.coral })) A.ask(['처음부터 다시 할까요?', '별, 수첩, 내 선수, 지은 이름, 고른 마스코트가 모두 지워져요.'], '모두 지우기', function () { VB.Store.reset(); P.clear(); A.go('title'); });
      if (VB.Install.show() && U.button(g, 'install', R() - 292, T() + 116, 270, 62, '앱으로 설치하기', 'white', { size: 27, left: 50, draw: function (g, x, y) { U.icon(g, 'down', x + 36, y + 30, 11, K.blue); } })) VB.Install.press();
      if (!VB.Store.ok && !D().seen.nosave) { A.tell(['이 기기에서는 저장이 안 돼요.', '놀이는 그대로 할 수 있어요.']); D().seen.nosave = 1; }
    }, back: function () { }
  };

  // ---------- 2. 직접 뛰기: 고르기 ----------
  Sc.setup = {
    enter: function (p) { this.opp = p && p.opp != null ? p.opp : (D().team + 1 + D().played % 3) % 4; if (this.opp === D().team) this.opp = (this.opp + 1) % 4; V.banners = null; V.cheer = [0, 0]; if (p && p.skill) D().skills[p.skill] = 1; this.warn = 0; },
    tick: function () { V.t += 1 / 60; },
    draw: function (g) {
      var d = D(), t = league()[d.team], o = league()[this.opp], me = this; V.backdrop(g); wash(g, 0.62); head(g, '직접 뛰기'); var y0 = 100;
      // 두 팀
      U.paper(g, 40, y0, 1200, 178); if (VB.Mascot.button(g, 'mas', t, 248, y0 + 6, 50)) VB.Mascot.ask(t); if (U.write(g, 'tname', 308, y0 + 8, 250, 48, t.name, 30, t.color, { align: 'left' })) askTeam(d.team); VB.Mascot.draw(g, o, 790, y0 + 6, 50); if (U.write(g, 'oname', 850, y0 + 8, 250, 48, o.name, 30, o.color, { align: 'left' })) askTeam(this.opp); U.text(g, '대', 640, y0 + 92, 34, NAVY, { font: 'title' });
      t.players.forEach(function (p, i) { fig(g, p, t.color, i ? 'stand' : 'cheer', 216 + i * 98, y0 + 166, 0.6, 1, { joy: !i, open: !i }); }); U.text(g, '나', 112, y0 + 84, 20, SOFT); if (U.write(g, 'mename', 46, y0 + 96, 134, 48, t.players[0].name, 24, NAVY)) askMe(); o.players.forEach(function (p, i) { fig(g, p, o.color, 'stand', 778 + i * 98, y0 + 166, 0.6, -1); });
      if (U.button(g, 'opp', 1106, y0 + 14, 118, 46, '다른 팀', 'white', { size: 20 })) { do { this.opp = (this.opp + 1) % 4; } while (this.opp === d.team); S.play('click'); }
      if (U.button(g, 'myteam', 56, y0 + 14, 118, 46, '우리 팀', 'white', { size: 20 })) A.go('teams');
      skills(g);
      pace(g, d.speed, d.goal, function (sp, gl) { if (sp) d.speed = sp; if (gl) d.goal = gl; VB.Store.save(); });
      if (U.button(g, 'go', 932, 492, 308, 96, '경기 시작!', 'yellow', { size: 40 })) A.go('play', { opp: this.opp });
      H.keysFor(g, d.skills, 626);
    }, back: function () { A.go('title'); }
  };
  H.keysFor = function (g, sk, y) {
    var t = I.touch, l = [[t ? '◀ ▶' : '← →', '움직이기']]; if (sk.atk || sk.block) l.push([t ? '점프' : '↑', '점프']); l.push([t ? '공' : '스페이스', sk.atk ? '때리기, 받기' : '공 치기']); if (sk.atk && !t) l.push(['→ + 스페이스', '깊게'], ['↓ + 스페이스', '살짝']); if (sk.atk && t) l.push(['깊게', '뒤쪽으로'], ['살짝', '앞쪽으로']); H.keys(g, l, y);
  };

  // ---------- 3. 경기: 직접 뛰기와 구경하기 ----------
  Sc.play = {
    enter: function (p) {
      var d = D(), lg = league(), me = this, hum = !p.watch, a, b, o = { goal: this.goal = VB.Rules.goal(p.goal || (p.tour && d.tour ? d.tour.goal : d.goal)), onEnd: function (G, w) { me.done(G, w); } }; this.p = p; this.wait = 0; this.pause = false; d.seen.keys = d.seen.keys || 0;
      if (hum) { a = p.mine != null ? p.mine : d.team; b = p.opp; o.teams = [withMe(raw()[a]), raw()[b]]; o.human = { skills: p.skills || Object.assign({}, d.skills), speed: p.speed || d.speed }; o.book = d.book; }
      else { a = p.a; b = p.b; o.teams = [lg[a], lg[b]]; o.cheer = p.cheer || 0; o.onLearn = function (t) { me.note(t, null); }; }
      this.a = a; this.b = b; o.score = p.score; o.sv = p.sv; o.left = p.left; o.tac = p.tac; o.seed = Math.floor(Math.random() * 1e9); o.serve = Math.random() < 0.5 ? 0 : 1;
      o.onServe = function (G) { if (!G) return; me.keep(G); }; if (!hum) o.onPoint = function (G, e) { if (e.point.hit && e.point.hit.skill === 'atk') me.note(G.m.teams[e.point.hit.team], e.point.hit.p.i); };
      this.g = new VB.Game(o); I.clear();
    },
    keep: function (G) { var m = G.m; D().cur = { l: D().league, a: this.a, b: this.b, watch: !!this.p.watch, goal: m.goal, score: m.score.slice(), sv: { team: m.sv.team, idx: m.sv.idx.slice() }, left: m.left.slice(), tac: m.tac.slice(), skills: m.human ? m.human.skills : null, speed: m.human ? m.human.speed : null, tour: this.p.tour, cheer: G.cheer }; VB.Store.save(); },
    // 구경한 선수의 버릇을 수첩에 적어요
    note: function (t, i) { var bk = D().book, b = bk[t.seed] || (bk[t.seed] = { n: t.name, l: D().league, k: league().indexOf(t), p: {} }); if (i == null) return; if (!b.p[i]) { b.p[i] = 1; var ks = Object.keys(bk); if (ks.length > 24) delete bk[ks[0]]; VB.Store.save(); } },
    tick: function () { I.enabled = !this.pause && !!this.g.m.human && !this.g.rep; if (!this.pause) this.g.tick(); },
    draw: function (g) {
      var G = this.g, m = G.m, d = D(), hum = !!m.human, me = this; G.draw(g); var by = Math.min(B() - 14, 760), go = m.phase === 'rest' && G.rest(g);
      if (U.round(g, 'pause', R() - 50, T() + 50, 32, 'pause')) { this.pause = true; S.play('click'); }
      if (G.busy()) { I.pads = []; if (go) { S.play('click'); if (hum) I.call(); else G.skip = true; } if (this.pause) this.menu(g); return; }
      if (hum) {
        H.steps(g, m); var n = m.next, mine = n && n.human, sk = m.human.skills;
        H.controls(g, m, { move: true, jump: sk.atk || sk.block, ball: Object.keys(sk).length > (sk.block ? 1 : 0), aim: sk.atk, ballText: m.phase === 'serve' && m.mine(m.sv.team, 'serve') ? '서브' : mine ? { rec: '받기', dig: '받기', set: '올리기', atk: '때리기', over: '넘기기' }[n.skill] : '공', jumpOff: m.last && m.last.skill === 'serve' && m.last.team === 1 && m.phase === 'rally' });
        if (m.phase === 'serve' && m.mine(m.sv.team, 'serve') && m.power < 0) U.note(g, 640, 590, [W.keys.serve[I.touch ? 1 : 0]], 26); 
        else if (!I.touch && d.played < 1 && m.phase !== 'point') H.keysFor(g, sk, by - 48);
        VB.Show.hint(g, m, by, m.phase === 'serve' && m.mine(m.sv.team, 'serve') && m.power < 0);
        if (m.phase === 'point' && G.say) { this.say(g, G.say, 640, by - 96, 560); if (VB.Show.ask(g, m, by)) I.call(); }
      } else {
        if (U.button(g, 'fast', R() - 206, T() + 22, 108, 56, G.fast ? '2배속' : '1배속', G.fast ? 'blue' : 'white', { size: 24 })) { G.fast = !G.fast; S.play('click'); }
        if (G.rep || G.canReplay()) { if (U.button(g, 'rep', L() + 22, T() + 20, 226, 62, G.rep ? '그만 보기' : '느리게 다시 보기', 'yellow', { size: 25 })) { if (G.rep) G.stopReplay(); else G.replay(); S.play('click'); } }
        else { U.text(g, m.teams[G.cheer].name + ' 응원 중', L() + 30, T() + 50, 22, NAVY, { align: 'left', stroke: '#FFFAF0', sw: 6, max: 320 }); }
        var hit = G.sayPt && G.sayPt.hit ? G.sayPt.hit.skill : 'atk', ps = { serve: 'serve', atk: 'atk', block: 'block', rec: 'rec', dig: 'dig', set: 'set', over: 'set' }[hit] || 'atk';
        if (G.say && (m.phase === 'point' || G.rep)) this.say(g, G.say, 640, by - 100, 640);
        else if (G.tac && G.t - G.tac.t < 190) { var c = m.teams[G.tac.team].color, w = U.width(g, G.tac.s, 25) + 92; U.paper(g, 640 - w / 2, by - 66, w, 56); VB.Mascot.draw(g, m.teams[G.tac.team], 640 - w / 2 + 14, by - 62, 46); U.text(g, G.tac.s, 640 + 24, by - 38, 25, V.mix(c, NAVY, 0.45)); }
        if (U.button(g, 'todrill', L() + 20, by - 92, 206, 84, W.skill[ps], 'white', { sub: '연습하러 가기', size: 26, subSize: 20 })) { A.go('drill', { skill: ps, back: { a: this.a, b: this.b, watch: true, goal: m.goal, cheer: G.cheer, score: m.score.slice(), sv: { team: m.sv.team, idx: m.sv.idx.slice() }, left: m.left.slice(), tac: m.tac.slice(), tour: this.p.tour } }); return; }
        if (m.winner < 0 && U.button(g, 'jumpin', R() - 226, by - 92, 206, 84, '여기서부터', 'yellow', { sub: '내가 뛰기', size: 26, subSize: 24 })) { this.join(); return; }
      }
      if (this.pause) this.menu(g);
    },
    say: function (g, s, x, y, w) { U.paper(g, x - w / 2, y, w, 92); U.text(g, s[0], x, y + (s[1] ? 33 : 47), 31, NAVY, { font: 'title', max: w - 50 }); if (s[1]) U.text(g, s[1], x, y + 66, 23, SOFT, { max: w - 50 }); },
    // 구경하던 경기에 그대로 들어가요. 오른쪽 팀이면 자리를 바꿔 왼쪽에서 뛰어요
    join: function () { var G = this.g, m = G.m, c = G.cheer, sw = c === 1, sc = m.score, sv = m.sv; A.go('play', { mine: c ? this.b : this.a, opp: c ? this.a : this.b, goal: m.goal, score: sw ? [sc[1], sc[0]] : sc.slice(), left: sw ? [m.left[1], m.left[0]] : m.left.slice(), tac: sw ? [m.tac[1], m.tac[0]] : m.tac.slice(), sv: sw ? { team: 1 - sv.team, idx: [sv.idx[1], sv.idx[0]] } : { team: sv.team, idx: sv.idx.slice() }, tour: this.p.tour, joined: true }); A.toast(sw ? '자리를 바꿔 왼쪽에서 뛰어요!' : '이제 내가 뛰어요!'); },
    menu: function (g) {
      wash(g, 0.55); U.hits.length = 0; U.paper(g, 400, 150, 480, 430); U.text(g, '잠깐 멈췄어요', 640, 200, 38, NAVY, { font: 'title' }); var me = this;
      if (U.button(g, 'resume', 450, 238, 380, 72, '계속하기', 'yellow', { size: 32 })) { this.pause = false; I.clear(); }
      if (U.button(g, 'restart', 450, 322, 380, 60, '이 판 다시', 'white', { size: 27 })) { var p = this.p; A.go('play', { watch: p.watch, a: p.a, b: p.b, opp: p.opp, mine: p.mine, goal: this.goal, cheer: p.cheer, tour: p.tour, skills: p.skills, speed: p.speed }); }
      if (U.button(g, 'realv', 450, 394, 380, 60, '진짜 배구는 이래요', 'white', { size: 27 })) A.tell(['실제 배구는 여섯 명씩, 한 세트에 25점이에요.', '세 세트를 먼저 이기면 승리예요. 다섯째 세트는 15점이에요.', '서브권을 얻으면 자리를 한 칸씩 돌아요.', '손이 네트에 닿으면 반칙이에요.', '비디오 판독은 한 세트에 두 번까지 부를 수 있어요.', '테크니컬 타임은 8점과 16점에 1분씩 쉬어요.']);
      if (U.button(g, 'snd', 450, 466, 184, 60, D().sound ? '소리 끄기' : '소리 켜기', 'white', { size: 25 })) A.toggleSound();
      if (U.button(g, 'quit', 646, 466, 184, 60, '그만하기', 'white', { size: 25 })) A.go('title');
    },
    done: function (G, w) {
      var d = D(), m = G.m, me = this; d.cur = null; if (m.human) { d.played++; if (w === 0) { d.wins++; d.streak = d.speed === 'slow' ? d.streak + 1 : 0; } else d.streak = 0; }
      if (this.p.tour && d.tour) { d.tour.win[d.tour.k] = w === 0 ? this.a : this.b; d.tour.sc[d.tour.k] = m.score.slice(); d.tour.k++; } VB.Store.save(); H.confetti(m.teams[w].color, 60); A.go('end', { G: G, w: w, a: this.a, b: this.b, p: this.p });
    },
    back: function () { if (this.g.rep) this.g.stopReplay(); else { this.pause = !this.pause; I.clear(); } }, hide: function () { this.pause = true; }, exit: function () { I.enabled = false; I.pads = []; }
  };

  // ---------- 4. 경기 끝 ----------
  Sc.end = {
    enter: function (p) {
      var m = p.G.m, st = m.stat, best = null, low = null; this.p = p; this.m = m; this.b = W.best(m.best); this.hum = !!m.human; this.t = 0; this.vote = null;
      if (this.hum) VB.SKILLS.forEach(function (s) { var a = st[s]; if (!a[0]) return; var r = a[1] / a[0]; if (!best || r > best.r || (r === best.r && a[0] > best.n)) best = { s: s, r: r, n: a[0], ok: a[1] }; if (a[0] > a[1] && (!low || a[0] - a[1] > low.miss)) low = { s: s, miss: a[0] - a[1], e: a[2], l: a[3] }; });
      this.best = best; this.low = low; V.cheer = [p.w ? 0.4 : 1, p.w ? 1 : 0.4];
    },
    tick: function () { this.t += 1 / 60; H.update(null, 1 / 60); V.cheer[this.p.w] = 0.8; },
    draw: function (g) {
      var m = this.m, w = this.p.w, t = m.teams, d = D(), me = this, hum = this.hum, tour = this.p.p && this.p.p.tour && d.tour, b = m.best; V.backdrop(g); wash(g, 0.45);
      U.text(g, hum ? (w === 0 ? '이겼어요!' : '잘 싸웠어요!') : W.j(t[w].name, '이', '가') + ' 이겼어요!', 640, 58, 58, hum && w ? NAVY : t[w].color, { font: 'title', stroke: '#FFFAF0', sw: 14 });
      U.board(g, 420, 98, 440, 96); [0, 1].forEach(function (i) { U.text(g, m.score[i], i ? 720 : 560, 148, 62, i === w ? K.yellow : '#C9CFDE', { font: 'title' }); }); U.text(g, '대', 640, 148, 28, '#FFFAF0'); U.text(g, t[0].name, 404, 146, 27, V.mix(t[0].color, NAVY, 0.25), { max: 340, font: 'title', align: 'right', stroke: '#FFFAF0', sw: 7 }); U.text(g, t[1].name, 876, 146, 27, V.mix(t[1].color, NAVY, 0.25), { max: 340, font: 'title', align: 'left', stroke: '#FFFAF0', sw: 7 });
      // 오늘의 멋진 장면: 이 경기에서 정말 나온 것
      U.paper(g, 60, 222, 560, 308); U.text(g, '오늘의 멋진 장면', 340, 258, 28, K.coral, { font: 'title' });
      if (b) { var tm = t[b.team], pi = tm.players.filter(function (q) { return q.no === b.no; })[0] || tm.players[0], pose = b.skill === 'block' ? 'block' : b.skill === 'serve' ? 'serve' : 'spike'; fig(g, pi, tm.color, pose, 340, 444 + Math.sin(this.t * 3) * 4, 0.86, 1, { open: true, joy: true }); V.drawBall(g, 412, 300 + Math.sin(this.t * 3) * 4, 16, this.t); }
      U.text(g, this.b[0], 340, 474, 28, NAVY, { font: 'title', max: 510 }); U.text(g, this.b[1], 340, 507, 21, SOFT, { max: 510 });
      U.paper(g, 660, 222, 560, 308);
      if (hum) {
        U.text(g, '잘한 것', 700, 262, 25, K.blue, { font: 'title', align: 'left' }); U.para(g, this.best && this.best.ok ? W.j(W.skill[this.best.s], '을', '를') + ' ' + this.best.n + '번 해서 ' + this.best.ok + '번 성공했어요!' : '끝까지 포기하지 않고 뛰었어요!', 700, 300, 25, NAVY, 480, { align: 'left' });
        var lo = this.low; U.text(g, '다음에 해 볼 것', 700, 372, 25, K.coral, { font: 'title', align: 'left' });
        if (lo) { U.para(g, W.j(W.skill[lo.s], '이', '가') + ' ' + lo.miss + '번 빗나갔어요. ' + (lo.e > lo.l ? '조금 더 기다렸다가 해 봐요.' : lo.l > lo.e ? '조금 더 빨리 해 봐요.' : '열 번만 연습해 볼까요?'), 700, 410, 25, NAVY, 480, { align: 'left' }); if (!this.p.duel && U.button(g, 'fix', 700, 458, 260, 56, W.skill[lo.s] + ' 연습하기', 'white', { size: 23 })) A.go('drill', { skill: lo.s }); }
        else U.para(g, d.speed === 'real' || this.p.duel ? '다른 팀과도 겨뤄 봐요!' : W.j(W.speed[d.speed === 'slow' ? 'normal' : 'real'], '으로', '로') + ' 올려서 해 봐요!', 700, 410, 25, NAVY, 480, { align: 'left' });
      } else {
        U.text(g, '오늘의 선수를 뽑아 주세요', 940, 258, 28, K.blue, { font: 'title' });
        t[w].players.forEach(function (q, i) { var x = 700 + i * 126, on = me.vote === i; if (U.button(g, 'v' + i, x, 286, 116, 226, '', on ? 'yellow' : 'white', { draw: function (g, x, y) { fig(g, q, t[w].color, on ? 'cheer' : 'stand', x + 56, y + 168, 0.68, 1, { joy: on, open: on }); U.text(g, q.no + '번', x + 58, y + 184, 18, SOFT); U.text(g, q.name, x + 58, y + 207, 22, NAVY, { font: 'title', max: 100 }); } })) { me.vote = i; S.play('star'); H.confetti(t[w].color, 24); } });
      }
      var y = Math.min(B() - 116, 600); if (this.p.duel) { Sc.duelEnd(g, y); H.drawFx(g); return; }
      if (tour) { if (U.button(g, 'tour', 440, y, 400, 84, d.tour.k > 2 ? '시상식 보기' : '대회 이어 하기', 'yellow', { size: 34 })) A.go('tour'); }
      else {
        var up = hum && d.streak >= 5 && d.speed === 'slow'; if (U.button(g, 'again', 440, y, 400, 84, up ? '보통으로 올려 뛰기' : hum ? '한 판 더!' : '다른 경기 보기', 'yellow', { size: 34 })) { if (up) { d.speed = 'normal'; d.streak = 0; } A.go(hum ? 'setup' : 'teams'); }
      }
      if (U.button(g, 'home', 60, y + 8, 250, 68, '처음으로', 'white', { size: 27 })) A.go('title'); if (U.button(g, 'prac', 970, y + 8, 250, 68, '기술 연습', 'white', { size: 27 })) A.go('practice'); H.drawFx(g);
    }, back: function () { if (this.p.duel) Sc.duelQuit(); else A.go('title'); }
  };

  // ---------- 5. 팀과 선수 ----------
  Sc.teams = {
    enter: function (p) { this.sel = p && p.sel != null ? p.sel : D().team; this.vs = (this.sel + 1) % 4; this.pick = false; V.banners = null; V.cheer = [0, 0]; this.pop = 0; }, tick: function () { V.t += 1 / 60; this.pop = Math.max(0, this.pop - 1 / 60); },
    draw: function (g) {
      var lg = league(), t = lg[this.sel], me = this, d = D(), n = 0; V.backdrop(g); wash(g, 0.62); head(g, '오늘의 네 팀', '컴퓨터가 만든 팀이에요');
      U.paper(g, 40, 98, 700, 480); g.save(); g.fillStyle = t.color; g.globalAlpha = 0.93; g.beginPath(); g.moveTo(50, 108); g.lineTo(730, 107); g.lineTo(731, 176); g.lineTo(49, 178); g.closePath(); g.fill(); g.restore(); if (!t.mas) VB.Mascot.draw(g, t, 62, 98, 84); else if (VB.Mascot.button(g, 'mas', t, 60, 100, 78)) VB.Mascot.ask(t);
      if (U.write(g, 'tname', 156, 112, 330, 62, t.name, 37, '#FFFAF0', { align: 'left' })) askTeam(this.sel); U.text(g, W.style[t.style], 712, 145, 24, '#FFFAF0', { align: 'right', max: 214 });
      t.players.forEach(function (p, i) {
        var y = 188 + i * 97; if (i) { g.strokeStyle = 'rgba(120,90,60,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(66, y); g.lineTo(716, y); g.stroke(); }
        fig(g, p, t.color, ['cheer', 'stand', 'block', 'bump'][i], 104, y + 90, 0.46, 1, { joy: i === 0, open: i === 0 || i === 2 }); if (U.write(g, 'pn' + i, 164, y + 9, 166, 46, p.no + '번 ' + p.name, 25, NAVY, { align: 'left' })) askPlayer(me.sel, i); U.text(g, d.team === me.sel && !i ? '나, 공격수' : W.role[p.role], 168, y + 68, 20, SOFT, { align: 'left' });
        VB.Teams.STATS.forEach(function (s, k) { var x = 338 + k * 98; U.text(g, W.stat[s], x + 38, y + 24, 19, NAVY); for (var q = 0; q < 5; q++) { g.fillStyle = q < p[s] ? K.yellow : '#E4DACA'; g.strokeStyle = K.ink; g.lineWidth = 1.5; g.beginPath(); g.arc(x + 6 + q * 16, y + 45, 6.3, 0, 6.3); g.fill(); g.stroke(); } }); U.text(g, W.habit[p.habit], 340, y + 75, 20, SOFT, { align: 'left' });
      });
      lg.forEach(function (o, i) { if (i === me.sel) return; var y = 98 + n * 162; n++; if (U.button(g, 'tm' + i, 764, y, 476, 150, '', 'white', { draw: function (g, x, y) { g.save(); g.fillStyle = o.color; g.globalAlpha = 0.93; g.beginPath(); if (g.roundRect) g.roundRect(x + 9, y + 9, 458, 46, [10, 10, 2, 2]); else g.rect(x + 9, y + 9, 458, 46); g.fill(); g.restore(); VB.Mascot.draw(g, o, x + 20, y + 4, 54); U.text(g, o.name, x + 86, y + 33, 27, '#FFFAF0', { font: 'title', align: 'left', max: 190 }); U.text(g, W.style[o.style], x + 452, y + 33, 20, '#FFFAF0', { align: 'right' }); o.players.forEach(function (p, k) { fig(g, p, o.color, ['cheer', 'stand', 'block', 'ready'][k], x + 62 + k * 112, y + 140, 0.42, 1, { joy: !k, open: k === 0 || k === 2 }); U.text(g, p.name, x + 112 + k * 108 - (k === 3 ? 4 : 0), y + 74, 17, NAVY, { max: 92 }); }); } })) { me.sel = i; me.vs = (i + 1) % 4; S.play('click'); } });
      var y = Math.min(B() - 104, 640) - 40;
      if (U.button(g, 'reroll', 40, y, 220, 80, '팀 다시 뽑기', 'white', { size: 27 })) { var kept = Object.keys(d.names).some(function (k) { return k !== 'a'; }); A.ask(['새 팀 세 팀을 뽑을까요?', W.j(lg[0].name, '은', '는') + ' 이름이 그대로 남아요.'].concat(kept ? ['다른 팀에 지어 준 이름은 지워져요.'] : []), '새로 뽑기', function () { Object.keys(d.names).forEach(function (k) { if (k !== 'a' && !d.book[k]) delete d.names[k]; }); ver++; d.league = d.league % 99990 + 1 + Math.floor(Math.random() * 40); d.tour = null; d.cur = null; d.team = 0; me.sel = 1; P.clear(); S.play('star'); VB.Store.save(); }); }
      if (U.button(g, 'join', 272, y, 270, 80, d.team === this.sel ? '내 팀이에요' : '이 팀에 들어가기', d.team === this.sel ? 'blue' : 'white', { size: 26 })) { d.team = this.sel; S.play('star'); VB.Store.save(); A.toast(W.j(t.name, '이', '가') + ' 이제 내 팀이에요!'); }
      if (U.button(g, 'cup', 554, y, 300, 80, d.tour ? '대회 이어 보기' : '네 팀 대회 열기', 'white', { size: 28 })) A.go('tour');
      if (U.button(g, 'see', 866, y, 374, 80, '경기 구경하기', 'yellow', { size: 34 })) this.pick = true;
      if (this.pick) {
        wash(g, 0.6); U.hits.length = 0; U.paper(g, 260, 150, 760, 400); U.text(g, '어느 팀이랑 겨룰까요?', 640, 196, 36, NAVY, { font: 'title' }); U.text(g, t.name + ' 응원하기', 640, 236, 24, t.color, { font: 'title', max: 700 }); n = 0;
        lg.forEach(function (o, i) { if (i === me.sel) return; var x = 292 + n * 236; n++; if (U.button(g, 'vs' + i, x, 262, 224, 190, '', 'white', { draw: function (g, x, y) { VB.Mascot.draw(g, o, x + 112, y + 14, 108, true); U.text(g, o.name, x + 112, y + 146, 27, o.color, { font: 'title', max: 200 }); } })) { me.pick = false; A.go('play', { watch: true, a: me.sel, b: i, cheer: 0 }); } });
        var gl = goals(g, 292, 468, 190, 58, d.goal, { word: ' 경기', size: 25 }); if (gl) { d.goal = gl; VB.Store.save(); } if (U.button(g, 'no', 804, 468, 184, 58, '닫기', 'white', { size: 25 })) this.pick = false;
      }
    }, back: function () { if (this.pick) this.pick = false; else A.go('title'); }
  };

  // ---------- 6. 네 팀 대회 ----------
  Sc.tour = {
    enter: function () { var d = D(); if (!d.tour) d.tour = { goal: d.goal, k: 0, win: [], sc: [], pairs: [[0, 1], [2, 3]] }; VB.Store.save(); V.banners = null; V.cheer = [0.2, 0.2]; this.t = 0; if (d.tour.k > 2) { S.play('win'); H.reset(); H.confetti(league()[d.tour.win[2]].color, 90); } }, tick: function () { this.t += 1 / 60; H.update(null, 1 / 60); if (D().tour && D().tour.k > 2) V.cheer = [0.8, 0.8]; },
    draw: function (g) {
      var d = D(), t = d.tour, lg = league(), me = this; if (!t) return; V.backdrop(g); wash(g, 0.55); head(g, t.k > 2 ? '우승 팀이에요!' : '네 팀 대회', t.k ? W.goal[t.goal] + ' 경기' : ''); if (!t.k) { var gl = goals(g, 916, 24, 158, 56, t.goal, { word: ' 경기', size: 24 }); if (gl) { t.goal = d.goal = gl; VB.Store.save(); } }
      function card(i, x, y, w, win, sc) { var o = i == null ? null : lg[i]; U.paper(g, x, y, w, 84); if (!o) { U.text(g, '아직 몰라요', x + w / 2, y + 43, 24, SOFT); return; } VB.Mascot.draw(g, o, x + 16, y + 8, 68); U.text(g, o.name, x + 96, y + 43, 27, o.color, { font: 'title', align: 'left', max: w - 160 }); if (sc != null) U.text(g, sc, x + w - 38, y + 43, 34, win ? K.coral : SOFT, { font: 'title' }); }
      function line(a, b, c, e) { g.strokeStyle = NAVY; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(a, b); g.lineTo((a + c) / 2, b); g.lineTo((a + c) / 2, e); g.lineTo(c, e); g.stroke(); }
      var f = [t.win[0], t.win[1]]; if (t.k > 2) { var W1 = lg[t.win[2]]; W1.players.forEach(function (p, i) { fig(g, p, W1.color, Math.sin(me.t * 5 + i) > 0 ? 'cheer' : 'cheer2', 420 + i * 150, 548 - Math.abs(Math.sin(me.t * 5 + i)) * 26, 1.25, 1, { joy: true, open: true }); }); g.drawImage(VB.Img['ui/trophy'], 590, 118, 100, 101); U.text(g, W1.name, 640, 262, 54, W1.color, { max: 900, font: 'title', stroke: '#FFFAF0', sw: 13 }); }
      else {
        line(420, 158, 480, 206); line(420, 254, 480, 206); line(420, 398, 480, 446); line(420, 494, 480, 446); line(480, 206, 540, 280); line(480, 446, 540, 372); line(900, 326, 950, 326);
        [0, 1].forEach(function (k) { var p = t.pairs[k], y = 116 + k * 240, s = t.sc[k]; card(p[0], 60, y, 360, s && s[0] > s[1], s && s[0]); card(p[1], 60, y + 96, 360, s && s[1] > s[0], s && s[1]); }); U.text(g, '준결승', 240, 96, 24, NAVY, { stroke: '#FFFAF0', sw: 6 }); U.text(g, '결승', 720, 210, 28, NAVY, { font: 'title', stroke: '#FFFAF0', sw: 7 }); card(f[0], 540, 238, 360); card(f[1], 540, 330, 360); g.drawImage(VB.Img['ui/trophy'], 980, 210, 220, 222);
      }
      var y = Math.min(B() - 116, 610), pr = t.k < 2 ? t.pairs[t.k] : [t.win[0], t.win[1]];
      if (t.k > 2) { if (U.button(g, 'newcup', 440, y, 400, 84, '새 대회 열기', 'yellow', { size: 34 })) { d.tour = null; this.enter(); } }
      else {
        var mine = pr.indexOf(d.team) >= 0; U.text(g, '다음 경기: ' + lg[pr[0]].name + ' 대 ' + lg[pr[1]].name, 640, y - 26, 26, NAVY, { max: 1100, stroke: '#FFFAF0', sw: 7 });
        if (U.button(g, 'twatch', mine ? 270 : 440, y, mine ? 350 : 400, 84, '구경하기', mine ? 'white' : 'yellow', { size: 34 })) A.go('play', { watch: true, a: pr[0], b: pr[1], cheer: mine && pr[1] === d.team ? 1 : 0, tour: true });
        if (mine && U.button(g, 'tplay', 660, y, 350, 84, '내가 뛰기', 'yellow', { size: 34 })) A.go('play', { mine: d.team, opp: pr[0] === d.team ? pr[1] : pr[0], tour: true });
      } H.drawFx(g);
    }, back: function () { A.go('teams'); }
  };

  // ---------- 7. 연습 고르기 ----------
  Sc.practice = {
    enter: function () { V.banners = null; V.cheer = [0, 0]; }, tick: function () { V.t += 1 / 60; },
    draw: function (g) {
      var d = D(), t = league()[d.team], me = t.players[0], tot = 0; VB.SKILLS.forEach(function (s) { tot += d.stars[s]; }); V.backdrop(g); wash(g, 0.62); head(g, '기술 연습', '모은 별 ' + tot + ' / 18');
      var PO = { serve: 'serve', rec: 'bump', set: 'set', atk: 'spike', block: 'block', dig: 'dig' }, BP = { serve: [40, -128], rec: [78, -96], set: [40, -178], atk: [54, -166], block: [52, -170], dig: [84, -66] };
      VB.SKILLS.forEach(function (s, i) {
        var x = 40 + (i % 3) * 408, y = 104 + Math.floor(i / 3) * 266; if (U.button(g, 'd_' + s, x, y, 392, 250, '', 'white', { draw: function (g, x, y) { var lf = s === 'block' || s === 'atk' ? 14 : 0; V.shadow(g, -900, 0, 0, 1); g.fillStyle = 'rgba(84,48,24,.2)'; g.beginPath(); g.ellipse(x + 92, y + 222, 40, 9, 0, 0, 6.3); g.fill(); fig(g, me, t.color, PO[s], x + 88, y + 222 - lf, 1.02, 1, { open: true }); V.drawBall(g, x + 88 + BP[s][0], y + 222 + BP[s][1] - lf, 14, 0.5); U.text(g, W.skill[s], x + 182, y + 50, s === 'dig' ? 29 : 36, NAVY, { font: 'title', align: 'left' }); U.text(g, W.real[s], x + 182, y + 84, 20, SOFT, { align: 'left' }); U.para(g, W.short[s], x + 182, y + 124, 22, NAVY, 196, { align: 'left' }); U.stars(g, x + 182, y + 170, d.stars[s], 52, 8); } })) A.go('drill', { skill: s });
      }); U.text(g, '아무 데서나 시작해도 돼요', 640, Math.min(B() - 30, 672), 24, NAVY, { stroke: '#FFFAF0', sw: 7 });
    }, back: function () { A.go('title'); }
  };

  // ---------- 8. 연습장 ----------
  Sc.drill = {
    enter: function (p) { this.p = p; this.sk = p.skill; this.speed = p.speed || 'slow'; this.stage = p.stage || 'look'; H.reset(); this.pause = false; this.start(); },
    start: function () { var lg = league(), me = lg[D().team].players[0], base = raw()[D().team]; V.banners = [{ color: K.blue, text: '서두르지 않아도 돼요' }, { color: K.blue, text: '공을 끝까지 봐요' }]; H.reset(); this.dr = new VB.Drill({ skill: this.sk, speed: this.speed, me: { name: me.name, no: me.no, look: me.look, left: me.left, dye: me.dye }, teams: [base, lg[(D().team + 1) % 4]], demo: this.stage === 'look', count: this.stage === 'test', seed: Math.floor(Math.random() * 1e6) }); this.fin = null; I.clear(); this.fixLooks(); },
    fixLooks: function () { var ps = this.dr.m.teams[0].players, i = VB.Drill.IDX[this.sk], me = ps[i], used = {}; used[me.look] = 1; ps.forEach(function (p, k) { if (k === i) return; while (used[p.look]) p.look = (p.look + 1) % 8; used[p.look] = 1; if (p.no === me.no) p.no = p.no % 20 + 1; }); },
    tick: function () {
      var d = this.dr, m = d.m, me = this; if (this.pause || this.fin) { H.update(null, 1 / 60); return; } H.update(m, 1 / 60); I.enabled = this.stage !== 'look';
      if (m.freeze > 0) { m.freeze -= 1 / 60; return; } var ts = m.sp.time * (this.stage === 'look' ? 0.62 : 1); d.step(I.enabled ? I.read() : VB.NOINPUT, ts / 60);
      m.takeEvents().forEach(function (e) { d.event(e); H.event(m, e, { drill: true }); });
      if (d.res && d.res.done && !d.res.seen) { d.res.seen = true; H.bar = m.lastErr; if (!d.res.demo) { if (d.res.good) S.play(d.res.perfect ? 'star' : 'click'); if (d.res.good) V.cheer = [0.3, 0.3]; } }
      if (d.wait > (d.demo ? 0.9 : 1.55)) { if (d.over) this.finish(); else d.next(); H.trail.length = 0; }
    },
    finish: function () {
      var d = this.dr, st = VB.Drill.stars(d.good), old = D().stars[this.sk], first = st > 0 && !D().skills[this.sk]; this.fin = { st: st, good: d.good, up: st > old, first: first, t: 0 }; if (st > old) D().stars[this.sk] = st; if (first) D().skills[this.sk] = 1; VB.Store.save(); I.enabled = false; I.pads = []; if (st) { S.play('win'); H.confetti(K.blue, 40); } else S.play('star');
    },
    draw: function (g) {
      var d = this.dr, m = d.m, sk = this.sk, me = this, sh = H.shake; g.save(); if (sh > 0.3) g.translate(Math.sin(H.t * 91) * sh * 0.6, Math.cos(H.t * 77) * sh * 0.5); V.backdrop(g);
      H.noMe = this.stage === 'look'; V.scene(g, V.frame(m), { under: function (g) { if (d.tgt) { V.ring(g, d.tgt, 3.2, 82, K.blue, 6, [16, 9]); U.text(g, '과녁', V.X(d.tgt, 3.2), V.Y(3.2, 0) + 38, 22, NAVY, { font: 'title', stroke: '#FFFAF0', sw: 6 }); } if (sk === 'atk') [['살짝', 1.9], ['세게', 4.1], ['깊게', 5.75]].forEach(function (z) { g.save(); g.globalAlpha = 0.5; g.fillStyle = '#FFE9D2'; g.beginPath(); g.ellipse(V.X(z[1], 4.3), V.Y(4.3, 0), 62, 17, 0, 0, 6.3); g.fill(); g.restore(); U.text(g, z[0], V.X(z[1], 4.3), V.Y(4.3, 0), 23, NAVY, { font: 'title' }); }); H.under(g, m); }, trail: H.drawTrail, over: function (g) { H.over(g, m); H.drawFx(g); } }); g.restore(); H.noMe = false;
      var tp = T() < -30 ? -30 : T(); U.paper(g, 92, tp + 14, 292, 74); U.text(g, W.skill[sk], 238, tp + 42, 31, NAVY, { font: 'title', max: 260 }); U.text(g, W.real[sk], 238, tp + 71, 18, SOFT); if (U.round(g, 'back', 48, tp + 50, 32, 'back')) { A.back(); return; }
      if (this.stage === 'test') { U.board(g, 398, tp + 14, 470, 74); for (var i = 0; i < 10; i++) { var x = 432 + i * 45, k = d.marks[i]; g.fillStyle = k === true ? K.yellow : k === false ? '#FFFAF0' : 'rgba(255,255,255,.14)'; g.strokeStyle = '#161F3C'; g.lineWidth = 2; g.beginPath(); g.arc(x, tp + 51, 16, 0, 6.3); g.fill(); g.stroke(); if (k) U.icon(g, 'check', x, tp + 51, 9, NAVY); } }
      else { var tw = I.touch && this.stage === 'warm' ? 244 : 470; U.paper(g, 398, tp + 14, tw, 74); U.text(g, this.stage === 'look' ? '먼저 보세요' : tw < 300 ? '세지 않아요' : '천천히 해 봐요. 세지 않아요', 398 + tw / 2, tp + 52, 27, NAVY, { font: 'title', max: tw - 30 }); }
      VB.CFG.SPEEDS.forEach(function (s, i) { if (U.button(g, 'spd' + s, 884 + i * 122, tp + 20, 114, 60, W.speed[s], me.speed === s ? 'blue' : 'white', { size: 22 })) { if (me.speed !== s) { me.speed = s; S.play('click'); if (me.stage === 'look') me.stage = 'warm'; me.start(); } } });
      var by = Math.min(B() - 12, 740), wide = I.touch && this.stage !== 'look', x0 = wide ? 292 : 300, w = wide ? 640 : 680, r = d.res;
      if (this.stage === 'look') {
        U.paper(g, 300, by - 128, 680, 118); U.text(g, W.look[sk], 640, by - 92, 29, NAVY, { font: 'title', max: 640 }); U.text(g, W.keys[sk][I.touch ? 1 : 0], 640, by - 46, 24, SOFT, { max: 640 });
        if (U.button(g, 'try', 1000, by - 122, 240, 104, '해 볼래요!', 'yellow', { size: 34 })) { this.stage = 'warm'; this.start(); S.play('click'); }
      } else {
        U.paper(g, x0, by - 128, w, 120); if (sk !== 'serve') H.timing(g, x0 + 30, by - 58, w - 60, r && r.done || H.bar ? H.bar : null); var msg = r && r.done ? r.text : W.look[sk]; U.text(g, msg, x0 + w / 2, by - (sk === 'serve' ? 68 : 99), sk === 'serve' ? 28 : 23, r && r.done && r.good ? K.blue : NAVY, { font: 'title', max: w - 40 });
        if (this.stage === 'warm') { if (U.button(g, 'ten', wide ? 652 : 1000, wide ? tp + 16 : by - 122, wide ? 220 : 240, wide ? 70 : 104, '열 번 도전!', 'yellow', { size: wide ? 29 : 34 })) { this.stage = 'test'; this.start(); S.play('click'); } }
        H.controls(g, m, { move: sk !== 'serve' && sk !== 'set', jump: sk === 'atk' || sk === 'block', ball: sk !== 'block', aim: sk === 'atk', ballText: W.skill[sk === 'dig' ? 'rec' : sk] }); if (!wide) { if (U.button(g, 'again2', 40, by - 122, 240, 104, '다시 보기', 'white', { size: 30 })) { this.stage = 'look'; this.start(); } }
      }
      if (this.fin) this.result(g);
    },
    result: function (g) {
      var f = this.fin, sk = this.sk, me = this, bk = this.p.back; f.t += 1 / 60; wash(g, 0.55); U.hits.length = 0; U.paper(g, 240, 96, 800, 500); U.text(g, f.st === 3 ? '별 세 개! 정말 멋져요!' : f.st ? '별을 땄어요!' : '연습할수록 늘어요!', 640, 142, 40, K.blue, { font: 'title' }); U.stars(g, 507, 172, f.st, 80, 13); U.text(g, '열 번 가운데 ' + f.good + '번 성공', 640, 280, 26, NAVY, { font: 'title' });
      var ln = W.learned[sk], real = sk === 'atk' && D().me.left ? W.learnedLeft : ln[1]; U.text(g, '게임에서 익힌 것', 286, 324, 21, K.blue, { font: 'title', align: 'left' }); U.text(g, ln[0], 480, 324, 23, NAVY, { align: 'left', max: 530 }); U.text(g, '진짜 배구에서는', 286, 360, 21, K.coral, { font: 'title', align: 'left' }); U.text(g, real, 480, 360, 23, NAVY, { align: 'left', max: 530 }); U.text(g, W.coach, 640, 398, 19, SOFT, { max: 740 }); if (f.first) U.text(g, '이제 경기에서도 ' + W.j(W.skill[sk], '을', '를') + ' 직접 해요!', 640, 430, 23, K.coral, { font: 'title' });
      if (U.button(g, 'more', 270, 456, 230, 78, '열 번 더', 'white', { size: 28 })) this.start(); var nx = this.speed === 'slow' ? 'normal' : this.speed === 'normal' ? 'real' : null; if (f.st && nx) { if (U.button(g, 'faster', 512, 456, 256, 78, W.j(W.speed[nx], '으로', '로'), 'white', { size: 28, sub: '더 빠르게', subSize: 18 })) { this.speed = nx; this.start(); } } else if (U.button(g, 'list', 512, 456, 256, 78, '다른 기술', 'white', { size: 28 })) A.go('practice');
      if (bk) { if (U.button(g, 'toback', 780, 456, 230, 78, '보던 경기로', 'yellow', { size: 28 })) A.go('play', bk); } else if (U.button(g, 'toplay', 780, 456, 230, 78, '경기 뛰기', 'yellow', { size: 28, sub: '이 기술로', subSize: 18 })) A.go('setup', { skill: sk }); H.drawFx(g);
    },
    back: function () { if (this.p.back) A.go('play', this.p.back); else A.go('practice'); }, exit: function () { I.enabled = false; I.pads = []; }
  };

  // ---------- 9. 수첩: 내 선수와 구경한 팀 ----------
  Sc.book = {
    enter: function () { V.banners = null; V.cheer = [0, 0]; this.pg = 0; }, tick: function () { V.t += 1 / 60; },
    draw: function (g) {
      var d = D(), m = d.me, t = league()[d.team], me = t.players[0], self = this, ch = false; V.backdrop(g); wash(g, 0.62); head(g, '선수 수첩'); U.paper(g, 40, 100, 520, 500); U.text(g, '내 선수', 300, 138, 30, K.blue, { font: 'title' }); g.fillStyle = 'rgba(84,48,24,.2)'; g.beginPath(); g.ellipse(300, 402, 66, 13, 0, 0, 6.3); g.fill(); fig(g, me, t.color, 'ready', 296, 402, 1.32); if (U.write(g, 'tname', 150, 156, 300, 46, t.name, 23, t.color)) askTeam(d.team); if (VB.Mascot.button(g, 'mas', t, 70, 122, 76)) VB.Mascot.ask(t); if (U.button(g, 'dress', 408, 346, 136, 58, '꾸미기', 'yellow', { size: 26 })) A.go('dress');
      function arrows(id, y, label, val, f) { U.text(g, label, 82, y + 24, 23, SOFT, { align: 'left' }); if (U.button(g, id + 'a', 222, y, 54, 48, '', 'white', { draw: function (g, x, yy) { U.icon(g, 'left', x + 27, yy + 23, 9, NAVY); } })) { f(-1); ch = true; } if (U.button(g, id + 'b', 470, y, 54, 48, '', 'white', { draw: function (g, x, yy) { U.icon(g, 'right', x + 27, yy + 23, 9, NAVY); } })) { f(1); ch = true; } U.text(g, val, 373, y + 24, 27, NAVY, { font: 'title', max: 180 }); }
      if (U.button(g, 'la', 92, 262, 60, 60, '', 'white', { draw: function (g, x, y) { U.icon(g, 'left', x + 30, y + 29, 11, NAVY); } })) { m.look = (m.look + 7) % 8; ch = true; } if (U.button(g, 'lb', 448, 262, 60, 60, '', 'white', { draw: function (g, x, y) { U.icon(g, 'right', x + 30, y + 29, 11, NAVY); } })) { m.look = (m.look + 1) % 8; ch = true; }
      arrows('nick', 424, '이름', '', function (k) { if (m.name) m.name = ''; else m.nick = (m.nick + k + VB.NICKS.length) % VB.NICKS.length; }); if (U.write(g, 'mename', 280, 424, 186, 48, me.name, 27, NAVY)) askMe(); arrows('no', 480, '등번호', m.no + '번', function (k) { m.no = (m.no - 1 + k + 20) % 20 + 1; }); arrows('hand', 536, '치는 손', m.left ? '왼손' : '오른손', function () { m.left = !m.left; });
      if (ch) { S.play('click'); VB.Store.save(); }
      U.paper(g, 584, 100, 656, 500); U.text(g, '구경한 팀', 912, 138, 30, K.coral, { font: 'title' }); var ks = Object.keys(d.book).reverse(), n = ks.length; if (!n) { U.para(g, '경기를 구경하면 선수의 버릇이 여기에 적혀요. 그 팀과 겨룰 때 머리 위에 보여요.', 912, 300, 25, SOFT, 520); }
      ks.slice(this.pg * 3, this.pg * 3 + 3).forEach(function (k, i) {
        var b = d.book[k], tm = named(b.l, b.k), y = 168 + i * 126; if (!tm) return; VB.Mascot.draw(g, { animal: tm.animal, mas: nkey(b.l, b.k) === nkey(d.league, d.team) }, 604, y + 6, 74); U.text(g, tm.name, 700, y + 24, 26, tm.color, { font: 'title', align: 'left', max: 300 }); if (i) { g.strokeStyle = 'rgba(120,90,60,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(610, y - 4); g.lineTo(1214, y - 4); g.stroke(); }
        U.text(g, W.style[tm.style], 1210, y + 25, 19, SOFT, { align: 'right' }); var q = 0; tm.players.forEach(function (p, j) { if (!b.p[j]) return; U.text(g, p.name + ': ' + W.habit[p.habit], 700, y + 54 + q * 25, 19, NAVY, { align: 'left', max: 500 }); q++; }); if (!q) U.text(g, '아직 버릇을 못 봤어요', 700, y + 56, 20, SOFT, { align: 'left' });
      });
      if (n > 3 && U.button(g, 'pg', 1072, 548, 150, 44, '다음 장', 'white', { size: 21 })) { this.pg = (this.pg + 1) % Math.ceil(n / 3); S.play('click'); }
    }, back: function () { A.go('title'); }
  };
  VB.Screens = Sc; Sc.bind = function (a) { A = a; Sc.A = a; }; Sc.league = league; Sc.raw = raw; Sc.withMe = withMe; Sc.wash = wash; Sc.fig = fig; Sc.head = head; Sc.goals = goals; Sc.skills = skills; Sc.pace = pace; Sc.meInfo = meInfo; Sc.askTeam = askTeam; Sc.askMe = askMe; Sc.nkey = nkey; Sc.changed = changed;
})(this.VB = this.VB || {});
