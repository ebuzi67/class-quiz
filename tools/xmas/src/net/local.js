// 연습 모드 저장소: Firebase 없이 같은 브라우저의 여러 탭이 데이터를 함께 써요.
// (localStorage에 저장하고 BroadcastChannel로 다른 탭에 알려요)
const KEY = 'xmas-practice-db';
const CHANNEL = 'xmas-practice';

const split = (p) => p.split('/').filter(Boolean);
const overlaps = (a, b) => a === b || a.startsWith(b + '/') || b.startsWith(a + '/') || a === '' || b === '';

function readTree() {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
}
function writeTree(t) {
  try { localStorage.setItem(KEY, JSON.stringify(t)); } catch { /* 저장 못 하면 이 탭에서만 */ }
}
function getAt(tree, path) {
  let cur = tree;
  for (const k of split(path)) { if (cur == null || typeof cur !== 'object') return null; cur = cur[k]; }
  return cur === undefined ? null : cur;
}
function setAt(tree, path, val) {
  const keys = split(path);
  if (!keys.length) return val ?? {};
  let cur = tree;
  for (let i = 0; i < keys.length - 1; i++) {
    if (cur[keys[i]] == null || typeof cur[keys[i]] !== 'object') cur[keys[i]] = {};
    cur = cur[keys[i]];
  }
  const last = keys[keys.length - 1];
  if (val === null || val === undefined) delete cur[last]; else cur[last] = clone(val);
  return tree;
}
const clone = (v) => (v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v);
// 빈 객체는 없는 것과 같아요(Firebase와 똑같이)
function prune(o) {
  if (!o || typeof o !== 'object') return o;
  for (const k of Object.keys(o)) { o[k] = prune(o[k]); if (o[k] === null || (typeof o[k] === 'object' && !Object.keys(o[k]).length)) delete o[k]; }
  return o;
}
let keyCounter = 0;
export function newKey() {
  return Date.now().toString(36) + (keyCounter++).toString(36).padStart(2, '0') + Math.random().toString(36).slice(2, 7);
}

export function createLocalDb() {
  let uid = null;
  try { uid = sessionStorage.getItem('xmas-practice-uid'); } catch { /* */ }
  if (!uid) { uid = 'u' + newKey(); try { sessionStorage.setItem('xmas-practice-uid', uid); } catch { /* */ } }

  const listeners = new Set();
  const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL) : null;
  const disconnectPaths = new Set();

  function notify(paths, local = true) {
    const tree = readTree();
    for (const l of listeners) if (paths.some((p) => overlaps(p, l.path))) l.cb(clone(getAt(tree, l.path)));
    if (local && bc) bc.postMessage({ paths });
  }
  bc?.addEventListener('message', (e) => notify(e.data.paths, false));
  addEventListener('storage', (e) => { if (e.key === KEY) notify([''], false); });
  addEventListener('pagehide', () => {
    if (!disconnectPaths.size) return;
    const t = readTree();
    for (const p of disconnectPaths) setAt(t, p, null);
    writeTree(prune(t));
    notify([...disconnectPaths]);
  });

  const db = {
    kind: 'practice',
    uid,
    serverTime: () => Date.now(),
    newKey: () => newKey(),
    async get(path) { return clone(getAt(readTree(), path)); },
    async set(path, val) { const t = readTree(); writeTree(prune(setAt(t, path, val))); notify([path]); },
    async remove(path) { return db.set(path, null); },
    /** 여러 곳을 한 번에 바꾸기: { 'a/b': 1, 'c': {...} } */
    async update(path, obj) {
      const t = readTree();
      const paths = [];
      for (const [k, v] of Object.entries(obj)) { const p = path ? `${path}/${k}` : k; setAt(t, p, v); paths.push(p); }
      writeTree(prune(t));
      notify(paths);
    },
    /** 값 바꾸기 함수를 적용 (undefined를 돌려주면 그만둬요) */
    async transaction(path, fn) {
      const t = readTree();
      const next = fn(clone(getAt(t, path)));
      if (next === undefined) return { committed: false, value: getAt(t, path) };
      writeTree(prune(setAt(t, path, next)));
      notify([path]);
      return { committed: true, value: next };
    },
    on(path, cb) {
      const l = { path, cb };
      listeners.add(l);
      cb(clone(getAt(readTree(), path)));
      return () => listeners.delete(l);
    },
    onDisconnectRemove(path) { disconnectPaths.add(path); },
    onConnected(cb) { cb(true); return () => {}; },
    /** 연습 모드 데이터를 모두 지우기 */
    resetAll() { writeTree({}); notify(['']); },
  };
  return db;
}
