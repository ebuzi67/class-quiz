// 숨은 오너먼트 7개 찾기 + 포토존 사진 점검 (?skip 혼자 모드)
const { chromium } = require('playwright');
(async () => {
  const [url, outDir] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  let fails = 0;
  const ok = (c, m) => { if (!c) fails++; console.log(c ? 'OK ' : 'FAIL', m); };
  await page.goto(url);
  await page.evaluate(() => localStorage.setItem('xmas-state-v1', JSON.stringify({ guideSeen: true })));
  await page.reload();
  await page.waitForTimeout(1500);
  ok((await page.textContent('.chip-dark.orn')).includes('0/7'), '왼쪽 위에 오너먼트 0/7');
  const spots = await page.evaluate(() => window.__xmas.orns.positions());
  ok(spots.length === 7, '마을에 오너먼트 7개');
  // 모든 자리가 걸어서 갈 수 있는 곳인지 (장애물에 밀려도 주울 거리 안)
  const reach = await page.evaluate(async () => {
    const x = window.__xmas; const out = [];
    for (const o of x.orns.positions()) { x.walker.warp(o.x, o.z); const p = x.me.group.position; out.push([o.id, +Math.hypot(p.x - o.x, p.z - o.z).toFixed(2)]); }
    x.walker.warp(0, 15); // 화면이 그려지기 전에 제자리로(시험하다 줍지 않게)
    return out;
  });
  ok(reach.every(([, d]) => d < 1.5), '모든 오너먼트가 주울 수 있는 자리: ' + reach.map(([i, d]) => `${i}:${d}`).join(' '));
  // 첫 개를 걸어가서(키보드) 줍기
  await page.evaluate(() => window.__xmas.walker.warp(13.2, 0.6));
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(800); await page.keyboard.up('ArrowRight');
  await page.waitForTimeout(500);
  ok((await page.textContent('.chip-dark.orn')).includes('1/7'), '걸어가서 금빛 오너먼트 줍기 → 1/7');
  ok((await page.textContent('.toast')).includes('금빛 오너먼트'), '알림: ' + (await page.textContent('.toast')).replace(/\s+/g, ' '));
  await page.click('.chip-dark.orn');
  await page.waitForTimeout(500);
  ok((await page.locator('.orn-card.got').count()) === 1 && (await page.textContent('.orn-grid')).includes('힌트:'), '오너먼트 칩 → 찾은 것 1개 + 힌트 6개');
  await page.screenshot({ path: `${outDir}/extra-orn-sheet.png` });
  await page.click('.sheet.open .cta');
  await page.waitForTimeout(400);
  // 나머지 6개
  for (const o of spots) { await page.evaluate((o) => window.__xmas.walker.warp(o.x, o.z), o); await page.waitForTimeout(250); }
  await page.waitForTimeout(800);
  ok((await page.textContent('.chip-dark.orn')).includes('7/7'), '7개 모두 찾았어요');
  ok((await page.textContent('.toast')).includes('다 찾았어요'), '다 찾으면 축하 알림');
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem('xmas-state-v1')).ornaments.length === 7), '기기에 저장돼요');
  await page.evaluate(() => window.__xmas.walker.warp(2.6, 1.4));
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${outDir}/extra-tree.png` });
  // 새로고침해도 트리에 걸려 있어요
  await page.reload(); await page.waitForFunction(() => window.__xmas && window.__xmas.orns, null, { timeout: 15000 }); await page.waitForTimeout(800);
  ok(await page.evaluate(() => window.__xmas.orns.left() === 0) && (await page.textContent('.chip-dark.orn')).includes('7/7'), '새로고침해도 7/7, 마을에 남은 공 없음');
  // 특별 리본 열림
  await page.evaluate(() => { window.__xmas.state.basket = ['cake']; });
  await page.evaluate(() => window.__xmas.enterPost());
  await page.waitForSelector('.sheet.post.open', { timeout: 10000 });
  ok(await page.locator('.dot-btn.sw.locked').count() === 0, '7개를 다 찾으면 보랏빛 반짝 리본이 열려요');
  await page.click('[aria-label="리본 보랏빛 반짝"]');
  ok(await page.evaluate(() => window.__xmas.state.draft.ribbon === 'violet'), '보랏빛 리본을 고를 수 있어요');
  await page.click('.sheet.post .x');
  await page.click('.hud.bc .action.second', { force: true });
  await page.waitForTimeout(1200);
  // 포토존
  await page.evaluate(() => window.__xmas.walker.warp(11, 5.6));
  await page.waitForTimeout(600);
  // 마우스 휠로 가까이·멀리
  const z0 = await page.evaluate(() => window.__xmas.rig.zoom);
  await page.mouse.move(590, 400);
  await page.mouse.wheel(0, 400); await page.waitForTimeout(300);
  const z1 = await page.evaluate(() => window.__xmas.rig.zoom);
  await page.mouse.wheel(0, -900); await page.waitForTimeout(300);
  const z2 = await page.evaluate(() => window.__xmas.rig.zoom);
  ok(z1 > z0 && z2 < z1 && z2 >= 0.5, `휠로 줌: ${z0} → 멀리 ${z1.toFixed(2)} → 가까이 ${z2.toFixed(2)}`);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${outDir}/extra-zoom-in.png` });
  await page.evaluate(() => { window.__xmas.rig.zoom = 1; });
  await page.waitForTimeout(800);
  const act = await page.textContent('.hud.bc .action:not(.second)');
  ok(act.includes('포토존'), '포토존 근처 버튼: ' + act);
  await page.keyboard.press('Enter');
  await page.waitForSelector('.photo-sheet.open img.photo-print', { timeout: 10000 });
  await page.waitForTimeout(800);
  const img = await page.evaluate(() => { const i = document.querySelector('img.photo-print'); return { w: i.naturalWidth, h: i.naturalHeight, len: i.src.length }; });
  ok(img.w === 1200 && img.h > 900 && img.len > 30000, `액자 사진이 나와요 (${img.w}×${img.h})`);
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem('xmas-state-v1')).stamps.photo === true), '포토존 도장');
  await page.screenshot({ path: `${outDir}/extra-photo.png` });
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }).catch(() => null), page.click('text=💾 사진 저장하기')]);
  ok(dl && /\.jpg$/.test(dl.suggestedFilename()), '노트북에서는 사진이 내려받아져요: ' + (dl ? dl.suggestedFilename() : '없음'));
  ok(errors.length === 0, '오류 없음 ' + errors.join(' / '));
  console.log(fails ? `${fails}개 실패` : '모두 통과');
  await browser.close();
})();
