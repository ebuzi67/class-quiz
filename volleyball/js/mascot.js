/* 우리 팀 마스코트. 내 팀만 동물 대신 내가 고른 이미지로 바꿀 수 있어요.
   이미지는 이 기기의 브라우저에만(volleyball.mascot.v1) 작게 줄여서 남아요. 맞대결하는 동안에만 친구 기기로 가서 보여요(pal.js). */
(function (VB) {
  'use strict';
  var KEY = 'volleyball.mascot.v1', SIZE = 256, WORK = 1024, SAVED = /^data:image\/(webp|png);base64,[A-Za-z0-9+\/=]+$/, M = { pic: null, KEY: KEY, SIZE: SIZE, WAIT: 20000 }, el = null, st = null, turn = 0;
  function get(id) { return document.getElementById(id); }
  function canvas(n) { return VB.newCanvas(n, n); }

  // ---------- 저장 ----------
  M.load = function () {
    var s = null, im, mine = ++turn; M.pic = null; try { s = localStorage.getItem(KEY); } catch (e) { }
    if (!s || s.length > 900000 || !SAVED.test(s) || typeof Image === 'undefined') return;
    im = new Image(); im.onload = function () { if (mine === turn && im.width > 0) M.pic = im; }; im.src = s; // 깨져 있으면 그냥 동물이 나와요
  };
  function keep(c) {
    var s; try { s = c.toDataURL('image/webp', 0.9); if (s.indexOf('data:image/webp') !== 0) s = c.toDataURL('image/png'); localStorage.setItem(KEY, s); return true; } catch (e) { try { localStorage.removeItem(KEY); } catch (x) { } return false; }
  }
  M.clear = function () { turn++; M.pic = null; try { localStorage.removeItem(KEY); } catch (e) { } };

  // ---------- 그리기: 마스코트가 나오는 곳은 모두 여기를 거쳐요 ----------
  M.own = function (t) { return t.mas ? M.pic : t.pal ? VB.Pal.pic : null; }; // mas: 내 팀, pal: 맞대결하는 친구 팀. 동물이면 null
  // h: 동물 그림의 높이. mid면 x가 가운데예요
  M.draw = function (g, t, x, y, h, mid) {
    var a = VB.Img['animal/' + t.animal], w = a.width * h / 170; if (mid) x -= w / 2;
    var p = M.own(t); if (p) g.drawImage(p, x + w / 2 - h / 2, y, h, h); else g.drawImage(a, x, y, w, h);
  };
  // 누르면 바꿀 수 있는 내 팀 마스코트. 오른쪽 아래에 작은 연필이 붙어요
  M.button = function (g, id, t, x, y, h) {
    var U = VB.UI, K = VB.COLOR, i = U.hits.length, w = VB.Img['animal/' + t.animal].width * h / 170, d = U.hot === id ? 2 : 0, r = Math.max(11, h * 0.17), px = x + w / 2 + h * 0.42, py = y + h - r * 0.7 + d; U.hits.push({ id: id, x: x + w / 2 - h / 2 - 6, y: y - 4, w: h + 12, h: h + 8 });
    M.draw(g, t, x, y + d, h); g.save(); g.fillStyle = K.yellow; g.strokeStyle = K.ink; g.lineWidth = 2; g.beginPath(); g.arc(px, py, r, 0, 6.3); g.fill(); g.stroke(); g.restore(); U.icon(g, 'pen', px, py, r * 0.62, K.navy);
    if (U.keys && U.focus === i) { g.save(); g.strokeStyle = K.navy; g.lineWidth = 4; g.setLineDash([9, 6]); g.strokeRect(x + w / 2 - h / 2 - 6, y - 4, h + 12, h + 8); g.restore(); }
    return U.clicked === id;
  };

  // ---------- 이미지 읽기 ----------
  /* 큰 사진도 긴 쪽을 1024점으로 줄여서 다뤄요. done({c, w, h, cut}): cut은 배경이 투명한 그림이라는 뜻이에요 */
  M.read = function (file, done, fail) {
    var im, url, end = false, timer; function stop(ok, v) { if (end) return; end = true; clearTimeout(timer); im.onload = im.onerror = null; if (url) try { URL.revokeObjectURL(url); } catch (e) { } if (ok) done(v); else fail(); }
    im = new Image(); if (!file || !file.size || (file.type && file.type.indexOf('image/') !== 0)) { stop(false); return; }
    timer = setTimeout(function () { stop(false); }, M.WAIT); im.onerror = function () { stop(false); };
    im.onload = function () { var v = null; try { v = shrink(im); } catch (e) { } stop(!!v, v); };
    try { url = URL.createObjectURL(file); im.src = url; } catch (e) { stop(false); }
  };
  function shrink(im) { // 사진을 돌려 찍은 방향은 브라우저가 바로잡아 그려 줘요
    var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height; if (!(w > 0 && h > 0) || Math.max(w, h) / Math.min(w, h) > 40) return null;
    var k = Math.min(1, WORK / Math.max(w, h)), cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k)), c = VB.newCanvas(cw, ch), g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, cw, ch);
    var p = g.getImageData(0, 0, cw, ch).data, clear = 0, x0 = cw, y0 = ch, x1 = -1, y1 = -1, x, y, i = 3; for (y = 0; y < ch; y++) for (x = 0; x < cw; x++, i += 4) if (p[i] < 24) clear++; else { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null; // 아무것도 안 보이는 그림
    var cut = clear > cw * ch * 0.08; if (!cut) return { c: c, w: cw, h: ch, cut: false }; // 배경이 투명하면 둘레의 빈 곳을 잘라 내고 모양 그대로 써요
    var t = VB.newCanvas(x1 - x0 + 1, y1 - y0 + 1); t.getContext('2d').drawImage(c, -x0, -y0); return { c: t, w: t.width, h: t.height, cut: true };
  }
  // 고른 이미지를 n×n 칸에 그려요. s: {pic, x, y(가운데에서 옮긴 만큼, 칸의 몇 배), z(크게)}
  function fix(s) { if (s.pic.cut) { s.x = s.y = 0; s.z = 1; return; } var m = Math.min(s.pic.w, s.pic.h), mx = (s.pic.w / m * s.z - 1) / 2, my = (s.pic.h / m * s.z - 1) / 2; s.x = Math.max(-mx, Math.min(mx, s.x)); s.y = Math.max(-my, Math.min(my, s.y)); }
  function paint(c, s) {
    var n = c.width, g = c.getContext('2d'), p = s.pic, k; fix(s); g.clearRect(0, 0, n, n); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    if (p.cut) { k = n * 0.98 / Math.max(p.w, p.h); g.drawImage(p.c, (n - p.w * k) / 2, (n - p.h * k) / 2, p.w * k, p.h * k); return; }
    k = n / Math.min(p.w, p.h) * s.z; g.save(); g.beginPath(); g.arc(n / 2, n / 2, n / 2 - n * 0.012, 0, 6.3); g.clip(); g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); g.drawImage(p.c, n / 2 - p.w * k / 2 + s.x * n, n / 2 - p.h * k / 2 + s.y * n, p.w * k, p.h * k); g.restore();
    g.strokeStyle = VB.COLOR.ink; g.lineWidth = n * 0.02; g.beginPath(); g.arc(n / 2, n / 2, n / 2 - n * 0.012, 0, 6.3); g.stroke(); // 동물 그림처럼 가는 테두리
  }
  M.paint = paint; M.shrink = shrink;

  // ---------- 고르는 종이 ----------
  function early() { return Date.now() - st.at < VB.Names.GAP; }
  function bind() {
    if (el) return; el = { box: get('pic'), view: get('pic-view'), mini: get('pic-mini'), team: get('pic-team'), say: get('pic-say'), file: get('pic-file'), pick: get('pic-pick'), out: get('pic-out'), in_: get('pic-in'), zoom: get('pic-zoom'), reset: get('pic-reset'), no: get('pic-no'), ok: get('pic-ok') };
    function tap(b, f) { b.addEventListener('click', function () { if (st && !early()) f(); }); }
    tap(el.pick, function () { el.file.value = ''; el.file.click(); }); tap(el.no, function () { close(); }); tap(el.ok, save); tap(el.reset, function () { M.clear(); close(); VB.Sound.play('star'); VB.App.toast('동물 마스코트로 돌아왔어요!'); });
    tap(el.out, function () { zoom(1 / 1.2); }); tap(el.in_, function () { zoom(1.2); });
    el.file.addEventListener('change', function () { var f = el.file.files && el.file.files[0]; if (f && st) take(f); });
    el.box.addEventListener('submit', function (e) { e.preventDefault(); });
    el.box.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Escape' || e.code === 'Escape') { close(); return; } var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code]; if (d && st.pic && e.target === el.view) { e.preventDefault(); st.x += d[0] * 0.03; st.y += d[1] * 0.03; show(); } });
    el.view.addEventListener('pointerdown', function (e) { if (!st || !st.pic || st.pic.cut) return; e.preventDefault(); st.drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { el.view.setPointerCapture(e.pointerId); } catch (x) { } });
    el.view.addEventListener('pointermove', function (e) { var d = st && st.drag; if (!d || d.id !== e.pointerId) return; var w = el.view.getBoundingClientRect().width || 1; st.x += (e.clientX - d.x) / w; st.y += (e.clientY - d.y) / w; d.x = e.clientX; d.y = e.clientY; show(); });
    ['pointerup', 'pointercancel'].forEach(function (n) { el.view.addEventListener(n, function (e) { if (st && st.drag && st.drag.id === e.pointerId) st.drag = null; }); });
  }
  function zoom(k) { if (!st.pic || st.pic.cut) return; var z = Math.max(1, Math.min(4, st.z * k)), r = z / st.z; st.x *= r; st.y *= r; st.z = z; show(); }
  function say(t, bad) { el.say.textContent = t; el.say.className = bad ? 'bad' : ''; }
  function show() {
    var p = st.pic, e = p && !p.cut, c = el.view, n = c.width, g = c.getContext('2d');
    if (p) paint(c, st); else { g.clearRect(0, 0, n, n); M.draw(g, st.team, n / 2, n * 0.04, n * 0.92, true); }
    var m = el.mini, q = m.getContext('2d'); q.clearRect(0, 0, m.width, m.height); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, m.width, m.height); // 점수판에서 보이는 크기
    el.zoom.style.display = e ? 'flex' : 'none'; c.style.cursor = e ? 'grab' : 'default'; el.ok.disabled = !p; el.pick.textContent = p ? '다른 이미지' : '이미지 고르기'; el.reset.style.display = M.pic ? '' : 'none';
  }
  function take(f) {
    var me = st, k = ++st.k; say('이미지를 여는 중이에요');
    M.read(f, function (v) { if (st !== me || me.k !== k) return; me.pic = v; me.x = me.y = 0; me.z = 1; show(); say(v.cut ? '모양 그대로 나와요.' : '손가락으로 끌어서 옮길 수 있어요.'); VB.Sound.play('click'); },
      function () { if (st !== me || me.k !== k) return; show(); say('이 파일은 열 수 없어요. 다른 사진이나 그림을 골라 주세요.', true); });
  }
  function save() {
    if (!st.pic) return; var c = canvas(SIZE); paint(c, st); turn++; M.pic = c; var ok = keep(c); close(); VB.Sound.play('star');
    if (ok) VB.App.toast('우리 팀 마스코트가 바뀌었어요!'); else VB.App.tell(['이 기기에 저장할 자리가 없어요.', '지금은 보이지만, 앱을 닫으면 동물로 돌아가요.']);
  }
  function close() { if (!st) return; st = null; el.box.style.display = 'none'; el.file.value = ''; VB.Names.free(); try { window.scrollTo(0, 0); } catch (e) { } VB.App.size(); }
  M.ask = function (t) {
    bind(); VB.Names.hold(close); VB.Input.clear(); st = { team: t, pic: null, x: 0, y: 0, z: 1, k: 0, at: Date.now(), drag: null };
    el.team.textContent = t.name; el.box.style.display = 'flex'; show(); say('사진이나 그림을 하나 골라 주세요.'); if (el.pick.focus) el.pick.focus();
  };
  VB.Mascot = M;
})(this.VB = this.VB || {});
