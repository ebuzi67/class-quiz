// 이야기 탐정단: 화면 자리. 숫자는 모두 여기서 정해요(px). 검사: tools/story-detective/layout_test.js
(function (root) {
  "use strict";
  const clamp = (a, v, b) => Math.max(a, Math.min(v, b)), r = Math.round, box = (x, y, w, h) => [r(x), r(y), r(w), r(h)];
  // fs 글자 크기, m 바깥 여백, b 위쪽 둥근 단추의 크기
  function base(w, h) {
    const small = Math.min(w, h) < 700, tall = h > w;
    return { w, h, small, tall, fs: small ? 20 : clamp(23, Math.min(w / (tall ? 33 : 53), h / (tall ? 53 : 33)), 34), m: small ? 10 : 16, b: small ? 50 : clamp(56, Math.min(w, h) * .07, 72) };
  }
  // 위쪽 줄: 뒤로, 제목, 오른쪽 단추 n개
  function bar(B, n) {
    const { w, m, b } = B, L = { back: box(m, m * .6, b, b) };
    for (let i = 0; i < n; i++) L["b" + i] = box(w - m - (n - i) * b - (n - 1 - i) * 8, m * .6, b, b);
    L.title = box(m * 2 + b, m * .6, w - m * 4 - b - n * (b + 8), b); L.top = r(m * .6 + b + m * .7); return L;
  }
  // 글자 줄을 세로로 쌓아요. 자리가 모자라면 글자를 조금 줄여요. 돌려주는 것: { fs, rows: [네모], bottom, ok }
  function stack(texts, x, y, w, h, o) {
    const { gap, padX, padY, least, lh = 1.4, min = 15, font } = o; let fs = o.fs;
    for (; ; fs -= .5) {
      const hs = texts.map((t) => Math.max(least, root.Type.lines(t, (w - padX * 2) / fs, font).length * fs * lh + padY * 2)), sum = hs.reduce((a, v) => a + v, 0) + gap * (texts.length - 1);
      if (sum <= h || fs <= min) { let yy = y; const rows = hs.map((v) => { const q = box(x, yy, w, v); yy += v + gap; return q; }); return { fs, rows, bottom: r(yy - gap), ok: sum <= h + 1 }; }
    }
  }
  // ── 사건 화면 ── 가로: 왼쪽 글, 오른쪽 인물 / 세로: 위 인물, 가운데 글. 아래는 늘 콕이
  function play(w, h, o) {
    const B = base(w, h), { small, tall, fs, m } = B, L = { ...B, ...bar(B, 4) }, top = L.top, W = w - m * 2;
    const th = r(tall ? clamp(small ? 216 : 214, h * .185, 300) : clamp(small ? 116 : 148, h * .19, 210)); L.tray = box(m, h - m * .6 - th, W, th);
    const room = L.tray[1] - top - m * .7;
    if (tall) { const sh = r(room * (small ? .47 : .48)); L.say = box(m, top, W, sh); L.text = box(m, top + sh + m * .7, W, room - sh - m * .7); }
    else { const half = (w - m * 3) / 2; L.text = box(m, top, half, room); L.say = box(m * 2 + half, top, half, room); }
    { // 글: 문단 갈피 셋, 낱말, 듣기, 문장, 아래 그림
      const [x, y, pw, ph] = L.text, p = small ? 9 : 14, t = r(clamp(48, fs * 2.25, 68)), cw = pw - p * 2, k = [1, 1, 1, .92, .92], sum = k.reduce((a, v) => a + v, 0), un = (cw - 6 * 4) / sum; let xx = x + p;
      ["p1", "p2", "p3", "words", "listen"].forEach((n, i) => { L[n] = box(xx, y + p, un * k[i], t); xx += un * k[i] + 6; });
      L.sent = box(x + p, y + p + t + 8, cw, ph - p * 2 - t - 8);
    }
    { // 인물: 이름 갈피, 콕이의 물음, 무대
      const [x, y, pw, ph] = L.say, p = small ? 9 : 14, n = Math.max(1, o && o.people || 3), t = r(small ? 52 : clamp(58, fs * 2.7, 84)), cw = pw - p * 2, tw = (cw - 8 * (n - 1)) / n, ask = r(fs * 1.95), hb = 50;
      for (let i = 0; i < n; i++) L["who" + i] = box(x + p + i * (tw + 8), y + p, tw, t);
      L.hear = box(x + pw - p - hb, y + p + t + 4 + (ask - 48) / 2, hb, 48); L.ask = box(x + p + 4, y + p + t + 4, cw - hb - 12, ask);
      L.stage = box(x + p, y + p + t + ask + 8, cw, ph - p * 2 - t - ask - 8);
      const [sx, sy, sw, sh] = L.stage, aw = r(Math.min(sw * (small ? .27 : .31), sh * .72)), ah = r(Math.min(sh - 10, aw * 1.45));
      L.actor = box(sx + 6, sy + sh - ah - 6, aw, ah); L.talk = box(sx + aw + 22, sy + 14, sw - aw - 34, sh - 26);
      L.whole = box(x + p, y + p, cw, ph - p * 2); // 물어볼 친구 찾기에서는 통째로 써요
      { const [a, c, ww, hh] = L.whole, kh = Math.min(hh * .62, ww * .42), kw = kh * 1.02; L.leadKoki = box(a + 8, c + hh - kh - 8, kw, kh); L.leadAsk = hh > ww * .62 ? box(a + 16, c + 16, ww - 32, hh - kh - 34) : box(a + kw + 24, c + 16, ww - kw - 40, hh - 32); }
    }
    { // 콕이: 그림과 도움 단추, 콕이의 말, 들고 있는 문장(하나나 둘), 도장
      const [x, y, tw, hh] = L.tray, p = 9, s = o && o.slots || 1, st = o && o.stamps || 0, hb = 48;
      if (tall) {
        const kw = r(clamp(92, tw * .17, 150)), row1 = r((hh - p * 3) * .48), row2 = hh - p * 3 - row1, sw = st ? r(clamp(150, tw * .27, 230)) : 0;
        L.koki = box(x + p, y + 4, kw, hh - hb - p - 6); L.help = box(x + p, y + hh - hb - p, kw, hb); const cx = x + p * 2 + kw, cw = tw - kw - p * 3;
        L.msg = box(cx, y + p, cw, row1); const slw = cw - (st ? sw + p : 0), sh = (row2 - (s - 1) * 6) / s; for (let i = 0; i < s; i++) L["slot" + i] = box(cx, y + p * 2 + row1 + i * (sh + 6), slw, sh);
        const stH = (row2 - (st - 1) * 6) / Math.max(1, st); for (let i = 0; i < st; i++) L["stamp" + i] = box(cx + cw - sw, y + p * 2 + row1 + i * (stH + 6), sw, stH);
      } else {
        const kw = r(clamp(88, hh * .82, 170)), sw = st ? r(clamp(150, tw * .15, 240)) : 0, cx = x + p * 2 + kw, cw = tw - kw - p * 3 - (st ? sw + p : 0), mw = r(cw * (s === 2 ? .38 : .5));
        L.koki = box(x + p, y + 3, kw, hh - hb - p - 4); L.help = box(x + p, y + hh - hb - p, kw, hb); L.msg = box(cx, y + p, mw, hh - p * 2);
        const slw = cw - mw - p, sh = (hh - p * 2 - (s - 1) * 6) / s; for (let i = 0; i < s; i++) L["slot" + i] = box(cx + mw + p, y + p + i * (sh + 6), slw, sh);
        const stH = (hh - p * 2 - (st - 1) * 6) / Math.max(1, st); for (let i = 0; i < st; i++) L["stamp" + i] = box(x + tw - p - sw, y + p + i * (stH + 6), sw, stH);
      }
    }
    return L;
  }
  const sentences = (L, texts) => { const [x, y, w, h] = L.sent; return stack(texts, x, y, w, h, { fs: L.fs, gap: L.small ? 6 : 8, padX: L.small ? 13 : 18, padY: L.small ? 9 : 13, least: 48 }); };
  const bubbles = (L, texts) => { const [x, y, w, h] = L.talk, s = stack(texts, x, y, w, h, { fs: L.fs, gap: L.small ? 16 : 22, padX: L.small ? 14 : 20, padY: L.small ? 9 : 14, least: 52 }); const free = h - (s.bottom - y), d = r(Math.min(free * .32, 60)); s.rows.forEach((q) => { q[1] += d; }); s.bottom += d; return s; };
  // ── 마지막 장 ── 책장(그림과 빈칸 셋), 콕이의 물음과 카드 셋, 새로 알게 된 말
  function ending(w, h) {
    const B = base(w, h), { small, tall, m, fs } = B, L = { ...B, ...bar(B, 2) }, top = L.top, W = w - m * 2, H = h - top - m;
    if (tall) { L.page = box(m, top, W, H * .56); L.side = box(m, top + H * .56 + m * .7, W, H * .44 - m * .7); } else { const pw = r((w - m * 3) * .54); L.page = box(m, top, pw, H); L.side = box(m * 2 + pw, top, w - m * 3 - pw, H); }
    { const [x, y, pw, ph] = L.page, p = small ? 14 : 22, bh = r(Math.max(48, Math.min(fs * 2.4, ph * .14))), gap = 6, foot = bh * 3 + gap * 2; L.pic = box(x + p, y + p, pw - p * 2, ph - p * 2 - foot - 10); for (let i = 0; i < 3; i++) L["blank" + i] = box(x + p, y + ph - p - foot + i * (bh + gap), pw - p * 2, bh); const tl = r(Math.min(foot, fs * 6.4)); L.tale = box(x + p, y + ph - p - tl, pw - p * 2, tl); L.film = box(x + p, y + p, pw - p * 2, ph - p * 2 - tl - 10); } // film은 되살아난 뒤의 그림 자리
    { const [x, y, sw, sh] = L.side, p = small ? 10 : 14, kh = r(Math.min(sh * .3, tall ? 150 : 190)), kw = r(kh * .95), note = r(Math.max(fs * 4.6, sh * .24)), ch = (sh - kh - note - p * 4 - 12) / 3;
      L.koki = box(x + p, y + p, kw, kh); L.msg = box(x + p + kw + 18, y + p, sw - p * 2 - kw - 18, kh);
      if (tall) { const nw = r(sw * (small ? .5 : .42)); const hh = sh - kh - p * 3, c = (hh - 12) / 3; L.note = box(x + sw - p - nw, y + kh + p * 2, nw, hh); for (let i = 0; i < 3; i++) L["card" + i] = box(x + p, y + kh + p * 2 + i * (c + 6), sw - nw - p * 3, c); }
      else { for (let i = 0; i < 3; i++) L["card" + i] = box(x + p, y + kh + p * 2 + i * (ch + 6), sw - p * 2, ch); L.note = box(x + p, y + sh - p - note, sw - p * 2, note); }
      const y0 = y + kh + p * 2, hh = sh - kh - p * 3, bb = r(clamp(52, fs * 2.6, 78)); L.prize = box(x + p, y0, sw - p * 2, hh - bb - p); L.go0 = box(x + p, y + sh - p - bb, (sw - p * 3) / 2, bb); L.go1 = box(x + p * 2 + (sw - p * 3) / 2, y + sh - p - bb, (sw - p * 3) / 2, bb); }
    return L;
  }
  // ── 시작 화면 ──
  function title(w, h) { const B = base(w, h), { tall } = B, nw = tall ? w * .9 : Math.min(w * .7, h * 1.12), nh = nw * .2, bw = r(clamp(230, Math.min(w * (tall ? .5 : .36), h * .5), 460)), bh = r(bw * .52); return { ...B, name: box((w - nw) / 2, h * (tall ? .1 : .045), nw, nh), sub: box((w - Math.min(w * .8, B.fs * 13.5)) / 2, h * (tall ? .1 : .045) + nh + 2, Math.min(w * .8, B.fs * 13.5), Math.max(B.fs * 2.2, 40)), start: box((w - bw) / 2, h - bh - h * (tall ? .1 : .055), bw, bh), koki: box((w + bw) / 2 + (tall ? -bw * .06 : 10), h - bh * 1.12 - h * (tall ? .095 : .045), bh * 1.02, bh * 1.12), sound: box(w - B.m - B.b, B.m * .6, B.b, B.b) }; }
  // ── 서가 ── 책 세 권
  function shelf(w, h) {
    const B = base(w, h), { tall, m, fs, b } = B, L = { ...B, ...bar(B, 1) }, foot = r(Math.max(b, 52)), y0 = L.top, H = h - y0 - foot - m * 2;
    if (tall) { const rh = H / 3; for (let i = 0; i < 3; i++) { const bh = rh - 12, bw = bh * .8; L["book" + i] = box(m + 10, y0 + i * rh + 6, w - m * 2 - 20, bh); L["cover" + i] = box(m + 26, y0 + i * rh + 10, bw, bh - 8); L["label" + i] = box(m + 44 + bw, y0 + i * rh + (rh - Math.min(bh * .7, fs * 5.2)) / 2, w - m * 2 - 84 - bw, Math.min(bh * .7, fs * 5.2)); } }
    else { const cw = (w - m * 4) / 3, lh = r(fs * 4.1); for (let i = 0; i < 3; i++) { const x = m + i * (cw + m), bh = H - lh - 6, bw = Math.min(cw * .86, bh * .84); L["book" + i] = box(x, y0, cw, H); L["cover" + i] = box(x + (cw - bw) / 2, y0 + 4, bw, bh - 4); L["label" + i] = box(x + cw * .06, y0 + bh + 6, cw * .88, lh); } }
    L.again = box(m, h - foot - m, Math.min(w * .42, fs * 11), foot); L.hint = box(m + Math.min(w * .42, fs * 11) + 12, h - foot - m, w - m * 2 - 12 - Math.min(w * .42, fs * 11), foot); return L;
  }
  root.Layout = { base, stack, play, sentences, bubbles, ending, title, shelf, clamp, SCREENS: [[1280, 800], [1180, 820], [1024, 768], [962, 601], [800, 1280], [820, 1180], [768, 1024], [601, 962], [1366, 657], [1920, 900]] };
})(typeof window !== "undefined" ? window : globalThis);
