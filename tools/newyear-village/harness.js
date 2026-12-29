// 시험용 가짜 기기: 브라우저 없이 앱을 그대로 돌리고 화면을 그림으로 뽑아요(@napi-rs/canvas).
const fs = require('fs'), path = require('path'), vm = require('vm');
const { createCanvas, Image, Path2D, GlobalFonts } = require('@napi-rs/canvas');
const APP = process.env.NYAPP || path.join(__dirname, '../../newyear-village'), FONT = path.join(__dirname, '../../newyear-village/fonts');
for (const f of fs.readdirSync(FONT)) if (/woff2$/.test(f)) GlobalFonts.registerFromPath(path.join(FONT, f), f.startsWith('title') ? 'HanokVillageTitle' : 'HanokVillageText');
const files = [...fs.readFileSync(APP + '/index.html', 'utf8').matchAll(/<script src="(js\/[^"]+)"/g)].map((m) => m[1]).filter((f) => !/qrcode/.test(f));
const baked = {}; // 구운 그림은 한 번만 읽어요
async function bake(n) { if (!baked[n]) { const im = new Image(); const p = new Promise((ok, no) => { im.onload = ok; im.onerror = no; }); im.src = fs.readFileSync(path.join(APP, n)); await p; baked[n] = im; } return baked[n]; }
exports.device = async (o = {}) => {
  const d = { w: o.w || 1280, h: o.h || 800, dpr: o.dpr || 1, errors: [], pend: 0, now: 1000, els: {}, on: {} };
  const store = (m = new Map()) => ({ getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m });
  const mkEl = (id) => { const e = { id, style: {}, hidden: true, textContent: '', value: '', focus() {}, blur() {}, remove() {}, addEventListener() {}, querySelector: () => null }; return e; };
  const cv = createCanvas(d.w, d.h); cv.addEventListener = () => {}; Object.defineProperty(cv, 'style', { value: {} });
  class Img { set src(v) { this._s = v; d.pend++; (async () => { try { if (v.startsWith('data:')) { const im = new Image(); const p = new Promise((ok, no) => { im.onload = ok; im.onerror = no; }); im.src = (/;base64,/.test(v.slice(0, 60)) ? Buffer.from(v.slice(v.indexOf(',') + 1), 'base64') : Buffer.from(decodeURIComponent(v.slice(v.indexOf(',') + 1)))); await p; this.im = im; } else this.im = await bake(v); this.width = this.im.width; this.height = this.im.height; d.pend--; this.onload && this.onload(); } catch (e) { d.pend--; d.errors.push('image ' + String(v).slice(0, 80) + ' ' + e); this.onerror && this.onerror(e); } })(); } get src() { return this._s; } }
  const wrap = (c) => { const x = c.getContext('2d'); if (x._w) return x; x._w = 1; const di = x.drawImage.bind(x); x.drawImage = (im, ...a) => di(im instanceof Img ? im.im : im, ...a); const cp = x.createPattern.bind(x); x.createPattern = (im, r) => cp(im instanceof Img ? im.im : im, r); return x; }; wrap(cv);
  const doc = { hidden: false, documentElement: {}, fonts: null, getElementById: (id) => (id === 'cv' ? cv : (d.els[id] = d.els[id] || mkEl(id))), createElement: (t) => { if (t === 'canvas') { const c = createCanvas(1, 1); const g = c.getContext.bind(c); c.getContext = () => { const x = g('2d'); if (!x._w) { x._w = 1; const di = x.drawImage.bind(x); x.drawImage = (im, ...a) => di(im instanceof Img ? im.im : im, ...a); } return x; }; return c; } return mkEl(t); } };
  const url = new URL(o.url || 'http://localhost/class-quiz/newyear-village/');
  const win = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, URLSearchParams, URL, Math, JSON, Date, encodeURIComponent, decodeURIComponent, Path2D, Image: Img, document: doc, innerWidth: d.w, innerHeight: d.h, devicePixelRatio: d.dpr, localStorage: o.local || store(), sessionStorage: o.session || store(), location: url, history: { replaceState: (a, b, u) => { url.search = ''; } }, navigator: { maxTouchPoints: o.touch ? 5 : 0, clipboard: { writeText: (t) => { d.clip = t; return Promise.resolve(); } } }, addEventListener: (n, f) => { (d.on[n] = d.on[n] || []).push(f); }, requestAnimationFrame: () => 0, getComputedStyle: () => ({ getPropertyValue: () => '0px' }), SpeechSynthesisUtterance: function () {} };
  if (o.touch) win.ontouchstart = null; win.window = win; win.globalThis = win; vm.createContext(win); win.NY = { manual: true, noSW: true, ...(o.NY || {}) };
  if (process.env.NYONE) { const one = [...fs.readFileSync(process.env.NYONE, 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).filter((c) => !/^\s*var QRCode/.test(c)); one.forEach((c, i) => { try { vm.runInContext(c, win, { filename: 'one' + i }); } catch (e) { d.errors.push(i + ': ' + e.stack); } }); } else for (const f of files) try { vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), win, { filename: f }); } catch (e) { d.errors.push(f + ': ' + e.stack); }
  const NY = d.NY = win.NY; d.win = win; d.cv = cv; d.G = NY.G; d.U = NY.U; if (d.errors.length) throw new Error(d.errors.join('\n'));
  d.idle = async () => { for (let i = 0; i < 400 && d.pend; i++) await new Promise((r) => setTimeout(r, 4)); await new Promise((r) => setImmediate(r)); };
  // sec초 동안 돌리기. fps 낮게 돌려도 결과는 같아요
  d.run = async (sec = .1, fps = 20) => { const n = Math.max(1, Math.round(sec * fps)); for (let i = 0; i < n; i++) { d.now += 1000 / fps; try { d.G.frame(d.now); } catch (e) { d.errors.push(e.stack); throw e; } if (d.pend) await d.idle(); else if (i % 10 === 9) await new Promise((r) => setImmediate(r)); } };
  d.shot = async (f) => { await d.run(.1); await d.idle(); await d.run(.05); fs.writeFileSync(f, cv.toBuffer('image/jpeg', 88)); };
  d.press = async (id, hold = .05) => { if (!d.U.at(id)) await d.run(.15); const h = d.U.at(id); if (!h) throw new Error('버튼이 없어요: ' + id + ' / 있는 것: ' + d.U.ids().join(' ')); const x = h.x + h.w / 2, y = h.y + h.h / 2; d.U.down(x, y, 9); await d.run(hold); d.U.up(x, y, 9); await d.run(.1); };
  d.key = (k, down = true) => { for (const f of d.on[down ? 'keydown' : 'keyup'] || []) f({ key: k, code: /^[a-z]$/.test(k) ? 'Key' + k.toUpperCase() : '', preventDefault() {} }); };
  d.type = async (v) => { d.els['ask-in'].value = v; d.els.ask.onsubmit({ preventDefault() {} }); await d.run(.1); };
  if (o.before) o.before(d);
  await NY.boot(); await d.run(.1); return d;
};
