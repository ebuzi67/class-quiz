// "선물 열기": 선생님이 누르면 meta.phase가 play → counting(5초) → opened 로 바뀌어요.
// 모든 학생 기기와 전자칠판이 이 값을 보고 카운트다운과 열기 화면을 보여 줘요.
import { cls } from './classroom.js';

export const COUNT_SECONDS = 5;

/** 열기 시작 (선생님 화면·전자칠판). 이 기기가 5초 뒤 opened로 바꿔요 */
export async function startOpening(db, code) {
  await db.update(`${cls(code)}/meta`, { phase: 'counting', countAt: db.serverTime() });
  setTimeout(() => db.update(`${cls(code)}/meta`, { phase: 'opened', openedAt: db.serverTime() }).catch(() => {}), COUNT_SECONDS * 1000 + 300);
}

/** 연습·실수했을 때: 다시 닫기 */
export const closeOpening = (db, code) => db.update(`${cls(code)}/meta`, { phase: 'play', countAt: null, openedAt: null });

/** 아직 못 받은 학생(출석생 중) */
export function zeroReceivers(roster, gifts) {
  const recv = {};
  for (const g of Object.values(gifts || {})) recv[g.to] = (recv[g.to] || 0) + 1;
  return Object.keys(roster || {}).sort().filter((s) => !roster[s].absent && !recv[s]);
}

/** 학급 기록 카드에 쓸 숫자들 (letters는 선생님만 읽을 수 있어요) */
export function classRecord({ gifts = {}, letters = {}, roster = {} }, GIFTS) {
  const list = Object.entries(gifts);
  const itemCount = {};
  let words = 0, withLetter = 0;
  for (const [gid] of list) {
    const L = letters[gid];
    if (!L) continue;
    for (const id of L.items || []) itemCount[id] = (itemCount[id] || 0) + 1;
    if (L.text) { withLetter++; words += L.text.length; }
  }
  const top = Object.entries(itemCount).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => ({ id, name: GIFTS[id]?.name || id, n }));
  const wraps = {};
  for (const [, g] of list) wraps[g.wrap] = (wraps[g.wrap] || 0) + 1;
  const topWrap = Object.entries(wraps).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  const kids = Object.keys(roster).filter((s) => !roster[s].absent).length;
  return { gifts: list.length, items: Object.values(itemCount).reduce((a, b) => a + b, 0), withLetter, letters: withLetter, chars: words, top, topWrap, kids };
}
