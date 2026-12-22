// 우리 동네 장터 지도: 화면마다 자리 계산. 크기가 다른 태블릿에서도 서로 겹치지 않게 한 곳에서 숫자로 정해요.
// 돌려주는 값은 { 이름: [x, y, 너비, 높이] }. 검사 도구(tools/market-map/layout_test.js)가 여러 화면 크기로 겹침을 확인해요.
(function () {
  "use strict";
  const MAP = 1368 / 1188, REGION = 1500 / 1080, clamp = (a, v, b) => Math.max(a, Math.min(v, b)), r = Math.round;
  const unit = (w, h) => clamp(13, Math.min(w, h) / 40, 26); // 글자와 단추의 기본 크기
  const box = (x, y, w, h) => [r(x), r(y), r(w), r(h)];
  function base(w, h) { const u = unit(w, h), p = clamp(8, u * .6, 18), b = clamp(54, u * 3.7, 88); return { u, p, b, tall: h > w }; }
  // 위쪽 줄: 뒤로, 제목, 소리
  const bar = (w, B) => ({ back: box(B.p, B.p, B.b, B.b), sound: box(w - B.p - B.b, B.p, B.b, B.b), title: box(B.p * 2 + B.b, B.p, w - (B.p * 2 + B.b) * 2, B.b) });

  function map(w, h) {
    const B = base(w, h), { p, b, u } = B, btn = clamp(66, u * 4.6, 104);
    if (!B.tall) {
      const side = clamp(284, w * .29, 440), rb = clamp(52, side * .2, b), mw = Math.min(w - side - p * 3, (h - p * 2) * MAP), mh = mw / MAP, x = p + mw + p, sw = w - x - p, y1 = p + b + p, yb = h - p - btn, lg = clamp(150, u * 10.4, 260), st = clamp(56, u * 3.7, 86);
      return { map: box(p, (h - mh) / 2, mw, mh), back: box(x, p, rb, b), sound: box(x + sw - rb, p, rb, b), found: box(x + rb + p / 2, p, sw - rb * 2 - p, b), clue: box(x, y1, sw, yb - p - lg - p - y1), legend: box(x, yb - p - lg, sw, lg), go: box(x, yb, sw, btn), u, st };
    }
    const top = p + b + p, mw = Math.min(w - p * 2, (h * .56) * MAP), mh = mw / MAP, y = top + mh + p, left = (w - p * 3) * .6, rest = h - y - p;
    return { back: box(p, p, b, b), found: box(p * 2 + b, p, w - (p * 2 + b) * 2, b), sound: box(w - p - b, p, b, b), map: box((w - mw) / 2, top, mw, mh), clue: box(p, y, left, rest - btn - p), legend: box(p * 2 + left, y, w - p * 3 - left, rest), go: box(p, h - p - btn, left, btn), u, st: 0 };
  }
  function buy(w, h) {
    const B = base(w, h), { p, b, u } = B, L = { ...bar(w, B), u }, y0 = p + b + p, btn = clamp(66, u * 4.6, 104);
    if (!B.tall) {
      const g = clamp(92, h * .165, 170), lw = (w - p * 3) * .7, rw = w - p * 3 - lw, y1 = y0 + g + p, rest = h - y1 - p, gh = rest * .56, x2 = p * 2 + lw;
      return { ...L, news: box(p, y0, w - p * 2, g), goods: box(p, y1, lw, gh), menus: box(p, y1 + gh + p, lw, rest - gh - p), purse: box(x2, y1, rw, rest - btn - p), go: box(x2, h - p - btn, rw, btn) };
    }
    const g = clamp(112, h * .125, 190), rest = h - y0 - g - p * 2, gh = rest * .36, ph = clamp(130, rest * .23, 260), y1 = y0 + g + p, half = (w - p * 3) * .56;
    return { ...L, news: box(p, y0, w - p * 2, g), goods: box(p, y1, w - p * 2, gh), menus: box(p, y1 + gh + p, w - p * 2, rest - gh - ph - p * 2), purse: box(p, h - p - ph, half, ph), go: box(p * 2 + half, h - p - ph + (ph - btn) / 2, w - p * 3 - half, btn) };
  }
  function trade(w, h) {
    const B = base(w, h), { p, b, u } = B, L = { ...bar(w, B), u }, y0 = p + b + p, btn = clamp(66, u * 4.6, 104);
    if (!B.tall) {
      const side = clamp(330, w * .36, 560), ex = clamp(118, h * .19, 180), all = h - y0 - p, low = Math.min(w - side - p * 3, (all - ex - p) * REGION);
      if (low > (w - side - p * 3) * .86) { const mh = low / REGION, x = p * 2 + low; return { ...L, region: box(p, y0, low, mh), extras: box(p, y0 + mh + p, low, all - mh - p), info: box(x, y0, w - x - p, all) }; } // 세로가 길면 물건을 지도 아래에
      const mw = Math.min(w - side - p * 3, all * REGION), mh = mw / REGION, x = p + mw + p, sw = w - x - p;
      return { ...L, region: box(p, y0 + (all - mh) / 2, mw, mh), info: box(x, y0, sw, all - ex - p), extras: box(x, h - p - ex, sw, ex) };
    }
    const mw = Math.min(w - p * 2, h * .42 * REGION), mh = mw / REGION, ex = clamp(100, h * .12, 170), y1 = y0 + mh + p;
    return { ...L, region: box((w - mw) / 2, y0, mw, mh), info: box(p, y1, w - p * 2, h - y1 - ex - p * 2), extras: box(p, h - p - ex, w - p * 2, ex) };
  }
  function shop(w, h) {
    const B = base(w, h), { p, b, u } = B, L = { ...bar(w, B), u }, y0 = p + b + p;
    const ct = B.tall ? h * .34 : h * .36, sh = h - ct - y0, q = clamp(58, u * 4.4, 104);
    if (!B.tall) { const gw = w * .3; return { ...L, awning: box(0, 0, w, clamp(74, h * .14, 130)), guest: box(w * .06, y0 + p, gw, sh - p), say: box(w * .06 + gw + p, y0 + p, w * .4, sh - p * 3), queue: box(w - p - w * .2, y0 + p, w * .2, sh - p * 3), counter: box(0, h - ct, w, ct), plates: box(p, h - ct + p, w - p * 2, ct - p * 2), q }; }
    const sy = sh * .3;
    return { ...L, awning: box(0, 0, w, clamp(74, h * .1, 120)), say: box(w * .44, y0 + sy + p, w * .56 - p, sh - sy - p * 3), queue: box(p, y0, w - p * 2, sy), guest: box(p, y0 + sy + p, w * .44 - p * 2, sh - sy - p), counter: box(0, h - ct, w, ct), plates: box(p, h - ct + p, w - p * 2, ct - p * 2), q };
  }
  function story(w, h) {
    const B = base(w, h), { p, b, u } = B, L = { ...bar(w, B), u }, y0 = p + b + p, btn = clamp(66, u * 4.6, 104), rest = h - y0 - btn - p * 2, bw = (w - p * 4) / 3, by = h - p - btn;
    const foot = { b1: box(p, by, bw, btn), b2: box(p * 2 + bw, by, bw, btn), b3: box(p * 3 + bw * 2, by, bw, btn) };
    if (!B.tall) { const lw = (w - p * 3) * .5; return { ...L, ...foot, choice: box(p, y0, lw, rest), guests: box(p * 2 + lw, y0, w - p * 3 - lw, rest), wide: box(p, y0, w - p * 2, rest) }; }
    const ch = (rest - p) * .46; return { ...L, ...foot, choice: box(p, y0, w - p * 2, ch), guests: box(p, y0 + ch + p, w - p * 2, rest - ch - p), wide: box(p, y0, w - p * 2, rest) };
  }
  function days(w, h) {
    const B = base(w, h), { p, b, u } = B, L = { ...bar(w, B), u }, y0 = p + b + p, low = clamp(72, u * 5, 112), rest = h - y0 - low - p * 3, third = clamp(158, (w - p * 4) * .27, 320), half = (w - p * 4 - third) / 2, foot = { book: box(p, h - p - low, half, low), mine: box(p * 2 + half, h - p - low, half, low), redo: box(p * 3 + half * 2, h - p - low, third, low) };
    const D = [0, 1, 2].map((i) => B.tall ? box(p, y0 + p + i * (rest + p) / 3, w - p * 2, (rest - p * 2) / 3) : box(p + i * (w - p) / 3, y0 + p, (w - p * 4) / 3, rest - p));
    return { ...L, ...foot, d0: D[0], d1: D[1], d2: D[2] };
  }
  function make(w, h) {
    const m = map(w, h), { p, b } = base(w, h), tall = h > w;
    if (!tall) { const [x, y, sw, ch] = m.clue, lg = m.legend; return { map: m.map, back: m.back, sound: m.sound, title: m.found, tip: box(x, y, sw, b * 1.25), tray: box(x, y + b * 1.25 + p, sw, lg[1] + lg[3] - y - b * 1.25 - p), go: m.go, u: m.u, st: m.st }; }
    const y = m.clue[1], btn = m.go[3], tw = (w - p * 3) * .5; return { map: m.map, back: m.back, sound: m.sound, title: m.found, tray: box(p, y, w - p * 2, h - y - btn - p * 2), tip: box(p, h - p - btn, tw, btn), go: box(p * 2 + tw, h - p - btn, w - p * 3 - tw, btn), u: m.u, st: 0 };
  }
  function title(w, h) {
    const B = base(w, h), { p } = B, sw = clamp(230, Math.min(w * .36, h * .56), 520);
    return { name: box(w * .04, h * (B.tall ? .09 : .105), w * .92, B.tall ? h * .2 : h * .2), start: box((w - sw) / 2, B.tall ? h * .31 : h * .31, sw, sw * .375), scene: box(0, h * .52, w, h * .46), u: B.u, p };
  }
  function book(w, h) { const B = base(w, h), { p, b } = B; return { ...bar(w, B), page: box(p, p * 2 + b, w - p * 2, h - b - p * 3), u: B.u }; }
  // 지도 그림 안에서 칸의 자리: 종이 여백 54, 칸 180 (그림은 1368×1188)
  const cell = (m, x, y) => { const k = m[2] / 1368; return [m[0] + (54 + x * 180) * k, m[1] + (54 + y * 180) * k, 180 * k, 180 * k]; };
  const cellAt = (m, px, py) => { const k = m[2] / 1368, x = Math.floor(((px - m[0]) / k - 54) / 180), y = Math.floor(((py - m[1]) / k - 54) / 180); return x >= 0 && y >= 0 && x < 7 && y < 6 ? [x, y] : null; };
  window.Layout = { map, buy, trade, shop, story, days, make, title, book, cell, cellAt };
})();
