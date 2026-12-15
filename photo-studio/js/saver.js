/* 우리반 찰칵 사진관 — 선생님 사진 폴더에 저장
   사진과 영상은 앱 안(localStorage·IndexedDB)에 두지 않고 선생님이 고른 폴더에만 저장해요.
   IndexedDB에는 '폴더 연결(핸들)' 하나만 기억해요. 파일 내용은 넣지 않아요.

   Saver.mode()            'folder' (크롬·엣지) | 'share' (아이패드·사파리) | 'download'
   Saver.status()          → Promise<{ mode, connected, permission, name }>
   Saver.pick()            사진 폴더 고르기 (버튼을 누른 순간에만)
   Saver.reopen()          폴더 다시 열기: 권한 다시 받기 (버튼을 누른 순간에만)
   Saver.save({ kind:'네컷'|'단체', image: Blob, video: {blob,type}|null, date })
                           → Promise<{ ok, how, folder, files:[이름], canceled }>
   Saver.download(...)     같은 이름으로 하나씩 내려받기
   Saver.directory()       → Promise<연결된 폴더 핸들|null> (모아 보기에서 써요)
   Saver.forget()          폴더 연결 지우기 */
(function () {
  'use strict';

  var DB = 'photo-studio', STORE = 'handles', KEY = 'dir';
  var memHandle = null;     // 이번에 쓰는 폴더 핸들
  var persist = true;       // 시험할 때만 false
  var env = {               // 시험 페이지에서 바꿔 끼울 수 있게
    supportsFolder: function () { return typeof window.showDirectoryPicker === 'function'; },
    share: function (data) { return navigator.share(data); },
    canShare: function (data) { return !!(navigator.canShare && navigator.share && navigator.canShare(data)); },
    clickDownload: function (a) { a.click(); }
  };

  /* ---------- IndexedDB: 폴더 핸들 하나만 ---------- */
  function idb() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error('IndexedDB 없음')); return; }
      var req = indexedDB.open(DB, 1);
      req.onupgradeneeded = function () { req.result.createObjectStore(STORE); };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }
  function idbDo(mode, fn) {
    return idb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, mode);
        var r = fn(tx.objectStore(STORE));
        tx.oncomplete = function () { db.close(); resolve(r && r.result); };
        tx.onerror = function () { db.close(); reject(tx.error); };
        tx.onabort = function () { db.close(); reject(tx.error); };
      });
    });
  }
  function loadHandle() {
    if (memHandle) return Promise.resolve(memHandle);
    if (!persist) return Promise.resolve(null);
    return idbDo('readonly', function (s) { return s.get(KEY); }).then(function (h) {
      memHandle = h || null;
      return memHandle;
    }).catch(function () { return null; });
  }
  function saveHandle(h) {
    memHandle = h;
    if (!persist) return Promise.resolve();
    return idbDo('readwrite', function (s) { return s.put(h, KEY); }).catch(function () {});
  }
  function forget() {
    memHandle = null;
    if (!persist) return Promise.resolve();
    return idbDo('readwrite', function (s) { return s.delete(KEY); }).catch(function () {});
  }

  /* ---------- 이름 ---------- */
  function pad(n, w) { n = String(n); while (n.length < (w || 2)) n = '0' + n; return n; }
  function dateKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function videoExt(type) { return /mp4/i.test(type || '') ? 'mp4' : 'webm'; }
  function baseName(date, kind, num) { return '사진관_' + dateKey(date) + '_' + kind + '_' + pad(num); }

  function mode() {
    if (env.supportsFolder()) return 'folder';
    return navigator.share ? 'share' : 'download';
  }

  function permissionOf(h) {
    if (!h) return Promise.resolve('none');
    if (!h.queryPermission) return Promise.resolve('granted');
    return h.queryPermission({ mode: 'readwrite' }).catch(function () { return 'prompt'; });
  }

  function status() {
    var m = mode();
    if (m !== 'folder') return Promise.resolve({ mode: m, connected: false, permission: 'none', name: '' });
    return loadHandle().then(function (h) {
      return permissionOf(h).then(function (perm) {
        return { mode: m, connected: !!h, permission: perm, name: h ? h.name : '' };
      });
    });
  }

  function pick() {
    return window.showDirectoryPicker({ id: 'photo-studio', mode: 'readwrite', startIn: 'pictures' }).then(function (h) {
      return saveHandle(h).then(function () { return h; });
    });
  }

  function reopen() {
    return loadHandle().then(function (h) {
      if (!h) throw new Error('연결된 폴더가 없어요');
      if (!h.requestPermission) return 'granted';
      return h.requestPermission({ mode: 'readwrite' });
    });
  }

  /* ---------- 폴더에 쓰기 ---------- */
  function listNames(dir) {
    var names = [];
    var it = dir.keys ? dir.keys() : null;
    if (!it) return Promise.resolve(names);
    function step() {
      return it.next().then(function (r) {
        if (r.done) return names;
        names.push(r.value && r.value.normalize ? r.value.normalize('NFC') : r.value);
        return step();
      });
    }
    return step();
  }

  function exists(dir, name) {
    return dir.getFileHandle(name).then(function () { return true; }, function (e) {
      if (e && (e.name === 'NotFoundError' || e.name === 'TypeMismatchError')) return false;
      throw e;
    });
  }

  function writeFile(dir, name, blob) {
    return dir.getFileHandle(name, { create: true }).then(function (fh) {
      return fh.createWritable().then(function (w) {
        return w.write(blob).then(function () { return w.close(); });
      });
    });
  }

  // 사진과 영상이 같은 번호를 쓰게: 그 번호의 사진도 영상도 없는 첫 번호
  function nextNumber(dir, date, kind) {
    var prefix = baseName(date, kind, 0).replace(/00$/, '');
    return listNames(dir).then(function (names) {
      var max = 0;
      names.forEach(function (n) {
        if (n.indexOf(prefix) !== 0) return;
        var m = /^(\d+)\./.exec(n.slice(prefix.length));
        if (m) max = Math.max(max, parseInt(m[1], 10));
      });
      var num = max + 1;
      function check() {
        var b = baseName(date, kind, num);
        return Promise.all([exists(dir, b + '.png'), exists(dir, b + '.webm'), exists(dir, b + '.mp4')]).then(function (r) {
          if (r[0] || r[1] || r[2]) { num += 1; return check(); }
          return num;
        });
      }
      return check();
    });
  }

  function saveToFolder(o, root) {
    var s = Store.get();
    var date = o.date || new Date();
    var folderName = s.folderMode === 'flat' ? '' : dateKey(date);
    var dirP = folderName ? root.getDirectoryHandle(folderName, { create: true }) : Promise.resolve(root);
    return dirP.then(function (dir) {
      return nextNumber(dir, date, o.kind).then(function (num) {
        var b = baseName(date, o.kind, num);
        var files = [{ name: b + '.png', blob: o.image }];
        if (o.video && s.saveClip) files.push({ name: b + '.' + videoExt(o.video.type), blob: o.video.blob });
        return files.reduce(function (p, f) {
          return p.then(function () { return writeFile(dir, f.name, f.blob); });
        }, Promise.resolve()).then(function () {
          return { ok: true, how: 'folder', folder: folderName || root.name, dated: !!folderName, files: files.map(function (f) { return f.name; }) };
        });
      });
    });
  }

  function filesFor(o) {
    var s = Store.get();
    var date = o.date || new Date();
    var b = baseName(date, o.kind, o.num || 1);
    var list = [{ name: b + '.png', blob: o.image, type: 'image/png' }];
    if (o.video && s.saveClip) {
      var t = (o.video.type || 'video/webm').split(';')[0];
      list.push({ name: b + '.' + videoExt(o.video.type), blob: o.video.blob, type: t });
    }
    return list;
  }

  function download(o) {
    var list = filesFor(o);
    list.forEach(function (f, i) {
      setTimeout(function () {
        var url = URL.createObjectURL(f.blob);
        var a = document.createElement('a');
        a.href = url; a.download = f.name;
        a.style.display = 'none';
        document.body.appendChild(a);
        env.clickDownload(a);
        setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000);
      }, i * 400);
    });
    return Promise.resolve({ ok: true, how: 'download', files: list.map(function (f) { return f.name; }) });
  }

  // 아이패드·사파리: 공유 창으로 사진 앱에 (사진과 영상 함께)
  function share(o) {
    var list = filesFor(o);
    var files;
    try {
      files = list.map(function (f) { return new File([f.blob], f.name, { type: f.type }); });
    } catch (e) { return download(o); }
    var data = { files: files };
    if (!env.canShare(data)) {
      // 영상과 함께 못 나누면 사진만이라도
      if (files.length > 1 && env.canShare({ files: [files[0]] })) data = { files: [files[0]] };
      else return download(o);
    }
    return env.share(data).then(function () {
      return { ok: true, how: 'share', files: data.files.map(function (f) { return f.name; }), partial: data.files.length < files.length };
    }, function (e) {
      if (e && e.name === 'AbortError') return { ok: false, canceled: true, how: 'share', files: [] };
      throw e;
    });
  }

  function save(o) {
    var m = mode();
    if (m === 'share') return share(o);
    if (m === 'download') return download(o);
    return loadHandle().then(function (h) {
      if (!h) { var e = new Error('사진 폴더를 먼저 골라 주세요'); e.code = 'no-folder'; throw e; }
      return permissionOf(h).then(function (perm) {
        if (perm !== 'granted') { var e2 = new Error('폴더를 다시 열어 주세요'); e2.code = 'need-permission'; throw e2; }
        return saveToFolder(o, h);
      });
    });
  }

  /* ---------- 저장 버튼 (완성 화면·단체사진에서 같이 써요) ----------
     Saver.mount(box, getPayload)  getPayload() → Promise<{ kind, image, video, date }>
     → { refresh(), reset() } */
  function mount(box, getPayload) {
    box.textContent = '';
    box.classList.add('saver');
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn btn-go saver-btn';
    var msg = document.createElement('p');
    msg.className = 'saver-msg'; msg.setAttribute('role', 'status'); msg.setAttribute('aria-live', 'polite');
    var retry = document.createElement('div');
    retry.className = 'saver-retry'; retry.hidden = true;
    var bRetry = document.createElement('button'); bRetry.type = 'button'; bRetry.className = 'btn'; bRetry.textContent = '다시 시도';
    var bDown = document.createElement('button'); bDown.type = 'button'; bDown.className = 'btn'; bDown.textContent = '내려받기';
    retry.appendChild(bRetry); retry.appendChild(bDown);
    box.appendChild(btn); box.appendChild(msg); box.appendChild(retry);

    var st = { mode: mode(), connected: false, permission: 'none', name: '' };
    var busy = false, done = false;

    function label() {
      if (done) return '저장했어요';
      if (st.mode === 'share') return '사진 앱에 저장';
      if (st.mode === 'download') return '내려받기';
      if (!st.connected) return '사진 폴더 고르고 저장';
      if (st.permission !== 'granted') return '폴더 다시 열고 저장';
      return '사진 폴더에 저장';
    }
    function paint() { btn.textContent = busy ? '저장하는 중…' : label(); btn.disabled = busy || done; }
    function refresh() { return status().then(function (x) { st = x; paint(); }); }

    function say(text) { msg.textContent = text; }
    function okText(r) {
      var both = r.files.length > 1;
      var what = both ? '사진과 영상을' : '사진을';
      if (r.how === 'folder') return r.dated ? what + ' ' + r.folder + ' 폴더에 저장했어요' : what + ' 사진 폴더(' + r.folder + ')에 저장했어요';
      if (r.how === 'share') return r.partial ? '사진을 보냈어요 (영상은 [내려받기]로 받아 주세요)' : what + ' 사진 앱으로 보냈어요';
      return what + ' 내려받았어요';
    }

    function run(prep) {
      if (busy) return;
      busy = true; retry.hidden = true; paint();
      say('');
      // 폴더 고르기·다시 열기는 버튼을 누른 그 순간에 먼저 해요
      var first = prep ? prep() : Promise.resolve();
      first.then(function () {
        say('영상까지 다 만들어지면 저장해요…');
        return getPayload();
      }).then(function (payload) {
        say('저장하고 있어요…');
        return save(payload).then(function (r) { return { r: r, payload: payload }; });
      }).then(function (x) {
        busy = false;
        if (x.r.canceled) { say('저장을 그만뒀어요'); paint(); return; }
        done = true;
        say(okText(x.r));
        if (x.r.partial) { retry.hidden = false; bRetry.hidden = true; }
        paint();
      }).catch(function (e) {
        busy = false;
        var why = e && e.code === 'no-folder' ? '사진 폴더를 고르지 않았어요.'
          : e && e.code === 'need-permission' ? '폴더를 열 권한을 받지 못했어요.'
          : e && e.name === 'AbortError' ? '폴더 고르기를 그만뒀어요.'
          : '저장하지 못했어요.';
        say(why + ' [다시 시도]를 누르거나 [내려받기]로 받아 주세요.');
        retry.hidden = false; bRetry.hidden = false;
        refresh();
        paint();
      });
    }

    btn.addEventListener('click', function () {
      if (st.mode === 'folder' && !st.connected) run(function () { return pick().then(function () { st.connected = true; st.permission = 'granted'; }); });
      else if (st.mode === 'folder' && st.permission !== 'granted') run(function () { return reopen().then(function (p) { if (p !== 'granted') { var e = new Error('권한 없음'); e.code = 'need-permission'; throw e; } st.permission = 'granted'; }); });
      else run(null);
    });
    bRetry.addEventListener('click', function () { btn.click(); });
    bDown.addEventListener('click', function () {
      getPayload().then(download).then(function (r) { say(okText(r)); });
    });

    paint();
    refresh();
    return {
      refresh: refresh,
      reset: function () { done = false; busy = false; retry.hidden = true; say(''); refresh(); }
    };
  }

  window.Saver = {
    mount: mount,
    mode: mode,
    status: status,
    pick: pick,
    reopen: reopen,
    save: save,
    download: download,
    forget: forget,
    directory: loadHandle,
    dateKey: dateKey,
    baseName: baseName,
    // 시험 페이지용
    _setDirectory: function (h, keep) { memHandle = h; persist = keep !== false; return keep !== false && h ? saveHandle(h) : Promise.resolve(); },
    _env: env
  };
})();
