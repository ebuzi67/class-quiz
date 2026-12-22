// 반짝반짝 회로 공방: 마지막 장면 '전기 약속'. 집 안 여덟 곳을 바르게 고치고, 약속 세 가지를 골라 닷새 동안 표시해요.
(function () {
  "use strict";
  const { el, at, div, text, btn } = UI, S = Sound, W = Words, H = W.H, P = () => Save.data.promise; let mode = null;
  const pic = (id, ok, b, cls) => { const e = at(el("img", "photo " + (cls || "")), b); e.src = `img/home/${id}${ok ? "_ok" : ""}.webp`; e.alt = ""; e.draggable = false; return e; };
  function show(m) { mode = m || (P().picks.length === 3 ? "card" : P().fixed.length === 8 ? "pick" : "home"); UI.show("promise", (w, h) => (mode === "card" ? card : grid)(w, h)); }
  function grid(w, h) {
    const L = Layout.place(w, h), root = el("div", "wrap morning"), [x, y, W0, H0] = L.all, foot = L.u * 4.6, cols = L.tall ? 2 : 4, rows = 8 / cols, p = L.p, cw = (W0 - p * (cols - 1)) / cols, ch = (H0 - foot - p * rows) / rows, pick = mode === "pick", full = P().fixed.length === 8; root.append(UI.back(L, () => { S.sfx("page"); if (pick && P().picks.length < 3) mode = "home"; Village.show(); }), UI.heading(L, pick ? H.title : "전기를 아끼고 안전하게"), UI.soundBtn(L));
    W.HOME.forEach((v, i) => {
      const ok = P().fixed.includes(v.id), sel = P().picks.includes(v.id), b = [x + (i % cols) * (cw + p), y + Math.floor(i / cols) * (ch + p), cw, ch], e = at(el("button", "cell btn" + (pick && sel ? " now" : "")), b), iw = cw - 24, ih = ch - 24, side = iw > ih * 1.5, s = side ? ih : Math.min(iw, ih - L.u * 3.1); e.type = "button"; e.setAttribute("aria-label", pick ? v.p : v.q);
      const t = pick ? v.p : ok ? v.w : v.q; if (side) e.append(pic(v.id, ok, [0, 0, s, s]), text("l", [s + 8, 0, iw - s - 8, ih], t, { max: L.u * 1.05, lh: 1.25 })); else e.append(pic(v.id, ok, [(iw - s) / 2, 0, s, s]), text("", [0, s + 2, iw, ih - s - 2], t, { max: L.u * 1.02, lh: 1.22 })); if (pick ? sel : ok) { const k = L.u * 1.8, m = div("stamp", [(side ? s : (iw + s) / 2) - k * .8, -4, k, k], Art.ICON.check); m.style.fontSize = k * .7 + "px"; e.append(m); }
      e.addEventListener("click", () => { S.unlock(); if (!pick) return ask(v); const l = P().picks, at2 = l.indexOf(v.id); if (at2 >= 0) l.splice(at2, 1); else if (l.length < 3) l.push(v.id); else { S.sfx("tap"); UI.toast("세 가지까지 고를 수 있어요. 하나를 빼고 골라요."); return; } S.sfx("snap"); Save.write(); UI.redraw(); }); root.append(e);
    });
    const fy = y + H0 - foot, t = pick ? H.pick : full ? H.all : H.start, go = pick ? P().picks.length === 3 : full, bw = Math.min(W0 * .4, L.u * 15); root.append(div("note", [x, fy, go ? W0 - bw - p : W0, foot]), UI.sayBtn([x + 12, fy + foot / 2 - L.u * 1.4, L.u * 2.8, L.u * 2.8], t), text("", [x + 16 + L.u * 2.8, fy + 8, (go ? W0 - bw - p : W0) - 32 - L.u * 2.8, foot - 16], t, { max: L.u * 1.4 })); if (go) root.append(btn("sign", [x + W0 - bw, fy, bw, foot], { text: pick ? H.done : H.make }, () => { S.sfx("right"); if (pick) P().days = []; Save.write(); show(pick ? "card" : "pick"); })); return root;
  }
  // 한 곳: 어떻게 할지 둘 가운데 골라요
  function ask(v) {
    let state = P().fixed.includes(v.id) ? "ok" : ""; const flip = v.id.length % 2 === 0; S.sfx("page"); UI.open((w, h) => { const u = Layout.base(w, h).u; return [Math.min(w - 16, u * 36), Math.min(h - 16, u * 32)]; }, (w, h, close, u) => {
      const iw = w - 26, ih = h - 26, foot = u * 5, th = u * 4, s = Math.min(ih - foot - th - 22, iw * .8), out = [pic(v.id, state === "ok", [(iw - s) / 2, 6, s, s], state === "ok" ? "new" : ""), text("", [u * 3.4, s + 6, iw - u * 6.8, th], state === "ok" ? v.w : state === "no" ? H.no : v.q, { max: u * 1.4 }), UI.sayBtn([0, s + 6 + (th - u * 2.8) / 2, u * 2.8, u * 2.8], () => (state === "ok" ? v.w : `${v.q} ${v.a}. ${v.b}.`))];
      if (state === "ok") out.push(btn("sign", [(iw - u * 13) / 2, ih - foot, u * 13, foot], { text: "좋아요" }, () => { S.sfx("tap"); close(); UI.redraw(); })); else { const bw = (iw - 10) / 2, two = [[v.a, () => { state = "ok"; if (!P().fixed.includes(v.id)) P().fixed.push(v.id); Save.write(); S.sfx("right"); UI.sheet.redraw(); }], [v.b, () => { state = "no"; S.sfx("think"); UI.sheet.redraw(); }]]; if (flip) two.reverse(); two.forEach(([t, fn], i) => out.push(btn("note", [i * (bw + 10), ih - foot, bw, foot], { text: t, max: u * 1.35 }, fn))); } return out;
    }, () => UI.redraw());
  }
  // 약속표: 약속 세 가지 × 닷새
  function card(w, h) {
    const L = Layout.place(w, h), root = el("div", "wrap morning"), [x, y, W0, H0] = L.all, foot = L.u * 4.2, u = L.u, box = div("cell", [x, y, W0, H0 - foot - L.p]), iw = W0 - 24, ih = H0 - foot - L.p - 24, hd = u * 2.6, rh = (ih - hd) / 3, dw = Math.min(u * 4.6, iw * (L.tall ? .125 : .1)), tx = iw - dw * 5, on = new Set(P().days), n = on.size; root.append(UI.back(L, () => { S.sfx("page"); Village.show(); }), UI.heading(L, H.title), UI.soundBtn(L));
    H.days.forEach((d, i) => box.append(text("x blue", [tx + dw * i, 0, dw, hd], L.tall ? `${i + 1}일` : d, { max: u * 1.05, font: "extra", min: 11 })));
    P().picks.forEach((id, r) => { const v = W.HOME.find((q) => q.id === id), s = Math.min(rh - 12, tx * .3), yy = hd + r * rh; box.append(div("rule", [0, yy, iw, 2]), pic(id, true, [2, yy + (rh - s) / 2, s, s]), text("l", [s + 12, yy + 4, tx - s - 20, rh - 8], v.p, { max: u * 1.3, lh: 1.28 })); for (let i = 0; i < 5; i++) { const k = r * 5 + i, d = Math.min(dw - 4, rh - 14, 84), ok = on.has(k), b = btn("disc", [tx + dw * i + (dw - d) / 2, yy + (rh - d) / 2, d, d], { ...(ok ? { icon: "check" } : { text: String(i + 1), max: u * 1.1 }), on: ok, label: `${r + 1}번 약속 ${H.days[i]}` }, () => { const l = P().days, a = l.indexOf(k); if (a >= 0) l.splice(a, 1); else l.push(k); Save.write(); S.sfx(a >= 0 ? "tap" : "right"); UI.redraw(); }); box.append(b); } }); root.append(box);
    const fy = y + H0 - foot, bw = Math.min(W0 * .42, u * 14); root.append(div("note", [x, fy, W0 - bw - L.p, foot]), text("", [x + 14, fy + 8, W0 - bw - L.p - 28, foot - 16], n === 15 ? "닷새 동안 약속을 모두 지켰어요!" : H.keep, { max: u * 1.3 }), btn("note", [x + W0 - bw, fy, bw, foot], { icon: "redo", text: H.redo, max: u * 1.1 }, () => { S.sfx("page"); show("pick"); })); return root;
  }
  window.Promise8 = { show, ask, get mode() { return mode; } };
})();
