import { describe, it, expect } from 'vitest';
import { makeCircle, checkAssignment, removeFromCircle, insertIntoCircle, sortChooseList, pickHelpers } from '../src/logic/assign.js';

const ids = (n) => Array.from({ length: n }, (_, i) => `s${String(i + 1).padStart(2, '0')}`);
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const cycleLength = (a, start) => { let n = 0, cur = start; do { cur = a[cur]; n++; } while (cur !== start && n < 1000); return n; };

describe('원순열 배정 (무작위·마니또)', () => {
  it('2~40명, 각 300번: 모두 정확히 1개 주고 1개 받고, 자기 자신 없음, 한 바퀴', () => {
    let runs = 0;
    for (let n = 2; n <= 40; n++) {
      for (let k = 0; k < 300; k++) {
        const list = ids(n);
        const a = makeCircle(list, seeded(n * 1000 + k));
        expect(checkAssignment(a, list)).toEqual([]);
        expect(cycleLength(a, list[0])).toBe(n);
        runs++;
      }
    }
    expect(runs).toBe(39 * 300);
  });
  it('1명이면 짝이 없어요(산타 선생님 선물로)', () => {
    expect(makeCircle(['s01'])).toEqual({});
  });
});

describe('결석·지각이 생겨도 0명이 없게', () => {
  it('결석생을 빼면 그 앞뒤가 이어져요 (2~30명, 무작위 결석 여러 명)', () => {
    for (let n = 3; n <= 30; n++) {
      for (let k = 0; k < 50; k++) {
        const rand = seeded(n * 77 + k);
        let list = ids(n);
        let a = makeCircle(list, rand);
        const absentCount = 1 + Math.floor(rand() * Math.min(5, n - 2));
        for (let i = 0; i < absentCount; i++) {
          const x = list[Math.floor(rand() * list.length)];
          a = removeFromCircle(a, x).assign;
          list = list.filter((s) => s !== x);
        }
        expect(checkAssignment(a, list)).toEqual([]);
      }
    }
  });
  it('2명 고리에서 1명이 결석하면 남은 사람은 다른 짝 사이에 끼워져요', () => {
    const a = { s01: 's02', s02: 's01', s03: 's04', s04: 's05', s05: 's03' };
    const r = removeFromCircle(a, 's02');
    expect(checkAssignment(r.assign, ['s01', 's03', 's04', 's05'])).toEqual([]);
  });
  it('늦게 온 학생을 끼우면 모두 1개씩', () => {
    for (let n = 2; n <= 30; n++) {
      const list = ids(n);
      const a = makeCircle(list, seeded(n));
      const r = insertIntoCircle(a, 'late', new Set(), seeded(n + 1));
      expect(r.note).toBeNull();
      expect(checkAssignment(r.assign, [...list, 'late'])).toEqual([]);
    }
  });
  it('이미 보낸 학생의 받는 친구는 바꾸지 않아요', () => {
    const a = { s01: 's02', s02: 's03', s03: 's01' };
    const r = insertIntoCircle(a, 's04', new Set(['s01', 's02']));
    expect(r.assign.s01).toBe('s02');
    expect(r.assign.s02).toBe('s03');
    expect(checkAssignment(r.assign, ['s01', 's02', 's03', 's04'])).toEqual([]);
  });
  it('이미 보낸 사람이 결석생에게 보냈으면, 줄 사람이 없어진 친구를 알려 줘요', () => {
    const a = { s01: 's02', s02: 's03', s03: 's01' };
    const r = removeFromCircle(a, 's02', new Set(['s01']));
    expect(r.note).toEqual({ type: 'orphan', sid: 's03' });
  });
});

describe('직접 선택 보호 장치', () => {
  const friends = ['s01', 's02', 's03', 's04', 's05'].map((sid) => ({ sid, name: sid }));
  it('아직 못 받은 친구가 맨 위, 상한에 닿은 친구와 이미 보낸 친구는 맨 아래', () => {
    const list = sortChooseList(friends, { recv: { s01: 3, s02: 1, s04: 2 }, cap: 3, mySentTo: new Set(['s05']) });
    expect(list.slice(0, 3).map((f) => f.status)).toEqual(['none', 'ok', 'ok']);
    expect(new Set(list.slice(3).map((f) => f.status))).toEqual(new Set(['full', 'sent']));
    expect(list[0].sid).toBe('s03');
    expect(list.find((f) => f.sid === 's01').status).toBe('full');
  });
  it('선생님이 추천한 친구가 가장 위', () => {
    const list = sortChooseList(friends, { recv: { s03: 0, s02: 1 }, nudge: 's02' });
    expect(list[0].sid).toBe('s02');
  });
  it('채워주기: 보낼 수 있는 선물이 남은 학생, 덜 보낸 학생부터', () => {
    const helpers = pickHelpers({
      present: ['s01', 's02', 's03', 's04', 's05'], zero: 's03',
      sentCount: { s01: 2, s02: 0, s04: 1, s05: 1 }, sentTo: { s04: new Set(['s03']) }, sendMax: 2,
    });
    expect(helpers).toEqual(['s02', 's05']);
  });
});

describe('몰림 막기', () => {
  it('못 받은 친구가 여럿이면 학생마다 맨 위 친구가 달라요', () => {
    const friends = ids(20).map((sid) => ({ sid, name: sid }));
    const tops = new Set(ids(20).map((me) => sortChooseList(friends.filter((f) => f.sid !== me), { seed: me })[0].sid));
    expect(tops.size).toBeGreaterThan(8);
  });
  it('섞어도 순위(⭐ → 받은 수 적은 순 → 막힌 친구)는 그대로', () => {
    const friends = ids(6).map((sid) => ({ sid, name: sid }));
    const list = sortChooseList(friends, { recv: { s01: 3, s02: 1, s03: 2 }, cap: 3, seed: 's09' });
    expect(list.map((f) => f.n)).toEqual([0, 0, 0, 1, 2, 3]);
  });
});
