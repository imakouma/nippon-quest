import { describe, expect, it } from 'vitest';
import {
  canUseMusubiDama,
  talismanBaseRate,
  musubiDamaChance,
  rollMusubiDama,
  musubiDamaMultiplier,
} from '../../src/core/battle/musubiDama';

const attempt = {
  baseRate: 0.48,
  hpRatio: 0.5,
  score: 1,
  timeMs: 15_000,
  timeLimitScale: 1,
};

describe('むすび玉の仲間化確率', () => {
  it('４段階判定で０〜３回の揺れと成功を決める', () => {
    for (let failed = 0; failed < 4; failed++) {
      const rolls = Array(failed).fill(true).concat(false);
      expect(rollMusubiDama(0.5, { chance: () => rolls.shift()! })).toEqual({
        success: false,
        shakes: failed,
      });
    }
    const thresholds: number[] = [];
    expect(rollMusubiDama(0.5, { chance: (p) => (thresholds.push(p), true) })).toEqual({
      success: true,
      shakes: 3,
    });
    expect(thresholds).toHaveLength(4);
    expect(thresholds[0]! ** 4).toBeCloseTo(0.5);
    expect(rollMusubiDama(0, { chance: () => true })).toEqual({ success: false, shakes: 0 });
  });
  it('通常の敵への札の基礎捕獲率だけを15ポイント上げる', () => {
    expect(talismanBaseRate(0.08)).toBeCloseTo(0.23);
    expect(talismanBaseRate(0.12)).toBeCloseTo(0.27);
    expect(talismanBaseRate(0)).toBe(0);
    expect(talismanBaseRate(0.12, true)).toBe(0.12);
    expect(talismanBaseRate(0.9)).toBe(1);
  });

  it('HPが低いほど成功率が上がる', () => {
    expect(musubiDamaChance({ ...attempt, hpRatio: 0.1 })).toBeGreaterThan(
      musubiDamaChance({ ...attempt, hpRatio: 0.9 }),
    );
  });

  it('HP補正は (3 × 最大HP − 2 × 現在HP) / (3 × 最大HP)', () => {
    const input = { ...attempt, baseRate: 0.9, score: 1, timeMs: 15_000 };
    expect(musubiDamaChance({ ...input, hpRatio: 1 })).toBeCloseTo(0.3);
    expect(musubiDamaChance({ ...input, hpRatio: 0.5 })).toBeCloseTo(0.6);
    expect(musubiDamaChance({ ...input, hpRatio: 0.01 })).toBeCloseTo(0.894);
  });

  it('正解度が高いほど成功率が上がり、得点係数の下限は0.25', () => {
    expect(musubiDamaChance({ ...attempt, score: 1 })).toBeGreaterThan(
      musubiDamaChance({ ...attempt, score: 0.5 }),
    );
    const fullScore = musubiDamaChance(attempt);
    for (const score of [0, 0.1, 0.25]) {
      expect(musubiDamaChance({ ...attempt, score })).toBeCloseTo(fullScore * 0.25);
    }
    expect(musubiDamaChance({ ...attempt, baseRate: 0, score: 0 })).toBe(0);
  });

  it('速い正解は最大40%の加点、15秒以降は減点しない', () => {
    const normal = musubiDamaChance(attempt);
    expect(musubiDamaChance({ ...attempt, timeMs: 0 })).toBeCloseTo(normal * 1.4);
    expect(musubiDamaChance({ ...attempt, timeMs: 30_000 })).toBe(normal);
  });

  it('アクセシビリティ倍率にあわせて速さ判定の基準を伸ばす', () => {
    expect(musubiDamaChance({ ...attempt, timeMs: 15_000, timeLimitScale: 2 })).toBeGreaterThan(
      musubiDamaChance({ ...attempt, timeMs: 15_000, timeLimitScale: 1 }),
    );
  });

  it('成功率は90%を超えない', () => {
    expect(musubiDamaChance({ ...attempt, baseRate: 1, hpRatio: 0, timeMs: 0 })).toBe(0.9);
  });

  it('ボス・加入率0・倒れた敵には使えない', () => {
    expect(canUseMusubiDama({ isBoss: true, hp: 1, recruitRate: 0.2 })).toBe(false);
    expect(canUseMusubiDama({ isBoss: false, hp: 1, recruitRate: 0 })).toBe(false);
    expect(canUseMusubiDama({ isBoss: false, hp: 0, recruitRate: 0.2 })).toBe(false);
  });
});

it('きずなむすび玉は通常の1.5倍で、誤答・上限を守る', () => {
  expect(musubiDamaMultiplier('common-musubi-dama')).toBe(1);
  expect(musubiDamaMultiplier('common-kizuna-musubi-dama')).toBe(1.5);
  expect(musubiDamaMultiplier('common-kiwami-musubi-dama')).toBe(2.5);
  expect(musubiDamaChance({ ...attempt, multiplier: 1.5 })).toBeCloseTo(musubiDamaChance(attempt) * 1.5);
  expect(musubiDamaChance({ ...attempt, multiplier: 1.5, score: 0 })).toBeCloseTo(
    musubiDamaChance({ ...attempt, multiplier: 1.5 }) * 0.25,
  );
  expect(musubiDamaChance({ ...attempt, multiplier: 1.5, baseRate: 1, hpRatio: 0 })).toBe(0.9);
  expect(musubiDamaChance({ ...attempt, multiplier: 2.5 })).toBeCloseTo(musubiDamaChance(attempt) * 2.5);
  expect(musubiDamaChance({ ...attempt, multiplier: 2.5, baseRate: 1, hpRatio: 0 })).toBe(0.9);
});

it('知識のふだは敵の得意教科が一致するときだけ1.5倍になる', () => {
  for (const subject of ['kokugo', 'sansu', 'rika', 'shakai', 'seikatsu', 'eigo'] as const) {
    const id = `common-knowledge-talisman-${subject}`;
    expect(musubiDamaMultiplier(id, subject)).toBe(1.5);
    expect(musubiDamaMultiplier(id, subject === 'eigo' ? 'kokugo' : 'eigo')).toBe(1);
    expect(musubiDamaMultiplier(id)).toBe(1);
  }
});
