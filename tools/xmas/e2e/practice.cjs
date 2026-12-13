// 연습 모드 전체 흐름: 선생님 학급 만들기 → 학생 2명 입장 → 서로 보이기 → 선물 보내기 → 선생님 현황
const { chromium } = require('playwright');
(async () => {
  const [base, outDir, extraArg = ''] = process.argv.slice(2);
  // 기본은 연습 모드(&practice=1). '&emu=1'이면 Firebase 에뮬레이터, REAL=1이면 진짜 Firebase
  const extra = process.env.REAL ? '&real=1' : (extraArg || '&practice=1');
  const separate = !!process.env.REAL || extra.includes('emu');
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  // 연습 모드는 한 브라우저의 탭끼리, Firebase 모드는 기기마다 다른 브라우저(로그인이 따로)
  const pageFor = async () => (separate ? (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage() : ctx.newPage());
  const errors = [];
  const ok = (cond, msg) => console.log(cond ? 'OK ' : 'FAIL', msg);
  const watch = (p, tag) => { p.on('pageerror', (e) => errors.push(`${tag}: ${e}`)); p.on('console', (m) => m.type() === 'error' && errors.push(`${tag}: ${m.text()}`)); };

  // 선생님: 학급 만들기
  const t = await pageFor(); watch(t, '선생님');
  await t.goto(base + 'teacher.html' + (extra ? '?' + extra.slice(1) : ''));
  await t.evaluate(() => localStorage.clear());
  await t.reload();
  await t.fill('input[name=name]', '5학년 2반');
  await t.fill('input[name=pin]', '246810');
  await t.fill('textarea[name=roster]', '1. 김하늘\n2. 이바다\n3. 박서준\n4. 최별\n\n이바다');
  await t.check('input[name=mode][value=choose]'); // 무작위·마니또는 e2e/modes.cjs에서 점검
  await t.click('text=학급 만들기 >> nth=-1');
  await t.waitForSelector('.big-code', { timeout: 8000 });
  const code = (await t.textContent('.code-box .big-code')).trim();
  ok(/^\d{4}$/.test(code), '입장 코드 ' + code);
  await t.waitForFunction(() => document.querySelectorAll('.kid').length >= 4, null, { timeout: 15000 }).catch(() => {});
  ok((await t.locator('.kid').count()) === 4, '명단 4명(번호·빈 줄·중복 정리)');
  ok(await t.isVisible('.qr svg'), 'QR 코드');
  await t.screenshot({ path: `${outDir}/m5-teacher.png` });

  // 학생 A: QR 주소(?c=코드)로 들어와 이름 누르기
  const a = await pageFor(); watch(a, '학생A');
  await a.goto(`${base}?c=${code}&quality=low${extra}`);
  await a.waitForSelector('.name-btn', { timeout: 8000 });
  ok((await a.locator('.name-btn').count()) === 4, 'QR로 들어오면 바로 이름 고르기');
  await a.screenshot({ path: `${outDir}/m5-names.png` });
  await a.click('.name-btn >> text=김하늘');
  await a.click('text=네, 맞아요');
  await a.waitForSelector('.color-dot');
  await a.click('.color-row >> nth=0 >> .color-dot >> nth=3');
  await a.click('.color-row >> nth=1 >> .color-dot >> nth=7');
  await a.screenshot({ path: `${outDir}/m5-look.png` });
  await a.click('text=마을로 들어가기');
  await a.waitForTimeout(1500);
  await a.click('text=시작하기').catch(() => {});

  // 학생 B: 코드를 직접 넣어 들어오기 (김하늘은 이미 들어와 있어서 못 눌러요)
  const b = await pageFor(); watch(b, '학생B');
  await b.goto(`${base}?quality=low${extra}`);
  await b.waitForSelector('.code-input', { timeout: 8000 });
  await b.screenshot({ path: `${outDir}/m5-code.png` });
  await b.fill('.code-input', code);
  await b.click('.card-in .cta');
  await b.waitForSelector('.name-btn');
  ok(await b.isDisabled('.name-btn >> text=김하늘'), '이미 들어온 이름은 못 눌러요');
  await b.click('.name-btn >> text=이바다');
  await b.click('text=네, 맞아요');
  await b.click('text=마을로 들어가기');
  await b.waitForTimeout(1500);
  await b.click('text=시작하기').catch(() => {});

  // 서로 보이는지
  await a.waitForTimeout(1500);
  const seenA = await a.evaluate(() => window.__xmas.others.map.size);
  const seenB = await b.evaluate(() => window.__xmas.others.map.size);
  ok(seenA === 1 && seenB === 1, `친구가 보여요 (A:${seenA}, B:${seenB})`);
  // B가 움직이면 A 화면에서도 움직여요
  await b.evaluate(() => window.__xmas.walker.warp(-13.5, -1.2));
  await a.waitForTimeout(1500);
  const posInA = await a.evaluate(() => { const o = [...window.__xmas.others.map.values()][0]; return [o.tx, o.tz]; });
  ok(Math.abs(posInA[0] + 13.5) < 0.5, 'B의 위치가 A에게 전해져요 ' + posInA);
  // 감정 표현
  await b.click('[aria-label="감정 표현"]');
  await b.click('[aria-label="감정 표현 👋"]');
  await a.waitForTimeout(800);
  ok(await a.evaluate(() => [...window.__xmas.others.map.values()][0].et === 1), 'B의 👋가 A에게 전해져요');

  // A가 B에게 선물 보내기
  await a.evaluate(() => { const x = window.__xmas; x.state.basket = ['cake', 'star']; x.state.draft.to = ''; });
  await a.evaluate(() => window.__xmas.enterPost());
  await a.waitForSelector('.sheet.post.open', { timeout: 8000 });
  await a.click('.sheet.post .cta'); // 포장 다음
  ok((await a.locator('.friend-btn').count()) === 3, '받는 친구 목록: 나를 뺀 3명');
  await a.click('.friend-btn >> text=이바다');
  await a.fill('[aria-label="편지 내용"]', '바다야 고마워!');
  await a.click('.sheet.post .cta');
  await a.click('.sheet.post .cta >> text=우체통에 넣기');
  await a.waitForTimeout(1200);
  await a.click('text=마을로 돌아가기');
  await b.waitForTimeout(1500);
  ok(await b.evaluate(() => window.__xmas.village.giftCount() === 1), 'B의 트리 아래에도 선물 상자가 생겨요');
  await b.evaluate(() => window.__xmas.walker.warp(2.6, 1.4));
  await b.waitForTimeout(1500);
  await b.screenshot({ path: `${outDir}/m5-b-tree.png` });

  await t.waitForTimeout(800);
  const txt = await t.textContent('.stats');
  ok(txt.includes('1/4선물 보냄') && txt.includes('3아직 못 받음'), '선생님 현황: ' + txt.replace(/\s+/g, ' '));
  await t.screenshot({ path: `${outDir}/m5-teacher-live.png` });
  // 선생님 다른 탭(=다른 기기)에서 PIN으로 열기
  const t2 = await pageFor(); watch(t2, '선생님2');
  await t2.goto(base + 'teacher.html' + (extra ? '?' + extra.slice(1) : ''));
  await t2.click('text=만든 학급 열기').catch(() => {});
  await t2.fill('input[name=code]', code);
  await t2.fill('input[name=pin]', '111111');
  await t2.click('text=선생님 화면 열기');
  await t2.waitForTimeout(500);
  ok((await t2.textContent('.t-error')).includes('PIN'), '틀린 PIN은 거절');
  await t2.fill('input[name=pin]', '246810');
  await t2.click('text=선생님 화면 열기');
  await t2.waitForSelector('.big-code', { timeout: 5000 });
  ok(true, '맞는 PIN이면 다른 기기에서도 열려요');
  // 새로고침해도 같은 이름으로 다시 들어가요
  await a.reload();
  await a.waitForSelector('text=다시 왔어요', { timeout: 25000 });
  ok(true, '새로고침하면 "다시 왔어요"');
  // 시험으로 만든 학급은 지워요 (선생님 화면의 "학급 데이터 지우기")
  t.on('dialog', (d) => d.accept(d.type() === 'prompt' ? code : undefined));
  await t.click('text=🗑 학급 데이터 지우기'); await t.click('.wipe-modal >> text=전체 삭제'); await t.fill('.wipe-modal input[aria-label="입장 코드 확인"]', (await t.textContent('.t-card .big-code')).trim()); await t.click('.wipe-modal >> text=🗑 학급 전체 지우기');
  await t.waitForSelector('input[name=name]', { timeout: 8000 });
  const left = await a.evaluate(async (c) => { try { return await window.__xmas.db.get(`classes/${c}/meta`); } catch (e) { return 'ERR ' + e.message; } }, code);
  ok(left === null, '학급 데이터 지우기 → 남은 것 없음');
  console.log(errors.length ? 'ERR\n' + errors.join('\n') : '오류 없음');
  await browser.close();
})();
