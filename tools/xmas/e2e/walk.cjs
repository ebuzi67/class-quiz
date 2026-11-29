// 걷기 점검: 탭한 곳으로 걸어가는지, 장애물을 뚫지 않는지, 바로가기가 되는지
const { chromium } = require('playwright');
(async () => {
  const [url, outDir] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(url);
  // 처음 안내 카드는 본 것으로 해 두고 시작해요
  await page.evaluate(() => localStorage.setItem('xmas-state-v1', JSON.stringify({ guideSeen: true })));
  await page.reload();
  await page.waitForTimeout(1500);
  const pos = () => page.evaluate(() => { const p = window.__xmas.me.group.position; return [+p.x.toFixed(2), +p.z.toFixed(2)]; });
  console.log('시작', await pos());
  // 화면 위쪽 가운데를 탭 → 북쪽(트리 쪽)으로 걸어가야 해요
  await page.mouse.click(590, 250);
  await page.waitForTimeout(2500);
  const a = await pos();
  console.log('탭 후', a, a[1] < 12 ? 'OK 북쪽으로 걸음' : '실패');
  // 트리 한가운데를 목표로 줘도 트리 안으로 들어가지 않아야 해요
  await page.evaluate(() => window.__xmas.walker.goTo(0, -4));
  await page.waitForFunction(() => !window.__xmas.walker.target, null, { timeout: 20000 });
  const b = await pos();
  const dTree = Math.hypot(b[0] - 0, b[1] + 4);
  console.log('트리 쪽', b, dTree >= 2.7 ? 'OK 트리 밖' : '실패: 트리 안');
  for (const k of ['shop', 'post', 'tree', 'photo']) {
    await page.click('[aria-label="바로가기"]');
    await page.click(`.pop [data-warp="${k}"]`);
    await page.waitForTimeout(1200);
    console.log('바로가기', k, await pos());
    await page.screenshot({ path: `${outDir}/warp-${k}.png` });
  }
  console.log(errors.length ? 'ERR ' + errors.join('\n') : '오류 없음');
  await browser.close();
})();
