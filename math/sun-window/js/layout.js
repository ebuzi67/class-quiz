// 햇살 유리창 공방: 화면마다 자리 계산. 크기가 다른 태블릿에서도 겹치지 않게 한 곳에서 숫자로 정해요.
// 자리는 [x, y, 너비, 높이]. 칸 수는 문제 자료에서 온 값(W, H)만 써요. 검사: tools/sun-window/layout_test.js
(function (root) {
  "use strict";
  const R = root.SunRules || require("./rules.js"), clamp = (a, v, b) => Math.max(a, Math.min(v, b)), f = Math.floor, r = Math.round, box = (x, y, w, h) => [r(x), r(y), r(w), r(h)];
  function base(w, h) { const m = Math.min(w, h); return { m, tall: h > w, u: clamp(14, m / 37, 26), p: r(clamp(6, m * .014, 14)), b: r(clamp(48, m * .086, 72)) }; }
  const bar = (w, B) => ({ back: box(B.p, B.p, B.b, B.b), title: box(B.p * 2 + B.b, B.p, w - (B.p * 2 + B.b) * 2, B.b), sound: box(w - B.p - B.b, B.p, B.b, B.b) });

  // ── 공방 ── q는 유리창 자료. 유리창(grid)과 작업대(bench)는 칸 크기 s가 같아요.
  function shop(w, h, q) {
    const B = base(w, h), { tall, p, u, b } = B, { W, H } = R.size(q), moves = R.placeOf(q).moves, lib = moves.length === 1, fr = r(clamp(12, B.m * .024, 24)), a = r(clamp(48, B.m * .086, 72)), flips = moves.includes("LR"), turns = moves.includes("R90");
    const L = { tall, u, p, W, H, frame: fr, arrow: a, back: box(p, p, b, b) }, top = p + b + r(p * .6), keys = R.pieceKeys(q), dims = keys.map((k) => { const c = R.startCells(q, k); return [Math.max(...c.map((v) => v[0])) + 1, Math.max(...c.map((v) => v[1])) + 1]; });
    const sh = r(tall ? clamp(112, h * .13, 184) : clamp(116, h * .205, 196)), sy = h - sh, RH = sy - p - top; L.shelf = box(0, sy, w, sh);
    let s, gx, gy;
    if (!tall) {
      if (lib) { s = f(Math.min((w - 2 * p - 2 * fr) / (2 * W + 1), (RH - 2 * fr) / H)); gx = (w - (2 * W + 1) * s) / 2; gy = top + (RH - H * s) / 2; }
      else {
        const gap = r(p * 1.4); s = f(Math.min((w - 2 * p - 2 * fr - gap) / (2 * W), (RH - 2 * fr) / H, (RH - 2 * a - 12) / 4)); const most = w - 2 * p - 2 * fr - gap - W * s, bw = Math.min(most, W * s * 1.12), bh = Math.min(RH, Math.max(H * s + 2 * fr, 4 * s + 2 * a + 12, Math.min(RH, 4 * s + 2 * a + s))), all = W * s + 2 * fr + gap + bw;
        gx = (w - all) / 2 + fr; gy = top + (RH - H * s) / 2; L.bench = box(gx + W * s + fr + gap, top + (RH - bh) / 2, bw, bh);
      }
    } else {
      const col = clamp(148, w * .24, 300);
      if (lib) { s = f(Math.min((RH - 2 * fr) / (2 * H + 1), (w - 3 * p - 2 * fr - col) / W)); gx = p + fr; gy = top + fr + (RH - (2 * H + 1) * s - 2 * fr) / 2; const cx = p * 2 + 2 * fr + W * s; L.col = box(cx, top, w - p - cx, RH); }
      else { s = f(Math.min((RH - 2 * fr - p - 2 * a - 12) / (H + 4), (w - 3 * p - 2 * fr - col) / W)); gx = p + fr; const wh = H * s + 2 * fr, rest = RH - wh - p, bh = Math.min(rest, 4 * s + 2 * a + s); const y0 = top + (rest - bh) / 2; gy = y0 + fr; L.bench = box(p, y0 + wh + p, w - 2 * p, bh); const cx = p * 2 + 2 * fr + W * s; L.col = box(cx, y0, w - p - cx, wh); }
    }
    gx = r(gx); gy = r(gy); L.s = s; L.grid = [gx, gy, W * s, H * s]; L.window = [gx - fr, gy - fr, W * s + 2 * fr, H * s + 2 * fr];
    if (lib) { const pad = r(Math.min(fr, s * .3)); L.benchGrid = tall ? [gx, gy + (H + 1) * s, W * s, H * s] : [gx + (W + 1) * s, gy, W * s, H * s]; L.bench = [L.benchGrid[0] - pad, L.benchGrid[1] - pad, W * s + 2 * pad, H * s + 2 * pad]; }
    // 위쪽 줄: 뒤로, 창 이름 | 바뀐 것, 처음 모양 단추
    const rw = r(clamp(118, u * 7.4, 190));
    if (!tall) { const split = lib ? w - p : L.bench[0]; L.title = box(p * 2 + b, p, split - p * 3 - b, b); if (!lib) { L.reset = box(L.bench[0] + L.bench[2] - rw, p, rw, b); L.info = box(L.bench[0], p, L.bench[2] - rw - p, b); } }
    else { L.title = box(p * 2 + b, p, w - p * 3 - b - (lib ? 0 : rw + p), b); if (!lib) L.reset = box(w - p - rw, p, rw, b); }
    // 작업대 둘레의 화살표. 네 칸 길이 조각을 어느 쪽으로 돌려도 가리지 않는 자리예요.
    if (!lib) {
      const [x, y, bw, bh] = L.bench, cx = x + bw / 2, cy = y + bh / 2, e = 11, side = Math.min((bw - 4 * s) / 2, s * 1.5), ax = (side + a) / 2; L.center = [cx, cy];
      if (flips) { L.left = box(cx - 2 * s - ax, cy - a / 2, a, a); L.right = box(cx + 2 * s + ax - a, cy - a / 2, a, a); const ay = Math.min((bh - 4 * s) / 4 + a / 2, a * 1.3); L.up = box(cx - a / 2, cy - 2 * s - ay, a, a); L.down = box(cx - a / 2, cy + 2 * s + ay - a, a, a); L.flipName = box(x + e + 4, y + e, clamp(58, u * 3.6, 90), u * 1.5); }
      if (turns) { const cw = Math.min(r(clamp(96, u * 6.2, 150)), (bw - 2 * s) / 2 - a / 2 - 6), t = u * 1.15, yb = y + bh - e; L.ccw = box(x + e + (cw - a) / 2, yb - t - a, a, a); L.cw = box(x + bw - e - (cw + a) / 2, yb - t - a, a, a); L.ccwName = box(x + e, yb - t, cw, t); L.cwName = box(x + bw - e - cw, yb - t, cw, t); L.turnName = flips ? box(x + e, yb - t - a - t - 1, cw, t) : box(cx - u * 2.4, yb - t * 1.15, u * 4.8, t * 1.15); if (flips) L.turnName2 = box(x + bw - e - cw, yb - t - a - t - 1, cw, t); }
      if (tall) L.info = box(x + bw - e - Math.min(cx - x - a / 2 - 14, 260), y + e, Math.min(cx - x - a / 2 - 14, 260), clamp(38, u * 2.6, 60));
    }
    // 선반: 조각마다 자리가 정해져 있고, 모두 같은 비율로 작아요
    const edge = api.edge || 0, w1 = w - edge; // 시험판처럼 오른쪽 아래에 다른 단추가 떠 있는 곳에서는 그만큼 비워요
    const room = tall ? w1 - 2 * p : r(w * .49), g = clamp(14, u, 26); let c = f(Math.min((sh - 26) / Math.max(...dims.map((d) => d[1])), s * .6)); const wide = () => dims.reduce((n, d) => n + Math.max(56, d[0] * c + g), 0); while (wide() > room && c > 12) c--; let x = p + (tall ? (room - wide()) / 2 : Math.min(p, room - wide())); L.slot = {}; L.c = c;
    keys.forEach((k, i) => { const sw = Math.max(56, dims[i][0] * c + g); L.slot[k] = { hit: box(x, sy + 4, sw, sh - 8), pic: [r(x + (sw - dims[i][0] * c) / 2), r(sy + (sh - dims[i][1] * c) / 2) - 2] }; x += sw; });
    L.pick = tall ? box(p, sy + 5, room, sh - 10) : box(p, sy + 5, room, sh - 10); // 떠올리기의 세 모양
    // 할아버지, 말, 도움 등, 숫자
    if (!tall) { const x0 = p * 2 + room, mh = sh - 6, mw = mh * .354, lw = clamp(58, sh * .56, 104), sx = x0 + mw + p, sw = w1 - p * 2 - lw - sx; L.man = box(x0, sy + 6, mw, mh); L.say = box(sx, sy + 8, sw, sh - 16); L.lamp = box(w1 - p - lw, sy + (sh - lw * 1.27) / 2, lw, lw * 1.27); const nb = clamp(54, sh * .44, 80), nw = nb * 3 + p * 2; L.nums = [0, 1, 2].map((i) => box(w1 - p - nw + i * (nb + p), sy + (sh - nb) / 2, nb, nb)); L.sayAsk = box(sx, sy + 8, w1 - p * 2 - nw - sx, sh - 16); }
    else { const [x0, y0, cw, ch] = L.col, lw = Math.min(clamp(56, cw * .42, 92), Math.max(48, ch * (lib ? 1 : .42) / 1.27)), lh = lw * 1.27, top1 = Math.min(ch * .33, 300), man = (k) => Math.min(k, (cw - lw - 6) / .354, 330), nr = Math.min(74, (cw - 24) / 3);
      const row = lib && (ch - top1 - man(ch * .46) - 44) / 3 < 54, mh = man(row ? ch - top1 - nr - 28 : ch * (lib ? .46 : .38)), mw = mh * .354, top2 = lib ? top1 : ch - Math.max(mh, lh) - 8, nv = Math.min(74, (ch - top2 - mh - 44) / 3); // 기둥이 짧으면 숫자를 옆으로 늘어놓아요
      L.say = box(x0, y0, cw, top2); L.sayAsk = lib ? L.say : L.say; L.man = box(x0 + 2, y0 + ch - mh, mw, mh); L.lamp = box(x0 + cw - lw, y0 + ch - lh - 4, lw, lh); if (lib) L.nums = [0, 1, 2].map((i) => row ? box(x0 + (cw - nr * 3 - 16) / 2 + i * (nr + 8), y0 + top2 + 12, nr, nr) : box(x0 + (cw - nv) / 2, y0 + top2 + 12 + i * (nv + 8), nv, nv)); }
    return L;
  }
  // 작업대에서 조각의 네모가 놓이는 왼쪽 위. 도서관은 유리창과 모눈이 이어지고, 떠올리기 조각은 제자리와 같은 줄이에요.
  function benchSpot(L, q, key, w, h, line) {
    if (!L.benchGrid) return [r(L.center[0] - w * L.s / 2), r(L.center[1] - h * L.s / 2)];
    const at = R.home(q, key), fx = f((L.W - w) / 2), fy = f((L.H - h) / 2), [x, y] = L.benchGrid; return line ? (L.tall ? [x + at.x * L.s, y + fy * L.s] : [x + fx * L.s, y + at.y * L.s]) : [x + fx * L.s, y + fy * L.s];
  }

  // ── 창 이야기 ──
  function story(w, h, q) {
    const B = base(w, h), { tall, p, u, b } = B, { W, H } = R.size(q), fr = r(clamp(12, B.m * .024, 24)), btn = r(clamp(62, u * 4.2, 100)), y0 = p * 2 + b, L = { tall, u, p, frame: fr, ...bar(w, B) };
    if (!tall) { const rh = h - y0 - p, s = f(Math.min((w * .46 - p - 2 * fr) / W, (rh - 2 * fr) / H)), ww = W * s + 2 * fr, x = p * 2 + ww; L.s = s; L.window = box(p, y0 + (rh - H * s - 2 * fr) / 2, ww, H * s + 2 * fr); L.paper = box(x, y0, w - p - x, rh - btn - p); const bw = (w - p - x - p) / 2; L.b1 = box(x, h - p - btn, bw, btn); L.b2 = box(x + bw + p, h - p - btn, bw, btn); }
    else { const s = f(Math.min((w - 2 * p - 2 * fr) / W, (h * .42 - 2 * fr) / H)), ww = W * s + 2 * fr, wh = H * s + 2 * fr; L.s = s; L.window = box((w - ww) / 2, y0, ww, wh); L.paper = box(p, y0 + wh + p, w - 2 * p, h - y0 - wh - btn - p * 3); const bw = (w - p * 3) / 2; L.b1 = box(p, h - p - btn, bw, btn); L.b2 = box(p * 2 + bw, h - p - btn, bw, btn); }
    L.grid = [L.window[0] + fr, L.window[1] + fr, W * L.s, H * L.s]; return L;
  }

  // ── 시작 ──
  function title(w, h) {
    const B = base(w, h), sw = clamp(240, Math.min(w * .36, h * .58), 520); return { u: B.u, p: B.p, tall: B.tall, name: box(w * .04, h * (B.tall ? .07 : .06), w * .92, h * (B.tall ? .19 : .2)), start: box((w - sw) / 2, h * (B.tall ? .3 : .3), sw, Math.min(sw * .36, h * .2)), scene: B.tall ? box(0, h * .43, w, h * .57) : box(0, h * .54, w, h * .46) };
  }
  // ── 마을 ── 건물 그림은 너비:높이가 508:~470
  function village(w, h) {
    const B = base(w, h), { p, b, u, tall } = B, L = { ...bar(w, B), u, p, tall }, foot = r(clamp(60, u * 4, 92)), y0 = p * 2 + b, fy = h - p - foot, name = r(u * 2.5); let spots;
    if (!tall) { const bw = Math.min((w - p * 5) / 4, (fy - y0) * .66), step = (w - p * 2) / 4, low = fy - p - name; spots = [0, 1, 2, 3].map((i) => { const bh = bw * .96, lift = i % 2 ? (low - y0 - bh) * .62 : (low - y0 - bh) * .1; return box(p + step * i + (step - bw) / 2, low - bh - lift, bw, bh + name); }); }
    else { const bw = Math.min((w - p * 3) / 2 * .96, (fy - y0 - p * 2 - name * 2) / 2 / .96 * .9), bh = bw * .96, step = (w - p * 2) / 2, gap = (fy - y0 - (bh + name) * 2) / 3; spots = [0, 1, 2, 3].map((i) => box(p + step * (i % 2) + (step - bw) / 2, y0 + gap + (i >> 1) * (bh + name + gap) + (i % 2 ? gap * .5 : 0), bw, bh + name)); }
    ["library", "post", "greenhouse", "market"].forEach((k, i) => { L[k] = spots[i]; }); L.nameH = name; const fw = Math.min((w - p * 3) / 2, u * 15); L.book = box(w / 2 - fw - p / 2, fy, fw, foot); L.pattern = box(w / 2 + p / 2, fy, fw, foot); L.music = box(w - p * 2 - b * 2, p, b, b); L.title = box(p * 2 + b, p, w - (p * 3 + b * 2) * 2 + b, b); return L;
  }
  // ── 한 곳의 창 다섯 장 ── (작업 일지, 답 보기도 같이 써요. six면 여섯째 자리는 카드)
  function place(w, h, o) {
    o = o || {}; const B = base(w, h), { p, b, u, tall } = B, L = { ...bar(w, B), u, p, tall }, tabs = o.tabs ? r(clamp(50, u * 3.1, 74)) : 0, y0 = p * 2 + b + (tabs ? tabs + p : 0), n = 6, cols = tall ? 2 : 3, rows = n / cols, cw = (w - p * (cols + 1)) / cols, ch = (h - y0 - p * rows) / rows;
    if (tabs) for (let i = 0; i < 4; i++) L["tab" + i] = box(p + i * (w - p) / 4, p * 2 + b, (w - p * 5) / 4, tabs);
    for (let i = 0; i < n; i++) L["c" + i] = box(p + (i % cols) * (cw + p), y0 + f(i / cols) * (ch + p), cw, ch); return L;
  }
  // ── 내 무늬 창 ──
  function pattern(w, h) {
    const B = base(w, h), { p, b, u, tall } = B, L = { ...bar(w, B), u, p, tall }, fr = r(clamp(12, B.m * .024, 24)), y0 = p * 2 + b, rh = h - y0 - p; L.frame = fr;
    if (!tall) { const s = f(Math.min((w * .56 - 2 * fr) / 4, (rh - 2 * fr) / 3)), ww = 4 * s + 2 * fr, x = p * 2 + ww; L.s = s; L.window = box(p, y0 + (rh - 3 * s - 2 * fr) / 2, ww, 3 * s + 2 * fr); L.panel = box(x, y0, w - p - x, rh); }
    else { const s = f(Math.min((w - 2 * p - 2 * fr) / 4, (rh * .5 - 2 * fr) / 3)), ww = 4 * s + 2 * fr, wh = 3 * s + 2 * fr; L.s = s; L.window = box((w - ww) / 2, y0, ww, wh); L.panel = box(p, y0 + wh + p, w - 2 * p, rh - wh - p); }
    L.grid = [L.window[0] + fr, L.window[1] + fr, 4 * L.s, 3 * L.s]; return L;
  }
  const api = { base, shop, benchSpot, story, title, village, place, pattern };
  api.edge = 0; root.Layout = api; if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
