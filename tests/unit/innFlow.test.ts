import { describe, expect, it, vi } from 'vitest';
import { recordPlayMinute } from '../../src/core/state/playTime';
import { createNewGame } from '../../src/core/state/newGame';
import { read } from './helpers';
import { QuestionBank } from '../../src/questions/engine/bank';
import { commitInnStay, runInnTalk } from '../../src/scenes/overworld/innFlow';

describe('宿屋の宿泊フロー', () => {
  it('復帰地点と回復結果が保存されるまで宿泊の案内へ進まない', async () => {
    const game = createNewGame({ name: 'ハル', grade: 1 }, 100);
    game.player.gold = 50;
    game.player.hp = 1;
    const inn = { map: 'aomori-town', x: 8, y: 8 };
    let finishSave!: () => void;
    const pendingSave = new Promise<void>((resolve) => {
      finishSave = resolve;
    });
    const persist = vi.fn(() => pendingSave);
    const onFree = vi.fn(async () => {});
    const clone = vi.spyOn(globalThis, 'structuredClone');
    const stay = commitInnStay({
      getGame: () => game,
      persist,
      max: () => ({ hp: 40, mp: 10 }),
      inn,
      reviewed: 1,
      onFree,
    });

    const cloneCount = clone.mock.calls.length;
    clone.mockRestore();
    expect(cloneCount).toBe(1);
    expect(game.player).toMatchObject({ hp: 1, gold: 50 });
    expect(persist).toHaveBeenCalledWith(
      expect.objectContaining({
        player: expect.objectContaining({ hp: 40, mp: 10, gold: 55 }),
        progress: expect.objectContaining({ lastInn: inn }),
      }),
    );
    await Promise.resolve();
    expect(onFree).not.toHaveBeenCalled();
    finishSave();
    await stay;
    expect(onFree).toHaveBeenCalledTimes(1);
  });

  it('無料宿泊の案内中に更新されたプレイ時間を上書きしない', async () => {
    let game = createNewGame({ name: 'ハル', grade: 1 }, 100);
    game.player.gold = 0;
    game.player.hp = 1;

    await commitInnStay({
      getGame: () => game,
      persist: async (next) => {
        game = next;
      },
      max: () => ({ hp: 40, mp: 10 }),
      inn: { map: 'aomori-town', x: 8, y: 8 },
      reviewed: 0,
      onFree: async () => {
        game = recordPlayMinute(game, '2026-10-08', 300);
      },
    });

    expect(game.player.hp).toBe(40);
    expect(game.learning.playSecondsByDate['2026-10-08']).toBe(60);
  });

  it('price: 0 の無料宿泊では おかねが へらず、無料の案内が呼ばれる', async () => {
    let game = createNewGame({ name: 'ハル', grade: 1 }, 100);
    game.player.hp = 1;
    const goldBefore = game.player.gold;
    let freeCalls = 0;

    await commitInnStay({
      getGame: () => game,
      persist: async (next) => {
        game = next;
      },
      max: () => ({ hp: 40, mp: 10 }),
      inn: { map: 'aomori-town', x: 8, y: 8 },
      reviewed: 0,
      price: 0,
      onFree: async () => {
        freeCalls++;
      },
    });

    expect(game.player.gold).toBe(goldBefore);
    expect(game.player.hp).toBe(40);
    expect(freeCalls).toBe(1);
  });

  it('price を わたさなければ 通常料金 100G を はらう', async () => {
    let game = createNewGame({ name: 'ハル', grade: 1 }, 100);
    game.player.gold = 250;
    game.player.hp = 1;
    let freeCalls = 0;

    await commitInnStay({
      getGame: () => game,
      persist: async (next) => {
        game = next;
      },
      max: () => ({ hp: 40, mp: 10 }),
      inn: { map: 'aomori-town', x: 8, y: 8 },
      reviewed: 0,
      onFree: async () => {
        freeCalls++;
      },
    });

    expect(game.player.gold).toBe(150);
    expect(game.player.hp).toBe(40);
    expect(freeCalls).toBe(0);
  });
});

vi.mock('../../src/ui/i18n', () => ({ t: (key: string) => key }));

it.each([false, null])(
  '無料クイズが成立しない場合（%s）は最新の復習可否を選択肢に反映する',
  async (result) => {
    const game = createNewGame({ name: 'ハル', grade: 1 });
    const { bank } = await QuestionBank.load(['questions/sansu/g1/tashizan/set-001.json'], read);
    const questionId = bank.all()[0]!.id;
    const menus: string[][] = [];
    const stay = vi.fn(async () => null);
    await runInnTalk(
      {
        gs: () => game,
        bank: () => bank,
        choose: async (_lines, choices) => {
          menus.push(choices);
          return menus.length === 1 ? 1 : choices.length - 1;
        },
        talk: async () => {},
        reviewMistakes: async () => 0,
        quizChallenge: async () => {
          if (result === false) game.learning.mistakes.push(questionId);
          return result;
        },
        stay,
        restScene: async () => {},
      },
      '受付',
      [],
    );
    expect(menus).toEqual([
      ['field.townInnStay', 'field.townInnQuiz', 'ui.cancel'],
      ['field.townInnStay', ...(result === false ? ['field.townInnReview'] : []), 'ui.cancel'],
    ]);
    expect(stay).not.toHaveBeenCalled();
  },
);

it('通常バンクにない誤答も宿屋の復習選択肢と出題に使う', async () => {
  const game = createNewGame({ name: 'ハル', grade: 1 });
  const bank = new QuestionBank();
  const { bank: archive } = await QuestionBank.load(['questions/sansu/g2/kasa/set-001.json'], read);
  game.learning.mistakes = [archive.all()[0]!.id];
  const loadArchive = vi.fn(async () => archive);
  const choose = vi.fn(async (_lines: unknown, choices: string[]) => choices.indexOf('field.townInnReview'));
  const reviewMistakes = vi.fn(async () => 1);
  const quizChallenge = vi.fn(async () => true);
  await runInnTalk(
    {
      gs: () => game,
      bank: () => bank,
      choose,
      talk: async () => {},
      reviewMistakes,
      quizChallenge,
      stay: async () => game,
      restScene: async () => {},
    },
    '受付',
    [],
    loadArchive,
  );
  expect(loadArchive).toHaveBeenCalledOnce();
  expect(reviewMistakes).toHaveBeenCalledWith('受付', archive);
  expect(quizChallenge).not.toHaveBeenCalled();
});
