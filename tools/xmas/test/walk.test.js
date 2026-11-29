import { describe, it, expect } from 'vitest';
import { resolve } from '../src/world/walk.js';
import { LAYOUT } from '../src/config/layout.js';

describe('걷기 충돌', () => {
  const tree = { x: 0, z: -4, r: 2.7 };
  it('트리 한가운데를 눌러도 트리 밖에 서요', () => {
    const p = resolve(0, -4, [tree], 0.55);
    expect(Math.hypot(p.x, p.z + 4)).toBeGreaterThanOrEqual(3.24);
  });
  it('가게 상자 안을 눌러도 밖으로 밀려나요', () => {
    const p = resolve(0.1, 0.2, [{ box: [-2, -2, 2, 2] }], 0.5);
    expect(Math.abs(p.x) >= 2.49 || Math.abs(p.z) >= 2.49).toBe(true);
  });
  it('마을 밖으로 나가지 않아요', () => {
    const p = resolve(80, -60, [], 0.5);
    expect(Math.hypot(p.x, p.z + 2)).toBeLessThanOrEqual(LAYOUT.walkRadius + 0.01);
  });
});
