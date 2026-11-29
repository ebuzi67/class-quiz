import { describe, it, expect } from 'vitest';
import { parseRoster } from '../src/net/classroom.js';

describe('명단 붙여 넣기', () => {
  it('번호·빈 줄·중복을 정리하고 번호를 붙여요', () => {
    const r = parseRoster('1. 김하늘\n2) 이바다\n\n3번 박서준\n이바다\n  최별  ');
    expect(r.map((x) => x.name)).toEqual(['김하늘', '이바다', '박서준', '최별']);
    expect(r.map((x) => x.sid)).toEqual(['s01', 's02', 's03', 's04']);
  });
  it('쉼표로 적어도 돼요', () => {
    expect(parseRoster('가,나, 다').length).toBe(3);
  });
  it('너무 긴 이름은 12자로 잘라요', () => {
    expect(parseRoster('가나다라마바사아자차카타파하')[0].name.length).toBe(12);
  });
});
