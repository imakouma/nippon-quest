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

it('変身後の全形態に3Dモデルと読み込み時の専用マスがある', async () => {
  const { monsters } = await content();
  const cells = new Set<string>();
  for (const monster of monsters.values()) {
    for (const index of (monster.bossPhases ?? []).keys()) {
      const id = monster.id + '.p' + index;
      const portrait = castPortrait(id);
      expect(battleModel(id), id).toBeDefined();
      expect(portrait, id).toBeDefined();
      if (portrait) cells.add(portrait.backgroundImage + portrait.backgroundPosition);
    }
  }
  expect(cells.size).toBe(162);
});
