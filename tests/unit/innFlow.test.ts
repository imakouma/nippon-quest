import { describe, expect, it, vi } from 'vitest';
import { recordPlayMinute } from '../../src/core/state/playTime';
import { createNewGame } from '../../src/core/state/newGame';
import { QuestionBank } from '../../src/questions/engine/bank';
import { commitInnStay, runInnTalk } from '../../src/scenes/overworld/innFlow';

describe('宿屋の宿泊フロー', () => {
  it('無料宿泊の案内中に更新されたプレイ時間を上書きしない', async () => {
    let game = createNewGame({ name: 'ハル', grade: 1 }, 100);
    game.player.gold = 0;
    game.player.hp = 1;

    await commitInnStay({
      getGame: () => game,
      setGame: (next) => (game = next),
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
      setGame: (next) => (game = next),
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
      setGame: (next) => (game = next),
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

it.each([false, null])('無料クイズが成立しない場合（%s）は有料宿泊かキャンセルを選ぶ', async (result) => {
  const game = createNewGame({ name: 'ハル', grade: 1 });
  const bank = new QuestionBank();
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
      quizChallenge: async () => result,
      stay,
      restScene: async () => {},
    },
    '受付',
    [],
  );
  expect(menus).toEqual([
    ['field.townInnStay', 'field.townInnQuiz', 'ui.cancel'],
    ['field.townInnStay', 'ui.cancel'],
  ]);
  expect(stay).not.toHaveBeenCalled();
});
