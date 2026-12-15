/* 우리반 찰칵 사진관 — 모아 보기
   연결된 사진 폴더(와 그 안의 날짜 폴더)나, 직접 고른 여러 파일에서 '사진관_'으로 시작하는 사진·영상을 불러와
   날짜별로 보여 줘요. 불러온 것은 메모리에만 두고, 화면을 나가면 모두 비워요.
   Gallery.items()  → 지금 불러온 목록 (인쇄에서 써요) */
(function () {
  'use strict';

  var NAME = /^사진관_(\d{4})-(\d{2})-(\d{2})_(네컷|단체)_(\d+)\.(png|jpe?g|webm|mp4)$/i;
  var DATE_DIR = /^\d{4}-\d{2}-\d{2}$/;

  // 맥에서 고른 한글 파일 이름은 글자가 풀어져 올 수 있어요(NFD)
  function nfc(n) { return n && n.normalize ? n.normalize('NFC') : n; }

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  var pool = [];      // 짝을 찾는 중인 것까지 모두 (영상만 먼저 고른 경우도)
  var items = [];     // [{ key, date, kind, num, image:File|null, video:File|null, imgUrl, vidUrl }]
  var urls = [];
  var viewIndex = -1;
  var showVideo = false;
  var listeners = [];

  function clear() {
    urls.forEach(function (u) { URL.revokeObjectURL(u); });
    urls = [];
    pool = [];
    items = [];
    viewIndex = -1;
  }
  function url(file) { var u = URL.createObjectURL(file); urls.push(u); return u; }

  /* ---------- 파일 모으기 ---------- */
  function addFiles(files) {
    var map = {};
    pool.forEach(function (it) { map[it.key] = it; });
    files.forEach(function (f) {
      var name = nfc(f.name);
      var m = NAME.exec(name);
      if (!m) return;
      var key = name.replace(/\.[^.]+$/, '');
      var it = map[key];
      if (!it) {
        it = map[key] = { key: key, date: m[1] + '-' + m[2] + '-' + m[3], kind: m[4], num: parseInt(m[5], 10), image: null, video: null };
        pool.push(it);
      }
      if (/^(png|jpe?g)$/i.test(m[6])) it.image = f; else it.video = f;
    });
    // 사진 없이 영상만 있는 것은 빼요
    items = pool.filter(function (it) { return it.image; });
    items.sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      if (a.kind !== b.kind) return a.kind < b.kind ? -1 : 1;
      return a.num - b.num;
    });
  }

  function iterate(dir, fn) {
    var it = dir.values ? dir.values() : null;
    if (!it) return Promise.resolve();
    function step() {
      return it.next().then(function (r) {
        if (r.done) return;
        return Promise.resolve(fn(r.value)).then(step);
      });
    }
    return step();
  }

  function scanFolder(root) {
    var files = [];
    return iterate(root, function (h) {
      if (h.kind === 'file' && NAME.test(nfc(h.name))) return h.getFile().then(function (f) { files.push(f); });
      if (h.kind === 'directory' && DATE_DIR.test(h.name)) {
        return iterate(h, function (h2) {
          if (h2.kind === 'file' && NAME.test(nfc(h2.name))) return h2.getFile().then(function (f) { files.push(f); });
        });
      }
    }).then(function () { return files; });
  }

  /* ---------- 화면 ---------- */
  function fmtDate(d) {
    var p = d.split('-');
    return p[0] + '년 ' + Number(p[1]) + '월 ' + Number(p[2]) + '일';
  }

  function render() {
    var list = $('gal-list');
    list.textContent = '';
    var photos = items.length, videos = items.filter(function (i) { return i.video; }).length;
    $('gal-count').textContent = photos ? '사진 ' + photos + '개 · 영상 ' + videos + '개' : '';
    $('gal-empty').hidden = !!photos;
    var cur = null, grid = null;
    items.forEach(function (it, i) {
      if (it.date !== cur) {
        cur = it.date;
        var sec = el('section', 'gal-day');
        sec.appendChild(el('h3', 'gal-date', fmtDate(it.date)));
        grid = el('div', 'gal-grid');
        sec.appendChild(grid);
        list.appendChild(sec);
      }
      var card = el('div', 'gal-card');
      card.setAttribute('data-key', it.key);
      var b = el('button', 'gal-thumb');
      b.type = 'button';
      b.setAttribute('data-i', String(i));
      b.setAttribute('aria-label', fmtDate(it.date) + ' ' + it.kind + ' ' + it.num + '번' + (it.video ? ', 영상 있음' : '') + ' 크게 보기');
      if (!it.imgUrl) it.imgUrl = url(it.image);
      var im = el('img'); im.src = it.imgUrl; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
      b.appendChild(im);
      if (it.video) b.appendChild(el('span', 'gal-play', '▶'));
      card.appendChild(b);
      card.appendChild(el('span', 'gal-label', it.kind + ' ' + it.num));
      grid.appendChild(card);
    });
    listeners.forEach(function (fn) { fn(items); });
  }

  function setMsg(t) { $('gal-msg').textContent = t || ''; }

  function paintSource() {
    var btn = $('gal-folder');
    if (Saver.mode() !== 'folder') { btn.hidden = true; return Promise.resolve(); }
    btn.hidden = false;
    return Saver.status().then(function (s) {
      btn.textContent = !s.connected ? '사진 폴더 고르기' : s.permission === 'granted' ? '폴더 다시 불러오기' : '폴더 다시 열기';
      btn.setAttribute('data-state', !s.connected ? 'none' : s.permission === 'granted' ? 'ok' : 'prompt');
      $('gal-folder-name').textContent = s.connected ? '연결된 폴더: ' + s.name : '';
      return s;
    });
  }

  function loadFolder() {
    return Saver.directory().then(function (root) {
      if (!root) return;
      setMsg('불러오고 있어요…');
      return scanFolder(root).then(function (files) {
        clear();
        addFiles(files);
        render();
        setMsg(items.length ? '' : '이 폴더에는 아직 사진관 사진이 없어요');
      });
    }).catch(function () { setMsg('폴더를 읽지 못했어요. [폴더 다시 열기]를 눌러 주세요'); });
  }

  $('gal-folder').addEventListener('click', function () {
    var state = this.getAttribute('data-state');
    var first = state === 'none' ? Saver.pick()
      : state === 'prompt' ? Saver.reopen().then(function (p) { if (p !== 'granted') throw new Error('권한 없음'); })
      : Promise.resolve();
    first.then(function () { return paintSource(); }).then(loadFolder).catch(function (e) {
      setMsg(e && e.name === 'AbortError' ? '' : '폴더를 열지 못했어요');
      paintSource();
    });
  });

  $('gal-files').addEventListener('change', function (e) {
    var files = Array.prototype.slice.call(e.target.files || []);
    e.target.value = '';
    var picked = files.filter(function (f) { return NAME.test(nfc(f.name)); });
    if (!picked.length) { setMsg('사진관_으로 시작하는 사진이나 영상을 골라 주세요'); return; }
    addFiles(picked);
    render();
    setMsg('');
  });

  /* ---------- 크게 보기 ---------- */
  function openView(i) {
    viewIndex = i;
    showVideo = !!items[i].video;
    $('gal-viewer').hidden = false;
    paintView();
    $('gal-close').focus({ preventScroll: true });
  }
  function closeView() {
    $('gal-viewer').hidden = true;
    var v = $('gal-view-video');
    v.pause(); v.removeAttribute('src'); v.load();
    var back = document.querySelector('.gal-thumb[data-i="' + viewIndex + '"]');
    viewIndex = -1;
    if (back) back.focus({ preventScroll: true });
  }
  function paintView() {
    var it = items[viewIndex];
    if (!it) return;
    $('gal-view-title').textContent = fmtDate(it.date) + ' · ' + it.kind + ' ' + it.num;
    $('gal-view-count').textContent = (viewIndex + 1) + ' / ' + items.length;
    var img = $('gal-view-img'), v = $('gal-view-video');
    if (it.video && !it.vidUrl) it.vidUrl = url(it.video);
    $('gal-toggle').hidden = !it.video;
    $('gal-toggle').textContent = showVideo ? '사진 보기' : '영상 보기';
    img.hidden = showVideo;
    v.hidden = !showVideo;
    if (showVideo) {
      if (v.getAttribute('src') !== it.vidUrl) v.src = it.vidUrl;
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    } else {
      v.pause();
      img.src = it.imgUrl;
    }
    $('gal-prev').disabled = viewIndex <= 0;
    $('gal-next').disabled = viewIndex >= items.length - 1;
  }
  function move(d) {
    var n = viewIndex + d;
    if (n < 0 || n >= items.length) return;
    viewIndex = n;
    showVideo = !!items[n].video;
    paintView();
  }

  $('gal-list').addEventListener('click', function (e) {
    var b = e.target.closest('.gal-thumb');
    if (b) openView(Number(b.getAttribute('data-i')));
  });
  $('gal-close').addEventListener('click', closeView);
  $('gal-prev').addEventListener('click', function () { move(-1); });
  $('gal-next').addEventListener('click', function () { move(1); });
  $('gal-toggle').addEventListener('click', function () { showVideo = !showVideo; paintView(); });

  // 크게 보기가 열려 있으면 Esc는 크게 보기만 닫아요 (처음 화면으로 가지 않게 먼저 잡아요)
  document.addEventListener('keydown', function (e) {
    if ($('gal-viewer').hidden) return;
    if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); e.stopImmediatePropagation(); closeView(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); move(1); }
  }, true);

  /* ---------- 화면에 들어오고 나갈 때 ---------- */
  App.onScreen(function (name, prev) {
    if (name === 'gallery') {
      clear();
      render();
      setMsg('');
      paintSource().then(function (s) {
        if (s && s.connected && s.permission === 'granted') loadFolder();
      });
    } else if (prev === 'gallery') {
      if (!$('gal-viewer').hidden) closeView();
      clear();
      render();
    }
  });

  window.Gallery = {
    items: function () { return items.slice(); },
    onChange: function (fn) { listeners.push(fn); },
    reload: loadFolder,
    _addFiles: function (files) { addFiles(files); render(); }
  };
})();
