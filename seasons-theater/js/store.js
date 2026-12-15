// 설정 저장: 작은 설정 데이터만 이 기기의 localStorage에 JSON으로 저장해요.
// 사진·영상·음악 파일은 저장하지 않고 "이름·크기·수정한 날"로만 가리켜요.
import { SEASONS } from './config.js';

export const APP_ID = 'seasons-theater';
export const DATA_VERSION = 1;
const KEY = 'seasons-theater.data';
const REMEMBER_KEY = 'seasons-theater.remember'; // 'off'면 이 기기에 저장하지 않아요

const listeners = new Set();
let data = blank();
let remember = true;

function blank() {
  return { app: APP_ID, version: DATA_VERSION, currentId: null, theaters: {} };
}

export function newId(prefix) {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

function now() {
  return new Date().toISOString();
}

// 3월에 학년이 시작하니까 1~2월이면 작년 학년도예요.
export function guessYear(date = new Date()) {
  return date.getMonth() < 2 ? date.getFullYear() - 1 : date.getFullYear();
}

export function defaultSettings() {
  return {
    secondsPerScene: 6,
    music: [],
    letter: '',
    teacherName: '', // 크레딧에 나올 선생님 이름 (비면 '담임 선생님')
    program: { countdown: true, seasons: true, laughs: true, awards: true, letter: true, credits: true },
    invite: { date: '', time: '', place: '' },
  };
}

export function makeTheater({ className = '', year } = {}) {
  const t = now();
  return {
    id: newId('t'),
    className: String(className).trim(),
    year: Number(year) || guessYear(),
    createdAt: t,
    updatedAt: t,
    exportedAt: null,
    settings: defaultSettings(),
    scenes: [],
    friends: [],
  };
}

const str = (v, max = 400) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v, fallback = 0) => (Number.isFinite(Number(v)) ? Number(v) : fallback);
const seasonNames = SEASONS.map((s) => s.name);

// 불러온 설정을 앱이 쓰는 모양으로 맞춰요. 빠진 칸은 기본값으로 채워요.
export function normalizeTheater(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('not-theater');
  const base = makeTheater();
  const t = {
    id: str(raw.id, 80) || base.id,
    className: str(raw.className, 40),
    year: num(raw.year, base.year),
    createdAt: str(raw.createdAt, 40) || base.createdAt,
    updatedAt: str(raw.updatedAt, 40) || base.updatedAt,
    exportedAt: str(raw.exportedAt, 40) || null,
    settings: { ...defaultSettings(), ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {}) },
    scenes: Array.isArray(raw.scenes) ? raw.scenes : [],
    friends: Array.isArray(raw.friends) ? raw.friends : [],
  };
  const s = t.settings;
  s.secondsPerScene = [4, 6, 8].includes(Number(s.secondsPerScene)) ? Number(s.secondsPerScene) : 6;
  s.music = Array.isArray(s.music) ? s.music.filter((m) => typeof m === 'string').slice(0, 3) : [];
  s.letter = str(s.letter, 300);
  s.teacherName = str(s.teacherName, 20).trim(); // 예전 설정 파일에는 없어서 빈 칸이 돼요
  s.program = { ...defaultSettings().program, ...(s.program && typeof s.program === 'object' ? s.program : {}) };
  for (const k of Object.keys(s.program)) s.program[k] = Boolean(s.program[k]);
  s.invite = { ...defaultSettings().invite, ...(s.invite && typeof s.invite === 'object' ? s.invite : {}) };
  for (const k of Object.keys(s.invite)) s.invite[k] = str(s.invite[k], 60);

  t.scenes = t.scenes
    .filter((sc) => sc && typeof sc === 'object' && typeof sc.name === 'string' && seasonNames.includes(sc.season))
    .map((sc) => ({
      id: str(sc.id, 80) || newId('s'),
      season: sc.season,
      order: num(sc.order),
      name: str(sc.name, 260),
      path: str(sc.path, 400),
      size: num(sc.size),
      lastModified: num(sc.lastModified),
      kind: sc.kind === 'video' ? 'video' : 'photo',
      duration: sc.duration == null ? null : num(sc.duration, null),
      caption: str(sc.caption, 30),
      laugh: Boolean(sc.laugh),
    }));
  for (const name of seasonNames) renumber(t, name);
  t.friends = t.friends.filter((f) => f && typeof f === 'object').map((f, i) => normalizeFriend(f, i));
  return t;
}

export function normalizeFriend(f, i = 0) {
  return {
    id: str(f.id, 80) || newId('f'),
    order: num(f.order, i),
    nick: str(f.nick, 20),
    body: num(f.body, 0),
    hat: num(f.hat, 5),
    prop: num(f.prop, 5),
    award: str(f.award, 30),
    praise: str(f.praise, 40),
  };
}

function load() {
  remember = localStorage.getItem(REMEMBER_KEY) !== 'off';
  if (!remember) return;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && raw.app === APP_ID && raw.theaters) {
      data = blank();
      for (const [id, t] of Object.entries(raw.theaters)) {
        try { data.theaters[id] = normalizeTheater(t); } catch { /* 망가진 극장은 건너뛰어요 */ }
      }
      data.currentId = data.theaters[raw.currentId] ? raw.currentId : Object.keys(data.theaters)[0] || null;
    }
  } catch (e) {
    console.warn('설정을 읽지 못했어요', e);
  }
}

function save() {
  if (!remember) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (e) {
    console.warn('설정을 저장하지 못했어요', e);
  }
}

function emit(reason) {
  listeners.forEach((fn) => fn(reason));
}

export function onStoreChange(fn) {
  listeners.add(fn);
}

export function current() {
  return data.theaters[data.currentId] || null;
}

export function listTheaters() {
  return Object.values(data.theaters).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function getTheater(id) {
  return data.theaters[id] || null;
}

export function createTheater(info) {
  const t = makeTheater(info);
  data.theaters[t.id] = t;
  data.currentId = t.id;
  save();
  emit('theater');
  return t;
}

export function selectTheater(id) {
  if (!data.theaters[id]) return;
  data.currentId = id;
  save();
  emit('theater');
}

// 지금 극장을 고쳐요. quiet면 화면을 다시 그리라고 알리지 않아요(글자 입력 중일 때).
export function update(fn, { quiet = false } = {}) {
  const t = current();
  if (!t) return null;
  fn(t);
  t.updatedAt = now();
  save();
  if (!quiet) emit('change');
  return t;
}

export function putTheater(theater, { asNew = false } = {}) {
  const t = normalizeTheater(theater);
  if (asNew) {
    t.id = newId('t');
    t.createdAt = now();
  }
  data.theaters[t.id] = t;
  data.currentId = t.id;
  save();
  emit('theater');
  return t;
}

export function deleteTheater(id) {
  delete data.theaters[id];
  if (data.currentId === id) data.currentId = Object.keys(data.theaters)[0] || null;
  save();
  emit('theater');
}

export function markExported() {
  const t = current();
  if (!t) return;
  t.exportedAt = now();
  t.updatedAt = t.exportedAt;
  save();
  emit('exported');
}

// 설정을 바꾼 뒤 아직 설정 파일로 내보내지 않았는지
export function needsExport(t = current()) {
  if (!t || (!t.scenes.length && !t.friends.length)) return false;
  return !t.exportedAt || t.updatedAt > t.exportedAt;
}

export function remembers() {
  return remember;
}

export function setRemember(on) {
  remember = on;
  if (on) {
    localStorage.removeItem(REMEMBER_KEY);
    save();
  } else {
    localStorage.removeItem(KEY);
    localStorage.setItem(REMEMBER_KEY, 'off');
  }
  emit('remember');
}

/* ---------- 장면 ---------- */
export function scenesOf(t, season) {
  return t.scenes.filter((s) => s.season === season).sort((a, b) => a.order - b.order);
}

export function renumber(t, season) {
  scenesOf(t, season).forEach((s, i) => { s.order = i; });
}

export function sceneFromItem(item, season, order) {
  return {
    id: newId('s'),
    season,
    order,
    name: item.name,
    path: item.path,
    size: item.size,
    lastModified: item.lastModified,
    kind: item.kind,
    duration: item.duration ?? null,
    caption: '',
    laugh: false,
  };
}

load();
