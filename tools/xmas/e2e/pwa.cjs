// 설치·서비스 워커·오프라인 점검 (저장소 위 폴더를 웹 서버로 열고 /class-quiz/ 주소로 확인)
// 실행 예: (cd /home/user && python3 -m http.server 8765) 후 node e2e/pwa.cjs http://127.0.0.1:8765/class-quiz/
const { chromium } = require('playwright');
(async () => {
  const [site] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 } });
  let fails = 0;
  const ok = (c, m) => { if (!c) fails++; console.log(c ? 'OK ' : 'FAIL', m); };
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  // 1) 전체 메뉴에 카드
  await p.goto(site);
  const card = p.locator('a.card[href="xmas/"]');
  ok(await card.count() === 1 && (await card.textContent()).includes('우리 반 눈꽃마을'), '전체 메뉴에 "우리 반 눈꽃마을" 카드');
  ok(await p.evaluate(() => document.querySelector('a.card[href="xmas/"] img').naturalWidth > 0), '카드 아이콘이 보여요');
  // 2) 눈꽃마을 열기
  await card.click();
  await p.waitForURL(/\/xmas\/$/);
  await p.waitForSelector('.code-input, .entry', { timeout: 20000 });
  const sess = await ctx.newCDPSession(p);
  const man = await sess.send('Page.getAppManifest');
  const mj = JSON.parse(man.data || '{}');
  ok(man.errors.length === 0, '매니페스트 오류 없음 ' + JSON.stringify(man.errors));
  ok(mj.id === '/class-quiz/xmas/' && mj.start_url === './' && mj.scope === './', `id·start_url·scope: ${mj.id} ${mj.start_url} ${mj.scope}`);
  // 서비스 워커 범위
  await p.waitForFunction(() => navigator.serviceWorker.controller || navigator.serviceWorker.getRegistration().then((r) => r && r.active), null, { timeout: 20000 });
  await p.waitForTimeout(1500);
  const regs = await p.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).map((r) => r.scope));
  ok(regs.some((s) => s.endsWith('/class-quiz/xmas/')), '서비스 워커 범위 /class-quiz/xmas/ : ' + regs.join(', '));
  const inst = await sess.send('Page.getInstallabilityErrors');
  ok(inst.installabilityErrors.length === 0, '설치 가능(오류 없음) ' + JSON.stringify(inst.installabilityErrors.map((e) => e.errorId)));
  const caches = await p.evaluate(async () => (await window.caches.keys()));
  ok(caches.some((k) => k.startsWith('xmas-')), '저장소 이름이 xmas-로 시작: ' + caches.join(', '));
  // 3) 오프라인: 끊고 새로고침해도 입장 화면이 떠요 (실시간 연결은 인터넷이 필요해요)
  await p.reload();
  await p.waitForTimeout(1500);
  await ctx.setOffline(true);
  await p.reload();
  await p.waitForTimeout(2500);
  ok(await p.evaluate(() => !!document.querySelector('#scene canvas') && document.title.includes('눈꽃마을')), '인터넷이 끊겨도 앱 화면이 열려요');
  for (const page of ['teacher.html', 'board.html']) {
    const r = await p.goto(site + 'xmas/' + page).catch(() => null);
    ok(r && r.ok(), `오프라인에서도 ${page}가 열려요`);
  }
  await ctx.setOffline(false);
  // 4) 루트 메뉴의 서비스 워커는 xmas 파일을 맡지 않아요
  const rootSw = await (await fetch(site + 'sw.js')).text();
  ok(!/xmas\/(index|teacher|assets)/.test(rootSw) && rootSw.includes('./xmas/icons/icon-192.png'), '전체 메뉴 서비스 워커는 카드 아이콘만 저장(앱 파일은 안 맡음)');
  ok(errs.length === 0, '페이지 오류 없음 ' + errs.join(' / '));
  console.log(fails ? `${fails}개 실패` : '모두 통과');
  await browser.close();
})();
