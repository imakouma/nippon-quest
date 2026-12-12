// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { numberBuildRenderer } from '../../src/questions/renderers/number-build';
import {
  numberBuildPayloadSchema,
  numberBuildScore,
} from '../../src/questions/renderers/number-build/schema';
import { numberLineTicks, splitPlaceValue } from '../../src/questions/renderers/number-build/NumberBuildView';

describe('number-build', () => {
  it('回答確定から正誤演出が終わるまでの時間を含めない', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    try {
      const container = document.createElement('div');
      const result = numberBuildRenderer.mount({
        question: {
          id: 'number-build-timing',
          type: 'number-build',
          subject: 'sansu',
          grade: 1,
          unit: 'test',
          payload: { mode: 'keypad', prompt: '0 を つくろう', answer: 0 },
        },
        grade: 1,
        container,
        assets: { image: (path) => path, audio: (path) => path },
        speak: vi.fn(),
        timeLimitMs: 10_000,
        signal: new AbortController().signal,
      });
      const completed = vi.fn();
      void result.then(completed);

      await vi.advanceTimersByTimeAsync(400);
      container.querySelector<HTMLButtonElement>('.nq-nb-submit')!.click();
      await vi.advanceTimersByTimeAsync(1_099);
      expect(completed).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);

      await expect(result).resolves.toMatchObject({ timeMs: 400, score: 1 });
    } finally {
      vi.useRealTimers();
    }
  });

  it('3モードの payload を検証する', () => {
    expect(
      numberBuildPayloadSchema.safeParse({
        mode: 'blocks',
        prompt: '23を つくろう',
        answer: 23,
        blocks: [10, 1],
        max: 99,
      }).success,
    ).toBe(true);
    expect(
      numberBuildPayloadSchema.safeParse({
        mode: 'keypad',
        prompt: '7 × 8 = ?',
        answer: 56,
      }).success,
    ).toBe(true);
    expect(
      numberBuildPayloadSchema.safeParse({
        mode: 'numberline',
        prompt: '0.75は どこ？',
        answer: 0.75,
        min: 0,
        max: 1,
        step: 0.05,
        tolerance: 0.05,
      }).success,
    ).toBe(true);
  });

  it('blocks と keypad は正解だけを1点にする', () => {
    const payload = numberBuildPayloadSchema.parse({
      mode: 'keypad',
      prompt: '7 × 8 = ?',
      answer: 56,
    });
    expect(numberBuildScore(payload, 56)).toBe(1);
    expect(numberBuildScore(payload, 55)).toBe(0);
  });

  it('numberline は許容誤差内を満点、外側を距離で減点する', () => {
    const payload = numberBuildPayloadSchema.parse({
      mode: 'numberline',
      prompt: '0.75は どこ？',
      answer: 0.75,
      min: 0,
      max: 1,
      step: 0.05,
      tolerance: 0.05,
    });
    expect(numberBuildScore(payload, 0.7)).toBe(1);
    expect(numberBuildScore(payload, 0.5)).toBeCloseTo(0.75);
    expect(numberBuildScore(payload, 0)).toBeCloseTo(0.25);
  });

  it('範囲外の正解を拒否する', () => {
    expect(
      numberBuildPayloadSchema.safeParse({
        mode: 'blocks',
        prompt: 'つくろう',
        answer: 100,
        blocks: [10, 1],
        max: 99,
      }).success,
    ).toBe(false);
  });

  it('23を10のまとまり2つと1のばら3つに分ける', () => {
    expect(splitPlaceValue(23)).toEqual({ tens: 2, ones: 3 });
  });

  it('0〜10は全11目盛りにし、長い数直線は主要目盛りへ間引く', () => {
    expect(numberLineTicks(0, 10, 1)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const long = numberLineTicks(0, 100, 1);
    expect(long.length).toBeLessThanOrEqual(12);
    expect(long.at(0)).toBe(0);
    expect(long.at(-1)).toBe(100);
  });
});
