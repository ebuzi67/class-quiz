// 그림이 자주 끊기는 인터넷에서도 얼굴과 옷방이 모두 나오는지. node tools/newyear-village/load_test.js  (시간은 40배 빠르게)
const { device } = require('./harness.js'); let good = 0, bad = 0; const ok = (n, v) => { if (v) good++; else { bad++; console.log('✗', n); } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), F = 40, never = () => new Promise(() => {}), key = (v) => v.split('?')[0], nth = (v) => +(v.split('=')[1] || 0);
(async () => {
  const go = async (name, net, more = {}) => { const t = Date.now(); let on = 0, top = 0; const d = await device({ w: 1280, h: 720, fast: F, before: (q) => { const L = q.G.load; q.G.load = () => L().then(() => { q.took = (Date.now() - t) * F / 1000; q.left = q.G.missing().length; }); }, net: async (v) => { on++; top = Math.max(top, on); try { await net(v); } finally { on--; } } }); d.top = top; console.log(name + ': 시작까지 약 ' + d.took.toFixed(0) + '초, 그때 빠진 그림 ' + d.left + '장'); return d; };
  const no = () => { throw new Error('끊김'); };
  let d = await go('잘 되는 인터넷', () => wait(1)); ok('다 받고 시작', d.left === 0); ok('한꺼번에 여덟 장까지만', d.top <= 8);
  let c = 0; d = await go('세 장에 한 장 끊김', async (v) => { await wait(1); if (nth(v) < 2 && c++ % 3 === 0) no(); }); ok('다시 받아서 다 채우고 시작', d.left === 0);
  d = await go('얼굴과 옷방이 네 번 끊김', async (v) => { await wait(1); if (/\/(f\d_|dress)/.test(v) && nth(v) < 5) no(); }); ok('기다리다 먼저 시작', d.left > 0 && d.took < 20);
  { await d.press('b-solo'); await d.run(1); const me = Object.values(d.NY.net.st.players)[0].o, e0 = d.G.svg('t', () => '', [0, 0, 4, 4]); for (let i = 0; i < 100 && d.G.missing().length; i++) await wait(50); ok('노는 동안 모두 채움', !d.G.missing().length); await wait(1500 / F + 60); ok('빠진 채 구운 사람을 새로 구움', d.G.svg('t', () => '', [0, 0, 4, 4]) !== e0 && !!me); await d.run(1); ok('오류 없음', !d.errors.filter((e) => !/끊김/.test(e)).length); }
  d = await go('몇 장이 답이 없음', async (v) => { await wait(1); if (/\/(main_|f0_f)/.test(v) && !nth(v)) await never(); }); ok('답 없는 그림은 다시 받음', d.left === 0 && d.took < 60);
  const n = {}; d = await go('느려서 스무 초 넘게 걸림', async (v) => { n[key(v)] = (n[key(v)] || 0) + 1; await wait(/\/f\d_f/.test(v) ? 22000 / F : 1); }); ok('늦게 온 그림도 받음', d.left === 0);
  d = await go('한 장도 안 옴', never); ok('멈춰 있지 않고 시작', d.took < 40);
  console.log(`그림 받기: 확인 ${good}개, 문제 ${bad}개`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(e.stack); process.exit(1); });
