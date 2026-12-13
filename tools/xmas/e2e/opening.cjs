// 선물 열기 점검: 마니또 학급 → 모두 보내기 → 전자칠판에서 열기 → 카운트다운 → 🧦 → 상자 열기 → 마니또 공개 → 편지
//               + 0명 경고에서 "산타 선생님 선물 놓고 열기"
const { chromium } = require('playwright');
(async () => {
  const [base, outDir, extraArg = ''] = process.argv.slice(2);
  const extra = process.env.REAL ? '&real=1' : (extraArg || '&practice=1');
  const separate = !!process.env.REAL || extra.includes('emu');
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageFor = async (vp) => (separate ? (await browser.newContext({ viewport: vp || { width: 1280, height: 800 } })).newPage() : ctx.newPage());
  const errors = [];
  const ok = (c, m) => console.log(c ? 'OK ' : 'FAIL', m);
  const watch = (p, tag) => { p.on('pageerror', (e) => errors.push(`${tag}: ${e}`)); p.on('dialog', (d) => d.accept(d.type() === 'prompt' ? p._code : undefined)); };

  async function teacherCreate(name, roster, mode) {
    const t = await pageFor(); watch(t, '선생님');
    await t.goto(base + 'teacher.html?' + extra.slice(1));
    await t.evaluate(() => localStorage.removeItem('xmas-teacher'));
    await t.reload();
    await t.fill('input[name=name]', name);
    await t.fill('input[name=pin]', '246810');
    await t.fill('textarea[name=roster]', roster.join('\n'));
    await t.check(`input[name=mode][value=${mode}]`);
    await t.click('text=학급 만들기 >> nth=-1');
    await t.waitForSelector('.big-code', { timeout: 15000 });
    t._code = (await t.textContent('.code-box .big-code')).trim();
    await t.waitForFunction((n) => document.querySelectorAll('.kid').length >= n, roster.length, { timeout: 15000 });
    return t;
  }
  async function join(code, name, tag) {
    const p = await pageFor(); watch(p, tag);
    await p.goto(`${base}?c=${code}&quality=low${extra}`);
    await p.waitForSelector('.name-btn', { timeout: 20000 });
    await p.click(`.name-btn >> text=${name}`);
    await p.click('text=네, 맞아요');
    await p.waitForSelector('.color-dot', { timeout: 20000 });
    await p.click('text=마을로 들어가기');
    await p.waitForTimeout(1500);
    await p.click('text=시작하기').catch(() => {});
    return p;
  }
  async function send(p, text, friend) {
    await p.evaluate(() => { const x = window.__xmas; x.state.basket = ['bear', 'cocoa']; x.state.draft.to = ''; x.state.draft.text = ''; x.state.draft.wrap = 'mint'; });
    await p.evaluate(() => window.__xmas.enterPost());
    await p.waitForSelector('.sheet.post.open', { timeout: 10000 });
    await p.click('.sheet.post .cta >> text=다음 · 편지 쓰기');
    if (friend) await p.click(`.friend-btn:has-text("${friend}")`);
    else await p.waitForSelector('.assigned:not(.wait)', { timeout: 10000 });
    await p.fill('[aria-label="편지 내용"]', text);
    await p.click('.sheet.post .cta >> text=다음 · 확인하기');
    await p.click('.sheet.post .cta >> text=우체통에 넣기');
    await p.waitForSelector('.sheet.post >> text=선물을 보냈어요', { timeout: 15000 });
    await p.click('text=마을로 돌아가기');
    await p.waitForTimeout(1200);
  }

  // ── 마니또 학급
  const t = await teacherCreate('마니또반', ['가람', '나래', '다온'], 'manito');
  await t.click('text=🎲 짝 정하기');
  await t.waitForSelector('.kid .pair', { timeout: 10000 });
  const code = t._code;
  const kids = { 가람: await join(code, '가람', 'A'), 나래: await join(code, '나래', 'B'), 다온: await join(code, '다온', 'C') };
  const assign = {};
  for (const n of Object.keys(kids)) {
    await kids[n].waitForSelector('.partner:not(.hidden)', { timeout: 10000 });
    assign[n] = (await kids[n].textContent('.partner')).replace('🤫 마니또 → ', '').trim();
    await send(kids[n], `${assign[n]}에게, ${n}가 보내는 비밀 편지!`);
  }
  const giverOf = Object.fromEntries(Object.entries(assign).map(([g, r]) => [r, g]));
  // 전자칠판(선생님 PIN으로 열기)
  const b = await pageFor({ width: 1600, height: 900 }); watch(b, '전자칠판'); b._code = code;
  await b.goto(`${base}board.html?c=${code}${extra}`);
  // 전자칠판은 다른 기기라 처음 한 번 PIN을 넣어요
  await b.waitForSelector('.b-login, .b-open', { timeout: 40000 });
  if (await b.isVisible('.b-login')) {
    await b.fill('.b-login input[name=pin]', '246810');
    await b.click('.b-login .cta');
  }
  await b.waitForSelector('.b-open', { timeout: 40000 });
  await b.waitForTimeout(2500);
  ok((await b.textContent('.b-count')).includes('3개'), '전자칠판: 트리 아래 선물 ' + await b.textContent('.b-count'));
  await b.screenshot({ path: `${outDir}/m7-board.png` });
  // 열기 → 확인 창(모두 받음) → 지금 열기
  await b.click('.b-open', { force: true });
  await b.waitForSelector('.ow-card', { timeout: 5000 });
  ok((await b.textContent('.ow-card')).includes('모두 선물을 받았어요'), '열기 전 확인: 모두 받았어요');
  await b.click('.ow-card >> text=지금 열기');
  await kids['가람'].waitForSelector('.countdown', { timeout: 8000 });
  ok(true, '학생 화면에 카운트다운이 떠요');
  await b.waitForSelector('.countdown.big', { timeout: 5000 });
  await b.waitForTimeout(1500);
  await b.screenshot({ path: `${outDir}/m7-board-count.png` });
  await kids['가람'].waitForSelector('.sock:not(.hidden)', { timeout: 15000 });
  ok(true, '🧦 양말이 떠요');
  await kids['가람'].waitForTimeout(2500);
  await kids['가람'].screenshot({ path: `${outDir}/m7-sock.png` });
  // 열린 뒤에는 새 선물을 못 보내요
  await kids['가람'].evaluate(() => { window.__xmas.state.basket = ['star']; });
  await kids['가람'].evaluate(() => window.__xmas.enterPost());
  await kids['가람'].waitForSelector('.sheet.post >> text=선물 열기가 시작됐어요', { timeout: 10000 });
  ok(true, '열린 뒤에는 새 선물을 못 보내요');
  await kids['가람'].click('.sheet.post .cta');
  await kids['가람'].waitForTimeout(1500);
  // 양말 → 선물 열기 화면 → 상자 톡
  const A = kids['가람'];
  await A.click('.sock');
  await A.waitForSelector('.gv-hint', { timeout: 10000 });
  await A.waitForTimeout(800);
  await A.screenshot({ path: `${outDir}/m7-box.png` });
  await A.mouse.click(640, 420);
  await A.waitForSelector('.manito', { timeout: 8000 });
  ok((await A.textContent('.manito').catch(() => '')).includes('나의 마니또는'), '"나의 마니또는…?" 두구두구');
  const whoEl = await A.waitForSelector('.manito .who', { timeout: 8000 });
  const who = (await whoEl.textContent()).trim();
  await A.screenshot({ path: `${outDir}/m7-manito.png` });
  ok(who.includes(giverOf['가람']), `마니또 공개: ${who} (정답 ${giverOf['가람']})`);
  await A.waitForSelector('.gv-letter .letter-card', { timeout: 8000 });
  await A.waitForTimeout(1200);
  const letter = await A.textContent('.gv-letter');
  ok(letter.includes(`가람에게, ${giverOf['가람']}가 보내는 비밀 편지!`), '편지 내용이 보여요');
  ok((await A.textContent('.gv-items')).includes('곰 인형'), '선물 카드(곰 인형·핫초코)가 솟아올라요');
  await A.screenshot({ path: `${outDir}/m7-letter.png` });
  await A.click('.gv-nav .cta');
  await A.waitForTimeout(1200);
  ok((await A.textContent('.sock')).includes('다시 보기'), '다 열면 양말이 "다시 보기"로 바뀌어요');
  // 기록 카드
  await b.waitForSelector('text=📜 우리 반 기록 카드', { timeout: 8000 });
  await b.click('text=📜 우리 반 기록 카드');
  await b.waitForSelector('.rc', { timeout: 5000 });
  const rc = (await b.textContent('.rc')).replace(/\s+/g, '');
  ok(rc.includes('3주고받은선물') && rc.includes('곰인형'), '학급 기록 카드: ' + rc.slice(0, 80));
  await b.waitForTimeout(800);
  await b.screenshot({ path: `${outDir}/m7-record.png` });
  await b.click('.b-record');
  await t.click('text=🗑 학급 데이터 지우기'); await t.click('.wipe-modal >> text=전체 삭제'); await t.fill('.wipe-modal input[aria-label="입장 코드 확인"]', (await t.textContent('.t-card .big-code')).trim()); await t.click('.wipe-modal >> text=🗑 학급 전체 지우기');
  await t.waitForSelector('input[name=name]', { timeout: 10000 });
  for (const p of Object.values(kids)) await p.close();
  await b.close();

  // ── 0명 경고 → 산타 선생님 선물 놓고 열기
  const t2 = await teacherCreate('경고반', ['하나', '두리', '세나'], 'choose');
  const H = await join(t2._code, '하나', 'H');
  await send(H, '두리야 고마워', '두리');
  await t2.waitForTimeout(1200);
  await t2.click('.t-card >> text=🎁 선물 열기');
  await t2.waitForSelector('.ow-card', { timeout: 5000 });
  const warn = await t2.textContent('.ow-card');
  ok(warn.includes('2명') && warn.includes('하나') && warn.includes('세나'), '0명 경고: ' + warn.replace(/\s+/g, ' ').slice(0, 60));
  await t2.screenshot({ path: `${outDir}/m7-warn.png` });
  await t2.click('.ow-card >> text=산타 선생님 선물 놓고 열기');
  await H.waitForSelector('.sock:not(.hidden)', { timeout: 20000 });
  await t2.waitForTimeout(1500);
  const st = (await t2.textContent('.stats')).replace(/\s+/g, '');
  ok(st.includes('0아직못받음'), '산타 선생님 선물로 0명이 된 뒤 열렸어요 — ' + st);
  await H.click('.sock');
  await H.waitForSelector('.gv-hint', { timeout: 10000 });
  await H.keyboard.press('Enter');
  await H.waitForSelector('.gv-letter', { timeout: 10000 });
  ok((await H.textContent('.gv-letter')).includes('산타 선생님'), '엔터로도 열려요 + 보낸 사람 🎅 산타 선생님');
  await t2.click('text=🗑 학급 데이터 지우기'); await t2.click('.wipe-modal >> text=전체 삭제'); await t2.fill('.wipe-modal input[aria-label="입장 코드 확인"]', (await t2.textContent('.t-card .big-code')).trim()); await t2.click('.wipe-modal >> text=🗑 학급 전체 지우기');
  await t2.waitForSelector('input[name=name]', { timeout: 10000 });
  console.log(errors.length ? 'ERR\n' + errors.join('\n') : '오류 없음');
  await browser.close();
})();
