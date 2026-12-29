// @vitest-environment jsdom
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import dictionary from '../../content/i18n/ja.json';
import type { RendererContext } from '../../src/questions/contracts';
import { kanjiTraceRenderer } from '../../src/questions/renderers/kanji-trace';
import { gradeOneWriting } from '../../src/questions/renderers/kanji-trace/writingAssessment';
import { setDictionary } from '../../src/ui/i18n';

beforeEach(() => {
  setDictionary(dictionary);
  vi.useFakeTimers();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

function mount(battle = true) {
  const container = document.createElement('div');
  if (battle) container.dataset.battleReview = 'true';
  document.body.append(container);
  const controller = new AbortController();
  const ctx: RendererContext = {
    container,
    signal: controller.signal,
    grade: 1,
    timeLimitMs: 10_000,
    assets: { image: (p) => p, audio: (p) => p },
    speak: () => undefined,
    question: {
      id: 'battle.kanji',
      type: 'kanji-trace',
      subject: 'kokugo',
      grade: 1,
      unit: 'kokugo.g1.kanji',
      payload: { mode: 'trace', kanji: '一', reading: 'いち' },
      explanation: 'ひとつは「いち」です。',
    },
  };
  let result!: ReturnType<typeof kanjiTraceRenderer.mount>;
  act(() => {
    result = kanjiTraceRenderer.mount(ctx);
  });
  return { result, controller };
}
const find = (selector: string) => document.querySelector<HTMLElement>(selector);
const click = (selector: string) => act(() => find(selector)!.click());
const wait = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

function write(strokes: number) {
  const canvas = document.querySelector('canvas')!;
  const points = gradeOneWriting['一']![0]!.points;
  const send = (name: string, point: (typeof points)[number]) => {
    const type = 'onpointerdown' in canvas ? name.toLowerCase() : name;
    const event = new Event(type, { bubbles: true });
    Object.assign(event, { button: 0, pointerId: 1, clientX: point.x, clientY: point.y });
    canvas.dispatchEvent(event);
  };
  act(() => {
    for (let i = 0; i < strokes; i++) {
      send('PointerDown', points[0]!);
      for (const point of points.slice(1, -1)) send('PointerMove', point);
      send('PointerUp', points.at(-1)!);
    }
  });
  click('.nq-kt-submit');
}

it('誤筆と正解の両方で解説を開け、読み直す時間を制限時間と採点から除く', async () => {
  const { result } = mount();
  wait(2000);
  write(2);
  expect(find('[role="status"] .nq-kt-hint')?.textContent).toContain('おしい');
  click('.nq-kt-actions .nq-review-explain');
  expect(find('.nq-review-panel p')?.textContent).toBe('ひとつは「いち」です。');
  expect(find('.nq-review-next')?.textContent).toBe('もういちど');
  wait(30_000);
  click('.nq-review-next');
  expect(find('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('8');
  wait(1000);
  write(1);
  expect(find('.nq-feedback-correct')).not.toBeNull();
  click('.nq-review-explain');
  wait(30_000);
  expect(find('.nq-review-panel p')?.textContent).toBe('ひとつは「いち」です。');
  click('.nq-review-next');
  await expect(result).resolves.toMatchObject({ score: 1, timeMs: 3000, attempts: 2, timedOut: false });
});

it('時間切れでも解説を読んでから戦闘へ戻れる', async () => {
  const { result } = mount();
  wait(10_000);
  expect(find('.nq-feedback-timeout')).not.toBeNull();
  click('.nq-review-explain');
  wait(1000);
  expect(find('.nq-review-panel p')).not.toBeNull();
  click('.nq-review-next');
  await expect(result).resolves.toMatchObject({ score: 0, timeMs: 10_000, timedOut: true });
});

it.each([1, 2])('提出後の解説を中断できる（%i画）', async (count) => {
  const { result, controller } = mount();
  write(count);
  click('.nq-review-explain');
  act(() => controller.abort());
  expect(find('.nq-review')).toBeNull();
  await expect(result).resolves.toMatchObject({ score: 0, timedOut: true });
});

it('バトル以外ではこれまで通り自動で進む', async () => {
  const { result } = mount(false);
  write(1);
  expect(find('.nq-review-explain')).toBeNull();
  wait(900);
  await expect(result).resolves.toMatchObject({ score: 1, attempts: 1 });
});
