/* 관절 인형 그리기. 흰 유니폼 그림에 팀 색을, 살색 그림에 얼굴과 같은 색을 입혀요. 한 번 입힌 조각은 기억해 둬요. */
(function (VB) {
  'use strict';
  var D = Math.PI / 180, U = 4, cache = {}, count = 0, G = VB.DYE;
  function make(w, h) { var c = VB.newCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h))); return c; }
  function tint(img, color, more) {
    var c = make(img.width, img.height), g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    if (color || more) { g.globalCompositeOperation = 'multiply'; if (color) { g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); } if (more) { g.fillStyle = more; g.fillRect(0, 0, c.width, c.height); } g.globalCompositeOperation = 'destination-in'; g.drawImage(img, 0, 0); }
    return c;
  }
  var FAR = '#D9CCC6', heads = {};
  // 그림의 한쪽에만 색을 입혀요. pts는 색을 입힐 자리(그림의 점)
  var UPPER = [[0, 0], [107, 0], [107, 42], [104, 44], [92, 53], [80, 58], [65, 58], [52, 55], [40, 49], [30, 44], [20, 42], [10, 40], [3, 35], [0, 34]], KNEE = [[0, 0], [55, 0], [55, 92], [0, 92]]; // 신발은 밑창 위로, 다리는 양말 위로
  function dyed(img, color, pts) {
    var c = make(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0); if (!color) return c;
    g.save(); g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); g.clip(); g.drawImage(tint(img, color), 0, 0); g.restore(); return c;
  }
  // 얼굴. 머리카락만 따로 떼어 둔 그림에 색을 입혀 위에 덮어요
  function face(look, joy, n) {
    var nm = look + (joy ? '_joy' : '_calm'), im = VB.Img['head/' + nm], id = nm + n, c, g; if (!n) return im; if (heads[id]) return heads[id];
    c = make(im.width, im.height); g = c.getContext('2d'); g.drawImage(im, 0, 0); g.drawImage(tint(VB.Img['hair/' + nm], G.hair[n][1]), 0, 0); return heads[id] = c;
  }
  // 한 선수의 조각 한 벌
  function kit(info, color, face) {
    var dy = info.dye || [0, 0, 0], id = info.look + '|' + color + '|' + info.no + '|' + face + '|' + dy[1] + dy[2]; if (cache[id]) return cache[id]; if (++count > 160) { cache = {}; count = 1; } // 색을 이것저것 골라 봐도 기억이 넘치지 않게
    var P = VB.PARTS, I = VB.Img, skin = P.heads[info.look].skin, k = { near: {}, far: {} }, n, side;
    if (!I.ready) return null;
    for (side in k) for (n in P.body) {
      var b = P.body[n], more = side === 'far' ? FAR : null, base = null, l, img, uni = n === 'torso' || n === 'arm';
      for (l = 0; l < b.l.length; l++) {
        var q = b.l[l]; img = I['body/' + n + '_' + q]; if (q === 'u' && n === 'shoe') img = dyed(img, G.gear[dy[1]][1], UPPER); if (q === 'u' && n === 'shin') img = dyed(img, G.gear[dy[2]][1], KNEE); img = tint(img, q === 's' ? skin : q === 'c' || uni ? color : null, more);
        if (!base) base = make(img.width, img.height); base.getContext('2d').drawImage(img, 0, 0);
      }
      if (n === 'torso') { // 등번호. 왼쪽을 볼 때 글자가 뒤집히지 않게 미리 뒤집어 써요
        var g = base.getContext('2d'); g.save(); g.translate(91 * 0.165 * U, 196 * 0.165 * U); if (face < 0) g.scale(-1, 1); g.rotate(-2 * D * face);
        g.font = '72px VBTitle, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (info.no > 9) g.scale(0.72, 1); g.fillStyle = '#FFFAF0'; g.fillText(String(info.no), 0, 4); g.restore();
      }
      k[side][n] = base;
    }
    cache[id] = k; return k;
  }
  function limb(g, img, b, x, y, ang) { // 위 관절을 (x,y)에 두고 각도만큼 돌려 그려요. 아래 관절 자리를 돌려줘요
    var dx = b.b[0] - b.a[0], dy = b.b[1] - b.a[1], own = Math.atan2(dx, dy), th = -(ang * D - own), c = Math.cos(th), s = Math.sin(th);
    g.save(); g.translate(x, y); g.rotate(th); g.scale(1.1, 1); g.drawImage(img, -b.a[0], -b.a[1], img.width / U, img.height / U); g.restore();
    return [x + dx * c - dy * s, y + dx * s + dy * c];
  }
  function joint(b, x, y, ang) { var dx = b.b[0] - b.a[0], dy = b.b[1] - b.a[1], own = Math.atan2(dx, dy), th = -(ang * D - own), c = Math.cos(th), s = Math.sin(th); return [x + dx * c - dy * s, y + dx * s + dy * c]; }

  /* o: {x, y(발이 닿는 곳), s, face, a(각도 12개), info, color, joy, fist, open, alpha, held(g): 가까운 손에 든 것. 손목이 (0,0)이에요} */
  function draw(g, o) {
    var B = VB.PARTS.body, K = kit(o.info, o.color, o.face); if (!K) return;
    var a = o.a, N = K.near, F = K.far, hx = 0, hy = 0;
    // 발이 바닥에 닿게 엉덩이 높이를 정해요
    function foot(u, l) { var k = joint(B.thigh, 0, 0, u), e = joint(B.shin, k[0], k[1], l); return e[1]; }
    var low = Math.max(foot(a[6], a[7]), foot(a[8], a[9])) + 13.5;
    g.save(); g.translate(o.x, o.y - low * o.s); g.scale(o.s * o.face, o.s); if (o.alpha != null) g.globalAlpha = o.alpha;
    // 몸통 자리: 엉덩이 관절에서 위로
    var tb = B.torso, th = a[0] * D, ct = Math.cos(th), st = Math.sin(th);
    function onT(px, py) { var dx = px - tb.a[0], dy = py - tb.a[1]; return [hx + dx * ct - dy * st, hy + dx * st + dy * ct]; }
    var shN = onT(9.4, 18.2), shF = onT(15.5, 18.4), nk = onT(14.6, 9.4);
    function arm(K2, sh, u, l, fist, far) {
      var e = joint(B.arm, sh[0], sh[1], u), w = joint(B.fore, e[0], e[1], l);
      if (!far && o.held) { g.save(); g.translate(w[0], w[1]); o.held(g); g.restore(); }
      if (!fist) limb(g, o.open ? K2.open : K2.hand, o.open ? B.open : B.hand, w[0], w[1], l);
      else if (!far) limb(g, K2.fist, B.fist, w[0], w[1], l);
      limb(g, K2.fore, B.fore, e[0], e[1], l); limb(g, K2.arm, B.arm, sh[0], sh[1], u);
    }
    function leg(K2, u, l, f, dx) {
      var k = joint(B.thigh, hx + dx, hy, u), e = joint(B.shin, k[0], k[1], l);
      g.save(); g.translate(e[0], e[1]); g.rotate(f * D); g.drawImage(K2.shoe, -B.shoe.a[0], -B.shoe.a[1], K2.shoe.width / U, K2.shoe.height / U); g.restore();
      limb(g, K2.thigh, B.thigh, hx + dx, hy, u); limb(g, K2.shin, B.shin, k[0], k[1], l);
    }
    arm(F, shF, a[2], a[3], o.fist, true);
    leg(F, a[6], a[7], a[10], 2.2); leg(N, a[8], a[9], a[11], -1.4);
    g.save(); g.translate(hx, hy + 3); g.rotate(th); g.drawImage(N.torso, -tb.a[0], -tb.a[1], N.torso.width / U, N.torso.height / U); g.restore();
    var hd = VB.PARTS.heads[o.info.look][o.joy ? 'joy' : 'calm'], hi = face(o.info.look, o.joy, (o.info.dye || [0])[0]);
    function head() { g.save(); g.translate(nk[0], nk[1] + 3); g.rotate((a[0] * 0.35 + a[1] * 0.8) * D); g.drawImage(hi, -hd.a[0], -hd.a[1], hd.w, hd.h); g.restore(); }
    if (a[4] > 105) { arm(N, shN, a[4], a[5], o.fist, false); head(); } else { head(); arm(N, shN, a[4], a[5], o.fist, false); }
    g.restore();
  }
  VB.Puppet = { draw: draw, clear: function () { cache = {}; count = 0; }, tint: tint, face: face, shoe: function (n) { return dyed(VB.Img['body/shoe_u'], G.gear[n][1], UPPER); }, knee: function (n) { return dyed(VB.Img['body/shin_u'], G.gear[n][1], KNEE); } };
})(this.VB = this.VB || {});
