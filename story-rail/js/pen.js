// 이야기 기찻길: 손가락으로 그리기. 그림은 사진이 아니라 선으로 적어서 아주 작아요.
//  적는 모양: 색번호굵기:점점점;…   점 하나는 x, y 두 글자씩(36진수, 0~1295 → 칸 0~999)
(function () {
  "use strict";
  const N = 1000, INK = ["#3b3f4c", "#e8695a", "#f3b53a", "#57a773", "#4c94d6", "#9a6fc0", "#a8714b", "#ffffff"], WIDE = [10, 22, 46], MAX = 40000;
  const two = (n) => Math.max(0, Math.min(N - 1, Math.round(n))).toString(36).padStart(2, "0");
  function read(text) { return String(text || "").split(";").filter(Boolean).map((s) => { const [h, p] = s.split(":"), pts = []; for (let i = 0; i + 4 <= (p || "").length; i += 4) pts.push([parseInt(p.slice(i, i + 2), 36), parseInt(p.slice(i + 2, i + 4), 36)]); return { c: Math.min(INK.length - 1, parseInt(h[0], 36) || 0), w: Math.min(2, parseInt(h[1], 36) || 0), pts }; }).filter((s) => s.pts.length && s.pts.every((p) => p[0] < N * 1.3 && p[1] < N * 1.3)); }
  const pack = (L) => L.map((s) => `${s.c}${s.w}:${s.pts.map((p) => two(p[0]) + two(p[1])).join("")}`).join(";");
  function line(g, s, k, pale) { // 색연필처럼: 옅은 선 위에 조금 어긋난 선을 한 번 더
    const P = s.pts, go = (dx, dy) => { g.beginPath(); g.moveTo(P[0][0] * k + dx, P[0][1] * k + dy); if (P.length === 1) g.lineTo(P[0][0] * k + dx + .1, P[0][1] * k + dy); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; g.quadraticCurveTo(a[0] * k + dx, a[1] * k + dy, (a[0] + b[0]) / 2 * k + dx, (a[1] + b[1]) / 2 * k + dy); } if (P.length > 1) g.lineTo(P.at(-1)[0] * k + dx, P.at(-1)[1] * k + dy); g.stroke(); };
    g.lineCap = g.lineJoin = "round"; g.strokeStyle = pale && s.c !== 7 ? "#5a5f6e" : INK[s.c]; const w = WIDE[s.w] * k; g.globalAlpha = pale ? .55 : .82; g.lineWidth = pale ? Math.max(1, Math.min(w, 9 * k)) : w; go(0, 0); if (!pale && s.c !== 7) { g.globalAlpha = .4; g.lineWidth = w * .55; go(w * .16, -w * .12); } g.globalAlpha = 1;
  }
  function paint(cv, text, o) { o = o || {}; const g = cv.getContext("2d"); if (!g) return; const L = Array.isArray(text) ? text : read(text); g.clearRect(0, 0, cv.width, cv.height); let k = cv.width / N, x = 0, y = 0; if (o.fit && L.length) { let a = N, b = N, c = 0, d = 0; L.forEach((s) => s.pts.forEach((p) => { const r = WIDE[s.w] / 2; a = Math.min(a, p[0] - r); b = Math.min(b, p[1] - r); c = Math.max(c, p[0] + r); d = Math.max(d, p[1] + r); })); const z = Math.max(c - a, d - b, 120); k = cv.width / z; x = -(a - (z - (c - a)) / 2) * k; y = -(b - (z - (d - b))) * k; } g.save(); g.translate(x, y); L.forEach((s) => line(g, s, k, o.pale)); g.restore(); }
  function thin(P) { const o = [P[0]]; for (let i = 1; i < P.length; i++) if (i === P.length - 1 || Math.hypot(P[i][0] - o.at(-1)[0], P[i][1] - o.at(-1)[1]) > 7) o.push(P[i]); return o; }
  // 그림판: el(캔버스)에 그려요. change()는 바뀔 때마다
  function board(el, start, change) {
    let L = read(start), now = null, c = 0, w = 1, full = false; const redo = () => paint(el, now ? L.concat(now) : L), at = (e) => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * N, (e.clientY - r.top) / r.height * N]; };
    const fit = () => { const r = el.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); const n = Math.max(200, Math.round((r.width || 500) * d)); if (el.width !== n) { el.width = el.height = n; } redo(); };
    el.addEventListener("pointerdown", (e) => { if (now || full) return; e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (x) { /* 없음 */ } now = { c, w, pts: [at(e)], id: e.pointerId }; redo(); });
    el.addEventListener("pointermove", (e) => { if (!now || e.pointerId !== now.id) return; const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; (ev.length ? ev : [e]).forEach((x) => now.pts.push(at(x))); redo(); });
    const up = (e) => { if (!now || e.pointerId !== now.id) return; L.push({ c: now.c, w: now.w, pts: thin(now.pts) }); now = null; if (pack(L).length > MAX) { L.pop(); full = true; } redo(); change(pack(L), full); };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    return { fit, color: (n) => { c = n; }, wide: (n) => { w = n; }, undo() { L.pop(); full = false; redo(); change(pack(L), full); }, clear() { L = []; full = false; redo(); change("", full); }, get text() { return pack(L); } };
  }
  window.Pen = { INK, WIDE, read, pack, paint, board };
})();
