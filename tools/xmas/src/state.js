// 이 기기에서 쓰는 상태(바구니, 도장, 설정). 네트워크가 끊겨도 날아가지 않게 기기에 저장해요.
// (마일스톤 5에서 Firebase/연습 모드와 연결돼요)
const KEY = 'xmas-state-v1';
const listeners = new Set();

const defaults = () => ({
  basket: [],                 // 선물 id, 최대 3개
  stamps: { shop: false, post: false, bell: false, photo: false },
  ornaments: [],              // 찾은 숨은 오너먼트 id
  settings: { sound: false, light: false, easy: false, speech: false },
  guideSeen: false,
  // 쓰던 포장·편지(네트워크가 끊겨도 날아가지 않게 기기에 저장)
  draft: { wrap: 'red', ribbon: 'cream', paper: 'plain', font: 'hand', seal: 'heart', to: '', text: '', drawing: '' },
  sent: [],                   // 보낸 선물 (마일스톤 5에서 서버로 가요)
});

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s) return { ...defaults(), ...s, stamps: { ...defaults().stamps, ...s.stamps }, settings: { ...defaults().settings, ...s.settings }, draft: { ...defaults().draft, ...s.draft } };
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

/** 오너먼트를 주워요. 처음 주웠을 때만 true */
export function findOrnament(id) {
  if (!Array.isArray(state.ornaments)) state.ornaments = [];
  if (state.ornaments.includes(id)) return false;
  state.ornaments.push(id);
  save();
  return true;
}

export const ornamentCount = () => (Array.isArray(state.ornaments) ? state.ornaments.length : 0);

export const stampCount = () => Object.values(state.stamps).filter(Boolean).length;

/** 편지·포장 고른 것 저장 (글자를 칠 때마다 부르면 너무 잦아서 잠깐 모았다가 저장) */
let draftTimer = null;
export function saveDraft(patch, { now = false } = {}) {
  Object.assign(state.draft, patch);
  clearTimeout(draftTimer);
  if (now) save();
  else draftTimer = setTimeout(save, 400);
}

/** 지금 고른 포장·편지로 보낼 선물을 만들어요 (아직 보내지는 않아요) */
export function makeGift() {
  const d = state.draft;
  return {
    id: `g${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    items: [...state.basket],
    wrap: d.wrap, ribbon: d.ribbon, paper: d.paper, font: d.font, seal: d.seal,
    to: d.to, text: d.text.trim(), drawing: d.drawing || '', at: Date.now(),
  };
}

/** 보내기에 성공했을 때: 바구니와 편지 글을 비우고 보낸 목록에 넣어요 */
export function commitSent(gift) {
  state.sent.push(gift);
  state.basket = [];
  state.draft = { ...state.draft, to: '', text: '', drawing: '' };
  save();
}
