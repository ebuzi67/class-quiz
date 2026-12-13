// 학급 데이터 지우기: 선택 삭제(편지 → 선물 → 명단 → 새 명단) → 전체 삭제
const { chromium } = require('playwright');
(async () => {
  const [base, outDir, extraArg = ''] = process.argv.slice(2);
  const extra = extraArg || '&practice=1';
  const browser = await chromium.launch();
  const t = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  const ok = (cond, msg) => { console.log(cond ? 'OK ' : 'FAIL', msg); if (!cond) process.exitCode = 1; };
  t.on('pageerror', (e) => errors.push(String(e)));
  t.on('dialog', (d) => d.accept());
  await t.goto(base + 'teacher.html?' + extra.slice(1));
  await t.evaluate(() => localStorage.clear());
  await t.reload();
  await t.fill('input[name=name]', '지우기 시험반');
  await t.fill('input[name=pin]', '135790');
  await t.fill('textarea[name=roster]', '김하늘\n이바다\n박서준');
  await t.click('text=학급 만들기 >> nth=-1');
  await t.waitForSelector('.code-box .big-code', { timeout: 10000 });
  const code = (await t.textContent('.code-box .big-code')).trim();
  await t.waitForFunction(() => document.querySelectorAll('.kid').length === 3, null, { timeout: 10000 });

  // 산타 선생님 선물 2개(편지 포함)
  for (const i of [0, 1]) {
    await t.locator('.kid button:has-text("🎅 선물")').first().click();
    await t.click('text=트리 아래에 놓기');
    await t.waitForFunction((n) => document.querySelectorAll('.letter-row').length === n, i + 1, { timeout: 10000 });
  }
  ok((await t.textContent('.letters')).includes('산타 선생님'), '선물 2개와 편지가 있어요');

  const openWipe = async () => { await t.click('text=🗑 학급 데이터 지우기'); await t.waitForSelector('.wipe-modal'); };
  const go = async () => { await t.fill('.wipe-modal input[aria-label="입장 코드 확인"]', code); await t.click('.wipe-modal >> text=🗑 고른 것 지우기'); await t.waitForSelector('.wipe-modal', { state: 'detached' }); };

  // 코드가 틀리면 버튼이 안 눌려요
  await openWipe();
  ok(await t.isVisible('.wipe-modal >> text=선택 삭제'), '창에 선택 삭제·전체 삭제');
  ok(await t.isDisabled('.wipe-modal button:has-text("고른 것 지우기")'), '아무것도 안 고르면 못 지워요');
  await t.check('.wipe-modal input[name=letters]');
  await t.fill('.wipe-modal input[aria-label="입장 코드 확인"]', '0000');
  ok(await t.isDisabled('.wipe-modal button:has-text("고른 것 지우기")'), '코드가 틀리면 못 지워요');
  // 명단을 고르면 선물·편지가 저절로 골라져요
  await t.check('.wipe-modal input[name=roster]');
  ok(await t.isChecked('.wipe-modal input[name=gifts]') && await t.isDisabled('.wipe-modal input[name=gifts]'), '명단 → 선물·편지 함께');
  await t.screenshot({ path: `${outDir}/wipe-modal.png` });
  await t.click('.wipe-modal >> text=취소');

  // 1) 편지만
  await openWipe();
  await t.check('.wipe-modal input[name=letters]');
  await go();
  await t.waitForFunction(() => document.querySelectorAll('.lr-text').length === 2 && [...document.querySelectorAll('.lr-text')].every((e) => e.textContent.includes('편지 없이')), null, { timeout: 10000 });
  ok((await t.locator('.letter-row').count()) === 2, '편지만 지우면 선물 2개는 남아요');

  // 2) 선물
  await openWipe();
  await t.check('.wipe-modal input[name=gifts]');
  await go();
  await t.waitForSelector('.letters >> text=아직 보낸 선물이 없어요', { timeout: 10000 });
  ok((await t.locator('.kid').count()) === 3, '선물을 지워도 명단 3명은 남아요');

  // 3) 명단 → 새 명단 넣기
  await openWipe();
  await t.check('.wipe-modal input[name=roster]');
  await go();
  await t.waitForSelector('.roster-new textarea', { timeout: 10000 });
  ok((await t.locator('.kid').count()) === 0, '명단을 지우면 빈 명단 칸이 나와요');
  ok((await t.textContent('.code-box .big-code')).trim() === code, '입장 코드는 그대로');
  await t.fill('.roster-new textarea', '1. 한별\n2. 두리\n3. 세찬\n4. 네모');
  await t.click('text=📋 명단 넣기');
  await t.waitForFunction(() => document.querySelectorAll('.kid').length === 4, null, { timeout: 10000 });
  ok(true, '새 명단 4명으로 같은 학급을 다시 써요');
  await t.screenshot({ path: `${outDir}/wipe-after.png`, fullPage: true });

  // 4) 전체 삭제
  await openWipe();
  await t.click('.wipe-modal >> text=전체 삭제');
  await t.fill('.wipe-modal input[aria-label="입장 코드 확인"]', code);
  await t.click('.wipe-modal >> text=🗑 학급 전체 지우기');
  await t.waitForSelector('input[name=name]', { timeout: 10000 });
  ok(true, '전체 삭제 → 학급 만들기 화면');
  console.log(errors.length ? 'ERR\n' + errors.join('\n') : '오류 없음');
  await browser.close();
})();
