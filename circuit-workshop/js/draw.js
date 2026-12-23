// 반짝반짝 회로 공방: 회로 그림(SVG 한 장). 회로판, 답 보기, 자유 회로판이 모두 이 그림을 써요. 화면 아이콘도 여기 있어요.
// 부품은 붓 그림(img/parts)이고, 전선·불빛·흐르는 점·＋와 − 표시만 앱이 그려요. 자리는 layout.js의 숫자예요.
(function () {
  "use strict";
  const D = window.CircuitPuzzles, G = window.Game, Y = window.Layout, WIRES = ["#B4513E", "#3F7C74", "#4B6FA5", "#8A5A86", "#7A8A3C", "#A8713A"], COPPER = "#C6763F", BRASS = "#C99A45";
  const color = (name, or) => { try { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || or; } catch (e) { return or; } };
  const INK = color("--ink", "#2A2733"), INDIGO = color("--indigo", "#2F4A7A"), MUSTARD = color("--mustard", "#E6AE3C"), MOSI = color("--mosi", "#E9E6D6"), n1 = (v) => Math.round(v * 10) / 10;
  const pic = (f, x, y, w, h, more) => `<image href="img/${f}.webp" x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" preserveAspectRatio="none"${more || ""}/>`;
  const RATIO = { cell: 134 / 262, bulb: 227 / 191, barecell: 121 / 238, barebulb: 214 / 120, switch: 124 / 282, lever: 77 / 243, motor: 177 / 251, magnet: 255 / 222, clipend: 125 / 251, clip: 212 / 208, nail: 215 / 212, foil: 188 / 230, eraser: 174 / 230, straw: 249 / 183, chopstick: 223 / 230 };
  // 전선마다 색을 하나씩. 색에는 뜻이 없고, 전선이 남아 있는 동안 색이 바뀌지 않아요
  const tint = new WeakMap(); function tints(wires) { const used = wires.map((w) => tint.get(w)).filter((v) => v != null); wires.forEach((w) => { if (tint.has(w)) return; let c = 0; while (used.includes(c) && c < WIRES.length) c++; c %= WIRES.length; tint.set(w, c); used.push(c); }); return (w) => WIRES[tint.get(w)]; }
  const line = (pts) => "M" + pts.map((p) => n1(p[0]) + " " + n1(p[1])).join("L");
  const stroke = (d, c, w, more) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${more || ""}/>`;
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  function cable(pts, c, k, broken) {
    if (!broken) { const d = line(pts); return stroke(d, INK, 11 * k) + stroke(d, c, 7.4 * k) + stroke(d, "#fff", 1.8 * k, ' stroke-opacity=".34"'); }
    // 속이 끊어진 전선: 가운데 겉이 벗겨지고 구리선 두 끝이 닿지 않아요. 표시는 따로 하지 않아요
    const n = pts.length - 1, mid = n / 2, at = (t) => { const i = Math.max(0, Math.min(n - 1, Math.floor(t))); return mix(pts[i], pts[i + 1], t - i); }, len = pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0), u = n / len, gap = 4 * k * u, bare = 13 * k * u, part = (a, b) => [at(a), ...pts.filter((p, i) => i > a && i < b), at(b)];
    const L = part(0, mid - gap - bare), Q = part(mid + gap + bare, n), a = at(mid - gap - bare), a2 = at(mid - gap), b = at(mid + gap + bare), b2 = at(mid + gap), dx = b[0] - a[0], dy = b[1] - a[1], s = Math.hypot(dx, dy) || 1, nx = -dy / s, ny = dx / s, hair = (p, q, o) => line([[p[0] + nx * o * .5, p[1] + ny * o * .5], [q[0] + nx * o * 1.6, q[1] + ny * o * 1.6]]);
    return [-2, 0, 2].map((o) => stroke(hair(a, a2, o * k), INK, 3.4 * k) + stroke(hair(b, b2, o * k), INK, 3.4 * k)).join("") + [-2, 0, 2].map((o) => stroke(hair(a, a2, o * k), COPPER, 1.9 * k) + stroke(hair(b, b2, o * k), COPPER, 1.9 * k)).join("") + cable(L, c, k) + cable(Q, c, k);
  }
  const strap = (a, b, k) => stroke(line([a, b]), INK, 9 * k) + stroke(line([a, b]), BRASS, 6 * k);
  const badge = (x, y, r, t, on) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${on ? MUSTARD : MOSI}" stroke="${INK}" stroke-width="${n1(r * .16)}"/><text x="${n1(x)}" y="${n1(y + r * .42)}" font-size="${n1(r * 1.25)}" text-anchor="middle" font-family="CircuitText" font-weight="800" fill="${INK}">${t}</text>`;
  // ＋와 −는 글꼴에 기대지 않고 붓으로 그은 선처럼 직접 그려요
  const sign = (x, y, r, plus, c) => stroke(`M${n1(x - r)} ${n1(y)}H${n1(x + r)}` + (plus ? `M${n1(x)} ${n1(y - r)}V${n1(y + r)}` : ""), c, n1(r * .62));

  // 회로 그림에 쓰는 숫자. 부품마다 그림이 놓이는 네모(img)와 손으로 누르는 네모(hit)
  function geo(q, B) {
    const g = Y.board(q, B), sp = g.span, parts = {}, k = Math.max(.42, Math.min(1.15, sp / 160)), others = (a, b) => Object.keys(g.at).filter((t) => t !== a && t !== b).map((t) => g.at[t]);
    for (const [n, p] of Object.entries(q.parts)) {
      const [x, y] = g.mid[n], a = g.at[n + ".1"], b = g.at[n + ".2"]; let r;
      if (p.kind === "cell") { const w = sp - 44 * k, h = w * RATIO.cell; r = { x: x - w / 2, y: y - h * .5, w, h }; }
      else if (p.kind === "bulb") { const h = Math.min(sp * 1.06, (sp - 40 * k) * RATIO.bulb), w = h / RATIO.bulb; r = { x: x - w / 2, y: y + sp * .17 - h, w, h, gx: x, gy: y + sp * .17 - h + h * .21, gr: w * .25 }; }
      else if (p.kind === "motor") { const w = sp - 34 * k, h = w * RATIO.motor; r = { x: x - w / 2, y: y - h * .56, w, h, gx: x, gy: y - h * .06, gr: h * .42 }; }
      else if (p.kind === "magnet") { const h = sp * 1.02, w = h / RATIO.magnet; r = { x: x - w * .49, y: y - h * .5, w, h, gx: x, gy: y, gr: w * .3 }; }
      else if (p.kind === "switch") { const L = sp * .9 - 40 * k, t = L * RATIO.switch; r = { x: x - t / 2, y: y - L / 2, w: t, h: L, L, t }; }
      else if (p.kind === "gap") { const L = sp * .9 - 30 * k; r = { x: x - L * .24, y: y - L / 2, w: L * .48, h: L, L }; }
      else { const s = Math.min(B[3] * .72, B[2] * .42); if (p.kind === "bareBulb") { const w = s / RATIO.barebulb; r = { x: x - w / 2, y: y - s / 2, w, h: s, s, gx: x, gy: y - s * .22, gr: w * .47 }; } else { const L = s * .92 - 34 * k, t = L * RATIO.barecell; r = { x: x - t / 2, y: y - L / 2, w: t, h: L, L, t, s }; } }
      r.cx = x; r.cy = y; r.kind = p.kind; const hw = Math.max(r.w, 60) / 2, hh = Math.max(r.h, 60) / 2, my = r.y + r.h / 2; r.hit = [x - hw, my - hh, hw * 2, hh * 2]; if (p.flip) { const side = /^bare/.test(p.kind); r.turn = side ? [x - r.w / 2 - 34, y] : [x, r.y - 30 * Math.max(k, .8)]; } parts[n] = r; void a; void b;
    }
    const boxes = Object.values(parts).map((r) => r.kind === "bulb" ? [r.x, r.y + r.h * .42, r.w, r.h * .58] : [r.x, r.y, r.w, r.h]), cache = new Map(), wire = (a, b) => { const id = a < b ? a + "|" + b : b + "|" + a; if (!cache.has(id)) { const [c, d] = id.split("|"); cache.set(id, Y.wire(g.at[c], g.at[d], B, others(c, d), boxes)); } const p = cache.get(id); return a < b ? p : p.slice().reverse(); };
    return { ...g, parts, k, wire, far: (a, b) => Math.hypot(g.at[a][0] - g.at[b][0], g.at[a][1] - g.at[b][1]) };
  }
  // 부품 하나
  function part(q, s, n, g, o) {
    const p = q.parts[n], r = g.parts[n], k = g.k, a = g.at[n + ".1"], b = g.at[n + ".2"], hot = o.hot && o.hot.includes(n), on = o.level || 0; let t = "";
    if (p.kind === "cell") {
      const plus2 = s.plus[n] === 2, cx = r.cx, y = r.y + r.h * .34; t += strap(a, [r.x + 4, a[1]], k) + strap([r.x + r.w - 4, b[1]], b, k); const im = pic("parts/cell" + (hot ? "_hot" : ""), -r.w / 2, 0, r.w, r.h); t += `<g transform="translate(${n1(cx)} ${n1(r.y)})${plus2 ? "" : " scale(-1 1)"}">${o.turned === n ? `<g class="turning">${im}</g>` : im}</g>`;
      const d = plus2 ? 1 : -1; t += sign(cx + d * r.w * .225, y, r.w * .06, true, INK) + sign(cx - d * r.w * .06 - d * r.w * .1, y, r.w * .052, false, MOSI);
    } else if (p.kind === "bareCell") {
      const up = s.plus[n] === 1, im = pic("parts/barecell" + (hot ? "_hot" : ""), -r.L / 2, -r.t / 2, r.L, r.t); t += strap(a, [a[0], r.y + 6], k) + strap([b[0], r.y + r.h - 6], b, k) + `<g transform="translate(${n1(r.cx)} ${n1(r.cy)}) rotate(${up ? -90 : 90})">${im}</g>`; const d = up ? -1 : 1; t += sign(r.cx, r.cy + d * r.L * .30, r.L * .045, true, INK) + sign(r.cx - r.t * .05, r.cy - d * r.L * .20, r.L * .045, false, MOSI);
    } else if (p.kind === "bulb") {
      t += strap(a, [r.x + r.w * .14, a[1]], k) + strap([r.x + r.w * .86, b[1]], b, k) + pic("parts/bulb", r.x, r.y, r.w, r.h) + (on ? shine(r, on, k) : "");
    } else if (p.kind === "bareBulb") {
      const x = g.at[n + ".x"]; t += strap([r.cx + r.w * .26, b[1]], b, k) + pic("parts/barebulb", r.x, r.y, r.w, r.h) + (on ? shine(r, on, k) : ""); if (o.names) { const f = Math.max(15, 19 * k), nm = (c, w, dx, dy, an) => [`fill="none" stroke="${INK}" stroke-width="${n1(f * .28)}" stroke-linejoin="round"`, `fill="${MOSI}"`].map((st) => `<text x="${n1(c[0] + dx)}" y="${n1(c[1] + dy)}" font-size="${n1(f)}" text-anchor="${an}" font-family="CircuitText" font-weight="800" ${st}>${w}</text>`).join(""); t += nm(a, "꼭지", -30, 6, "end") + nm(b, "꼭지쇠", 28, 6, "start") + nm(x, "유리", -30, 6, "end"); }
    } else if (p.kind === "motor") {
      const hx = r.x + r.w * .235, hy = r.y + r.h * .53, fw = r.w * 132 / 251, fh = r.h * 172 / 177, im = pic("parts/fan", -(hx - r.x), -(hy - r.y) + r.h * .025, fw, fh); t += strap(a, [r.x + r.w * .3, a[1]], k) + strap([r.x + r.w * .92, b[1]], b, k) + pic("parts/motor", r.x, r.y, r.w, r.h) + `<g transform="translate(${n1(hx)} ${n1(hy)}) scale(.84 1)">${on ? `<ellipse rx="${n1(fw * .58)}" ry="${n1(fw * .58)}" fill="#C8463F" opacity="${on > 1 ? .34 : .2}"/>` : ""}<g class="${on ? "spin" + on : ""}"><g transform="scale(${n1(1 / .84 * 100) / 100} 1)">${im}</g></g></g>`; if (on) t += rings(r.gx, r.gy, r.gr * 1.5, on, k);
    } else if (p.kind === "magnet") {
      const l = [r.x + r.w * .015, r.y + r.h * .287], e = [r.x + r.w * .99, r.y + r.h * .703], lead = (u, v) => stroke(`M${n1(u[0])} ${n1(u[1])}Q${n1((u[0] + v[0]) / 2)} ${n1(u[1])} ${n1(v[0])} ${n1(v[1])}`, INK, 6 * k) + stroke(`M${n1(u[0])} ${n1(u[1])}Q${n1((u[0] + v[0]) / 2)} ${n1(u[1])} ${n1(v[0])} ${n1(v[1])}`, COPPER, 3.6 * k); t += lead(l, a) + lead(e, b) + pic("parts/magnet", r.x, r.y, r.w, r.h);
      if (on) { const x = r.x + r.w * .492, low = r.y + r.h, c = r.w * .27; t += [[0, 0], [-.62, -.1], [.62, -.1]].slice(0, on > 1 ? 3 : 1).map(([u, v], i) => `<g transform="translate(${n1(x + u * c)} ${n1(low + c * (.36 + v))}) rotate(${-45 + i * 9})">${pic("things/clip", -c * .5, -c * .5, c, c)}</g>`).join(""); if (o.pole) { const R0 = Math.max(12, 16 * k); t += badge(x + r.w * .3, r.y + r.h * .05, R0, o.pole === "N" ? "S" : "N") + badge(x + r.w * .3, low - r.h * .04, R0, o.pole, true); } }
    } else if (p.kind === "switch") {
      const rot = p.at === "left" ? 90 : -90, u = r.L / 282, dir = p.at === "left" ? 1 : -1, hx = -r.L / 2 + 64 * u, hy = -r.t / 2 + 33 * u; t += strap(a, [r.cx, r.y + 5], k) + strap([r.cx, r.y + r.h - 5], b, k) + `<g transform="translate(${n1(r.cx)} ${n1(r.cy)}) rotate(${rot})${dir < 0 ? "" : ""}">${pic("parts/switch", -r.L / 2, -r.t / 2, r.L, r.t)}<g transform="translate(${n1(hx)} ${n1(hy)}) rotate(${s.closed ? 0 : -34})">${pic("parts/lever", -19 * u, -59 * u, 243 * u, 77 * u)}</g></g>`;
    } else if (p.kind === "gap") {
      const c = r.L * .40, clip = (pt, ang) => `<g transform="translate(${n1(pt[0])} ${n1(pt[1])}) rotate(${ang})">${pic("parts/clipend", -c, -c * RATIO.clipend * .08, c, c * RATIO.clipend)}</g>`, box = r.L * .52; if (s.gap) { const f = RATIO[s.gap], w = f > 1 ? box / f : box, h = f > 1 ? box : box * f; t += pic("things/" + s.gap, r.cx - w / 2, r.cy - h / 2, w, h); } else t += `<circle cx="${n1(r.cx)}" cy="${n1(r.cy)}" r="${n1(box * .42)}" fill="${MOSI}" fill-opacity=".34" stroke="${INK}" stroke-width="2.4" stroke-dasharray="7 7"/>`; t += clip([a[0], a[1] + 4], -69) + clip([b[0], b[1] - 4], 111);
    }
    return t;
  }
  const rings = (x, y, r, level, k) => [1.0, 1.34].slice(0, level).map((m, i) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r * m)}" fill="none" stroke="${MUSTARD}" stroke-width="${n1((i ? 4 : 5) * k)}" opacity="${i ? .8 : .95}"/>`).join("");
  // 켜진 전구: 유리가 노랗게 빛나고 빛 고리가 하나 또는 둘
  const shine = (r, level, k) => `<ellipse cx="${n1(r.gx)}" cy="${n1(r.gy)}" rx="${n1(r.gr)}" ry="${n1(r.gr * 1.02)}" fill="url(#lamp${level})"/>` + rings(r.gx, r.gy, r.gr * 1.42, level, k);

  // 전자석 그림 속 전선이 지나는 자리(그림 너비, 높이의 몇 배). 왼쪽 끝에서 감은 곳을 돌아 오른쪽 끝까지
  const COIL = [[.015, .287], [.14, .3], [.27, .235], [.43, .21], [.44, .25], [.58, .31], [.44, .4], [.58, .5], [.44, .6], [.6, .72], [.76, .73], [.87, .69], [.99, .703]];
  // 전기가 지나가는 한 바퀴를 한 줄로. 부품 속도 지나가니 점의 사이와 빠르기가 어디서나 같아요
  function flow(q, s, g) {
    const loop = G.loop(q, s); if (!loop.length) return null; const pts = []; loop.forEach((e) => { if (e.wire) pts.push(...g.wire(e.from, e.to)); else { const a = g.at[e.from], b = g.at[e.to], r = g.parts[e.part]; pts.push(a); if (r.kind === "bulb") pts.push([r.cx - r.w * .1, a[1]], [r.cx - r.w * .09, r.gy + r.gr * .2], [r.cx, r.gy - r.gr * .3], [r.cx + r.w * .09, r.gy + r.gr * .2], [r.cx + r.w * .1, b[1]]); else if (r.kind === "bareBulb") { const p = [[r.cx - r.w * .1, r.cy + r.h * .12], [r.cx, r.gy - r.gr * .1], [r.cx + r.w * .1, r.cy + r.h * .12]]; pts.push(...(e.from.endsWith(".1") ? p : p.slice().reverse())); } else if (r.kind === "magnet") { const p = COIL.map(([u, v]) => [r.x + r.w * u, r.y + r.h * v]), on = e.from.endsWith(".1"), [t1, t2] = on ? [a, b] : [b, a]; p.unshift([(t1[0] * 2 + p[0][0]) / 3, t1[1] * .45 + p[0][1] * .55]); const z = p[p.length - 1]; p.push([(t2[0] * 2 + z[0]) / 3, t2[1] * .45 + z[1] * .55]); pts.push(...(on ? p : p.reverse())); } pts.push(b); } });
    pts.push(pts[0]); let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return { d: line(pts), len, loop };
  }
  const dots = (f, k, fast) => { const step = f.len / Math.max(6, Math.round(f.len / (54 * k))), da = `stroke-dasharray="0 ${step.toFixed(2)}"`; return `<g class="flow${fast ? " fast" : ""}" style="--step:${step.toFixed(2)}px"><path d="${f.d}" fill="none" stroke="${INK}" stroke-width="${n1(12 * k)}" stroke-linecap="round" ${da}/><path d="${f.d}" fill="none" stroke="#FFE9A6" stroke-width="${n1(8 * k)}" stroke-linecap="round" ${da}/></g>`; };
  const DEFS = `<defs><radialGradient id="lamp1"><stop offset="0" stop-color="#FFF6CF" stop-opacity=".95"/><stop offset=".6" stop-color="#FFDF85" stop-opacity=".72"/><stop offset="1" stop-color="#F3BE4E" stop-opacity=".5"/></radialGradient><radialGradient id="lamp2"><stop offset="0" stop-color="#FFFDF0"/><stop offset=".6" stop-color="#FFEDA6" stop-opacity=".95"/><stop offset="1" stop-color="#FFD25F" stop-opacity=".85"/></radialGradient><radialGradient id="glow"><stop offset="0" stop-color="#FFD978" stop-opacity=".9"/><stop offset=".45" stop-color="#F4BE55" stop-opacity=".42"/><stop offset="1" stop-color="#F4BE55" stop-opacity="0"/></radialGradient></defs>`;
  // 단자 하나. pick이면 고른 단자, near면 전선이 붙을 단자
  const dot = (p, d, st) => `${st ? `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="${n1(d * .72)}" fill="${MUSTARD}" fill-opacity="${st === "near" ? .55 : .35}" stroke="${INK}" stroke-width="2.4"/>` : ""}${pic("parts/terminal", p[0] - d / 2, p[1] - d / 2, d, d)}`;
  const ringAt = (x, y, r, cls) => `<g class="${cls || "ringed"}"><circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="none" stroke="${INK}" stroke-width="9"/><circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="none" stroke="${MUSTARD}" stroke-width="5.5"/></g>`;

  // 회로 한 장. o: { flow 점, names 꼭지 이름, lit 밝힐 전선들, light 불빛 번짐, turned 방금 돌린 전지, seen 길 따라가기에서 지나온 부품, turns 돌리기 표시 }
  function circuit(q, s, g, o) {
    o = o || {}; const [X, Yy, W, H] = o.box, look = window.CircuitRules.look(q, s), load = G.loadOf(q), hot = look.hot ? look.hotCells : null, hotW = look.hot ? window.CircuitRules.hotWires(q, s) : [], c = tints(s.wires), r = g.parts[load], level = look.level, pole = window.CircuitRules.poleOf(q, look); let t = DEFS;
    if (level && r.kind !== "magnet" && o.light !== false) t += `<circle cx="${n1(r.gx)}" cy="${n1(r.gy)}" r="${n1(Math.min(W, H) * (level > 1 ? .86 : .56))}" fill="url(#glow)" opacity="${level > 1 ? 1 : .8}"/>`;
    s.wires.forEach((w) => { const p = g.wire(w[0], w[1]); if (o.lit && o.lit.includes(w)) t += stroke(line(p), INK, 23 * g.k) + stroke(line(p), MUSTARD, 19 * g.k); t += `<g${hotW.includes(w) ? ' class="hotwire"' : ""}>${hotW.includes(w) ? stroke(line(p), "#D9553F", 20 * g.k, ' stroke-opacity=".55"') : ""}${cable(p, c(w), g.k, w[2] === "broken")}</g>`; });
    Object.keys(q.parts).forEach((n) => { const v = g.parts[n]; if (o.seen && o.seen.includes(n)) t += `<rect x="${n1(v.hit[0] - 4)}" y="${n1(v.hit[1] - 4)}" width="${n1(v.hit[2] + 8)}" height="${n1(v.hit[3] + 8)}" rx="26" fill="${MUSTARD}" fill-opacity=".42" stroke="${INK}" stroke-width="2.4"/>`; t += part(q, s, n, g, { level: n === load ? level : 0, hot, pole: q.goal.pole || q.free || o.poles ? pole : null, turned: o.turned, names: o.names }); });
    const f = level && o.flow !== false ? flow(q, s, g) : null; if (f) t += dots(f, g.k, level > 1);
    Object.keys(g.at).forEach((n) => { t += dot(g.at[n], Y.DOT * Math.min(1, g.k * 1.15), o.pick === n ? "pick" : null); }); void X; void Yy; return t;
  }
  const svg = (box, inner, cls) => `<svg class="${cls || "circuit"}" width="${box[2]}" height="${box[3]}" viewBox="0 0 ${box[2]} ${box[3]}" aria-hidden="true"><g transform="translate(${-box[0]} ${-box[1]})">${inner}</g></svg>`;
  // 작은 전구 그림(두 밝기 견주기)
  const mini = (level, w) => { const h = w * RATIO.bulb, r = { gx: w / 2, gy: h * .21, gr: w * .25 }; return `<svg width="${n1(w)}" height="${n1(h)}" viewBox="0 0 ${n1(w)} ${n1(h)}" aria-hidden="true">${DEFS}<circle cx="${n1(r.gx)}" cy="${n1(r.gy)}" r="${n1(w * (level > 1 ? .8 : .5))}" fill="url(#glow)"/>${pic("parts/bulb", 0, 0, w, h)}${shine(r, level, w / 150)}</svg>`; };

  const I = (d, w) => `<svg viewBox="0 0 48 48" class="icon" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${w || 5}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICON = {
    back: I('<path d="M29.500 10.500c-4.500 5-9 9-14 13.500 5 4 9.500 8.500 14 13.500"/>'), home: I('<path d="M8.500 23.500C14 19 19 14.500 24 9.500c5 5 10 9.500 15.500 14M13 21v17.500h22V21M20.500 38v-9.500h7V38"/>', 4), redo: I('<path d="M12.500 17.500A14 14 0 1 1 10 27"/><path d="M12.200 8.500l.2 9.300 9.200-.3"/>', 4.6),
    sound: I('<path d="M8 19.500h7L24.500 11v26L15 28.500H8ZM31 18.500c3 3.500 3 7.500 0 11M36 13.500c6 6.500 6 14.500 0 21"/>', 3.8), mute: I('<path d="M8 19.500h7L24.500 11v26L15 28.500H8ZM31.500 19l9 10M40.500 19l-9 10"/>', 3.8), say: I('<path d="M9 20h6.500L24 12.500v23L15.500 28H9ZM30 19c2.500 3 2.500 7 0 10M34.500 14.500c5 5.500 5 13.500 0 19"/>', 4),
    book: I('<path d="M24 13.500c-4.500-3.800-10-4.600-16-4v26c6-.6 11.500.2 16 4 4.500-3.800 10-4.600 16-4v-26c-6-.6-11.500.2-16 4ZM24 13.500v26"/>', 3.8), lock: I('<path d="M12 22h24v17.500H12ZM17 21.500v-5.500c0-9 14-9 14 0v5.500M24 28.500v4.500"/>', 4), check: I('<path d="M10 25.500c4 3 7 6.500 9.500 11C24.500 26 30.500 18 39 11.500"/>', 5.5), close: I('<path d="M13 13.500c7.500 7 14.500 14 22 21.500M35 13c-7.500 7.500-14.500 14.500-22 22"/>', 5),
    turn: I('<path d="M39.500 19A16 14 0 0 0 9.500 20M8.500 29a16 14 0 0 0 30 -1"/><path d="M40.500 9.500l-.6 9.800-9.400-1.600M7.500 38.500l.8-9.800 9.400 1.800"/>', 4.6), paper: I('<path d="M12.500 8.500h17l7 7.500v23.500h-24ZM18 20h12.500M18 26.500h12.500M18 33h8"/>', 3.6), plug: I('<path d="M17.500 8v8.500M30.500 8v8.500M12.500 17h23v6.500c0 14-23 14-23 0ZM24 34.500v6"/>', 4),
  };
  window.Art = { ICON, INK, INDIGO, MUSTARD, MOSI }; window.Draw = { circuit, svg, geo, flow, dots, cable, line, stroke, ringAt, dot, mini, pic, tints, badge, DEFS };
})();
