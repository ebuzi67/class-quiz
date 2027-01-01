// 앱의 뼈대: 화면 바꾸기, 책장 넘기기, 손가락과 자판, 나라 코드 받기
const App = {
  screen: null, name: '', clock: 0, work: null, turnT: -1, from: null, to: null, stage: new Stage(), still: false, toast: null, keys: {},
  go(name, o = {}) { const s = SCREENS[name]; this.screen?.leave?.(); this.name = name; this.screen = s; UI.focus = null; s.enter?.(o); },
  // 책장을 넘기며 화면 바꾸기. 지금 모습을 한 장 찍어 두고 새 장과 함께 넘겨요.
  turn(name, o = {}) { const c = this.turnSnap || mk(this.cv.width, this.cv.height); if (!this.turnSnap) c.getContext('2d').drawImage(this.cv, 0, 0); this.turnSnap = null; this.go(name, o); if (this.still) { this.screen.ready?.(); return; } this.from = c; this.to = null; this.turnT = 0; Snd.play('turn'); },
  say(t, s = 2.6) { this.toast = { t, s }; this.live(t); },
  live(t) { if (this.onlive) this.onlive(t); },
  size(w, h, d) { UI.size(w, h, d); this.w = w; this.h = h; this.d = d; this.from = this.to = null; if (this.turnT >= 0) { this.turnT = -1; this.screen.ready?.(); } this.screen?.size?.(); },
  update(dt) {
    this.clock += dt; if (this.work) { const t = performance.now(), cap = this.turnT >= 0 ? 2 : 9; do { if (this.work.next().done) { this.work = null; break; } } while (performance.now() - t < cap); }
    if (this.toast && (this.toast.s -= dt) <= 0) this.toast = null;
    if (this.turnT >= 0) { this.turnT += dt; if (this.turnT > 1.15) { this.turnT = -1; this.from = this.to = null; this.screen.ready?.(); } return; }
    this.screen.update?.(dt);
  },
  draw(g) {
    if (this.turnT >= 0 && this.from) { if (!this.to) { UI.begin(g); this.screen.draw(g); this.to = mk(this.cv.width, this.cv.height); this.to.getContext('2d').drawImage(this.cv, 0, 0); } UI.hits = []; this.page(g); return; }
    UI.begin(g); this.screen.draw(g); UI.begin_ = 0;
    if (this.toast) { const u = UI.u, px = 24 * u, t = this.toast.t, w = UI.width(t, px) + 50 * u; g.setTransform(UI.D, 0, 0, UI.D, 0, 0); UI.keep('toast' + t, UI.w / 2 - w / 2, 96 * u, w, 52 * u, (q, P) => { UI.sheet(P, 0, 0, w, 52 * u, '#f0b93f'); UI.text(q, t, w / 2, 27 * u, px, C.navy, 'center'); }); }
  },
  page(g) {                                             // 가운데를 접어 책장을 넘겨요
    const W = this.cv.width, H = this.cv.height, th = ease(clamp(this.turnT / 1.05)) * Math.PI, c = Math.cos(th), sn = Math.sin(th), M = W / 2, N = 36, A0 = this.from, B = this.to;
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(B, 0, 0); if (c > 0) g.drawImage(A0, 0, 0, M, H, 0, 0, M, H); else g.drawImage(A0, 0, 0, M * (1 + c), H, 0, 0, M * (1 + c), H);
    const sh = g.createLinearGradient(M, 0, M + M * .5 * (c > 0 ? 1 : -1), 0); sh.addColorStop(0, `rgba(75,58,85,${.45 * sn})`); sh.addColorStop(1, 'rgba(75,58,85,0)'); g.fillStyle = sh; c > 0 ? g.fillRect(M, 0, M, H) : g.fillRect(0, 0, M, H);
    const X = (a) => Math.round(M + M * a * c * (1 + .1 * sn * Math.sin(a * Math.PI))), src = c > 0 ? A0 : B, dark = `rgba(43,36,64,${(.26 * sn).toFixed(3)})`;
    for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, x0 = Math.min(X(a), X(b)), w = Math.abs(X(a) - X(b)), k = 1 + .2 * sn * (a + b) / 2, y = (H - H * k) / 2; if (w < 1) continue; g.drawImage(src, c > 0 ? M + M * a : M - M * b, 0, M / N, H, x0, y, w, H * k); g.fillStyle = dark; g.fillRect(x0, y, w, H * k); }
  },
};
// 나라 코드 받기: 8초 안에 안 오면 1초, 2초, 4초를 쉬며 세 번 다시 받아요
const Loader = {
  state: {}, base: 'land/',
  one(src) { return new Promise((ok, no) => { const s = document.createElement('script'), t = setTimeout(() => { s.remove(); no(new Error('늦음')); }, 8000); s.src = src; s.onload = () => { clearTimeout(t); ok(); }; s.onerror = () => { clearTimeout(t); s.remove(); no(new Error('못 받음')); }; document.head.append(s); }); },
  async land(id) {
    if (LANDS[id] && TEXT[id]) return true; if (this.state[id] === 'busy') return this.wait[id]; this.state[id] = 'busy'; this.wait ||= {};
    this.wait[id] = (async () => { for (const rest of [0, 1000, 2000, 4000]) { if (rest) await new Promise((r) => setTimeout(r, rest)); try { if (!TEXT[id]) await this.one(`${this.base}${id}-text.js`); if (!LANDS[id]) await this.one(`${this.base}${id}.js`); if (TEXT[id] && LANDS[id]) { this.state[id] = 'ok'; return true; } } catch (e) { /* 쉬었다가 다시 */ } } this.state[id] = 'fail'; return false; })();
    return this.wait[id];
  },
};
