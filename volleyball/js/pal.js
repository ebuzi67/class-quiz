/* 맞대결하는 친구의 마스코트 그림. 두 기기가 서로 고른 그림을 작게 줄여 바로 주고받아요.
   가는 길: 1초마다 보내는 인사(hi)에 '내 그림의 표'를 붙여요 → 처음 보는 표면 친구가 한 조각씩 달라고 해요(want) → 달라고 한 조각만 보내요(part).
   그래서 끊겼다 이어져도, 중간에 바꿔도 저절로 맞고, 경기 소식이 밀리지 않아요. 그림을 모르는 옛 앱에는 아무것도 가지 않아요.
   받은 그림은 화면에만 있고 어디에도 저장하지 않아요. 방에서 나가거나 친구가 나가면 지워요. */
(function (VB) {
  'use strict';
  var L = { pic: null, SIZE: 192, PART: 8000, MAX: 200000, WAIT: 900 }, KIND = { webp: 1, png: 1 }, mine = null, made = null, got = null, bad = {}, turn = 0;
  function sum(s) { var h = 2166136261, i; for (i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); }
  function whole(n, a, b) { return n >= a && n <= b && n === Math.floor(n); }

  // ---------- 보내는 쪽 ----------
  function make(pic) { // 사파리처럼 webp를 못 만드는 브라우저는 png로, 너무 크면 한 번 더 줄여요
    for (var n = L.SIZE; n >= 96; n -= 48) {
      var c = VB.newCanvas(n, n), g = c.getContext('2d'), m; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(pic, 0, 0, n, n);
      m = /^data:image\/(webp|png);base64,(.+)$/.exec(c.toDataURL('image/webp', 0.85)); if (m && m[2].length <= L.MAX) return { k: m[1], s: m[2], i: sum(m[1] + m[2]), n: Math.ceil(m[2].length / L.PART) };
    } return null;
  }
  // 인사에 붙이는 표: 없으면 null(동물이에요)
  L.tag = function () { var p = VB.Mascot.pic; if (p !== made) { made = p; mine = null; if (p) try { mine = make(p); } catch (e) { } } return mine ? { i: mine.i, k: mine.k, n: mine.n, z: mine.s.length } : null; };
  L.give = function (m, send) { if (L.tag() && m.i === mine.i && whole(m.p, 0, mine.n - 1)) send({ t: 'part', i: mine.i, p: m.p, s: mine.s.substr(m.p * L.PART, L.PART) }); };

  // ---------- 받는 쪽 ----------
  function ask(send) { got.at = Date.now(); send({ t: 'want', i: got.i, p: got.list.length }); }
  L.clear = function () { turn++; got = null; L.pic = null; };
  L.hear = function (o, send) { // 친구의 표
    if (!o || typeof o !== 'object' || typeof o.i !== 'string' || !/^[0-9a-z]{1,8}$/.test(o.i) || KIND[o.k] !== 1 || !whole(o.z, 40, L.MAX) || o.n !== Math.ceil(o.z / L.PART) || bad[o.i]) { if (got || L.pic) L.clear(); return; }
    if (got && got.i === o.i) { if (!got.done && Date.now() - got.at > L.WAIT) ask(send); return; } // 조각이 안 오면 다시 달라고 해요
    L.clear(); got = { i: o.i, k: o.k, n: o.n, z: o.z, list: [], done: false }; ask(send);
  };
  L.take = function (m, send) {
    if (!got || got.done || m.i !== got.i || m.p !== got.list.length) return; var last = m.p === got.n - 1;
    if (typeof m.s !== 'string' || m.s.length !== (last ? got.z - L.PART * (got.n - 1) : L.PART) || !/^[A-Za-z0-9+\/]+={0,2}$/.test(m.s)) { drop(); return; }
    got.list.push(m.s); if (last) open(); else ask(send);
  };
  function drop() { bad[got.i] = 1; L.clear(); } // 이상한 그림은 다시 달라고 하지 않고 동물을 보여 줘요
  // 그림을 열어 보기 전에, 파일 앞머리에 적힌 크기부터 봐요
  function size(k, b) {
    function u(i) { return b.charCodeAt(i); } if (k === 'png') return b.slice(0, 8) === '\x89PNG\r\n\x1a\n' && b.slice(12, 16) === 'IHDR' && !u(16) && !u(17) && !u(20) && !u(21) ? [u(18) * 256 + u(19), u(22) * 256 + u(23)] : null;
    if (b.slice(0, 4) !== 'RIFF' || b.slice(8, 12) !== 'WEBP') return null; var t = b.slice(12, 16);
    if (t === 'VP8X') return [1 + u(24) + u(25) * 256 + u(26) * 65536, 1 + u(27) + u(28) * 256 + u(29) * 65536];
    if (t === 'VP8L') return [1 + (u(21) | (u(22) & 63) << 8), 1 + (u(22) >> 6 | u(23) << 2 | (u(24) & 15) << 10)];
    if (t === 'VP8 ') return [u(26) | (u(27) & 63) << 8, u(28) | (u(29) & 63) << 8]; return null;
  }
  function fits(w, h) { return w >= 16 && h >= 16 && w <= 256 && h <= 256; }
  function open() {
    var s = got.list.join(''), q = null, me = ++turn, im; got.done = true; got.list = []; if (sum(got.k + s) !== got.i) { drop(); return; }
    try { q = size(got.k, window.atob(s.slice(0, 48))); } catch (e) { } if (!q || !fits(q[0], q[1])) { drop(); return; }
    im = new Image(); im.onerror = function () { if (me === turn) drop(); };
    im.onload = function () { if (me !== turn) return; try { var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, c; if (!fits(w, h)) { drop(); return; } c = VB.newCanvas(L.SIZE, L.SIZE); c.getContext('2d').drawImage(im, 0, 0, L.SIZE, L.SIZE); L.pic = c; } catch (e) { drop(); } };
    im.src = 'data:image/' + got.k + ';base64,' + s;
  }
  L.size = size; VB.Pal = L;
})(this.VB = this.VB || {});
