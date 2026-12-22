// 햇살 유리창 공방: 시작 화면, 해 질 무렵 마을, 한 곳의 창 다섯 장, 생활 속 움직임 카드
(function () {
  "use strict";
  const { el, at, div, text, btn } = UI, S = Sound, { PLACES } = SunPuzzles;
  const CARD = { library: ["미닫이문", "문이 옆으로 밀려도 모양은 그대로예요."], post: ["유리문 글자", "안에서 보면 왼쪽과 오른쪽이 바뀌어 보여요."], greenhouse: ["바람개비", "날개 하나를 90°씩 돌리면 날개 네 개가 돼요."], market: ["타일 바닥", "같은 타일을 밀고 뒤집고 돌리면 무늬가 돼요."] };
  const name = (id) => PLACES.find((p) => p.id === id).name; let bright = null;

  function title() {
    let taps = [];
    UI.show("title", (w, h) => {
      const L = Layout.title(w, h), root = el("div", "wrap dusk"), nm = div("name", L.name), rows = L.tall ? ["햇살", "유리창 공방"] : ["햇살 유리창 공방"], lh = 1.02, size = Math.min(L.name[2] * (L.tall ? .8 : .66) / Math.max(...rows.map((t) => Type.width(t, "title"))), L.name[3] * .92 / (rows.length * lh)), y0 = (L.name[3] - rows.length * lh * size) / 2;
      // 제목 글씨: 어두운 하늘에서도 잘 보이게 모시색 테두리를 두르고 쪽빛으로 채워요
      const FACE = { soft: [Art.INK, .28], edge: [Art.MOSI, 1], face: [Art.INDIGO, 1] }, layerOf = (cls, dy, wd) => rows.map((t, i) => `<text font-family="SunWindowTitle" text-anchor="middle" stroke-linejoin="round" ${wd ? `fill="none" stroke="${FACE[cls][0]}" stroke-opacity="${FACE[cls][1]}"` : `fill="${FACE[cls][0]}"`} x="${L.name[2] / 2}" y="${(y0 + (i * lh + .8) * size + dy).toFixed(1)}" font-size="${size.toFixed(1)}"${wd ? ` stroke-width="${(size * wd).toFixed(1)}"` : ""}>${t}</text>`).join(""); nm.setAttribute("role", "heading"); nm.setAttribute("aria-label", "햇살 유리창 공방"); nm.innerHTML = `<svg width="${L.name[2]}" height="${L.name[3]}">${layerOf("soft", size * .045, .15)}${layerOf("edge", 0, .13)}${layerOf("face", 0)}</svg>`;
      nm.addEventListener("click", () => { const t = Date.now(); taps = taps.filter((x) => t - x < 3000).concat(t); if (taps.length >= 5) { taps = []; S.unlock(); Teacher.open(); } });
      const [sx, sy, sw, sh] = L.scene, scene = div("", L.scene), hw = L.tall ? Math.min(sw * .42, sh * .46) : Math.min(sw * .235, sh * .8), ph = L.tall ? sh * .23 : sh * .52;
      PLACES.forEach((p, i) => { const x = L.tall ? sw * (.27 + (i % 2) * .46) - hw / 2 : sw * (.03 + i * .238), y = L.tall ? sh * (i >> 1) * .45 : sh * (.02 + (i % 2) * .05); scene.append(house(p.id, [x, y, hw, hw * .96], 5)); });
      const folk = [["boy", .672, .2], ["grandpa", .354, .5], ["girl", .646, .8]]; folk.forEach(([n, r, x]) => { const k = n === "grandpa" ? ph * 1.22 : ph * .92, f = at(el("img"), [sw * x - k * r / 2, sh - k - sh * .02, k * r, k]); f.src = `img/ui/${n}.webp`; f.alt = ""; f.draggable = false; scene.append(f); });
      root.append(scene, nm, btn("sign", L.start, { text: "유리창 고치기", cls: "start" }, () => { S.sfx("page"); show(); if (!Save.data.intro) intro(); })); return root;
    });
  }
  // 건물 그림과 켜진 불. lights는 켜진 창의 번호들 또는 개수, warm은 건물이 금빛으로 밝아진 정도(0~1)
  const warmth = (k, was) => ` style="opacity:${k.toFixed(3)};--was:${was.toFixed(3)}"${bright ? ' class="warming"' : ""}`;
  function house(id, b, lights, warm = 0, was = warm) { const e = div("house", b), on = typeof lights === "number" ? [1, 2, 3, 4, 5].slice(0, lights) : lights; e.innerHTML = `<img src="img/village/${id}.webp" alt="" draggable="false">` + (warm ? `<img src="img/village/${id}_warm.webp" alt="" draggable="false"${warmth(warm, was)}>` : "") + on.map((n) => `<img src="img/village/${id}_${n}.webp" alt="" draggable="false"${bright === id + "-" + n ? ' class="new"' : ""}>`).join(""); return e; }
  function intro() {
    Save.data.intro = true; Save.write(); const t = "밤새 바람이 불어 햇살마을 유리창에서 유리 조각이 떨어졌어요. 조각을 제자리에 끼우면 창에 불이 켜져요. 함께 고쳐 볼까요?";
    UI.open((w, h) => { const u = Layout.base(w, h).u; return [u * 34, u * 19]; }, (w, h, close, u) => { const iw = w - 26, ih = h - 26, mh = ih - 10, mw = Math.min(mh * .354, iw * .24); return [div("man", [6, 5, mw, mh], '<img src="img/ui/grandpa.webp" alt="" draggable="false">'), text("", [mw + 22, 6, iw - mw - 34, ih - u * 6.6], t, { max: u * 1.5 }), UI.sayBtn([mw + 18, ih - u * 4.6, u * 2.6, u * 2.6], t), btn("sign", [iw - Math.min(u * 14, iw - mw - u * 5), ih - u * 5.6, Math.min(u * 14, iw - mw - u * 5), u * 5.2], { text: "좋아요" }, () => { S.sfx("tap"); close(); })]; });
  }

  // from: 방금 고친 창. 그 창의 불이 새로 켜져요.
  function show(from) {
    bright = from || null; UI.show("village", draw, { music: true });
    if (from) UI.wait(1600).then(() => { bright = null; });
  }
  const glow = (own, sum) => own / 5 * .75 + sum / 20 * .25; // 그곳 창을 고칠수록 많이, 마을 전체 창을 고칠수록 조금씩 밝아져요
  function draw(w, h) {
    const L = Layout.village(w, h), root = el("div", "wrap dusk"), u = L.u, all = PLACES.every((p) => Save.full(p.id)), sum = PLACES.reduce((a, p) => a + Save.count(p.id), 0), last = bright ? 1 : 0, next = PLACES.find((p) => Save.open(p.id) && !Save.full(p.id)); if (sum) root.append(div("sky", [0, 0, w, h], `<div${warmth(sum / 20, (sum - last) / 20)}></div>`)); root.append(UI.back(L, title, "home"), UI.heading(L, all ? "마을이 환해졌어요!" : "어느 곳을 고칠까요?"), UI.soundBtn(L), btn("disc", L.music, { icon: Save.data.music ? "music" : "nomusic", label: Save.data.music ? "배경 음악 끄기" : "배경 음악 켜기" }, () => { Save.data.music = !Save.data.music; Save.write(); S.music(Save.data.music); UI.redraw(); }));
    PLACES.forEach((p) => {
      const [x, y, bw, bh] = L[p.id], open = Save.open(p.id), n = Save.count(p.id), e = at(el("button", "house btn" + (next === p ? " now" : "")), L[p.id]), hs = house(p.id, [0, 0, bw, bh - L.nameH], Save.of(p.id).map((q, i) => (Save.isDone(q.id) ? i + 1 : 0)).filter(Boolean), glow(n, sum), glow(n - (bright && bright.startsWith(p.id) ? 1 : 0), sum - last)); e.type = "button"; e.setAttribute("aria-label", `${p.name} ${n}장 고침${open ? "" : " 잠겨 있어요"}`);
      const fs = Math.min(u * 1.2, bw / 11), t = `${p.name} ${n}/5`, lw = Type.width(t, "extra") * fs + fs * (open ? 1.9 : 3.4) + 18, lb = div("label", [(bw - lw) / 2, bh - L.nameH, lw, L.nameH], (open ? "" : `<i style="font-size:${fs * 1.15}px">${Art.ICON.lock}</i>`) + `<span>${t}</span>`); lb.style.fontSize = fs + "px"; if (!open) hs.style.opacity = .72; e.append(hs, lb);
      e.addEventListener("click", () => { S.unlock(); if (!open) { S.sfx("tap"); UI.toast(`${PLACES[PLACES.indexOf(p) - 1].name} 창 다섯 장을 먼저 고쳐요.`); return; } S.sfx("page"); place(p.id); }); root.append(e);
    });
    root.append(btn("note", L.book, { icon: "book", text: "작업 일지", max: u * 1.25 }, () => { S.sfx("page"); Journal.show(); }), btn("note", L.pattern, { icon: Save.patternOpen() ? "tile" : "lock", text: "내 무늬 창", max: u * 1.25 }, () => { if (!Save.patternOpen()) { S.sfx("tap"); UI.toast("장터 창까지 모두 고치면 열려요."); return; } S.sfx("page"); Pattern.show(); }))
    ; return root;
  }

  // ── 한 곳의 창 다섯 장 ──
  function place(id) {
    UI.show("place", (w, h) => {
      const L = Layout.place(w, h), root = el("div", "wrap"), list = Save.of(id), nx = list.find((q) => !Save.isDone(q.id)); root.append(UI.back(L, () => { S.sfx("page"); show(); }), UI.heading(L, `${name(id)} 유리창`), UI.soundBtn(L));
      list.forEach((q, i) => { const done = Save.isDone(q.id); root.append(cell(q, L["c" + i], L.u, { done, now: q === nx, label: `${i + 1}  ${q.scene}`, stamp: done }, () => { S.sfx("page"); Shop.start(q.id); })); }); root.append(cardCell(id, L.c5, L.u)); return root;
    });
  }
  function cell(q, b, u, o, fn) {
    const e = at(el(fn ? "button" : "div", "cell" + (fn ? " btn" : "") + (o.now ? " now" : "")), b), iw = b[2] - 24, ih = b[3] - 24, cap = o.cap || u * 1.7, { W, H } = SunRules.size(q), s = Math.floor(Math.min((iw - 6) / (W + .4), (ih - cap - 4) / (H + .4)) * 2) / 2, t = UI.thumb(q, s, { full: o.done, letters: o.letters }), [tw, th] = t.size; if (o.done) t.classList.add("glowing"); t.style.left = (iw - tw) / 2 + "px"; t.style.top = (ih - cap - th) / 2 + "px"; if (fn) { e.type = "button"; e.setAttribute("aria-label", o.label); e.addEventListener("click", () => { S.unlock(); fn(); }); }
    e.append(t, text(o.cls || "x", [0, ih - cap, iw, cap], o.label, { max: o.max || u * 1.12, lh: o.lh || 1.2, font: o.cls === "" ? "bold" : "extra" })); if (o.stamp) { const k = u * 1.9, m = div("stamp", [(iw + tw) / 2 - k * .72, (ih - cap - th) / 2 - k * .24, k, k], Art.ICON.check); m.style.fontSize = k * .7 + "px"; e.append(m); } return e;
  }
  function cardCell(id, b, u, big) {
    const got = Save.full(id), e = at(el(got ? "button" : "div", "cell" + (got ? " btn" : "")), b), iw = b[2] - 24, ih = b[3] - 24, cap = u * 1.7; if (got) { e.type = "button"; e.setAttribute("aria-label", "생활 속 움직임 카드"); e.addEventListener("click", () => { S.unlock(); S.sfx("page"); card(id); }); const ph = Math.min(ih - cap - 6, (iw - 8) / 1.5), im = at(el("img", "pic"), [(iw - ph * 1.5) / 2, (ih - cap - ph) / 2, ph * 1.5, ph]); im.src = `img/cards/${id}.webp`; im.alt = ""; e.append(im, text("x blue", [0, ih - cap, iw, cap], CARD[id][0], { max: u * 1.12, lh: 1.2, font: "extra" })); }
    else { const n = 5 - Save.count(id); e.append(text("", [4, 0, iw - 8, ih], `창 ${n}장을 더 고치면\n생활 속 움직임 카드를 받아요.`, { max: u * 1.12 })); } return e;
  }
  // 생활 속 움직임 카드
  function card(id, then) {
    const [t, d] = CARD[id]; S.sfx("right"); UI.open((w, h) => { const u = Layout.base(w, h).u; return [u * 27, Math.min(h - 16, u * 31)]; }, (w, h, close, u) => { const iw = w - 26, ih = h - 26, low = u * 5, ph = Math.min(ih - low - u * 7.8, (iw - 20) / 1.5), pic = at(el("img", "pic"), [(iw - ph * 1.5) / 2, u * 2.6, ph * 1.5, ph]); pic.src = `img/cards/${id}.webp`; pic.alt = ""; const y = u * 2.6 + ph; return [text("blue", [0, 2, iw, u * 2.1], "생활 속 움직임", { max: u * 1.1 }), pic, text("tt", [0, y + 6, iw, u * 2.3], t, { max: u * 1.9, font: "title", lh: 1.1 }), text("", [6, y + 6 + u * 2.3, iw - 12, ih - low - y - u * 2.3 - 8], d, { max: u * 1.3 }), UI.sayBtn([4, ih - low + u, u * 2.6, u * 2.6], `${t}. ${d}`), btn("sign", [(iw - u * 13) / 2, ih - low, u * 13, low - 2], { text: then ? "마을로 가기" : "닫기" }, () => { S.sfx("tap"); close(); })]; }, then);
  }
  window.Village = { title, show, place, card, cell, cardCell, house, CARD, name };
})();
