/* 우리반 찰칵 사진관 — 화면 바꾸기와 설정 화면
   화면은 주소 뒤 #이름 으로 바뀌어요. (#home, #free, #group, #gallery, #settings)
   Esc 키를 누르면 언제든 처음 화면으로 가요. */
(function () {
  'use strict';

  var SCREENS = ['home', 'free', 'group', 'gallery', 'settings', 'camera'];
  var current = null;
  var screenListeners = [];

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- 화면 바꾸기 ---------- */
  function screenFromHash() {
    var name = (location.hash || '').replace(/^#/, '');
    return SCREENS.indexOf(name) >= 0 ? name : 'home';
  }

  function show(name) {
    if (name === current) return;
    var prev = current;
    current = name;
    $all('.screen').forEach(function (el) {
      el.hidden = el.getAttribute('data-screen') !== name;
    });
    document.body.setAttribute('data-screen', name);
    if (name === 'settings') fillSettings();
    screenListeners.forEach(function (fn) { fn(name, prev); });
    // 화면 제목으로 초점을 옮겨 화면 읽기 프로그램도 바뀐 걸 알게
    var title = $('#screen-' + name + ' [tabindex="-1"]');
    if (title) title.focus({ preventScroll: true });
  }

  function go(name) {
    if (('#' + name) === location.hash || (name === 'home' && !location.hash)) {
      show(name);
    } else {
      location.hash = name;
    }
  }

  window.addEventListener('hashchange', function () { show(screenFromHash()); });

  window.App = {
    go: go,
    current: function () { return current; },
    /** 화면이 바뀔 때마다 fn(새 화면, 앞 화면) */
    onScreen: function (fn) { screenListeners.push(fn); },
    _settingsFile: { exportSettings: function () { return exportSettings(); }, importSettings: function (t) { return importSettings(t); }, forgetDevice: function () { return forgetDevice(); } }
  };

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' || e.key === 'Esc') {
      e.preventDefault();
      go('home');
    }
  });

  /* ---------- 반 이름·한마디를 화면 곳곳에 ---------- */
  function paintSettings(s) {
    var name = s.className.trim() || Store.DEFAULTS.className;
    $all('[data-bind="className"]').forEach(function (el) { el.textContent = name; });
    $all('[data-bind="message"]').forEach(function (el) {
      el.textContent = s.message.trim();
      el.hidden = !s.message.trim();
    });
    document.title = name + ' 찰칵 사진관';
    if (name === Store.DEFAULTS.className) document.title = '우리반 찰칵 사진관';
  }

  /* ---------- 설정 화면 ---------- */
  var noteTimer = null;
  function note(text) {
    var el = $('#save-note');
    el.textContent = text;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(function () { el.textContent = ''; }, 1800);
  }

  function paintSwitch(btn, on) {
    btn.setAttribute('aria-checked', on ? 'true' : 'false');
    $('.switch-text', btn).textContent = on ? '켜짐' : '꺼짐';
  }

  /* 카메라 고르기 */
  var camSelect = $('#set-camera');
  var camHint = $('#set-camera-hint');

  function camNote(text) {
    camHint.textContent = text || '';
    camHint.hidden = !text;
  }

  function fillCameras() {
    return Camera.list().then(function (cams) {
      var want = Store.get().cameraId;
      camSelect.textContent = '';
      var def = document.createElement('option');
      def.value = ''; def.textContent = '기본 카메라';
      camSelect.appendChild(def);
      cams.forEach(function (c) {
        if (!c.id) return; // 허락 전에는 id가 비어 있어요
        var o = document.createElement('option');
        o.value = c.id; o.textContent = c.label;
        camSelect.appendChild(o);
      });
      camSelect.value = want;
      if (camSelect.value !== want) camSelect.value = '';
      if (!cams.length) camNote('카메라를 찾지 못했어요. 체험 모드를 켜면 그림 친구들로 연습할 수 있어요.');
      else if (cams.length > 1 && camSelect.options.length < 2) camNote('카메라가 여러 개 있어요. [카메라 찾기]를 누르면 이름이 보여요.');
      else camNote('');
      return cams;
    });
  }

  camSelect.addEventListener('change', function () {
    saved(Store.set({ cameraId: camSelect.value }));
  });

  // 카메라 이름은 허락을 받아야 보여서, 잠깐 켰다가 끄고 목록을 다시 읽어요
  $('#set-camera-find').addEventListener('click', function () {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      camNote('이 브라우저에서는 카메라를 쓸 수 없어요. 체험 모드를 켜 보세요.');
      return;
    }
    camNote('카메라를 찾고 있어요…');
    navigator.mediaDevices.getUserMedia({ video: true, audio: false }).then(function (s) {
      s.getTracks().forEach(function (t) { t.stop(); });
      return fillCameras();
    }, function (err) {
      return fillCameras().then(function (cams) {
        if (cams.length) camNote(err && err.name === 'NotAllowedError'
          ? '카메라 사용이 막혀 있어요. 브라우저에서 카메라를 허용해 주세요.'
          : '카메라를 켜지 못했어요. 다른 프로그램이 쓰고 있는지 봐 주세요.');
      });
    });
  });

  /* ---------- 우리 반 꾸미기 ---------- */
  function paintDecor(s) {
    $all('#set-accent .seg-btn').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-value') === s.accent));
    });
    $all('#set-texts .seg-btn').forEach(function (b) {
      b.setAttribute('aria-pressed', String(!!s[b.getAttribute('data-key')]));
    });
    var list = $('#art-list');
    list.textContent = '';
    s.classArt.forEach(function (a, i) {
      var li = document.createElement('li');
      li.className = 'art-item';
      var im = document.createElement('img');
      im.src = a.data; im.alt = '우리 반 그림 ' + (i + 1);
      var del = document.createElement('button');
      del.type = 'button'; del.className = 'art-del'; del.textContent = '지우기';
      del.setAttribute('data-id', a.id);
      del.setAttribute('aria-label', '우리 반 그림 ' + (i + 1) + ' 지우기');
      li.appendChild(im); li.appendChild(del);
      list.appendChild(li);
    });
    $('#art-count').textContent = s.classArt.length + ' / ' + Store.ART_MAX;
    $('#art-add').classList.toggle('is-full', s.classArt.length >= Store.ART_MAX);
  }

  $('#set-accent').addEventListener('click', function (e) {
    var b = e.target.closest('.seg-btn'); if (!b) return;
    saved(Store.set({ accent: b.getAttribute('data-value') }));
    paintDecor(Store.get());
  });
  $('#set-texts').addEventListener('click', function (e) {
    var b = e.target.closest('.seg-btn'); if (!b) return;
    var k = b.getAttribute('data-key'), patch = {};
    patch[k] = !Store.get()[k];
    saved(Store.set(patch));
    paintDecor(Store.get());
  });
  $('#art-list').addEventListener('click', function (e) {
    var b = e.target.closest('.art-del'); if (!b) return;
    var id = b.getAttribute('data-id');
    saved(Store.set({ classArt: Store.get().classArt.filter(function (a) { return a.id !== id; }) }));
    paintDecor(Store.get());
  });

  /** 그림 사진 → 흰 바탕을 투명하게, 긴 쪽 400px 이하로 줄여 data URL 로 */
  function processArt(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var im = new Image();
      im.onload = function () {
        URL.revokeObjectURL(url);
        // 1) 일하기 좋게 긴 쪽 800px 이하로
        var sc = Math.min(1, 800 / Math.max(im.naturalWidth, im.naturalHeight));
        var w = Math.max(1, Math.round(im.naturalWidth * sc)), h = Math.max(1, Math.round(im.naturalHeight * sc));
        var work = document.createElement('canvas');
        work.width = w; work.height = h;
        var ctx = work.getContext('2d');
        ctx.drawImage(im, 0, 0, w, h);
        var id = ctx.getImageData(0, 0, w, h), d = id.data;
        // 2) 가장자리에서 이어진 흰 바탕만 지워요 (그림 안의 흰색은 남아요)
        function whiteness(i) {
          var r = d[i], g = d[i + 1], b = d[i + 2];
          var mn = Math.min(r, g, b), mx = Math.max(r, g, b);
          if (d[i + 3] < 20) return 1;
          if (mx - mn > 40) return 0;
          return mn >= 232 ? 1 : mn >= 200 ? (mn - 200) / 32 : 0;
        }
        var seen = new Uint8Array(w * h), stack = [];
        for (var x = 0; x < w; x++) { stack.push(x, (h - 1) * w + x); }
        for (var y = 0; y < h; y++) { stack.push(y * w, y * w + w - 1); }
        while (stack.length) {
          var k = stack.pop();
          if (seen[k]) continue;
          seen[k] = 1;
          var wv = whiteness(k * 4);
          if (wv <= 0) continue;
          d[k * 4 + 3] = Math.round(d[k * 4 + 3] * (1 - wv));
          if (wv < 1) continue; // 경계는 반투명으로 두고 더 들어가지 않아요
          var px = k % w, py = (k - px) / w;
          if (px > 0) stack.push(k - 1);
          if (px < w - 1) stack.push(k + 1);
          if (py > 0) stack.push(k - w);
          if (py < h - 1) stack.push(k + w);
        }
        ctx.putImageData(id, 0, 0);
        // 3) 그림이 있는 곳만 남기고 잘라요
        var x0 = w, y0 = h, x1 = -1, y1 = -1;
        for (var yy = 0; yy < h; yy++) for (var xx = 0; xx < w; xx++) {
          if (d[(yy * w + xx) * 4 + 3] > 24) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
        }
        if (x1 < 0) { x0 = 0; y0 = 0; x1 = w - 1; y1 = h - 1; }
        var cw = x1 - x0 + 1, ch = y1 - y0 + 1;
        // 4) 긴 쪽 400px로
        var s2 = 400 / Math.max(cw, ch);
        var ow = Math.max(1, Math.round(cw * s2)), oh = Math.max(1, Math.round(ch * s2));
        var cv = document.createElement('canvas');
        cv.width = ow; cv.height = oh;
        cv.getContext('2d').drawImage(work, x0, y0, cw, ch, 0, 0, ow, oh);
        w = ow; h = oh;
        var data = cv.toDataURL('image/webp', 0.9);
        if (data.indexOf('data:image/webp') !== 0) data = cv.toDataURL('image/png');
        resolve({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), data: data, w: w, h: h });
      };
      im.onerror = function () { URL.revokeObjectURL(url); reject(new Error('그림을 열 수 없어요')); };
      im.src = url;
    });
  }

  $('#art-file').addEventListener('change', function (e) {
    var files = Array.prototype.slice.call(e.target.files || []);
    e.target.value = '';
    var room = Store.ART_MAX - Store.get().classArt.length;
    if (room <= 0) { note('그림은 ' + Store.ART_MAX + '장까지 넣을 수 있어요'); return; }
    var skipped = Math.max(0, files.length - room);
    files = files.slice(0, room);
    note('그림을 넣고 있어요…');
    Promise.all(files.map(function (f) { return processArt(f).catch(function () { return null; }); })).then(function (arts) {
      arts = arts.filter(Boolean);
      var ok = Store.set({ classArt: Store.get().classArt.concat(arts) });
      if (!ok) {
        note('저장 공간이 모자라요. 그림을 조금 지워 주세요');
        Store.set({ classArt: Store.get().classArt.slice(0, Store.get().classArt.length - arts.length) });
      } else {
        note(arts.length + '장 넣었어요' + (skipped ? ' (' + skipped + '장은 자리가 없어요)' : ''));
      }
      paintDecor(Store.get());
    });
  });

  /* ---------- 사진 폴더 ---------- */
  function paintFolder() {
    var s = Store.get();
    $all('#set-folderMode .seg-btn').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-value') === s.folderMode));
    });
    var btn = $('#set-folder'), name = $('#set-folder-name'), hint = $('#set-folder-hint');
    if (Saver.mode() !== 'folder') {
      btn.hidden = true;
      name.textContent = Saver.mode() === 'share' ? '사진 앱에 저장해요' : '내려받기로 저장해요';
      hint.textContent = '이 브라우저는 폴더 저장을 못 해요. 완성 화면에서 [사진 앱에 저장]이나 [내려받기]를 써요.';
      return;
    }
    Saver.status().then(function (st) {
      btn.hidden = false;
      name.textContent = st.connected ? st.name : '아직 고르지 않았어요';
      $('#ye-folder').textContent = st.connected && st.name ? '‘' + st.name + '’ 폴더' : '사진 폴더';
      btn.textContent = !st.connected ? '폴더 고르기' : st.permission === 'granted' ? '다른 폴더 고르기' : '폴더 다시 열기';
      btn.setAttribute('data-state', !st.connected || st.permission === 'granted' ? 'pick' : 'reopen');
    });
  }
  $('#set-folder').addEventListener('click', function () {
    var act = this.getAttribute('data-state') === 'reopen' ? Saver.reopen() : Saver.pick();
    act.then(function () { note('사진 폴더를 연결했어요'); }, function (e) {
      if (!e || e.name !== 'AbortError') note('폴더를 열지 못했어요');
    }).then(paintFolder);
  });
  $('#set-folderMode').addEventListener('click', function (e) {
    var b = e.target.closest('.seg-btn'); if (!b) return;
    saved(Store.set({ folderMode: b.getAttribute('data-value') }));
    paintFolder();
  });

  /* ---------- 설정 파일 (사진·영상은 넣지 않아요) ---------- */
  var FILE_KEYS = ['className', 'message', 'showName', 'showMessage', 'showDate', 'accent', 'classArt', 'showArt',
    'folderMode', 'saveClip', 'shutterSound'];
  function fileName(s) {
    var n = (s.className || '우리반').replace(/\s+/g, '').replace(/[\\/:*?"<>|]/g, '') || '우리반';
    return '사진관_설정_' + n + '.json';
  }
  function exportSettings() {
    var s = Store.get(), out = { app: 'photo-studio', kind: '사진관 설정', version: 1, savedAt: new Date().toISOString(), settings: {} };
    FILE_KEYS.forEach(function (k) { out.settings[k] = s[k]; });
    var blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = fileName(s); a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000);
    note('설정 파일을 내보냈어요');
    return out;
  }
  function importSettings(text) {
    var o;
    try { o = JSON.parse(text); } catch (e) { return { ok: false, why: '설정 파일을 읽지 못했어요' }; }
    if (!o || o.app !== 'photo-studio' || !o.settings || typeof o.settings !== 'object') return { ok: false, why: '사진관 설정 파일이 아니에요' };
    var patch = {};
    FILE_KEYS.forEach(function (k) { if (k in o.settings) patch[k] = o.settings[k]; });
    var ok = Store.set(patch);
    fillSettings();
    return { ok: ok, why: ok ? '' : '이 기기에서는 저장이 안 돼요' };
  }
  $('#set-export').addEventListener('click', exportSettings);
  $('#set-import').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    f.text().then(function (t) {
      var r = importSettings(t);
      note(r.ok ? '설정을 불러왔어요' : r.why);
    });
  });

  /* ---------- 학년말 정리: 이 기기 기억 지우기 ---------- */
  function forgetDevice() {
    Store.clear();
    return Saver.forget().then(function () {
      return new Promise(function (resolve) {
        if (!window.indexedDB) { resolve(); return; }
        var req = indexedDB.deleteDatabase('photo-studio');
        req.onsuccess = req.onerror = req.onblocked = function () { resolve(); };
      });
    }).then(function () {
      fillSettings();
      paintSettings(Store.get());
      note('이 기기의 기억을 지웠어요');
    });
  }
  $('#set-forget').addEventListener('click', function () {
    if (!window.confirm('이 기기에 저장된 설정과 사진 폴더 연결을 모두 지울까요?\n(사진 파일은 지우지 않아요)')) return;
    forgetDevice();
  });

  function fillSettings() {
    var s = Store.get();
    fillCameras();
    paintFolder();
    paintDecor(s);
    $('#set-className').value = s.className;
    $('#set-message').value = s.message;
    $all('.switch[data-key]').forEach(function (btn) {
      paintSwitch(btn, s[btn.getAttribute('data-key')]);
    });
  }

  function saved(ok) { note(ok ? '저장했어요' : '이 기기에서는 저장이 안 돼요'); }

  ['className', 'message'].forEach(function (key) {
    var input = $('#set-' + key);
    input.addEventListener('input', function () {
      var patch = {}; patch[key] = input.value;
      saved(Store.set(patch));
    });
    // 반 이름을 비우고 나가면 기본 이름으로 되돌려요
    input.addEventListener('blur', function () {
      if (key === 'className' && !input.value.trim()) {
        input.value = Store.DEFAULTS.className;
        Store.set({ className: input.value });
      }
    });
  });

  $all('.switch[data-key]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-key');
      var patch = {}; patch[key] = !Store.get()[key];
      saved(Store.set(patch));
      paintSwitch(btn, patch[key]);
    });
  });

  // 입력 칸에서 엔터를 눌러도 화면이 새로 고쳐지지 않게
  $('#settings-form').addEventListener('submit', function (e) {
    e.preventDefault();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  });

  Store.onChange(function (s) {
    paintSettings(s);
    if (current === 'settings' && !$('#settings-form').contains(document.activeElement)) fillSettings();
  });

  /* ---------- 시작 ---------- */
  paintSettings(Store.get());
  // 다른 파일(booth.js 등)이 App.onScreen 을 다 걸고 난 뒤에 첫 화면을 보여요
  document.addEventListener('DOMContentLoaded', function () { show(screenFromHash()); });

  // 앱처럼 설치하고 인터넷 없이도 열 수 있게 (사진·영상은 저장하지 않아요)
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () {}); });
  }
})();
