import { expect, it } from 'vitest';
import { castPages, castPortrait } from '../../src/ui/orchardBattle/castAtlas';
import { content } from './helpers';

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
