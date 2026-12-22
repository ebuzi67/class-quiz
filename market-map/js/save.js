// 우리 동네 장터 지도: 진행 저장 (이 기기에만, 이름은 저장하지 않아요)
(function () {
  "use strict";
  const KEY = "market-map.save.v1", TRIES = 3; // 장날마다 최근 이야기 세 개까지
  const fresh = () => ({ found: {}, tries: {}, menus: {}, myMap: [], mute: false, teacher: { openAll: false, budget: 5000 } });
  let data = fresh(), ok = true;
  // 저장이 깨졌거나 낯선 값이 섞여 있으면 그 부분만 버려요
  function clean(d, f) {
    const { MENUS, GOODS, TOWNS, DAYS, PLACES } = window.Data, obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {}), all = (l, t) => Array.isArray(l) && l.every((k) => typeof k === "string" && k in t), at = new Set(), T = obj(d.teacher);
    const good = (t) => t && all(t.bought, GOODS) && all(t.menus, MENUS) && t.menus.length && Array.isArray(t.serves) && t.serves.length === 5 && t.serves.every((m) => m === null || m in MENUS) && t.trade && t.trade.town in TOWNS && t.trade.sent in GOODS && t.trade.got in GOODS && t.budget > 0;
    DAYS.forEach((day, i) => { const n = obj(d.found)[i], l = obj(d.tries)[i]; if (Number.isInteger(n) && n > 0) f.found[i] = Math.min(n, day.clues.length); if (Array.isArray(l) && l.some(good)) f.tries[i] = l.filter(good).slice(-TRIES); });
    Object.keys(obj(d.menus)).forEach((m) => { if (m in MENUS) f.menus[m] = 1; });
    if (Array.isArray(d.myMap)) f.myMap = d.myMap.filter((a) => { const good = Array.isArray(a) && a[0] in PLACES && [0, 1, 2, 3, 4, 5, 6].includes(a[1]) && [0, 1, 2, 3, 4, 5].includes(a[2]) && !at.has(a[0]) && !at.has(a[1] + "," + a[2]); if (good) { at.add(a[0]); at.add(a[1] + "," + a[2]); } return good; }).slice(0, 10);
    f.mute = d.mute === true; f.teacher.openAll = T.openAll === true; if ([3000, 5000, 7000].includes(T.budget)) f.teacher.budget = T.budget; return f;
  }
  try { const d = JSON.parse(localStorage.getItem(KEY) || "null"); if (d && typeof d === "object") { const f = fresh(); data = clean(d, f); } } catch (e) { ok = false; }
  function write() { try { localStorage.setItem(KEY, JSON.stringify(data)); ok = true; } catch (e) { ok = false; } } // 저장이 막혀도 놀이는 돼요
  window.Save = {
    get data() { return data; }, get ok() { return ok; }, write,
    found: (d) => data.found[d] || 0, find(d, n) { if (n > (data.found[d] || 0)) { data.found[d] = n; write(); } },
    tries: (d) => data.tries[d] || [], keep(d, t) { data.tries[d] = [...(data.tries[d] || []), t].slice(-TRIES); t.menus.forEach((m) => { data.menus[m] = 1; }); write(); },
    done: (d) => !!(data.tries[d] || []).length, open: (d) => d === 0 || data.teacher.openAll || !!(data.tries[d - 1] || []).length,
    budget: () => data.teacher.budget || 5000,
    replay(d) { delete data.found[d]; write(); }, // 찾던 지도를 첫 단서부터
    any: () => !!(Object.keys(data.found).length || Object.keys(data.tries).length || Object.keys(data.menus).length || data.myMap.length),
    restart() { const t = data.teacher, m = data.mute; data = fresh(); data.teacher = t; data.mute = m; write(); }, // 아이의 기록만 지우고 선생님 설정은 그대로 두어요
    reset() { const t = data.teacher, m = data.mute; data = fresh(); data.teacher = { ...t, openAll: false }; data.mute = m; write(); }
  };
})();
