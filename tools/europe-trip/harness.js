// 앱을 노드에서 돌려 보는 흉내 기기. 브라우저 대신 캔버스 꾸러미(@napi-rs/canvas)로 그려요.
// 준비: npm i @napi-rs/canvas 를 한 폴더에서 하고 그 폴더를 NODE_PATH로 알려 줘요. 글꼴은 FONTS=<Jua와 GowunDodum ttf가 있는 폴더>
const fs = require('fs'), vm = require('vm'), path = require('path'), { createCanvas, Path2D, GlobalFonts, DOMMatrix } = require('@napi-rs/canvas'), R = path.join(__dirname, '../../europe/trip');
if (process.env.FONTS) { const a = fs.readdirSync(process.env.FONTS), f = (n) => path.join(process.env.FONTS, a.find((x) => x.toLowerCase().includes(n))); GlobalFonts.registerFromPath(f('jua'), 'TripTitle'); GlobalFonts.registerFromPath(f('gowun'), 'TripText'); }
const html = fs.readFileSync(R + '/index.html', 'utf8'), SRC = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
class El {
  constructor(t) { this.tagName = t.toUpperCase(); this.style = {}; this.dataset = {}; this.kids = []; this.ev = {}; this.attr = {}; this.moved = 0; }
  append(...k) { for (const e of k) this.insertBefore(e, null); }
  insertBefore(e, at) { e.remove(); e.parent = this; const i = at ? this.kids.indexOf(at) : -1; i < 0 ? this.kids.push(e) : this.kids.splice(i, 0, e); }
  get children() { return this.kids; } get firstChild() { return this.kids[0] || null; } get nextSibling() { return this.parent?.kids[this.parent.kids.indexOf(this) + 1] || null; }
  remove() { if (this.parent) { this.parent.kids.splice(this.parent.kids.indexOf(this), 1); this.parent = null; this.moved++; } }      // 꽂아 둔 자리에서 한 번이라도 빠지면 moved가 올라가요
  setAttribute(k, v) { this.attr[k] = v; } addEventListener(k, f) { (this.ev[k] ||= []).push(f); } fire(k, e = {}) { for (const f of this.ev[k] || []) f({ target: this, preventDefault() {}, pointerId: 1, ...e }); } setPointerCapture() {}
}
exports.device = (o = {}) => {
  const d = { w: 1366, h: 768, dpr: 1, errors: [], sounds: [], ...o }, box = new Map(d.saved ? [['europe-trip.save.v1', d.saved]] : []), cv = createCanvas(10, 10); cv.addEventListener = () => {}; cv.getBoundingClientRect = () => ({ left: 0, top: 0 });
  const els = { c: cv, live: new El('div'), keys: new El('div'), meter: new El('p') }, win = new El('window'), raf = []; let now = 1000; const store = d.noStore ? { getItem() { throw new Error('막힘'); }, setItem() { throw new Error('막힘'); } } : { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) }; d.box = box;
  const ctx = { console, Math: Object.create(Math, { random: { value: (() => { let s = d.seed || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })() } }), Path2D, DOMMatrix, JSON, Date: d.date || Date, performance: { now: () => performance.now() }, setTimeout: (f, ms) => (d.timers ||= []).push([now + ms, f]), clearTimeout() {}, localStorage: store, navigator: {}, location: { hash: '', protocol: 'http:', href: '' }, innerWidth: d.w, innerHeight: d.h, devicePixelRatio: d.dpr, matchMedia: () => ({ matches: !!d.calm, addEventListener() {} }), requestAnimationFrame: (f) => raf.push(f), addEventListener: win.addEventListener.bind(win) };
  ctx.document = { createElement: (t) => (t === 'canvas' ? createCanvas(1, 1) : new El(t)), getElementById: (i) => els[i], addEventListener() {}, fonts: { load: () => Promise.resolve() }, activeElement: null, hidden: false, head: { append: (s) => { d.asked = (d.asked || 0) + 1; if (d.net && !d.net(s.src, d.asked)) { setImmediate(() => s.onerror()); return; } try { vm.runInContext(fs.readFileSync(path.join(R, s.src), 'utf8'), ctx, { filename: s.src }); } catch (e) { d.errors.push(s.src + ': ' + e.stack); } setImmediate(() => s.onload()); } } };
  ctx.window = ctx; vm.createContext(ctx); const code = d.page ? [...fs.readFileSync(d.page, 'utf8').matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)].map((m, i) => ['한 장 ' + i, m[1]]) : SRC.map((f) => [f, fs.readFileSync(path.join(R, f), 'utf8')]); for (const [f, c] of code) { try { vm.runInContext(c, ctx, { filename: f }); } catch (e) { d.errors.push(f + ': ' + e.stack); } } d.get = (s) => vm.runInContext(s, ctx); d.cv = cv; d.ctx = ctx;
  const SN = d.get('Snd'); SN.play = (k) => d.sounds.push(k); SN.say = (t, l) => { d.said = [t, l]; return true; }; SN.wake = () => {};
  d.tick = (ms) => { now += ms; for (const t of (d.timers || []).filter((x) => x[0] <= now)) { d.timers.splice(d.timers.indexOf(t), 1); t[1](); } for (const f of raf.splice(0)) { try { f(now); } catch (e) { d.errors.push(e.stack); raf.push(f); } } };
  d.run = async (s, step = 40) => { for (let i = 0; i < s * 1000 / step; i++) { d.tick(step); if (i % 4 === 0) await new Promise((r) => setImmediate(r)); } };
  // 종이를 다 오릴 때까지 기다리기
  d.until = async (f, max = 60) => { for (let i = 0; i < max * 25; i++) { d.tick(40); await new Promise((r) => setImmediate(r)); if (f()) return true; } return false; };
  d.ids = () => d.get('UI').hits.map((q) => q.id); d.at = (id) => d.get('UI').hits.find((q) => q.id === id); d.btn = (id) => els.keys.kids.find((b) => b.dataset.id === id);
  // 진짜 마우스처럼 누르기: 단추 한가운데를 누르고 0.12초 뒤에 떼요. 그 사이에 단추가 화면에서 빠졌다 다시 꽂히거나, 커서 밑에서 달아나거나, 다른 단추에 가려 있으면 브라우저가 click을 보내지 않으니 여기서도 보내지 않아요
  // d.touch 를 켜면 손가락처럼: 뗀 자리의 맨 위 단추가 click을 받아요
  d.top = (x, y) => els.keys.kids.findLast((b) => { const [l, t, w, h] = ['left', 'top', 'width', 'height'].map((k) => parseFloat(b.style[k])); return x >= l && x < l + w && y >= t && y < t + h; });
  d.press = async (id, ms = d.touch ? 70 : 120) => {
    const b = d.btn(id); if (!b) { d.errors.push('단추 없음 ' + id + ' [' + d.ids().join(' ') + ']'); return false; } if (b.disabled) { d.errors.push('꺼진 단추 ' + id); return false; }
    const x = parseFloat(b.style.left) + parseFloat(b.style.width) / 2, y = parseFloat(b.style.top) + parseFloat(b.style.height) / 2, seen = d.top(x, y); if (seen !== b) { d.errors.push('가려진 단추 ' + id + ' 위에 ' + seen?.dataset.id); return false; }
    const own = b.q.press || b.q.hold, at = { clientX: x, clientY: y }, was = b.moved; b.fire('pointerdown', at); win.fire('pointerdown', { target: b, ...at }); for (let i = 0; i < ms; i += 20) d.tick(20); const up = d.top(x, y), good = d.touch ? up : up === b && b.moved === was && b; b.fire('pointerup', at); win.fire('pointerup', { target: up || cv, ...at });
    if (good) good.fire('click', at); else if (!own) { d.errors.push('눌러도 안 먹는 단추 ' + id); return false; } await d.run(.12); return true;
  };
  d.hold = async (id, s) => { const b = d.btn(id); b.fire('pointerdown'); await d.run(s); b.fire('pointerup'); await d.run(.1); };
  d.key = (k, up) => win.fire(up ? 'keyup' : 'keydown', { key: k }); d.point = (t, x, y) => win.fire('pointer' + t, { target: cv, clientX: x, clientY: y });
  d.shot = (f) => fs.writeFileSync(f, f.endsWith('png') ? cv.toBuffer('image/png') : cv.toBuffer('image/jpeg', 86)); d.resize = (w, h) => { ctx.innerWidth = w; ctx.innerHeight = h; win.fire('resize'); };
  return d;
};
