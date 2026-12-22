// 우리 동네 장터 지도: 2장 장보기, 3장 이웃 마을과 바꾸기, 4장 가게 열기, 장날 이야기
(function () {
  "use strict";
  const D = window.Data, { GOODS, MENUS, TASTES, TOWNS, DAYS, GUESTS, REASONS, PLATES, PLACES } = D, R = window.Rules, { img, TASTE, ICON, src } = window.Art, S = window.Sound, U = window.UI, { el, btn, $, $$, wait, pop, drag, over } = U;
  const goods = (g, c) => img("goods", g, c, GOODS[g].n), plate = (m, c) => img("menus", m, c, MENUS[m].n), face = (g, happy) => img("people", g + (happy && ["boy", "girl", "father", "woman", "grandma"].includes(g) ? "_happy" : ""), "", GUESTS[g]);
  const names = (l) => l.map((g) => GOODS[g].n).join(", ");
  let run = null; // 지금 장날: { d, bought, why, trade, menus, serves }

  // 만들 수 있는 차림 줄. have에 있는 재료로 되는 것은 환하게
  function menuRow(day, have, max) {
    return day.menus.map((m) => { const M = MENUS[m], ok = M.need.every((g) => have.includes(g)); return `<li class="${ok ? "ok" : ""}" data-m="${m}">${plate(m)}<b>${M.n}</b><span class="need">${M.need.map((g) => `<i class="${have.includes(g) ? "in" : ""}${GOODS[g].p && day.clues.some((c) => c.sell.includes(g)) ? "" : " far"}">${goods(g)}</i>`).join("")}</span><span class="tastes">${M.t.map((t) => TASTE[t]).join("")}</span></li>`; }).join("");
  }

  // ── 2장 장보기 ──
  function buy(d) {
    const day = DAYS[d], B = Save.budget(); run = { d, budget: B, bought: [], why: null, trade: null, menus: [], serves: [] };
    const root = el("div", "wrap buy-wrap"), news = el("section", "news note", "", "news"), list = el("div", "goods", "", "goods"), menus = el("section", "menus note", "", "menus"), purse = el("section", "purse note", "", "purse"), go = btn("sign", `<span>다 골랐어요</span>${ICON.arrow}`, "다 골랐어요", next, "go");
    news.innerHTML = `<ul data-grid="5,5,4,0">${day.guests.map(([g, t]) => `<li>${face(g)}<span class="t">${TASTE[t]}<b>${TASTES[t]}</b></span></li>`).join("")}</ul>`; news.setAttribute("aria-label", "내일 올 손님과 먹고 싶은 맛");
    const all = day.clues.flatMap((c) => c.sell.map((g) => [g, c.at])); const nc = all.length > 4 ? 3 : 2; list.dataset.grid = `${nc},${nc},8,0`;
    all.forEach(([g, at]) => {
      const c = btn("good", `${goods(g)}<span class="gt"><b>${GOODS[g].n}</b><em>${R.won(GOODS[g].p)}</em><small>${PLACES[at]}</small></span><i class="tick">${ICON.check}</i>`, `${GOODS[g].n} ${R.won(GOODS[g].p)}`, () => {}); c.dataset.g = g;
      drag(c, { pic: "img", tap: () => toggle(g), drop: (x, y) => { if (over(purse, x, y, 30)) { if (!run.bought.includes(g)) toggle(g); } else if (run.bought.includes(g)) toggle(g); } }); list.appendChild(c);
    });
    root.append(U.backBtn(() => App.days()), U.heading(`${day.shop}에 쓸 재료 고르기`), U.soundBtn(), news, list, menus, purse, go);
    function draw() {
      const left = B - R.cost(run.bought); purse.innerHTML = `<div class="money">${img("goods", "purse")}<p><small>남은 돈</small><b>${R.won(left)}</b></p></div><ul class="bag">${run.bought.map((g) => `<li data-g="${g}">${goods(g)}</li>`).join("") || "<li class='empty'>재료를 누르거나 여기로 끌어요</li>"}</ul>`;
      $$(".bag li[data-g]", purse).forEach((e) => { e.setAttribute("role", "button"); e.setAttribute("aria-label", GOODS[e.dataset.g].n + " 내려놓기"); drag(e, { pic: "img", tap: () => toggle(e.dataset.g), drop: (x, y) => { if (!over(purse, x, y)) toggle(e.dataset.g); } }); });
      $$(".good", list).forEach((c) => { const on = run.bought.includes(c.dataset.g); c.classList.toggle("on", on); c.classList.toggle("dear", !on && GOODS[c.dataset.g].p > left); c.setAttribute("aria-pressed", on); });
      menus.innerHTML = `<h3>만들 수 있는 차림</h3><ul data-grid="${day.menus.length},4,3,1.1">${menuRow(day, run.bought)}</ul>`; if (U.cur && U.cur.L && U.cur.node === root) U.grids(); go.classList.toggle("dim", !ready());
    }
    // 이웃 마을에서 받을 재료까지 생각했을 때 차릴 것이 하나라도 있는지
    const ready = () => day.trade.some((t) => R.canMake(day.menus, [...run.bought, t.give]).length);
    function toggle(g) {
      const i = run.bought.indexOf(g); if (i >= 0) { run.bought.splice(i, 1); S.sfx("drop"); draw(); return; }
      const lack = R.cost([...run.bought, g]) - B; if (lack > 0) { S.sfx("short"); pop(purse, "no"); U.toast(`${R.won(lack)}이 모자라요. 하나를 내려놓으면 살 수 있어요.`); return; }
      const before = R.canMake(day.menus, run.bought); run.bought.push(g); S.sfx("coin"); draw(); R.canMake(day.menus, run.bought).filter((m) => !before.includes(m)).forEach((m) => pop($(`[data-m="${m}"]`, menus), "lit"));
    }
    function next() {
      if (!ready()) { S.sfx("again"); pop(menus, "no"); U.toast("아직 만들 수 있는 차림이 없어요. 차림 그림 아래의 재료 두 가지를 맞춰 봐요."); return; }
      const box = el("div", "why", `<h2>왜 이렇게 골랐나요?</h2><p>${names(run.bought)}</p>`), row = el("div", "why-row"); REASONS.forEach(([k, t]) => row.appendChild(btn("noteb", `<span>${t}</span>`, t, () => { run.why = k; S.sfx("plate"); shut(); trade(d); }))); box.appendChild(row); const shut = U.open(box, "", true);
    }
    U.show("buy", root, "buy", { music: true }); draw(); U.place();
  }

  // ── 3장 이웃 마을과 바꾸기 ──
  const SPOT = { pado: [13, 50], solsup: [52, 19], haessal: [52, 66], neoreun: [83, 51] };
  function trade(d) {
    const day = DAYS[d], home = day.map, root = el("div", "wrap trade-wrap"), map = el("div", "region", `<img class="sheet" src="${src("map", "region")}" alt="" draggable="false">`, "region"), ex = el("section", "extras note", "", "extras"), info = el("section", "info note", "", "info"); let pick = null, town = null, busy = false, told = {};
    const towns = [home, ...day.trade.map((t) => t.town)];
    towns.forEach((k) => { const h = k === home, t = btn("town" + (h ? " home" : ""), `${img("towns", k)}<b>${TOWNS[k].n}</b>`, TOWNS[k].n, () => { if (!h && !busy) tap(k); }); t.dataset.k = k; t.style.left = SPOT[k][0] + "%"; t.style.top = SPOT[k][1] + "%"; map.appendChild(t); });
    const cart = el("div", "cart", img("places", "cart")); const at = (k) => { cart.style.left = SPOT[k][0] + 13 + "%"; cart.style.top = SPOT[k][1] + 9 + "%"; }; at(home); map.appendChild(cart); map.appendChild(el("div", "rose-far", window.Art.rose())); map.appendChild(el("div", "scale far", "<i></i><span>5 km</span>"));
    ex.innerHTML = `<h3>우리 마을에<br>넉넉한 것</h3>`; day.extra.forEach((g) => { const b = btn("extra", `${goods(g)}<b>${GOODS[g].n}</b>`, GOODS[g].n, () => {}); b.dataset.g = g; drag(b, { pic: "img", off: () => busy, tap: () => { pick = pick === g ? null : g; S.sfx("pick"); draw(); if (pick && town) offer(town, pick); }, drop: (x, y) => { const t = $$(".town:not(.home)", map).find((e) => over(e, x, y, 24)); if (t) { pick = g; draw(); tap(t.dataset.k); } } }); ex.appendChild(b); });
    root.append(U.backBtn(() => buy(d)), U.heading("이웃 마을과 바꾸기"), U.soundBtn(), map, ex, info);
    function draw() { $$(".extra", ex).forEach((e) => e.classList.toggle("on", e.dataset.g === pick)); $$(".town", map).forEach((e) => e.classList.toggle("on", e.dataset.k === town)); }
    function say(html, plain, ...bs) { info.innerHTML = ""; const p = el("div", "body fit", html); info.append(p, U.sayBtn(plain || html)); if (bs.length) { const r = el("div", "acts"); r.append(...bs); info.appendChild(r); } U.fit(p); }
    function hello() { say(`<p>지도가 멀어졌어요. 이제 자의 길이가 5\u00a0km를 뜻해요.</p><p>수레는 하루에 <b>한 번</b>만 떠나요. 마을을 눌러 어떤 곳인지 읽고, 넉넉한 것을 골라 보내요.</p>`); }
    function tap(k) { town = k; S.sfx("pick"); draw(); if (pick) offer(k, pick); else about(k); }
    function about(k) { const T = TOWNS[k], t = day.trade.find((x) => x.town === k); say(`<h3>${T.n}</h3><p class="view">${img("towns", k)}</p><p>${T.dir}에 있어요. ${T.land}</p><p class="gives">${goods(t.give)}<span>${R.josa(GOODS[t.give].n, "이", "가")} 많이 나요.</span></p><p>무엇이 부족할까요?</p>`); }
    function offer(k, g) {
      const T = TOWNS[k], t = day.trade.find((x) => x.town === k), G = GOODS[g].n; 
      if (t.want !== g) { S.sfx("again"); pop($(`[data-k="${k}"]`, map), "no"); told[k] = (told[k] || 0) + 1; pick = null; draw(); say(`<h3>${T.n}</h3><p>"${R.josa(G, "은", "는")} 우리 마을에도 있어요. 다른 것이 필요해요."</p><p>${told[k] > 1 ? t.why : T.dir + "에 있어요. " + T.land}</p>`); return; }
      const uses = day.menus.filter((m) => MENUS[m].need.includes(t.give) && MENUS[m].need.every((x) => x === t.give || run.bought.includes(x))), give = GOODS[t.give].n;
      say(`<h3>${T.n}</h3><p>"${t.why} ${G}, 정말 반가워요!"</p><p class="swap">${goods(g)}${ICON.swap}${goods(t.give)}</p><p>${uses.length ? `${R.josa(give, "으로", "로")} ${R.josa(uses.map((m) => MENUS[m].n).join(", "), "을", "를")} 차릴 수 있어요.` : `지금 재료로는 ${R.josa(give, "을", "를")} 쓸 차림이 없어요.`}</p>`, null, btn("sign small", "<span>바꾸기</span>", "바꾸기", () => send(k, t)), btn("noteb", "<span>더 볼래요</span>", "더 볼래요", () => { pick = null; town = null; draw(); hello(); }));
    }
    async function send(k, t) {
      if (busy) return; busy = true; const my = U.seq, make = R.canMake(day.menus, [...run.bought, t.give]); $$("button", info).forEach((b) => { b.disabled = true; }); S.sfx("cart"); cart.classList.add("go"); at(k); await wait(1100); if (my !== U.seq) return; S.sfx("cart"); at(home); await wait(1100); if (my !== U.seq) return; S.sfx("found");
      run.trade = { town: k, sent: t.want, got: t.give }; run.menus = make; const none = !make.length;
      say(`<p class="swap big">${goods(t.give)}</p><p>${R.josa(GOODS[t.give].n, "을", "를")} 받아 왔어요. ${TOWNS[k].n} 사람들도 ${R.josa(GOODS[t.want].n, "을", "를")} 받고 기뻐했어요.</p><p>서로 부족한 것을 채웠어요.</p>`, null, none ? btn("sign small", "<span>재료 다시 고르기</span>", "재료 다시 고르기", () => buy(d)) : btn("sign small", `<span>가게 열기</span>${ICON.arrow}`, "가게 열기", () => serve(d))); if (none) U.toast("이 재료로는 차릴 것이 없어요. 재료를 다시 골라 봐요.");
    }
    U.show("trade", root, "trade"); draw(); hello();
  }

  // ── 4장 가게 열기 ──
  const YUM = { sweet: "달콤해서 웃음이 나요!", full: "배가 든든해졌어요!", cool: "시원해서 기분이 상쾌해요!", warm: "따뜻해서 몸이 사르르 녹아요!", salty: "짭짤해서 자꾸 손이 가요!" };
  const quote = (want, m) => { const r = R.react(want, m); return r === 2 ? YUM[want] : r === 1 ? `잘 먹었어요. 다음에는 ${TASTES[want]} 것도 있으면 좋겠어요.` : "벌써 다 팔렸네요. 다음 장날에 올게요."; };
  function serve(d) {
    const day = DAYS[d], left = {}; run.menus.forEach((m) => { left[m] = PLATES; }); run.serves = []; let i = 0, busy = false;
    const root = el("div", "wrap shop-wrap"), guest = el("div", "guest", "", "guest"), say = el("section", "say note", "", "say"), queue = el("ol", "queue", "", "queue"), plates = el("div", "plates", "", "plates"); plates.dataset.grid = "6,3,10,0,11"; queue.dataset.grid = "1,5,5,0"; root.append(el("div", "awning", "", "awning"), U.backBtn(() => trade(d)), U.heading(day.shop), U.soundBtn(), queue, guest, say, el("div", "counter", "", "counter"), plates);
    run.menus.forEach((m) => { const b = btn("dish", `<span class="pl">${plate(m)}</span><b>${MENUS[m].n}</b><span class="tastes">${MENUS[m].t.map((t) => `<span>${TASTE[t]}${TASTES[t]}</span>`).join("")}</span><i class="left"></i>`, MENUS[m].n, () => {}); b.dataset.m = m; drag(b, { pic: ".pl", off: () => busy || !left[m], tap: () => give(m), drop: (x, y) => { if (over(guest, x, y, 40) || over(say, x, y)) give(m); } }); plates.appendChild(b); });
    function draw() { $$(".dish", plates).forEach((b) => { const n = left[b.dataset.m]; b.classList.toggle("out", !n); b.disabled = !n; $(".left", b).textContent = n ? `${n}접시` : "다 팔았어요"; }); queue.innerHTML = day.guests.map(([g, t], k) => `<li class="${k < i ? "past" : k === i ? "now" : ""}">${face(g)}${k < i ? (R.react(t, run.serves[k]) === 2 ? ICON.heart : "") : `<span>${TASTE[t]}</span>`}</li>`).join(""); if (U.cur && U.cur.node === root) U.grids(); }
    function speak(t, more) { say.innerHTML = ""; const p = el("p", "body fit", t); say.append(p, U.sayBtn(t)); if (more) say.appendChild(more); U.fit(p); }
    function come() {
      if (i >= day.guests.length) { finish(); return; } busy = false; const [g, t] = day.guests[i]; guest.className = "guest in"; guest.innerHTML = face(g); draw(); const none = !Object.values(left).some(Boolean);
      speak(`오늘은 <b class="want">${TASTE[t]}${TASTES[t]}</b> 것이 먹고 싶어요.`, none ? btn("noteb", "<span>다 팔렸다고 말하기</span>", "다 팔렸다고 말하기", () => give(null)) : null);
    }
    async function give(m) {
      if (busy) return; busy = true; const my = U.seq, [g, t] = day.guests[i], r = R.react(t, m); if (m) left[m]--; run.serves.push(m); S.sfx(m ? "plate" : "again"); guest.className = "guest " + ["sad", "ok", "happy"][r]; guest.innerHTML = face(g, r === 2) + (m ? `<span class="gave">${plate(m)}</span>` : "") + (r === 2 ? `<span class="hearts">${ICON.heart.repeat(3)}</span>` : ""); if (r === 2) S.sfx("yum"); speak(quote(t, m)); i++; draw();
      await wait(r === 2 ? 1900 : 2300); if (my === U.seq) come();
    }
    function finish() { Save.keep(d, { bought: run.bought.slice(), why: run.why, trade: run.trade, menus: run.menus.slice(), serves: run.serves.slice(), budget: run.budget }); story(d); }
    U.show("shop", root, "shop", { music: true }); S.sfx("open"); S.music(true); come(); serve.now = { give, get i() { return i; }, get busy() { return busy; }, left };
  }

  // ── 장날 이야기 ──
  const happy = (day, t) => day.guests.filter(([, w], k) => R.react(w, t.serves[k]) === 2).length;
  function story(d) {
    const day = DAYS[d], tries = Save.tries(d), t = tries[tries.length - 1], have = [...t.bought, t.trade.got], up = R.gaveUp(day, t.bought, have), other = day.trade.find((x) => x.town !== t.trade.town), wants = Object.fromEntries(REASONS), otherMenus = day.menus.filter((m) => MENUS[m].need.includes(other.give) && MENUS[m].need.every((g) => g === other.give || t.bought.includes(g)));
    const root = el("div", "wrap story-wrap"), choice = el("section", "choice note", "", "choice"), guests = el("section", "guests note", "", "guests");
    const rows = [...up.map((x) => [x.g, `${R.josa(GOODS[x.g].n, "을", "를")} 포기했어요.`, x.menus]), [other.give, `${TOWNS[other.town].n}의 ${R.josa(GOODS[other.give].n, "을", "를")} 포기했어요.`, otherMenus]].sort((a, b) => b[2].length - a[2].length).slice(0, 4);
    choice.innerHTML = `<h3>고른 것</h3><p class="line">${t.bought.map((g) => goods(g)).join("")}<span>${R.won(R.cost(t.bought))} 쓰고 ${R.won(t.budget - R.cost(t.bought))} 남았어요.</span></p>${t.why ? `<p class="because">${wants[t.why]} 골랐어요.</p>` : ""}<h3>바꾼 것</h3><p class="line">${goods(t.trade.sent)}${ICON.swap}${goods(t.trade.got)}<span>${TOWNS[t.trade.town].n}과 바꿨어요.</span></p><h3>포기한 것</h3><ul class="lost">${rows.map(([g, s, m]) => `<li>${goods(g)}<span>${s}${m.length ? ` <b>${R.josa(m.slice(0, 2).map((k) => MENUS[k].n).join(", "), "을", "를")}</b> 차릴 수도 있었어요.` : ""}</span></li>`).join("")}</ul>`;
    guests.innerHTML = `<ul data-grid="1,1,2,0">${day.guests.map(([g, w], k) => { const m = t.serves[k], r = R.react(w, m); return `<li class="r${r}"><span class="f">${face(g, r === 2)}</span><span class="d">${m ? plate(m) : "<i></i>"}</span><span class="q">${quote(w, m)}</span>${r === 2 ? ICON.heart : ""}</li>`; }).join("")}</ul>`;
    const nextDay = d + 1 < DAYS.length;
    root.append(U.backBtn(() => App.days(), ICON.home), U.heading(`${day.n} 이야기`), U.soundBtn(), choice, guests, btn("noteb", "<span>다르게 골라 보기</span>", "다르게 골라 보기", () => buy(d), "b1"), tries.length > 1 ? btn("noteb", "<span>나란히 보기</span>", "나란히 보기", () => compare(d), "b2") : btn("noteb", `${ICON.book}<span>장터 수첩</span>`, "장터 수첩", () => Extra.book(() => story(d)), "b2"), btn("sign", `<span>${nextDay ? DAYS[d + 1].n : "장날 고르기"}</span>${ICON.arrow}`, "다음", () => (nextDay ? Stage.start(d + 1) : App.days()), "b3"));
    U.show("story", root, "story", { music: true, placed: () => { choice.classList.add("fit"); guests.classList.add("fit"); } }); S.music(true);
  }
  function compare(d) {
    const day = DAYS[d], tries = Save.tries(d), root = el("div", "wrap story-wrap"), page = el("section", "compare note fit", "", "wide"), W = Object.fromEntries(REASONS);
    page.innerHTML = `<div class="cols">${tries.map((t, k) => `<article><h3>${k + 1}번째 장날</h3><div class="pair"><div><p class="line">${t.bought.map((g) => goods(g)).join("")}</p><p class="small">${R.won(R.cost(t.bought))}${t.why ? ", " + W[t.why] : ""}</p><p class="line">${goods(t.trade.sent)}${ICON.swap}${goods(t.trade.got)}</p></div><ul>${day.guests.map(([g, w], j) => { const m = t.serves[j]; return `<li class="r${R.react(w, m)}">${face(g)}${m ? plate(m) : "<i></i>"}${R.react(w, m) === 2 ? ICON.heart : ""}</li>`; }).join("")}</ul></div></article>`).join("")}</div><p class="ask">무엇을 바꿨더니 손님의 마음이 달라졌나요?</p>`;
    root.append(U.backBtn(() => story(d)), U.heading("나란히 보기"), U.soundBtn(), page, btn("noteb", "<span>다르게 골라 보기</span>", "다르게 골라 보기", () => buy(d), "b1"), btn("sign", "<span>장날 고르기</span>", "장날 고르기", () => App.days(), "b3")); U.show("story", root, "story");
  }
  window.Market = { buy, trade, serve, story, compare, happy, get run() { return run; }, set run(v) { run = v; } };
})();
