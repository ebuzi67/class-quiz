/* 저장: 이 기기의 브라우저에만 남아요. 저장이 안 되는 기기에서도 놀이는 그대로 돼요. */
(function (VB) {
  'use strict';
  var KEY = 'volleyball.save.v1', S = { ok: true };
  function fresh() { return { v: 1, stars: { serve: 0, rec: 0, set: 0, atk: 0, block: 0, dig: 0 }, skills: { atk: 1 }, speed: 'slow', me: { name: '', nick: 0, no: 7, look: 0, left: false, dye: [0, 0, 0] }, league: 1, team: 0, names: {}, goal: 11, book: {}, tour: null, cur: null, sound: true, seen: {}, streak: 0, wins: 0, played: 0 }; }
  function t4(n) { return n === 0 || n === 1 || n === 2 || n === 3; } function t2(n) { return n === 0 || n === 1; }
  function two(a) { return Array.isArray(a) && a.length === 2 && a.every(function (n) { return n >= 0 && n < 200 && n === Math.floor(n); }); }
  function clean(o) { // 모르는 값이 섞여 있어도 멈추지 않게 하나씩 확인해요
    var d = fresh(), k; if (!o || typeof o !== 'object' || o.v !== 1) return d;
    for (k in d.stars) if (o.stars && o.stars[k] >= 0 && o.stars[k] <= 3) d.stars[k] = Math.floor(o.stars[k]);
    if (o.skills) { d.skills = {}; VB.SKILLS.forEach(function (s) { if (o.skills[s]) d.skills[s] = 1; }); if (!Object.keys(d.skills).length) d.skills.atk = 1; }
    if (VB.CFG.SPEED[o.speed]) d.speed = o.speed;
    if (o.me) { d.me.name = VB.Names.clean(o.me.name); if (o.me.nick >= 0 && o.me.nick < VB.NICKS.length) d.me.nick = Math.floor(o.me.nick); if (o.me.no >= 1 && o.me.no <= 20) d.me.no = Math.floor(o.me.no); if (o.me.look >= 0 && o.me.look < 8) d.me.look = Math.floor(o.me.look); d.me.left = !!o.me.left; d.me.dye = VB.dye(o.me.dye); }
    if (o.league >= 1 && o.league < 1e6) d.league = Math.floor(o.league); if (o.team >= 0 && o.team < 4) d.team = Math.floor(o.team);
    d.goal = VB.Rules.goal(o.goal);
    if (o.names && typeof o.names === 'object') for (k in o.names) { var q = o.names[k]; if (/^(a|\d{1,9})$/.test(k) && q && typeof q === 'object') d.names[k] = { t: VB.Names.clean(q.t, VB.Names.MAX.team), p: [0, 1, 2, 3].map(function (i) { return VB.Names.clean(Array.isArray(q.p) ? q.p[i] : ''); }) }; }
    if (o.seen && typeof o.seen === 'object') d.seen = o.seen;
    if (o.book && typeof o.book === 'object') for (k in o.book) { var b = o.book[k]; if (b && typeof b === 'object' && b.l >= 1 && t4(b.k)) d.book[k] = { n: String(b.n || ''), l: Math.floor(b.l), k: b.k, p: b.p && typeof b.p === 'object' ? b.p : {} }; }
    var t = o.tour; if (t && t.k >= 0 && t.k <= 3 && Array.isArray(t.win) && Array.isArray(t.sc) && t.win.length === t.k && t.sc.length === t.k && t.win.every(t4) && t.sc.every(two)) d.tour = { goal: VB.Rules.goal(t.goal), k: t.k, win: t.win, sc: t.sc, pairs: [[0, 1], [2, 3]] };
    var c = o.cur; if (c && c.l === d.league && t4(c.a) && t4(c.b) && c.a !== c.b && two(c.score) && VB.Rules.winner(c.score, c.goal) < 0 && c.sv && t2(c.sv.team) && Array.isArray(c.sv.idx) && c.sv.idx.length === 2 && c.sv.idx.every(t4) && (c.watch || (c.skills && typeof c.skills === 'object' && VB.CFG.SPEED[c.speed])) && (!c.tour || d.tour)) { d.cur = c; if (!(Array.isArray(c.left) && c.left.length === 2 && c.left.every(function (n) { return n === 0 || n === 1 || n === 2; }))) delete c.left; if (!(Array.isArray(c.tac) && c.tac.length === 2 && c.tac.every(t4))) delete c.tac; }
    d.sound = o.sound !== false; ['streak', 'wins', 'played'].forEach(function (n) { if (o[n] > 0) d[n] = Math.floor(o[n]); });
    return d;
  }
  VB.NICKS = ['번개손', '구름발', '꿀벌이', '콩콩이', '별똥별', '회오리', '반짝이', '통통이', '솜사탕', '햇살이', '다람이', '무지개'];
  S.load = function () { var o = null; try { o = JSON.parse(localStorage.getItem(KEY)); localStorage.setItem(KEY + '.t', '1'); localStorage.removeItem(KEY + '.t'); } catch (e) { S.ok = false; } S.d = clean(o); return S.d; };
  S.save = function () { try { localStorage.setItem(KEY, JSON.stringify(S.d)); } catch (e) { S.ok = false; } };
  S.reset = function () { var snd = S.d.sound; S.d = fresh(); S.d.sound = snd; if (VB.Mascot) VB.Mascot.clear(); try { localStorage.removeItem(KEY); } catch (e) { } S.save(); };
  S.clean = clean; S.fresh = fresh; S.KEY = KEY; VB.Store = S;
})(this.VB = this.VB || {});
