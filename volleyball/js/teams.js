/* 팀과 선수를 만들어요. 번호(seed) 하나면 늘 같은 팀이 나와요. 인터넷도 AI도 쓰지 않아요. */
(function (VB) {
  'use strict';
  function rng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function pick(r, a) { return a[Math.floor(r() * a.length)]; }
  function gauss(r) { return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); }

  var FRONT = ['솔바람', '달빛', '천둥', '파도', '무지개', '새벽', '은하수', '번개', '봄비', '눈꽃', '노을', '소나기', '구름', '별빛', '바람개비', '산마루', '햇살', '여름', '자작나무', '호숫가', '모래톱', '안개', '들꽃', '첫눈'];
  var BACK = ['말벌', '고래', '제비', '다람쥐', '수달', '너구리', '여우', '돌고래', '부엉이', '사슴', '치타', '토끼', '펭귄', '거북', '두루미', '호랑이', '고슴도치', '해달', '매', '물총새', '표범', '문어', '개구리', '올빼미'];
  var BAN = [['눈꽃', '개구리'], ['첫눈', '개구리'], ['여름', '펭귄']];
  var NAMES = ['하늘', '가람', '새롬', '다온', '라온', '슬기', '보람', '한별', '나래', '아라', '누리', '이든', '도담', '단비', '소담', '해솔', '찬솔', '은솔', '가온', '여울', '초롱', '빛나', '샛별', '다솜', '미르', '가을', '마루', '아람', '별하', '하람', '온유', '윤슬', '이슬', '봄', '솔', '라임', '보리', '다래', '시내', '해든'];
  var COLORS = { 파랑: '#2F6FD6', 산호: '#EF6A44', 초록: '#2F9A78', 보라: '#8A5CC2', 하늘: '#3FA9D8', 분홍: '#E0709A', 자주: '#A8446A', 갈색: '#A9713A' };
  var STYLE = { 높이: { 힘: 1, 높이: 1.6, 수비: .7, 눈치: .7 }, 끈기: { 힘: .7, 높이: .7, 수비: 1.6, 눈치: 1 }, 힘: { 힘: 1.6, 높이: 1, 수비: .8, 눈치: .6 }, 꾀: { 힘: .7, 높이: .8, 수비: 1, 눈치: 1.6 } };
  var ROLE = ['공격수', '세터', '블로커', '수비수'];
  var ROLEW = { 공격수: { 힘: 1.7, 높이: 1.1, 수비: .8, 눈치: .6 }, 세터: { 힘: .5, 높이: .7, 수비: 1, 눈치: 2 }, 블로커: { 힘: 1, 높이: 1.9, 수비: .5, 눈치: .8 }, 수비수: { 힘: .4, 높이: .4, 수비: 2.2, 눈치: 1.2 } };
  var STATS = ['힘', '높이', '수비', '눈치'], HABIT = ['hard', 'deep', 'tip'];

  function banned(f, b) { return BAN.some(function (p) { return p[0] === f && p[1] === b; }); }
  function make(seed, used, fix) {
    used = used || {}; fix = fix || {};
    var r = rng(seed), front, back, color, g = 0, has = function (k, v) { return used[k] && used[k][v]; };
    do { front = pick(r, FRONT); back = pick(r, BACK); g++; } while ((banned(front, back) || has('back', back) || has('front', front)) && g < 300);
    g = 0; do { color = pick(r, Object.keys(COLORS)); g++; } while (has('color', color) && g < 200);
    if (fix.front) front = fix.front; if (fix.back) back = fix.back; if (fix.color) color = fix.color;
    var style = pick(r, Object.keys(STYLE)), st = STYLE[style], nums = [], looks = [0, 1, 2, 3, 4, 5, 6, 7];
    var names = NAMES.filter(function (n) { return !has('names', n); });
    var players = ROLE.map(function (role) {
      var nm = names.splice(Math.floor(r() * names.length), 1)[0], no;
      do { no = 1 + Math.floor(r() * 20); } while (nums.indexOf(no) >= 0);
      nums.push(no);
      var s = { 힘: 1, 높이: 1, 수비: 1, 눈치: 1 }, left = 8; // 모두 12점: 넷 다 1점에서 시작해 8점을 나눠요
      while (left > 0) { var w = STATS.map(function (k) { return s[k] < 5 ? ROLEW[role][k] * st[k] : 0; }), x = r() * (w[0] + w[1] + w[2] + w[3]), i = 0; while ((x -= w[i]) > 0 && i < 3) i++; s[STATS[i]]++; left--; }
      return { name: nm, no: no, role: role, 힘: s.힘, 높이: s.높이, 수비: s.수비, 눈치: s.눈치, habit: pick(r, HABIT), look: looks.splice(Math.floor(r() * looks.length), 1)[0], left: r() < .12 };
    });
    return { seed: seed, name: front + ' ' + back, front: front, back: back, animal: BACK.indexOf(back), colorName: color, color: COLORS[color], style: style, players: players };
  }
  // 한 대회의 네 팀: 이름, 동물, 색, 선수 이름이 겹치지 않아요. 첫 팀은 늘 파란 말벌이에요.
  function league(seed) {
    var used = { back: {}, front: {}, color: {}, names: {} }, out = [];
    for (var i = 0; i < 4; i++) {
      var t = make(seed * 10 + i, used, i === 0 ? { back: '말벌', color: '파랑', front: '첫눈' } : null);
      used.back[t.back] = used.front[t.front] = used.color[t.colorName] = 1;
      t.players.forEach(function (p) { used.names[p.name] = 1; });
      out.push(t);
    }
    return out;
  }
  VB.rng = rng; VB.pick = pick; VB.gauss = gauss;
  VB.Teams = { make: make, league: league, FRONT: FRONT, BACK: BACK, NAMES: NAMES, COLORS: COLORS, BAN: BAN, STATS: STATS, ROLE: ROLE, STYLE: STYLE };
})(this.VB = this.VB || {});
