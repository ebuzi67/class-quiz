// 햇살 유리창 공방: 진행 저장 (이 기기에만, 이름은 저장하지 않아요)
(function () {
  "use strict";
  const KEY = "sun-window.save.v1", { PUZZLES, PLACES } = window.SunPuzzles;
  const fresh = () => ({ done: {}, pattern: null, intro: false, mute: false, music: false, teacher: { openAll: false, recall: "star", sketch: false } });
  const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
  let data = fresh(), ok = true;
  // 저장이 깨졌거나 낯선 값이 섞여 있으면 그 부분만 버려요
  function clean(d) {
    const f = fresh(), t = obj(d.teacher), p = obj(d.pattern);
    PUZZLES.forEach((q) => { const v = obj(d.done)[q.id]; if (typeof v === "string") f.done[q.id] = v.slice(0, 120); });
    if (["leaf", "rose", "tulip", "bell"].includes(p.tile) && ["S", "LR", "R90"].includes(p.rule)) f.pattern = { tile: p.tile, rule: p.rule };
    f.intro = d.intro === true; f.mute = d.mute === true; f.music = d.music === true;
    f.teacher = { openAll: t.openAll === true, recall: ["star", "all", "off"].includes(t.recall) ? t.recall : "star", sketch: t.sketch === true }; return f;
  }
  try { data = clean(obj(JSON.parse(localStorage.getItem(KEY) || "null"))); } catch (e) { ok = false; }
  function write() { try { localStorage.setItem(KEY, JSON.stringify(data)); ok = true; } catch (e) { ok = false; } } // 저장이 막혀도 놀이는 돼요
  const of = (place) => PUZZLES.filter((q) => q.id.startsWith(place + "-")), count = (place) => of(place).filter((q) => q.id in data.done).length, full = (place) => count(place) === 5;
  window.Save = {
    get data() { return data; }, get ok() { return ok; }, write, of, count, full, isDone: (id) => id in data.done,
    finish(id, text) { if (text || !(id in data.done)) data.done[id] = text || ""; write(); }, // 창을 고치면 바로, 문장을 만들면 한 번 더
    open(place) { const i = PLACES.findIndex((p) => p.id === place); return i === 0 || data.teacher.openAll || count(place) > 0 || full(PLACES[i - 1].id); },
    patternOpen: () => data.teacher.openAll || full("market"),
    reset() { const { teacher, mute, music } = data; data = fresh(); data.teacher = { ...teacher, openAll: false }; data.mute = mute; data.music = music; write(); },
  };
})();
