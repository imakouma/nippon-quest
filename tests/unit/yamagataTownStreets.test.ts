import { expect, it } from 'vitest';
import yamagata from '../../maps/yamagata-town.json';
import { townDoorsteps } from '../../experiments/aomori-3d/interior/doorsteps';
import { resolveMapEntry } from '../../src/scenes/overworld/mapEntry';

const plan = townDoorsteps('yamagata', yamagata);
const ground = yamagata.layers.find((layer) => layer.name === 'background')!.data!;
const decor = yamagata.layers.find((layer) => layer.name === 'decor')!.data!;
const objects = yamagata.layers.find((layer) => layer.name === 'objects')!.objects!;

it('山形の東西4本と南北の石畳は、住人や飾りに遮られず3列とも端から端まで歩ける', () => {
  const checkStreet = (x: number, z: number) => {
    const i = z * yamagata.width + x;
    expect([5, 15], `pavement at ${x},${z}`).toContain(ground[i]);
    expect(decor[i], `decor at ${x},${z}`).toBe(0);
    expect(plan.walkTown({ x, z }), `walk at ${x},${z}`).toBe(true);
  };
  for (const first of [8, 19, 30, 36]) {
    for (let z = first; z < first + 3; z++) for (let x = 2; x < yamagata.width - 2; x++) checkStreet(x, z);
  }
  for (let z = 18; z < yamagata.height; z++) for (const x of [25, 26, 27]) checkStreet(x, z);
});

it('くだもの屋の前の果樹を左手に移し、南からまっすぐ歩ける', () => {
  for (let z = 24; z >= 19; z--) expect(plan.walkTown({ x: 13, z }), `z=${z}`).toBe(true);
  expect(decor[22 * yamagata.width + 11]).toBe(31);
});

it('果樹と湯けむりの数、五重塔の上下5段を道の外に保つ', () => {
  expect(decor.filter((tile) => tile === 31)).toHaveLength(13);
  expect(decor.filter((tile) => tile === 75)).toHaveLength(8);
  expect(decor.filter((tile) => tile === 96)).toHaveLength(6);
  for (let i = 0; i < 10; i++)
    expect(decor[(11 + Math.floor(i / 2)) * yamagata.width + 25 + (i % 2)]).toBe(137 + i);
});

it('4店舗の店主と14軒の民家の位置を保ち、各戸口から南へ通りに出られる', () => {
  const shops = plan.homes.filter((h) => h.role !== 'home');
  expect(shops.map(({ role, approach }) => [role, approach.x, approach.z])).toEqual([
    ['inn', 6, 19],
    ['shop', 13, 19],
    ['smith', 37, 19],
    ['barber', 44, 19],
  ]);
  expect(plan.homes.filter((h) => h.role === 'home').map((h) => [h.x, h.z])).toEqual([
    ...[6, 13, 20, 30, 37, 44].map((x) => [x, 7]),
    ...[6, 13, 37, 44].map((x) => [x, 29]),
    ...[6, 13, 37, 44].map((x) => [x, 35]),
  ]);
  for (const home of plan.homes) {
    expect(plan.walkTown(home)).toBe(false);
    expect(home.approach).toEqual({ x: home.x, z: home.z + (home.keeper ? 2 : 1) });
    for (let dz = 0; dz < 3; dz++)
      expect(plan.walkTown({ x: home.x, z: home.approach.z + dz }), home.id).toBe(true);
  }
});

it('山形の案内役は4人目のままで、町人の散歩範囲に各戸口が入らない', () => {
  const villagers = plan.townPeople.filter((p) => p.role === 'talk');
  expect(villagers.map((p) => p.name)).toEqual([
    'npc_talk_1',
    'npc_talk_2',
    'npc_talk_3',
    'npc-yamagata-haru',
  ]);
  for (const { x, z } of villagers)
    for (const { approach } of plan.homes)
      expect(Math.max(Math.abs(approach.x - x), Math.abs(approach.z - z))).toBeGreaterThan(2);
});

it('南口3列の手前なら旧セーブ位置を保ち、障害物・住人・出口に重なったら南口へ戻る', () => {
  const key = 'yamagata-town';
  const enter = (x: number, y: number) =>
    resolveMapEntry({
      map: { ...yamagata, key, objects, isWalkable: (x, z) => plan.walkTown({ x, z }) },
      request: { targetMap: key, reason: 'script' },
      saved: { mapKey: key, x, y },
    });
  for (const x of [25, 26, 27]) {
    expect(plan.nearField({ x, z: 37 })).toBe(false);
    expect(plan.nearField({ x, z: 39 })).toBe(true);
    expect(enter(x, 38)).toMatchObject({ x, y: 38, source: 'saved-position' });
    expect(enter(x, 39)).toMatchObject({ x: 25, y: 35, source: 'default-spawn' });
  }
  for (const [x, y] of [
    [11, 22],
    [28, 27],
    [18, 26],
    [32, 26],
  ] as const)
    expect(enter(x, y)).toMatchObject({ x: 25, y: 35, source: 'default-spawn' });
});
