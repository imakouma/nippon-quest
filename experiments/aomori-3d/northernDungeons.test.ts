import { expect, test } from 'vitest';
import { createField } from './fieldModel';
import { dungeonPlan } from './dungeon/plan';
import { isWalkDungeon, walkDungeons } from '../../src/shared/walkDungeons';
import { readFileSync, readdirSync } from 'node:fs';
import type sample from '../../maps/aomori-dungeon.json';
import dungeons from './content/dungeons.json';

const folder = new URL('../../maps/', import.meta.url);
const originals = readdirSync(folder)
  .filter((name) => name.endsWith('-dungeon.json'))
  .map((name) => name.slice(0, -'-dungeon.json'.length));
test('全47都道府県の通常ダンジョンが本編・散策・地図のすべてに揃う', () => {
  expect(originals).toHaveLength(47);
  expect([...walkDungeons].sort()).toEqual(originals.sort());
  expect(Object.keys(dungeons).sort()).toEqual(originals.sort());
});

for (const id of walkDungeons) {
  const map: typeof sample = JSON.parse(readFileSync(new URL(id + '-dungeon.json', folder), 'utf8'));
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
      item: JSON.parse(
        readFileSync(
          new URL(
            '../content/items/' + o.properties!.find((p) => p.name === 'itemId')!.value + '.json',
            folder,
          ),
          'utf8',
        ),
      ).name,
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
    const wallIds = [
      44, 45, 48, 49, 52, 53, 223, 224, 227, 228, 231, 232, 235, 236, 239, 240, 247, 248, 251, 252,
    ];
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
test('裏ステージ・離島・不正な地名を通常ダンジョンにしない', () => {
  for (const name of ['aomori-secret', 'tokyo-secret', 'niigata-dungeon', 'awaji', 'toString', null])
    expect(isWalkDungeon(name)).toBe(false);
});
