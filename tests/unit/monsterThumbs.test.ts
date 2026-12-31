import { expect, it, vi } from 'vitest';
import { battleModel } from '../../src/rendering/orchardBattle/battleModel';
import { castPages, castPortrait } from '../../src/ui/orchardBattle/castAtlas';
import { content } from './helpers';

vi.mock('../../scripts/animation-production/monster-references', () => {
  throw new Error('図鑑は制作検査用の旧ドット絵を読み込めません');
});

it('全マナビモノの一覧は戦闘モデルから描いた固有のマスを使い、未実装の進化形を表示しない', async () => {
  const monsters = (await content()).monsters;
  const ids = castPages.flatMap((page) => page.ids);
  expect(ids.slice().sort()).toEqual([...monsters.keys()].sort());
  const cells = new Set<string>();
  for (const id of ids) {
    const style = castPortrait(id);
    expect(style?.backgroundImage, id).toMatch(/\.webp/);
    expect(style?.backgroundPosition, id).not.toMatch(/NaN|Infinity/);
    cells.add(style!.backgroundImage + style!.backgroundPosition);
  }
  expect(cells.size).toBe(monsters.size);
  expect(castPortrait('iwate-kagurabi-stage-2')).toBeUndefined();
});

it('県の主と追加の5形態だけに専用の戦闘モデルと図鑑のマスがある', async () => {
  const { areas, monsters } = await content();
  const expected = new Set([
    ...[...areas.values()].map((area) => area.boss + '.p0'),
    'iwate-midboss-tetsubin-game.p0',
    'fukushima-midboss-goshiki-slime.p0',
    'tohoku-boss-rokufuyu.p0',
    'tohoku-boss-rokufuyu.p1',
    'koshinetsu-boss.p0',
  ]);
  const cells = new Set<string>();
  for (const monster of monsters.values()) {
    for (const index of (monster.bossPhases ?? []).keys()) {
      const id = monster.id + '.p' + index;
      const portrait = castPortrait(id);
      expect(!!battleModel(id), id).toBe(expected.has(id));
      expect(!!portrait, id).toBe(expected.has(id));
      if (portrait) cells.add(portrait.backgroundImage + portrait.backgroundPosition);
    }
  }
  expect(cells.size).toBe(expected.size);
});
