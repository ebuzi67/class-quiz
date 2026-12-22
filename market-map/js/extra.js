// 우리 동네 장터 지도: 내 지도 만들기, 장터 수첩, 선생님 메뉴
(function () {
  "use strict";
  const D = window.Data, { PLACES, MENUS, GOODS, DAYS } = D, R = window.Rules, { img, ICON, SYM } = window.Art, S = window.Sound, U = window.UI, { el, btn, $, $$, drag, pop } = U, MAX = 10, LEAST = 5, ASK = 3;
  const KINDS = ["market", "school", "library", "clinic", "postoffice", "firestation", "bridge", "forest", "farm", "orchard", "paddy", "dairy", "henhouse", "greenhouse", "mill"];

  // ── 내 지도 만들기 ──
  const mine = () => ({ n: "내 지도", river: -1, at: Save.data.myMap });
  const DAY = { kind: "picture", map: "blank", sheet: "blank", m: 0 };
  function make() {
    const at = Save.data.myMap, root = el("div", "wrap make-wrap"), b = Stage.board(DAY, mine(), []), tip = el("p", "tip note fit", "", "tip"), tray = el("div", "tray note", "", "tray"), go = btn("sign", "", "친구에게 내기", ask, "go"); let pick = null;
    root.append(U.backBtn(() => App.days()), U.heading("내 지도 만들기"), U.soundBtn(), b, tip, tray, go);
    tray.dataset.grid = "4,8,3,0"; KINDS.forEach((k) => { const s = btn("sticker", `${Stage.pic(k)}<b>${PLACES[k]}</b>`, PLACES[k], () => {}); s.dataset.k = k; drag(s, { pic: "img", tap: () => { const i = at.findIndex((a) => a[0] === k); if (i >= 0) { at.splice(i, 1); S.sfx("drop"); pick = null; keep(); } else { pick = pick === k ? null : k; S.sfx("pick"); draw(); } }, drop: (x, y) => { const c = cellOf(x, y); if (c) put(k, c); } }); tray.appendChild(s); });
    const wipe = btn("sticker wipe", `${ICON.erase}<b>모두 치우기</b>`, "모두 치우기", () => { at.length = 0; pick = null; S.sfx("drop"); keep(); }); tray.appendChild(wipe);
    const cellOf = (x, y) => { const q = b.getBoundingClientRect(); return window.Layout.cellAt([q.left, q.top, q.width, q.height], x, y); };
    b.addEventListener("click", (e) => { S.unlock(); const c = cellOf(e.clientX, e.clientY); if (!c) return; const i = at.findIndex((a) => a[1] === c[0] && a[2] === c[1]); if (pick) { put(pick, c); return; } if (i >= 0) { pick = at[i][0]; at.splice(i, 1); S.sfx("pick"); keep(); } });
    function put(k, c) { const here = at.findIndex((a) => a[1] === c[0] && a[2] === c[1]); if (here >= 0 && at[here][0] !== k) { S.sfx("again"); U.toast("이 칸에는 이미 다른 곳이 있어요."); return; } const old = at.findIndex((a) => a[0] === k); if (old < 0 && at.length >= MAX) { S.sfx("again"); U.toast(`한 지도에 ${MAX}곳까지 놓을 수 있어요.`); return; } if (old >= 0) at.splice(old, 1); at.push([k, c[0], c[1]]); pick = null; S.sfx("drop"); keep(k); }
    function keep(k) { Save.write(); draw(k); }
    function draw(k) {
      $$(".pl", b).forEach((e) => e.remove()); at.forEach(([p, x, y]) => { const e = Stage.put(b, DAY, p, x, y, p === k); if (p !== k) e.classList.remove("born"); }); $$(".sticker[data-k]", tray).forEach((s) => { s.classList.toggle("on", s.dataset.k === pick); s.classList.toggle("used", at.some((a) => a[0] === s.dataset.k)); });
      tip.textContent = pick ? `${R.josa(PLACES[pick], "을", "를")} 놓을 칸을 눌러요.` : at.length < LEAST ? `그림을 끌어다 놓아요. ${LEAST - at.length}곳 더 놓으면 문제를 낼 수 있어요.` : "다 됐으면 태블릿을 친구에게 건네요."; go.innerHTML = `<span>친구에게 내기</span>${ICON.arrow}`; go.classList.toggle("dim", at.length < LEAST); U.fit(tip);
    }
    function ask() { if (at.length < LEAST) { S.sfx("again"); pop(go, "no"); return; } quiz(clues(at)); }
    U.show("make", root, "make"); draw(); make.now = { put, at };
  }
  // 지도에서 세 곳을 숨기고, 남은 곳에서 출발하는 방위 단서를 만들어요
  function clues(at, rnd) {
    const mix = at.slice().map((a) => [(rnd || Math.random)(), a]).sort((a, b) => a[0] - b[0]).map((a) => a[1]), hide = mix.slice(0, ASK), seen = mix.slice(ASK);
    return hide.map(([k, x, y]) => { const f = seen.slice().sort((a, b) => Math.abs(a[1] - x) + Math.abs(a[2] - y) - Math.abs(b[1] - x) - Math.abs(b[2] - y))[Math.min(1, seen.length - 1)], go = [], dx = x - f[1], dy = y - f[2]; if (dy) go.push([dy > 0 ? "s" : "n", Math.abs(dy)]); if (dx) go.push([dx > 0 ? "e" : "w", Math.abs(dx)]); seen.push([k, x, y]); return { at: k, from: f[0], go }; });
  }
  function quiz(list) {
    const box = el("div", "why", `<h2>친구에게 태블릿을 건네요</h2><p>지도에서 ${list.length}곳을 숨겼어요. 단서를 읽고 찾아보라고 해 주세요.</p>`); box.appendChild(btn("sign", `<span>찾아 볼게요</span>${ICON.arrow}`, "찾아 볼게요", () => { shut(); Stage.now = Stage.run({ day: DAY, map: mine(), clues: list, hide: list.map((c) => c.at), last: "내 지도로", end: "친구의 지도를 모두 찾았어요!", back: make, done: make }); })); const shut = U.open(box, "", true);
  }

  // ── 장터 수첩 ──
  function book(back) {
    const root = el("div", "wrap book-wrap"), page = el("section", "page note", "", "page"), got = Save.data.menus, list = DAYS.flatMap((d) => d.menus).filter((m, i, a) => a.indexOf(m) === i), n = list.filter((m) => got[m]).length;
    page.innerHTML = `<ul data-grid="7,4,6,0">${list.map((m) => `<li class="${got[m] ? "ok" : ""}">${img("menus", m)}<b>${got[m] ? MENUS[m].n : "?"}</b><small>${MENUS[m].need.map((g) => GOODS[g].n).join(" + ")}</small></li>`).join("")}</ul>`; root.append(U.backBtn(back || (() => App.days())), U.heading(`장터 수첩 ${n} / ${list.length}`), U.soundBtn(), page); U.show("book", root, "book");
  }

  // ── 선생님 메뉴 ──
  function teacher() {
    const T = Save.data.teacher, box = el("div", "teacher", "<h2>선생님 메뉴</h2>"), row = (t, s, ...a) => { const r = el("div", "t-row", `<div><b>${t}</b><small>${s}</small></div>`), x = el("div", "t-acts"); x.append(...a); r.appendChild(x); box.appendChild(r); return r; };
    const all = btn("noteb", "", "장날 모두 열기", () => { T.openAll = !T.openAll; Save.write(); mark(); App.title(true); }); const money = [3000, 5000, 7000].map((v) => btn("noteb", `<span>${R.won(v)}</span>`, R.won(v), () => { T.budget = v; Save.write(); mark(); })), out = el("small", "t-out", "");
    const test = btn("noteb", "<span>들어 보기</span>", "들어 보기", async () => { out.textContent = "소리를 내는 중이에요."; const good = await S.say("학교에서 동쪽으로 두 칸 가면 목장이 있어요."); out.textContent = good ? "소리가 나왔다면 잘 되는 거예요. 안 들렸다면 태블릿 소리와 한국어 읽기 설정을 확인해 주세요." : "이 태블릿에서는 읽어 주기가 나오지 않아요. 글로 읽으며 할 수 있어요."; });
    let sure = false; const wipe = btn("noteb", "<span>모두 지우기</span>", "모두 지우기", () => { if (!sure) { sure = true; wipe.innerHTML = "<span>정말 지울까요?</span>"; wipe.classList.add("on"); return; } Save.reset(); shut(); App.title(); U.toast("이 태블릿의 진행을 모두 지웠어요."); });
    row("장날 모두 열기", "앞 장날을 하지 않아도 원하는 장날부터 시작해요.", all); row("쓸 수 있는 돈", "적을수록 포기할 것이 많아져요.", ...money); row("읽어 주기 시험", "태블릿에서 한국어 소리가 나오는지 들어 봐요.", test).firstChild.appendChild(out); row("처음부터 다시", "다른 반이 쓰기 전에 이 태블릿의 진행과 내 지도를 지워요.", wipe); if (!Save.ok) box.appendChild(el("p", "warn", "이 브라우저에서는 저장이 막혀 있어요. 창을 닫으면 진행이 사라져요."));
    function mark() { all.innerHTML = `<span>${T.openAll ? "켜짐" : "꺼짐"}</span>`; all.classList.toggle("on", T.openAll); money.forEach((m, i) => m.classList.toggle("on", [3000, 5000, 7000][i] === T.budget)); } mark(); const shut = U.open(box, "wide", true);
  }
  window.Extra = { make, clues, quiz, book, teacher, KINDS };
})();
