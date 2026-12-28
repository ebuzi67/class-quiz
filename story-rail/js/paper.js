// 이야기 기찻길: 노선도(화면)와 A4 인쇄
(function () {
  "use strict";
  const { h, img, day } = UI, W = window.Words, S = window.Store, NS = "http://www.w3.org/2000/svg", R = (n) => Math.round(n * 10) / 10;
  // 길을 지그재그로 놓아요. 한 줄에 몇 개가 들어가는지는 너비로 정해요
  function map(kid, width, onBook, onStation) {
    const list = S.books(kid), st = S.stations(kid), stops = [{ t: "home" }]; let done = 0; list.forEach((b) => { stops.push({ t: "book", b }); if (b.done) { done++; if (done % 5 === 0) stops.push({ t: "station", n: done / 5, s: st[done / 5] }); } });
    const n = Math.max(3, Math.floor(width / 158)), gx = width / n, gy = 178, rows = Math.ceil(stops.length / n), H = rows * gy + 30, at = (i) => { const r = Math.floor(i / n), c = i % n; return [gx * ((r % 2 ? n - 1 - c : c) + .5), r * gy + 104]; };
    let d = ""; stops.forEach((_, i) => { const [x, y] = at(i); if (!i) d = `M${R(x)} ${R(y)}`; else { const [px, py] = at(i - 1); if (py === y) d += ` L${R(x)} ${R(y)}`; else { const out = (Math.floor((i - 1) / n) % 2 ? -1 : 1) * gx * .52; d += ` C${R(px + out)} ${R(py)} ${R(x + out)} ${R(y)} ${R(x)} ${R(y)}`; } } });
    const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", `0 0 ${R(width)} ${R(H)}`); svg.setAttribute("aria-hidden", "true"); [["ties", 24, "5 11"], ["steel", 13, ""], ["gap", 8, ""], ["ties2", 9, "5 11"]].forEach(([c, w, dash]) => { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); p.setAttribute("class", c); p.setAttribute("stroke-width", w); if (dash) p.setAttribute("stroke-dasharray", dash); svg.append(p); });
    const box = h("div.map", { style: { height: R(H) + "px" } }, svg); stops.forEach((s, i) => { const [x, y] = at(i), pos = { left: R(x / width * 100) + "%", top: R(y) + "px" };
      if (s.t === "home") box.append(h("div.mstop", { style: pos }, img("track/station1"), h("b", "첫 역"))); else if (s.t === "station") box.append(h("button.mstop", { style: pos, onclick: () => { Sound.fx("tap"); if (onStation) onStation(s.n); } }, img("track/station" + (1 + s.n % 4)), h("b", s.s ? s.s.name : "이름 짓기")));
      else box.append(h("button.mbook." + (s.b.done ? W.FEEL[s.b.feel] ? s.b.feel : "meh" : "going"), { style: pos, "aria-label": s.b.title + " 기록 보기", onclick: () => { Sound.fx("tap"); if (onBook) onBook(s.b.id); } }, s.b.done ? Rail.thing(kid, s.b, s.b.coloured ? "" : "_s") : img("track/postcard_s"), h("span", s.b.title))); });
    return box;
  }
  async function print(kid) {
    const k = S.kid(kid), p = UI.$("#print"); if (window.Cloud && Cloud.ready) { UI.toast("인쇄할 것을 모으는 중이에요."); await Cloud.allDraws(); } const st = S.stations(kid), list = S.books(kid).filter((b) => b.done);
    p.replaceChildren(h("section.pmap", h("h1", k.nick + "의 이야기 기찻길"), h("p", list.length ? `${day(list[0].done)}부터 ${day(list[list.length - 1].done)}까지` : ""), map(kid, 1000)),
      h("section.plist", h("h2", "내가 쓴 기록"), list.map((b, i) => h("article", h("h3", b.title), h("small", `${day(b.done)}${W.FEEL[b.feel] ? ", " + W.FEEL[b.feel].name : ""}`), b.text ? h("p", b.text) : null, b.text2 ? h("p", b.text2) : null, b.stamp && b.stamp.word ? h("p.pword", "어른 한마디: " + b.stamp.word) : null, (i + 1) % 5 === 0 && st[(i + 1) / 5] ? h("p.pst", `${st[(i + 1) / 5].name}${st[(i + 1) / 5].word ? ": " + st[(i + 1) / 5].word : ""}`) : null))));
    await Promise.all([...p.querySelectorAll("img")].map((e) => (e.complete || UI.fast ? 0 : new Promise((r) => { e.onload = e.onerror = r; })))); window.print();
  }
  window.Paper = { map, print };
})();
