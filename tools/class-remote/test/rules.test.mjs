// 보안 규칙 시험 (Firebase 에뮬레이터 필요)
// 실행: npm run test-rules   (처음 한 번은 Java와 인터넷이 있어야 해요)
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { ref, get, set, update, remove, push } from 'firebase/database';

const env = await initializeTestEnvironment({
  projectId: 'demo-class-remote',
  database: { rules: readFileSync(new URL('../../../class-remote/database.rules.json', import.meta.url), 'utf8'), host: '127.0.0.1', port: 9000 },
});
const as = (uid) => env.authenticatedContext(uid).database();
const R = 'rooms/1234';
let pass = 0, fail = 0;
async function t(name, fn) {
  try { await fn(); pass++; console.log('OK  ', name); } catch (e) { fail++; console.log('FAIL', name, '\n     ', e.message.split('\n')[0]); }
}

const T = as('teacher'), A = as('ua'), B = as('ub'), X = as('stranger');
const anon = env.unauthenticatedContext().database();
const now = Date.now();
const seat = (uid, extra = {}) => ({ uid, nick: '별빛', char: 'cat', device: 'pc', online: true, sharing: false, away: false, locked: false, joinedAt: now, lastSeen: now, ...extra });
const joinUpd = (uid, n, s) => ({ [`${R}/seats/${n}`]: s || seat(uid), [`${R}/members/${uid}`]: String(n) });

await t('선생님이 수업(방)을 열어요', () => assertSucceeds(set(ref(T, R), {
  meta: { teacherUid: 'teacher', size: 24, createdAt: now, expiresAt: now + 86400000 },
  state: { mode: 'free', broadcasting: false, easy: false },
})));
await t('같은 코드를 다른 사람이 덮어쓰지 못해요', () => assertFails(set(ref(X, R), {
  meta: { teacherUid: 'stranger', size: 24, createdAt: now, expiresAt: now + 86400000 } })));
await t('로그인 안 한 기기는 방 정보도 못 읽어요', () => assertFails(get(ref(anon, `${R}/meta`))));
await t('코드를 아는 기기는 meta·members(쓰는 번호)를 읽어요', async () => {
  await assertSucceeds(get(ref(A, `${R}/meta`))); await assertSucceeds(get(ref(A, `${R}/members`)));
});
await t('들어오기 전에는 state·seats·files를 못 읽어요', async () => {
  await assertFails(get(ref(A, `${R}/state`))); await assertFails(get(ref(A, `${R}/seats`))); await assertFails(get(ref(A, `${R}/files`)));
});
await t('학생 A가 빈 자리 5번을 차지해요', () => assertSucceeds(update(ref(A), joinUpd('ua', 5))));
await t('A가 자리를 하나 더(6번) 차지하지 못해요', () => assertFails(update(ref(A), { [`${R}/seats/6`]: seat('ua') })));
await t('B는 이미 있는 5번을 빼앗지 못해요', () => assertFails(update(ref(B), joinUpd('ub', 5))));
await t('B는 members 없이 자리만 차지하지 못해요', () => assertFails(set(ref(B, `${R}/seats/7`), seat('ub'))));
await t('B는 자리 없이 members만 적지 못해요', () => assertFails(set(ref(B, `${R}/members/ub`), '7')));
await t('31번 같은 없는 번호는 못 골라요', () => assertFails(update(ref(B), joinUpd('ub', 31))));
await t('별명은 8자까지만', () => assertFails(update(ref(B), joinUpd('ub', 7, seat('ub', { nick: '아홉글자별명입니다' })))));
await t('처음 앉을 때 스스로 잠금 true는 안 돼요', () => assertFails(update(ref(B), joinUpd('ub', 7, seat('ub', { locked: true })))));
await t('B가 빈 자리 7번을 차지해요', () => assertSucceeds(update(ref(B), joinUpd('ub', 7))));
await t('들어온 학생은 state·seats·files를 읽어요', async () => {
  await assertSucceeds(get(ref(A, `${R}/state`))); await assertSucceeds(get(ref(A, `${R}/seats`))); await assertSucceeds(get(ref(A, `${R}/files`)));
});
await t('A는 자기 자리(접속·다른 탭·공유)를 고쳐요', () => assertSucceeds(update(ref(A, `${R}/seats/5`), { away: true, sharing: true, online: true, lastSeen: now })));
await t('A는 B의 자리를 못 고쳐요', () => assertFails(update(ref(A, `${R}/seats/7`), { away: true })));
await t('A는 자기 자리를 지우지(비우지) 못해요', () => assertFails(remove(ref(A, `${R}/seats/5`))));
await t('A는 B의 자리를 비우지 못해요', () => assertFails(remove(ref(A, `${R}/seats/7`))));
await t('A는 자기 잠금을 풀거나 바꾸지 못해요', () => assertFails(update(ref(A, `${R}/seats/5`), { locked: true })));
await t('A는 교사 상태(state)를 못 바꿔요', async () => {
  await assertFails(set(ref(A, `${R}/state/mode`), 'free'));
  await assertFails(update(ref(A, `${R}/state`), { easy: true }));
});
await t('A는 meta·files를 못 써요', async () => {
  await assertFails(set(ref(A, `${R}/meta/size`), 30));
  await assertFails(push(ref(A, `${R}/files`), { name: 'x', at: now }));
});
await t('A는 방을 지우지 못해요', () => assertFails(remove(ref(A, R))));
await t('선생님은 한 명 잠금을 켜요', () => assertSucceeds(update(ref(T, `${R}/seats/5`), { locked: true })));
await t('잠긴 A가 locked 없이 자리를 덮어써서 풀지 못해요', () => assertFails(set(ref(A, `${R}/seats/5`), (() => { const s = seat('ua'); delete s.locked; return s; })())));
await t('잠긴 A도 접속 상태는 고쳐요', () => assertSucceeds(update(ref(A, `${R}/seats/5`), { online: false })));
await t('선생님은 상태를 바꿔요(집중 모드·과제 열기)', () => assertSucceeds(update(ref(T, `${R}/state`), { mode: 'lock', task: { id: 'task1', title: '과제', openedAt: now } })));
await t('과제 종류·크기 제한은 정해진 값만', async () => {
  await assertSucceeds(set(ref(T, `${R}/state/task`), { id: 'task1', title: '지도', accept: 'image', maxMB: 5, openedAt: now }));
  await assertFails(set(ref(T, `${R}/state/task`), { id: 'task1', title: '지도', accept: 'exe', maxMB: 5, openedAt: now }));
  await assertFails(set(ref(T, `${R}/state/task`), { id: 'task1', title: '지도', accept: 'image', maxMB: 50, openedAt: now }));
});
await t('선생님 상태: tsid·teacherOnline·showing', () => assertSucceeds(update(ref(T, `${R}/state`), { tsid: 'abc123', teacherOnline: true, showing: '5번 별빛' })));
await t('A는 자기 연결 상태(rtc)를 적어요, 이상한 값은 안 돼요', async () => {
  await assertSucceeds(update(ref(A, `${R}/seats/5`), { rtc: 'ok' }));
  await assertFails(update(ref(A, `${R}/seats/5`), { rtc: 'hack' }));
});
await t('A는 teacherOnline을 못 바꿔요', () => assertFails(set(ref(A, `${R}/state/teacherOnline`), false)));
await t('state.mode는 free|lock|watch만', () => assertFails(set(ref(T, `${R}/state/mode`), 'party')));
await t('파일: 이름 80자·https 링크', async () => {
  await assertSucceeds(push(ref(T, `${R}/files`), { name: '학습지.pdf', size: 10, url: 'https://example.com/a.pdf', at: now }));
  await assertFails(push(ref(T, `${R}/files`), { name: 'a'.repeat(81), at: now }));
  await assertFails(push(ref(T, `${R}/files`), { name: '링크', url: 'http://example.com', at: now }));
  await assertFails(push(ref(T, `${R}/files`), { name: '링크', url: 'javascript:alert(1)', at: now }));
});
await t('A는 자기 번호로 알림을 남겨요', () => assertSucceeds(push(ref(A, `${R}/events`), { n: '5', kind: 'away', sec: 40, at: now })));
await t('A는 남의 번호로 알림을 못 남겨요', () => assertFails(push(ref(A, `${R}/events`), { n: '7', kind: 'away', sec: 40, at: now })));
await t('학생은 알림을 못 읽어요(선생님만)', () => assertFails(get(ref(A, `${R}/events`))));
await t('A는 열린 과제에 자기 번호로 내요(받은 이름·몇 번째)', () => assertSucceeds(set(ref(A, `${R}/submissions/task1/5`), { uid: 'ua', at: now, name: '05번_별빛_지도.png', count: 1 })));
await t('A는 남의 번호로 못 내요', () => assertFails(set(ref(A, `${R}/submissions/task1/7`), { uid: 'ua', at: now })));
await t('닫힌(다른) 과제에는 못 내요', () => assertFails(set(ref(A, `${R}/submissions/old/5`), { uid: 'ua', at: now })));
await t('A는 B의 제출을 못 읽어요', () => assertFails(get(ref(A, `${R}/submissions/task1/7`))));
await t('신호: A는 자기 칸 toTeacher만 써요', async () => {
  await assertSucceeds(push(ref(A, `${R}/signal/5/toTeacher`), { type: 'offer', data: 'sdp', at: now }));
  await assertFails(push(ref(A, `${R}/signal/7/toTeacher`), { type: 'offer', data: 'sdp', at: now }));
  await assertFails(push(ref(A, `${R}/signal/5/toStudent`), { type: 'answer', data: 'sdp', at: now }));
  await assertFails(get(ref(A, `${R}/signal/7`)));
});
await t('선생님은 toStudent에 쓰고, A는 읽고 지워요', async () => {
  await assertSucceeds(set(ref(T, `${R}/signal/5/toStudent/m1`), { type: 'answer', data: 'sdp', at: now }));
  await assertSucceeds(get(ref(A, `${R}/signal/5/toStudent`)));
  await assertSucceeds(remove(ref(A, `${R}/signal/5/toStudent/m1`)));
});
await t('선생님은 자리를 비워요(B)', () => assertSucceeds(update(ref(T, R), { 'seats/7': null, 'members/ub': null })));
await t('방에 없는 기기는 다른 방 내용을 못 읽어요', () => assertFails(get(ref(X, `${R}/seats`))));
await t('수업 끝내기: 선생님이 방을 통째로 지워요', () => assertSucceeds(remove(ref(T, R))));

// 하루 지난 방은 다른 선생님이 같은 코드로 새로 열 수 있어요
await env.withSecurityRulesDisabled(async (ctx) => {
  await set(ref(ctx.database(), 'rooms/5678'), { meta: { teacherUid: 'old', size: 20, createdAt: now - 2 * 86400000, expiresAt: now - 86400000 } });
});
await t('하루 지난 방 코드는 새 선생님이 다시 열어요', () => assertSucceeds(set(ref(X, 'rooms/5678'), {
  meta: { teacherUid: 'stranger', size: 20, createdAt: now, expiresAt: now + 86400000 } })));
await t('코드는 숫자 4자리만', () => assertFails(set(ref(X, 'rooms/12a4'), { meta: { teacherUid: 'stranger', size: 20, createdAt: now, expiresAt: now + 86400000 } })));
await t('rooms 전체 목록은 아무도 못 읽어요', () => assertFails(get(ref(T, 'rooms'))));

await env.cleanup();
console.log(`\n통과 ${pass}개, 실패 ${fail}개`);
process.exit(fail ? 1 : 0);
