// 화면 캡처: node e2e/shot.cjs <url> <out.png> [width] [height] [waitMs]
const { chromium } = require('playwright');
(async () => {
  const [url, out, w = 1568, h = 744, wait = 2500] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: +w, height: +h } });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(url);
  await page.waitForTimeout(+wait);
  await page.screenshot({ path: out });
  const info = await page.evaluate(() => document.getElementById('fps')?.textContent);
  console.log('info:', info, errors.length ? '\nERR: ' + errors.join('\n') : '');
  await browser.close();
})();
