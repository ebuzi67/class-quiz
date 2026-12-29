// 하늘: 새벽 남빛 → 분홍 → 한지 빛 아침. 해, 햇살, 구름, 두루미, 별. (모든 마을 화면이 같이 써요)
(function () {
  const NY = window.NY, G = NY.G;
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => { a = hex(a); b = hex(b); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`; };
  NY.mix = mix;
  // p: 0 깊은 새벽, 0.35 동트기, 0.7 해 뜰 때, 1 아침
  const KEY = [[0, '#353E5C', '#646A8A', '#A08FA0'], [.35, '#4A5476', '#93849A', '#E2A98C'], [.7, '#8FA2B6', '#F0C39B', '#FFD48F'], [1, '#E7E3DA', '#F4EADB', '#FBE3BE']];
  NY.skyAt = (p) => { let i = 0; while (i < KEY.length - 2 && p > KEY[i + 1][0]) i++; const a = KEY[i], b = KEY[i + 1], k = G.clamp((p - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2, 3].map((j) => mix(a[j], b[j], k)); };
  // 지금 아침이 얼마나 왔나
  NY.dawn = () => { if (NY.replay != null) { const t = G.t - NY.replay; return t < 0 ? .3 : G.clamp(.35 + t / NY.CFG.rise * .65, .3, 1); } const t = NY.is.sunT(); return t < -NY.CFG.count - 1 ? .12 : t < 0 ? .12 + (t + NY.CFG.count + 1) / (NY.CFG.count + 1) * .23 : Math.min(1, .35 + t / NY.CFG.rise * .65); };
  NY.sunK = () => { const p = NY.dawn(); return p <= .35 ? 0 : (p - .35) / .65; }; // 해가 올라온 정도 0~1
  const stars = Array.from({ length: 70 }, (_, i) => [(Math.sin(i * 91.7 + 3) * 4375.5 % 1 + 1) % 1, (Math.sin(i * 47.3 + 1) * 2741.3 % 1 + 1) % 1, .8 + (i % 5) * .35, i]);
  // 앞에서 뒤 순서로 '뒤에 깔기'(destination-over)로 그려요. 산과 집은 이미 그려져 있어요.
  NY.drawSky = (ctx, o) => {
    const { p, hor, sunX, par = 0 } = o, W = G.W, H = G.H, k = p <= .35 ? 0 : (p - .35) / .65;
    ctx.save(); ctx.globalCompositeOperation = 'destination-over';
    // 두루미
    if (p > .55 || o.crane) { const T = 34, u = ((G.t + 6) % T) / T, x = -200 + u * (W + 400), y = hor - 250 - Math.sin(u * 5) * 40, f = Math.sin(G.t * 5) > 0 ? 'crane1' : 'crane2'; G.spr(f, x, Math.max(90, y), .62); if (W > 900) G.spr(Math.sin(G.t * 5 + 1.4) > 0 ? 'crane1' : 'crane2', x - 170, Math.max(130, y + 56), .44); }
    // 구름
    const cw = W + 420; [[.1, 230, .95, 5], [.48, 320, .7, 8], [.82, 262, 1.1, 4], [.3, 395, .55, 10]].forEach(([u, dy, s, v]) => { const x = (((u * cw + G.t * v - par * s * 60) % cw) + cw) % cw - 210; G.spr('cloud', x, Math.max(50, hor - dy), s, { a: .25 + .65 * p }); });
    // 해
    if (k > 0) {
      const R = o.r || 105, sy = hor + R * 1.1 - G.ease(Math.min(1, k * 1.05)) * (R * 1.1 + (o.up || 150));
      const c = mix('#D9482F', '#EFA548', G.clamp((k - .45) / .55, 0, 1));
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(sunX, sy, R, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(120,40,20,.16)'; ctx.beginPath(); ctx.arc(sunX + 3, sy + 7, R + 2, 0, 7); ctx.fill(); // 종이 그림자
      const g = ctx.createRadialGradient(sunX, sy, R * .8, sunX, sy, R * 4.4); g.addColorStop(0, `rgba(255,214,130,${.85 * k})`); g.addColorStop(.35, `rgba(255,206,130,${.4 * k})`); g.addColorStop(1, 'rgba(255,214,150,0)'); ctx.fillStyle = g; ctx.fillRect(sunX - R * 4.5, sy - R * 4.5, R * 9, R * 9);
      // 겹겹이 오린 둥근 종이 빛. 해에서 줄기로 뻗는 햇살은 욱일기처럼 보일 수 있어 쓰지 않아요
      const K0 = Math.min(1, k * 1.6); [1.42, 1.95, 2.65, 3.6, 4.9].forEach((m, i) => { const r = R * (m + Math.sin(G.t * .7 - i * .8) * .035); ctx.beginPath(); ctx.arc(sunX, sy, r, 0, 7); ctx.fillStyle = `rgba(255,238,196,${(.26 - i * .035) * K0})`; ctx.fill(); ctx.strokeStyle = `rgba(255,250,232,${(.55 - i * .09) * K0})`; ctx.lineWidth = 2.4; ctx.stroke(); });
    } else { // 동트기 전 번지는 빛
      const g = ctx.createRadialGradient(sunX, hor + 30, 10, sunX, hor + 30, 420); g.addColorStop(0, `rgba(255,178,120,${.15 + p * 1.5})`); g.addColorStop(1, 'rgba(255,190,140,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    if (p < .6) for (const [u, v, r, i] of stars) { ctx.globalAlpha = (1 - p / .6) * (.55 + .4 * Math.sin(G.t * 1.3 + i)); ctx.fillStyle = i % 4 ? '#FFFDF2' : '#FFE1A0'; ctx.beginPath(); ctx.arc(((u * W - par * 14) % W + W) % W, v * Math.max(120, hor - 60), r * 1.5, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
    const [a, b, c] = NY.skyAt(p), sg = ctx.createLinearGradient(0, 0, 0, hor + 60); sg.addColorStop(0, a); sg.addColorStop(.6, b); sg.addColorStop(1, c); ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H); ctx.restore();
  };
  // 햇살 받은 금빛 종이 조각
  NY.confetti = (ctx, k) => { if (k <= 0) return; ctx.save(); const c = ['#E5B04A', '#C8503F', '#FFF6E2', '#6FA592', '#4B658F']; for (let i = 0; i < 46; i++) { const u = (i * .618) % 1, sp = 46 + (i % 7) * 11, y = ((i * 97 + G.t * sp) % (G.H + 80)) - 40, x = u * G.W + Math.sin(G.t * 1.1 + i) * 26; ctx.save(); ctx.translate(x, y); ctx.rotate(G.t * (.6 + (i % 3) * .4) + i); ctx.scale(1, Math.abs(Math.cos(G.t * 2.2 + i)) * .9 + .1); ctx.globalAlpha = k * .9; ctx.fillStyle = c[i % 5]; ctx.fillRect(-7, -4, 14, 8); ctx.restore(); } ctx.restore(); };
})();
