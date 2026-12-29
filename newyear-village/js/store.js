// 이 기기에만 적어 두는 것: 내 옷, 이름, 받은 봉투, 소리, 도장
(function () {
  const NY = window.NY, KEY = 'newyear-village.save.v1';
  const base = () => ({ look: '', name: '', nick: '', bags: [], sound: true, done: {}, wish: '', mine: [], best: {} });
  let d = base();
  try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && typeof v === 'object') d = Object.assign(base(), v); } catch (_) { /* 저장을 못 쓰는 기기 */ }
  if (!/^[0-6]{6}$/.test(d.look)) { const n = (k) => Math.floor(Math.random() * k); const f = n(3); d.look = '' + f + n(6) + n(6) + (f === 1 ? 3 + n(3) : n(3)) + '0' + (f === 1 ? 3 : n(2)); }
  if (!Array.isArray(d.bags)) d.bags = []; if (!d.best || typeof d.best !== 'object' || Array.isArray(d.best)) d.best = {};
  NY.save = d;
  NY.keep = () => { try { d.bags = d.bags.slice(-60); localStorage.setItem(KEY, JSON.stringify(d)); } catch (_) { /* 괜찮아요 */ } };
  // 새로 고쳐도 같은 마을로 돌아가게(이 창에서만)
  NY.here = { get() { try { return JSON.parse(sessionStorage.getItem('newyear-village.in') || 'null'); } catch (_) { return null; } }, set(v) { try { v ? sessionStorage.setItem('newyear-village.in', JSON.stringify(v)) : sessionStorage.removeItem('newyear-village.in'); } catch (_) { /* 괜찮아요 */ } } };
})();
