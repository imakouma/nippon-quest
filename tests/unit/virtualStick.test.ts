import { describe, expect, it } from 'vitest';
import { virtualStickDirection } from '../../src/ui/field/VirtualStick';

describe('スマホのバーチャルスティック', () => {
  it('中心付近は移動させない', () => {
    expect(virtualStickDirection(0.1, 0.1)).toBeNull();
  });

  it('スティックの傾きが小さいときは主軸を維持する', () => {
    expect(virtualStickDirection(0.8, 0.3)).toBe('right');
    expect(virtualStickDirection(-0.9, 0.2)).toBe('left');
    expect(virtualStickDirection(0.2, -0.8)).toBe('up');
    expect(virtualStickDirection(0.2, 0.8)).toBe('down');
  });

  it('斜めに倒すと4つの対角方向へ歩ける', () => {
    expect(virtualStickDirection(-0.7, -0.6)).toBe('up-left');
    expect(virtualStickDirection(0.6, -0.7)).toBe('up-right');
    expect(virtualStickDirection(-0.7, 0.7)).toBe('down-left');
    expect(virtualStickDirection(0.7, 0.7)).toBe('down-right');
  });
});
