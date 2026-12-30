// 모든 화면, 모든 크기에서 글자가 자리에 들어가는지, 누르는 것끼리 겹치지 않는지, 손가락으로 누를 만큼 큰지 재요. 사용법: JSDOM=<jsdom 폴더> node tools/story-detective/layout_test.js [너비x높이 ...]
const boot = require("./harness.js"); let good = 0, bad = 0, least = 1e9, leastAt = "", small = 1e9, smallAt = ""; const ok = (v, t) => { if (v) good++; else { bad++; if (bad < 60) console.log("✗", t); } };
const over = (a, b) => Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]) > 2 && Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]) > 2;
function look(T, name, w, h) {
  const at = `${w}x${h} ${name}`; T.$$("[data-tight]").forEach((e) => ok(false, `${at} 글자가 넘침: ${e.dataset.tight === "1" ? e.dataset.text : e.dataset.tight}`));
  const abs = (e) => { let x = 0, y = 0, n = e; while (n && n.box) { x += n.box[0]; y += n.box[1]; n = n.parentElement; while (n && !n.box && n.id !== "app" && n.id !== "layer") n = n.parentElement; } return [x, y, e.box[2], e.box[3]]; };
  const top = T.$(".veil") || T.$("#app"), bs = [...top.querySelectorAll("button")].map((e) => [e, abs(e)]);
  bs.forEach(([e, q], i) => { const n = e.getAttribute("aria-label"); ok(q[0] >= -1 && q[1] >= -1 && q[0] + q[2] <= w + 1 && q[1] + q[3] <= h + 1, `${at} 화면 밖: ${n} ${q}`); if (!e.classList.contains("name")) { const m = Math.min(q[2], q[3]); if (m < least) { least = m; leastAt = at + " " + n; } ok(m >= 44, `${at} 누르는 자리가 작음 ${m}: ${n}`); } bs.slice(i + 1).forEach(([f, r]) => { if (!e.contains(f) && !f.contains(e) && !(f.closest(".know") === e.closest(".know") && e.closest(".know"))) ok(!over(q, r), `${at} 겹침: ${n} / ${f.getAttribute("aria-label")}`); }); });
  [...top.querySelectorAll(".bubble .t, .slip .t, .msg .in, .cloud .in, .know .in")].forEach((e) => { const v = parseFloat(e.style.fontSize); if (v < small) { small = v; smallAt = at + " " + e.textContent; } });
  ok(!/undefined|NaN|\[object/.test(top.textContent), at + " 이상한 글");
}
(async () => {
  const sizes = process.argv.slice(2).length ? process.argv.slice(2).map((s) => s.split("x").map(Number)) : null; let list = sizes;
  if (!list) { const T = await boot(1280, 800, {}); list = T.W.Layout.SCREENS; T.close(); }
  for (const [w, h] of list) {
    const all = { intro: true, guide: true, teacher: { openAll: true, help: "normal" } }, T = await boot(w, h, { save: { ...all, intro: false } }), W = T.W, see = (n) => look(T, n, w, h), shut = () => { if (W.UI.sheet) W.UI.sheet.close(true); };
    see("시작"); T.click(T.by("책 펼치기")); see("서가 첫 안내"); shut(); W.Save.data.intro = true; W.UI.redraw(); see("서가"); W.Screens.again(); see("다시 묻기"); shut();
    for (let i = 0; i < 3; i++) {
      const c = W.CASES.cases[i]; W.Screens.shelf(); T.click(T.$$(".volume")[i]); see(c.id + " 첫 장"); shut(); W.Case.start(i, true); T.click(T.by("하는 방법")); see(c.id + " 하는 방법"); shut(); T.click(T.by("이 책 처음부터")); see(c.id + " 처음부터"); shut();
      c.rounds.forEach((r, ri) => {
        const P = W.Case.P; if (P.s.step === "lead") { for (const t of c.text) { T.click(T.by(t.p + "문단")); if (!r.lead.answer.includes(t.id)) { T.click(T.by(t.s)); see(c.id + " 물어볼 친구 " + t.id); } } T.click(T.by("도움")); see("도움1"); T.click(T.by("도움")); see("도움2"); const a = c.text.find((t) => t.id === r.lead.answer[0]); T.click(T.by(a.p + "문단")); T.click(T.by(a.s)); see(c.id + " 물어볼 친구 찾음"); T.click(T.by("다음")); }
        for (let p = 1; p <= 3; p++) { T.click(T.by(p + "문단")); T.click(T.by("낱말")); see(c.id + " 낱말 " + p); shut(); for (const n of P.people) { T.click(T.by(n)); see(`${c.id} ${ri} ${p}문단 ${n}`); } }
        for (let n = 0; n < 3; n++) { T.click(T.by("도움")); see(`${c.id} ${ri} 도움 ${n + 1}`); }
        const longest = [...c.text].sort((a, b) => b.s.length - a.s.length).slice(0, P.slots); P.held = longest.map((t) => t.id); W.UI.redraw(); see(c.id + " 긴 문장 들기"); P.held = [];
        for (const k of r.claims) for (const t of c.text) { const v = W.Rules.attach(c, k, [t.id]); const e = W.Type.fit(v.say, W.Case.L.msg[2] - 28, W.Case.L.msg[3] - 12, { max: W.Case.L.fs, lh: 1.35, min: 14 }); ok(e.ok && e.size >= 15, `${w}x${h} 콕이의 말이 큼: ${v.say} ${e.size}`); }
        for (const k of r.claims) { P.who = k.by; W.UI.redraw(); if (k.kind === "opinion" || k.kind === "absent") { P.seal = k.kind; } else P.held = [...k.evidence[0]]; P.put(k.id); W.UI.redraw(); see(`${c.id} ${k.id} 붙임`); }
        W.Case.caught(P.bad); see(c.id + " 바뀐 말"); shut(); T.click(T.by("새로 알게 된 말")); see(c.id + " 쪽지"); shut(); T.click(T.by("다음"));
      });
      c.ending.blanks.forEach((b, n) => { see(`${c.id} 마지막 장 ${n}`); b.wrong.forEach((x) => { T.click(T.by(x[0])); see(`${c.id} 틀린 카드 ${x[0]}`); }); T.click(T.by(b.answer)); }); see(c.id + " 되살아남"); W.Save.data.marks = []; W.UI.redraw(); see(c.id + " 책갈피 없이");
    }
    W.Screens.shelf(); see("서가 모두"); W.Teacher.open(); see("선생님"); for (let i = 0; i < 3; i++) { const n = W.CASES.cases[i].rounds.length + 1; for (let p = 0; p < n; p++) { W.Teacher.answers(i, p); see(`답 ${i} ${p}`); } W.Teacher.guide(i); see("길잡이 " + i); W.Teacher.talk(i); see("이야기 " + i); }
    ok(!T.errors.length, `${w}x${h} 오류 ${T.errors[0]}`); T.close();
  }
  console.log(`가장 작은 누르는 자리 ${least} (${leastAt})`); console.log(`가장 작은 글자 ${small} (${smallAt})`); console.log(`확인 ${good}개, 문제 ${bad}개`); process.exit(bad ? 1 : 0);
})();
