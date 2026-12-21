/* 걷은 과제 저장하기 (선생님 기기에만 저장, 서버에는 안 올려요)
   - 크롬·엣지: 폴더를 한 번 고르면 그 안에 "날짜_과제명" 폴더를 만들고 "05번_별빛_원래이름"으로 저장해요.
     같은 학생이 다시 내면 "05번_별빛_원래이름_2"처럼 번호를 붙여요. 고른 폴더는 IndexedDB에 기억해요.
   - 다른 브라우저: 걷은 파일을 기억해 두었다가 마지막에 ZIP 하나로 한 번에 내려받아요. */
window.CR = window.CR || {};
(function () {
  var DB = 'class-remote', STORE = 'kv';
  var dir = null;       // 고른 폴더
  var memory = [];      // 폴더를 못 쓰는 브라우저: [{ folder, name, blob }]

  function idb() {
    return new Promise(function (ok, bad) {
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(STORE); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { bad(r.error); };
    });
  }
  function kv(mode, fn) {
    return idb().then(function (db) {
      return new Promise(function (ok, bad) {
        var tx = db.transaction(STORE, mode), req = fn(tx.objectStore(STORE));
        tx.oncomplete = function () { ok(req && req.result); };
        tx.onerror = function () { bad(tx.error); };
      });
    });
  }

  function canFolder() { return typeof window.showDirectoryPicker === 'function'; }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  // 파일 이름에 못 쓰는 글자를 바꿔요
  function safe(s) { return String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/\s+/g, ' ').trim().slice(0, 60) || '이름없음'; }
  function folderName(title) { return today() + '_' + safe(title || '과제'); }
  function baseName(n, nick, orig) { return pad2(n) + '번_' + safe(nick) + '_' + safe(orig); }
  function withNum(name, k) {
    if (k < 2) return name;
    var dot = name.lastIndexOf('.');
    return dot > 0 ? name.slice(0, dot) + '_' + k + name.slice(dot) : name + '_' + k;
  }

  function loadDir() {
    if (dir || !canFolder()) return Promise.resolve(dir);
    return kv('readonly', function (s) { return s.get('saveDir'); }).then(function (h) { dir = h || null; return dir; }).catch(function () { return null; });
  }
  // 버튼을 누를 때(사용자 동작 안에서) 불러야 권한을 물어볼 수 있어요
  function ensurePermission() {
    return loadDir().then(function (h) {
      if (!h || !h.queryPermission) return !!h;
      return h.queryPermission({ mode: 'readwrite' }).then(function (p) {
        if (p === 'granted') return true;
        return h.requestPermission({ mode: 'readwrite' }).then(function (q) { return q === 'granted'; });
      });
    }).catch(function () { return false; });
  }
  function pickFolder() {
    if (!canFolder()) return Promise.resolve(null);
    return window.showDirectoryPicker({ id: 'class-remote', mode: 'readwrite' }).then(function (h) {
      dir = h;
      return kv('readwrite', function (s) { return s.put(h, 'saveDir'); }).catch(function () {}).then(function () { return h; });
    });
  }

  function exists(folder, name) {
    return folder.getFileHandle(name).then(function () { return true; }, function () { return false; });
  }
  function freeName(folder, name, k) {
    k = k || 1;
    var cand = withNum(name, k);
    return exists(folder, cand).then(function (yes) { return yes ? freeName(folder, name, k + 1) : cand; });
  }

  // 저장 → 실제로 쓴 이름을 돌려줘요
  function save(task, n, nick, orig, blob) {
    var fname = folderName(task.title), base = baseName(n, nick, orig);
    if (dir) {
      return dir.getDirectoryHandle(fname, { create: true }).then(function (folder) {
        return freeName(folder, base).then(function (name) {
          return folder.getFileHandle(name, { create: true }).then(function (fh) {
            return fh.createWritable();
          }).then(function (w) {
            return w.write(blob).then(function () { return w.close(); });
          }).then(function () { return { name: name, where: 'folder', folder: fname }; });
        });
      });
    }
    var k = 1, taken = memory.filter(function (m) { return m.folder === fname; }).map(function (m) { return m.name; });
    while (taken.indexOf(withNum(base, k)) >= 0) k++;
    var name = withNum(base, k);
    memory.push({ folder: fname, name: name, blob: blob });
    return Promise.resolve({ name: name, where: 'memory', folder: fname });
  }

  function memoryCount() { return memory.length; }
  function downloadAll() {
    if (!memory.length) return Promise.resolve(false);
    var files = memory.map(function (m) { return { path: m.folder + '/' + m.name, blob: m.blob }; });
    return CR.zip.make(files).then(function (zip) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(zip);
      a.download = (memory.length && memory[memory.length - 1].folder || '과제') + '.zip';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
      return true;
    });
  }

  CR.saver = {
    canFolder: canFolder, loadDir: loadDir, pickFolder: pickFolder, ensurePermission: ensurePermission,
    hasFolder: function () { return !!dir; }, folderLabel: function () { return dir ? dir.name : ''; },
    save: save, memoryCount: memoryCount, downloadAll: downloadAll,
    _names: { folderName: folderName, baseName: baseName, withNum: withNum }
  };
})();
