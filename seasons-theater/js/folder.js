// 사진 폴더: 선생님 폴더의 사진·영상·음악을 "메모리에서만" 불러와요.
// 파일을 줄이거나 다시 저장하지 않아요. 미리보기도 메모리에서 만들고 다 쓰면 풀어 줘요.
import { MEDIA, MONTH_SEASON, SEASONS } from './config.js';

const listeners = new Set();
const thumbs = new Map(); // item.key → 미리보기 주소
const waiting = new Map(); // item.key → 만드는 중인 Promise
let lib = emptyLibrary();

function emptyLibrary() {
  return { loaded: false, source: '', name: '', items: [], unsupported: [] };
}

export const canPickFolder = typeof window.showDirectoryPicker === 'function';

export function library() {
  return lib;
}

export function onLibraryChange(fn) {
  listeners.add(fn);
}

function emit() {
  listeners.forEach((fn) => fn(lib));
}

/* ---------- 폴더 핸들 기억하기 (IndexedDB) ---------- */
const DB_NAME = 'seasons-theater';
const DB_STORE = 'handles';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(DB_STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idb(mode, fn) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, mode);
      const req = fn(tx.objectStore(DB_STORE));
      tx.oncomplete = () => resolve(req?.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function savedFolder() {
  try {
    return (await idb('readonly', (s) => s.get('photos'))) || null;
  } catch {
    return null;
  }
}

async function rememberFolder(handle) {
  try {
    await idb('readwrite', (s) => s.put(handle, 'photos'));
  } catch (e) {
    console.warn('폴더를 기억하지 못했어요', e);
  }
}

export async function forgetFolder() {
  try {
    await idb('readwrite', (s) => s.delete('photos'));
  } catch { /* 없으면 그냥 넘어가요 */ }
}

/* ---------- 불러오기 ---------- */
// 크롬·엣지: 폴더 통째로 고르기. rememberIt이 false면 핸들을 기억하지 않아요.
export async function pickFolder({ rememberIt = true } = {}) {
  const handle = await window.showDirectoryPicker({ id: 'seasons-theater', mode: 'read' });
  if (rememberIt) await rememberFolder(handle);
  await loadFromHandle(handle);
}

// 기억해 둔 폴더를 다시 열어요. 권한만 다시 물어요.
export async function reopenFolder() {
  const handle = await savedFolder();
  if (!handle) return false;
  let perm = handle.queryPermission ? await handle.queryPermission({ mode: 'read' }) : 'granted';
  if (perm !== 'granted' && handle.requestPermission) perm = await handle.requestPermission({ mode: 'read' });
  if (perm !== 'granted') {
    const err = new Error('권한이 없어요');
    err.name = 'NotAllowedError';
    throw err;
  }
  await loadFromHandle(handle);
  return true;
}

async function loadFromHandle(handle) {
  const found = [];
  await walk(handle, '', 0, found);
  setLibrary('folder', handle.name, found);
}

async function walk(dir, path, depth, out) {
  for await (const [name, child] of dir.entries()) {
    if (name.startsWith('.')) continue;
    if (child.kind === 'directory') {
      if (depth < MEDIA.maxDepth) await walk(child, `${path}${name}/`, depth + 1, out);
    } else {
      try {
        out.push({ file: await child.getFile(), path });
      } catch (e) {
        out.push({ file: null, name, path, error: '파일을 열 수 없어요. 다른 프로그램에서 쓰고 있지 않은지 봐 주세요.' });
      }
    }
  }
}

// 아이패드와 그 밖의 브라우저: 여러 장 한꺼번에 고르기
export function loadFromFiles(fileList) {
  const found = [...fileList].map((file) => ({
    file,
    path: file.webkitRelativePath ? file.webkitRelativePath.split('/').slice(1, -1).map((p) => `${p}/`).join('') : '',
  }));
  const top = fileList[0]?.webkitRelativePath?.split('/')[0];
  setLibrary('files', top || `고른 파일 ${found.length}개`, found);
}

function extOf(name) {
  const i = name.lastIndexOf('.');
  return i < 0 ? '' : name.slice(i + 1).toLowerCase();
}

function kindOf(ext) {
  if (MEDIA.photo.includes(ext)) return 'photo';
  if (MEDIA.video.includes(ext)) return 'video';
  if (MEDIA.music.includes(ext)) return 'music';
  return null;
}

// 폴더 이름으로 계절을 짐작해요: '봄'·'여름방학', '3월', '03', '2026-03' 같은 이름
export function guessSeason(path) {
  const parts = path.split('/').filter(Boolean).reverse(); // 가장 가까운 폴더부터
  for (const part of parts) {
    const p = part.trim();
    const named = SEASONS.find((s) => p.includes(s.name));
    if (named) return named.name;
    const m = p.match(/^(\d{1,2})\s*월/) || p.match(/^(\d{1,2})$/) || p.match(/^(\d{1,2})[\s._-]/) || p.match(/^\d{4}[\s._-]?(\d{1,2})(?:\D|$)/);
    if (m && MONTH_SEASON[Number(m[1])]) return MONTH_SEASON[Number(m[1])];
  }
  return null;
}

function setLibrary(source, name, found) {
  releaseThumbs();
  const items = [];
  const unsupported = [];
  for (const f of found) {
    const fileName = f.file ? f.file.name : f.name;
    const lower = fileName.toLowerCase();
    if (lower.startsWith('.') || MEDIA.ignore.includes(lower)) continue;
    if (!f.file) {
      unsupported.push({ name: fileName, path: f.path, reason: f.error });
      continue;
    }
    const ext = extOf(fileName);
    const kind = kindOf(ext);
    if (!kind) {
      unsupported.push({ name: fileName, path: f.path, reason: MEDIA.reasons[ext] || MEDIA.reasons.other });
      continue;
    }
    items.push({
      key: `${f.path}${fileName}|${f.file.size}|${f.file.lastModified}`,
      name: fileName,
      path: f.path,
      size: f.file.size,
      lastModified: f.file.lastModified,
      kind,
      ext,
      season: kind === 'music' ? null : guessSeason(f.path),
      duration: null,
      broken: false,
      file: f.file,
    });
  }
  const collator = new Intl.Collator('ko', { numeric: true });
  items.sort((a, b) => collator.compare(a.path + a.name, b.path + b.name));
  lib = { loaded: true, source, name, items, unsupported };
  emit();
}

export function itemsOf(kind) {
  return lib.items.filter((i) => i.kind === kind);
}

export function findItem(key) {
  return lib.items.find((i) => i.key === key) || null;
}

/* ---------- 설정과 사진 잇기 ---------- */
// 설정의 장면을 폴더의 파일과 이어요.
// 결과: 장면 id → 파일, 찾을 수 없는 장면, 이름이 바뀐 것 같은 장면, 아직 안 넣은 파일
const declined = new Set(); // '이 사진이 아니에요'라고 답한 짝
export function declineRename(sceneId, itemKey) {
  declined.add(`${sceneId}|${itemKey}`);
}

export function linkScenes(theater) {
  const result = { bySceneId: new Map(), missing: [], renamed: [], unplaced: [] };
  if (!lib.loaded || !theater) return result;
  const media = lib.items.filter((i) => i.kind !== 'music');
  const byName = new Map();
  for (const item of media) {
    if (!byName.has(item.name)) byName.set(item.name, []);
    byName.get(item.name).push(item);
  }
  const used = new Set();
  const left = [];
  for (const scene of theater.scenes) {
    const list = (byName.get(scene.name) || []).filter((i) => !used.has(i.key));
    const item = list.find((i) => i.size === scene.size && i.path === scene.path) || list.find((i) => i.size === scene.size) || list.find((i) => i.path === scene.path) || list[0];
    if (item) {
      used.add(item.key);
      result.bySceneId.set(scene.id, item);
    } else {
      left.push(scene);
    }
  }
  for (const scene of left) {
    const twin = media.find((i) => !used.has(i.key) && i.kind === scene.kind && i.size === scene.size &&
      i.lastModified === scene.lastModified && !declined.has(`${scene.id}|${i.key}`));
    if (twin) {
      used.add(twin.key);
      result.renamed.push({ scene, item: twin });
    } else {
      result.missing.push(scene);
    }
  }
  result.unplaced = media.filter((i) => !used.has(i.key));
  return result;
}

export function linkMusic(names) {
  const music = itemsOf('music');
  return names.map((name) => ({ name, item: music.find((m) => m.name === name) || null }));
}

/* ---------- 미리보기 (메모리에서만) ---------- */
let running = 0;
const queue = [];

function runQueue() {
  while (running < 2 && queue.length) {
    const job = queue.shift();
    running++;
    job().finally(() => {
      running--;
      runQueue();
    });
  }
}

export function thumb(item) {
  if (!item) return Promise.resolve(null);
  if (thumbs.has(item.key)) return Promise.resolve(thumbs.get(item.key));
  if (waiting.has(item.key)) return waiting.get(item.key);
  const libAtStart = lib;
  const p = new Promise((resolve) => {
    queue.push(async () => {
      let url = null;
      try {
        const canvas = item.kind === 'video' ? await videoFrame(item) : await photoFrame(item);
        const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.8));
        if (blob && lib === libAtStart) {
          url = URL.createObjectURL(blob);
          thumbs.set(item.key, url);
        }
      } catch (e) {
        item.broken = true;
      }
      waiting.delete(item.key);
      resolve(url);
    });
    runQueue();
  });
  waiting.set(item.key, p);
  return p;
}

async function photoFrame(item) {
  const bitmap = await createImageBitmap(item.file, { resizeWidth: MEDIA.thumbWidth, resizeQuality: 'medium' });
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext('2d').drawImage(bitmap, 0, 0);
  bitmap.close();
  return canvas;
}

function videoFrame(item) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(item.file);
    const video = document.createElement('video');
    const done = (fn) => {
      clearTimeout(timer);
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
      fn();
    };
    const timer = setTimeout(() => done(() => reject(new Error('timeout'))), 10000);
    video.muted = true;
    video.preload = 'metadata';
    video.playsInline = true;
    video.onloadedmetadata = () => {
      item.duration = Number.isFinite(video.duration) ? Math.round(video.duration) : null;
      video.currentTime = Math.min(0.5, (video.duration || 1) / 2);
    };
    video.onseeked = () => {
      const w = MEDIA.thumbWidth;
      const h = Math.round((w * video.videoHeight) / video.videoWidth) || Math.round(w * 0.5625);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(video, 0, 0, w, h);
      done(() => resolve(canvas));
    };
    video.onerror = () => done(() => reject(new Error('video')));
    video.src = url;
  });
}

// 영상 길이만 알아내요 (미리보기를 만들면서 같이 알아내요)
export async function videoDuration(item) {
  if (item.duration != null) return item.duration;
  await thumb(item);
  return item.duration;
}

export function releaseThumbs() {
  for (const url of thumbs.values()) URL.revokeObjectURL(url);
  thumbs.clear();
  waiting.clear();
  queue.length = 0;
}

// 상영처럼 원본이 필요할 때: 주소를 만들고, 다 쓰면 release()로 풀어요.
export function openUrl(item) {
  const url = URL.createObjectURL(item.file);
  return { url, release: () => URL.revokeObjectURL(url) };
}

window.addEventListener('pagehide', releaseThumbs);
window.addEventListener('pageshow', (e) => { if (e.persisted) emit(); });
