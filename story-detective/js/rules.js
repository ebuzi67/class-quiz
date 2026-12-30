// 이야기 탐정단: 맞대기 판정과 콕이의 말. 고치면 node tools/story-detective/check_rules.js 로 모든 짝을 다시 봐요.
(function (root) {
  "use strict";
  // 받침이 있으면 앞의 것, 없으면 뒤의 것 (너구리가, 수달이)
  const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
  const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
  const about = (k) => k.about || k.by;

  // 문장(held, 하나나 둘)을 말 k에 붙였을 때. type: fact 맞아요 / found 찾았어요 / half 하나 더 / other 다른 인물 / same 같은 인물의 다른 일 / nobody 인물이 없는 문장 / opinion 생각인 말 / absent 글에 안 나오는 말
  function attach(c, k, held) {
    if (k.kind === "opinion") return { type: "opinion", say: "이 말은 마음속 생각이에요. 맞는지 글로 정할 수 없어요." };
    if (k.evidence.some((e) => e.every((id) => held.includes(id)))) return k.kind === "false" ? { type: "found", say: "찾았어요! 이 말은 글과 달라요. " + k.caught } : { type: "fact", say: "맞아요! 글에도 그렇게 나와요." };
    const one = held.find((id) => k.half && k.half[id]);
    if (one) return { type: "half", keep: one, say: k.half[one] };
    if (k.kind === "absent") return { type: "absent", say: "이 문장에는 그 이야기가 나오지 않아요." };
    const t = c.text.find((x) => x.id === held[held.length - 1]), who = about(k);
    if (!t.who.length) return { type: "nobody", say: `이 문장에는 ${josa(who, "이", "가")} 나오지 않아요.` };
    if (t.who.includes(who)) return { type: "same", say: `${who} 이야기는 맞아요. 그런데 다른 일을 말하고 있어요.` };
    return { type: "other", say: `이 문장은 ${t.who[0]} 이야기예요. ${josa(who, "이", "가")} 나오는 문장을 찾아봐요.` };
  }
  // 도장(opinion 생각이에요, absent 글에 안 나와요)을 말 k에 찍었을 때
  function stamp(c, k, kind) {
    if (kind === k.kind) return kind === "opinion" ? { type: "fact", say: "맞아요! 이 말은 마음속 생각이에요." } : { type: "fact", say: "맞아요! 글에 안 나와서 맞는지 알 수 없어요." };
    if (k.kind === "opinion") return { type: "wrong", say: "이 말은 마음속 생각이에요. 다른 도장을 찍어 봐요." };
    if (k.kind === "absent") return { type: "wrong", say: "이 말은 있었던 일을 말해요. 글에 나오는지 찾아봐요." };
    return kind === "opinion" ? { type: "wrong", say: "이 말은 글에서 확인할 수 있어요. 문장을 찾아봐요." } : { type: "wrong", say: k.kind === "fact" ? "글에 나와요! 다시 찾아봐요." : "글을 보면 알 수 있어요! 다시 찾아봐요." };
  }
  // 물어볼 친구 찾기에서 문장을 눌렀을 때
  function lead(c, l, id) {
    if (l.answer.includes(id)) return { type: "found", say: l.found };
    return { type: "near", say: l.near[id] || "이 문장은 아니에요. 콕이의 물음을 다시 읽어 봐요." };
  }
  const slots = (c) => Math.max(...c.rounds.flatMap((r) => r.claims.flatMap((k) => k.evidence.map((e) => e.length)))); // 한 번에 들 수 있는 문장 수(사건 3만 둘)
  const stamps = (c, r) => { const i = root.CASES.cases.indexOf(c), n = root.CASES.cases.slice(0, i + 1).flatMap((x, j) => (j < i ? x.rounds : x.rounds.slice(0, r + 1))).flatMap((x) => x.claims).map((k) => k.kind); return ["opinion", "absent"].filter((k) => n.includes(k)); }; // 도장은 처음 쓰이는 물음부터 나와요
  root.Rules = { attach, stamp, lead, slots, stamps, josa, same, about };
})(typeof window !== "undefined" ? window : globalThis);
