// @vitest-environment jsdom

import { act } from 'preact/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { sortOrderRenderer } from '../../src/questions/renderers/sort-order';
import { sortOrderPayloadSchema, sortOrderScore } from '../../src/questions/renderers/sort-order/schema';

describe('sort-order', () => {
  it('正しい位置の割合を返す', () =>
    expect(sortOrderScore(['a', 'c', 'b'], ['a', 'b', 'c'])).toBeCloseTo(1 / 3));
  it('存在しない・重複した答えを拒否する', () =>
    expect(() =>
      sortOrderPayloadSchema.parse({
        prompt: 'p',
        cards: [
          { id: 'a', text: 'A' },
          { id: 'b', text: 'B' },
        ],
        answer: ['a', 'a'],
      }),
    ).toThrow());
});

it.each([false, true])('初期順を採点し、提出までの時間を記録する（並べ替え: %s）', async (reordered) => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
  const container = document.createElement('div');
  const controller = new AbortController();
  document.body.append(container);
  let result!: ReturnType<typeof sortOrderRenderer.mount>;
  try {
    await act(async () => {
      result = sortOrderRenderer.mount({
        container,
        grade: 1,
        question: {
          id: 'test-sort',
          type: 'sort-order',
          subject: 'kokugo',
          grade: 1,
          unit: 'test-unit',
          payload: {
            prompt: 'ならびかえ',
            cards: [
              { id: 'a', text: 'A' },
              { id: 'b', text: 'B' },
            ],
            answer: ['a', 'b'],
          },
        },
        assets: { image: (path) => path, audio: (path) => path },
        speak: () => undefined,
        timeLimitMs: 5_000,
        signal: controller.signal,
      });
    });
    expect(container.querySelector('.nq-sort-card')?.textContent).toContain('B');
    if (reordered) {
      await act(async () =>
        container.querySelectorAll<HTMLButtonElement>('.nq-sort-card button')[1]!.click(),
      );
    }
    vi.advanceTimersByTime(350);
    await act(async () => container.querySelector<HTMLButtonElement>('.nq-sort-submit')!.click());
    await act(async () => {
      await vi.advanceTimersByTime(900);
    });
    await expect(result).resolves.toMatchObject({ score: reordered ? 1 : 0, timedOut: false, timeMs: 350 });
  } finally {
    await act(async () => controller.abort());
    container.remove();
    vi.useRealTimers();
  }
});
