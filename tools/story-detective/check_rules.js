// 문장과 말의 모든 짝, 모든 도장에 콕이의 말이 나오고 판정이 자료와 같은지 확인해요. 사용법: node tools/story-detective/check_rules.js
const fs = require("fs"), path = require("path"), vm = require("vm"), A = path.join(__dirname, "../../story-detective/js/"), box = {}; box.window = box; vm.createContext(box);
["cases.js", "rules.js"].forEach((f) => vm.runInContext(fs.readFileSync(A + f, "utf8"), box));
const { CASES, Rules: R } = box; let good = 0, bad = 0, max = ""; const n = {}, ok = (v, t) => { if (v) good++; else { bad++; console.log("✗", t); } };
const BAN = /범인|거짓말|증언|추론|용의|단서|undefined|null/;
for (const c of CASES.cases) {
  const ids = c.text.map((t) => t.id), sets = ids.map((x) => [x]); if (R.slots(c) === 2) ids.forEach((a) => ids.forEach((b) => a !== b && sets.push([a, b])));
  c.rounds.forEach((r, i) => {
    ok(r.claims.filter((k) => k.kind === "false").length === 1, c.id + " 글과 다른 말은 하나"); const st = R.stamps(c, i);
    ok(st.join() === { tteok: [""], bell: ["opinion", "opinion"], scarf: ["opinion", "opinion,absent"] }[c.id][i], c.id + i + " 도장 " + st);
    for (const k of r.claims) {
      for (const s of sets) { const v = R.attach(c, k, s), hit = k.evidence.some((e) => e.every((x) => s.includes(x))); n[v.type] = (n[v.type] || 0) + 1; if (v.say.length > max.length) max = v.say; ok(v.say.length > 5 && !BAN.test(v.say), k.id + s); ok(hit === ["fact", "found"].includes(v.type), k.id + s + " 판정 " + v.type); ok((v.type === "found") === (hit && k.kind === "false"), k.id + s + " 찾음"); if (s.length === 2) ok(R.attach(c, k, [s[1], s[0]]).type === v.type || !hit, k.id + s + " 차례"); if (v.type === "half") ok(s.includes(v.keep), k.id + " 남길 문장"); }
      for (const t of ["opinion", "absent"]) { const v = R.stamp(c, k, t); ok((v.type === "fact") === (k.kind === t) && !BAN.test(v.say), k.id + t); }
    }
    if (r.lead) for (const id of ids) { const v = R.lead(c, r.lead, id); ok((v.type === "found") === r.lead.answer.includes(id) && v.say.length > 5, c.id + " 물어볼 친구 " + id); }
  });
}
ok(R.josa("너구리", "이", "가") === "너구리가" && R.josa("수달", "이", "가") === "수달이" && R.josa("염소 선생님", "이", "가") === "염소 선생님이", "이/가");
console.log(JSON.stringify(n)); console.log("가장 긴 말", max.length, max); console.log(`확인 ${good}개, 문제 ${bad}개`); process.exit(bad ? 1 : 0);
