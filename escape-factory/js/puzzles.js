// 자물쇠 퍼즐 4가지
// 모든 퍼즐은 같은 모양으로 만들어져요:
//   Puzzles.order(root, ctx) → { recv(ps), onAct(a), hint(), destroy() }
//   ctx = { lv(단계 데이터), view("both"|"designer"|"builder"), ps(이어 할 상태), setPS(ps), act(a), solved(별), say(글) }
//   view: both = 혼자(보기+만들기), designer = 설계자(보기만), builder = 조립자(만들기만)
//   ps  : 짝꿍과 함께 나누는 퍼즐 상태.  act: "실행" 같은 행동(짝꿍 화면에서도 똑같이 움직여요)
"use strict";

const Puzzles = (() => {
  const STEP_MS = 480;

  // 공통 틀: 보기 칸(설계자)과 만들기 칸(조립자)
  function frame(root, ctx, cls) {
    const see = ctx.view !== "builder", doo = ctx.view !== "designer";
    // 칸 이름표 + 몸통(.col-body). 몸통 크기에 맞춰 격자·카드 크기가 정해져요(css 컨테이너 단위).
    const col = (cls2, icon, title) => { const body = h("div.col-body"); return { el: h("section.col." + cls2, h("h3.col-title", { html: Icon(icon) }, title), body), body }; };
    const s = see ? col("col-see", "map", "보기") : null;
    const d = doo ? col("col-do", "wrench", "만들기") : null;
    const colSee = s && s.body, colDo = d && d.body;
    const wrap = h("div.pz." + cls + ".view-" + ctx.view, s && s.el, d && d.el);
    root.append(wrap);
    return { see, doo, colSee, colDo, wrap };
  }

  function cardEl(value, faceHTML, sub, extra) {
    return h("button.card" + (extra || ""), { type: "button", "data-card": value }, h("span.card-face", { html: faceHTML }), sub ? h("small", sub) : null);
  }
  const dirCard = (d) => cardEl(d, Icon("arrow" + d), DIRS[d].name, ".dir-" + d);
  const slotsBox = (n, cls) => h("div.slots" + (cls || ""), { style: { "--n": n } });
  const btnRun = (label, fn) => h("button.btn.run", { type: "button", onclick: fn, html: Icon("play") + "<span>" + label + "</span>" });
  const btnSub = (icon, label, fn) => h("button.btn.ghost-btn", { type: "button", onclick: fn, html: Icon(icon) + "<span>" + label + "</span>" });

  // 코비가 움직이는 지도
  // keyImg: 도전 문제는 수정 열쇠(key2)를 보여 줘요
  function MapView(m, keyImg) {
    const el = h("div.map", { style: { "--w": m.w, "--h": m.h } });
    const cells = [];
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const c = h("div.cell" + (m.wall[y][x] ? ".box" : ""));
      cells.push(c); el.append(c);
    }
    const put = (node, [x, y]) => { node.style.left = (x / m.w) * 100 + "%"; node.style.top = (y / m.h) * 100 + "%"; };
    const keys = m.keys.map((k) => { const t = h("div.token.key-token", Art.img(keyImg || "key")); put(t, k); return t; });
    const kobi = h("div.token.kobi-token", Art.img("kobi"));
    put(kobi, m.start);
    el.append(...keys, kobi);
    const cell = ([x, y]) => cells[y * m.w + x];
    return {
      el,
      kobi(pos) { put(kobi, pos); },
      bump(dir) { kobi.style.setProperty("--bx", DIRS[dir].dx * 22 + "%"); kobi.style.setProperty("--by", DIRS[dir].dy * 22 + "%"); kobi.classList.remove("bump"); void kobi.offsetWidth; kobi.classList.add("bump"); },
      happy() { kobi.classList.add("happy"); keys.forEach((k) => k.classList.add("got")); },
      // 주운 열쇠(got 비트)는 빛나며 사라져요
      got(bits) { keys.forEach((k, i) => k.classList.toggle("got", !!(bits & (1 << i)))); },
      trail(path) { cells.forEach((c) => c.classList.remove("trail")); path.forEach((p) => cell(p).classList.add("trail")); },
      glow(pos) { cells.forEach((c) => c.classList.remove("glow")); if (pos) cell(pos).classList.add("glow"); }
    };
  }

  // ═════════════ 1. 순서 자물쇠 ═════════════
  function order(root, ctx) {
    const lv = ctx.lv, m = Logic.parseMap(lv.map);
    // 남은 칸 수: 열쇠가 여러 개면 모두 줍기까지예요
    const left = (pos, got) => Logic.remain(m, pos, got);
    const fresh = () => ({ slots: Array(lv.moves).fill(null), done: 0, pos: m.start.slice(), got: 0, err: -1 });
    let ps = ctx.ps || fresh();
    let runId = 0, busy = false;
    const f = frame(root, ctx, "pz-order");
    let map, slotsEl, slotEls = [], palette, note = null;

    if (f.see) {
      map = MapView(m, ctx.ch ? "key2" : "key");
      f.colSee.append(map.el, h("p.see-note", m.keys.length > 1 ? "카드 " + lv.moves + "개로 열쇠 " + m.keys.length + "개를 모두 주워요" : "카드 " + lv.moves + "개로 열쇠까지 가요"));
    }
    if (f.doo) {
      slotsEl = slotsBox(lv.moves);
      for (let i = 0; i < lv.moves; i++) { const s = h("div.slot", { "data-slot": i }, h("b.slot-no", i + 1), h("span.slot-in")); slotEls.push(s); slotsEl.append(s); }
      palette = h("div.palette", Object.keys(DIRS).map(dirCard));
      f.colDo.append(
        note = h("p.do-note", "카드를 누르고 → 빈칸을 눌러요"), slotsEl, palette,
        h("div.btns",
          btnRun("실행", () => !busy && ctx.act({ a: "run" })),
          btnSub("reset", "처음부터", () => !busy && ctx.act({ a: "reset" })))
      );
      Picker.attach(f.colDo, {
        drop(i, v) { if (busy || i < ps.done || !DIRS[v]) return; ps.slots[i] = v; if (ps.err === i) ps.err = -1; Sound.tap(); changed(); if (ps.slots.every(Boolean)) readyToRun(); },
        tapSlot(i) { if (busy || i < ps.done || !ps.slots[i]) return; ps.slots[i] = null; if (ps.err === i) ps.err = -1; Sound.tap(); changed(); },
        pick() { ctx.say("놓을 칸을 눌러요", true); }
      });
    }

    function render() {
      if (map) { map.kobi(ps.pos); map.got(ps.got || 0); }
      if (note) { const full = ps.slots.every(Boolean); note.textContent = full ? "실행을 눌러 봐요!" : "카드를 누르고 → 빈칸을 눌러요"; note.classList.toggle("go", full); }
      slotEls.forEach((s, i) => {
        const d = ps.slots[i];
        s.querySelector(".slot-in").innerHTML = d ? Icon("arrow" + d) : "";
        s.classList.toggle("filled", !!d);
        s.classList.toggle("done", i < ps.done);
        s.classList.toggle("err", i === ps.err);
        s.className = s.className.replace(/\bdir-\w\b/g, "").trim() + (d ? " dir-" + d : "");
      });
    }
    function changed() { render(); ctx.setPS(ps); }
    // 빈칸이 다 차면 실행 단추가 반짝이고 "실행을 눌러 봐요!"
    function readyToRun() { ctx.say("실행을 눌러 봐요!"); const r = root.querySelector(".btn.run"); if (r) { r.classList.remove("ready"); void r.offsetWidth; r.classList.add("ready"); } }

    async function run() {
      const my = ++runId; busy = true;
      root.querySelectorAll(".btn.run.ready").forEach((r) => r.classList.remove("ready"));
      try {
        if (ps.slots.slice(ps.done).every((s) => !s)) { Sound.soft(); ctx.say("먼저 카드를 빈칸에 놓아요."); return; }
        for (let i = ps.done; i < ps.slots.length; i++) {
          const d = ps.slots[i];
          if (!d) { Sound.soft(); ctx.say((i + 1) + "번째 칸에 카드를 놓아요."); return; }
          slotEls.forEach((s, j) => s.classList.toggle("now", j === i));
          const s = Logic.step(m, ps.pos, d);
          const got = (ps.got || 0) | (s.ok ? Logic.keyBit(m, s.pos) : 0);
          if (!s.ok || left(s.pos, got) !== left(ps.pos, ps.got || 0) - 1) {
            ps.err = i; render();
            if (map) map.bump(d);
            Sound.soft();
            ctx.say(!s.ok ? "앗, " + (i + 1) + "번째 카드에서 막혔어요. 그 카드를 바꿔 봐요." : "앗, " + (i + 1) + "번째 카드는 " + (m.keys.length > 1 ? "가장 짧은 길이 아니에요" : "열쇠에서 멀어져요") + ". 그 카드를 바꿔 봐요.");
            return;
          }
          Sound.step();
          if (got !== (ps.got || 0) && left(s.pos, got) > 0) Sound.ok();
          ps.pos = s.pos; ps.got = got; ps.done = i + 1; render();
          await sleep(STEP_MS);
          if (my !== runId) return;
          if (left(ps.pos, ps.got) === 0) {
            if (map) map.happy();
            ctx.solved(1);
            return;
          }
        }
      } finally {
        if (my === runId) { busy = false; slotEls.forEach((s) => s.classList.remove("now")); }
      }
    }

    render();
    return {
      recv(p) { if (busy) return; ps = p; render(); },
      onAct(a) {
        if (a.a === "run") run();
        else if (a.a === "reset") { runId++; busy = false; ps.done = 0; ps.pos = m.start.slice(); ps.got = 0; ps.err = -1; render(); ctx.say("코비가 처음 자리로 돌아왔어요."); }
      },
      hint() {
        let next = null;
        const g0 = ps.got || 0;
        for (const k in DIRS) { const s = Logic.step(m, ps.pos, k); if (s.ok && left(s.pos, g0 | Logic.keyBit(m, s.pos)) === left(ps.pos, g0) - 1) { next = k; break; } }
        if (!next) return;
        const at = ps.err >= 0 ? ps.err : ps.done;
        if (palette) palette.querySelectorAll(".card").forEach((c) => c.classList.toggle("hint", c.dataset.card === next));
        if (slotEls[at]) slotEls[at].classList.add("hint");
        if (map) map.glow(Logic.step(m, ps.pos, next).pos);
        ctx.say("힌트! " + (at + 1) + "번째 카드는 " + DIRS[next].name + " 카드예요.");
        setTimeout(() => { root.querySelectorAll(".hint").forEach((c) => c.classList.remove("hint")); if (map) map.glow(null); }, 6000);
      },
      destroy() { runId++; if (f.colDo) Picker.detach(f.colDo); }
    };
  }

  // ═════════════ 2. 픽셀 자물쇠 ═════════════
  function pixel(root, ctx) {
    const lv = ctx.lv, N = lv.grid.length;
    const blank = () => lv.grid.map((r) => ".".repeat(r.length));
    let ps = ctx.ps || { cells: blank() };
    let color = lv.palette.find((c) => c !== ".") || ".";
    let done = false, sendTimer = null, warned = false;
    const f = frame(root, ctx, "pz-pixel");

    // 줄·칸 번호가 붙은 격자
    // mirror: 보기 그림의 오른쪽 반은 가려요(가운데 줄은 보여 줘요)
    const half = Math.ceil(N / 2);
    function grid(cls, hideRight) {
      const g = h("div.pgrid." + cls + (hideRight ? ".mirror" : ""), { style: { "--n": N, "--half": half } });
      g.append(h("div.lab.corner"));
      for (let x = 0; x < N; x++) g.append(h("div.lab.top", x + 1));
      const cells = [];
      for (let y = 0; y < N; y++) {
        g.append(h("div.lab.side", y + 1));
        for (let x = 0; x < N; x++) { const c = h("div.px" + (hideRight && x >= half ? ".hide" : ""), { "data-x": x, "data-y": y }); cells.push(c); g.append(c); }
      }
      return { el: g, cells, paint(rows) { cells.forEach((c, i) => { const ch = rows[Math.floor(i / N)][i % N]; if (c.classList.contains("hide")) { c.style.background = ""; c.dataset.c = "?"; return; } c.style.background = COLORS[ch].hex; c.dataset.c = ch; }); } };
    }
    const legend = (ids) => h("div.legend", ids.map((c) => h("span.leg", h("i", { style: { background: COLORS[c].hex } }), COLORS[c].name)));
    let target = null, work = null, palette = null;

    if (f.see) {
      target = grid("target", lv.mirror);
      target.paint(lv.grid);
      f.colSee.append(h("p.see-note", lv.mirror ? "보기 그림: " + lv.name + " (반쪽은 거울처럼!)" : "보기 그림: " + lv.name), target.el, legend(lv.palette));
    }
    if (f.doo) {
      work = grid("work");
      palette = h("div.palette.colors", lv.palette.map((c) => {
        const b = h("button.swatch" + (c === "." ? ".eraser" : ""), { type: "button", "data-color": c, style: { "--c": COLORS[c].hex } }, c === "." ? h("i", { html: Icon("eraser") }) : h("i"), h("small", c === "." ? "지우개" : COLORS[c].name));
        b.addEventListener("click", () => { color = c; Sound.pick(); paintPalette(); ctx.say(c === "." ? "지우개예요. 누른 칸이 하양으로 지워져요." : COLORS[c].name + "을 골랐어요. 칸을 눌러 칠해요.", true); });
        return b;
      }));
      const clearBtn = btnSub("clear", "모두 지우기", () => { if (done) return; ps.cells = blank(); changed(true); ctx.say("모두 지웠어요."); });
      f.colDo.append(h("p.do-note", "색을 고르고 → 칸을 눌러 칠해요"), h("div.pix-row", work.el, h("div.pix-side", palette, clearBtn)));
      // 누르고 문지르면 여러 칸이 한 번에 칠해져요
      let painting = false;
      const paintAt = (x, y) => {
        const el = document.elementFromPoint(x, y);
        const c = el && el.closest(".pgrid.work .px");
        if (!c || done) return;
        const cx = +c.dataset.x, cy = +c.dataset.y;
        if (ps.cells[cy][cx] === color) return;
        const row = ps.cells[cy];
        ps.cells[cy] = row.slice(0, cx) + color + row.slice(cx + 1);
        Sound.tap(); changed(false);
      };
      work.el.addEventListener("pointerdown", (e) => { e.preventDefault(); painting = true; paintAt(e.clientX, e.clientY); });
      addEventListener("pointermove", onMove);
      addEventListener("pointerup", onUp);
      function onMove(e) { if (painting) paintAt(e.clientX, e.clientY); }
      function onUp() { if (painting) { painting = false; flush(); } }
      ctx._off = () => { removeEventListener("pointermove", onMove); removeEventListener("pointerup", onUp); };
    }
    function paintPalette() { if (palette) palette.querySelectorAll(".swatch").forEach((b) => b.classList.toggle("on", b.dataset.color === color)); }
    function flush() { clearTimeout(sendTimer); sendTimer = null; ctx.setPS(ps); }
    function changed(now) {
      render();
      if (now) flush(); else if (!sendTimer) sendTimer = setTimeout(flush, 150);
      check();
    }
    function render() { if (work) work.paint(ps.cells); }
    function check() {
      if (done) return;
      if (ps.cells.every((r, y) => r === lv.grid[y])) {
        done = true; flush();
        [target, work].forEach((g) => g && g.el.classList.add("sparkle"));
        ctx.solved(1);
        return;
      }
      const need = lv.grid.join("").replace(/\./g, "").length, have = ps.cells.join("").replace(/\./g, "").length;
      if (!warned && have === need) { warned = true; Sound.soft(); ctx.say("거의 다 했어요! 다른 칸이 있는지 보기 그림과 하나씩 맞춰 봐요."); }
      if (have !== need) warned = false;
    }
    paintPalette(); render();
    return {
      recv(p) { ps = p; render(); check(); },
      onAct() {},
      hint() {
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (ps.cells[y][x] !== lv.grid[y][x]) {
          [target, work].forEach((g) => { if (!g) return; const c = g.cells[y * N + x]; c.classList.add("hint"); setTimeout(() => c.classList.remove("hint"), 6000); });
          const mx = N - 1 - x;
          ctx.say("힌트! " + (y + 1) + "번째 줄, " + (x + 1) + "번째 칸은 " + COLORS[lv.grid[y][x]].name + "이에요." + (lv.mirror && x >= half ? " 거울처럼 " + (mx + 1) + "번째 칸과 같은 색이에요." : ""));
          return;
        }
      },
      destroy() { clearTimeout(sendTimer); if (ctx._off) ctx._off(); }
    };
  }

  // ═════════════ 3. 반복 자물쇠 ═════════════
  function loop(root, ctx) {
    const lv = ctx.lv, times = lv.repeat || 0;
    const usable = lv.slots - (lv.broken || 0);   // 오른쪽 끝 칸들은 고장 났어요(도전)
    const fresh = () => ({ slots: lv.given.concat(Array(lv.slots - lv.given.length).fill(null)) });
    let ps = ctx.ps || fresh();
    let runId = 0, busy = false;
    const f = frame(root, ctx, "pz-loop");
    const beadEl = (id, cls) => h("span.bead" + (cls || ""), { html: beadSVG(id) });
    let targetEl = null, slotEls = [], palette = null;
    const outEls = [];

    const outRow = () => { const r = h("div.necklace.out"); outEls.push(r); return h("div.out-wrap", h("p.see-note", "기계가 만든 목걸이"), r); };
    if (f.see) {
      targetEl = h("div.necklace.target", lv.target.map((b) => beadEl(b)));
      root.style.setProperty("--nb", Math.max(8, lv.target.length));   // 구슬이 많으면 작게
      f.colSee.append(h("p.see-note", "보기 목걸이 (구슬 " + lv.target.length + "개)"), targetEl, outRow());
    }
    if (f.doo) {
      const line = slotsBox(lv.slots, ".bead-slots");
      for (let i = 0; i < lv.slots; i++) {
        const s = i >= usable
          ? h("div.slot.broken", { title: "고장 난 칸", html: Icon("close") })
          : h("div.slot" + (i < lv.given.length ? ".given" : ""), { "data-slot": i }, h("b.slot-no", i + 1), h("span.slot-in"));
        slotEls.push(s); line.append(s);
      }
      palette = h("div.palette", lv.palette.map((b) => h("button.card.bead-card", { type: "button", "data-card": b }, h("span.card-face", { html: beadSVG(b, 50) }), h("small", BEADS[b].name))));
      if (times) palette.append(cardEl("rep", Icon("repeat"), times + "번 반복", ".rep-card"));
      f.colDo.append(
        h("p.do-note", lv.broken ? "고장 난 칸이 있어요. " + usable + "칸으로 만들어요" : times ? "반복 카드는 앞의 구슬을 " + times + "번 만들어요" : "카드를 누르고 → 빈칸을 눌러요"),
        line, palette,
        h("div.btns",
          btnRun("만들기", () => !busy && ctx.act({ a: "make" })),
          btnSub("clear", "모두 빼기", () => { if (busy) return; ps = fresh(); changed(); })),
        ...(f.see ? [] : [outRow()])
      );
      Picker.attach(f.colDo, {
        drop(i, v) { if (busy || i < lv.given.length || i >= usable) return; ps.slots[i] = v; Sound.tap(); changed(); },
        tapSlot(i) { if (busy || i < lv.given.length || !ps.slots[i]) return; ps.slots[i] = null; Sound.tap(); changed(); },
        pick(v) { ctx.say(v === "rep" ? "반복 카드는 앞에 놓은 구슬을 " + times + "번 만들어요. 놓을 칸을 눌러요." : "놓을 칸을 눌러요", true); }
      });
    }
    function render() {
      slotEls.forEach((s, i) => {
        const v = ps.slots[i], inn = s.querySelector(".slot-in");
        if (!inn) return;
        inn.innerHTML = !v ? "" : v === "rep" ? '<span class="rep">' + Icon("repeat") + "<small>" + times + "번</small></span>" : beadSVG(v, 46);
        s.classList.toggle("filled", !!v);
        s.classList.toggle("is-rep", v === "rep");
      });
    }
    function changed() { render(); ctx.setPS(ps); }

    async function make() {
      const my = ++runId; busy = true;
      try {
        const out = Logic.weave(ps.slots, times);
        outEls.forEach((r) => (r.innerHTML = ""));
        if (!out.length) { Sound.soft(); ctx.say("먼저 구슬을 놓아요."); return; }
        for (let i = 0; i < out.length; i++) {
          const ok = out[i] === lv.target[i];
          outEls.forEach((r) => r.append(beadEl(out[i], ok ? ".pop" : ".pop.wrong")));
          Sound.step();
          await sleep(260);
          if (my !== runId) return;
        }
        if (Logic.same(out, lv.target)) {
          const usedRep = times && ps.slots.includes("rep");
          ctx.solved(usedRep ? 2 : 1, usedRep ? "반복 카드로 짧게 만들었어요! 별 하나 더!" : null);
          return;
        }
        Sound.soft();
        const k = out.findIndex((b, i) => b !== lv.target[i]);
        if (k >= 0 && k < lv.target.length) ctx.say("앗, " + (k + 1) + "번째 구슬이 보기와 달라요.");
        else if (out.length < lv.target.length) ctx.say("구슬이 모자라요. 보기는 " + lv.target.length + "개예요.");
        else ctx.say("구슬이 너무 많아요. 보기는 " + lv.target.length + "개예요.");
      } finally { if (my === runId) busy = false; }
    }
    render();
    return {
      recv(p) { if (busy) return; ps = p; render(); },
      onAct(a) { if (a.a === "make") make(); },
      hint() {
        const unit = lv.target.slice(0, lv.unit);
        if (targetEl) [...targetEl.children].forEach((b, i) => { if (i < lv.unit) { b.classList.add("hint"); setTimeout(() => b.classList.remove("hint"), 6000); } });
        const names = unit.map((b) => BEADS[b].name).join(", ");
        ctx.say("힌트! " + names + "가 되풀이돼요." + (times ? " " + names + " 다음에 반복 카드를 놓아 봐요." : ""));
        if (times && palette) { const r = palette.querySelector(".rep-card"); r.classList.add("hint"); setTimeout(() => r.classList.remove("hint"), 6000); }
      },
      destroy() { runId++; if (f.colDo) Picker.detach(f.colDo); }
    };
  }

  // ═════════════ 4. 버그 자물쇠 ═════════════
  function bug(root, ctx) {
    const lv = ctx.lv, m = Logic.parseMap(lv.map);
    // 아직 안 고친 첫 버그 자리(힌트에 써요). 도전은 버그가 2개예요.
    const bugAt = () => { const i = ps.prog.findIndex((d, j) => d !== lv.fix[j]); return i < 0 ? 0 : i; };
    let ps = ctx.ps || { prog: lv.prog.slice() };
    let runId = 0, busy = false;
    const f = frame(root, ctx, "pz-bug");
    let map = null, slotEls = [], palette = null, note = null;

    if (f.see) {
      map = MapView(m, ctx.ch ? "key2" : "key");
      f.colSee.append(map.el, h("p.see-note", "초록 발자국이 코비가 간 길이에요"));
    }
    if (f.doo) {
      const line = slotsBox(lv.prog.length);
      lv.prog.forEach((_, i) => { const s = h("div.slot", { "data-slot": i }, h("b.slot-no", i + 1), h("span.slot-in")); slotEls.push(s); line.append(s); });
      palette = h("div.palette", Object.keys(DIRS).map(dirCard));
      f.colDo.append(
        note = h("p.do-note", "새 카드를 누르고 → 바꿀 칸을 눌러요"), line, palette,
        h("div.btns",
          btnRun("실행", () => !busy && ctx.act({ a: "run" })),
          btnSub("reset", "되돌리기", () => { if (busy) return; if (showing) stopShow(); ps.prog = lv.prog.slice(); changed(); ctx.say("처음 명령으로 되돌렸어요."); }))
      );
      Picker.attach(f.colDo, {
        drop(i, v) { if (busy || !DIRS[v]) return; if (showing) stopShow(); ps.prog[i] = v; Sound.tap(); changed(); readyToRun(); },
        tapSlot() { ctx.say("아래에서 새 카드를 먼저 누르고, 바꿀 칸을 눌러요."); },
        pick() { ctx.say("바꿀 칸을 눌러요", true); }
      });
    }
    function render() {
      slotEls.forEach((s, i) => {
        const d = ps.prog[i];
        s.querySelector(".slot-in").innerHTML = Icon("arrow" + d);
        s.classList.add("filled");
        s.classList.toggle("fixed", d !== lv.prog[i]);
        s.className = s.className.replace(/\bdir-\w\b/g, "").trim() + " dir-" + d;
      });
    }
    function changed() { render(); ctx.setPS(ps); }
    // 버그 자물쇠는 칸이 늘 차 있어요. 카드를 바꾸면 바로 "실행을 눌러 봐요!"
    function readyToRun() {
      ctx.say("실행을 눌러 봐요!");
      if (note) { note.textContent = "실행을 눌러 봐요!"; note.classList.add("go"); }
      const r = root.querySelector(".btn.run"); if (r) { r.classList.remove("ready"); void r.offsetWidth; r.classList.add("ready"); }
    }

    // 처음 보여 주기(show) 중에는 눌러서 멈출 수 있어요
    let showing = false;
    function stopShow() { runId++; showing = false; slotEls.forEach((s) => s.classList.remove("now")); }
    async function run(show) {
      const my = ++runId; busy = !show; showing = !!show;
      root.querySelectorAll(".btn.run.ready").forEach((r) => r.classList.remove("ready"));
      if (note && !show) { note.textContent = "새 카드를 누르고 → 바꿀 칸을 눌러요"; note.classList.remove("go"); }
      try {
        let pos = m.start;
        const path = [pos];
        if (map) { map.kobi(pos); map.trail(path); }
        await sleep(300);
        for (let i = 0; i < ps.prog.length; i++) {
          if (my !== runId) return;
          slotEls.forEach((s, j) => s.classList.toggle("now", j === i));
          const s = Logic.step(m, pos, ps.prog[i]);
          if (!s.ok) {
            if (map) map.bump(ps.prog[i]);
            slotEls[i] && slotEls[i].classList.add("err");
            Sound.soft();
            ctx.say(show ? "코비가 " + (i + 1) + "번째 카드에서 부딪혔어요! 틀린 카드를 찾아요." : "앗, " + (i + 1) + "번째 카드에서 부딪혔어요. 그 앞의 카드도 살펴봐요.");
            return;
          }
          Sound.step();
          pos = s.pos; path.push(pos);
          if (map) { map.kobi(pos); map.trail(path); }
          await sleep(STEP_MS);
        }
        if (my !== runId) return;
        if (pos[0] === m.key[0] && pos[1] === m.key[1]) {
          if (show) return;
          if (map) map.happy();
          ctx.solved(1);
          return;
        }
        Sound.soft();
        const nb = lv.bugs || 1, left = ps.prog.filter((d, i) => d !== lv.fix[i]).length;
        ctx.say(show ? "코비가 열쇠에 못 갔어요. 틀린 카드 " + (nb > 1 ? "두 개" : "하나") + "를 찾아 고쳐요."
          : nb > 1 && left === 1 ? "하나 고쳤어요! 틀린 카드가 하나 더 있어요." : "아직 열쇠에 못 갔어요. 다른 카드를 살펴봐요.");
      } finally {
        if (my === runId) { busy = false; showing = false; slotEls.forEach((s) => s.classList.remove("now")); setTimeout(() => slotEls.forEach((s) => s.classList.remove("err")), 1500); }
      }
    }
    render();
    // 처음에 고장 난 명령을 한 번 보여 줘요
    setTimeout(() => { if (!runId) run(true); }, 1600);
    return {
      recv(p) { if (busy) return; ps = p; render(); },
      onAct(a) { if (a.a === "run") run(false); },
      hint() {
        const at = bugAt();
        if (slotEls[at]) { slotEls[at].classList.add("hint"); setTimeout(() => slotEls[at].classList.remove("hint"), 6000); }
        if (palette) palette.querySelectorAll(".card").forEach((c) => { if (c.dataset.card === lv.fix[at]) { c.classList.add("hint"); setTimeout(() => c.classList.remove("hint"), 6000); } });
        ctx.say("힌트! " + (at + 1) + "번째 카드가 이상해요. " + DIRS[lv.fix[at]].name + " 카드로 바꿔 봐요.");
      },
      destroy() { runId = -1; if (f.colDo) Picker.detach(f.colDo); }
    };
  }

  return { order, pixel, loop, bug };
})();
