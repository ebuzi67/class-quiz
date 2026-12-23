/* 앱 전체를 브라우저 없이 돌려요. 진짜 js 파일을 그대로 쓰고, 화면·소리·손가락은 흉내 내요.
   CANVAS=<@napi-rs/canvas 폴더> 를 주면 그림까지 진짜로 그려서 shot()으로 저장할 수 있어요. */
const fs = require('fs'), path = require('path'), vm = require('vm'), APP = path.join(__dirname, '../../volleyball/');
const FILES = [...fs.readFileSync(APP + 'index.html', 'utf8').matchAll(/src="js\/(\w+)\.js"/g)].map(m => m[1]);
const lib = process.env.CANVAS ? require(process.env.CANVAS) : null; if (lib) for (const [n, k] of [['title', 'VBTitle'], ['text', 'VBText']]) if (process.env['FONT_' + n]) lib.GlobalFonts.registerFromPath(process.env['FONT_' + n], k); else lib.GlobalFonts.registerFromPath(APP + 'fonts/' + n + '.woff2', k);
let texts = null; // 화면에 쓴 글을 모아요
function fakeCtx() { const o = { font: '20px x', measureText: s => ({ width: [...String(s)].reduce((a, c) => a + (/[가-힣]/.test(c) ? 0.92 : 0.5), 0) * parseFloat(o.font) }) }; return new Proxy(o, { get: (t, k) => k in t ? t[k] : k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern' ? () => ({ addColorStop() { } }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => { }, set: (t, k, v) => { t[k] = v; return true; } }); }
function newCanvas(w, h) { if (lib) return lib.createCanvas(w, h); const g = fakeCtx(), c = { width: w, height: h, getContext: () => g }; return c; }
module.exports = async function (W, H, o) {
  o = o || {}; const L = {}, DL = {}, CL = {}, add = m => (t, f) => { (m[t] = m[t] || []).push(f); }, el = () => ({ style: {}, textContent: '' }), store = o.store || {}, snd = { n: 0 }, out = { errors: [] }; let raf = null;
  const fin = v => { if (!isFinite(v)) throw Error('소리 값 ' + v); }, par = () => ({ value: 0, setValueAtTime(v, t) { fin(v); fin(t); }, exponentialRampToValueAtTime(v, t) { if (!(v > 0)) throw Error('소리 램프 ' + v); fin(t); }, linearRampToValueAtTime() { }, setTargetAtTime() { } }), nd = () => ({ gain: par(), frequency: par(), Q: par(), threshold: par(), knee: par(), ratio: par(), attack: par(), release: par(), connect(x) { return x; }, start() { snd.n++; }, stop() { } });
  class AC { constructor() { this.currentTime = 1; this.state = 'running'; this.sampleRate = 8000; this.destination = {}; } createGain() { return nd(); } createOscillator() { return nd(); } createBufferSource() { return nd(); } createBiquadFilter() { return nd(); } createDynamicsCompressor() { return nd(); } createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; } resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); } }
  const cv = newCanvas(W, H), bang = () => { throw Error('저장 막힘'); }; Object.assign(cv, { style: {}, addEventListener: add(CL), setPointerCapture() { }, getBoundingClientRect: () => ({ left: 0, top: 0, width: ctx.innerWidth, height: ctx.innerHeight }) });
  const ctx = { console, Math, Date, JSON, setTimeout, clearTimeout, Promise, AudioContext: AC, innerWidth: W, innerHeight: H, devicePixelRatio: o.dpr || 1, addEventListener: add(L), requestAnimationFrame: f => { raf = f; }, navigator: { maxTouchPoints: o.touch ? 5 : 0 }, location: { protocol: 'file:' }, matchMedia: () => ({ matches: !!o.touch }), localStorage: o.nostore ? { getItem: bang, setItem: bang, removeItem: bang } : { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } }, document: { getElementById: i => i === 'game' ? cv : el(), addEventListener: add(DL), querySelector: () => null, createElement: () => newCanvas(1, 1), hidden: false } };
  ctx.window = ctx; ctx.VB = { newCanvas }; vm.createContext(ctx); for (const f of FILES) vm.runInContext(fs.readFileSync(APP + 'js/' + f + '.js', 'utf8'), ctx, { filename: f + '.js' });
  const VB = ctx.VB; VB.loadImages = (p, done) => { p(1); done([]); }; for (const n of VB.IMGS) { const b = fs.readFileSync(APP + 'img/' + n + '.webp'); VB.Img[n] = lib ? await lib.loadImage(b) : size(b); } VB.Img.ready = true;
  VB.App.start(); for (let i = 0; i < 100 && !VB.App.ready; i++) await new Promise(z => setTimeout(z, 5));
  let t = 0; const T = Object.assign(out, {
    VB, A: VB.App, ctx, L, cv, store, snd,
    frame(n, ms) { for (let i = 0; i < (n || 1); i++) { t += ms || 1000 / 60; const f = raf; raf = null; if (!f) throw Error('화면이 멈췄어요'); f(t); } },
    run(n) { const d = VB.App.draw; VB.App.draw = () => { }; try { T.frame(n); } finally { VB.App.draw = d; } }, // 그리지 않고 계산만
    ev(type, x, y, id, raw) { const V = VB.View, e = { type, clientX: raw ? x : (x + V.ox) * V.s + V.px, clientY: raw ? y : (y + V.oy) * V.s + V.py, pointerId: id || 1, pointerType: o.touch ? 'touch' : 'mouse', preventDefault() { } }; (CL[type] || []).forEach(f => f(e)); },
    ids() { return VB.UI.hits.map(h => h.id); },
    click(id) { T.frame(1); const h = VB.UI.hits.find(h => h.id === id); if (!h) throw Error('단추 없음: ' + id + ' / ' + VB.App.name + ': ' + T.ids()); const x = h.x + h.w / 2, y = h.y + h.h / 2; T.ev('pointerdown', x, y, 9); T.frame(1); T.ev('pointerup', x, y, 9); T.frame(2); },
    pad(id, down, fid) { const p = VB.Input.pads.find(p => p.id === id); if (!p) throw Error('버튼 없음 ' + id); T.ev(down ? 'pointerdown' : 'pointerup', p.x, p.y, fid); },
    key(code, down) { const type = down === false ? 'keyup' : 'keydown', e = { type, code, key: code, preventDefault() { } }; (L[type] || []).forEach(f => f(e)); },
    win(type) { (L[type] || []).forEach(f => f({ type })); }, doc(type) { (DL[type] || []).forEach(f => f({ type, preventDefault() { } })); },
    resize(w, h) { ctx.innerWidth = w; ctx.innerHeight = h; T.win('resize'); T.frame(2); },
    shot(f) { if (lib) fs.writeFileSync(f, cv.toBuffer('image/jpeg', 88)); }
  }); T.frame(16); return T;
};
function size(b) { const k = b.toString('latin1', 12, 16); return k === 'VP8X' ? { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) } : k === 'VP8L' ? { width: 1 + (b.readUInt32LE(21) & 0x3fff), height: 1 + (b.readUInt32LE(21) >> 14 & 0x3fff) } : { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff }; }
