// 놀이 검사: JSDOM=<jsdom 폴더> node tools/market-map/play_test.js [너비 높이]
// 가짜 브라우저에서 아이처럼 누르고 끌며 장날 세 번을 끝까지 해 보고, 틀린 답과 돌발 상황도 넣어 봐요.
const boot = require("./harness.js");
const SIZES = process.argv.length > 3 ? [[+process.argv[2], +process.argv[3]]] : [[1280, 800], [1280, 505], [962, 601], [601, 962], [1024, 768]];
let ok = 0, bad = 0; const t = (c, m) => { if (c) ok++; else { bad++; console.log("✗", m); } };

async function play(w, h) {
  const T = await boot(w, h), { W, $, $$, click, byText, settle, dragTo, tapCell, cellAt, mid, ev, errors } = T, D = W.Data, R = W.Rules, at = (m) => `[${w}×${h}] ${m}`;
  const body = () => $(".body").textContent, press = async () => { click("[data-r=go]"); await settle(); };
  const saved = () => JSON.parse(W.localStorage.getItem("market-map.save.v1") || "{}");
  click(byText("장터 가기")); t($$(".day").length === 3 && $$(".day.locked").length === 2, at("처음에는 첫째 장날만 열림"));
  click($$(".day")[1]); t($(".days-wrap"), at("잠긴 장날은 들어가지 않음"));
  for (let d = 0; d < 3; d++) {
    const day = D.DAYS[d], map = R.map(day), drags = d === 1; // 둘째 장날은 모두 끌어서
    if (d === 0) click($$(".day")[0]);
    t($(".map-wrap") && $$(".found li").length === day.clues.length, at(day.n + " 지도 시작"));
    if (day.kind !== "symbol") t(!day.hide.some((p) => $(`.pl[data-p="${p}"]`)), at(day.n + " 숨긴 곳이 처음부터 보이지 않음"));
    for (let i = 0; i < day.clues.length; i++) {
      const c = day.clues[i], g = R.goal(map, c), text = body(); t(text.includes(D.PLACES[c.at]) && !/undefined|NaN/.test(text), at(`${day.n} 단서 ${i + 1}: ${text}`));
      if (i === 0) {
        await press(); t(W.Stage.now.state.state === "seek", at("칸을 안 고르면 깃발이 안 꽂힘"));
        const wrong = [[g[0] ? g[0] - 1 : 1, g[1]], [g[0], g[1] ? g[1] - 1 : 1], [g[0] < 6 ? g[0] + 1 : 0, g[1]]];
        for (let k = 0; k < 3; k++) { tapCell(...wrong[k]); await press(); const s = W.Stage.now.state; t(s.miss === k + 1 && s.i === 0 && $(".ring") && !!$(".big-rose") === k >= 1 && !!$(".step") === k >= 2, at(`${day.n} 틀림 ${k + 1}번 도움`)); t(!/undefined|NaN/.test(body()) && body().includes("여기는"), at("틀린 까닭: " + body())); day.clues.forEach((o) => { const q = R.goal(map, o); if (day.kind !== "symbol" && q[0] === wrong[k][0] && q[1] === wrong[k][1]) t(!body().split("여기는")[1].split(".")[0].includes(D.PLACES[o.at]), at("아직 안 찾은 곳 이름을 말해 버림")); }); }
        const last = $$(".step").pop(); t(last, at("발자국이 있음"));
      }
      if (drags) { const go = $("[data-r=go]"), [a, b] = mid(go), [x, y] = cellAt(...g); ev(go, "pointerdown", a, b); ev(go, "pointermove", (a + x) / 2, (b + y) / 2); ev(go, "pointermove", x, y); ev(go, "pointerup", x, y); click(go); const s = W.Stage.now.state; t(s.sel && s.sel[0] === g[0] && s.sel[1] === g[1] && s.state === "seek", at(`${day.n} 깃발 끌기 ${i + 1}`)); } else tapCell(...g);
      await press(); t(W.Stage.now.state.state === "found" && saved().found[d] === i + 1, at(`${day.n} ${i + 1}번째 찾음과 저장`)); t(!$(".ring") && !$(".step") && !$(".big-rose"), at("도움 표시 치워짐"));
      if (i === 1) { click("[data-r=back]"); click($$(".day")[d]); click(byText("이어서 찾기")); t(W.Stage.now.state.i === 2, at(day.n + " 나갔다 오면 이어서")); continue; }
      await press();
    }
    // 장보기: 돈이 모자랄 때, 만들 것이 없을 때, 맞게
    t($(".buy-wrap"), at(day.n + " 장보기로")); const all = day.clues.flatMap((c) => c.sell), left = () => $(".money b").textContent, buy = (g) => { const c = $(`.good[data-g=${g}]`); if (drags) dragTo(c, ...mid($("[data-r=purse]"))); else click(c); };
    await press(); t($(".buy-wrap") && !$(".veil"), at("아무것도 안 사면 못 넘어감")); $$(".toast").forEach((e) => e.remove());
    let sum = 0, over = false; for (const g of all) { const p = D.GOODS[g].p, can = sum + p <= 5000; buy(g); if (can) sum += p; else { over = true; t($(".toast") && $(".toast").textContent.includes("모자라"), at("돈 모자람 알림")); } t(W.Market.run.bought.includes(g) === can && left() === R.won(5000 - sum), at(`${day.n} ${g} 사기, 남은 돈 ${left()}`)); }
    t(over, at(day.n + " 모두 살 수는 없음")); for (const g of W.Market.run.bought.slice()) { const b = $(`.bag li[data-g=${g}]`); if (drags) dragTo(b, 5, h - 5); else click(b); } t(!W.Market.run.bought.length && left() === "5,000원", at("가방에서 모두 내려놓기"));
    // 가장 많은 손님이 기뻐할 고르기를 찾아요
    let top = null; for (let m = 1; m < 1 << all.length; m++) { const set = all.filter((_, i) => m >> i & 1); if (R.cost(set) > 5000) continue; day.trade.forEach((tr) => { const list = R.canMake(day.menus, [...set, tr.give]), [f, s] = R.best(list, day.guests.map((g) => g[1])); if (!top || f > top.f) top = { f, set, tr, list }; }); }
    top.set.forEach(buy); t($$(".menus li.ok").length === R.canMake(day.menus, top.set).length, at("되는 차림이 환해짐")); await press(); t($$(".why-row button").length === 3, at("까닭 고르기 세 가지")); click($$(".why-row button")[d]);
    // 바꾸기: 틀린 짝 두 번, 맞는 짝
    t($(".trade-wrap"), at("이웃 마을로")); const wrongGood = day.extra.find((g) => g !== top.tr.want), town = () => $(`.town[data-k=${top.tr.town}]`);
    click(town()); t(body().includes("부족한 것은 무엇일까요"), at("마을 소개: " + body())); for (let k = 0; k < 2; k++) { click(`.extra[data-g=${wrongGood}]`); t(body().includes("지금 필요하지 않아요"), at("안 맞는 물건: " + body())); } t(body().includes(top.tr.why), at("두 번째에는 까닭을 알려 줌")); t($(".extras").classList.contains("press-me") && !$(".region").classList.contains("press-me") && $$(".steps .now").length === 1, at("지금 누를 곳 하나만 밝게"));
    if (drags) dragTo($(`.extra[data-g=${top.tr.want}]`), ...mid(town())); else click(`.extra[data-g=${top.tr.want}]`); t(body().includes("꼭 필요해요") && !/undefined|NaN/.test(body()), at("맞는 물건: " + body())); click(byText("수레 보내기")); await settle(); t(W.Market.run.trade.got === top.tr.give, at("바꿔 옴")); click(byText("가게 열기"));
    // 가게: 원하는 맛 차례로
    let happy = 0; for (let i = 0; i < 5; i++) { const want = day.guests[i][1], leftNow = W.Market.serve.now.left, later = day.guests.slice(i + 1).map((g) => g[1]); t(body().includes(D.TASTES[want]), at("손님 말: " + body()));
      const opts = top.list.filter((m) => leftNow[m]).map((m) => { const st = { ...leftNow }; st[m]--; const rest = (function rec(k) { if (k === later.length) return 0; let b = rec(k + 1); top.list.forEach((x) => { if (st[x]) { st[x]--; b = Math.max(b, (R.react(later[k], x) === 2) + rec(k + 1)); st[x]++; } }); return b; })(0); return [m, (R.react(want, m) === 2) + rest]; }).sort((a, b) => b[1] - a[1]);
      if (!opts.length) { click(byText("다 팔렸다고")); } else { const e = $(`.dish[data-m=${opts[0][0]}]`); if (R.react(want, opts[0][0]) === 2) happy++; if (drags) dragTo(e, ...mid($("[data-r=guest]"))); else click(e); click(e); } await settle(); }
    t(happy === top.f, at(`${day.n} 기뻐한 손님 ${happy}/${top.f}`)); t($(".story-wrap") && $$(".guests li").length === 5 && !/undefined|NaN/.test($(".story-wrap").textContent), at("이야기: " + $(".story-wrap").textContent.slice(0, 200))); t(saved().tries[d].length === 1, at("장날 저장"));
    // 다르게 골라 보고 나란히 보기
    if (d === 0) { click(byText("다르게 골라 보기")); const alt = all.find((g) => R.canMake(day.menus, [g, day.trade[0].give]).length); click(`.good[data-g=${alt}]`); await press(); if ($(".veil")) { click(".x"); t(!$(".veil"), at("까닭 창 닫기")); await press(); click($$(".why-row button")[0]); click(`.town[data-k=${day.trade[0].town}]`); click(`.extra[data-g=${day.trade[0].want}]`); click(byText("수레 보내기")); await settle(); click(byText("가게 열기")); for (let i = 0; i < 5; i++) { const b = $$(".dish").find((x) => !x.disabled); click(b || byText("다 팔렸다고")); await settle(); } click(byText("나란히 보기")); t($$(".cols article").length === 2 && !/undefined|NaN/.test($(".compare").textContent), at("나란히 보기")); click("[data-r=back]"); } else t(false, at("두 번째 고르기에서 막힘")); }
    if (d < 2) click($("[data-r=b3]"));
  }
  click("[data-r=b3]"); t($$(".day.done").length === 3, at("장날 세 번 모두 도장"));
  click($$(".day")[0]); t($(".veil"), at("끝낸 장날은 다시 할 곳을 물음")); t(!/undefined/.test($(".veil").textContent), at($(".veil").textContent)); click($$(".veil button")[0]); t($(".map-wrap") || $(".buy-wrap") || $(".story-wrap"), at("다시 하기 첫 단추")); W.App.days();
  // 수첩
  click(byText("장터 수첩")); t($$(".page li").length === 20 && $$(".page li.ok").length === Object.keys(saved().menus).length, at("수첩 " + $$(".page li.ok").length)); click("[data-r=back]");
  // 내 지도: 누르기와 끌기로 놓고 친구가 찾기
  click(byText("내 지도 만들기")); await press(); t($(".make-wrap") && !$(".veil"), at("다섯 곳보다 적으면 못 냄"));
  const spots = [["school", 1, 1], ["market", 3, 3], ["farm", 5, 4], ["mill", 4, 1], ["library", 6, 5], ["forest", 0, 5]], st = (k) => $(`.sticker[data-k=${k}]`), brd = (c) => { const [x, y] = cellAt(...c); $(".board").dispatchEvent(new W.MouseEvent("click", { bubbles: true, clientX: x, clientY: y })); };
  spots.forEach(([k, x, y], i) => { if (i % 2) dragTo(st(k), ...cellAt(x, y)); else { click(st(k)); brd([x, y]); } t($(`.board .pl[data-p=${k}]`), at("내 지도에 놓기 " + k)); });
  dragTo(st("dairy"), ...cellAt(1, 1)); t(saved().myMap.length === 6, at("찬 칸에는 안 놓임")); dragTo(st("dairy"), 3, 3); t(saved().myMap.length === 6, at("지도 밖에 놓으면 그대로"));
  brd([5, 4]); t(saved().myMap.length === 5, at("놓은 것 집기")); brd([5, 2]); t(saved().myMap.length === 6, at("다른 칸에 옮기기")); await press(); click(byText("찾아볼게요"));
  for (let i = 0; i < 3; i++) { const names = Object.entries(D.PLACES); const hit = saved().myMap.find(([k]) => body().includes(R.josa(D.PLACES[k], "이", "가") + " 있어요")); t(hit, at("친구 단서: " + body())); if (!hit) break; tapCell(hit[1], hit[2]); await press(); t(W.Stage.now.state.state === "found", at("친구가 찾음 " + (i + 1))); await press(); } t($(".make-wrap"), at("다 찾으면 내 지도로"));
  // 돌리기: 지도, 장보기, 가게에서 화면이 바뀌어도 이어짐
  W.Stage.start(0, true); tapCell(2, 5); await T.resize(h, w); t(W.Stage.now.state.sel[1] === 5 && $(".board").style.width === W.Layout.map(h, w).map[2] + "px", at("지도에서 돌리기")); await press(); t(W.Stage.now.state.state === "found", at("돌린 뒤 찾기"));
  W.Market.buy(0); click(".good"); await T.resize(w, h); t(W.Market.run.bought.length === 1 && $(".good.on"), at("장보기에서 돌리기"));
  // 처음부터 다시: 그만두기는 그대로, 처음부터 하기는 아이의 기록만 지움
  W.localStorage.setItem("other-app", "그대로"); W.Save.data.teacher.budget = 7000; W.Save.data.mute = true; W.Save.write(); W.App.days(); const kept = JSON.stringify(saved());
  for (const no of ["그만두기", "x", "veil"]) { click("[data-r=redo]"); t(/모두 지워져요/.test($(".veil").textContent), at("지우기 전에 물음")); click(no === "x" ? ".veil .x" : no === "veil" ? ".veil" : byText(no)); t(!$(".veil") && JSON.stringify(saved()) === kept && $$(".day.done").length === 3, at("그만두면 그대로 " + no)); }
  click("[data-r=redo]"); click(byText("처음부터 하기")); const now = saved(); t(!$(".veil") && $$(".day.done").length === 0 && $$(".day.locked").length === 2, at("처음 상태의 장날 고르기")); t(!Object.keys(now.found).length && !Object.keys(now.tries).length && !Object.keys(now.menus).length && !now.myMap.length, at("기록이 모두 지워짐")); t(now.teacher.budget === 7000 && now.mute && W.localStorage.getItem("other-app") === "그대로", at("선생님 설정과 다른 앱은 그대로"));
  click("[data-r=redo]"); t(!$(".veil") && /지울 것이 없어요/.test($(".toast").textContent), at("지울 것이 없으면 묻지 않음")); const re = await boot(w, h, now); re.W.App.days(); t(re.$$(".day.done").length === 0 && re.$$(".day.locked").length === 2 && re.W.Save.budget() === 7000, at("새로 열어도 처음 상태")); Object.assign(W.Save.data, JSON.parse(kept)); W.Save.data.mute = false; W.Save.write();
  // 선생님 메뉴: 돈 바꾸기, 모두 지우기
  W.App.title(); for (let i = 0; i < 5; i++) click(".name"); t($(".teacher"), at("제목 다섯 번에 선생님 메뉴")); click(byText("3,000원")); t(saved().teacher.budget === 3000, at("돈 3,000원")); click(byText("모두 지우기")); t(Object.keys(saved().tries).length === 3, at("한 번 눌러서는 안 지워짐")); click(byText("정말 지울까요")); t(!Object.keys(saved().tries).length && !saved().myMap.length && saved().teacher.budget === 3000, at("모두 지우기"));
  for (const v of [3000, 7000]) for (let d = 0; d < 3; d++) { W.Save.data.teacher.budget = v; W.Market.buy(d); const day = D.DAYS[d], all = day.clues.flatMap((c) => c.sell); t($(".money b").textContent === R.won(v), at("쓸 돈 " + v)); let best = 0; for (let m = 1; m < 1 << all.length; m++) { const s = all.filter((_, i) => m >> i & 1); if (R.cost(s) <= v) day.trade.forEach((tr) => { best = Math.max(best, R.best(R.canMake(day.menus, [...s, tr.give]), day.guests.map((g) => g[1]))[0]); }); } t(best >= 3 && R.cost(all) > v || v === 7000, at(`${v}원으로도 할 만함 ${best}`)); }
  // 아주 빠르게 두 번 누르기, 가는 도중에 나가기
  W.UI.fast = false; W.Stage.start(0, true); tapCell(2, 5); click("[data-r=go]"); click("[data-r=go]"); click("[data-r=back]"); await T.nap(400); t($(".days-wrap"), at("걷는 도중 나가기")); W.UI.fast = true;
  t(!errors.length, at("오류 " + errors.slice(0, 3).join(" / ")));
}

async function saves() {
  const full = { found: { 0: 4, 1: 2 }, tries: { 0: [{ bought: ["milk", "rice"], why: "price", trade: { town: "solsup", sent: "carrot", got: "honey" }, menus: ["milkporridge", "ricecake"], serves: ["milkporridge", "ricecake", null, "ricecake", null], budget: 5000 }] }, menus: { ricecake: 1 }, myMap: [["school", 1, 1]], mute: true };
  let T = await boot(1280, 800, full); T.W.App.days(); t(T.$$(".day.done").length === 1 && T.$$(".day.locked").length === 1, "저장한 진행이 그대로 열림"); T.click(T.$$(".day")[1]); t(/4곳 가운데 2곳/.test(T.$(".veil").textContent), "하던 장날은 이어서 할지 물음"); T.click(T.byText("이어서 찾기")); t(T.W.Stage.now.state.i === 2, "둘째 장날 세 번째 단서부터"); T.W.App.days(); T.click(T.$$(".day")[1]); T.click(T.byText("지도부터 다시")); t(T.W.Stage.now.state.i === 0 && !T.W.Save.found(1) && T.W.Save.done(0), "하던 장날만 첫 단서부터"); T.W.Market.story(0); t(!T.errors.length, "저장한 이야기 열기 " + T.errors[0]);
  for (const junk of ["{", "null", "5", "[]", { found: null, tries: 7, menus: "x", myMap: "y", teacher: 3 }, { found: { 0: 99, 1: -4, 2: "a" }, tries: { 0: [null, { bought: ["gold"] }] }, myMap: [["castle", 1, 1], ["school", 9, 9], ["school", 1, 1], ["farm", 1, 1]], teacher: { budget: -5 } }]) {
    T = await boot(1280, 800, junk); const { W, $$, click } = T; W.App.days(); click($$(".day")[0]); W.Extra.make(); W.Extra.book(); W.App.title(); W.Extra.teacher(); t(!T.errors.length && W.Save.budget() === 5000 && W.Save.data.myMap.length <= 1, "깨진 저장 " + JSON.stringify(junk) + " " + T.errors.slice(0, 1)); }
}
(async () => { await Promise.all([...SIZES.map(([w, h]) => play(w, h).catch((e) => t(false, `[${w}×${h}] 멈춤 ${e.stack.split("\n").slice(0, 6).join("\n")}`))), saves().catch((e) => t(false, "저장 검사 멈춤 " + e.stack))]); console.log(`확인 ${ok}개, 문제 ${bad}개`); process.exit(bad ? 1 : 0); })();
