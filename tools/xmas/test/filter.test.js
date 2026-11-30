import { describe, it, expect } from 'vitest';
import { findBad, parseExtra, squash } from '../src/logic/filter.js';
import { PHRASE_GROUPS, fillName } from '../src/config/phrases.js';

describe('비속어 필터', () => {
  it('고운 말은 그대로', () => {
    expect(findBad('한 학기 동안 고마웠어! 2학기에도 같이 놀자')).toEqual([]);
  });
  it('나쁜 말을 찾아요', () => {
    expect(findBad('너 바보야')).toContain('바보');
  });
  it('띄어쓰기·기호·숫자를 끼워도 찾아요', () => {
    expect(findBad('바 보')).toContain('바보');
    expect(findBad('바.1.보!')).toContain('바보');
    expect(findBad('ㅅ ㅂ')).toContain('ㅅㅂ');
  });
  it('선생님이 더한 단어도 찾아요', () => {
    const extra = parseExtra('똥개, 메롱\n찌질');
    expect(extra).toEqual(['똥개', '메롱', '찌질']);
    expect(findBad('메 롱', extra)).toEqual(['메롱']);
  });
  it('문장 칩은 모두 필터를 통과해요', () => {
    for (const g of PHRASE_GROUPS) for (const p of g.items) expect(findBad(fillName(p, '하늘'))).toEqual([]);
  });
  it('squash', () => { expect(squash('A b-C 가!')).toBe('abc가'); });
});

describe('이름 부르기', () => {
  it('받침에 따라 아/야', () => {
    expect(fillName('{name}아, 안녕!', '하늘')).toBe('하늘아, 안녕!');
    expect(fillName('{name}아, 안녕!', '바다')).toBe('바다야, 안녕!');
    expect(fillName('{name}에게', '바다')).toBe('바다에게');
  });
});
