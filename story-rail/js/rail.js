// 이야기 기찻길: 옆으로 달리는 기찻길 화면. 화면에 보이는 구간만 만들어서 책이 많아도 가벼워요.
//  층: 하늘 → 구름 → 풍경 → 땅과 선로 → 밤빛 → 물건·역 → 기차
(function () {
  "use strict";
  const { h, img, pic, move, nap, calm } = UI, W = window.Words, T = .84;
  let root = null, L = null, blocks = [], total = 0, U = 800, SEG = 1300, VW = 0, VH = 0, cam = 0, front = 0, goal = 0, mode = "idle", raf = 0, prev = 0, live = new Map(), kid = null, hook = {}, wheel = 0, chuff = 0, puffT = 0, skyNow = -1, v = 0, drag = null, near = null, hold = false, hide = new Set(), scrub = 0;
  const trainLen = () => U * T * (.375 + .31 * 2 + .03), scene = (f) => (W.FEEL[f] ? f : "meh");
  function plan() { // 구간 나누기
    VW = root.clientWidth || innerWidth; VH = root.clientHeight || innerHeight; U = Math.min(VH, VW * 1.12, 1000); SEG = U * 1.62; root.style.setProperty("--u", U / 100 + "px"); root.style.setProperty("--seg", SEG + "px");
    const list = Store.books(kid.id), st = Store.stations(kid.id); blocks = []; let x = 0, done = 0, sky = 0; const add = (b) => { b.x = x; b.sky = sky % 4; blocks.push(b); x += b.w; };
    add({ key: "home", t: "home", w: Math.max(SEG * .92, trainLen() + U * .25), feel: "meh", coloured: true });
    list.forEach((b) => { const n = Object.keys(b.cards).length; if (n) add({ key: "c" + b.id, t: "cards", w: SEG * .3 * n, feel: "meh", coloured: b.coloured, book: b }); if (!b.done) return; add({ key: b.id, t: "book", w: SEG, feel: scene(b.feel), coloured: b.coloured, book: b }); done++; if (done % 5 === 0) { sky++; add({ key: "s" + done / 5, t: "station", w: SEG * .82, feel: "meh", coloured: true, n: done / 5, st: st[done / 5] }); } });
    add({ key: "end", t: "end", w: Math.max(SEG * .7, VW * .62), feel: "meh", coloured: false }); total = x;
  }
  const end = () => blocks[blocks.length - 1].x + U * .34, begin = () => trainLen() + U * .12, of = (key) => blocks.find((b) => b.key === key), at = (x) => blocks.find((b) => x < b.x + b.w) || blocks[blocks.length - 1];
  const clamp = (c) => Math.max(0, Math.min(total - VW, c)), look = (f) => clamp(f - VW * (VW > VH ? .7 : .86));
  // ── 구간 하나 만들기 ──
  function build(b) {
    const px = (n) => n.toFixed(1) + "px", s = b.coloured ? "" : "_s", iw = SEG * 1.15, wide = b.t !== "cards" && b.w >= SEG * .6, out = {};
    const sc = h("div.sc", { style: { left: px(b.x - SEG * .15), width: px(b.w + SEG * .15) } }, h("div.pic", { style: { backgroundImage: `url("${pic(`scenes/${b.feel}${s}`)}")`, backgroundSize: px(iw) + " auto" } })); if (b.w > SEG) sc.append(h("div.pic", { style: { left: px(SEG * 1.0), right: "0", backgroundImage: `url("${pic("scenes/meh" + s)}")`, backgroundSize: px(iw) + " auto" } }));
    const last = b.t === "end", g = h("div.gr", { style: { left: px(b.x), width: px(b.w + 1), backgroundImage: `url("${pic("track/ground" + s)}")`, backgroundPositionX: px(-b.x) } }), r = h("div.rl", { style: { left: px(b.x), width: px(last ? U * .42 : b.w + 1), backgroundImage: `url("${pic("track/rail" + s)}")`, backgroundPositionX: px(-b.x) } }); out.els = [sc, g, r]; L.scenes.append(sc); L.ground.append(g, r);
    const put = (e, x) => { e.style.left = px(b.x + x); L.things.append(e); out.els.push(e); return e; };
    if (b.t === "book") { const B = b.book, art = thing(kid.id, B, s); out.thing = put(h("button.thing", { "aria-label": `${B.title}, ${W.THING[B.thing] || "물건"} 열어 보기`, onclick: () => tapBook(b) }, art, B.ask && !B.more && !B.stamp ? h("i.mark.q", "?") : B.stamp ? h("i.mark", img("things/star", "", "")) : null), b.w * .42); out.sign = put(h("button.plate", { tabindex: "-1", "aria-hidden": "true", onclick: () => tapBook(b) }, img("track/sign" + s), h("span", B.title)), b.w * .42 + U * .3); }
    if (b.t === "cards") Object.values(b.book.cards).forEach((c, i) => put(h("button.card", { "aria-label": `${b.book.title} 읽는 중 엽서 ${i + 1}`, onclick: () => tapBook(b) }, img("track/postcard" + s), h("span", c.page ? c.page + "쪽" : "엽서")), SEG * .3 * i + SEG * .06));
    if (b.t === "station" || b.t === "home") { const n = b.n || 0, name = b.t === "home" ? "첫 역" : b.st ? b.st.name : "이름 짓기"; put(h("button.stop", { "aria-label": b.t === "home" ? "첫 역" : b.st ? b.st.name + " 보기" : `${n}번째 역 이름 짓기`, onclick: () => { if (b.n && hook.station) { Sound.fx("tap"); hook.station(b.n); } } }, img("track/station" + (1 + n % 4)), h("span.name", { class: b.t === "station" && !b.st ? "name new" : "name" }, name)), b.w * (b.t === "home" ? .3 : .34)); }
    if (last) { put(h("div.host", img("dudi/dudi_hi")), U * .62); put(h("div.wait", img("track/sign"), h("span", Store.books(kid.id).length ? "다음 책을 기다려요" : "첫 책을 기다려요")), U * .86); }
    if (hide.has(b.key)) out.els.forEach((e) => { e.style.visibility = "hidden"; }); out.sc = sc; out.gr = g; out.rl = r; return out;
  }
  function thing(k, B, s) { if (B.thing !== "draw") return img("things/" + (W.THING[B.thing] ? B.thing : "star") + s); const c = h("canvas", { width: 300, height: 300 }); const t = Store.get(`draws/${k}/${B.id}`); if (t) Pen.paint(c, t, { fit: true, pale: !!s }); else if (window.Cloud) Cloud.draw(k, B.id); return c; }
  function tapBook(b) { Sound.unlock(); Sound.fx("pick"); if (mode === "ride") pause(true); if (hook.book) hook.book(b.book.id); }
  function sync(force) { // 보이는 것만 남기기
    const a = cam - SEG * .5, z = cam + VW + SEG * .3, want = new Set(); blocks.forEach((b) => { if (b.x + b.w > a && b.x < z) { want.add(b.key); if (force && live.has(b.key)) { live.get(b.key).els.forEach((e) => e.remove()); live.delete(b.key); } if (!live.has(b.key)) live.set(b.key, build(b)); } });
    live.forEach((o, k) => { if (!want.has(k)) { o.els.forEach((e) => e.remove()); live.delete(k); } });
  }
  function sky(n) { if (n === skyNow) return; skyNow = n; [...L.sky.children].forEach((e, i) => e.classList.toggle("on", i === n)); root.classList.toggle("night", n === 3); root.classList.toggle("dusk", n === 2); }
  function place() {
    L.world.style.transform = `translate3d(${(-cam).toFixed(1)}px,0,0)`; L.train.style.transform = `translate3d(${(front - trainLen()).toFixed(1)}px,0,0)`; L.clouds.style.transform = `translate3d(${(-(cam * .18) % (VW * 1.4)).toFixed(1)}px,0,0)`;
    L.wheels.forEach((e) => { e.style.transform = `rotate(${wheel.toFixed(1)}deg)`; }); sky(at(cam + VW * .5).sky);
  }
  function step(t) {
    raf = requestAnimationFrame(step); const dt = Math.min(.05, (t - prev) / 1000 || .016); prev = t; let moved = false;
    if (mode === "ride" || mode === "roll") {
      const top = SEG / (mode === "roll" ? 2.4 : 4.4), left = goal - front, want = hold ? 0 : Math.min(top, Math.max(U * .05, left * 1.6)); v += Math.max(-top * 2.2 * dt, Math.min(top * .9 * dt, want - v)); if (v < 1 && hold) v = 0; const d = Math.min(left, v * dt); front += d; wheel += d / (U * T * .045) * 57.3; cam += (look(front) - cam) * Math.min(1, dt * 5); moved = d > 0 || Math.abs(look(front) - cam) > .5;
      if (!calm()) L.train.style.setProperty("--bob", (Math.sin(front / (U * .035)) * U * .0022 * Math.min(1, v / top)).toFixed(2) + "px"); chuff += d; puffT += dt * (v > U * .1 ? 1 : 0); if (chuff > U * .16) { chuff = 0; Sound.fx("chuff"); } if (puffT > .42) { puffT = 0; puff(); }
      passing(); if (left < 1.5) arrive();
    } else if (!drag && Math.abs(v) > 6) { cam = clamp(cam + v * dt); v *= Math.pow(.05, dt); moved = true; if (Math.abs(v) <= 6) v = 0; } else if (mode === "pan") { const d = scrub - cam; cam += d * Math.min(1, dt * 5); moved = true; if (Math.abs(d) < 1) { cam = scrub; mode = "idle"; const f = hook.panned; hook.panned = null; if (f) f(); } } else if (drag) moved = drag.moved;
    if (moved) { sync(); place(); }
  }
  function passing() { const b = blocks.find((x) => x.t === "book" && Math.abs(x.x + x.w * .42 + U * .1 - (front - U * .3)) < U * .55), k = b ? b.key : null; if (k === near) return; if (near && live.has(near)) { live.get(near).thing.classList.remove("near"); live.get(near).sign.classList.remove("near"); } near = k; if (k && live.has(k)) { live.get(k).thing.classList.add("near"); live.get(k).sign.classList.add("near"); if (mode === "ride") Sound.fx("pick"); } }
  function puff() { if (calm() || !L.train.isConnected) return; const e = img("train/puff", "", "puff"); e.style.left = (front - U * T * .09 - U * .03) + "px"; L.things.append(e); const s = .5 + Math.random() * .5; move(e, [{ transform: "translate(0,0) scale(.25)", opacity: .95 }, { transform: `translate(${-U * .16}px,${-U * .2}px) scale(${s})`, opacity: 0 }], { duration: 1700, easing: "ease-out" }).then(() => e.remove()); if (UI.fast) e.remove(); }
  function arrive() { front = goal; const m = mode; mode = "idle"; v = 0; root.classList.remove("riding"); near && passing(); place(); if (hook.arrived) { const f = hook.arrived; hook.arrived = null; f(); } if (m === "ride" && hook.rideEnd) hook.rideEnd(); }
  const roll = (to, m) => new Promise((res) => { goal = to; hook.arrived = res; v = 0; hold = false; if (UI.fast || !raf) { front = goal; cam = look(front); mode = m || "roll"; sync(); arrive(); } else mode = m || "roll"; });
  const pan = (to) => new Promise((res) => { scrub = clamp(to); if (UI.fast || calm() || !raf) { cam = scrub; sync(); place(); return res(); } hook.panned = res; mode = "pan"; });
  function pause(on) { hold = on; if (on) v *= .4; if (hook.paused) hook.paused(on); }
  async function ride() { if (mode !== "idle" && mode !== "pan") return; Sound.fx("whistle"); mood("joy"); const c = L.veil; await move(c, [{ opacity: 0 }, { opacity: 1 }], { duration: 320, fill: "forwards" }); front = begin(); cam = look(front); sync(); place(); await move(c, [{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: "forwards" }); if (!root) return; root.classList.add("riding"); hold = false; await roll(end(), "ride"); mood("hi"); }
  function mood(m) { if (!L) return; L.kid.src = pic(`kids/${kid.who}_${m}`); L.dudi.src = pic("dudi/dudi_" + m); }
  // ── 새 구간 놓기: 선로가 한 칸씩 놓이고, 연필이 풍경을 그리고, 물건이 톡 내려와요 ──
  async function lay(key) {
    const keys = blocks.some((b) => b.key === "c" + key) && !of(key) ? ["c" + key] : [key], b = of(keys[0]); if (!b || !root) return; const old = b.x + U * .34 - U * .3; front = Math.max(begin(), Math.min(old, end())); hide.add(b.key); cam = clamp(b.x + b.w * .45 - VW * .5); sync(true); place(); await nap(300); if (!root) return;
    const o = live.get(b.key); hide.delete(b.key); if (!o) return; const vis = (e) => { e.style.visibility = ""; }; const n = 12; vis(o.rl); vis(o.gr); if (!calm()) for (let i = 0; i < n; i += 2) setTimeout(() => Sound.fx("tie"), i * 90);
    await Promise.all([move(o.rl, [{ clipPath: "inset(-20% 100% -20% 0)" }, { clipPath: "inset(-20% 0% -20% 0)" }], { duration: n * 90, easing: `steps(${n})` }), move(o.gr, [{ opacity: 0 }, { opacity: 1 }], { duration: n * 90 })]); if (!root) return; Sound.fx("pencil"); vis(o.sc); await move(o.sc, [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }], { duration: 1500, easing: "ease-in-out" }); if (!root) return;
    for (const e of o.els) if (e !== o.sc && e !== o.gr && e !== o.rl) { vis(e); Sound.fx("drop"); await move(e, [{ transform: `translateY(${-U * .5}px)` }, { transform: "translateY(0) scale(1.08,.9)", offset: .62 }, { transform: "scale(.96,1.05)", offset: .8 }, { transform: "none" }], { duration: 620, easing: "ease-in" }); }
    mood("joy"); await roll(end()); mood("hi");
  }
  // 도장이 찍힌 구간에 색이 왼쪽부터 칠해져요
  async function paint(key) { const b = of(key); if (!b || !root) return; await pan(b.x + b.w * .5 - VW * .5); await nap(200); const o = live.get(key); if (!o || !root) return; const was = b.coloured; b.coloured = true; const fresh = build(b); b.coloured = was; Sound.fx("color"); await Promise.all(fresh.els.map((e, i) => move(e, [{ clipPath: "inset(-30% 100% -30% 0)" }, { clipPath: "inset(-30% -10% -30% 0)" }], { duration: 1700, easing: "ease-in-out", delay: i > 2 ? 500 : 0 }))); o.els.forEach((e) => e.remove()); b.coloured = true; live.set(key, fresh); }
  // ── 손가락으로 밀어 보기 ──
  function down(e) { if (mode === "ride" || mode === "roll" || e.target.closest("nav,header,.sheet") || (e.button && e.button > 0)) return; drag = { x: e.clientX, cam, id: e.pointerId, t: performance.now(), lx: e.clientX, moved: false }; mode = "idle"; v = 0; }
  function moveTo(e) { if (!drag || e.pointerId !== drag.id) return; const d = e.clientX - drag.x; if (!drag.moved && Math.abs(d) < 8) return; if (!drag.moved) { drag.moved = true; try { root.setPointerCapture(e.pointerId); } catch (x) { /* 없음 */ } } const t = performance.now(); v = -(e.clientX - drag.lx) / Math.max(1, t - drag.t) * 1000 * .7 + v * .3; drag.lx = e.clientX; drag.t = t; cam = clamp(drag.cam - d); }
  function up(e) { if (!drag || e.pointerId !== drag.id) return; const m = drag.moved; if (performance.now() - drag.t > 90) v = 0; drag = null; if (m) { const stop = (x) => { x.stopPropagation(); x.preventDefault(); }; root.addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => root && root.removeEventListener("click", stop, true), 60); } }
  const wheelMove = (e) => { if (mode !== "idle") return; cam = clamp(cam + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY)); sync(); place(); };
  const keys = (e) => { if (UI.open || mode !== "idle") return; if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); pan(cam + (e.key === "ArrowLeft" ? -1 : 1) * VW * .5); } };
  function resize() { if (!root || !root.isConnected) return; const r = blocks.length ? (front - begin()) / Math.max(1, end() - begin()) : 1; plan(); front = begin() + r * (end() - begin()); goal = end(); cam = mode === "ride" ? look(front) : clamp(front - VW * .7); sync(true); place(); }
  function mount(el, k, hooks) {
    kid = k; hook = hooks || {}; root = el; live = new Map(); hide = new Set(); mode = "idle"; v = 0; near = null; skyNow = -1; drag = null; hold = false;
    L = { sky: h("div.sky", W.SKY.map((s) => h("div." + s))), clouds: h("div.clouds", [6, 34, 61, 88, 118, 146].map((x, i) => { const c = img("train/puff"); c.style.left = x + "%"; c.style.top = [8, 20, 5, 24, 11, 18][i] + "%"; c.style.width = [15, 9, 12, 8, 14, 10][i] + "em"; return c; })), scenes: h("div.scenes"), ground: h("div.ground"), night: h("div.nightfall"), things: h("div.things"), veil: h("div.fog") };
    const w = () => h("img.wh", { src: pic("train/wheel"), alt: "" }), wagon = (n, who) => h("div.wagon", h("div.bob", img("train/wagon" + n), who, img("train/wagon" + n, "", "lip")), h("div.whs", w(), w())); L.kid = img(`kids/${k.who}_hi`, "", "rider"); L.dudi = img("dudi/dudi_hi", "", "rider mole");
    L.train = h("div.train", { "aria-hidden": "true" }, wagon(2, L.dudi), wagon(1, L.kid), h("div.engine", h("div.bob", img("train/engine")), h("div.whs", w(), w(), w()))); L.world = h("div.world", L.scenes, L.ground, L.night, L.things, L.train); L.wheels = [...L.train.querySelectorAll(".wh")]; el.prepend(L.sky, L.clouds, L.world, L.veil);
    plan(); front = goal = end(); cam = look(front); L.night.style.width = "100%"; sync(); place(); el.addEventListener("pointerdown", down); el.addEventListener("pointermove", moveTo); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); el.addEventListener("wheel", wheelMove, { passive: true }); addEventListener("keydown", keys); addEventListener("resize", resize); if (!UI.fast) { prev = 0; raf = requestAnimationFrame(step); }
  }
  function unmount() { cancelAnimationFrame(raf); raf = 0; removeEventListener("keydown", keys); removeEventListener("resize", resize); root = null; mode = "idle"; live.clear(); }
  function refresh() { if (!root) return; kid = Store.kid(kid.id) || kid; const parked = mode === "idle" && Math.abs(front - goal) < 2, seen = at(cam + VW * .5).key, off = cam + VW * .5 - at(cam + VW * .5).x; plan(); goal = end(); if (parked) front = goal; const b = of(seen); cam = clamp(b ? b.x + off - VW * .5 : look(front)); sync(true); place(); }
  window.Rail = { mount, unmount, refresh, lay, paint, ride, pause, mood, thing, goto: (key) => { const b = of(key); return b ? pan(b.x + b.w * .5 - VW * .5) : Promise.resolve(); }, home: () => pan(look(front)), skip: () => { if (mode === "ride") { front = goal; cam = look(front); sync(); arrive(); } }, get mode() { return mode; }, get held() { return hold; }, get blocks() { return blocks; }, get made() { return live.size; } };
})();
