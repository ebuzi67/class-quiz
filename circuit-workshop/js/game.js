// 반짝반짝 회로 공방: 회로 하나를 고치는 놀이 상태. 화면이 없어도 돌아가요(검사 play_test.js).
// 단계(phase): fix 고치기 → test 켜고 끄기·물건 나누기·크레인 → why 길 따라가기·한 문장 → done 끝
(function (root) {
  "use strict";
  const R = root.CircuitRules || require("./rules.js"), D = root.CircuitPuzzles || require("./puzzles.js");
  const kinds = (q) => Object.values(q.parts).map((p) => p.kind), has = (q, k) => kinds(q).includes(k), partOf = (q, k) => Object.keys(q.parts).find((x) => q.parts[x].kind === k), loadOf = (q) => Object.keys(q.parts).find((k) => /bulb|Bulb|motor|magnet/.test(q.parts[k].kind)), isCell = (q, k) => /cell|Cell/.test(q.parts[k].kind);
  // 자유 회로판에서 쓰는 문제 모양. load: bulb motor magnet, cells 1 2, sw 스위치
  const free = (load, cells, sw) => ({ id: "free", free: true, scene: "자유 회로판", parts: { [load === "bulb" ? "L" : load === "motor" ? "M" : "E"]: { kind: load, at: "top", ...(load === "magnet" ? { front: "left", top: 1 } : {}) }, ...(cells === 2 ? { B: { kind: "cell", at: "botL", plus: 1, flip: true }, C: { kind: "cell", at: "botR", plus: 1, flip: true } } : { B: { kind: "cell", at: "bot", plus: 2, flip: true } }), ...(sw ? { S: { kind: "switch", at: "right" } } : {}) }, wires: [], goal: { level: 1 }, why: "trace" });

  function make(q, saved, far) {
    const G = { q, s: saved || R.start(q), phase: "fix", tries: 0, help: 0, sawOn: false, dead: false, sorted: {}, asking: null, trace: null, moved: !!saved };
    G.look = () => R.look(q, G.s); G.judge = () => (q.free ? null : R.judge(q, G.s)); G.lit = () => G.look().level;
    G.far = far || null; G.next = () => R.next(q, G.s, G.far);
    // 회로가 바뀔 때마다: 이어지는 순간 바로 다시 살펴봐요
    function changed(joined) { G.help = 0; G.moved = true; G.sawOn = false; if (joined) G.tries++; if (q.free) return; settle(); if (G.judge().ok) G.tries = 0; }
    function settle() { // 다 고쳤는지 보고 다음 단계로
      if (q.free || (G.phase !== "fix" && G.phase !== "test")) return; const ok = G.judge().ok; if (!ok) { G.phase = "fix"; return; }
      if (q.crane) G.phase = "test"; else if (q.goal.control) G.phase = "test"; else if (q.goal.test) G.phase = "test"; else G.phase = "why"; if (G.phase === "test" && q.goal.control && G.s.closed && G.lit()) G.sawOn = true;
    }
    const can = () => q.free || G.phase === "fix" || G.phase === "test";
    G.connect = (a, b) => { if (!can() || a === b) return false; G.dead = !R.live(a) || !R.live(b); G.s = R.connect(G.s, a, b); changed(true); return true; };
    G.cut = (a, b) => { if (!can()) return; G.dead = false; G.s = R.cut(G.s, a, b); changed(); };
    G.turn = (k) => { if (!can() || !(q.parts[k].flip)) return; G.dead = false; G.s = R.turn(G.s, k); changed(); };
    // 이음 자리에 물건 끼우기. 보건소는 회로가 다 이어진 다음에 물건을 나눠 담아요
    G.put = (thing) => { if (!can() || !has(q, "gap")) return; G.dead = false; if (q.goal.test) { G.s = R.put(G.s, thing); G.help = 0; if (G.phase === "test" && thing && !(thing in G.sorted)) G.asking = thing; else G.asking = null; } else { G.s = R.put(G.s, thing); changed(true); } };
    G.sort = (yes) => { const t = G.asking; if (!t) return null; if (D.THINGS[t][1] !== yes) return false; G.sorted[t] = yes; G.asking = null; if (Object.keys(G.sorted).length === q.tray.length) { G.s = R.put(G.s, "clip"); G.phase = "why"; } return true; };
    // 스위치: 다 이은 뒤 한 번 닫고 한 번 열어 봐야 끝나요
    G.toggle = () => { if (!has(q, "switch") || (!can())) return; G.s = { ...G.s, closed: !G.s.closed }; if (q.free || G.phase !== "test" || q.crane) return; const on = G.lit() > 0; if (G.s.closed && on) G.sawOn = true; else if (!G.s.closed && !on && G.sawOn) { G.phase = "why"; G.s = { ...G.s, closed: true }; } };
    G.craned = () => { if (G.phase === "test" && q.crane) { G.phase = "why"; G.s = { ...G.s, closed: true }; } };
    G.reset = () => { G.s = R.start(q); G.phase = "fix"; G.tries = 0; G.help = 0; G.sawOn = false; G.dead = false; G.sorted = {}; G.asking = null; G.trace = null; G.moved = false; };
    // 지금 모습의 까닭(words.js의 WHY 이름). 아무것도 안 했으면 null
    G.why = () => {
      if (q.free) { const l = G.look(); return l.hot ? "hot" : l.level ? null : G.s.wires.length ? (l.same ? "bypassed" : l.linked ? "facing" : "open") : null; }
      if (!G.moved) { const l = G.look(); return l.hot ? "hot" : l.level ? G.judge().why : null; } if (G.dead) return "dead"; const j = G.judge(); if (j.ok) return "ok"; if (j.why === "hot") return "hot";
      if (j.why === "open" && has(q, "gap") && !q.goal.test && G.s.gap && !R.judge(q, G.s).ok && ["ok", "hot", "switchSkipped", "weak"].includes(R.judge(q, R.put(G.s, "clip")).why)) return "blocked";
      if (["weak", "strong", "pole"].includes(j.why) && !G.lit()) return "closeIt"; return j.why;
    };
    // ── 전기가 지나가는 길 ── 전지의 +극에서 나와 기구를 지나 –극으로 돌아오는 한 바퀴. [{ part, from, to } 또는 { wire, from, to }]
    G.loop = () => loop(q, G.s);
    // ── 길 따라가기 ── 어느 쪽으로 돌아도 맞아요
    G.startTrace = () => { const L = G.loop().filter((e) => e.part).map((e) => e.part); G.trace = { ring: L, at: -1, dir: 0, seen: [], end: false }; };
    G.step = (k) => {
      const t = G.trace; if (!t || t.end) return null; const n = t.ring.length; if (t.at < 0) { if (!isCell(q, k) || !t.ring.includes(k)) return false; t.at = t.ring.indexOf(k); t.seen = [k]; return true; }
      const ways = t.dir ? [t.dir] : [1, -1]; for (const d of ways) if (t.ring[(t.at + d + n) % n] === k) { t.at = (t.at + d + n) % n; if (n > 2) t.dir = d; if (k === t.seen[0] && t.seen.length === n) { t.end = true; } else t.seen.push(k); return true; } return false;
    };
    G.traceNext = () => { const t = G.trace, n = t.ring.length; return t.at < 0 ? t.ring.find((k) => isCell(q, k)) : t.ring[(t.at + (t.dir || 1) + n) % n]; };
    G.finish = () => { G.phase = "done"; };
    settle(); if (!G.moved) G.phase = "fix"; return G;
  }
  function loop(q, s) {
    const k = loadOf(q), l = R.look(q, s); if (!l.level) return []; const hi = k + (l.dir > 0 ? ".1" : ".2"), lo = k + (l.dir > 0 ? ".2" : ".1"), edges = {}; const add = (a, b, e) => { (edges[a] = edges[a] || []).push({ ...e, from: a, to: b }); };
    s.wires.forEach((w) => { if (w[2] !== "broken" && R.live(w[0]) && R.live(w[1])) { add(w[0], w[1], { wire: w }); add(w[1], w[0], { wire: w }); } });
    Object.entries(q.parts).forEach(([n, p]) => { if ((p.kind === "switch" && s.closed) || (p.kind === "gap" && s.gap && D.THINGS[s.gap][1])) { add(n + ".1", n + ".2", { part: n }); add(n + ".2", n + ".1", { part: n }); } if (s.plus[n]) add(n + "." + (3 - s.plus[n]), n + "." + s.plus[n], { part: n }); });
    // 짧은 길부터 찾아봐요. 전지는 언제나 –극에서 +극으로만 지나가요
    const want = l.level, queue = [[lo, [], new Set([lo]), 0]]; let guard = 0; while (queue.length && guard++ < 20000) { const [at, path, seen, up] = queue.shift(); if (at === hi && up === want) { const all = [{ part: k, from: hi, to: lo }, ...path], i = all.findIndex((e) => e.part && isCell(q, e.part)); return [...all.slice(i), ...all.slice(0, i)]; } for (const e of edges[at] || []) if (!seen.has(e.to)) queue.push([e.to, [...path, e], new Set(seen).add(e.to), up + (e.part && isCell(q, e.part) ? 1 : 0)]); }
    return [];
  }
  // 도움 1번: 전지에서부터 이어져 있는 전선들. 스위치는 닫혔다고 보고, 기구도 지나가요
  function reach(q, s) {
    const good = s.wires.filter((w) => w[2] !== "broken" && R.live(w[0]) && R.live(w[1])), seen = new Set(Object.keys(s.plus).flatMap((k) => [k + ".1", k + ".2"])), out = new Set(); let more = true;
    while (more) { more = false; good.forEach((w) => { if (!out.has(w) && (seen.has(w[0]) || seen.has(w[1]))) { out.add(w); seen.add(w[0]); seen.add(w[1]); more = true; } }); Object.entries(q.parts).forEach(([n, p]) => { if (p.kind === "gap" && !(s.gap && D.THINGS[s.gap][1])) return; const a = seen.has(n + ".1"), b = seen.has(n + ".2"); if (a !== b) { seen.add(n + ".1"); seen.add(n + ".2"); more = true; } }); }
    return [...out];
  }
  // 한 문장: 고른 낱말이 맞는지
  const sayOk = (say, picks) => picks.length === say.a.length && picks.every((p, i) => say.a[i].includes(p)) && (!say.diff || new Set(picks).size === picks.length);
  const api = { make, loop, reach, free, sayOk, has, partOf, loadOf, isCell }; root.Game = api; if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
