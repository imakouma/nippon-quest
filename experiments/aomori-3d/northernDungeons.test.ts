import { expect, test } from 'vitest';
import { createField } from './fieldModel';
import { dungeonPlan } from './dungeon/plan';
import { isWalkDungeon } from '../../src/shared/walkDungeons';
import hokkaido from '../../maps/hokkaido-dungeon.json';
import aomori from '../../maps/aomori-dungeon.json';
import iwate from '../../maps/iwate-dungeon.json';
import miyagi from '../../maps/miyagi-dungeon.json';
import akita from '../../maps/akita-dungeon.json';
import yamagata from '../../maps/yamagata-dungeon.json';
import fukushima from '../../maps/fukushima-dungeon.json';
import ibaraki from '../../maps/ibaraki-dungeon.json';
import tochigi from '../../maps/tochigi-dungeon.json';
import gunma from '../../maps/gunma-dungeon.json';
import saitama from '../../maps/saitama-dungeon.json';
import chiba from '../../maps/chiba-dungeon.json';
import tokyo from '../../maps/tokyo-dungeon.json';
import kanagawa from '../../maps/kanagawa-dungeon.json';

const maps = {
  hokkaido,
  aomori,
  iwate,
  miyagi,
  akita,
  yamagata,
  fukushima,
  ibaraki,
  tochigi,
  gunma,
  saitama,
  chiba,
  tokyo,
  kanagawa,
};
for (const id of Object.keys(maps) as (keyof typeof maps)[]) {
  const map = maps[id];
  const { width: w, height: h, tilewidth, tileheight } = map;
  const layer = (name: string) => map.layers.find((l) => l.name === name)!;
  const objects = layer('objects').objects!;
  const point = (o: { x: number; y: number }) => ({ x: o.x / tilewidth, z: o.y / tileheight });
  const at = (name: string) => point(objects.find((o) => o.name === name)!);
  const chestData = objects
    .filter((o) => o.type === 'chest')
    .map((o) => ({
      id: o.name,
      ...point(o),
      item: o.properties!.find((p) => p.name === 'itemName')!.value,
      quantity: o.properties!.find((p) => p.name === 'count')!.value,
    }));
  test(id + ' の原図から地形・通行・宝箱と報酬・主・出入口を再現する', () => {
    const d = dungeonPlan(id);
    expect(isWalkDungeon(id)).toBe(true);
    expect([d.width, d.height]).toEqual([w, h]);
    expect(d.chests).toEqual(chestData);
    expect(d.chests).toHaveLength(3);
    expect(d.boss).toEqual(at('boss_' + id));
    expect(d.walkable(d.treasureStart.x, d.treasureStart.z)).toBe(true);
    expect(d.event).toEqual(id === 'aomori' ? at('ev_osorezan') : undefined);
    expect(d.spawn).toEqual(at('from_field'));
    expect(d.exit).toEqual({
      ...at('to_field'),
      width: objects.find((o) => o.name === 'to_field')!.width / tilewidth,
    });
    expect(d.background).toEqual(layer('background').data);
    expect(d.decor).toEqual(layer('decor').data);
    const blocked = new Set([...chestData, at('boss_' + id)].map((p) => p.z * w + p.x));
    const solid = layer('collision').data!;
    expect(solid.map((_, i) => d.walkable(i % w, Math.floor(i / w)))).toEqual(
      solid.map((v, i) => !v && !blocked.has(i)),
    );
    const wallIds = [44, 45, 48, 49, 52, 53, 223, 224, 227, 228, 231, 232, 235, 236, 239, 240, 251, 252];
    expect(d.background.map((_, i) => d.wall(i % w, Math.floor(i / w)))).toEqual(
      d.background.map((v) => wallIds.includes(v)),
    );
  });
  test(id + ' の入口から四方向だけで全宝箱・主・出口へ行けて帰還先から再入場できる', () => {
    const d = dungeonPlan(id);
    const reached = new Set([d.spawn.z * w + d.spawn.x]);
    const near = (i: number) => [i - 1, i + 1, i - w, i + w];
    for (const tile of reached)
      for (const n of near(tile)) if (d.walkable(n % w, Math.floor(n / w))) reached.add(n);
    for (const p of [...chestData, d.boss])
      expect(near(p.z * w + p.x).some((i) => reached.has(i))).toBe(true);
    expect(reached.has(d.treasureStart.z * w + d.treasureStart.x)).toBe(true);
    for (let i = 0; i < d.exit.width; i++) expect(reached.has(d.exit.z * w + d.exit.x + i)).toBe(true);
    const field = createField(id, 'from_dungeon');
    const arrival = field.objects.find((o) => o.name === 'from_dungeon')!;
    expect(field.start).toEqual({ x: arrival.x / field.tileSize, z: arrival.y / field.tileSize });
    expect(field.nearbyPlace(field.start)?.dungeon).toBe(id);
  });
}
test('未対応の地方と裏ステージに入口を追加しない', () => {
  for (const name of ['aomori-secret', 'tokyo-secret', 'niigata', 'toString', null])
    expect(isWalkDungeon(name)).toBe(false);
  expect(createField('niigata', 'from_dungeon').start).toEqual(createField('niigata').start);
});
