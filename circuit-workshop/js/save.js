// 반짝반짝 회로 공방: 진행 저장 (이 기기에만, 이름은 저장하지 않아요)
(function () {
  "use strict";
  const KEY = "circuit-workshop.save.v1", { PUZZLES, PLACES } = window.CircuitPuzzles, R = window.CircuitRules, W = window.Words;
  const fresh = () => ({ done: {}, now: {}, promise: { fixed: [], picks: [], days: [] }, intro: false, ending: false, mute: false, teacher: { openAll: false, help: "normal" } });
  const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {}), list = (v) => (Array.isArray(v) ? v : []);
  let data = fresh(), ok = true;
  // 하던 회로가 그 문제에 맞는 모양일 때만 이어서 써요
  function state(q, v) {
    v = obj(v); const T = new Set(R.terminals(q)), s = R.start(q), wires = list(v.wires).filter((w) => Array.isArray(w) && T.has(w[0]) && T.has(w[1]) && w[0] !== w[1]).slice(0, 40).map((w) => (w[2] === "broken" ? [w[0], w[1], "broken"] : [w[0], w[1]]));
    s.wires = wires; Object.keys(s.plus).forEach((k) => { if ([1, 2].includes(obj(v.plus)[k]) && q.parts[k].flip) s.plus[k] = v.plus[k]; }); if (q.tray && !q.goal.test && (v.gap === null || q.tray.includes(v.gap) || v.gap === "chopstick")) s.gap = v.gap; return s;
  }
  // 저장이 깨졌거나 낯선 값이 섞여 있으면 그 부분만 버려요
  function clean(d) {
    const f = fresh(), t = obj(d.teacher), p = obj(d.promise), ids = W.HOME.map((x) => x.id);
    PUZZLES.forEach((q) => { const v = obj(d.done)[q.id], n = obj(d.now)[q.id]; if (typeof v === "string") f.done[q.id] = v.slice(0, 120); if (n && typeof n === "object") f.now[q.id] = state(q, n); });
    f.promise.fixed = ids.filter((x) => list(p.fixed).includes(x)); f.promise.picks = list(p.picks).filter((x, i, a) => ids.includes(x) && a.indexOf(x) === i).slice(0, 3); f.promise.days = list(p.days).filter((x) => Number.isInteger(x) && x >= 0 && x < 15).filter((x, i, a) => a.indexOf(x) === i);
    f.intro = d.intro === true; f.ending = d.ending === true; f.mute = d.mute === true; f.teacher = { openAll: t.openAll === true, help: ["normal", "early", "off"].includes(t.help) ? t.help : "normal" }; return f;
  }
  try { data = clean(obj(JSON.parse(localStorage.getItem(KEY) || "null"))); localStorage.setItem(KEY + ".try", "1"); localStorage.removeItem(KEY + ".try"); } catch (e) { ok = false; }
  function write() { try { localStorage.setItem(KEY, JSON.stringify(data)); ok = true; } catch (e) { ok = false; } } // 저장이 막혀도 놀이는 돼요
  const of = (place) => PUZZLES.filter((q) => q.id.startsWith(place + "-")), count = (place) => of(place).filter((q) => q.id in data.done).length, full = (place) => count(place) === 5;
  window.Save = {
    get data() { return data; }, get ok() { return ok; }, write, of, count, full, isDone: (id) => id in data.done, total: () => PUZZLES.filter((q) => q.id in data.done).length, all: () => PLACES.every((p) => full(p.id)),
    finish(id, text) { if (text || !(id in data.done)) data.done[id] = text || ""; delete data.now[id]; write(); }, // 회로를 고치면 바로, 문장을 만들면 한 번 더
    keep(id, s) { data.now[id] = { wires: s.wires, plus: s.plus, gap: s.gap }; write(); }, drop(id) { if (id in data.now) { delete data.now[id]; write(); } },
    open(place) { const i = PLACES.findIndex((p) => p.id === place); return i === 0 || data.teacher.openAll || count(place) > 0 || full(PLACES[i - 1].id); },
    promiseOpen: () => data.teacher.openAll || PLACES.every((p) => full(p.id)),
    reset() { const { teacher, mute } = data; data = fresh(); data.teacher = teacher; data.mute = mute; write(); }, // 선생님 설정과 소리는 남겨요
  };
})();
