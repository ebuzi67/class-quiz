// 이 기기에서 쓰는 상태(바구니, 도장, 설정). 네트워크가 끊겨도 날아가지 않게 기기에 저장해요.
// (마일스톤 5에서 Firebase/연습 모드와 연결돼요)
const KEY = 'xmas-state-v1';
const listeners = new Set();

const defaults = () => ({
  basket: [],                 // 선물 id, 최대 3개
  stamps: { shop: false, post: false, bell: false, photo: false },
  settings: { sound: false, light: false, easy: false, speech: false },
  guideSeen: false,
});

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s) return { ...defaults(), ...s, stamps: { ...defaults().stamps, ...s.stamps }, settings: { ...defaults().settings, ...s.settings } };
  } catch { /* 저장소를 못 쓰는 기기(사생활 보호 모드 등)는 기본값으로 */ }
  return defaults();
}

export const state = load();
export const BASKET_MAX = 3;

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 저장 못 해도 계속 동작 */ }
  for (const f of listeners) f(state);
}

export function onChange(f) {
  listeners.add(f);
  return () => listeners.delete(f);
}

export function addToBasket(id) {
  if (state.basket.length >= BASKET_MAX || state.basket.includes(id)) return false;
  state.basket.push(id);
  save();
  return true;
}

export function removeFromBasket(id) {
  state.basket = state.basket.filter((x) => x !== id);
  save();
}

/** 도장을 찍어요. 처음 찍었을 때만 true */
export function stamp(key) {
  if (state.stamps[key]) return false;
  state.stamps[key] = true;
  save();
  return true;
}

export const stampCount = () => Object.values(state.stamps).filter(Boolean).length;
