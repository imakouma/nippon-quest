import { readFileSync } from 'node:fs';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createNewGame } from '../../src/core/state/newGame';
import { BARBER_PRICE, openBarberFlow } from '../../src/scenes/overworld/barberFlow';
import { setDictionary, type I18nDict } from '../../src/ui/i18n';

beforeAll(() => {
  setDictionary(
    JSON.parse(readFileSync(new URL('../../content/i18n/ja.json', import.meta.url), 'utf8')) as I18nDict,
  );
});

afterEach(() => vi.restoreAllMocks());

describe('町の床屋', () => {
  it('料金を払ったときだけ見た目を変更する', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(2_000);
    let game = createNewGame({ name: 'テスト', grade: 3 }, 1_000);
    game.player.gold = BARBER_PRICE;
    await openBarberFlow({
      speaker: 'とこや',
      getGame: () => game,
      setGame: (next) => (game = next),
      heroArt: (look) => `hair:${look.hair}`,
      townMenu: async (make, act) => {
        expect(make().rows).toHaveLength(43);
        expect(act('look:hair:0')).toContain('かえました');
        expect(act('look:hair:2')).toContain('おかね');
      },
      talk: async () => undefined,
    });
    expect(game.player.appearance.hair).toBe(0);
    expect(game.player.gold).toBe(0);
    expect(game.updatedAt).toBe(2_000);
  });

  it('旧セーブの未設定の瞳と輪郭は先頭が無料の現在値で、変更確定時だけ各30Gかかる', async () => {
    let game = createNewGame({ name: 'テスト', grade: 3 }, 1_000);
    delete game.player.appearance.eyeColor;
    delete game.player.appearance.faceShape;
    game.player.gold = 60;
    const before = structuredClone(game);
    await openBarberFlow({
      speaker: 'とこや',
      getGame: () => game,
      setGame: (next) => (game = next),
      heroArt: () => '',
      townMenu: async (make, act) => {
        for (const key of ['look:eyeColor:0', 'look:faceShape:0']) {
          expect(make().rows.find((row) => row.key === key)).toMatchObject({ tag: 'いま', action: null });
          act(key);
        }
        expect(game).toEqual(before);
        expect(act('look:eyeColor:7')).toContain('かえました');
        expect(game.player.gold).toBe(30);
        expect(act('look:faceShape:2')).toContain('かえました');
        expect(game.player.gold).toBe(0);
        expect(game.player.appearance).toEqual({ ...before.player.appearance, eyeColor: 7, faceShape: 2 });
      },
      talk: async () => undefined,
    });
  });

  it.each([-1, 999])('範囲外の見た目番号 %i では料金も状態も変更しない', async (index) => {
    let game = createNewGame({ name: 'テスト', grade: 3 }, 1_000);
    game.player.gold = BARBER_PRICE;
    const before = structuredClone(game);

    await openBarberFlow({
      speaker: 'とこや',
      getGame: () => game,
      setGame: (next) => (game = next),
      heroArt: (look) => `hair:${look.hair}`,
      townMenu: async (_make, act) => {
        act(`look:hair:${index}`);
      },
      talk: async () => undefined,
    });

    expect(game).toEqual(before);
  });

  it('現在と同じ見た目を選んでも料金を取らない', async () => {
    let game = createNewGame({ name: 'テスト', grade: 3 }, 1_000);
    game.player.gold = BARBER_PRICE;
    const before = structuredClone(game);

    await openBarberFlow({
      speaker: 'とこや',
      getGame: () => game,
      setGame: (next) => (game = next),
      heroArt: (look) => `hair:${look.hair}`,
      townMenu: async (_make, act) => {
        act('look:hair:1');
      },
      talk: async () => undefined,
    });

    expect(game).toEqual(before);
  });
});
