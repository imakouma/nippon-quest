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
        expect(make().rows).toHaveLength(20);
        expect(act('look:hair:0')).toContain('かえました');
        expect(act('look:hair:2')).toContain('おかね');
      },
      talk: async () => undefined,
    });
    expect(game.player.appearance.hair).toBe(0);
    expect(game.player.gold).toBe(0);
    expect(game.updatedAt).toBe(2_000);
  });

  it('床屋だけの髪型と髪色に各30Gを払い、顔や服は変えない', async () => {
    let game = createNewGame({ name: 'テスト', grade: 3 }, 1_000);
    Object.assign(game.player.appearance, {
      bodyType: 3,
      eyes: 2,
      eyeColor: 7,
      faceShape: 2,
      skin: 5,
      cloth: 9,
    });
    game.player.gold = 60;
    const before = structuredClone(game);
    await openBarberFlow({
      speaker: 'とこや',
      getGame: () => game,
      setGame: (next) => (game = next),
      heroArt: () => '',
      townMenu: async (make, act) => {
        for (const part of ['bodyType', 'eyes', 'eyeColor', 'faceShape', 'skin', 'cloth']) {
          expect(make().rows.some((row) => row.key.startsWith(`look:${part}:`))).toBe(false);
          act(`look:${part}:0`);
        }
        for (const key of [
          'look:hairStyle:8',
          'look:hair:12',
          'look:hair:',
          'other:hair:2',
          'look:hair:3:4',
        ]) {
          act(key);
        }
        expect(game).toEqual(before);
        expect(act('look:hairStyle:7')).toContain('かえました');
        expect(game.player.gold).toBe(30);
        expect(act('look:hair:11')).toContain('かえました');
        expect(game.player.gold).toBe(0);
        expect(game.player.appearance).toEqual({ ...before.player.appearance, hairStyle: 7, hair: 11 });
        expect(
          make()
            .rows.filter((row) => row.tag)
            .map((row) => row.key),
        ).toEqual(['look:hair:11', 'look:hairStyle:7']);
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
