// 우리 동네 장터 지도: 시작 화면과 장날 고르기
(function () {
  "use strict";
  const { DAYS, MAPS } = window.Data, { img, src, ICON } = window.Art, S = window.Sound, U = window.UI, { el, btn } = U;
  function title(stay) {
    if (stay) return; const root = el("div", "wrap title-wrap"), name = el("h1", "name", "<span>우리 동네</span> <span>장터 지도</span>", "name"), scene = el("div", "scene", "", "scene"); let taps = [];
    name.addEventListener("click", () => { const t = Date.now(); taps = taps.filter((x) => t - x < 3000).concat(t); if (taps.length >= 5) { taps = []; S.unlock(); Extra.teacher(); } });
    scene.innerHTML = `<div class="row">${[["places", "farm", 21], ["places", "stall", 27], ["places", "cart", 19], ["places", "orchard", 22]].map(([d, n, w]) => `<span style="width:${w}%">${img(d, n)}</span>`).join("")}</div><div class="folk">${["grandma", "boy", "", "girl", "woman"].map((g) => g ? img("people", g + "_happy") : "<i></i>").join("")}</div>`;
    root.append(scene, name, btn("sign start", "<span>장터 가기</span>", "장터 가기", () => { S.sfx("open"); days(); }, "start")); U.show("title", root, "title");
  }
  function days() {
    const root = el("div", "wrap days-wrap"); root.append(U.backBtn(() => title(), ICON.home), U.heading("어느 장날에 갈까요?"), U.soundBtn());
    DAYS.forEach((d, i) => { const open = Save.open(i), done = Save.done(i), found = Save.found(i), sheet = d.map + (d.kind === "symbol" ? "_symbol" : ""); const c = btn("day" + (open ? "" : " locked") + (done ? " done" : ""), `<span class="thumb"><img src="${src("map", sheet)}" alt="" draggable="false">${img("menus", ["berrymilk", "noodles", "pizza"][i])}</span><span class="dt"><b>${d.n}</b><em>${d.shop}</em><small>${open ? `${MAPS[d.map].n} · ${d.learn}` : "앞 장날을 마치면 열려요"}</small></span>${open ? done ? `<i class="stamp">${ICON.check}</i>` : "" : `<i class="lock">${ICON.lock}</i>`}`, d.n, () => { if (!open) { S.sfx("again"); U.pop(c, "no"); return; } S.sfx("plate"); if (found) again(i); else Stage.start(i); }, "d" + i); root.appendChild(c); });
    root.append(btn("noteb", `${ICON.book}<span>장터 수첩</span>`, "장터 수첩", () => Extra.book(), "book"), btn("noteb", `${img("ui", "flag", "mini")}<span>내 지도 만들기</span>`, "내 지도 만들기", () => Extra.make(), "mine"), btn("noteb redo", `${ICON.again}<span>처음부터 다시</span>`, "처음부터 다시", restart, "redo")); U.show("days", root, "days", { music: true }); S.music(true);
  }
  // 아이의 기록을 모두 지우기. 실수로 지우지 않게 한 번 물어요
  function restart() {
    if (!Save.any()) { U.toast("아직 지울 것이 없어요. 장날을 골라 보세요."); return; }
    const box = el("div", "why", "<h2>처음부터 다시 할까요?</h2><p>지금까지 한 장날과 장터 수첩, 내 지도가 모두 지워져요.</p>"), r = el("div", "why-row");
    r.append(btn("noteb", "<span>처음부터 하기</span>", "처음부터 하기", () => { Save.restart(); shut(); days(); U.toast("모두 지웠어요. 첫째 장날부터 시작해요!"); }), btn("sign", "<span>그만두기</span>", "그만두기", () => shut())); box.appendChild(r); const shut = U.open(box, "", true);
  }
  // 하던 장날이나 마친 장날을 다시 누르면
  function again(i) {
    const n = Save.found(i), all = n >= DAYS[i].clues.length, box = el("div", "why", `<h2>${DAYS[i].n}</h2><p>${all ? "지도는 다 찾았어요. 무엇을 할까요?" : `${DAYS[i].clues.length}곳 가운데 ${n}곳을 찾았어요. 이어서 할까요?`}</p>`), r = el("div", "why-row");
    r.append(btn("noteb", "<span>지도부터 다시</span>", "지도부터 다시", () => { shut(); if (!all) Save.replay(i); Stage.start(i, true); }), all ? btn("sign", "<span>바로 장보기</span>", "바로 장보기", () => { shut(); Market.buy(i); }) : btn("sign", "<span>이어서 찾기</span>", "이어서 찾기", () => { shut(); Stage.start(i); })); if (Save.done(i)) r.append(btn("noteb", "<span>지난 이야기 보기</span>", "지난 이야기 보기", () => { shut(); Market.story(i); })); box.appendChild(r); const shut = U.open(box, "", true);
  }
  window.App = { title, days, again };
  // 그림을 미리 받아 둬요
  const later = () => ["map/haessal", "map/region", "ui/cloth", "ui/counter", "places/stall"].forEach((n) => { const i = new Image(); i.src = "img/" + n + ".webp"; }); setTimeout(later, 600);
  document.addEventListener("contextmenu", (e) => e.preventDefault()); document.addEventListener("dblclick", (e) => e.preventDefault()); title();
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
