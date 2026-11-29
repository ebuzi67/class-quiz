// 연습 모드 / Firebase 모드 중 하나를 골라 연결해요.
import { createLocalDb } from './local.js';

export function firebaseConfig() {
  // 개발용: ?emu=1이면 내 컴퓨터의 Firebase 에뮬레이터에 붙어요
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('emu')) {
    return { apiKey: 'demo-key', authDomain: 'demo-xmas.firebaseapp.com', databaseURL: 'http://127.0.0.1:9000?ns=demo-xmas-default-rtdb', projectId: 'demo-xmas', appId: 'demo', emulator: '127.0.0.1' };
  }
  const c = (typeof window !== 'undefined' && window.XMAS_FIREBASE) || {};
  return c.apiKey && c.databaseURL ? c : null;
}

export function isPractice() {
  return !firebaseConfig() || new URLSearchParams(location.search).has('practice');
}

let cached = null;
export function connect() {
  if (!cached) {
    cached = isPractice()
      ? Promise.resolve(createLocalDb())
      : import('./firebase.js').then((m) => m.createFirebaseDb(firebaseConfig()));
  }
  return cached;
}
