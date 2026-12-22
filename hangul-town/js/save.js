// 글자 공방 마을: 진행 저장 (이 기기에만, 이름은 저장하지 않아요)
(function () {
  "use strict";
  const KEY = "hangul-town.save.v1";
  const fresh = () => ({ helped: {}, fixed: {}, mute: false, teacher: { openAll: false, fix: true, big: false }, seen: {} });
  let data = fresh(), ok = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const d = JSON.parse(raw), f = fresh(); data = { ...f, ...d, teacher: { ...f.teacher, ...(d.teacher || {}) } }; }
  } catch (e) { ok = false; }
  function write() { try { localStorage.setItem(KEY, JSON.stringify(data)); ok = true; } catch (e) { ok = false; } } // 저장이 막혀도 놀이는 돼요
  const k = (shop, st) => shop + (st + 1);
  window.Save = {
    get data() { return data; }, get ok() { return ok; }, write,
    helped: (shop, st) => data.helped[k(shop, st)] || 0,
    help(shop, st, n) { if (n > (data.helped[k(shop, st)] || 0)) { data.helped[k(shop, st)] = n; write(); } },
    done: (shop, st) => (data.helped[k(shop, st)] || 0) >= 4,
    fixed: (shop, st) => !!data.fixed[k(shop, st)],
    fix(shop, st) { data.fixed[k(shop, st)] = true; write(); },
    open: (shop, st) => st === 0 || data.teacher.openAll || (data.helped[k(shop, st - 1)] || 0) >= 4,
    reset() { const t = data.teacher, m = data.mute; data = fresh(); data.teacher = { ...t, openAll: false }; data.mute = m; write(); }
  };
})();
