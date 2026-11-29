// UI 점검: 입장 → 안내 카드 → HUD → 가게 패널(담기·빼기·탭) → 바로가기 → 감정 표현 → 메뉴
const { chromium } = require('playwright');
(async () => {
  const [url, outDir, w = 1568, h = 744] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: +w, height: +h } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const ok = (cond, msg) => console.log(cond ? 'OK ' : 'FAIL', msg);
  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(1200);
  // ?skip 이면 입장 화면 없이 바로 마을이에요 (입장 순서는 e2e/practice.cjs에서 점검)
  await page.waitForSelector('.sheet.open >> text=시작하기', { timeout: 8000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${outDir}/m3-guide.png` });
  ok(true, '처음 안내 카드가 떠요');
  await page.click('text=시작하기');
  await page.waitForTimeout(600);
  ok(await page.isVisible('.hud.bc .action:not(.second)'), '하단 행동 버튼이 보여요: ' + await page.textContent('.hud.bc .action:not(.second)'));
  await page.screenshot({ path: `${outDir}/m3-hud.png` });

  // 가게 패널
  await page.click('.hud.bc .action:not(.second)', { force: true });
  await page.waitForSelector('.sheet.shop.open');
  await page.waitForTimeout(500);
  ok((await page.textContent('.hud.tl')).includes('도장 1/4'), '가게 도장 1/4');
  ok(await page.isDisabled('.sheet.shop .cta'), '처음엔 빨간 버튼이 비활성(선물을 골라 주세요)');
  await page.click('.sheet.shop >> text=장난감 가게');
  await page.click('.sheet.shop .card >> text=스노우볼');
  await page.waitForTimeout(200);
  ok((await page.textContent('.sheet.shop .desc')).includes('작은 눈꽃마을'), '고른 선물 설명이 보여요');
  await page.screenshot({ path: `${outDir}/m3-shop-select.png` });
  await page.click('.sheet.shop .cta');
  for (const n of ['곰 인형', '필름 카메라']) { await page.click(`.sheet.shop .card >> text=${n}`); await page.click('.sheet.shop .cta'); }
  ok((await page.textContent('.sheet.shop .basket')).includes('3/3'), '바구니 3/3');
  await page.click('.sheet.shop .card >> text=오르골');
  ok(await page.isDisabled('.sheet.shop .cta'), '가득 차면 더 못 담아요');
  await page.click('.sheet.shop .card >> text=오르골');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${outDir}/m3-shop-full.png` });
  await page.click('.sheet.shop .slot.full >> nth=0');
  ok((await page.textContent('.sheet.shop .basket')).includes('2/3'), '바구니 칸을 누르면 빠져요 2/3');
  await page.click('.sheet.shop >> text=과자 굽는 집');
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${outDir}/m3-shop-bakery.png` });
  await page.click('.sheet.shop >> text=털실 가게');
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${outDir}/m3-shop-yarn.png` });
  await page.click('.sheet.shop .cta'); // 우체국으로 포장하러 가기 → 우체국 안으로 바로 들어가요
  await page.waitForSelector('.sheet.post.open', { timeout: 8000 });
  ok(await page.evaluate(() => window.__xmas.place === 'post'), '가게에서 우체국 안으로 바로 들어가요');
  await page.click('.sheet.post .x');
  await page.click('.hud.bc .action.second', { force: true }); // 🚪 마을로 나가기
  await page.waitForTimeout(900);
  const p = await page.evaluate(() => [window.__xmas.me.group.position.x, window.__xmas.me.group.position.z]);
  ok(Math.abs(p[0] + 13.2) < 1 && Math.abs(p[1] - 6) < 1, '나오면 우체국 앞 ' + p.map((v) => v.toFixed(1)));
  ok((await page.textContent('.hud.bc .action:not(.second)')).includes('우체국'), '하단 버튼: ' + await page.textContent('.hud.bc .action:not(.second)'));

  // 바로가기 → 트리 → 종
  await page.click('[aria-label="바로가기"]');
  await page.click('.pop [data-warp="tree"]');
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__xmas.walker.warp(-4.2, 3.0));
  await page.waitForTimeout(500);
  ok((await page.textContent('.hud.bc .action:not(.second)')).includes('종'), '종 근처: ' + await page.textContent('.hud.bc .action:not(.second)'));
  await page.click('.hud.bc .action:not(.second)', { force: true });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${outDir}/m3-bell.png` });
  // 감정 표현
  await page.click('[aria-label="감정 표현"]');
  await page.click('[aria-label="감정 표현 💗"]');
  await page.waitForTimeout(300);
  ok(await page.isVisible('.bubble'), '말풍선 💗');
  // 메뉴 + 쉬운 모드
  await page.click('[aria-label="메뉴"]');
  await page.waitForTimeout(400);
  await page.click('[aria-label="쉬운 모드"]');
  ok(await page.evaluate(() => document.documentElement.dataset.easy === '1'), '쉬운 모드 켜짐');
  await page.screenshot({ path: `${outDir}/m3-menu.png` });
  await page.click('.sheet.open .cta');
  await page.waitForTimeout(400);
  await page.click('.hud.bc .action:not(.second)', { force: true }).catch(() => {});
  await page.evaluate(() => window.__xmas.shop.open('toy'));
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${outDir}/m3-shop-easy.png` });
  console.log(errors.length ? 'ERR ' + errors.join('\n') : '오류 없음');
  await browser.close();
})();
