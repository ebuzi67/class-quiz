// 이동 점검: 방향키·WASD, 대각선, 충돌, 엔터·스페이스, 패널·글쓰기 중 멈춤, 끌어서 걷기
const { chromium } = require('playwright');
(async () => {
  const [url, outDir] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const ok = (c, m) => console.log(c ? 'OK ' : 'FAIL', m);
  await page.goto(url);
  await page.evaluate(() => localStorage.setItem('xmas-state-v1', JSON.stringify({ guideSeen: true })));
  await page.reload();
  await page.waitForTimeout(1500);
  const pos = () => page.evaluate(() => { const p = window.__xmas.me.group.position; return { x: p.x, z: p.z }; });
  const hold = async (keys, ms) => { for (const k of keys) await page.keyboard.down(k); await page.waitForTimeout(ms); for (const k of keys) await page.keyboard.up(k); await page.waitForTimeout(150); };

  let a = await pos();
  await hold(['ArrowUp'], 900);
  let b = await pos();
  ok(b.z < a.z - 0.5 && Math.abs(b.x - a.x) < 0.2, `↑ = 화면 위쪽 (z ${a.z.toFixed(1)} → ${b.z.toFixed(1)})`);
  a = b; await hold(['KeyD'], 700); b = await pos();
  ok(b.x > a.x + 0.4 && Math.abs(b.z - a.z) < 0.2, `D = 화면 오른쪽 (x ${a.x.toFixed(1)} → ${b.x.toFixed(1)})`);
  a = b; await hold(['ArrowLeft', 'ArrowDown'], 700); b = await pos();
  ok(b.x < a.x - 0.3 && b.z > a.z + 0.3, '← + ↓ = 왼쪽 아래 대각선');
  // 한글 입력 상태에서도 (e.code 기준) W가 돼요
  a = b; await page.dispatchEvent('body', 'keydown', { code: 'KeyW', key: 'ㅈ' });
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'ㅈ', bubbles: true })));
  await page.waitForTimeout(500);
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'ㅈ', bubbles: true })));
  b = await pos();
  ok(b.z < a.z - 0.2, '한글 입력 상태(ㅈ)에서도 W로 걸어요');
  // 충돌: 트리 쪽으로 계속 ↑ → 트리를 뚫지 않아요
  await page.evaluate(() => window.__xmas.walker.warp(0, 3));
  await hold(['ArrowUp'], 2500);
  b = await pos();
  ok(Math.hypot(b.x, b.z + 4) >= 3.2, `트리를 뚫지 않아요 (트리까지 ${Math.hypot(b.x, b.z + 4).toFixed(2)})`);
  // 엔터 → 하단 버튼 (가게 앞: 선물 고르러 가기 → 가게 패널)
  await page.evaluate(() => window.__xmas.walker.warp(-13.5, -1.2));
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  ok(await page.isVisible('.sheet.shop.open'), '엔터 → 하단 버튼(가게 패널 열림)');
  // 패널이 열려 있으면 안 움직여요
  a = await pos(); await hold(['ArrowRight'], 700); b = await pos();
  ok(Math.abs(b.x - a.x) < 0.01, '패널이 열려 있으면 키보드로 안 움직여요');
  await page.click('.sheet.shop .x');
  await page.waitForTimeout(500);
  // 스페이스 → 하단 버튼
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press('Space');
  await page.waitForTimeout(600);
  ok(await page.isVisible('.sheet.shop.open'), '스페이스 → 하단 버튼');
  await page.click('.sheet.shop .x');
  await page.waitForTimeout(500);
  // 글쓰기 중에는 안 움직여요 (우체국 편지 칸)
  await page.evaluate(() => { window.__xmas.state.basket = ['cake']; });
  await page.evaluate(() => window.__xmas.enterPost());
  await page.waitForSelector('.sheet.post.open', { timeout: 8000 });
  await page.click('.sheet.post .cta');
  await page.click('[aria-label="편지 내용"]');
  await page.keyboard.type('wasd ');
  await page.keyboard.press('ArrowLeft');
  ok((await page.inputValue('[aria-label="편지 내용"]')) === 'wasd ', '편지 칸에 wasd·스페이스가 그대로 써져요(엔터·스페이스가 버튼을 누르지 않아요)');
  await page.click('.sheet.post .x');
  await page.waitForTimeout(500);
  console.log('   (패널 닫은 뒤 place:', await page.evaluate(() => window.__xmas.place), ', 두 번째 버튼:', await page.evaluate(() => document.querySelector('.hud.bc .action.second')?.className), ')');
  await page.click('.hud.bc .action.second', { force: true });
  await page.waitForTimeout(1200);
  ok(await page.evaluate(() => window.__xmas.place === 'village'), '"마을로 나가기"로 마을에 돌아와요');
  // 끌어서 걷기: 화면 가운데에서 오른쪽 위로 끌고 누르고 있기
  a = await pos();
  await page.mouse.move(640, 420); await page.mouse.down();
  await page.mouse.move(700, 380, { steps: 5 });
  await page.mouse.move(740, 360, { steps: 5 });
  ok(await page.isVisible('.drag-stick:not(.hidden)'), '끄는 동안 손가락 아래 동그라미가 보여요');
  await page.waitForTimeout(900);
  b = await pos();
  await page.screenshot({ path: `${outDir}/move-drag.png` });
  await page.mouse.up();
  await page.waitForTimeout(300);
  ok(b.x > a.x + 0.4 && b.z < a.z - 0.2, `끈 방향(오른쪽 위)으로 계속 걸어요 (${a.x.toFixed(1)},${a.z.toFixed(1)} → ${b.x.toFixed(1)},${b.z.toFixed(1)})`);
  const c = await pos(); await page.waitForTimeout(500); const d = await pos();
  ok(Math.hypot(d.x - c.x, d.z - c.z) < 0.01, '손을 떼면 멈춰요');
  // 탭해서 걷기는 그대로 (앞이 트인 광장 남쪽에서 시험해요)
  await page.evaluate(() => window.__xmas.walker.warp(0, 12));
  await page.waitForTimeout(500);
  a = await pos();
  await page.mouse.click(640, 250);
  await page.waitForTimeout(1500);
  b = await pos();
  ok(b.z < a.z - 0.5, `탭해서 걷기도 그대로 돼요 (${a.x.toFixed(1)},${a.z.toFixed(1)} → ${b.x.toFixed(1)},${b.z.toFixed(1)}) sheet:${await page.evaluate(() => !!document.querySelector('.sheet.open'))}`);
  console.log(errors.length ? 'ERR ' + errors.join('\n') : '오류 없음');
  await browser.close();
})();
