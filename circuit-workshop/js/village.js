// 반짝반짝 회로 공방: 시작 화면, 밤 마을, 한 곳의 회로 다섯 개, 마을에 아침이 오는 장면
(function () {
  "use strict";
  const { el, at, div, text, btn } = UI, S = Sound, W = Words, { PLACES, PUZZLES } = CircuitPuzzles;
  const YARD = { "magnet-1": "nails", "magnet-2": "steelcan", "magnet-3": "pipe", "magnet-4": "cart", "magnet-5": "beam" }; let fresh = null;
  // 건물 한 채. 고친 곳에만 불이 들어와요. 고물상은 옮긴 물건으로 보여 줘요
  function house(id, b, on, cls) {
    const e = div("house " + (cls || ""), b); if (YARD[id]) { const k = b[2] * .72; e.innerHTML = `<img class="thing-pic${on ? "" : " dark"}" style="width:${k}px;height:${k}px;left:${(b[2] - k) / 2}px;top:${(b[3] - k) * .7}px" src="img/things/${YARD[id]}.webp" alt="" draggable="false">` + (on ? `<i class="halo"></i>` : ""); return e; }
    e.innerHTML = `<img src="img/house/${id}${on ? "_on" : ""}.webp" alt="" draggable="false"${on && fresh === id ? ' class="new"' : ""}>`; return e;
  }
  function title() {
    let taps = [];
    UI.show("title", (w, h) => {
      const L = Layout.title(w, h), root = el("div", "wrap night"), nm = div("name", L.name), rows = L.tall ? ["반짝반짝", "회로 공방"] : ["반짝반짝 회로 공방"], lh = 1.02, size = Math.min(L.name[2] * (L.tall ? .7 : .48) / Math.max(...rows.map((t) => Type.width(t, "title"))), L.name[3] * .92 / (rows.length * lh)), y0 = (L.name[3] - rows.length * lh * size) / 2;
      // 제목 글씨: 밤하늘에서 잘 보이게 모시색으로 채우고 먹색 테두리를 둘러요
      const layerOf = (dy, wd, c, o) => rows.map((t, i) => `<text font-family="CircuitTitle" text-anchor="middle" stroke-linejoin="round" ${wd ? `fill="none" stroke="${c}" stroke-opacity="${o || 1}" stroke-width="${(size * wd).toFixed(1)}"` : `fill="${c}"`} x="${L.name[2] / 2}" y="${(y0 + (i * lh + .8) * size + dy).toFixed(1)}" font-size="${size.toFixed(1)}">${t}</text>`).join(""); nm.setAttribute("role", "heading"); nm.setAttribute("aria-label", "반짝반짝 회로 공방"); nm.innerHTML = `<svg width="${L.name[2]}" height="${L.name[3]}">${layerOf(0, .30, Art.MUSTARD, .16)}${layerOf(size * .035, .15, Art.INK)}${layerOf(0, .11, Art.INK)}${layerOf(0, 0, Art.MOSI)}</svg>`;
      nm.addEventListener("click", () => { const t = Date.now(); taps = taps.filter((x) => t - x < 3000).concat(t); if (taps.length >= 5) { taps = []; S.unlock(); Teacher.open(); } });
      // 비가 그친 밤 마을. 창 하나에만 등불이 켜져 있어요
      const list = L.tall ? [["repair-4", .03, .30, .42], ["alley-2", .52, .29, .44], ["hill-1", .02, .50, .42], ["repair-1", .52, .50, .45, true]] : [["hill-5", .0, .31, .19], ["alley-3", .155, .30, .23], ["repair-1", .385, .31, .23, true], ["hill-4", .60, .34, .22], ["repair-2", .80, .31, .20]];
      list.forEach(([id, x, y, k, on]) => { const bw = L.tall ? w * k : Math.min(w * k, h * .42 * k / .23); root.append(house(id, [w * x + (L.tall ? 0 : (w * k - bw) / 2), h * y + (L.tall ? 0 : h * .37 - bw), bw, bw * .96], on)); });
      const ph = L.tall ? h * .21 : h * .30, gd = at(el("img", "contain"), [L.tall ? w * .06 : w * .17, h * (L.tall ? .985 : .98) - ph, ph * .4, ph]), kd = at(el("img", "contain"), [L.tall ? w * .78 : w * .755, h * (L.tall ? .985 : .98) - ph * .74, ph * .42, ph * .74]); gd.src = "img/people/guide.webp"; kd.src = "img/people/girl.webp"; [gd, kd].forEach((i) => { i.alt = ""; i.draggable = false; });
      root.append(div("post", L.post), gd, kd, nm, btn("sign", L.start, { text: "불 켜러 가기", cls: "start" }, () => { S.sfx("page"); show(); if (!Save.data.intro) intro(); })); return root;
    });
  }
  // 사람 그림과 말이 있는 종이
  function letter(t, who, go, then) { UI.open((w, h) => { const u = Layout.base(w, h).u; return [u * 34, u * 19]; }, (w, h, close, u) => { const iw = w - 26, ih = h - 26, mh = ih - 10, mw = Math.min(mh * .5, iw * .24), im = at(el("img", "contain"), [6, 5, mw, mh]); im.src = `img/people/${who}.webp`; im.alt = ""; const bw = Math.min(u * 14, iw - mw - u * 5); return [im, text("", [mw + 22, 6, iw - mw - 34, ih - u * 6.6], t, { max: u * 1.5 }), UI.sayBtn([mw + 18, ih - u * 4.6, u * 2.8, u * 2.8], t), btn("sign", [iw - bw, ih - u * 5.6, bw, u * 5.2], { text: go }, () => { S.sfx("tap"); close(); if (then) then(); })]; }); }
  function intro() { Save.data.intro = true; Save.write(); letter(W.T.intro, "guide", "좋아요"); }

  // from: 방금 고친 회로. 그 건물의 불이 새로 켜져요
  function show(from) { fresh = from || null; UI.show("village", draw); if (Save.all() && !Save.data.ending) { Save.data.ending = true; Save.write(); S.sfx("done"); letter(W.T.end + " " + W.T.endGo, "guide_happy", "약속 만들러 가기", () => Promise8.show()); } if (from) UI.wait(1600).then(() => { fresh = null; }); }
  function draw(w, h) {
    const L = Layout.village(w, h), all = Save.all(), root = el("div", "wrap " + (all ? "morning" : "night")), u = L.u, next = PLACES.find((p) => Save.open(p.id) && !Save.full(p.id)); root.append(UI.back(L, title, "home"), UI.heading(L, all ? "마을에 아침이 왔어요!" : "어디에 불을 켤까요?"), UI.soundBtn(L));
    PLACES.forEach((p) => {
      const [, , bw, bh] = L[p.id], open = Save.open(p.id), n = Save.count(p.id), e = at(el("button", "plot btn" + (next === p ? " now" : "")), L[p.id]); e.type = "button"; e.setAttribute("aria-label", `${p.name} ${n}곳 고침${open ? "" : " 잠겨 있어요"}`); if (p.id === "magnet") { const s = bh > bw * 1.08 ? bw * .78 : Math.min(bh * .82, bw * .5), bg = div("house", [(bw - s) / 2, bw > bh * 2 ? bh - L.nameH - s * .84 : bh > bw * 1.08 ? bh * .06 : 0, s, s * .78]); bg.innerHTML = `<img src="img/house/magnet${n === 5 ? "_on" : ""}.webp" alt="" draggable="false">`; e.append(bg); }
      Layout.cluster(bw, bh, L.nameH).forEach((b, i) => { const q = Save.of(p.id)[i]; e.append(house(q.id, p.id === "magnet" ? (bh > bw * 1.08 ? [bw * [.02, .68, .02, .35, .66][i], bh * [.42, .36, .66, .58, .64][i], bw * .31, bw * .29] : [b[0] + b[2] * .12, b[1] + b[3] * (bw > bh * 2 ? .3 : i < 2 ? .5 : .18), b[2] * .76, b[3] * .76]) : b, Save.isDone(q.id), open ? "" : "shut")); });
      const fs = Math.min(u * 1.2, bw / 13), t = `${p.name}  ${n}/5`, lw = Type.width(t, "extra") * fs + fs * (open ? 1.9 : 3.4) + 18, lb = div("label", [(bw - lw) / 2, bh - L.nameH, lw, L.nameH], (open ? "" : `<i style="font-size:${fs * 1.15}px">${Art.ICON.lock}</i>`) + `<span>${t}</span>`); lb.style.fontSize = fs + "px"; e.append(lb);
      e.addEventListener("click", () => { S.unlock(); if (!open) { S.sfx("tap"); UI.toast(`${PLACES[PLACES.indexOf(p) - 1].name}의 회로 다섯 개를 먼저 고쳐요.`); return; } S.sfx("page"); place(p.id); }); root.append(e);
    });
    const po = Save.promiseOpen(); root.append(btn("note", L.book, { icon: "book", text: "공방 일지", max: u * 1.25 }, () => { S.sfx("page"); Journal.show(0); }), btn("note", L.promise, { icon: po ? "plug" : "lock", text: "전기 약속", max: u * 1.25, on: all && Save.data.promise.picks.length < 3 }, () => { if (!po) { S.sfx("tap"); UI.toast("회로 스무 개를 모두 고치면 열려요."); return; } S.sfx("page"); Promise8.show(); }), btn("note", L.again, { icon: "redo", text: "처음부터 다시", max: u * 1.25 }, () => { S.sfx("tap"); again(); })); return root;
  }
  // 처음부터 다시: 한 번 물어보고 지워요
  function again(then) { UI.open((w, h) => { const u = Layout.base(w, h).u; return [u * 28, u * 16]; }, (w, h, close, u) => { const iw = w - 26, ih = h - 26, bw = (iw - 12) / 2; return [text("", [8, 4, iw - 16, ih - u * 6], "고친 회로와 만든 문장, 전기 약속을 모두 지울까요? 되돌릴 수 없어요.", { max: u * 1.5 }), btn("sign", [0, ih - u * 5.4, bw, u * 5.2], { text: "그만두기" }, () => { S.sfx("tap"); close(); }), btn("sign", [bw + 12, ih - u * 5.4, bw, u * 5.2], { text: "모두 지우기" }, () => { Save.reset(); S.sfx("back"); close(); if (then) then(); else show(); })]; }); }

  // ── 한 곳의 회로 다섯 개 ── 순서 없이 골라도 돼요
  function place(id) {
    UI.show("place", (w, h) => {
      const L = Layout.place(w, h), root = el("div", "wrap night"), list = Save.of(id), nx = list.find((q) => !Save.isDone(q.id)), p = PLACES.find((x) => x.id === id); root.append(UI.back(L, () => { S.sfx("page"); show(); }), UI.heading(L, p.name), UI.soundBtn(L));
      list.forEach((q, i) => root.append(cell(q, L["c" + i], L.u, { now: q === nx, label: `${i + 1}  ${q.scene}` }, () => { S.sfx("page"); Board.start(q.id); }))); root.append(id === "magnet" ? tableCell(L.c5, L.u) : safeCell(L.c5, L.u)); return root;
    });
  }
  function cell(q, b, u, o, fn) {
    const done = Save.isDone(q.id), e = at(el(fn ? "button" : "div", "cell" + (fn ? " btn" : "") + (o.now ? " now" : "") + (done ? " lit" : "")), b), iw = b[2] - 24, ih = b[3] - 24, cap = o.cap || u * 1.8, s = Math.min(iw * .92, (ih - cap - 4) / .92); if (fn) { e.type = "button"; e.setAttribute("aria-label", o.label); e.addEventListener("click", () => { S.unlock(); fn(); }); }
    const win = div("window", [0, 0, iw, ih - cap - 2]); win.append(house(q.id, [(iw - s) / 2, ((ih - cap - 2) - s * .92) / 2, s, s * .92], done)); e.append(win, text(o.cls || "x", [0, ih - cap, iw, cap], o.label, { max: o.max || u * 1.15, lh: o.lh || 1.2, font: o.cls === "" ? "bold" : "extra" })); if (done) { const k = u * 1.9, m = div("stamp", [iw - k * .9, -k * .2, k, k], Art.ICON.check); m.style.fontSize = k * .7 + "px"; e.append(m); } return e;
  }
  function safeCell(b, u) { const e = at(el("button", "cell btn"), b), iw = b[2] - 24, ih = b[3] - 24, k = Math.min(ih * .52, iw * .4); e.type = "button"; e.setAttribute("aria-label", "실험 전에"); const im = at(el("img", "contain"), [(iw - k) / 2, 2, k, k]); im.src = "img/people/guide.webp"; im.alt = ""; e.append(im, text("x blue", [0, k + 4, iw, u * 1.8], "실험 전에", { max: u * 1.2, font: "extra", lh: 1.2 }), text("", [0, k + 4 + u * 1.8, iw, ih - k - 4 - u * 1.8], "진짜 전지로 해 볼 때 지킬 것", { max: u * 1, lh: 1.2 })); e.addEventListener("click", () => { S.unlock(); S.sfx("page"); safe(); }); return e; }
  function tableCell(b, u) { const e = at(el("button", "cell btn"), b), iw = b[2] - 24, ih = b[3] - 24, k = Math.min(ih * .56, iw * .5); e.type = "button"; e.setAttribute("aria-label", "전자석 비교표"); const im = at(el("img", "contain"), [(iw - k) / 2, 2, k, k]); im.src = "img/parts/magnet.webp"; im.alt = ""; e.append(im, text("x blue", [0, k + 6, iw, ih - k - 6], Save.full("magnet") ? "전자석이 쓰이는 곳" : "전자석 비교표", { max: u * 1.15, font: "extra", lh: 1.2 })); e.addEventListener("click", () => { S.unlock(); S.sfx("page"); Journal.show(4); }); return e; }
  // 실제 실험 안전 안내
  function safe() { UI.open((w, h) => { const u = Layout.base(w, h).u; return [Math.min(w - 16, u * 42), Math.min(h - 16, u * 31)]; }, (w, h, close, u) => { const iw = w - 26, ih = h - 26, y0 = u * 3.2, foot = u * 5.2, rh = (ih - y0 - foot - 6) / W.SAFE.length, out = [text("tt", [0, 0, iw, u * 2.9], "실험 전에 꼭 읽어요", { max: u * 1.9, font: "title", lh: 1.1 }), UI.sayBtn([2, ih - u * 4, u * 2.8, u * 2.8], W.SAFE.join(" ")), btn("sign", [(iw - u * 13) / 2, ih - foot, u * 13, foot], { text: "알겠어요" }, () => { S.sfx("tap"); close(); })]; W.SAFE.forEach((t, i) => { const k = Math.min(u * 1.9, rh - 6), n = div("stamp", [6, y0 + i * rh + (rh - k) / 2, k, k], `<b>${i + 1}</b>`); n.style.fontSize = k * .58 + "px"; out.push(n, text("l", [k + 18, y0 + i * rh, iw - k - 24, rh], t, { max: u * 1.25, lh: 1.25 })); }); return out; }); }
  window.Village = { title, show, place, cell, house, safe, again, letter, PUZZLES };
})();
