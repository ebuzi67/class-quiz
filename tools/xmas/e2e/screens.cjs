// 화면 크기 점검: 여러 기기 크기에서 주요 화면이 잘리지 않는지 (가로 스크롤 없음, 주요 버튼이 화면 안에 있음)
const { chromium } = require('playwright');
const DEVICES = [
  ['아이패드 가로', 1180, 820], ['아이패드 세로', 820, 1180], ['갤럭시탭 가로', 1280, 800], ['갤럭시탭 세로', 800, 1280],
  ['노트북', 1366, 768], ['전자칠판', 1920, 1080], ['휴대폰', 390, 844],
];
(async () => {
  const [base, outDir] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let fails = 0;
  const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
  for (const [label, w, h] of DEVICES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: w < 1300 });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e)));
    // 화면 안에 있고 가로 스크롤이 없는지
    const check = async (name, sel, scrollPage = false) => {
      const r = await p.evaluate(({ sel, scrollPage }) => {
        const se = document.scrollingElement;
        const els = [...document.querySelectorAll(sel)].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed');
        const out = els.map((e) => e.getBoundingClientRect()).filter((b) => b.width > 0 && (b.left < -1 || b.right > innerWidth + 1 || (!scrollPage && (b.bottom > innerHeight + 1 || b.top < -1))));
        return { hscroll: se.scrollWidth > innerWidth + 1, found: els.length, out: out.length };
      }, { sel, scrollPage });
      ok(!r.hscroll, `${label} · ${name}: 가로 스크롤`);
      ok(r.found > 0, `${label} · ${name}: ${sel} 없음`);
      ok(r.out === 0, `${label} · ${name}: ${sel}이(가) 화면 밖으로 나감`);
      await p.screenshot({ path: `${outDir}/${label.replace(/\s/g, '_')}-${name}.png` });
    };
    // 입장(코드) — 연습 모드
    await p.goto(`${base}?practice=1&quality=low`);
    await p.waitForSelector('.code-input', { timeout: 15000 });
    await check('입장', '.entry .card-in, .entry h1');
    // 마을 + HUD (혼자 시험 모드)
    await p.goto(`${base}?skip&quality=low`);
    await p.evaluate(() => localStorage.setItem('xmas-state-v1', JSON.stringify({ guideSeen: true, basket: ['cake', 'bear'] })));
    await p.reload();
    await p.waitForTimeout(1500);
    await check('마을', '.hud .round, .hud .action:not(.second):not(.hidden), .hud .chip-dark');
    await p.evaluate(() => window.__xmas.shop.open('toy'));
    await p.waitForTimeout(700);
    await check('가게', '.sheet.shop .cta, .sheet.shop .card');
    await p.evaluate(() => window.__xmas.shop.sheet.close(true));
    await p.evaluate(() => window.__xmas.enterPost());
    await p.waitForSelector('.sheet.post.open', { timeout: 10000 });
    await p.waitForTimeout(500);
    await check('포장', '.sheet.post .cta, .swatch');
    await p.click('.sheet.post .cta');
    await p.waitForTimeout(300);
    await p.evaluate(() => { const s = document.querySelector('.sheet.post'); s.scrollTop = s.scrollHeight; });
    await p.waitForTimeout(300);
    await check('편지', '.sheet.post .cta, .letter');
    // 선물 열기 화면 (혼자 모드에서 바로 띄우기)
    await p.evaluate(() => { const x = window.__xmas; x.post.sheet.close(true); x.exitPost(); });
    await p.waitForTimeout(800);
    await p.evaluate(() => { const x = window.__xmas; x.giftScene.fit(innerWidth / innerHeight); x.viewer.show([{ gid: 'g1', gift: { wrap: 'plaid', ribbon: 'gold' }, letter: { from: 'd1', items: ['bear', 'cocoa', 'star'], paper: 'snow', font: 'hand', seal: 'star', text: '한 학기 동안 고마웠어! 2학기에도 같이 놀자. 방학 잘 보내!' } }]); });
    await p.evaluate(() => { const x = window.__xmas; Object.defineProperty(x, '_p', { value: 1 }); });
    await p.evaluate(() => { window.__xmas.viewer.render(true); });
    await p.waitForTimeout(1200);
    await check('선물열기', '.gv-letter .letter-card, .gv-item, .gv-nav .cta');
    // 선생님 화면 (학급 만들기 폼)
    await p.goto(`${base}teacher.html?practice=1`);
    await p.waitForSelector('input[name=name]', { timeout: 10000 });
    await check('선생님', '.t-form .cta, .t-form textarea', true); // 선생님 화면은 아래로 스크롤하는 페이지
    ok(errs.length === 0, `${label}: 오류 ${errs.join(' / ')}`);
    console.log(`${label} (${w}×${h}) 점검 끝`);
    await ctx.close();
  }
  console.log(fails ? `${fails}개 문제` : '모든 크기에서 잘리지 않아요');
  await browser.close();
})();
