import { describe, expect, it } from 'vitest';
import { content } from './helpers';
import { ITEM_ICON_SIZE, itemIconDesign, itemIconGrid } from '../../src/rendering/itemIcons';
import { NQ, NQ48 } from '../../src/rendering/palette';

describe('アイテムのアイコン', () => {
  it('ぜんぶの どうぐに アイコンがあり、色は NQ-48 だけ・外周の輪郭が切れていない', async () => {
    const c = await content();
    expect(c.items.size).toBeGreaterThan(0);
    const palette = new Set<string>(NQ48);
    for (const it of c.items.values()) {
      const g = itemIconGrid(it);
      expect(g.length, it.id).toBe(ITEM_ICON_SIZE);
      const cells = g.flat().filter((x): x is string => !!x);
      // からっぽでない（ちゃんと かたちがある）
      expect(cells.length, it.id).toBeGreaterThan(30);
      const invalid = [...new Set(cells.filter((color) => !palette.has(color)))];
      expect(invalid, it.id).toEqual([]);
      const S = ITEM_ICON_SIZE;
      const brokenEdge = Array.from({ length: S }, (_, i) => [
        g[0]![i],
        g[S - 1]![i],
        g[i]![0],
        g[i]![S - 1],
      ]).flatMap((colors, i) => colors.filter((color) => color && color !== NQ.ink).map(() => i));
      expect(brokenEdge, it.id).toEqual([]);
    }
  }, 15_000);

  it('地名の 文字に まどわされない（淡路の たまねぎが 魚・スイカが いか に ならない）', async () => {
    const c = await content();
    const shape = (id: string) => itemIconDesign(c.items.get(id)!).shape;
    const want: Record<string, string> = {
      'aomori-ringo': 'fruit',
      'nagano-shinshu-ringo': 'fruit',
      'hyogo-awaji-tamanegi': 'onion',
      'hyogo-awaji-senko': 'rush',
      'ishikawa-wajimanuri': 'lacquer',
      'kagoshima-sakurajima-daikon': 'root',
      'kumamoto-kumamoto-suika': 'watermelon',
      'kumamoto-yatsushiro-igusa': 'rush',
      'kagawa-ajiishi': 'ore',
      'oita-seki-aji': 'fish',
      'saga-yobuko-ika': 'squid',
      'toyama-hotaruika': 'squid',
      'gifu-hidagyu': 'steak',
      'hyogo-tajimaushi': 'steak',
      'yamagata-yonezawa-gyu': 'steak',
    };
    for (const [id, s] of Object.entries(want)) if (c.items.has(id)) expect(shape(id), id).toBe(s);
  });

  it('MP回復アイテムは輪郭だけでも区別できる', async () => {
    const c = await content();
    const ids = ['shizuku', 'mizu', 'drink', 'elixir'];
    const silhouettes = ids.map((id) =>
      JSON.stringify(itemIconGrid(c.items.get(`common-mana-${id}`)!).map((row) => row.map(Boolean))),
    );
    expect(new Set(silhouettes).size).toBe(ids.length);
  });

  it('新しい武器9種は、色がなくても互いに、どうのけんとも見分けられる', () => {
    const weapons = [
      'dou-no-ken',
      'hoshi-no-tsue',
      'tetsu-no-ono',
      'take-yari',
      'kaze-no-ogi',
      'kori-no-ken',
      'kaminari-hammer',
      'mikazuki-no-yumi',
      'sakura-no-fude',
      'honoo-no-tachi',
    ];
    const silhouettes = weapons.map((name) => {
      const grid = itemIconGrid({ id: `common-${name}`, kind: 'weapon' });
      return JSON.stringify(grid.map((row) => row.map(Boolean)));
    });
    expect(new Set(silhouettes).size).toBe(weapons.length);
  });

  it('ほとんどの どうぐは、名前に合った かたち（種類だけの かたちに ならない）', async () => {
    const c = await content();
    const all = [...c.items.values()];
    const fallback = all.filter((it) => itemIconDesign(it).fallback).map((it) => it.id);
    expect(fallback.length / all.length, fallback.join(', ')).toBeLessThan(0.05);
  });
});
