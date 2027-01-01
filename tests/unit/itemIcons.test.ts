import { describe, expect, it } from 'vitest';
import { content } from './helpers';
import { itemModel } from '../../src/rendering/collection/items';
import { geometryOf } from './collectionMeshes';
import { hasItemIllustration, itemIconDesign } from '../../src/rendering/itemIconDesign';
import { NQ, NQ48 } from '../../src/rendering/palette';
import { Box3, Mesh, Vector3 } from 'three';
import { gearModel } from '../../src/rendering/aomoriAvatar/gearPortrait';
import { isEquip } from '../../src/core/progression/inventory';
import type { Item } from '../../src/core/content/schemas';

function illustratedItem({ id, kind }: Item) {
  if (!hasItemIllustration(kind)) throw new Error(id);
  return { id, kind };
}

describe('アイテムのアイコン', () => {
  it('消耗品・素材445種類は本編の色と形に対応した立体で、同じ造形の使い回しがない', async () => {
    const c = await content();
    const models = new Map<string, string>();
    for (const item of c.items.values()) {
      if (isEquip(item)) continue;
      const shape = geometryOf(itemModel(illustratedItem(item)), item.id);
      expect(models.get(shape), item.id).toBeUndefined();
      models.set(shape, item.id);
    }
    expect(models.size).toBe(445);
  }, 15000);
  it('道具の配色は共通色を使う', async () => {
    const c = await content();
    const palette = new Set<string>(NQ48);
    for (const item of c.items.values()) {
      if (isEquip(item)) continue;
      const { pal } = itemIconDesign(illustratedItem(item));
      for (const color of Object.values(pal)) expect(palette.has(color), item.id).toBe(true);
    }
  });

  it('地名の 文字に まどわされない（淡路の たまねぎが 魚・スイカが いか に ならない）', async () => {
    const c = await content();
    const shape = (id: string) => itemIconDesign(illustratedItem(c.items.get(id)!)).shape;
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

  it.each([
    ['oita-yu-no-hana', 'shard', NQ.cream, NQ.yellow],
    ['yamagata-ginzan-no-yu-no-hana', 'shard', NQ.cream, NQ.yellow],
    ['hokkaido-hamanasu-no-hana', 'herb', NQ.blush, NQ.berry],
    ['aomori-ringo-no-hana', 'herb', NQ.white, NQ.blush],
  ])('%s は花の共通条件より産地の指定を優先する', async (id, shape, a, b) => {
    const item = (await content()).items.get(id)!;
    expect(itemIconDesign(illustratedItem(item))).toMatchObject({ shape, pal: { a, b } });
  });

  it('MP回復アイテムは輪郭だけでも区別できる', async () => {
    const c = await content();
    const ids = ['shizuku', 'mizu', 'drink', 'elixir'];
    const silhouettes = ids.map((id) => {
      const item = illustratedItem(c.items.get(`common-mana-${id}`)!);
      return geometryOf(itemModel(item), item.id, false);
    });
    expect(new Set(silhouettes).size).toBe(ids.length);
  });

  it('装備72種は3Dモデルを撮影でき、武器20種の形がすべて異なる', async () => {
    const c = await content();
    const gear = [...c.items.values()].filter(isEquip);
    expect(gear).toHaveLength(72);
    const weapons = new Set<string>();
    for (const { id, kind } of gear) {
      expect(hasItemIllustration(kind)).toBe(false);
      const model = gearModel(kind, id);
      expect(model, id).toBeDefined();
      const size = new Box3().setFromObject(model!, true).getSize(new Vector3());
      expect(
        size.toArray().every((value) => Number.isFinite(value) && value > 0),
        id,
      ).toBe(true);
      if (kind === 'weapon') weapons.add(size.toArray().join(','));
      model!.traverse((part) => {
        if (part instanceof Mesh) part.geometry.dispose();
      });
    }
    expect(weapons.size).toBe(20);
  });

  it('ほとんどの どうぐは、名前に合った かたち（種類だけの かたちに ならない）', async () => {
    const c = await content();
    const all = [...c.items.values()].filter((item) => !isEquip(item)).map(illustratedItem);
    const fallback = all.filter((it) => itemIconDesign(it).fallback).map((it) => it.id);
    expect(fallback.length / all.length, fallback.join(', ')).toBeLessThan(0.05);
  });
});
