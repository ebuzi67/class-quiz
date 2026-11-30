// 화면 부담 재기: 친구 0명일 때와 25명이 돌아다닐 때, 학생 화면 한 프레임에 드는 일을 비교해요.
// (이 시험 컴퓨터는 그래픽 카드 없이 그려서 fps 숫자 자체는 실제 태블릿보다 훨씬 낮아요. 비교용이에요)
const { chromium } = require('playwright');
(async () => {
  const [base, extra = '&emu=1'] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const bot = async () => { const p = await (await browser.newContext()).newPage(); await p.goto(`${base}e2e/bot.html?${extra.slice(1)}`); await p.evaluate(() => window.B.ready); return p; };
  const teacher = await bot();
  const names = Array.from({ length: 26 }, (_, i) => `학생${String(i + 1).padStart(2, '0')}`);
  const code = await teacher.evaluate(async (names) => { const { net, db } = window.B; return net.createClass(db, { name: '성능시험', grade: 5, mode: 'choose', sendMax: 1, cap: 3, roster: net.parseRoster(names.join('\n')), pin: '246810' }); }, names);
  // 관찰하는 학생(학생26) — 실제 화면
  const v = await (await browser.newContext({ viewport: { width: 1180, height: 820 } })).newPage();
  await v.goto(`${base}?c=${code}&quality=high&debug${extra}`);
  await v.waitForSelector('.name-btn', { timeout: 30000 });
  await v.click('.name-btn >> text=학생26');
  await v.click('text=네, 맞아요');
  await v.click('text=마을로 들어가기');
  await v.waitForTimeout(2000);
  await v.click('text=시작하기').catch(() => {});
  async function measure(label) {
    const r = await v.evaluate(() => new Promise((res) => {
      const x = window.__xmas;
      const t0 = performance.now(); let frames = 0, cpu = 0;
      const orig = x.renderer.render.bind(x.renderer);
      x.renderer.render = (s, c) => { const a = performance.now(); orig(s, c); cpu += performance.now() - a; frames++; };
      setTimeout(() => {
        x.renderer.render = orig;
        const dt = (performance.now() - t0) / 1000;
        res({ fps: frames / dt, renderMs: cpu / frames, calls: x.renderer.info.render.calls, tris: x.renderer.info.render.triangles, others: x.others.map.size, heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null });
      }, 6000);
    }));
    console.log(`${label}: 친구 ${r.others}명 · ${r.fps.toFixed(1)} fps(이 컴퓨터) · 그리기 ${r.renderMs.toFixed(1)}ms/프레임 · 그리기 호출 ${r.calls}번 · 삼각형 ${r.tris.toLocaleString()}개 · 메모리 ${r.heap}MB`);
    return r;
  }
  const a = await measure('혼자');
  const bots = await Promise.all(Array.from({ length: 25 }, () => bot()));
  await Promise.all(bots.map((p, i) => p.evaluate(async ({ code, s }) => { const { net, db } = window.B; await net.claimName(db, code, s); await net.setLook(db, code, s, { hat: ['#D63B33', '#2F5DA8', '#5DAA4B', '#F2C53D'][s.charCodeAt(2) % 4], scarf: '#7A4FA0' }); window.B.walk(code, s); }, { code, s: `s${String(i + 1).padStart(2, '0')}` })));
  await v.waitForTimeout(3000);
  const b = await measure('25명');
  await v.screenshot({ path: process.env.SHOT || '/tmp/perf.png' });
  console.log(`→ 친구 25명이 늘어도 그리기 호출 +${b.calls - a.calls}번, 그리기 시간 ×${(b.renderMs / a.renderMs).toFixed(2)}, fps ×${(b.fps / a.fps).toFixed(2)}`);
  await Promise.all(bots.map((p) => p.evaluate(() => window.B.stop())));
  await teacher.evaluate(async (code) => window.B.db.remove(window.B.net.cls(code)), code);
  await browser.close();
})();
