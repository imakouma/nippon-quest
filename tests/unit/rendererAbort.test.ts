// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'preact/test-utils';
import { askById, MasteryStore, QuestionBank } from '../../src/questions/engine';
import type { QuestionBase, QuestionRenderer, RendererContext } from '../../src/questions/contracts';
import { requireRenderer } from '../../src/questions/renderers/registry';
import { choiceRenderer } from '../../src/questions/renderers/choice';
import { experimentRenderer } from '../../src/questions/renderers/experiment';
import { kanjiTraceRenderer } from '../../src/questions/renderers/kanji-trace';
import { numberBuildRenderer } from '../../src/questions/renderers/number-build';
import { pairMatchRenderer } from '../../src/questions/renderers/pair-match';
import { pictureWordRenderer } from '../../src/questions/renderers/picture-word';
import { sortOrderRenderer } from '../../src/questions/renderers/sort-order';
import { textInputRenderer } from '../../src/questions/renderers/text-input';
import { setDictionary } from '../../src/ui/i18n';

const cases: { name: string; renderer: QuestionRenderer; payload: unknown }[] = [
  {
    name: 'choice',
    renderer: choiceRenderer,
    payload: {
      prompt: 'どっち？',
      choices: [
        { id: 'a', text: 'A' },
        { id: 'b', text: 'B' },
      ],
      answer: 'a',
      shuffle: false,
    },
  },
  {
    name: 'text-input',
    renderer: textInputRenderer,
    payload: { prompt: '1 + 1 =', answers: ['2'] },
  },
  {
    name: 'number-build',
    renderer: numberBuildRenderer,
    payload: { mode: 'keypad', prompt: '1 + 1 =', answer: 2 },
  },
  {
    name: 'picture-word',
    renderer: pictureWordRenderer,
    payload: {
      picture: 'apple',
      words: [
        { id: 'apple', text: 'apple' },
        { id: 'dog', text: 'dog' },
      ],
      answer: 'apple',
      shuffle: false,
    },
  },
  {
    name: 'pair-match',
    renderer: pairMatchRenderer,
    payload: {
      prompt: 'あわせよう',
      pairs: [
        { a: { text: 'A' }, b: { text: 'a' } },
        { a: { text: 'B' }, b: { text: 'b' } },
      ],
    },
  },
  {
    name: 'kanji-trace',
    renderer: kanjiTraceRenderer,
    payload: { kanji: '山', reading: 'やま' },
  },
  {
    name: 'experiment',
    renderer: experimentRenderer,
    payload: {
      title: 'じっけん',
      predict: {
        prompt: 'どうなる？',
        choices: [
          { id: 'on', text: 'つく' },
          { id: 'off', text: 'つかない' },
        ],
        answer: 'on',
      },
      controls: [{ id: 'power', label: 'でんき', type: 'toggle' }],
      outcome: {
        formula: 'power',
        label: 'あかるさ',
        visual: 'circuit',
        visualRange: [0, 1],
      },
    },
  },
  {
    name: 'sort-order',
    renderer: sortOrderRenderer,
    payload: {
      prompt: '古い じゅんに ならべよう',
      direction: 'horizontal',
      cards: [
        { id: 'new', text: 'いま' },
        { id: 'old', text: 'むかし' },
      ],
      answer: ['old', 'new'],
    },
  },
];
const rendererCase = (name: string) => cases.find((testCase) => testCase.name === name)!;

function context(
  type: string,
  payload: unknown,
  container: HTMLElement,
  signal: AbortSignal,
): RendererContext {
  const question: QuestionBase = {
    id: `sansu.g3.abort.${type}`,
    type,
    subject: 'sansu',
    grade: 3,
    unit: 'sansu.g3.abort',
    payload,
  };
  return {
    container,
    question,
    grade: 3,
    assets: { image: (path) => path, audio: (path) => path },
    speak: () => undefined,
    timeLimitMs: 20_000,
    signal,
  };
}

describe('question renderer cancellation', () => {
  it('回答を取り消しても習熟度と学習履歴を更新しない', async () => {
    const host = document.createElement('div');
    const controller = new AbortController();
    const ctx = context('choice', rendererCase('choice').payload, host, controller.signal);
    const bank = new QuestionBank();
    bank.add(ctx.question);
    const mastery = new MasteryStore({ [ctx.question.unit]: { value: 0.8, n: 3, lastAt: 100 } });
    const recent: string[] = [];
    const mistakes: string[] = [];
    const onResult = vi.fn();
    vi.spyOn(requireRenderer('choice'), 'mount').mockImplementation(choiceRenderer.mount);

    const result = askById(
      {
        host,
        bank,
        mastery,
        rng: { next: () => 0 },
        assets: ctx.assets,
        speak: ctx.speak,
        playerGrade: 3,
        timeLimitSecByGrade: {},
        recentWindow: 10,
        weakUnitRatio: 0.5,
        recent,
        mistakes,
        onResult,
      },
      ctx.question.id,
      controller.signal,
    );
    controller.abort();

    await expect(result).resolves.toMatchObject({ score: 0, timedOut: true });
    expect(mastery.toJSON()[ctx.question.unit]).toEqual({ value: 0.8, n: 3, lastAt: 100 });
    expect(recent).toEqual([]);
    expect(mistakes).toEqual([]);
    expect(onResult).not.toHaveBeenCalled();
    expect(host.childElementCount).toBe(0);
  });

  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    setDictionary({
      question: {
        speak: 'よみあげ',
        remainingTime: 'のこり {n} びょう',
        answerNumber: 'こたえ {n}',
        answerSubmit: 'こたえる',
        textInputEnterHint: 'で つぎの らんへ／ぜんぶ いれたら こたえる',
        textInputNumberPad: 'すうじボタン',
        textInputClear: 'ぜんぶ けす',
        numberBuildClear: 'けす',
        numberBuildCurrent: 'いまの すうじ {n}',
        numberBuildAnswer: 'こたえる',
        pictureWordPrompt: 'どれ？',
        pictureAlt: 'もんだいの え',
        experimentPredict: 'よそう',
        experimentTry: 'ためす',
        pairMatchBack: 'ふせてある カード',
        pairMatchRetry: 'やりなおす',
        sortMoveEarlier: '{name}を まえへ',
        sortMoveLater: '{name}を うしろへ',
        sortPick: '{name}を {position}ばんめに えらぶ',
        sortUnpick: '{position}ばんめの {name}を とりけす',
        kanjiTracePrompt: 'なぞろう',
        kanjiTraceStrokes: '（{n}かく）',
        kanjiTraceCanvas: '{kanji}',
        kanjiTraceClear: 'けす',
        kanjiTraceDone: 'できた',
        kanjiWriting: { guide: '{count}かく' },
      },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  for (const testCase of cases) {
    it(`${testCase.name} は中断済み signal を演出待ちなしで完了する`, async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      vi.useFakeTimers();
      const container = document.createElement('div');
      document.body.append(container);
      const controller = new AbortController();
      controller.abort();

      let resultPromise!: Promise<unknown>;
      act(() => {
        resultPromise = testCase.renderer.mount(
          context(testCase.renderer.type, testCase.payload, container, controller.signal),
        );
      });
      let settled = false;
      void resultPromise.then(() => {
        settled = true;
      });
      await act(async () => {
        await Promise.resolve();
      });

      expect(settled).toBe(true);
      await expect(resultPromise).resolves.toMatchObject({ score: 0, timedOut: true });
      expect(warn).not.toHaveBeenCalled();
    });
  }

  it('choice は回答後のフィードバック待機中でも中断を即時完了する', async () => {
    vi.useFakeTimers();
    const container = document.createElement('div');
    document.body.append(container);
    const controller = new AbortController();
    const testCase = rendererCase('choice');

    let resultPromise!: Promise<unknown>;
    act(() => {
      resultPromise = testCase.renderer.mount(
        context(testCase.renderer.type, testCase.payload, container, controller.signal),
      );
    });
    act(() => {
      (container.querySelector('.nq-choice') as HTMLButtonElement).click();
      controller.abort();
    });
    let settled = false;
    void resultPromise.then(() => {
      settled = true;
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(settled).toBe(true);
    await expect(resultPromise).resolves.toMatchObject({ score: 0, timedOut: true });

    const nextQuestion = document.createElement('div');
    nextQuestion.textContent = 'つぎの もんだい';
    container.replaceChildren(nextQuestion);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000);
    });
    expect(container.contains(nextQuestion)).toBe(true);
  });

  it('picture-word は正解後のフィードバック待機中でも中断を即時完了する', async () => {
    vi.useFakeTimers();
    const container = document.createElement('div');
    document.body.append(container);
    const controller = new AbortController();
    const testCase = rendererCase('picture-word');

    let resultPromise!: Promise<unknown>;
    act(() => {
      resultPromise = testCase.renderer.mount(
        context(testCase.renderer.type, testCase.payload, container, controller.signal),
      );
    });
    act(() => {
      (container.querySelector('.nq-pw-card') as HTMLButtonElement).click();
      controller.abort();
    });
    let settled = false;
    void resultPromise.then(() => {
      settled = true;
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(settled).toBe(true);
    await expect(resultPromise).resolves.toMatchObject({ score: 0, timedOut: true });

    const nextQuestion = document.createElement('div');
    nextQuestion.textContent = 'つぎの もんだい';
    container.replaceChildren(nextQuestion);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000);
    });
    expect(container.contains(nextQuestion)).toBe(true);
  });

  it('sort-order はカード選択と矢印を併用して中断しても表示中の順序を返す', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    const controller = new AbortController();
    const payload = {
      prompt: 'ならべよう',
      cards: ['b', 'a', 'c'].map((id) => ({ id, text: id })),
      answer: ['a', 'b', 'c'],
    };
    let result!: ReturnType<QuestionRenderer['mount']>;
    act(() => {
      result = sortOrderRenderer.mount(context('sort-order', payload, container, controller.signal));
    });
    const pick = (id: string) =>
      act(() => container.querySelector<HTMLButtonElement>(`[data-card-id="${id}"]`)!.click());
    pick('c');
    act(() => container.querySelectorAll<HTMLButtonElement>('.nq-sort-moves button')[1]!.click());
    expect(container.querySelector('[aria-pressed="true"]')).toBeNull();
    pick('a');
    pick('a');
    act(() => controller.abort());
    await expect(result).resolves.toMatchObject({ timedOut: true, detail: { order: ['b', 'c', 'a'] } });
  });

  it('sort-order は回答後の再描画を経ても採点結果を返す', async () => {
    vi.useFakeTimers();
    const container = document.createElement('div');
    document.body.append(container);
    const controller = new AbortController();
    const payload = {
      prompt: 'ならべよう',
      cards: [
        { id: 'b', text: 'B' },
        { id: 'a', text: 'A' },
      ],
      answer: ['a', 'b'],
    };
    let result!: ReturnType<QuestionRenderer['mount']>;
    act(() => {
      result = sortOrderRenderer.mount(context('sort-order', payload, container, controller.signal));
    });
    act(() => container.querySelectorAll<HTMLButtonElement>('.nq-sort-card button')[1]!.click());
    act(() => container.querySelector<HTMLButtonElement>('.nq-sort-submit')!.click());
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000);
    });
    expect(container.querySelector('.nq-sort-submit')).toBeNull();
    await expect(result).resolves.toMatchObject({ score: 1, timedOut: false, detail: { order: ['a', 'b'] } });
  });

  it('experiment は結果演出中でも中断を即時完了する', async () => {
    vi.useFakeTimers();
    const container = document.createElement('div');
    document.body.append(container);
    const controller = new AbortController();
    const testCase = rendererCase('experiment');

    let resultPromise!: Promise<unknown>;
    act(() => {
      resultPromise = testCase.renderer.mount(
        context(testCase.renderer.type, testCase.payload, container, controller.signal),
      );
    });
    act(() => {
      (container.querySelector('.nq-exp-choices button') as HTMLButtonElement).click();
    });
    act(() => {
      (container.querySelector('.nq-exp-next') as HTMLButtonElement).click();
    });
    act(() => {
      (container.querySelector('.nq-exp-next') as HTMLButtonElement).click();
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_500);
    });
    act(() => controller.abort());
    let settled = false;
    void resultPromise.then(() => {
      settled = true;
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(settled).toBe(true);
    await expect(resultPromise).resolves.toMatchObject({ score: 0, timedOut: true });

    const nextQuestion = document.createElement('div');
    nextQuestion.textContent = 'つぎの もんだい';
    container.replaceChildren(nextQuestion);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000);
    });
    expect(container.contains(nextQuestion)).toBe(true);
  });
});
