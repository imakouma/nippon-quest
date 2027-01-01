import { describe, expect, it } from 'vitest';
import { content } from './helpers';
import {
  hasItemGrid,
  ITEM_ICON_SIZE,
  itemIconDesign,
  itemIconGrid,
  itemIconUrl,
} from '../../src/rendering/itemIcons';
import { NQ, NQ48 } from '../../src/rendering/palette';
import { Box3, Mesh, Vector3 } from 'three';
import { gearModel } from '../../src/rendering/aomoriAvatar/gearPortrait';
import { isEquip } from '../../src/core/progression/inventory';
import type { Item } from '../../src/core/content/schemas';

function gridItem({ id, kind }: Item) {
  if (!hasItemGrid(kind)) throw new Error(id);
  return { id, kind };
}

describe('アイテムのアイコン', () => {
  it('道具と特産品を、拡大しても滑らかなベクトル画像として描画する', async () => {
    const c = await content();
    const art = new Set<string>();
    for (const item of c.items.values()) {
      if (isEquip(item)) continue;
      const url = itemIconUrl(item);
      expect(url, item.id).toMatch(/^data:image\/svg\+xml,/);
      const svg = decodeURIComponent(url.slice(url.indexOf(',') + 1));
      expect(svg, item.id).toContain('<radialGradient');
      expect(svg, item.id).not.toMatch(/undefined|NaN|<image|<script|crispEdges/);
      art.add(url);
    }
    expect(art.size).toBeGreaterThan(120);
    for (const ids of [
      ['mana-shizuku', 'mana-mizu', 'mana-drink', 'mana-elixir'],
      [
        'knowledge-talisman-sansu',
        'knowledge-talisman-shakai',
        'knowledge-talisman-eigo',
        'knowledge-talisman-kokugo',
        'knowledge-talisman-seikatsu',
        'knowledge-talisman-rika',
      ],
    ]) {
      const icons = ids.map((id) => itemIconUrl(c.items.get('common-' + id)!));
      expect(new Set(icons).size).toBe(ids.length);
    }
  }, 15000);
  it('旧素材の配色と輪郭の監査を保つ', async () => {
    const c = await content();
    expect(c.items.size).toBeGreaterThan(0);
    const palette = new Set<string>(NQ48);
    for (const it of c.items.values()) {
      if (isEquip(it)) continue;
      const g = itemIconGrid(gridItem(it));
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
    const shape = (id: string) => itemIconDesign(gridItem(c.items.get(id)!)).shape;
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
      JSON.stringify(
        itemIconGrid(gridItem(c.items.get(`common-mana-${id}`)!)).map((row) => row.map(Boolean)),
      ),
    );
    expect(new Set(silhouettes).size).toBe(ids.length);
  });

  it('装備72種は3Dモデルを撮影でき、武器20種の形がすべて異なる', async () => {
    const c = await content();
    const gear = [...c.items.values()].filter(isEquip);
    expect(gear).toHaveLength(72);
    const weapons = new Set<string>();
    for (const { id, kind } of gear) {
      expect(hasItemGrid(kind)).toBe(false);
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
    const all = [...c.items.values()].filter((item) => !isEquip(item)).map(gridItem);
    const fallback = all.filter((it) => itemIconDesign(it).fallback).map((it) => it.id);
    expect(fallback.length / all.length, fallback.join(', ')).toBeLessThan(0.05);
  });
});
