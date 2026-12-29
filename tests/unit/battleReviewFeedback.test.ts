// @vitest-environment jsdom
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { QuestionResult, RendererContext } from '../../src/questions/contracts';
import { choiceRenderer } from '../../src/questions/renderers/choice';
import { mapTapRenderer } from '../../src/questions/renderers/map-tap';
import { setDictionary } from '../../src/ui/i18n';
import ja from '../../content/i18n/ja.json';

beforeEach(() => {
  vi.useFakeTimers();
  setDictionary(ja);
});

afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
});

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function mount(type: 'choice' | 'map-tap', battle = true, explanation = 'こたえは まんなかです。') {
  const host = document.createElement('div');
  host.toggleAttribute('data-battle-review', battle);
  const container = document.createElement('div');
  host.append(container);
  document.body.append(host);
  const abort = new AbortController();
  const payload =
    type === 'choice'
      ? {
          prompt: 'どこ？',
          choices: [
            { id: 'a', text: 'まんなか' },
            { id: 'b', text: 'ひだり' },
          ],
          answer: 'a',
          shuffle: false,
        }
      : {
          prompt: 'どこ？',
          image: 'map.png',
          hotspots: [
            { x: 50, y: 50, label: 'まんなか' },
            { x: 25, y: 50, label: 'ひだり' },
          ],
          answerIndex: 0,
          radius: 9,
        };
  const ctx: RendererContext = {
    container,
    grade: 3,
    timeLimitMs: 10_000,
    signal: abort.signal,
    question: {
      id: 'review',
      type,
      subject: 'shakai',
      grade: 3,
      unit: 'shakai.g3.map',
      payload,
      explanation,
    },
    assets: { image: (p) => p, audio: (p) => p },
    speak: vi.fn(),
  };
  let result!: Promise<QuestionResult>;
  act(() => {
    result = (type === 'choice' ? choiceRenderer : mapTapRenderer).mount(ctx);
  });
  const click = (selector: string) =>
    act(() => container.querySelector<HTMLButtonElement>(selector)!.click());
  const answer = (correct: boolean) => {
    if (type === 'choice') click(correct ? '.nq-choice:first-child' : '.nq-choice:last-child');
    else {
      const map = container.querySelector('button.nq-map-tap')!;
      if (!correct)
        act(() => {
          for (let n = 0; n < 5; n++)
            map.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
        });
      click('.nq-map-tap');
    }
  };
  return { result, container, abort, answer, click };
}

for (const type of ['choice', 'map-tap'] as const) {
  for (const correct of [true, false]) {
    it(`${type} holds a ${correct ? 'correct' : 'wrong'} battle result and excludes explanation time`, async () => {
      const { container, result, answer, click } = mount(type);
      advance(400);
      answer(correct);
      advance(2_000);
      expect(container.querySelector(correct ? '.nq-feedback-correct' : '.nq-feedback-wrong')).not.toBeNull();
      click('.nq-review-explain');
      expect(container.querySelector('.nq-review-panel p')?.textContent).toBe('こたえは まんなかです。');
      advance(30_000);
      click('.nq-review-next');
      await expect(result).resolves.toMatchObject({
        score: correct ? 1 : 0,
        timeMs: 400,
        timedOut: false,
        attempts: 1,
      });
    });
  }
  it(`${type} dismisses an explanation on battle cancellation`, async () => {
    const { result, container, answer, click, abort } = mount(type);
    answer(true);
    click('.nq-review-explain');
    act(() => abort.abort());
    await expect(result).resolves.toMatchObject({ score: 0, timedOut: true });
    expect(container.childElementCount).toBe(0);
  });
  it(`${type} preserves automatic completion outside battle and without an explanation`, async () => {
    for (const [battle, text] of [
      [false, '解説'],
      [true, ''],
    ] as const) {
      const { result, answer } = mount(type, battle, text);
      answer(true);
      advance(900);
      await expect(result).resolves.toMatchObject({ score: 1, timeMs: 0 });
    }
  });
}
