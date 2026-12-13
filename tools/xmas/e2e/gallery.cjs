// 포토존 학급 갤러리: 학생 3명이 무대에 모여 사진 → 저장하면 갤러리에 올라가요 → 선생님 화면에서 모아 보기
const { chromium } = require('playwright');
(async () => {
  const [base, outDir, extraArg = ''] = process.argv.slice(2);
  const extra = process.env.REAL ? '&real=1' : (extraArg || '&practice=1');
  const separate = !!process.env.REAL || extra.includes('emu');
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, acceptDownloads: true });
  const pageFor = async () => (separate ? (await browser.newContext({ viewport: { width: 1180, height: 820 }, acceptDownloads: true })).newPage() : ctx.newPage());
  const errors = [];
  let fails = 0;
  const ok = (c, m) => { if (!c) fails++; console.log(c ? 'OK ' : 'FAIL', m); };
  const watch = (p, tag) => { p.on('pageerror', (e) => errors.push(`${tag}: ${e}`)); p.on('dialog', (d) => d.accept()); };

  const t = await pageFor(); watch(t, '선생님');
  await t.goto(base + 'teacher.html?' + extra.slice(1));
  await t.evaluate(() => localStorage.clear());
  await t.reload();
  await t.fill('input[name=name]', '사진반');
  await t.fill('input[name=pin]', '112233');
  await t.fill('textarea[name=roster]', '김하늘\n이바다\n박서준');
  await t.click('text=학급 만들기 >> nth=-1');
  await t.waitForSelector('.code-box .big-code', { timeout: 10000 });
  const code = (await t.textContent('.code-box .big-code')).trim();
  console.log('학급 코드', code);

  const kids = [];
  for (const name of ['김하늘', '이바다', '박서준']) {
    const p = await pageFor(); watch(p, name);
    await p.goto(`${base}?c=${code}&quality=low${extra}`);
    await p.click(`.name-btn >> text=${name}`, { timeout: 40000, force: true, noWaitAfter: true });
    await p.click('text=네, 맞아요');
    await p.click('text=마을로 들어가기');
    await p.waitForTimeout(1500);
    await p.click('text=시작하기').catch(() => {});
    kids.push(p);
  }
  // 무대 위에 셋이 나란히
  for (const [i, p] of kids.entries()) await p.evaluate((i) => window.__xmas.walker.warp(9.6 + i * 1.4, 4.4 + (i % 2) * 0.6), i);
  const a = kids[1];
  await a.waitForTimeout(2500);
  ok((await a.textContent('.hud.bc .action:not(.second)')).includes('포토존'), '무대 위에서 포토존 버튼');
  await a.click('.hud.bc .action:not(.second)', { force: true });
  await a.waitForSelector('.photo-sheet.open img.photo-print', { timeout: 10000 });
  await a.waitForTimeout(800);
  await a.screenshot({ path: `${outDir}/gallery-photo.png` });
  const [dl] = await Promise.all([a.waitForEvent('download', { timeout: 8000 }).catch(() => null), a.click('text=💾 사진 저장하기')]);
  ok(!!dl, '사진이 기기에 저장돼요');
  await a.waitForSelector('.photo-tip.ok', { timeout: 15000 });
  ok((await a.textContent('.photo-tip.ok')).includes('갤러리'), '학급 갤러리에 올렸어요');
  // 저장하기를 또 눌러도 한 번만 올라가요
  await a.click('text=💾 사진 저장하기');

  // 선생님: 갤러리 모아 보기
  await t.click('text=📷 갤러리 모아 보기');
  await t.waitForSelector('.gal-item img', { timeout: 10000 });
  ok((await t.locator('.gal-item').count()) === 1, '갤러리에 사진 1장');
  ok((await t.textContent('.gal-item figcaption')).includes('이바다'), '누가 찍었는지 보여요');
  const [tdl] = await Promise.all([t.waitForEvent('download', { timeout: 8000 }).catch(() => null), t.click('.gal-item >> text=💾 내려받기')]);
  ok(tdl && /^class-photo-.*\.jpg$/.test(tdl.suggestedFilename()), '선생님이 내려받아요: ' + (tdl && tdl.suggestedFilename()));
  await t.click('.gal-item img');
  await t.waitForSelector('.gal-big img');
  await t.screenshot({ path: `${outDir}/gallery-big.png` });
  await t.click('.gal-big >> text=닫기');
  await t.screenshot({ path: `${outDir}/gallery-teacher.png` });
  await t.click('.gal-item >> text=🗑 지우기');
  await t.waitForSelector('.gal-grid >> text=아직 올라온 사진이 없어요', { timeout: 10000 });
  ok(true, '선생님이 사진을 지워요');
  await t.click('.gal-head >> text=닫기');
  // 정리: 학급 전체 지우기
  await t.click('text=🗑 학급 데이터 지우기'); await t.click('.wipe-modal >> text=전체 삭제');
  await t.fill('.wipe-modal input[aria-label="입장 코드 확인"]', code); await t.click('.wipe-modal >> text=🗑 학급 전체 지우기');
  await t.waitForSelector('input[name=name]', { timeout: 10000 });
  ok(errors.length === 0, '오류 없음 ' + errors.join(' / '));
  console.log(fails ? `${fails}개 실패` : '모두 통과');
  await browser.close();
})();
