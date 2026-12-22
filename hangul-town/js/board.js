// 글자 공방 마을: 글자 칸과 자음·모음 조각 (끌기와 누르기 둘 다)
(function () {
  "use strict";
  const H = window.Hangul, NS = "http://www.w3.org/2000/svg";
  const PARTS = ["cho", "jung", "jong"];
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  // opt: {word, start, jong(받침 자리를 보이나), tray, mode: "make"|"fix", onPick, onChange, onReject}
  function Board(sheet, trayBox, opt) {
    const goal = H.splitWord(opt.word), n = goal.length, tall = opt.jong ? 132 : 104;
    const cells = opt.start ? H.splitWord(opt.start) : goal.map(() => ({ cho: "", jung: "", jong: "" }));
    let sel = null, target = null, frames = new Set(), ghosts = {}, locked = false, drag = null;

    // ── 자리의 위치 (viewBox 100 × tall) ──
    const T = opt.jong ? 0.9 : 1;
    function box(part, jung) {
      if (part === "jong") return [20, 98, 60, 30];
      if (!jung) return part === "cho" ? [9, 9, 48 * T, 48 * T] : null;
      if (H.isVertical(jung)) return part === "cho" ? [8, 14, 46, 66 * T] : [58, 7, 34, 84 * T + 3];
      return part === "cho" ? [23, 7, 54, 45 * T] : [8, 55 * T + 3, 84, 38 * T];
    }
    function partAt(i, x, y) { // 칸 안의 어느 자리를 눌렀나 (0~100, 0~tall)
      const c = cells[i];
      if (opt.jong && y > (c.jong && c.cho && c.jung ? 84 : 95)) return "jong";
      if (!c.jung) return x < 60 && y < 60 ? "cho" : "jung";
      return H.isVertical(c.jung) ? (x > 56 ? "jung" : "cho") : (y > (c.jong ? 48 : 54) ? "jung" : "cho");
    }
    const shape = (b, cls, r) => `<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" rx="${r || 9}" class="${cls}"/>`;
    const L = () => { const a = 9 + 48 * T + 6, b = 92 * T + 2; return `<path d="M${a + 6} 9H86a6 6 0 0 1 6 6V${b - 6}a6 6 0 0 1-6 6H15a6 6 0 0 1-6-6V${a + 6}a6 6 0 0 1 6-6H${a - 6}a6 6 0 0 0 6-6V15a6 6 0 0 1 6-6Z" class="slot v"/>`; };
    function tile(b, j, cls) {
      const fs = Math.min(b[2] * 1.12, b[3] * 1.12, 62), v = H.isVowel(j);
      const cy = j === "ㅡ" ? 0.155 : v ? (H.isVertical(j) ? 0.345 : 0.295) : 0.315;
      return shape(b, `piece ${v ? "v" : "c"} ${cls || ""}`) + `<text x="${b[0] + b[2] / 2}" y="${b[1] + b[3] / 2 + cy * fs}" font-size="${fs}" class="jamo ${v ? "v" : "c"} ${cls || ""}">${j}</text>`;
    }
    function draw(i, pop) {
      const c = cells[i], g = ghosts[i] || {}, both = c.cho && c.jung, svg = cellEls[i].firstChild; let s = "";
      if (both) {
        const full = !!c.jong, fs = full ? 104 : 92 * (opt.jong ? 1 : 1.04), cy = full ? tall / 2 : (opt.jong ? 49 : 52);
        s += `<text x="50" y="${cy + 0.31 * fs}" font-size="${fs}" class="whole${pop ? " pop" : ""}">${H.compose(c)}</text>`;
      } else {
        const jv = c.jung || g.jung;
        s += c.cho ? tile(box("cho", jv), c.cho) : g.cho ? tile(box("cho", jv), g.cho, "ghost") : shape(box("cho", jv), "slot c");
        s += c.jung ? tile(box("jung", c.jung), c.jung) : g.jung ? tile(box("jung", g.jung), g.jung, "ghost") : L();
      }
      if (opt.jong && !(both && c.jong)) s += c.jong ? tile(box("jong"), c.jong) : g.jong ? tile(box("jong"), g.jong, "ghost") : shape(box("jong"), "slot c");
      if (target && target.i === i) {
        const p = target.k; let b;
        if (p === "jong") b = both && c.jong ? [6, 84, 88, 44] : box("jong");
        else if (!both) b = box(p, c.jung) || [9, 9, 83, 92 * T - 7];
        else { const h = c.jong ? 78 : 92 * T + 4; b = H.isVertical(c.jung) ? (p === "cho" ? [5, 6, 50, h - 6] : [57, 6, 38, h - 6]) : (p === "cho" ? [5, 5, 90, h * 0.55] : [5, h * 0.58, 90, h * 0.42]); }
        s += shape(b, "aim", 10);
      }
      svg.innerHTML = s;
      cellEls[i].classList.toggle("look", frames.has(i));
      cellEls[i].setAttribute("aria-label", `${i + 1}번째 글자 ${H.compose(c) || "빈칸"}`);
    }
    const drawAll = () => cells.forEach((_, i) => draw(i));

    // ── 칸 만들기 ──
    sheet.innerHTML = "";
    const cellEls = cells.map((_, i) => {
      const e = el("div", "cell"); e.setAttribute("role", "button"); const v = document.createElementNS(NS, "svg"); v.setAttribute("viewBox", `0 0 100 ${tall}`); e.appendChild(v); sheet.appendChild(e);
      e.addEventListener("pointerup", (ev) => { if (drag || locked) return; const r = e.getBoundingClientRect(); tapCell(i, (ev.clientX - r.left) / r.width * 100, (ev.clientY - r.top) / r.height * tall); });
      return e;
    });
    function fit() {
      const w = sheet.clientWidth, h = sheet.clientHeight, gap = Math.min(16, w * 0.02); if (!w || !h) return;
      const cw = Math.floor(Math.min((w - gap * (n - 1)) / n, h * 100 / tall, 250)); sheet.style.gap = gap + "px"; cellEls.forEach((e) => { e.style.width = cw + "px"; e.style.height = Math.floor(cw * tall / 100) + "px"; });
    }

    // ── 조각 쟁반: 자음은 왼쪽, 모음은 오른쪽, 두 줄 ──
    trayBox.innerHTML = ""; trayBox.classList.remove("off"); // 앞 손님 때 잠근 쟁반을 다시 열어요
    const groups = [opt.tray.filter((p) => !H.isVowel(p)), opt.tray.filter(H.isVowel)].map((ps, gi) => {
      const g = el("div", "group " + (gi ? "vows" : "cons")); g.style.setProperty("--cols", Math.max(1, Math.ceil(ps.length / 2)));
      ps.sort((a, b) => (gi ? H.JUNG : H.CHO).indexOf(a) - (gi ? H.JUNG : H.CHO).indexOf(b)).forEach((p) => {
        const b = el("button", "tile " + (gi ? "v" : "c"), `<span>${p}</span>`); b.type = "button"; b.dataset.j = p; b.setAttribute("aria-label", H.NAMES[p]);
        b.addEventListener("pointerdown", (ev) => grab(ev, b, p));
        b.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); if (!locked) tapTile(b, p); } });
        g.appendChild(b);
      });
      trayBox.appendChild(g); return g;
    });

    const clearSel = () => { if (sel) sel.b.classList.remove("held"); sel = null; sheet.classList.remove("ready"); };
    function tapTile(b, p) {
      opt.onPick(p);
      if (target) { // 자리를 먼저 고르고 조각을 누른 때
        const t = target, fits = H.isVowel(p) ? t.k === "jung" : t.k !== "jung";
        if (fits) { target = null; put(t.i, t.k, p); return; }
        const i = t.i; target = null; draw(i);
      }
      if (sel && sel.p === p) { clearSel(); return; }
      clearSel(); sel = { b, p }; b.classList.add("held"); sheet.classList.add("ready");
    }
    function slotFor(i, p, y) { // 모음은 어디에 놓아도 모음 자리, 자음은 위쪽이면 첫소리 아래쪽이면 받침
      if (H.isVowel(p)) return "jung"; return opt.jong && y > tall * 0.64 ? "jong" : "cho";
    }
    function tapCell(i, x, y) {
      if (sel) { const p = sel.p; clearSel(); put(i, slotFor(i, p, y), p); return; }
      const k = partAt(i, x, y), old = target;
      if (old) { target = null; draw(old.i); }
      if (cells[i][k] && opt.mode === "make") { cells[i][k] = ""; draw(i); opt.onChange("off"); return; }
      if (old && old.i === i && old.k === k) { if (cells[i][k] && k === "jong") { cells[i][k] = ""; draw(i); opt.onChange("off"); } return; }
      target = { i, k }; draw(i); opt.onChange("aim");
    }
    function put(i, k, p) {
      if (k === "jong" && !H.JONG.includes(p)) { // ㄸ ㅃ ㅉ은 받침이 될 수 없어요
        if (!cells[i].cho) k = "cho"; else { cellEls[i].classList.remove("no"); void cellEls[i].offsetWidth; cellEls[i].classList.add("no"); opt.onReject && opt.onReject(p); return; }
      }
      cells[i][k] = p; frames.delete(i); if (ghosts[i]) { delete ghosts[i][k]; } draw(i, true); opt.onChange("put");
    }

    // ── 끌기 ──
    function grab(ev, b, p) {
      if (locked || drag || (ev.button && ev.button > 0)) return;
      ev.preventDefault(); const r = b.getBoundingClientRect();
      drag = { id: ev.pointerId, b, p, x0: ev.clientX, y0: ev.clientY, moved: false, w: r.width, over: -1 };
      try { b.setPointerCapture(ev.pointerId); } catch (e) { /* 없음 */ }
    }
    function near(x, y) {
      let best = -1, bd = 1e9;
      cellEls.forEach((e, i) => { const r = e.getBoundingClientRect(), dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom), d = Math.hypot(dx, dy) + Math.abs(x - (r.left + r.right) / 2) * 0.01; if (d < bd) { bd = d; best = i; } });
      return bd < 95 ? best : -1;
    }
    const relY = (i, y) => { const r = cellEls[i].getBoundingClientRect(); return (y - r.top) / r.height * tall; };
    function move(ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      if (!drag.moved && Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) < 10) return;
      if (!drag.moved) { drag.moved = true; clearSel(); if (target) { const i = target.i; target = null; draw(i); } opt.onPick(drag.p); drag.g = drag.b.cloneNode(true); drag.g.classList.add("ghosting"); drag.g.style.width = drag.g.style.height = drag.w + "px"; document.body.appendChild(drag.g); drag.b.classList.add("away"); }
      const y = ev.clientY - drag.w * 0.28; drag.g.style.transform = `translate(${ev.clientX - drag.w / 2}px,${y - drag.w / 2}px) rotate(-4deg)`; drag.y = y; drag.x = ev.clientX;
      const o = near(ev.clientX, y); const k = o < 0 ? "" : slotFor(o, drag.p, relY(o, y));
      if (o !== drag.over || k !== drag.k) { const was = drag.over; drag.over = o; drag.k = k; target = o < 0 ? null : { i: o, k }; if (was >= 0 && was !== o) draw(was); if (o >= 0) draw(o); }
    }
    function drop(ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      const d = drag, cancel = ev.type === "pointercancel";
      if (d.moved) { d.g.remove(); d.b.classList.remove("away"); target = null; if (d.over >= 0) { if (cancel) draw(d.over); else { draw(d.over); put(d.over, d.k, d.p); } } else opt.onChange("miss"); setTimeout(() => { drag = null; }, 0); }
      else { drag = null; if (!cancel) tapTile(d.b, d.p); }
    }
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", drop); window.addEventListener("pointercancel", drop);
    const ro = window.ResizeObserver ? new ResizeObserver(fit) : null; if (ro) ro.observe(sheet); else window.addEventListener("resize", fit);
    fit(); drawAll();

    return {
      cells, goal,
      word: () => cells.map(H.compose).join(""),
      empty: () => cells.map((c, i) => (c.cho && c.jung ? -1 : i)).filter((i) => i >= 0),
      wrong: () => cells.map((c, i) => (PARTS.every((k) => (c[k] || "") === (goal[i][k] || "")) ? -1 : i)).filter((i) => i >= 0),
      frame(list) { frames = new Set(list); drawAll(); },
      ghost(list) { list.forEach((i) => { ghosts[i] = {}; PARTS.forEach((k) => { if ((cells[i][k] || "") !== (goal[i][k] || "")) { cells[i][k] = ""; if (goal[i][k]) ghosts[i][k] = goal[i][k]; } }); }); drawAll(); },
      shake(list) { list.forEach((i) => { const c = cellEls[i].classList; c.remove("no"); void cellEls[i].offsetWidth; c.add("no"); }); },
      lock(v) { locked = v; clearSel(); if (target) { const i = target.i; target = null; draw(i); } trayBox.classList.toggle("off", v); },
      place: put, fit, cellEls, groups,
      destroy() { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", drop); window.removeEventListener("pointercancel", drop); if (ro) ro.disconnect(); else window.removeEventListener("resize", fit); if (drag && drag.g) drag.g.remove(); }
    };
  }
  window.Board = Board;
})();
