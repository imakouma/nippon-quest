import { describe, expect, it } from 'vitest';
import {
  monsterBodyImageScale,
  monsterBodyOrigin,
  monsterImageScale,
  monsterPoseBounds,
} from '../../src/rendering/monsterImageScale';

describe('モンスター画像の表示倍率', () => {
  it('高解像度素材でも元の戦闘表示枠を維持し、縦横比を保つ', () => {
    const scale = monsterImageScale(1024, 1200, 32, 5);
    expect(1200 * scale).toBeCloseTo(160);
    expect(1024 * scale).toBeLessThan(160);
  });

  it('通常・ボスのポーズ枠の倍率を維持する', () => {
    expect(monsterImageScale(32, 32, 32, 4)).toBe(4);
    expect(monsterImageScale(56, 56, 56, 5)).toBe(5);
  });

  it('原点と倍率には指定された身体領域を使う', () => {
    const bounds = { x: 1, y: 1, width: 4, height: 3 };
    expect(monsterBodyImageScale(bounds, 96)).toBe(32);
    expect(monsterBodyOrigin(bounds, 6, 5)).toEqual({ x: 0.5, y: 0.8 });
  });

  it.each([32, 40, 48, 56, 128])('透明なポーズ枠は%dpxの全体を使い、下中央で接地する', (size) => {
    const bounds = monsterPoseBounds({ width: size, height: size });
    expect(bounds).toEqual({ x: 0, y: 0, width: size, height: size });
    expect(monsterBodyOrigin(bounds, size, size)).toEqual({ x: 0.5, y: 1 });
    expect(monsterBodyImageScale(bounds, 96) * size).toBeCloseTo(96);
  });
});
