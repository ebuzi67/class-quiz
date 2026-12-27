/* 내 선수 꾸미기: 머리, 신발, 무릎 보호대 색. 고른 색은 연습, 경기, 구경, 맞대결에 모두 나와요. */
(function (VB) {
  'use strict';
  var K = VB.COLOR, V = VB.View, U = VB.UI, P = VB.Puppet, S = VB.Sound, Sc = VB.Screens, NAVY = K.navy, SOFT = '#5C688C', bits = {}, ROWS = [['머리', 'hair'], ['신발', 'gear'], ['무릎 보호대', 'gear']];
  function D() { return VB.Store.d; }
  function bit(k, n) { return bits[k + n] || (bits[k + n] = P[k](n)); }
  // 단추 안의 작은 그림: 내 얼굴, 신발, 무릎 보호대에 그 색을 입혀 보여 줘요
  function sample(g, r, n, x, y, look) {
    if (r === 0) { var f = P.face(look, false, n), k = 66 / Math.max(f.width, f.height); g.drawImage(f, x - f.width * k / 2, y - f.height * k / 2, f.width * k, f.height * k); }
    if (r === 1) { var s = bit('shoe', n); g.drawImage(s, x - 34, y - 34 * s.height / s.width + 4, 68, 68 * s.height / s.width); }
    if (r === 2) g.drawImage(bit('knee', n), 0, 24, 55, 54, x - 31, y - 31, 62, 60.9);
  }
  Sc.dress = {
    enter: function () { V.banners = null; V.cheer = [0, 0]; this.t = 0; this.glad = 0; },
    tick: function () { V.t += 1 / 60; this.t += 1 / 60; this.glad = Math.max(0, this.glad - 1 / 60); },
    draw: function (g) {
      var A = Sc.A, m = D().me, t = Sc.league()[D().team], me = t.players[0], self = this, hop = this.glad > 0.8 ? Math.sin((1.3 - this.glad) / 0.5 * Math.PI) * 26 : 0; V.backdrop(g); Sc.wash(g, 0.62); Sc.head(g, '내 선수 꾸미기');
      function set(f) { f(); self.glad = 1.3; S.play('click'); VB.Store.save(); }
      U.paper(g, 40, 100, 400, 500); U.text(g, me.name, 240, 138, 29, t.color, { font: 'title', max: 330 }); g.fillStyle = 'rgba(84,48,24,.2)'; g.beginPath(); g.ellipse(240, 486, 88, 16, 0, 0, 6.3); g.fill(); Sc.fig(g, me, t.color, this.glad ? 'cheer' : 'ready', 234, 486 - hop, this.glad ? 1.55 : 1.8, 1, { joy: this.glad > 0, open: this.glad > 0 });
      if (U.button(g, 'la', 58, 290, 60, 60, '', 'white', { draw: function (g, x, y) { U.icon(g, 'left', x + 30, y + 29, 11, NAVY); } })) set(function () { m.look = (m.look + 7) % 8; });
      if (U.button(g, 'lb', 362, 290, 60, 60, '', 'white', { draw: function (g, x, y) { U.icon(g, 'right', x + 30, y + 29, 11, NAVY); } })) set(function () { m.look = (m.look + 1) % 8; });
      if (U.button(g, 'plain', 58, 522, 170, 60, '원래대로', 'white', { size: 25, off: !m.dye.join('').replace(/0/g, '') })) set(function () { m.dye = [0, 0, 0]; });
      if (U.button(g, 'done', 240, 522, 182, 60, '다 됐어요', 'yellow', { size: 27 })) A.go('book');
      U.paper(g, 456, 100, 784, 500);
      ROWS.forEach(function (r, i) {
        var y = 112 + i * 160; if (i) { g.strokeStyle = 'rgba(120,90,60,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(480, y - 1); g.lineTo(1216, y - 1); g.stroke(); } U.text(g, r[0], 482, y + 22, 25, K.blue, { font: 'title', align: 'left' });
        VB.DYE[r[1]].forEach(function (c, n) {
          var on = m.dye[i] === n, x = 476 + n * 83; if (U.button(g, 'dy' + i + n, x, y + 41, 79, 106, '', on ? 'yellow' : 'white', { draw: function (g, x, yy) { sample(g, i, n, x + 39, yy + 42, m.look); U.text(g, i || n ? c[0] : '원래', x + 39, yy + 89, 18, NAVY, { max: 70 }); } })) set(function () { m.dye = m.dye.slice(); m.dye[i] = n; });
          if (on) { g.save(); g.fillStyle = K.blue; g.strokeStyle = K.ink; g.lineWidth = 2; g.beginPath(); g.arc(x + 69, y + 48, 13, 0, 6.3); g.fill(); g.stroke(); U.icon(g, 'check', x + 69, y + 48, 7, '#FFFAF0'); g.restore(); }
        });
      });
    }, back: function () { Sc.A.go('book'); }
  };
})(this.VB = this.VB || {});
