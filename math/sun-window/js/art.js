// 햇살 유리창 공방: 유리 조각과 유리창 그림(SVG), 화면 아이콘
// 조각 그림은 장면 그림을 칸 모양으로 잘라 보여 주기만 해요. 그림의 픽셀은 읽지 않아요(더블클릭으로 열어도 되게).
(function () {
  "use strict";
  const R = window.SunRules; let seq = 0;
  // 색 네 가지는 css/app.css 맨 위에서 읽어 와요. 뒤의 값은 CSS를 못 읽었을 때만 써요.
  const color = (name, or) => { try { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || or; } catch (e) { return or; } };
  const INK = color("--ink", "#2A2733"), INDIGO = color("--indigo", "#2F4A7A"), MUSTARD = color("--mustard", "#E6AE3C"), MOSI = color("--mosi", "#E9E6D6");
  const scene = (q) => `img/windows/${q.id}.webp`, GLASS = "img/ui/glass.webp";
  // 움직임을 화면 좌표로: [a b c d e f]는 x' = ax + cy + e, y' = bx + dy + f
  const MAT = { S: () => [1, 0, 0, 1, 0, 0], LR: (w) => [-1, 0, 0, 1, w, 0], UD: (w, h) => [1, 0, 0, -1, 0, h], R90: (w, h) => [0, 1, -1, 0, h, 0], R180: (w, h) => [-1, 0, 0, -1, w, h], R270: (w) => [0, -1, 1, 0, 0, w] };
  const BACK = { S: "S", LR: "LR", UD: "UD", R90: "R270", R180: "R180", R270: "R90" };
  const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const box = (cells) => ({ w: Math.max(...cells.map((c) => c[0])) + 1, h: Math.max(...cells.map((c) => c[1])) + 1 });

  // 칸들의 둘레를 이어서 길로 만들어요. 돌려주는 값은 꼭짓점 목록들(칸 단위)
  function rings(cells) {
    const has = new Set(cells.map((c) => c.join())), next = new Map(), add = (a, b) => { const k = a.join(); if (!next.has(k)) next.set(k, []); next.get(k).push(b); };
    cells.forEach(([x, y]) => { if (!has.has([x, y - 1].join())) add([x, y], [x + 1, y]); if (!has.has([x + 1, y].join())) add([x + 1, y], [x + 1, y + 1]); if (!has.has([x, y + 1].join())) add([x + 1, y + 1], [x, y + 1]); if (!has.has([x - 1, y].join())) add([x, y + 1], [x, y]); });
    const out = [];
    while (next.size) {
      const start = next.keys().next().value.split(",").map(Number); let at = start, dir = null; const ring = [];
      do {
        const k = at.join(), list = next.get(k); let i = 0;
        if (list.length > 1 && dir) i = Math.max(0, list.findIndex((b) => dir[0] * (b[1] - at[1]) - dir[1] * (b[0] - at[0]) > 0)); // 모서리만 닿은 곳에서는 안쪽으로 꺾어요
        const to = list.splice(i, 1)[0]; if (!list.length) next.delete(k); const d = [to[0] - at[0], to[1] - at[1]]; if (!dir || d[0] !== dir[0] || d[1] !== dir[1]) ring.push(at); dir = d; at = to;
      } while (at.join() !== start.join());
      if (ring.length > 2) { const a = ring[0], b = ring[1], z = ring[ring.length - 1]; if ((z[0] === a[0] && a[0] === b[0]) || (z[1] === a[1] && a[1] === b[1])) ring.shift(); }
      out.push(ring);
    }
    return out;
  }
  const path = (cells, s) => rings(cells).map((r) => "M" + r.map(([x, y]) => `${x * s} ${y * s}`).join("L") + "Z").join("");
  const lead = (cells, s, col) => { const w = Math.max(2, s * .066), d = path(cells, s); return `<path d="${d}" fill="none" stroke="${col || INK}" stroke-width="${w.toFixed(1)}" stroke-linejoin="round"/>${s > 34 && !col ? `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".26" stroke-width="${(w * .28).toFixed(1)}" stroke-linejoin="round"/>` + rings(cells).flat().map(([x, y]) => `<circle cx="${x * s}" cy="${y * s}" r="${(w * .82).toFixed(1)}" fill="${INK}"/>`).join("") : ""}`; };
  // 비스듬한 옅은 빛줄기
  const shine = (w, h) => [[-.12, .1, .2], [.08, .035, .26], [.6, .12, .16], [.78, .03, .22]].map(([a, b, o]) => `<path d="M${w * a + h * .5} 0h${w * b}L${w * (a + b)} ${h}h${-w * b}Z" fill="#fff" opacity="${o}"/>`).join("");
  // 칸을 셀 수 있게 아주 옅은 칸 금
  const seams = (cells, s) => { const has = new Set(cells.map((c) => c.join())); return cells.map(([x, y]) => (has.has([x + 1, y].join()) ? `M${(x + 1) * s} ${y * s + s * .12}v${s * .76}` : "") + (has.has([x, y + 1].join()) ? `M${x * s + s * .12} ${(y + 1) * s}h${s * .76}` : "")).join(""); };
  const svg = (w, h, inner, cls) => `<svg class="${cls || ""}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${inner}</svg>`;

  // 조각 하나. move는 처음 모양에서 한 움직임이고, 그림도 함께 뒤집히거나 돌아가요.
  function piece(q, key, move, s, o) {
    o = o || {}; const home = R.home(q, key), hb = box(home.cells.map(([x, y]) => [x - home.x, y - home.y])), start = R.startCells(q, key), sb = box(start), cells = R.movedCells(q, key, move), { w, h } = box(cells), { W, H } = R.size(q), id = "p" + ++seq;
    const m = o.plain ? [1, 0, 0, 1, 0, 0] : mul(MAT[move](sb.w, sb.h), MAT[BACK[q.moves[key]]](hb.w, hb.h)), d = path(cells, s), clear = R.isClear(q);
    const img = clear ? `<image href="${GLASS}" x="${-home.x * s}" y="${-home.y * s}" width="${W * s}" height="${H * s}" preserveAspectRatio="none"/>` : `<g transform="matrix(${m.slice(0, 4).join(" ")} ${m[4] * s} ${m[5] * s})"><image href="${scene(q)}" x="${-home.x * s}" y="${-home.y * s}" width="${W * s}" height="${H * s}" preserveAspectRatio="none"/></g>`;
    return svg(w * s, h * s, `<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs>${o.flat ? "" : `<path d="${d}" transform="translate(${s * .045} ${s * .09})" fill="${INK}" opacity=".3"/>`}<g clip-path="url(#${id})">${img}${shine(w * s, h * s)}<path d="${seams(cells, s)}" stroke="${INK}" stroke-opacity=".2" stroke-width="1.2" stroke-dasharray="${s * .1} ${s * .08}" fill="none"/></g>${lead(cells, s)}`, "glass");
  }
  // 유리창 바탕: 붙어 있는 유리와 빈자리. full이면 다 고친 모습이에요.
  function pane(q, s, o) {
    o = o || {}; const { W, H } = R.size(q), w = W * s, h = H * s, fixed = [], holes = [], id = "w" + ++seq, clear = R.isClear(q) && !o.full, keys = R.pieceKeys(q);
    q.answer.forEach((row, y) => [...row].forEach((c, x) => (c === "." ? fixed : holes).push([x, y]))); const src = clear ? GLASS : scene(q), pic = (extra) => `<image href="${src}" width="${w}" height="${h}" preserveAspectRatio="none"${extra || ""}/>`;
    const name = (list) => list.map((k) => { const at = R.home(q, k).cells, mx = at.reduce((a, c) => a + c[0], 0) / at.length, my = at.reduce((a, c) => a + c[1], 0) / at.length, [cx, cy] = at.reduce((a, b) => (Math.hypot(b[0] - mx, b[1] - my) < Math.hypot(a[0] - mx, a[1] - my) ? b : a)); return `<circle cx="${(cx + .5) * s}" cy="${(cy + .5) * s}" r="${s * .3}" fill="${MOSI}" stroke="${INK}" stroke-width="2"/><text x="${(cx + .5) * s}" y="${(cy + .5) * s + s * .14}" font-size="${s * .4}" text-anchor="middle" fill="${INK}" font-family="SunWindowText" font-weight="800">${k}</text>`; }).join("");
    if (o.full) return svg(w, h, `${pic()}${shine(w, h)}${lead(fixed, s)}${keys.map((k) => lead(R.home(q, k).cells, s)).join("")}${o.letters ? name(keys) : ""}`, "pane");
    let grid = ""; for (let x = 1; x < W; x++) grid += `M${x * s} 0V${h}`; for (let y = 1; y < H; y++) grid += `M0 ${y * s}H${w}`;
    const hd = path(holes, s), fd = path(fixed, s);
    return svg(w, h, `<defs><clipPath id="${id}a"><path d="${hd}"/></clipPath><clipPath id="${id}b"><path d="${fd}"/></clipPath></defs><path d="${hd}" fill="${MOSI}"/>${o.sketch ? `<g clip-path="url(#${id}a)" opacity=".3"><image href="${scene(q)}" width="${w}" height="${h}" preserveAspectRatio="none"/></g>` : ""}<path d="${grid}" clip-path="url(#${id}a)" stroke="${INK}" stroke-opacity=".42" stroke-width="1.6" stroke-dasharray="${s * .09} ${s * .075}" fill="none"/><g clip-path="url(#${id}b)">${pic()}${shine(w, h)}</g>${lead(fixed, s)}`, "pane");
  }
  // 칸 모양의 테두리(도움, 놓일 자리, 그림이 다른 조각)
  const ring = (cells, s, o) => { o = o || {}; const { w, h } = box(cells), d = path(cells, s), k = Math.max(4, s * .085); return svg(w * s, h * s, `<path d="${d}" fill="${MUSTARD}" fill-opacity="${o.fill == null ? .16 : o.fill}" stroke="${INK}" stroke-width="${k * 1.7}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${MUSTARD}" stroke-width="${k}" stroke-linejoin="round"${o.dash ? ` stroke-dasharray="${s * .2} ${s * .13}"` : ""}/>`, "ring"); };
  const sheet = (cells, s) => { const { w, h } = box(cells); return svg(w * s, h * s, `<path d="${path(cells, s)}" fill="${MUSTARD}" fill-opacity=".46" stroke="${INK}" stroke-width="2" stroke-dasharray="${s * .12} ${s * .08}" stroke-linejoin="round"/>`, "ring"); };
  const dashed = (cells, s) => { const { w, h } = box(cells); return svg(w * s, h * s, `<path d="${path(cells, s)}" fill="none" stroke="${MOSI}" stroke-width="5" stroke-linejoin="round"/><path d="${path(cells, s)}" fill="none" stroke="${INDIGO}" stroke-width="2.6" stroke-dasharray="${s * .13} ${s * .1}" stroke-linejoin="round"/>`, "ring"); };

  const I = (d, w) => `<svg viewBox="0 0 48 48" class="icon" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${w || 5}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const TURN = '<path d="M11.500 30.500A14 14 0 1 1 36.500 30"/><path d="M29 29.500l8 1.700 2.600-7.900"/>';
  const ICON = {
    right: I('<path d="M9 24.300c10-.9 19-.6 29 0M27.500 13.500c3 4.500 6.500 7.700 11 10.700-4.500 2.800-8 6-10.800 10.300"/>'), left: I('<path d="M39 24.300c-10-.9-19-.6-29 0M20.500 13.500c-3 4.500-6.500 7.700-11 10.700 4.500 2.800 8 6 10.800 10.300"/>'),
    up: I('<path d="M24.300 39c-.9-10-.6-19 0-29M13.500 20.500c4.500-3 7.700-6.500 10.700-11 2.800 4.500 6 8 10.300 10.800"/>'), down: I('<path d="M24.300 9c-.9 10-.6 19 0 29M13.500 27.500c4.500 3 7.700 6.500 10.700 11 2.800-4.500 6-8 10.300-10.800"/>'),
    cw: I(TURN), ccw: I(`<g transform="matrix(-1 0 0 1 48 0)">${TURN}</g>`), back: I('<path d="M29.500 10.500c-4.500 5-9 9-14 13.500 5 4 9.500 8.500 14 13.500"/>'), home: I('<path d="M8.500 23.500C14 19 19 14.500 24 9.500c5 5 10 9.500 15.500 14M13 21v17.500h22V21M20.500 38v-9.500h7V38"/>', 4),
    sound: I('<path d="M8 19.500h7L24.500 11v26L15 28.500H8ZM31 18.500c3 3.500 3 7.500 0 11M36 13.500c6 6.500 6 14.500 0 21"/>', 3.8), mute: I('<path d="M8 19.500h7L24.500 11v26L15 28.500H8ZM31.500 19l9 10M40.500 19l-9 10"/>', 3.8),
    music: I('<path d="M17.500 35V13.500c6.500-1.200 12-2.500 18-4V31"/><ellipse cx="12.800" cy="35" rx="4.800" ry="4"/><ellipse cx="30.800" cy="31" rx="4.800" ry="4"/>', 3.6), nomusic: I('<path d="M17.500 35V13.500c6.500-1.200 12-2.500 18-4V31"/><ellipse cx="12.800" cy="35" rx="4.800" ry="4"/><ellipse cx="30.800" cy="31" rx="4.800" ry="4"/><path d="M8 9l33 31"/>', 3.6),
    say: I('<path d="M9 20h6.500L24 12.500v23L15.500 28H9ZM30 19c2.500 3 2.500 7 0 10M34.500 14.500c5 5.500 5 13.500 0 19"/>', 4), book: I('<path d="M24 13.500c-4.500-3.800-10-4.600-16-4v26c6-.6 11.500.2 16 4 4.500-3.800 10-4.600 16-4v-26c-6-.6-11.500.2-16 4ZM24 13.500v26"/>', 3.8),
    lock: I('<path d="M12 22h24v17.500H12ZM17 21.500v-5.500c0-9 14-9 14 0v5.500M24 28.500v4.500"/>', 4), check: I('<path d="M10 25.500c4 3 7 6.500 9.500 11C24.500 26 30.500 18 39 11.500"/>', 5.500), close: I('<path d="M13 13.500c7.500 7 14.500 14 22 21.500M35 13c-7.500 7.500-14.500 14.500-22 22"/>', 5), redo: I('<path d="M12.500 17.500A14 14 0 1 1 10 27"/><path d="M12.200 8.500l.2 9.300 9.200-.3"/>', 4.6),
    flip: I('<path d="M24 7v34" stroke-dasharray="4 7"/><path d="M17 13.500v21L6.500 34.500ZM31 13.500v21l10.500 0Z"/>', 3.8), slide: I('<path d="M7 16.500h15v15H7ZM28 24.200h13M35.500 17.500c1.600 2.600 3.500 4.700 6 6.700-2.500 1.900-4.400 4-6 6.800"/>', 3.8),
    tile: I('<path d="M8.500 8.500h31v31h-31ZM24 8.500v31M8.500 24h31"/><path d="M12.500 20c1-4 3.500-6.500 7.500-7.500M28 12.500c4 1 6.500 3.500 7.500 7.500M20 35.500c-4-1-6.500-3.500-7.500-7.500M35.500 28c-1 4-3.500 6.500-7.500 7.500"/>', 3.2),
    star: `<svg viewBox="0 0 48 48" class="icon star" aria-hidden="true"><path d="M24 5.500c2.200 5 4 8.700 6.200 12.300 4.300.5 8.300 1.200 13.300 2.500-3.800 3.300-6.800 6.200-9.300 9.400.5 4.300 1.300 8.300 2.800 13.300-4.800-2-8.800-4-13-6.600-4 2.500-8 4.600-12.800 6.600 1.400-5 2-9 2.500-13.300-2.500-3.200-5.500-6-9.200-9.400 4.800-1.300 9-2 13.200-2.500C20 14.200 21.800 10.500 24 5.500Z" fill="${MUSTARD}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></svg>`,
  };
  window.Art = { piece, pane, ring, sheet, dashed, path, box, scene, ICON, INK, INDIGO, MUSTARD, MOSI };
})();
