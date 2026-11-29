// 보안 규칙 시험 (Firebase 에뮬레이터 필요)
// 실행: npm run test-rules   (처음 한 번은 Java와 인터넷이 있어야 해요)
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { ref, get, set, update, remove, runTransaction, serverTimestamp } from 'firebase/database';

const env = await initializeTestEnvironment({
  projectId: 'xmas-rules-test',
  database: { rules: readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8'), host: '127.0.0.1', port: 9000 },
});
const as = (uid) => env.authenticatedContext(uid).database();
const C = 'classes/1234';
let pass = 0, fail = 0;
async function t(name, fn) {
  try { await fn(); pass++; console.log('OK  ', name); } catch (e) { fail++; console.log('FAIL', name, '\n     ', e.message.split('\n')[0]); }
}

const T = as('teacher'), A = as('ua'), B = as('ub'), Cc = as('uc'), X = as('stranger'), T2 = as('teacher2');
const anon = env.unauthenticatedContext().database();

await t('선생님이 학급을 만들어요', () => assertSucceeds(update(ref(T), {
  [`${C}/meta`]: { name: '5-2', grade: 5, mode: 'choose', phase: 'play', locked: false, teacherUid: 'teacher', createdAt: serverTimestamp() },
  [`${C}/secret/pin`]: '246810',
  [`${C}/teacherAuth/teacher`]: '246810',
  [`${C}/roster`]: { s01: { name: '김하늘' }, s02: { name: '이바다' }, s03: { name: '박서준' } },
})));
await t('같은 코드로 다른 사람이 덮어쓰지 못해요', () => assertFails(set(ref(X, `${C}/meta`), { name: 'x', mode: 'random', phase: 'play', teacherUid: 'stranger', createdAt: 1 })));
await t('명단을 다른 사람이 바꾸지 못해요', () => assertFails(set(ref(X, `${C}/roster/s09`), { name: '해커' })));
await t('로그인 안 한 기기는 반 정보도 못 읽어요', () => assertFails(get(ref(anon, `${C}/meta`))));
await t('코드를 아는 기기는 반 정보·명단·들어온 사람을 읽어요', async () => {
  await assertSucceeds(get(ref(A, `${C}/meta`))); await assertSucceeds(get(ref(A, `${C}/roster`))); await assertSucceeds(get(ref(A, `${C}/claims`)));
});
await t('이름을 고르기 전에는 선물·위치를 못 읽어요', async () => {
  await assertFails(get(ref(A, `${C}/gifts`))); await assertFails(get(ref(A, `${C}/presence`)));
});
await t('PIN은 아무도 못 읽어요(학생)', () => assertFails(get(ref(A, `${C}/secret/pin`))));
await t('학생 A가 김하늘을 골라요', async () => {
  await assertSucceeds(runTransaction(ref(A, `${C}/claims/s01`), () => 'ua'));
  await assertSucceeds(set(ref(A, `${C}/members/ua`), 's01'));
});
await t('A가 이름을 하나 더 차지하지 못해요', () => assertFails(set(ref(A, `${C}/claims/s03`), 'ua')));
await t('B는 이미 고른 김하늘을 못 골라요', () => assertFails(set(ref(B, `${C}/claims/s01`), 'ub')));
await t('B는 고르지 않은 이름으로 들어오지 못해요', () => assertFails(set(ref(B, `${C}/members/ub`), 's02')));
await t('B가 이바다를 골라요', async () => {
  await assertSucceeds(set(ref(B, `${C}/claims/s02`), 'ub'));
  await assertSucceeds(set(ref(B, `${C}/members/ub`), 's02'));
});
await t('명단에 없는 이름은 못 골라요', () => assertFails(set(ref(Cc, `${C}/claims/s77`), 'uc')));
await t('A는 자기 위치·색만 써요', async () => {
  await assertSucceeds(set(ref(A, `${C}/presence/s01`), { x: 1, z: 2, r: 0, p: 'v', e: '', et: 0, t: serverTimestamp() }));
  await assertSucceeds(set(ref(A, `${C}/looks/s01`), { hat: '#D63B33', scarf: '#2F5DA8' }));
  await assertFails(set(ref(A, `${C}/presence/s02`), { x: 1, z: 2 }));
  await assertFails(set(ref(A, `${C}/looks/s02`), { hat: '#000000', scarf: '#000000' }));
});
await t('이름을 고른 학생은 친구 위치·선물을 읽어요', async () => {
  await assertSucceeds(get(ref(B, `${C}/presence`))); await assertSucceeds(get(ref(B, `${C}/gifts`)));
});
const giftBy = (db, gid, from, to) => update(ref(db), {
  [`${C}/gifts/${gid}`]: { to, wrap: 'red', ribbon: 'gold', n: 2, at: serverTimestamp() },
  [`${C}/letters/${gid}`]: { from, items: ['cake', 'star'], paper: 'plain', font: 'hand', seal: 'heart', text: '고마워!' },
  [`${C}/sentBy/${from}/${gid}`]: true,
});
await t('A가 B에게 선물을 보내요', () => assertSucceeds(giftBy(A, 'g1', 's01', 's02')));
await t('A가 B인 척 보내지 못해요', () => assertFails(giftBy(A, 'g2', 's02', 's03')));
await t('자기 자신에게는 못 보내요', () => assertFails(giftBy(A, 'g3', 's01', 's01')));
await t('명단에 없는 친구에게는 못 보내요', () => assertFails(giftBy(A, 'g4', 's01', 's99')));
await t('보낸 선물은 고칠 수 없어요', () => assertFails(set(ref(A, `${C}/gifts/g1/to`), 's03')));
await t('학생은 편지를 숨김 처리 못 해요', () => assertFails(set(ref(B, `${C}/gifts/g1/hidden`), false)));
await t('보낸 사람은 자기 편지를 읽어요', () => assertSucceeds(get(ref(A, `${C}/letters/g1`))));
await t('받는 사람도 선물 열기 전에는 편지를 못 읽어요', () => assertFails(get(ref(B, `${C}/letters/g1`))));
await t('다른 친구는 편지를 못 읽어요', () => assertFails(get(ref(Cc, `${C}/letters/g1`))));
await t('선생님은 열기 전에도 모든 편지를 읽어요', () => assertSucceeds(get(ref(T, `${C}/letters/g1`))));
await t('학생은 선물 열기를 못 해요', () => assertFails(set(ref(A, `${C}/meta/phase`), 'opened')));
await t('선생님이 선물 열기 → 받는 사람이 편지를 읽어요', async () => {
  await assertSucceeds(set(ref(T, `${C}/meta/phase`), 'opened'));
  await assertSucceeds(get(ref(B, `${C}/letters/g1`)));
});
await t('선생님이 숨긴 편지는 받는 사람도 못 읽어요', async () => {
  await assertSucceeds(set(ref(T, `${C}/gifts/g1/hidden`), true));
  await assertFails(get(ref(B, `${C}/letters/g1`)));
});
await t('다른 기기: 틀린 PIN이면 선생님 데이터를 못 읽어요', async () => {
  await assertSucceeds(set(ref(T2, `${C}/teacherAuth/teacher2`), '000000'));
  await assertFails(get(ref(T2, `${C}/members`)));
  await assertFails(set(ref(T2, `${C}/meta/phase`), 'play'));
});
await t('다른 기기: 맞는 PIN이면 선생님이 돼요', async () => {
  await assertSucceeds(set(ref(T2, `${C}/teacherAuth/teacher2`), '246810'));
  await assertSucceeds(get(ref(T2, `${C}/members`)));
});
await t('남의 teacherAuth는 못 써요', () => assertFails(set(ref(X, `${C}/teacherAuth/teacher`), '000000')));
await t('입장 잠금이면 새로 이름을 못 골라요', async () => {
  await assertSucceeds(set(ref(T, `${C}/meta/locked`), true));
  await assertFails(set(ref(Cc, `${C}/claims/s03`), 'uc'));
});
await t('선생님은 이름을 풀어 줄 수 있어요', () => assertSucceeds(update(ref(T), { [`${C}/claims/s02`]: null, [`${C}/members/ub`]: null })));
await t('학생은 학급을 지우지 못해요', () => assertFails(remove(ref(A, C))));
await t('선생님은 학급 데이터를 한 번에 지워요', () => assertSucceeds(remove(ref(T, C))));

console.log(`\n${pass}개 통과, ${fail}개 실패`);
await env.cleanup();
process.exit(fail ? 1 : 0);
