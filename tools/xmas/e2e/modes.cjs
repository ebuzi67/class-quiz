// 받는 친구 3모드 + 보호 장치 점검 (기본: 연습 모드, REAL=1이면 진짜 Firebase, 3번째 인자 '&emu=1'이면 에뮬레이터)
const { chromium } = require('playwright');
(async () => {
  const [base, outDir, extraArg = ''] = process.argv.slice(2);
  const extra = process.env.REAL ? '&real=1' : (extraArg || '&practice=1');
  const separate = !!process.env.REAL || extra.includes('emu');
  const q = (pre) => `${pre}${extra}`;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageFor = async () => (separate ? (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage() : ctx.newPage());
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
  // 우체국에서 포장 → 편지 단계까지 가서 받는 친구 칸을 보여 줘요
  async function openLetter(p) {
    await p.evaluate(() => { const x = window.__xmas; x.state.basket = ['cake']; x.state.draft.to = ''; x.state.draft.text = ''; });
    await p.evaluate(() => window.__xmas.enterPost());
    await p.waitForSelector('.sheet.post.open', { timeout: 10000 });
    await p.waitForTimeout(400);
    if (await p.isVisible('.sheet.post .cta >> text=다음 · 편지 쓰기')) await p.click('.sheet.post .cta >> text=다음 · 편지 쓰기');
    await p.waitForTimeout(300);
  }
  async function finishSend(p) {
    await p.fill('[aria-label="편지 내용"]', '고마워!');
    await p.click('.sheet.post .cta >> text=다음 · 확인하기');
    await p.click('.sheet.post .cta >> text=우체통에 넣기');
    await p.waitForSelector('.sheet.post >> text=선물을 보냈어요', { timeout: 15000 });
    await p.click('text=마을로 돌아가기');
    await p.waitForTimeout(1200);
  }
  // 이름 칸(.nm)으로 학생 카드 찾기 (짝 표시 "→ 이름" 때문에 다른 카드가 잡히지 않게)
  const kidCard = (t, name) => t.locator('.kid', { has: t.locator('.nm', { hasText: new RegExp(`^${name}(오늘 결석)?$`) }) });
  const statsOf = async (t) => (await t.textContent('.stats')).replace(/\s+/g, '');

  // ── A. 무작위: 4명 중 1명 결석 → 짝 정하기 → 모두 짝에게 보내기 → 0명
  {
    const t = await teacherCreate('무작위반', ['가람', '나래', '다온', '라희'], 'random');
    await kidCard(t, '라희').locator('text=결석').click();
    await t.waitForTimeout(500);
    await t.click('text=🎲 짝 정하기');
    await t.waitForSelector('.kid .pair', { timeout: 10000 });
    const pairs = await t.$$eval('.kid', (els) => els.map((e) => [e.querySelector('.nm').firstChild.nextSibling?.textContent || e.querySelector('.nm').textContent, e.querySelector('.pair')?.textContent || '']));
    const map = Object.fromEntries(pairs.filter(([, p]) => p).map(([n, p]) => [n.replace('오늘 결석', '').trim(), p.replace('→', '').trim()]));
    const names = Object.keys(map);
    ok(names.length === 3 && !names.includes('라희'), '결석생을 뺀 3명만 짝이 생겨요 ' + JSON.stringify(map));
    ok(names.every((n) => map[n] !== n) && new Set(Object.values(map)).size === 3, '자기 자신 없음, 모두 1명씩 받아요');
    await t.screenshot({ path: `${outDir}/m6-teacher-random.png`, fullPage: true });
    const code = t._code;
    const kids = {};
    for (const [n, tag] of [['가람', 'A'], ['나래', 'B'], ['다온', 'C']]) kids[n] = await join(code, n, tag);
    await kids['가람'].waitForSelector('.partner:not(.hidden)', { timeout: 10000 });
    ok((await kids['가람'].textContent('.partner')).includes(map['가람']), '학생 화면에 짝 이름: ' + await kids['가람'].textContent('.partner'));
    for (const n of names) {
      const p = kids[n];
      await openLetter(p);
      ok((await p.textContent('.assigned')).includes(`${map[n]}에게 보내요`), `${n}: 받는 친구가 ${map[n]}로 정해져 있어요`);
      if (n === '가람') await p.screenshot({ path: `${outDir}/m6-student-assigned.png` });
      await finishSend(p);
    }
    await t.waitForTimeout(1500);
    const st = await statsOf(t);
    ok(st.includes('3/3선물보냄') && st.includes('0아직못받음'), '무작위: 모두 보냈고 못 받은 친구 0명 — ' + st);
    // 한 번 더 보내려고 하면 막혀요
    await kids['가람'].evaluate(() => { window.__xmas.state.basket = ['star']; });
    await kids['가람'].evaluate(() => window.__xmas.enterPost());
    await kids['가람'].waitForSelector('.sheet.post >> text=선물을 다 보냈어요', { timeout: 10000 });
    ok(true, '무작위: 한 명은 한 번만 보내요');
    await t.click('text=🗑 학급 데이터 지우기'); await t.click('.wipe-modal >> text=전체 삭제'); await t.fill('.wipe-modal input[aria-label="입장 코드 확인"]', (await t.textContent('.t-card .big-code')).trim()); await t.click('.wipe-modal >> text=🗑 학급 전체 지우기');
    await t.waitForSelector('input[name=name]', { timeout: 10000 });
    for (const p of Object.values(kids)) await p.close();
    await t.close();
  }

  // ── B. 직접 선택: 상한 1, 한 명당 1개 → 못 받은 친구 ⭐, 상한 친구 막힘, 채워주기, 산타 선생님
  {
    const t = await teacherCreate('직접선택반', ['가람', '나래', '다온', '라희'], 'choose');
    await t.selectOption('.rule-row:has-text("상한") select', '1');
    await t.waitForTimeout(500);
    const code = t._code;
    const A = await join(code, '가람', 'A');
    const B = await join(code, '나래', 'B');
    await openLetter(A);
    let first = await A.textContent('.friend-btn >> nth=0');
    ok(first.includes('아직 선물이 없어요'), '아직 못 받은 친구가 ⭐ 맨 위: ' + first.replace(/\s+/g, ' '));
    await A.click('.friend-btn:has-text("다온")');
    await finishSend(A);
    await openLetter(B);
    await B.waitForTimeout(800);
    const daon = B.locator('.friend-btn:has-text("다온")');
    ok(await daon.isDisabled() && (await daon.textContent()).includes('이미 선물이 많아요'), '상한(1개)에 닿은 친구는 고를 수 없어요');
    await B.screenshot({ path: `${outDir}/m6-student-choose.png` });
    await B.click('.friend-btn:has-text("가람")');
    await finishSend(B);
    await t.waitForTimeout(1200);
    let st = await statsOf(t);
    ok(st.includes('2아직못받음'), '못 받은 친구 2명(나래·라희) — ' + st);
    ok(await t.isVisible('.zero-banner'), '🔴 못 받은 친구 안내가 보여요');
    // 채워주기: 보낼 수 있는 학생이 없으면(가람·나래 다 보냄, 다온·라희는 0개 보냄) 다온·라희에게 알림
    await kidCard(t, '나래').locator('text=🙋 채워주기').click();
    await t.waitForTimeout(800);
    const C = await join(code, '다온', 'C');
    await C.waitForTimeout(1500);
    await openLetter(C);
    first = await C.textContent('.friend-btn >> nth=0');
    ok(first.includes('나래') && first.includes('선생님 추천'), '채워주기 받은 학생 화면에 추천 친구가 맨 위: ' + first.replace(/\s+/g, ' '));
    await C.click('.friend-btn:has-text("나래")');
    await finishSend(C);
    // 마지막 0개(라희)는 산타 선생님 선물
    await t.waitForTimeout(1200);
    await kidCard(t, '라희').locator('text=🎅 선물').click();
    await t.click('text=트리 아래에 놓기');
    await t.waitForTimeout(1500);
    st = await statsOf(t);
    ok(st.includes('0아직못받음'), '채워주기 + 산타 선생님 선물로 못 받은 친구 0명 — ' + st);
    ok((await t.textContent('.letters')).includes('🎅 산타 선생님 → 라희'), '편지 확인 칸에 산타 선생님 편지');
    // 편지 숨기기
    await t.click('.letter-row:has-text("가람 → 다온") >> text=숨기기');
    await t.waitForTimeout(600);
    ok(await t.isVisible('.letter-row.hidden-l'), '편지 숨기기');
    await t.screenshot({ path: `${outDir}/m6-teacher-choose.png`, fullPage: true });
    await t.click('text=🗑 학급 데이터 지우기'); await t.click('.wipe-modal >> text=전체 삭제'); await t.fill('.wipe-modal input[aria-label="입장 코드 확인"]', (await t.textContent('.t-card .big-code')).trim()); await t.click('.wipe-modal >> text=🗑 학급 전체 지우기');
    await t.waitForSelector('input[name=name]', { timeout: 10000 });
    await t.close();
  }

  // ── C. 짝을 정한 뒤 결석: 고리가 이어져요
  {
    const t = await teacherCreate('결석반', ['가', '나', '다', '라', '마'], 'manito');
    await t.click('text=🎲 짝 정하기');
    await t.waitForSelector('.kid .pair', { timeout: 10000 });
    await kidCard(t, '다').locator('text=결석').click();
    await t.waitForTimeout(1200);
    const pairs = await t.$$eval('.kid .pair', (els) => els.map((e) => e.textContent.replace('→', '').trim()));
    ok(pairs.length === 4 && !pairs.includes('다') && new Set(pairs).size === 4, '결석생이 빠져도 4명이 한 바퀴로 이어져요: ' + pairs.join(','));
    await kidCard(t, '다').locator('text=출석으로').click();
    await t.waitForTimeout(1200);
    const pairs2 = await t.$$eval('.kid .pair', (els) => els.map((e) => e.textContent.replace('→', '').trim()));
    ok(pairs2.length === 5 && new Set(pairs2).size === 5, '다시 출석하면 끼워져서 5명 모두 1개씩: ' + pairs2.join(','));
    await t.click('text=🗑 학급 데이터 지우기'); await t.click('.wipe-modal >> text=전체 삭제'); await t.fill('.wipe-modal input[aria-label="입장 코드 확인"]', (await t.textContent('.t-card .big-code')).trim()); await t.click('.wipe-modal >> text=🗑 학급 전체 지우기');
    await t.waitForSelector('input[name=name]', { timeout: 10000 });
  }
  console.log(errors.length ? 'ERR\n' + errors.join('\n') : '오류 없음');
  await browser.close();
})();
