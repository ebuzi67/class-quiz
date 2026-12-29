// 부엌: 떡 썰기 → 다 함께 한 솥 → 고명 올리기 → 먹기
(function () {
  const NY = window.NY, G = NY.G, U = NY.U, W = NY.W, C = NY.C, CFG = NY.CFG, S = () => NY.net.st;
  const k = NY.kitchen = {
    name: 'kitchen', step: 'cut', fly: [], cuts: 0, tops: [], bites: 0, pen: null, bow: 0,
    enter() { k.fly = []; k.pen = null; k.tops = []; k.bites = 0; k.hand = null; k.fin = 0; k.step = NY.prog.cut && k.ready() ? 'top' : 'cut'; NY.net.me({ a: k.step === 'cut' ? 'cook' : 'eat' }, true); },
    // 떡국이 다 끓었나: 떡이 다 모이고, 해가 떴거나 조금 기다렸을 때
    ready() { if (NY.potOk) return true; if (NY.is.potHave() >= NY.is.potNeed()) { NY.potAt = NY.potAt || G.t; if (NY.is.sunT() > 3 || G.t - NY.potAt > CFG.boil) NY.potOk = true; } return !!NY.potOk; },
    down(x, y, pid) { if (k.step === 'cut' && k.onLog(x, y)) k.pen = { pid, x, y, pts: [[x, y]] }; else if (k.step === 'eat') bite(); },
    move(x, y, pid) { const p = k.pen; if (!p || p.pid !== pid) return; p.pts.push([x, y]); if (p.pts.length > 40) p.pts.shift(); if (y - p.y > 70 * k.z || (y - p.y > 46 * k.z && Math.abs(x - p.x) > 26)) { k.pen = null; cut(); } },
    up(x, y, pid) { if (k.pen && k.pen.pid === pid) { const p = k.pen; k.pen = null; if (Math.hypot(x - p.x, y - p.y) < 14) k.tapTip = G.t; } },
    key(q) { if (q === ' ' || q === 'Enter') main(); else if (q === 'Escape') out(); },
    update(dt) { for (const f of k.fly) f.t += dt / .75; const n = k.fly.length; k.fly = k.fly.filter((f) => f.t < 1); if (k.fly.length < n) NY.snd.plop(); if (k.step === 'wait' && k.ready()) { k.step = 'top'; NY.net.me({ a: 'eat' }, true); NY.snd.good(); } NY.snd.fire(.25); },
    draw,
  };
  const mine = () => S().pot[S().me] || 0;
  function cut() { if (k.step !== 'cut' || (k.last && G.t - k.last < .16)) return; k.last = G.t; k.chop = G.t; NY.snd.cut(); const n = mine() + 1; NY.net.pot(Math.min(30, n)); k.cuts++; k.fly.push({ t: 0, i: n }); if (n >= CFG.cutEach && !NY.prog.cut) { NY.prog.cut = true; NY.snd.good(); U.toast('잘 썰었어요! 떡 ' + CFG.cutEach + '개를 솥에 넣었어요', 3, G.port ? .2 : .34); } if (n >= CFG.cutEach && (NY.is.potHave() >= NY.is.potNeed() || n >= 30)) { k.step = k.ready() ? 'top' : 'wait'; NY.net.me({ a: k.step === 'top' ? 'eat' : 'cook' }, true); } }
  k.cut = cut;
  function bite() { if (k.step !== 'eat' || k.fin || (k.bt && G.t - k.bt < .35)) return; k.bt = G.t; k.bites++; NY.snd.eat(); if (k.bites >= 5) { k.fin = G.t; NY.prog.eat = true; NY.snd.good(); NY.net.me({ e: 'heart', et: NY.now() }); } }
  function top(i) { if (k.step !== 'top') return; const j = k.tops.indexOf(i); if (j >= 0) k.tops.splice(j, 1); else k.tops.push(i); NY.snd.plop(); }
  k.top = top;
  function main() { if (k.step === 'cut') cut(); else if (k.step === 'top') { if (!k.tops.length) k.tops = [0, 1, 2, 3]; k.step = 'eat'; NY.snd.pop(); } else if (k.step === 'eat') { if (k.fin) out(); else bite(); } else out(); }
  k.main = main;
  function out() { NY.net.me({ a: '' }, true); G.go(NY.world); }
  // 떡 한 조각(어슷하게 썬 타원)
  function rice(ctx, x, y, s, r = 0, a = 1) { ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = 'rgba(58,36,26,.2)'; ctx.beginPath(); ctx.ellipse(x + 2 * s, y + 7 * s, 31 * s, 17 * s, r, 0, 7); ctx.fill(); ctx.restore(); G.spr('rice', x, y, s, { rot: r, a }); }
  function draw(ctx) {
    const port = G.port, W0 = G.W, H = G.H, table = port ? H * .47 : H * .56, need = NY.is.potNeed(), have = NY.is.potHave(), z = k.z = port ? W0 / 700 : Math.min(1.12, W0 / 1120);
    const w = ctx.createLinearGradient(0, 0, 0, table); w.addColorStop(0, '#F3EBDD'); w.addColorStop(1, '#E6D7BE'); ctx.fillStyle = w; ctx.fillRect(0, 0, W0, table); ctx.strokeStyle = 'rgba(160,122,82,.25)'; ctx.lineWidth = 2; for (let x = W0 / 2 % 92; x < W0; x += 92) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, table); ctx.stroke(); }
    const sh = port ? H * .2 : H * .205; G.spr('shelf', port ? W0 * .42 : W0 * .345, sh, port ? .74 : .9);
    // 솥과 함께 온 사람들
    const px = port ? W0 * .5 : W0 * .62, py = table - 4, ps = port ? .98 : 1.12; NY.glow(ctx, px, py - 40, 230, .22);
    const cooks = Object.keys(S().players).filter((id) => id !== S().me && /cook|eat/.test(S().players[id].a)).slice(0, 4); cooks.forEach((id, i) => { const p = S().players[id], x = px + (i % 2 ? 1 : -1) * (port ? 168 : 190 + Math.floor(i / 2) * 150), b = Math.abs(Math.sin(G.t * 2 + i)) * 5; G.person(p.o, 'front', x, py + 18 - b, ps * .86, { flip: i % 2 }); U.tag(p.n, x, py - 178 * ps, false, 20); });
    G.spr('pot', px, py, ps); NY.fire(ctx, px, py - 2, ps); const full = Math.min(1, have / need); ctx.save(); for (let i = 0; i < Math.min(26, have); i++) rice(ctx, px + Math.sin(i * 2.4) * 52 * ps * Math.sqrt((i % 9 + 1) / 9), py - 134 * ps + Math.cos(i * 1.7) * 7 * ps, .34 * ps, Math.sin(i * 3) * .5); ctx.restore(); NY.steam(ctx, px, py - 146 * ps, ps, .35 + .5 * full);
    // 상
    const t = ctx.createLinearGradient(0, table, 0, H); t.addColorStop(0, '#A9744B'); t.addColorStop(1, '#C08A5C'); ctx.fillStyle = t; ctx.fillRect(0, table, W0, H - table); ctx.fillStyle = 'rgba(58,36,26,.25)'; ctx.fillRect(0, table, W0, 6); ctx.fillStyle = '#D3A273'; ctx.fillRect(0, table - 5, W0, 7); ctx.strokeStyle = 'rgba(96,58,32,.28)'; for (let y = table + 46, i = 0; y < H; y += 46 + i * 16, i++) { ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(W0 * .3, y - 6, W0 * .7, y + 7, W0, y - 2); ctx.stroke(); }
    const cx = port ? W0 / 2 : W0 * .36, cy = port ? H * .68 : H * .88;
    if (k.step === 'cut' || k.step === 'wait') {
      G.spr('board', cx, cy, z * 1.12);
      const lw = 330 * z, lx = cx - 210 * z, ly = cy - 62 * z, hh = 37 * z, n = mine() % 8, off = n * 26 * z, right = lx + lw - off;
      k.onLog = (x, y) => x > lx - 40 && x < right + 170 * z && y > ly - 120 * z && y < ly + 110 * z;
      // 가래떡: 왼쪽 끝은 그대로 두고, 오른쪽 자른 면을 썬 만큼 옮겨요
      const tip = right + 22 * z, len = 352 * z, mid = lx + 70 * z, sx = len / 345, sy = hh / 38; ctx.save(); ctx.fillStyle = 'rgba(58,36,26,.24)'; U.round(lx + 6, ly - hh * .5, tip - lx - 8, hh * 1.75, hh * .8); ctx.fill(); ctx.restore();
      const part = (x0, w, X) => { ctx.save(); ctx.beginPath(); ctx.rect(x0, ly - hh * 2, w, hh * 4); ctx.clip(); ctx.translate(X, ly); ctx.scale(sx, sy); G.spr('log', 0, 0, 1); ctx.restore(); }; part(lx - 9, mid - lx + 9.5, lx); part(mid, tip - mid + 9, tip - len);
      if (k.step === 'cut') {
        for (let i = 0; i < 4; i++) { const x = right - (54 + i * 26) * z; ctx.save(); ctx.setLineDash([9, 7]); ctx.strokeStyle = i ? 'rgba(122,101,90,.4)' : C.main; ctx.lineWidth = i ? 2.4 : 4; ctx.beginPath(); ctx.moveTo(x - (i ? 25 : 38) * z, ly - hh - (i ? 0 : 20 * z)); ctx.lineTo(x + (i ? 25 : 38) * z, ly + hh + (i ? 0 : 20 * z)); ctx.stroke(); ctx.restore(); }
        // 칼
        const ch = k.chop ? G.clamp((G.t - k.chop) / .22, 0, 1) : 1, idle = Math.sin(G.t * 2.4) * 7, X = right - 54 * z, dy = ch < 1 ? Math.sin(ch * Math.PI) * 74 * z : idle; ctx.save(); ctx.translate(X, ly); ctx.rotate(.98); ctx.scale(-1, 1); G.spr('knife', (170 - dy * 1.5) * z, 6 * z, .9 * z); ctx.restore();
        if (!k.cuts && !k.chop) { const u = (G.t * .7) % 1, hx = X + (-34 + 76 * u) * z, hy = ly + (-60 + 140 * u) * z; ctx.save(); ctx.globalAlpha = Math.sin(u * Math.PI); U.icon('hand', hx + 40, hy + 34, 66, C.ink); ctx.restore(); }
      }
      for (let i = 0; i < Math.min(CFG.cutEach, mine()); i++) rice(ctx, right + (76 + (i % 3) * 58) * z, ly + (-24 + Math.floor(i / 3) * 44 + (i % 2) * 8) * z, .82 * z, .5 + i * .8, k.step === 'wait' ? .4 : .9);
      // 내가 썬 개수
      const bx = port ? W0 / 2 - 190 : G.L, bw = 380, by = port ? H * .47 + 26 : 0;
      for (const f of k.fly) { const e = f.t, x = G.lerp(right + 30, px, e), y = G.lerp(ly, py - 134 * ps, e) - Math.sin(e * Math.PI) * 170; rice(ctx, x, y, G.lerp(.9, .4, e) * z, e * 8); }
      if (k.step === 'cut') { const r = port ? 84 : 80; NY.folk.pic('act', W0 - G.Rt - r - 6, H - G.B - r - 8, r, '썰기', 'knife', cut, { main: true }); const m = Math.min(CFG.cutEach, mine()); for (let i = 0; i < CFG.cutEach; i++) { const x = (port ? W0 / 2 - 100 : W0 - G.Rt - 196) + (i % 5) * 0 + (port ? i * 50 : (i - 4) * 46), y = H - G.B - (port ? 210 : 40); rice(ctx, x, y, .62, -.25, i < m ? 1 : .38); } if (mine() >= CFG.cutEach) U.btn('go', port ? 24 : W0 - G.Rt - 420, H - G.B - (port ? 100 : 148), port ? 300 : 236, 62, '마당으로', out, { icon: 'back', size: 25 }); }
      else U.btn('go', W0 / 2 - 170 + (port ? 0 : W0 * .24), H - G.B - 88, 340, 74, NY.is.risen() ? '마당으로' : '해 보러 가기', () => { out(); if (!NY.is.risen()) NY.world.go('hill'); }, { kind: 'main', icon: NY.is.risen() ? 'back' : 'sun' });
      U.hint(k.step === 'wait' ? (NY.is.risen() ? '보글보글 끓는 중이에요. 조금만 기다려요' : '다 모였어요! 해를 보고 오면 다 끓어요') : mine() >= CFG.cutEach ? '더 썰어도 되고, 마당에서 놀아도 돼요' : k.tapTip && G.t - k.tapTip < 3 ? '떡 위에서 아래로 쭉 밀어요' : '점선을 따라 아래로 쭉 밀어요', G.T + 98, { x: W0 / 2, pad: port ? 40 : 300, size: 24 });
    } else { // 떡국 한 그릇
      const bx = port ? W0 / 2 : W0 * .5, by = port ? H * .82 : H * .93, bs = port ? 1.9 : 1.72, leftN = 9 - Math.min(9, k.bites * 2); G.spr(k.fin ? 'bowl_e' : k.bites ? 'bowl0' : 'bowl', bx, by, bs);
      if (k.bites && !k.fin) { for (let i = 0; i < leftN; i++) rice(ctx, bx + Math.sin(i * 2.4) * 74 * bs * Math.sqrt((i + 1) / 9), by - 95 * bs + Math.cos(i * 2.4) * 13 * bs, .62 * bs, Math.sin(i * 3) * .5); }
      const TX = [-46, 34, -8, 14], TY = [-100, -102, -90, -110]; if (k.bites < 4) k.tops.forEach((i) => G.spr('g_' + W.topping[i][0], bx + TX[i] * bs, by + TY[i] * bs, .82 * bs, { a: 1 - k.bites * .2 })); if (!k.fin) NY.steam(ctx, bx, by - 134 * bs, bs * .8, .6);
      if (k.step === 'top') { const n = 4, gw = port ? 138 : 130, gx = port ? (W0 - n * gw - 3 * 12) / 2 : G.L + 6; W.topping.forEach(([id, nm], i) => { const x = port ? gx + i * (gw + 12) : gx + (i % 2) * (gw + 12), y = port ? table + 40 : Math.min(table + 34, H - G.B - 250) + Math.floor(i / 2) * 128; U.btn('top-' + id, x, y, gw, 116, '', () => top(i), { kind: k.tops.includes(i) ? 'sel' : 'light' }); G.spr('g_' + id, x + gw / 2, y + 40, .95); U.text(nm, x + gw / 2, y + 103, 24, { body: 1 }); }); U.btn('eat', port ? W0 / 2 - 170 : W0 - G.Rt - 300, H - G.B - 88, port ? 340 : 290, 76, '잘 먹겠습니다', main, { kind: 'main', size: 30 }); U.hint('좋아하는 고명을 올려요', G.T + 98, { x: W0 / 2, pad: 60 }); }
      else { const q = k.bt ? G.clamp((G.t - k.bt) / .5, 0, 1) : 1, up = Math.sin(q * Math.PI); ctx.save(); ctx.translate(bx + 96 * bs, by - 104 * bs - up * 150); ctx.rotate(-.5 - up * .2); G.spr('spoon', 40, 0, 1.35); if (q < .8 && q > .1) rice(ctx, -32, -10, .8, .3); ctx.restore(); if (!k.fin) { const r = 82; NY.folk.pic('act', W0 - G.Rt - r - 6, H - G.B - r - 8, r, '냠냠', 'spoon', bite, { main: true }); U.hint('숟가락으로 다섯 번 떠먹어요 ' + k.bites + ' / 5', G.T + 98, { x: W0 / 2, pad: 60 }); } }
      if (k.fin) { const a = G.clamp((G.t - k.fin) * 2, 0, 1), cw = Math.min(640, W0 - 40), y = port ? H * .3 : H * .22; ctx.save(); ctx.globalAlpha = a; U.card(W0 / 2 - cw / 2, y, cw, 212); U.lattice(W0 / 2 - cw / 2 + 52, y + 50, 25); U.lattice(W0 / 2 + cw / 2 - 52, y + 50, 25); U.fitText('떡국 한 그릇, 새해 시작!', W0 / 2, y + 78, 44, cw - 150); U.btn('go', W0 / 2 - 140, y + 116, 280, 70, '마당으로', out, { kind: 'main', icon: 'back' }); ctx.restore(); }
    }
    // 위: 모두 함께 모은 떡
    const cw = port ? 420 : 460, X = port ? W0 - cw - 14 : W0 / 2 - cw / 2, Y = G.T; U.card(X, Y, cw, 88); U.text(NY.is.online() ? '모두 함께 떡 ' + need + '개' : '떡 ' + need + '개', X + cw / 2, Y + 36, 27); U.round(X + 30, Y + 50, cw - 110, 20, 10); ctx.fillStyle = '#E8DCC8'; ctx.fill(); if (have) { U.round(X + 30, Y + 50, Math.max(20, (cw - 110) * full), 20, 10); ctx.fillStyle = C.pine; ctx.fill(); } U.text(String(Math.min(have, 999)), X + cw - 46, Y + 69, 25, { body: 1 });
    U.btn('out', G.L, Y, port ? 176 : 168, 60, '마당으로', out, { icon: 'back', size: 24 });
  }
})();
