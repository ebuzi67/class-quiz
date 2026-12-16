/* 우리반 찰칵 사진관 — 완성 전 꾸미기
   스티커·얼굴 가리기 캐릭터·말풍선·손글씨 펜을 붙이고, 끌어서 옮기고, 두 손가락이나 모서리 손잡이로 크기·회전.
   지우기, 되돌리기(Ctrl+Z), 프레임 바꾸기. [완성]을 누르면 최종 이미지(그리고 네컷 영상)를 만들어요.

   Decorate.open({ cuts:[canvas], clips:[clip|null], frameId, onDone(result), onFrame(id) })
     result = { canvas, blob, frameId, items, video: Promise<clip|null> }
   붙인 것의 자리는 모두 '완성 이미지 픽셀' 기준(base 좌표)으로 기억해요. 그래서 화면 크기가 달라도 같은 자리에 들어가요. */
(function () {
  'use strict';

  var C = Frames.COLORS;
  var PEN_COLORS = [
    { id: 'ink', name: '남색', c: C.ink },
    { id: 'paper', name: '크림', c: C.paper },
    { id: 'coral', name: '코랄', c: C.coral },
    { id: 'mint', name: '민트', c: C.mint },
    { id: 'white', name: '흰색', c: '#FFFFFF' }
  ];
  var PEN_WIDTHS = { thin: 10, thick: 26 };

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* ---------- 상태 ---------- */
  var st = null;           // { cuts, clips, frameId, L, items, onDone }
  var undo = [];
  var selected = null;     // 고른 것의 id
  var tool = 'sticker';    // sticker | char | bubble | pen | frame
  var pen = { color: 'ink', w: 'thin' };
  var artImgs = {};        // 우리 반 그림 Image
  var baseLayer = null;    // 지금 화면 크기에 맞춘 프레임+컷 그림
  var view = 1;            // 화면 캔버스 px / base px
  var nextId = 1;
  var drawPending = false;

  var stage = $('deco-stage');
  var canvas = $('deco-canvas');
  var ctx = canvas.getContext('2d');
  var selBox = $('deco-sel');

  /* ---------- 그리기 ---------- */
  function itemExtent(it) {
    if (it.kind === 'bubble') {
      var m = Stickers.bubble(ctx, it.text, true);
      return { hw: m.w / 2, hh: m.h / 2, cy: 2 };
    }
    if (it.kind === 'art') {
      var im = artImgs[it.ref];
      var a = im ? im.width / im.height : 1;
      return a >= 1 ? { hw: 50, hh: 50 / a, cy: 0 } : { hw: 50 * a, hh: 50, cy: 0 };
    }
    return { hw: 52, hh: 52, cy: 0 };
  }

  function drawItem(c, it) {
    c.save();
    if (it.kind === 'stroke') {
      c.lineJoin = 'round'; c.lineCap = 'round';
      c.strokeStyle = colorOf(it.color);
      c.lineWidth = it.w;
      c.beginPath();
      it.pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
      if (it.pts.length === 1) c.lineTo(it.pts[0][0] + 0.1, it.pts[0][1]);
      c.stroke();
      c.restore();
      return;
    }
    c.translate(it.x, it.y);
    c.rotate(it.r);
    var k = it.s / 100;
    c.scale(k, k);
    if (it.kind === 'sticker') findDef(Stickers.list, it.ref).draw(c);
    else if (it.kind === 'char') findDef(Stickers.chars, it.ref).draw(c);
    else if (it.kind === 'bubble') Stickers.bubble(c, it.text);
    else if (it.kind === 'art') {
      var im = artImgs[it.ref];
      if (im) { var e = itemExtent(it); c.drawImage(im, -e.hw, -e.hh, e.hw * 2, e.hh * 2); }
    }
    c.restore();
  }
  function colorOf(id) { for (var i = 0; i < PEN_COLORS.length; i++) if (PEN_COLORS[i].id === id) return PEN_COLORS[i].c; return C.ink; }
  function findDef(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return list[0]; }

  function drawItems(c) { st.items.forEach(function (it) { drawItem(c, it); }); }

  function fitStage() {
    if (!st) return;
    var box = stage.parentNode.getBoundingClientRect();
    var a = st.L.W / st.L.H;
    var w = box.width, h = box.width / a;
    if (h > box.height) { h = box.height; w = h * a; }
    w = Math.max(50, Math.floor(w)); h = Math.max(50, Math.floor(h));
    stage.style.width = w + 'px';
    stage.style.height = h + 'px';
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (canvas.width !== cw || canvas.height !== ch || !baseLayer) {
      canvas.width = cw; canvas.height = ch;
      view = cw / st.L.W;
      buildBase();
    }
  }

  var baseJob = 0;
  function buildBase() {
    var job = ++baseJob;
    Frames.compose({ cuts: st.cuts, frameId: st.frameId, settings: Store.get(), date: st.date, scale: view }).then(function (r) {
      if (job !== baseJob) return;
      baseLayer = r.canvas;
      redraw();
    });
  }

  function redraw() {
    if (drawPending) return;
    drawPending = true;
    requestAnimationFrame(function () {
      drawPending = false;
      if (!st) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (baseLayer) ctx.drawImage(baseLayer, 0, 0, canvas.width, canvas.height);
      ctx.setTransform(view, 0, 0, view, 0, 0);
      drawItems(ctx);
      paintSelection();
    });
  }

  /* ---------- 고른 것 표시 (테두리 + 손잡이) ---------- */
  function byId(id) { for (var i = 0; i < st.items.length; i++) if (st.items[i].id === id) return st.items[i]; return null; }

  function paintSelection() {
    var it = selected && byId(selected);
    if (!it || it.kind === 'stroke') { selBox.hidden = true; return; }
    var e = itemExtent(it);
    var k = it.s / 100;
    var scr = stage.getBoundingClientRect().width / st.L.W; // CSS px / base px
    var w = e.hw * 2 * k * scr, h = e.hh * 2 * k * scr;
    selBox.hidden = false;
    selBox.style.width = w + 'px';
    selBox.style.height = h + 'px';
    selBox.style.left = (it.x * scr - w / 2) + 'px';
    selBox.style.top = (it.y * scr - h / 2) + 'px';
    selBox.style.transform = 'rotate(' + it.r + 'rad)';
  }

  /* ---------- 되돌리기 ---------- */
  function snapshot() { return JSON.stringify({ items: st.items, frameId: st.frameId }); }
  function pushUndo(snap) {
    undo.push(snap || snapshot());
    if (undo.length > 60) undo.shift();
    paintButtons();
  }
  function doUndo() {
    if (!undo.length) return;
    var s = JSON.parse(undo.pop());
    var frameChanged = s.frameId !== st.frameId;
    st.items = s.items;
    st.frameId = s.frameId;
    if (selected && !byId(selected)) selected = null;
    if (frameChanged) { paintFrames(); buildBase(); }
    paintButtons();
    redraw();
  }

  function paintButtons() {
    $('deco-undo').disabled = !undo.length;
    $('deco-del').disabled = !(selected && byId(selected));
  }

  /* ---------- 붙이기 ---------- */
  function addItem(kind, ref, extra) {
    pushUndo();
    var L = st.L;
    var n = st.items.filter(function (i) { return i.kind !== 'stroke'; }).length;
    var base = Math.min(L.W, L.H);
    var size = kind === 'char' ? base * 0.26 : kind === 'bubble' ? base * 0.2 : base * 0.16;
    // 새로 붙이는 것은 겹치지 않게 가운데부터 옆으로 차례차례 놓아요
    var step = base * 0.17;
    var col = [0, 1, -1, 2, -2][n % 5], row = [0, 1, -1][Math.floor(n / 5) % 3];
    var it = {
      id: 'i' + (nextId++), kind: kind, ref: ref,
      x: L.W / 2 + col * step * 1.1,
      y: L.H / 2 + row * step * 1.1,
      s: size, r: 0
    };
    if (extra) Object.keys(extra).forEach(function (k) { it[k] = extra[k]; });
    st.items.push(it);
    selected = it.id;
    paintButtons();
    redraw();
    return it;
  }

  function deleteSelected() {
    var it = selected && byId(selected);
    if (!it) return;
    pushUndo();
    st.items = st.items.filter(function (x) { return x !== it; });
    selected = null;
    paintButtons();
    redraw();
  }

  /* ---------- 손가락·마우스 ---------- */
  function toBase(e) {
    var r = stage.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * st.L.W, y: (e.clientY - r.top) / r.height * st.L.H };
  }

  function hitTest(p) {
    for (var i = st.items.length - 1; i >= 0; i--) {
      var it = st.items[i];
      if (it.kind === 'stroke') continue;
      var dx = p.x - it.x, dy = p.y - it.y;
      var c = Math.cos(-it.r), s = Math.sin(-it.r);
      var lx = (dx * c - dy * s) / (it.s / 100), ly = (dx * s + dy * c) / (it.s / 100);
      var e = itemExtent(it);
      var pad = 8;
      if (Math.abs(lx) <= e.hw + pad && Math.abs(ly - e.cy) <= e.hh + pad) return it;
    }
    return null;
  }

  var pointers = {};       // 화면에 닿아 있는 손가락
  var gesture = null;      // { mode, ... }

  function pointerList() { return Object.keys(pointers).map(function (k) { return pointers[k]; }); }

  function startPinch() {
    var it = selected && byId(selected);
    var ps = pointerList();
    if (!it || it.kind === 'stroke' || ps.length < 2) return;
    var a = ps[0], b = ps[1];
    gesture = {
      mode: 'pinch', it: it, snap: gesture && gesture.snap || snapshot(),
      d0: Math.hypot(b.x - a.x, b.y - a.y) || 1, a0: Math.atan2(b.y - a.y, b.x - a.x),
      s0: it.s, r0: it.r, cx0: (a.x + b.x) / 2, cy0: (a.y + b.y) / 2, x0: it.x, y0: it.y
    };
  }

  stage.addEventListener('pointerdown', function (e) {
    if (!st) return;
    e.preventDefault();
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    var p = toBase(e);
    pointers[e.pointerId] = p;
    var count = Object.keys(pointers).length;

    if (tool === 'pen') {
      if (count > 1) return;
      var stroke = { id: 'i' + (nextId++), kind: 'stroke', color: pen.color, w: PEN_WIDTHS[pen.w], pts: [[p.x, p.y]] };
      gesture = { mode: 'pen', snap: snapshot(), stroke: stroke, id: e.pointerId };
      st.items.push(stroke);
      redraw();
      return;
    }
    if (count === 2) { startPinch(); return; }
    if (count > 2) return;

    if (e.target.closest && e.target.closest('.sel-handle')) {
      var it0 = byId(selected);
      gesture = { mode: 'handle', it: it0, snap: snapshot(), s0: it0.s, r0: it0.r,
                  d0: Math.hypot(p.x - it0.x, p.y - it0.y) || 1, a0: Math.atan2(p.y - it0.y, p.x - it0.x) };
      return;
    }
    if (e.target.closest && e.target.closest('.sel-del')) { deleteSelected(); gesture = null; return; }

    var it = hitTest(p);
    if (it) {
      selected = it.id;
      // 고른 것을 맨 위로
      gesture = { mode: 'drag', it: it, snap: snapshot(), dx: p.x - it.x, dy: p.y - it.y, moved: false };
      st.items = st.items.filter(function (x) { return x !== it; }).concat([it]);
    } else {
      selected = null;
      gesture = null;
    }
    paintButtons();
    redraw();
  });

  stage.addEventListener('pointermove', function (e) {
    if (!st || !pointers[e.pointerId]) return;
    e.preventDefault();
    var p = toBase(e);
    pointers[e.pointerId] = p;
    if (!gesture) return;
    var L = st.L;
    if (gesture.mode === 'pen' && e.pointerId === gesture.id) {
      var pts = gesture.stroke.pts, last = pts[pts.length - 1];
      if (Math.hypot(p.x - last[0], p.y - last[1]) > 2) { pts.push([p.x, p.y]); redraw(); }
    } else if (gesture.mode === 'drag') {
      gesture.it.x = Math.max(0, Math.min(L.W, p.x - gesture.dx));
      gesture.it.y = Math.max(0, Math.min(L.H, p.y - gesture.dy));
      gesture.moved = true;
      redraw();
    } else if (gesture.mode === 'handle') {
      var g = gesture, it = g.it;
      var d = Math.hypot(p.x - it.x, p.y - it.y);
      it.s = clampSize(g.s0 * d / g.d0);
      it.r = g.r0 + Math.atan2(p.y - it.y, p.x - it.x) - g.a0;
      redraw();
    } else if (gesture.mode === 'pinch') {
      var ps = pointerList();
      if (ps.length < 2) return;
      var a = ps[0], b = ps[1], gg = gesture;
      var dd = Math.hypot(b.x - a.x, b.y - a.y);
      gg.it.s = clampSize(gg.s0 * dd / gg.d0);
      gg.it.r = gg.r0 + Math.atan2(b.y - a.y, b.x - a.x) - gg.a0;
      gg.it.x = gg.x0 + (a.x + b.x) / 2 - gg.cx0;
      gg.it.y = gg.y0 + (a.y + b.y) / 2 - gg.cy0;
      redraw();
    }
  });

  function clampSize(s) { var m = Math.min(st.L.W, st.L.H); return Math.max(m * 0.04, Math.min(m * 1.2, s)); }

  function endPointer(e) {
    if (!pointers[e.pointerId]) return;
    delete pointers[e.pointerId];
    if (!gesture) return;
    var left = Object.keys(pointers).length;
    if (gesture.mode === 'pinch' && left === 1) {
      // 한 손가락만 남으면 그 손가락으로 계속 옮겨요
      var it = gesture.it, p = pointerList()[0];
      gesture = { mode: 'drag', it: it, snap: gesture.snap, dx: p.x - it.x, dy: p.y - it.y, moved: true };
      return;
    }
    if (left > 0) return;
    if (gesture.snap !== snapshot()) pushUndo(gesture.snap);
    gesture = null;
    paintButtons();
  }
  stage.addEventListener('pointerup', endPointer);
  stage.addEventListener('pointercancel', endPointer);
  // 꾸미는 동안 손가락으로 화면이 밀리거나 확대되지 않게
  stage.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });
  stage.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  /* ---------- 도구 칸 ---------- */
  function iconCanvas(draw, size) {
    var c = document.createElement('canvas');
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = c.height = Math.round(size * dpr);
    c.style.width = c.style.height = size + 'px';
    var x = c.getContext('2d');
    x.scale(c.width / 120, c.height / 120);
    x.translate(60, 60);
    draw(x);
    return c;
  }

  function paintTools() {
    Array.prototype.forEach.call(document.querySelectorAll('.deco-tab'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-tool') === tool));
    });
    Array.prototype.forEach.call(document.querySelectorAll('.deco-pane'), function (p) {
      p.hidden = p.getAttribute('data-tool') !== tool;
    });
    stage.classList.toggle('is-pen', tool === 'pen');
    if (tool === 'pen') { selected = null; paintButtons(); redraw(); }
  }

  function buildPalettes() {
    var sp = $('deco-stickers');
    sp.textContent = '';
    var s = Store.get();
    s.classArt.forEach(function (a) {
      var b = el('button', 'deco-item deco-art');
      b.type = 'button';
      b.setAttribute('data-kind', 'art');
      b.setAttribute('data-ref', a.id);
      b.setAttribute('aria-label', '우리 반 그림');
      var im = el('img'); im.src = a.data; im.alt = '';
      b.appendChild(im);
      sp.appendChild(b);
      if (!artImgs[a.id]) { var I = new Image(); I.onload = redraw; I.src = a.data; artImgs[a.id] = I; }
    });
    Stickers.list.forEach(function (d) {
      var b = el('button', 'deco-item');
      b.type = 'button';
      b.setAttribute('data-kind', 'sticker');
      b.setAttribute('data-ref', d.id);
      b.setAttribute('aria-label', d.name + ' 스티커');
      b.title = d.name;
      b.appendChild(iconCanvas(d.draw, 48));
      sp.appendChild(b);
    });
    var cp = $('deco-chars');
    cp.textContent = '';
    Stickers.chars.forEach(function (d) {
      var b = el('button', 'deco-item deco-char');
      b.type = 'button';
      b.setAttribute('data-kind', 'char');
      b.setAttribute('data-ref', d.id);
      b.setAttribute('aria-label', d.name);
      b.appendChild(iconCanvas(d.draw, 60));
      b.appendChild(el('span', 'deco-item-name', d.name));
      cp.appendChild(b);
    });
    var pc = $('deco-pen-colors');
    pc.textContent = '';
    PEN_COLORS.forEach(function (c) {
      var b = el('button', 'seg-btn pen-color');
      b.type = 'button';
      b.setAttribute('data-color', c.id);
      b.setAttribute('aria-label', c.name);
      b.title = c.name;
      var dot = el('span', 'pen-dot'); dot.style.background = c.c;
      b.appendChild(dot);
      b.appendChild(el('span', 'pen-name', c.name));
      pc.appendChild(b);
    });
    paintPen();
  }

  function paintPen() {
    Array.prototype.forEach.call(document.querySelectorAll('.pen-color'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-color') === pen.color));
    });
    Array.prototype.forEach.call(document.querySelectorAll('.pen-width'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-w') === pen.w));
    });
  }

  function paintFrames() {
    var box = $('deco-frames');
    box.textContent = '';
    Frames.recommend().forEach(function (id) {
      var b = el('button', 'seg-btn deco-frame', Frames.name(id));
      b.type = 'button';
      b.setAttribute('data-frame', id);
      b.setAttribute('aria-pressed', String(id === st.frameId));
      box.appendChild(b);
    });
  }

  document.querySelector('.deco-tabs').addEventListener('click', function (e) {
    var b = e.target.closest('.deco-tab'); if (!b) return;
    tool = b.getAttribute('data-tool');
    paintTools();
  });
  $('deco-stickers').addEventListener('click', function (e) {
    var b = e.target.closest('.deco-item'); if (!b) return;
    addItem(b.getAttribute('data-kind'), b.getAttribute('data-ref'));
  });
  $('deco-chars').addEventListener('click', function (e) {
    var b = e.target.closest('.deco-item'); if (!b) return;
    addItem('char', b.getAttribute('data-ref'));
  });
  $('deco-bubble-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var t = $('deco-bubble-text').value.trim();
    if (!t) { $('deco-bubble-text').focus(); return; }
    addItem('bubble', null, { text: t.slice(0, 20) });
    $('deco-bubble-text').value = '';
  });
  $('deco-pen-colors').addEventListener('click', function (e) {
    var b = e.target.closest('.pen-color'); if (!b) return;
    pen.color = b.getAttribute('data-color'); paintPen();
  });
  document.querySelector('.pen-widths').addEventListener('click', function (e) {
    var b = e.target.closest('.pen-width'); if (!b) return;
    pen.w = b.getAttribute('data-w'); paintPen();
  });
  $('deco-frames').addEventListener('click', function (e) {
    var b = e.target.closest('.deco-frame'); if (!b) return;
    var id = b.getAttribute('data-frame');
    if (id === st.frameId) return;
    pushUndo();
    st.frameId = id;
    if (st.onFrame) st.onFrame(id);
    paintFrames();
    buildBase();
  });
  $('deco-undo').addEventListener('click', doUndo);
  $('deco-del').addEventListener('click', deleteSelected);
  $('deco-done').addEventListener('click', finish);

  document.addEventListener('keydown', function (e) {
    if (!st || $('booth-decorate').hidden) return;
    var typing = e.target && /INPUT|TEXTAREA/.test(e.target.tagName);
    if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
      if (typing) return;
      e.preventDefault();
      doUndo();
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && !typing && selected) {
      e.preventDefault();
      deleteSelected();
    }
  });

  window.addEventListener('resize', function () { if (st && !$('booth-decorate').hidden) fitStage(); });

  /* ---------- 완성 ---------- */
  function finish() {
    if (!st) return;
    var s = st;
    $('deco-done').disabled = true;
    Frames.compose({ cuts: s.cuts, frameId: s.frameId, settings: Store.get(), date: s.date }).then(function (r) {
      var c = r.canvas.getContext('2d');
      drawItems(c);
      r.canvas.toBlob(function (blob) {
        $('deco-done').disabled = false;
        var result = { canvas: r.canvas, blob: blob, frameId: s.frameId, layout: r.layout, items: JSON.parse(JSON.stringify(s.items)) };
        result.video = makeVideo(s);
        if (s.onDone) s.onDone(result);
      }, 'image/png');
    });
  }

  // 칸마다 컷 영상이 재생되는 네컷 영상 (프레임·꾸미기 포함)
  function makeVideo(s) {
    if (!s.clips.some(Boolean) || !Clip.supported) return Promise.resolve(null);
    var L = s.L;
    var sc = 1080 / Math.max(L.W, L.H);
    return Frames.compose({
      cuts: [], count: s.cuts.length, frameId: s.frameId, settings: Store.get(), date: s.date, scale: sc,
      placeholder: function (c, cell) { c.clearRect(cell.x, cell.y, cell.w, cell.h); }
    }).then(function (r) {
      var over = r.canvas.getContext('2d');
      over.setTransform(sc, 0, 0, sc, 0, 0);
      drawItems(over);
      return Clip.composeCells({ overlay: r.canvas, scale: sc, cells: L.cells, clips: s.clips, stills: s.cuts, loops: 2 });
    });
  }

  /* ---------- 열기 ---------- */
  function open(o) {
    st = {
      cuts: o.cuts, clips: o.clips || [], frameId: o.frameId, date: o.date || new Date(),
      L: Frames.layout(o.cuts.length), items: [], onDone: o.onDone, onFrame: o.onFrame
    };
    undo = [];
    selected = null;
    gesture = null;
    pointers = {};
    baseLayer = null;
    tool = 'sticker';
    $('deco-done').disabled = false;
    buildPalettes();
    paintFrames();
    paintTools();
    paintButtons();
    requestAnimationFrame(fitStage);
  }

  function close() { st = null; baseLayer = null; }
  function resume() {
    if (!st) return;
    $('deco-done').disabled = false;
    baseLayer = null;
    paintTools();
    paintButtons();
    requestAnimationFrame(fitStage);
  }

  window.Decorate = {
    open: open,
    close: close,
    resume: resume,
    PEN_COLORS: PEN_COLORS,
    // 확인(테스트)용
    state: function () {
      return st && { frameId: st.frameId, items: JSON.parse(JSON.stringify(st.items)), selected: selected, undo: undo.length, W: st.L.W, H: st.L.H, tool: tool };
    },
    toScreen: function (x, y) {
      var r = stage.getBoundingClientRect();
      return { x: r.left + x / st.L.W * r.width, y: r.top + y / st.L.H * r.height };
    }
  };
})();
