// 반짝반짝 회로 공방: 회로판 자리 계산. 숫자는 모두 여기서 정해요(px). 검사: tools/circuit-workshop/layout_test.js
(function (root) {
  "use strict";
  const clamp = (a, v, b) => Math.max(a, Math.min(v, b)), r = Math.round, HIT = 72, DOT = 44, TALL = { bulb: [.92, .16], motor: [.36, .36], magnet: [.5, .5], cell: [.22, .22] }; // 누르는 자리 지름, 보이는 단자 지름
  const box = (x, y, w, h) => [r(x), r(y), r(w), r(h)];
  const base = (w, h) => { const m = Math.min(w, h); return { m, tall: h > w, u: clamp(14, m / 37, 26), p: r(clamp(6, m * .014, 14)), b: r(clamp(48, m * .086, 72)) }; };
  // 회로판 화면: 위쪽 줄, 건물 그림(place), 회로판(board), 아래쪽 말과 도움(talk). tray는 물건 칸의 수(없으면 0)
  function screen(w, h, tray) {
    const { m, tall, p, b, u } = base(w, h), top = p * 2 + b, th = r(tall ? clamp(tray ? 196 : 124, h * (tray ? .215 : .15), tray ? 270 : 190) : clamp(108, h * .185, 164)), L = { w, h, tall, p, b, u, edge: api.edge || 0 }, W = w - 2 * p, sw = L.edge;
    L.back = box(p, p, b, b); L.sound = box(w - p - b, p, b, b); L.reset = box(w - p * 2 - b * 2, p, b, b); L.title = box(p * 2 + b, p, w - p * 5 - b * 3, b); L.talk = box(p, h - p - th, W, th);
    const room = h - top - th - 2 * p;
    if (tall) { const ph = r(room * .27); L.place = box(p, top, W, ph); L.board = box(p, top + ph + p, W, room - ph - p); }
    else { const pw = r((w - 3 * p) * .27); L.place = box(p, top, pw, room); L.board = box(p * 2 + pw, top, w - 3 * p - pw, room); }
    // 건물 그림 칸: 부탁 종이(ask), 건물(house), 부탁하는 사람(folk)
    { const [x, y, pw, ph] = L.place; if (tall) { const aw = pw * .5; const fw = ph * .34; L.ask = box(x + 10, y + ph * .05, aw, ph * .5); L.askMid = box(x + 10, y + ph * .22, aw, ph * .56); L.folk = box(x + aw + 14, y + ph * .4, fw, ph * .6 - 5); L.house = box(x + aw + 18 + fw, y + 6, pw - aw - 26 - fw, ph - 12); L.pair = box(x + 12, y + ph * .56, aw - 4, ph * .43); } else { const ah = clamp(84, ph * .22, 130), fh = clamp(96, ph * .26, 170); L.ask = box(x + 8, y + 8, pw - 16, ah); L.house = box(x + 6, y + ah + 14, pw - 12, ph - ah - 22 - fh * .42); L.folk = box(x + 10, y + ph - fh - 4, fh * .6, fh); L.pair = box(x + fh * .6 + 14, y + ph - fh * .78 - 6, pw - fh * .6 - 24, fh * .78); } }
    // 말 상자: 읽어 주기(say), 글(text), 단추(act), 둘 가운데 고르는 단추(act1, act2), 도움 등(lamp), 물건 칸(t0..)
    const [x, y] = L.talk, pad = 14, lw = r(clamp(54, tall ? 66 : th * .56, 92)), lh = r(lw * 1.27), sb = r(clamp(48, u * 2.5, 60)), rowH = tray && tall ? th * .56 : th; L.lamp = box(x + W - pad - lw - sw, y + (rowH - lh) / 2 - 3, lw, lh); L.say = box(x + pad - 2, y + (rowH - sb) / 2, sb, sb); const tx = x + pad + sb + 4;
    if (tray && !tall) { const cw = Math.min(104, (W * .52) / tray), t0 = L.lamp[0] - 8 - cw * tray; for (let i = 0; i < tray; i++) L["t" + i] = box(t0 + i * cw, y + 12, cw - 6, th - 24); L.text = box(tx, y + 10, t0 - 10 - tx, th - 20); }
    else { L.text = box(tx, y + 10, L.lamp[0] - 8 - tx, rowH - (tray && tall ? 12 : 20)); if (tray) { const cw = (W - pad * 2 - sw) / tray, ty = y + rowH; for (let i = 0; i < tray; i++) L["t" + i] = box(x + pad + i * cw + 3, ty, cw - 6, th - rowH - 12); } }
    L.wide = box(tx, y + 10, L.lamp[0] - 8 - tx, th - 20);
    { const [a, c, tw, hh] = L.text, half = (tw - 8) / 2, up = r(hh * .42); L.text1 = box(a, c, tw, up); L.act1 = box(a, c + up + 2, half, hh - up - 2); L.act2 = box(a + half + 8, c + up + 2, half, hh - up - 2); }
    { const [a, c, tw, hh] = L.wide, up = r(hh * .42); if (tall) { L.text2 = box(a, c, tw, up); L.act = box(a + tw * .12, c + up, tw * .76, hh - up); } else { const aw = r(clamp(190, W * .23, 310)); L.text2 = box(a, c, tw - aw - 10, hh); L.act = box(a + tw - aw, c + (hh - Math.min(hh, 96)) / 2, aw, Math.min(hh, 96)); } }
    return L;
  }
  const bar = (w, B) => ({ back: box(B.p, B.p, B.b, B.b), title: box(B.p * 2 + B.b, B.p, w - (B.p * 2 + B.b) * 2, B.b), sound: box(w - B.p - B.b, B.p, B.b, B.b) });
  // ── 시작 화면 ── 제목, 땅에 꽂은 푯말 단추, 마을
  function title(w, h) {
    const B = base(w, h), sw = clamp(230, Math.min(w * .34, h * .56), 480), sh = Math.min(sw * .36, h * .2); return { u: B.u, p: B.p, tall: B.tall, name: box(w * .04, h * (B.tall ? .08 : .065), w * .92, h * (B.tall ? .17 : .15)), start: B.tall ? box((w - sw) / 2, h * .76, sw, sh) : box((w - sw) / 2, h * .70, sw, sh), post: B.tall ? box(w / 2 - sw * .03, h * .76 + sh * .8, sw * .06, sh * .75) : box(w / 2 - sw * .03, h * .70 + sh * .8, sw * .06, sh * .72) };
  }
  // ── 마을 ── 네 곳. 곳마다 건물 다섯 채가 모여 있어요
  function village(w, h) {
    const B = base(w, h), { p, b, u, tall } = B, L = { ...bar(w, B), u, p, tall }, foot = r(clamp(58, u * 3.7, 88)), y0 = p * 2 + b, fy = h - p - foot, sw = api.edge || 0, cols = 2, cw = (w - p * 3) / cols, ch = (fy - p - y0 - p) / 2, name = r(u * 2.4); L.nameH = name;
    ["alley", "repair", "hill", "magnet"].forEach((k, i) => { L[k] = box(p + (i % 2) * (cw + p), y0 + (i >> 1) * (ch + p), cw, ch); });
    const fw = (w - p * 4 - sw) / 3; L.book = box(p, fy, fw, foot); L.promise = box(p * 2 + fw, fy, fw, foot); L.again = box(p * 3 + fw * 2, fy, fw, foot); return L;
  }
  // 한 곳의 네모(너비, 높이) 안에서 건물 다섯 채가 놓일 자리: 뒤에 두 채, 앞에 세 채
  function cluster(w, h, name) { const H = h - name - 6; if (w > h * 2) { const s = Math.min(w / 4.3, H / 1.12); return [0, 1, 2, 3, 4].map((i) => box((w - s * 4.2) / 2 + i * s * .80, H - s * 1.08 + (i % 2 ? 0 : s * .15), s, s * .92)); } if (h > w * 1.08) { const s = Math.min(w / 2.12, H / 2.2); return [[0, 0], [1.08, 0], [.54, .6], [0, 1.22], [1.08, 1.22]].map(([x, y]) => box((w - s * 2.08) / 2 + x * s, H - s * 2.16 + y * s, s, s * .92)); } const s = Math.min(w / 3.02, H / 1.62), x0 = (w - s * 3) / 2; return [[.42, 0], [1.58, 0], [0, .68], [1, .74], [2, .68]].map(([x, y]) => box(x0 + x * s, 2 + y * s + (H - s * 1.62) / 2, s, s * .92)); }
  // ── 한 곳의 회로 다섯 개 ── (공방 일지, 답 보기도 같이 써요. 여섯째 자리는 카드) tabs는 위쪽 갈피의 수
  function place(w, h, tabs) {
    const B = base(w, h), { p, b, u, tall } = B, L = { ...bar(w, B), u, p, tall }, t = tabs ? r(clamp(48, u * 2.9, 70)) : 0, y0 = p * 2 + b + (t ? t + p : 0), n = 6, cols = tall ? 2 : 3, rows = n / cols, cw = (w - p * (cols + 1)) / cols, ch = (h - y0 - p * rows) / rows;
    for (let i = 0; i < (tabs || 0); i++) L["tab" + i] = box(p + i * (w - p) / tabs, p * 2 + b, (w - p * (tabs + 1)) / tabs, t);
    for (let i = 0; i < n; i++) L["c" + i] = box(p + (i % cols) * (cw + p), y0 + Math.floor(i / cols) * (ch + p), cw, ch); L.all = box(p, y0, w - 2 * p, h - y0 - p); return L;
  }
  // ── 크레인 ── 고물상 마당(yard)과 아래쪽 말, 큰 스위치
  function crane(w, h) {
    const L = screen(w, h, 0), { p, tall } = L, y0 = L.back[1] + L.back[3] + p, th = L.talk[3], yard = box(p, y0, w - 2 * p, L.talk[1] - p - y0), [X, Y, W, H] = yard; L.yard = yard; const gh = Math.min(H * .86, W * .84), gk = Math.max(.62, W * .96 / 1240); L.gantryK = gk; L.ground = r(Y + H * .9); L.gantry = box(X + W * .02, L.ground - gh, W * .96, gh); L.railY = r(L.ground - gh + 87 * gk); L.minX = X + W * .13; L.maxX = X + W * .87;
    L.item = r(clamp(64, Math.min(W * .165, H * .26), 170)); L.mag = r(clamp(90, gh * .36, 200)); const [ax, ay, aw, ah] = L.talk, sw = r(tall ? clamp(150, aw * .30, 220) : clamp(190, aw * .2, 270)); L.switch = box(ax + aw - sw - 12 - (L.edge || 0), ay + 8, sw, ah - 16); L.text = box(L.text[0], ay + 10, L.switch[0] - 10 - L.text[0], ah - 20); { const [a, c, tw, hh] = L.text, up = r(hh * .5); L.text2 = tall ? box(a, c, tw, up) : box(a, c, tw * .56, hh); L.act = tall ? box(a, c + up, tw, hh - up) : box(a + tw * .58, c + (hh - Math.min(hh, 92)) / 2, tw * .42, Math.min(hh, 92)); } return L;
  }
  // 부품 가운데와 두 단자. 가로 부품은 1이 왼쪽, 세로 부품은 1이 위쪽
  function board(q, B) {
    const [X, Y, W, H] = B, span = clamp(108, Math.min(W * .235, H * .42), 190), at = {}, mid = {}, side = H < 380 ? .44 : .47, put = (k, x, y, dx, dy) => { mid[k] = [r(X + x * W), r(Y + y * H)]; at[k + ".1"] = [r(X + x * W - dx / 2), r(Y + y * H - dy / 2)]; at[k + ".2"] = [r(X + x * W + dx / 2), r(Y + y * H + dy / 2)]; };
    for (const [k, p] of Object.entries(q.parts)) {
      if (p.at === "top") put(k, .5, Math.max(.2, (span * TALL[p.kind][0] + 14) / H), span, 0); else if (p.at === "bot") put(k, .5, .82, span, 0); else if (p.at === "botL") put(k, .27, .82, span, 0); else if (p.at === "botR") put(k, .73, .82, span, 0);
      else if (p.at === "left") put(k, .11, side, 0, span * .9); else if (p.at === "right") put(k, .89, side, 0, span * .9);
      else { const s = Math.min(H * .72, W * .42), cx = X + W * (p.at === "bigL" ? .27 : .73), cy = Y + H * .5; mid[k] = [r(cx), r(cy)];
        if (p.kind === "bareBulb") { at[k + ".1"] = [r(cx), r(cy + s * .5)]; at[k + ".2"] = [r(cx + s * .3), r(cy + s * .16)]; at[k + ".x"] = [r(cx - s * .1), r(cy - s * .32)]; }
        else { at[k + ".1"] = [r(cx), r(cy - s * .46)]; at[k + ".2"] = [r(cx), r(cy + s * .46)]; at[k + ".x"] = [r(cx + s * .2), r(cy)]; } }
    }
    // 부품 그림이 차지하는 네모. 가운데 기준으로 위아래 크기는 TALL(단자 사이 거리의 몇 배)
    const pic = {}; for (const [k, p] of Object.entries(q.parts)) { const [x, y] = mid[k], a = at[k + ".1"], b = at[k + ".2"]; if (/^bare/.test(p.kind)) { const s = Math.min(H * .72, W * .42); pic[k] = p.kind === "bareBulb" ? box(x - s * .32, y - s * .5, s * .64, s) : box(x - s * .2, y - s * .46, s * .4, s * .92); } else if (p.at === "left" || p.at === "right") pic[k] = box(x - span * .2, a[1] + DOT / 2, span * .4, b[1] - a[1] - DOT); else pic[k] = box(a[0] + DOT / 2, y - span * TALL[p.kind][0], b[0] - a[0] - DOT, span * (TALL[p.kind][0] + TALL[p.kind][1])); }
    return { at, mid, span, pic };
  }
  // 전선 길: 다른 단자를 가리지 않고 부품 그림 뒤에 숨지 않게 휘는 정도와 꺾이는 자리를 골라요. others는 이 전선과 상관없는 단자들, boxes는 부품 그림의 네모. 점 32개로 돌려줘요
  function wire(a, b, B, others, boxes) {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, cx = B[0] + B[2] / 2, cy = B[1] + B[3] / 2, out = ((a[0] + b[0]) / 2 - cx) * nx + ((a[1] + b[1]) / 2 - cy) * ny >= 0 ? 1 : -1, keep = (v, i) => clamp(B[i] + 14, v, B[i] + B[i + 2] - 14); let best = null, some = null;
    for (const lean of [0, -.3, .3]) for (const bow of [.16, 0, -.16, .3, -.3, .45, -.45, .65, -.65, .9, -.9]) {
      const k = bow * out * d, c1 = [a[0] + dx * (.3 + lean) + nx * k, a[1] + dy * (.3 + lean) + ny * k], c2 = [a[0] + dx * (.7 + lean) + nx * k, a[1] + dy * (.7 + lean) + ny * k], pts = [];
      for (let i = 0; i <= 32; i++) { const t = i / 32, u = 1 - t, f = (m) => u * u * u * a[m] + 3 * u * u * t * c1[m] + 3 * u * t * t * c2[m] + t * t * t * b[m]; pts.push([keep(f(0), 0), keep(f(1), 1)]); }
      const near = Math.min(1e6, ...(others || []).map((o) => Math.min(...pts.map((v) => Math.hypot(v[0] - o[0], v[1] - o[1]))))); if (near >= DOT / 2 + 10) { const hid = boxes ? pts.filter((v, i) => i > 1 && i < 31 && boxes.some((c) => v[0] > c[0] - 5 && v[0] < c[0] + c[2] + 5 && v[1] > c[1] - 5 && v[1] < c[1] + c[3] + 5)).length : 0; if (hid <= 6) return pts; if (!some || hid < some.hid) some = { hid, pts }; } if (!best || near > best.near) best = { near, pts };
    }
    return (some || best).pts;
  }
  const api = { edge: 0, base, screen, title, village, cluster, place, crane, board, wire, HIT, DOT, SCREENS: [[1280, 800], [1024, 768], [962, 601], [800, 1280], [768, 954], [601, 962]] };
  root.Layout = root.CircuitLayout = api; if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
