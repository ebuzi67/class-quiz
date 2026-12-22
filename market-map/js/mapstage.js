// 우리 동네 장터 지도: 1장 지도 읽기 (내 지도로 친구가 찾을 때도 같은 화면을 써요)
(function () {
  "use strict";
  const { PLACES, ABOUT, GOODS, HEIGHTS } = window.Data, R = window.Rules, { img, SYM, ICON, rose, src } = window.Art, S = window.Sound, U = window.UI, { el, btn, $, wait } = U;
  const pct = (x, y) => `left:${((54 + x * 180) / 1368 * 100).toFixed(3)}%;top:${((54 + y * 180) / 1188 * 100).toFixed(3)}%`;
  const pic = (p) => img("places", p === "market" ? "stall" : p);
  const key = (x, y) => x + "," + y;

  // 지도 한 장 그리기. hidden: 아직 비워 두는 칸들
  function board(day, map, hidden) {
    const b = el("div", "board kind-" + day.kind, `<img class="sheet" src="${src("map", day.sheet || (day.map + (day.kind === "symbol" ? "_symbol" : "")))}" alt="" draggable="false">`, "map");
    b.setAttribute("role", "application"); b.setAttribute("aria-label", map.n + " 지도");
    const free = [[6, 5], [0, 5], [6, 0], [0, 0], [1, 5], [0, 1], [6, 1], [1, 0], [5, 0], [2, 0]].find(([x, y]) => !map.at.some((a) => a[1] === x && a[2] === y)); if (free) b.appendChild(el("div", "at rose-at", rose())).style.cssText = pct(...free);
    map.at.forEach(([p, x, y]) => { if (!hidden.includes(p)) put(b, day, p, x, y); });
    if (day.m) b.appendChild(el("div", "scale", `<i></i><span>${day.m} m</span>`));
    return b;
  }
  function put(b, day, p, x, y, born) {
    const old = b.querySelector(`[data-c="${key(x, y)}"]`); if (old) old.remove(); const sym = day.kind === "symbol" && !born;
    const e = el("div", "at " + (sym ? "sym" : "pl") + (born ? " born" : ""), sym ? SYM[p] : pic(p) + `<b>${PLACES[p]}</b>`); e.style.cssText = pct(x, y); e.dataset.c = key(x, y); e.dataset.p = p; b.appendChild(e); return e;
  }
  const kinds = (map) => [...new Set(map.at.map((a) => a[0]))];
  function legend(day, map) {
    const e = el("div", "legend note", "", "legend");
    if (day.kind === "symbol") e.innerHTML = `<h3>범례 <small>기호의 뜻</small></h3><ul class="syms">${kinds(map).map((p) => `<li class="k-${p}">${SYM[p]}<span>${PLACES[p]}</span></li>`).join("")}</ul><p class="unit">한 칸은 ${day.m} m예요.</p>`;
    else if (day.kind === "height") e.innerHTML = `<h3>땅의 높이</h3><ul class="highs">${HEIGHTS.map((n, i) => `<li><i class="h${i}"></i><span>${n}</span><em>${["100 m보다 낮아요", "100~200 m", "200~300 m", "300 m보다 높아요"][i]}</em></li>`).reverse().join("")}</ul><p class="unit">한 칸은 ${day.m} m예요.</p>`;
    else e.innerHTML = `<div class="way">${rose(true)}</div><p class="unit">지도의 위쪽이 북쪽이에요.</p>`;
    return e;
  }
  const wrongText = (map, from, fromName, x, y, at) => {
    const dx = x - from[0], dy = y - from[1], hit = map.at.find((a) => a[1] === x && a[2] === y), way = []; if (dx) way.push((dx > 0 ? "동쪽" : "서쪽") + "으로 " + Math.abs(dx) + "칸"); if (dy) way.push((dy > 0 ? "남쪽" : "북쪽") + "으로 " + Math.abs(dy) + "칸");
    const what = hit && !at.includes(hit[0]) ? PLACES[hit[0]] : x === map.river && y >= (map.riverFrom || 0) ? "냇물" : hit && hit[0] === at[0] ? "다른 " + PLACES[hit[0]] : R.high(map, x, y) > 1 ? "산비탈" : "빈 들판"; // 아직 안 찾은 곳은 이름을 알려 주지 않아요
    return way.length ? [`여기는 ${R.josa(what, "이에요", "예요")}.`, `${fromName}에서 ${way.join(", ")} 온 곳이에요.`] : [`여기는 ${R.josa(fromName, "이에요", "예요")}. 여기서 출발해요.`, ""];
  };

  // opt: { day, map, clues, start, names, done(), back(), found(i) }
  function run(opt) {
    const { day, map, clues } = opt, hidden = [...opt.hide]; let i = opt.start || 0, sel = null, busy = false, miss = 0, state = "seek";
    for (let k = 0; k < i; k++) if (hidden.includes(clues[k].at)) hidden.splice(hidden.indexOf(clues[k].at), 1);
    const root = el("div", "wrap map-wrap"), b = board(day, map, day.kind === "symbol" ? [] : hidden), flag = el("div", "at flag", img("ui", "flag")), walker = el("div", "at walker", img("people", "boy"));
    if (day.kind === "symbol") for (let k = 0; k < i; k++) { const g = R.goal(map, clues[k]); put(b, day, clues[k].at, g[0], g[1], true).classList.remove("born"); }
    b.append(walker, flag); flag.hidden = true; walker.hidden = true;
    const found = el("ol", "found", "", "found"), clue = el("section", "clue note", "", "clue"), go = btn("sign go", "", "깃발 꽂기", press, "go"); root.append(U.backBtn(opt.back), U.soundBtn(), found, b, clue, legend(day, map), go);
    const cut = (e) => $(".body", clue).replaceChildren(...[].concat(e));
    const fromName = () => PLACES[clues[i].from];
    function slots() { found.innerHTML = clues.map((c, k) => `<li class="${k < i ? "ok" : k === i ? "now" : ""}">${k < i ? pic(c.at) : k + 1}</li>`).join(""); found.setAttribute("aria-label", `${clues.length}곳 가운데 ${i}곳 찾음`); }
    function text(t, cls, small) { clue.innerHTML = ""; const s = U.sayBtn(t + (small ? " " + small : "")); const p = el("p", "body fit " + (cls || ""), `<span>${lines(t)}</span>${small ? `<small>${small}</small>` : ""}`); clue.append(p, s); U.fit(p); }
    // 한 줄에 한 가지씩
    function lines(t) { return t.replace(/([.!?]) (?=[가-힣])/g, "$1<br>"); }
    const plain = (c) => opt.clue ? opt.clue(c) : R.clueText(day, map, c), about = (c) => c.up ? "고동색은 진한 갈색이에요." : ABOUT[c.at] || "";
    function sign() {
      if (state === "found") go.innerHTML = `<span>${i + 1 < clues.length ? "다음 단서" : opt.last || "장 보러 가기"}</span>${ICON.arrow}`; else go.innerHTML = `${img("ui", "flag", "mini")}<span>${sel ? "깃발 꽂기" : "칸을 눌러요"}</span>`;
      go.classList.toggle("dim", state === "seek" && !sel);
    }
    function ask() { state = "seek"; sel = null; miss = 0; flag.hidden = true; walker.hidden = true; clear(); slots(); text(plain(clues[i]), "", [i ? "" : "지도에서 그 칸을 눌러\u00a0보세요.", about(clues[i])].filter(Boolean).join("<br>")); sign(); }
    function clear() { U.$$(".ring, .step, .big-rose", b).forEach((e) => e.remove()); }
    function choose(c) { if (busy || state !== "seek" || !c) return; if (!sel || sel[0] !== c[0] || sel[1] !== c[1]) S.sfx("pick"); sel = c; flag.hidden = false; flag.style.cssText = pct(...c); sign(); }
    const cellOf = (x, y) => { const q = b.getBoundingClientRect(); return window.Layout.cellAt([q.left, q.top, q.width, q.height], x, y); };
    let down = false; b.style.touchAction = "none";
    b.addEventListener("pointerdown", (e) => { S.unlock(); down = true; choose(cellOf(e.clientX, e.clientY)); }); b.addEventListener("pointermove", (e) => { if (down) { const c = cellOf(e.clientX, e.clientY); if (c && (!sel || c[0] !== sel[0] || c[1] !== sel[1])) choose(c); } });
    ["pointerup", "pointercancel", "pointerleave"].forEach((n) => b.addEventListener(n, () => { down = false; }));
    // 푯말에 있는 깃발을 지도까지 끌어도 돼요
    let fly = false; go.addEventListener("pointerdown", (e) => { fly = false; try { go.setPointerCapture(e.pointerId); } catch (x) { /* 없음 */ } });
    go.addEventListener("pointermove", (e) => { if (e.buttons && state === "seek") { const c = cellOf(e.clientX, e.clientY); if (c) { fly = true; choose(c); } } }); go.style.touchAction = "none";

    async function press() {
      if (fly) { fly = false; return; } if (busy) return; if (state === "found") { i++; if (i < clues.length) ask(); else opt.done(); return; }
      if (!sel) { U.pop(go, "no"); S.sfx("again"); return; }
      busy = true; const my = U.seq, c = clues[i], way = R.path(map, c), goal = way[way.length - 1], right = goal[0] === sel[0] && goal[1] === sel[1], from = way[0]; S.sfx("flag"); clear();
      const route = right ? way : walk(from, sel); walker.hidden = false; for (const q of route) { walker.style.cssText = pct(...q); S.sfx("step"); await wait(Math.min(260, 1500 / route.length)); if (my !== U.seq) return; }
      busy = false; if (right) { win(c, sel); } else lose(c, from);
    }
    function walk(a, z) { const out = [[...a]]; let [x, y] = a; while (x !== z[0]) { x += Math.sign(z[0] - x); out.push([x, y]); } while (y !== z[1]) { y += Math.sign(z[1] - y); out.push([x, y]); } return out; }
    function win(c, q) {
      state = "found"; S.sfx("found"); flag.hidden = true; walker.hidden = true; put(b, day, c.at, q[0], q[1], true); if (opt.found) opt.found(i + 1); const last = i + 1 === clues.length;
      const sell = c.sell && c.sell.map((g) => GOODS[g]); text(sell ? `${R.josa(PLACES[c.at], "을", "를")} 찾았어요! 여기서 ${R.josa(sell.map((g) => g.n).join(", "), "을", "를")} 살 수 있어요.` : `${R.josa(PLACES[c.at], "을", "를")} 찾았어요!`, "got-it", last ? (opt.end || "지도를 모두 완성했어요.") : "");
      if (c.sell) $(".body", clue).appendChild(el("i", "got", c.sell.map((g) => img("goods", g)).join(""))); found.children[i].className = "ok"; found.children[i].innerHTML = pic(c.at); sign(); U.fit($(".body", clue));
    }
    function lose(c, from) {
      miss++; S.sfx("again"); U.pop(flag, "no"); const name = fromName(), dirs = c.up ? [c.up] : c.go.map((g) => g[0]);
      const tip = miss === 1 ? `동그라미가 있는 ${name}에서 다시 출발해요.` : miss === 2 ? "방위표에서 노란 쪽으로 가요." : "발자국을 따라가요.";
      const [here, came] = wrongText(map, from, name, sel[0], sel[1], [c.at, ...hidden.filter((h) => !clues.slice(0, i).some((k) => k.at === h))]);
      text(`${here} ${tip}`, "", miss < 3 ? came : ""); const again = el("small", "again", plain(c)); $(".body", clue).prepend(again); U.fit($(".body", clue));
      const ring = el("div", "at ring"); ring.style.cssText = pct(...from); b.appendChild(ring);
      if (miss >= 2) { const g = el("div", "big-rose", rose(true, dirs)); g.style.cssText = pct(Math.max(0, Math.min(5, from[0] - .5)), Math.max(0, Math.min(4, from[1] - .5))); b.appendChild(g); if (miss > 2) g.classList.add("small"); else setTimeout(() => g.classList.add("small"), 1800); }
      if (miss >= 3) R.path(map, c).slice(1).forEach((q, k, all) => { const prev = k ? all[k - 1] : from, a = q[0] > prev[0] ? 90 : q[0] < prev[0] ? 270 : q[1] > prev[1] ? 180 : 0, s = el("div", "at step", `<i style="transform:rotate(${a}deg)">${ICON.foot}</i>`); s.style.cssText = pct(...q) + `;animation-delay:${k * .18}s`; b.appendChild(s); });
    }
    U.show("map", root, "map"); if (i >= clues.length) { opt.done(); return; } ask();
    return { choose, press, get state() { return { i, sel, miss, state }; } };
  }
  // again이면 처음 단서부터 다시 찾아요
  function start(d, again) {
    const day = window.Data.DAYS[d]; Stage.now = run({ day, map: R.map(day), clues: day.clues, hide: day.hide, start: again ? 0 : Save.found(d), back: () => App.days(), found: (n) => Save.find(d, n), done: () => Market.buy(d) });
  }
  const Stage = window.Stage = { start, run, board, put, legend, pic, pct, now: null };
})();
