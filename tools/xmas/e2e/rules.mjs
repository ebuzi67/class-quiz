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
// 선물 보내기 = 상자 + 편지 + 내 보낸 칸 + 받는 친구 수 +1 을 한 번에
async function giftBy(db, gid, from, to, { slot = 1, recv, cls = C } = {}) {
  const cur = recv !== undefined ? recv - 1 : ((await get(ref(db, `${cls}/recv/${to}`)).catch(() => null))?.val() || 0);
  return update(ref(db), {
    [`${cls}/gifts/${gid}`]: { to, wrap: 'red', ribbon: 'gold', n: 2, at: serverTimestamp(), slot },
    [`${cls}/letters/${gid}`]: { from, items: ['cake', 'star'], paper: 'plain', font: 'hand', seal: 'heart', text: '고마워!' },
    [`${cls}/sentBy/${from}/${slot}`]: gid,
    [`${cls}/recv/${to}`]: cur + 1,
  });
}
await t('A가 B에게 선물을 보내요', () => assertSucceeds(giftBy(A, 'g1', 's01', 's02')));
await t('A가 B인 척 보내지 못해요', () => assertFails(giftBy(A, 'g2', 's02', 's03')));
await t('자기 자신에게는 못 보내요', () => assertFails(giftBy(A, 'g3', 's01', 's01')));
await t('명단에 없는 친구에게는 못 보내요', () => assertFails(giftBy(A, 'g4', 's01', 's99')));
await t('받은 수를 1이 아니게 올리면 못 보내요', () => assertFails(giftBy(A, 'g5', 's01', 's03', { slot: 2, recv: 5 })));
await t('보낼 수 있는 수(sendMax=1)를 넘으면 못 보내요', () => assertFails(giftBy(A, 'g6', 's01', 's03', { slot: 2 })));
await t('이미 쓴 칸으로 또 보내지 못해요', () => assertFails(giftBy(A, 'g7', 's01', 's03', { slot: 1 })));
await t('선물 없이 보낸 칸만 쓰지 못해요', () => assertFails(set(ref(A, `${C}/sentBy/s01/3`), 'nothing')));
await t('다른 친구는 내가 누구에게 보냈는지 못 봐요(마니또 비밀)', () => assertFails(get(ref(B, `${C}/sentBy/s01`))));
await t('나는 내가 보낸 기록을 봐요', () => assertSucceeds(get(ref(A, `${C}/sentBy/s01`))));
await t('선생님이 보낼 수 있는 수를 3으로 → 두 번째 선물을 보내요', async () => {
  await assertSucceeds(set(ref(T, `${C}/meta/sendMax`), 3));
  await assertSucceeds(giftBy(A, 'g8', 's01', 's03', { slot: 2 }));
});
await t('받는 수 상한(cap=1)에 닿은 친구에게는 못 보내요', async () => {
  await assertSucceeds(set(ref(T, `${C}/meta/cap`), 1));
  await assertFails(giftBy(A, 'g9', 's01', 's02', { slot: 3 }));
  await assertSucceeds(set(ref(T, `${C}/meta/cap`), 3));
});
await t('받은 수만 혼자 바꾸지 못해요(0으로 되돌리기)', () => assertFails(set(ref(A, `${C}/recv/s02`), 0)));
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
await t('선물 열기가 시작되면 학생은 새 선물을 못 보내요', () => assertFails(giftBy(A, 'late1', 's01', 's03', { slot: 3 })));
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
// ── 무작위 모드 학급: 선생님이 정한 짝에게만, 한 번만
const R = 'classes/2345';
await t('무작위 학급 만들기 + 짝 정하기', async () => {
  await assertSucceeds(update(ref(T), {
    [`${R}/meta`]: { name: '6-1', grade: 6, mode: 'random', phase: 'play', locked: false, sendMax: 1, cap: 3, teacherUid: 'teacher', createdAt: serverTimestamp() },
    [`${R}/secret/pin`]: '246810', [`${R}/teacherAuth/teacher`]: '246810',
    [`${R}/roster`]: { s01: { name: '가' }, s02: { name: '나' }, s03: { name: '다' } },
  }));
  await assertSucceeds(update(ref(T, R), { 'assign/s01': 's02', 'assign/s02': 's03', 'assign/s03': 's01' }));
  await assertSucceeds(set(ref(A, `${R}/claims/s01`), 'ua'));
  await assertSucceeds(set(ref(A, `${R}/members/ua`), 's01'));
  await assertSucceeds(set(ref(B, `${R}/claims/s02`), 'ub'));
  await assertSucceeds(set(ref(B, `${R}/members/ub`), 's02'));
});
await t('내 짝은 나만 봐요', async () => {
  await assertSucceeds(get(ref(A, `${R}/assign/s01`)));
  await assertFails(get(ref(A, `${R}/assign/s02`)));
});
await t('정해진 짝이 아닌 친구에게는 못 보내요', () => assertFails(giftBy(A, 'r1', 's01', 's03', { cls: R })));
await t('정해진 짝에게 보내요', () => assertSucceeds(giftBy(A, 'r2', 's01', 's02', { cls: R })));
await t('무작위 모드에서는 한 번만 보내요', async () => {
  await assertSucceeds(set(ref(T, `${R}/meta/sendMax`), 3)); // 선생님이 바꿔도
  await assertFails(giftBy(A, 'r3', 's01', 's02', { cls: R, slot: 2 }));
});
await t('선생님은 산타 선생님 선물을 보내요', () => assertSucceeds(update(ref(T), {
  [`${R}/gifts/santa1`]: { to: 's03', wrap: 'gold', ribbon: 'red', n: 1, at: serverTimestamp(), fromTeacher: true },
  [`${R}/letters/santa1`]: { from: 'teacher', items: ['star'], paper: 'cream', font: 'hand', seal: 'star', text: '고마웠어!' },
  [`${R}/recv/s03`]: 1,
})));
await t('학생은 산타 선생님인 척 못 보내요', () => assertFails(update(ref(A), {
  [`${R}/gifts/santa2`]: { to: 's03', wrap: 'gold', ribbon: 'red', n: 1, at: serverTimestamp(), fromTeacher: true },
  [`${R}/letters/santa2`]: { from: 'teacher', items: ['star'] },
})));
await t('채워주기 알림은 받는 학생만 봐요', async () => {
  await assertSucceeds(set(ref(T, `${R}/nudges/s02`), { friend: 's03', at: 1 }));
  await assertSucceeds(get(ref(B, `${R}/nudges/s02`)));
  await assertFails(get(ref(A, `${R}/nudges/s02`)));
});
await t('선생님은 결석 표시를 해요', () => assertSucceeds(set(ref(T, `${R}/roster/s03/absent`), true)));
await t('학생은 결석 표시를 못 해요', () => assertFails(set(ref(A, `${R}/roster/s02/absent`), true)));
const IMG = 'data:image/jpeg;base64,/9j/AAAA';
await t('학생은 자기 갤러리 칸에 사진을 올려요(덮어쓰기도 돼요)', async () => {
  await assertSucceeds(set(ref(A, `${R}/gallery/s01/1`), { img: IMG, at: serverTimestamp() }));
  await assertSucceeds(set(ref(A, `${R}/gallery/s01/1`), { img: IMG + 'B', at: serverTimestamp() }));
  await assertSucceeds(set(ref(A, `${R}/gallery/s01/10`), { img: IMG, at: 1 }));
});
await t('남의 칸·11번 칸·사진이 아닌 것은 못 올려요', async () => {
  await assertFails(set(ref(A, `${R}/gallery/s02/1`), { img: IMG, at: 1 }));
  await assertFails(set(ref(A, `${R}/gallery/s01/11`), { img: IMG, at: 1 }));
  await assertFails(set(ref(A, `${R}/gallery/s01/2`), { img: 'hello', at: 1 }));
  await assertFails(set(ref(A, `${R}/gallery/s01/2`), { img: IMG + 'x'.repeat(300001), at: 1 }));
});
await t('갤러리는 선생님만 모아 보고, 학생은 지우지 못해요', async () => {
  await assertFails(get(ref(B, `${R}/gallery`)));
  await assertFails(get(ref(A, `${R}/gallery/s01`)));
  await assertFails(remove(ref(A, `${R}/gallery/s01/1`)));
  await assertSucceeds(get(ref(T, `${R}/gallery`)));
  await assertSucceeds(remove(ref(T, `${R}/gallery/s01/10`)));
});
await t('선생님은 고른 것만 지워요(편지 글·선물·명단)', async () => {
  await assertSucceeds(update(ref(T), { [`${R}/letters/santa1/text`]: null, [`${R}/letters/santa1/drawing`]: null }));
  await assertSucceeds(update(ref(T), {
    [`${R}/gifts`]: null, [`${R}/letters`]: null, [`${R}/sentBy`]: null, [`${R}/recv`]: null, [`${R}/nudges`]: null,
    [`${R}/meta/phase`]: 'play', [`${R}/meta/countAt`]: null, [`${R}/meta/openedAt`]: null,
  }));
  await assertSucceeds(update(ref(T), {
    [`${R}/roster`]: null, [`${R}/claims`]: null, [`${R}/members`]: null, [`${R}/looks`]: null, [`${R}/presence`]: null, [`${R}/assign`]: null, [`${R}/gallery`]: null,
  }));
  await assertSucceeds(set(ref(T, `${R}/roster`), { s01: { name: '한별' }, s02: { name: '두리' } }));
});
await assertSucceeds(remove(ref(T, R)));

await t('학생은 학급을 지우지 못해요', () => assertFails(remove(ref(A, C))));
await t('선생님은 학급 데이터를 한 번에 지워요', () => assertSucceeds(remove(ref(T, C))));

console.log(`\n${pass}개 통과, ${fail}개 실패`);
await env.cleanup();
process.exit(fail ? 1 : 0);
