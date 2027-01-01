// @vitest-environment jsdom

import { readFileSync } from 'node:fs';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { initialConceptState, questionLinksById } from '../../src/core/learning';
import { createNewGame } from '../../src/core/state/newGame';
import { gameStateSchema } from '../../src/core/state/schema';
import { ParentOverlay } from '../../src/ui/field/ParentOverlay';
import { setDictionary, type I18nDict } from '../../src/ui/i18n';

vi.mock('../../src/ui/sfx', () => ({ playSfx: vi.fn() }));

beforeAll(() => {
  const dictionary = JSON.parse(readFileSync('content/i18n/ja.json', 'utf8')) as I18nDict;
  setDictionary(dictionary);
});

afterEach(() => {
  vi.restoreAllMocks();
  render(null, document.body);
  document.body.replaceChildren();
});

async function unlock(container: HTMLElement): Promise<void> {
  const answer = container.querySelector<HTMLInputElement>('.nq-parent-gate input')!;
  await act(async () => {
    answer.value = '123456';
    answer.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await act(async () => {
    container
      .querySelector<HTMLFormElement>('.nq-parent-gate')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
}

it('保護者画面の解除後に、現在の学年とは異なる学習項目の学年と教科を表示する', async () => {
  const game = createNewGame({ name: 'ハル', grade: 6 }, 0);
  game.learning.conceptStates['kokugo.g5.writing.evidence'] = initialConceptState(0);
  const container = document.createElement('div');
  document.body.append(container);
  render(
    h(ParentOverlay, {
      game,
      getGame: () => game,
      mastery: [],
      onChange: vi.fn(),
      onGradeChange: vi.fn(async () => {}),
      onImport: vi.fn(async () => {}),
      onClose: vi.fn(),
    }),
    container,
  );

  expect(container.querySelector('.nq-parent-concept')).toBeNull();
  await unlock(container);
  const row = container.querySelector('.nq-parent-concept')!.cloneNode(true) as HTMLElement;
  row.querySelectorAll('rt').forEach((rt) => rt.remove());
  expect(row.textContent).toContain('小学5年・こくご');
});

describe('保護者設定の更新日時', () => {
  it('解除前は診断用の履歴を読まず、解除後は最新の診断可能な誤答で止まる', async () => {
    const game = createNewGame({ name: 'ハル', grade: 3 }, 0);
    const questionId = questionLinksById.keys().next().value!;
    const attempt = {
      id: 'attempt',
      profileId: 'local',
      questionId,
      presentedAt: 1,
      answeredAt: 2,
      score: 0,
      timeMs: 1,
      attempts: 1,
      hintsUsed: 0,
      timedOut: false,
      reason: 'battle' as const,
      appVersion: 'test',
    };
    const history = Array.from({ length: 5_000 }, (_, index) => ({ ...attempt, id: String(index) }));
    history[4_999]!.questionId = 'no-diagnosis-link';
    const reads: number[] = [];
    game.learning.attempts = new Proxy(history, {
      get(target, key, receiver) {
        if (typeof key === 'string' && /^\d+$/.test(key)) reads.push(Number(key));
        return Reflect.get(target, key, receiver);
      },
    });
    const container = document.createElement('div');
    document.body.append(container);
    render(
      h(ParentOverlay, {
        game,
        getGame: () => game,
        mastery: [],
        onChange: vi.fn(),
        onGradeChange: vi.fn(async () => {}),
        onImport: vi.fn(async () => {}),
        onClose: vi.fn(),
      }),
      container,
    );

    expect(reads).toEqual([]);
    await unlock(container);
    expect(reads).toEqual([4_999, 4_998]);
    expect(container.querySelector('.nq-parent-diagnosis')?.textContent).toContain(questionId);
  });

  it('古い画面状態への書き込みを防ぐため、最新版の取得方法を必須にする', () => {
    const game = createNewGame({ name: 'ハル', grade: 3 }, 0);

    expect(() =>
      render(
        h(ParentOverlay, {
          game,
          mastery: [],
          onChange: vi.fn(),
          onGradeChange: vi.fn(async () => {}),
          onImport: vi.fn(async () => {}),
          onClose: vi.fn(),
        } as unknown as Parameters<typeof ParentOverlay>[0]),
        document.createElement('div'),
      ),
    ).toThrow('getGame');
  });

  it('セーブの書き出しにはメニューを開いた後のプレイ時間も含める', async () => {
    const opened = createNewGame({ name: 'ハル', grade: 3 }, 0);
    let latest = opened;
    const container = document.createElement('div');
    document.body.append(container);
    render(
      h(ParentOverlay, {
        game: opened,
        getGame: () => latest,
        mastery: [],
        onChange: vi.fn(),
        onGradeChange: vi.fn(async () => {}),
        onImport: vi.fn(async () => {}),
        onClose: vi.fn(),
      }),
      container,
    );
    await unlock(container);
    latest = structuredClone(opened);
    latest.learning.playSecondsByDate['2026-12-07'] = 60;

    await act(async () => container.querySelector<HTMLButtonElement>('.nq-parent-save button')!.click());

    const text = container.querySelector<HTMLTextAreaElement>('.nq-parent-save textarea')!.value;
    expect(JSON.parse(text).learning.playSecondsByDate).toEqual({ '2026-12-07': 60 });
    expect(opened.learning.playSecondsByDate).toEqual({});
  });

  it('メニューを開いた後のプレイ時間を保ったまま設定を変更する', async () => {
    const opened = createNewGame({ name: 'ハル', grade: 3 }, 0);
    const latest = structuredClone(opened);
    latest.learning.playSecondsByDate['2026-10-08'] = 60;
    let changed = opened;
    const container = document.createElement('div');
    document.body.append(container);
    render(
      h(ParentOverlay, {
        game: opened,
        getGame: () => latest,
        mastery: [],
        onChange: (next) => (changed = next),
        onGradeChange: vi.fn(async () => {}),
        onImport: vi.fn(async () => {}),
        onClose: vi.fn(),
      }),
      container,
    );
    await unlock(container);

    const kanji = container.querySelectorAll<HTMLSelectElement>('.nq-parent-grid select')[1]!;
    kanji.value = '4';
    kanji.dispatchEvent(new Event('change', { bubbles: true }));

    expect(changed.learning.kanjiLevel).toBe(4);
    expect(changed.learning.playSecondsByDate['2026-10-08']).toBe(60);
  });

  it('漢字レベルを変更した時刻を GameState に記録する', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(5_000);
    const game = createNewGame({ name: 'ハル', grade: 3 }, 0);
    let changed = game;
    const container = document.createElement('div');
    document.body.append(container);
    render(
      h(ParentOverlay, {
        game,
        getGame: () => changed,
        mastery: [],
        onChange: (next) => (changed = next),
        onGradeChange: vi.fn(async () => {}),
        onImport: vi.fn(async () => {}),
        onClose: vi.fn(),
      }),
      container,
    );
    await unlock(container);

    const kanji = container.querySelectorAll<HTMLSelectElement>('.nq-parent-grid select')[1]!;
    kanji.value = '4';
    kanji.dispatchEvent(new Event('change', { bubbles: true }));

    expect(changed.learning.kanjiLevel).toBe(4);
    expect(changed.updatedAt).toBe(5_000);
  });

  it('学年の問題を読み込めなければ選択を元に戻す', async () => {
    const game = createNewGame({ name: 'ハル', grade: 3 }, 0);
    const container = document.createElement('div');
    document.body.append(container);
    render(
      h(ParentOverlay, {
        game,
        getGame: () => game,
        mastery: [],
        onChange: vi.fn(),
        onGradeChange: vi.fn().mockRejectedValue(new Error('offline')),
        onImport: vi.fn(async () => {}),
        onClose: vi.fn(),
      }),
      container,
    );
    await unlock(container);

    const grade = container.querySelector<HTMLSelectElement>('.nq-parent-grid select')!;
    await act(async () => {
      grade.value = '4';
      grade.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(grade.value).toBe('3');
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('もういちど');
  });

  it('練習の制限時間を選んで保存する', async () => {
    const game = createNewGame({ name: 'ハル', grade: 3 }, 0);
    let changed = game;
    const container = document.createElement('div');
    document.body.append(container);
    render(
      h(ParentOverlay, {
        game,
        getGame: () => changed,
        mastery: [],
        onChange: (next) => (changed = next),
        onGradeChange: vi.fn(async () => {}),
        onImport: vi.fn(async () => {}),
        onClose: vi.fn(),
      }),
      container,
    );
    await unlock(container);
    const select = [...container.querySelectorAll('select')].find((item) =>
      item.querySelector('option[value="unlimited"]'),
    )!;
    expect(select.value).toBe('limited');
    select.value = 'unlimited';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    expect(changed.settings.practiceUnlimitedTime).toBe(true);
    expect(gameStateSchema.parse(changed).settings.practiceUnlimitedTime).toBe(true);
    expect(gameStateSchema.parse(game).settings.practiceUnlimitedTime).toBeUndefined();
  });

  it('移動操作の設定を選びセーブ形式に保持する', async () => {
    const game = createNewGame({ name: 'ハル', grade: 3 }, 0);
    let changed = game;
    const container = document.createElement('div');
    document.body.append(container);
    render(
      h(ParentOverlay, {
        game,
        getGame: () => changed,
        mastery: [],
        onChange: (next) => (changed = next),
        onGradeChange: vi.fn(async () => {}),
        onImport: vi.fn(async () => {}),
        onClose: vi.fn(),
      }),
      container,
    );
    await unlock(container);
    const select = container.querySelector<HTMLSelectElement>('select[data-setting="movement-control"]')!;
    expect(select.value).toBe('stick');
    select.value = 'dpad';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    expect(gameStateSchema.parse(changed).settings.movementControl).toBe('dpad');
    expect(gameStateSchema.parse(game).settings.movementControl ?? 'stick').toBe('stick');
  });

  it('音量を変更した時刻を GameState に記録する', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(6_000);
    const game = createNewGame({ name: 'ハル', grade: 3 }, 0);
    let changed = game;
    const container = document.createElement('div');
    document.body.append(container);
    render(
      h(ParentOverlay, {
        game,
        getGame: () => changed,
        mastery: [],
        onChange: (next) => (changed = next),
        onGradeChange: vi.fn(async () => {}),
        onImport: vi.fn(async () => {}),
        onClose: vi.fn(),
      }),
      container,
    );
    await unlock(container);

    const bgm = container.querySelector<HTMLInputElement>('.nq-parent-sliders input[type="range"]')!;
    bgm.value = '0.4';
    bgm.dispatchEvent(new Event('input', { bubbles: true }));

    expect(changed.settings.bgmVolume).toBe(0.4);
    expect(changed.updatedAt).toBe(6_000);
  });
});
