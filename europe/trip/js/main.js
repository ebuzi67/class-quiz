// 화면에 붙이기: 크기, 손가락, 자판, 그리기
{
  const cv = document.getElementById('c'), g = cv.getContext('2d', { alpha: false }), calm = matchMedia('(prefers-reduced-motion: reduce)'), live = document.getElementById('live'), keys = document.getElementById('keys'), meter = document.getElementById('meter');
  App.cv = cv; App.still = calm.matches; calm.addEventListener?.('change', () => { App.still = calm.matches; }); App.onlive = (t) => { live.textContent = ''; setTimeout(() => { live.textContent = t; }, 30); };
  const fit = () => { const w = Math.max(280, innerWidth), h = Math.max(240, innerHeight), d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.2e6 / (w * h))); cv.width = Math.round(w * d); cv.height = Math.round(h * d); App.size(w, h, d); };
  App.open3d = (id) => { location.href = '../' + id + '/'; };
  Store.load(); Snd.on = !!Store.data.sound;
  // 그림 위에 얹은 투명한 단추
  const made = new Map(); let sig = '';
  const sync = () => {
    const s = UI.hits.map((q) => q.id + Math.round(q.x) + ',' + Math.round(q.y) + ',' + Math.round(q.w) + q.name + (q.off ? 1 : 0)).join('|'); if (s === sig) { for (const q of UI.hits) { const b = made.get(q.id); if (b) b.q = q; } return; } sig = s; const now = new Set(UI.hits.map((q) => q.id));
    for (const [id, b] of made) if (!now.has(id)) { b.q?.hold && b.q.hold(false); b.remove(); made.delete(id); }
    for (const q of UI.hits) { let b = made.get(q.id); if (!b) { b = document.createElement('button'); b.type = 'button'; b.dataset.id = q.id; made.set(q.id, b); keys.append(b); b.addEventListener('click', () => { Snd.wake(); const z = b.q; if (z && !z.off && z.fn) { Snd.play('tap'); z.fn(); } }); b.addEventListener('pointerdown', (e) => { Snd.wake(); const z = b.q; App.held = q.id; if (z.press) { e.preventDefault(); z.press(); } if (z.hold) { b.setPointerCapture?.(e.pointerId); z.hold(true); } }); for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => b.q?.hold && b.q.hold(false)); b.addEventListener('keydown', (e) => { const z = b.q; if ((e.key === ' ' || e.key === 'Enter') && (z.hold || z.press) && !e.repeat) { Snd.wake(); z.hold ? z.hold(true) : z.press(); e.preventDefault(); } }); b.addEventListener('keyup', (e) => { if ((e.key === ' ' || e.key === 'Enter') && b.q?.hold) b.q.hold(false); }); }
      b.q = q; b.setAttribute('aria-label', q.name); b.disabled = !!q.off; if (q.quiet) b.tabIndex = -1; Object.assign(b.style, { left: q.x + 'px', top: q.y + 'px', width: q.w + 'px', height: q.h + 'px' }); }
    // 차례가 어긋난 단추만 옮겨요. 벨트처럼 움직이는 화면에서 단추를 매번 뺐다 꽂으면 마우스로 눌렀다 떼는 사이에 click이 사라져요
    let at = keys.firstChild; for (const q of UI.hits) { const b = made.get(q.id); if (b === at) at = at.nextSibling; else keys.insertBefore(b, at); }
  };
  for (const ev of ['pointerup', 'pointercancel', 'blur']) addEventListener(ev, () => { App.held = null; });
  const spot = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }; let busy = null;
  addEventListener('pointerdown', (e) => { if (e.target !== cv && !(e.target.q && e.target.q.pass)) return; Snd.wake(); if (App.turnT < 0 && App.screen?.down?.(...spot(e), e.pointerId)) { busy = e.pointerId; e.preventDefault(); } });
  addEventListener('pointermove', (e) => { if (busy === e.pointerId) App.screen?.move?.(...spot(e), e.pointerId); }); for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, (e) => { if (busy === e.pointerId) { busy = null; App.screen?.up?.(e.pointerId); } });
  addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; App.keys[e.key] = 1; if (!e.repeat && App.screen?.key?.(e.key, true)) { Snd.wake(); e.preventDefault(); } else if (/^Arrow| $/.test(e.key) && document.activeElement?.tagName !== 'BUTTON') e.preventDefault(); });
  addEventListener('keyup', (e) => { App.keys[e.key] = 0; App.screen?.key?.(e.key, false); }); addEventListener('blur', () => { App.keys = {}; });
  addEventListener('contextmenu', (e) => e.preventDefault()); let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(fit, 160); }); document.addEventListener('visibilitychange', () => { last = 0; if (document.hidden) Snd.hush(); });
  let last = 0, sum = 0, n = 0, worst = 0;
  const frame = (now) => {
    const dt = last ? Math.min(.05, Math.max(0, (now - last) / 1000)) : 0; if (last) { sum += now - last; n++; worst = Math.max(worst, now - last); } last = now; App.update(dt); App.draw(g); sync();
    if (sum > 1000) { const on = App.meter || location.hash === '#speed'; meter.hidden = !on; if (on) meter.textContent = `1초에 ${Math.round(n / sum * 1000)}장, 가장 늦은 한 장 ${Math.round(worst)}/1000초`; sum = n = worst = 0; } requestAnimationFrame(frame);
  };
  const begin = () => { fit(); App.go('title'); requestAnimationFrame(frame); };
  Promise.race([Promise.all([document.fonts.load('30px TripTitle', '런던'), document.fonts.load('30px TripText', '궁전')]), new Promise((r) => setTimeout(r, 2500))]).then(begin, begin);
  if (navigator.serviceWorker && location.protocol === 'https:' && !window.TRIP_ONE) navigator.serviceWorker.register('./sw.js').catch(() => {});
}
