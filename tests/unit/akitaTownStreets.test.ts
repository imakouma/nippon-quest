import { expect, it } from 'vitest';
import akita from '../../maps/akita-town.json';
import { townDoorsteps } from '../../experiments/aomori-3d/interior/doorsteps';
import { resolveMapEntry } from '../../src/scenes/overworld/mapEntry';

const plan = townDoorsteps('akita', akita);
const ground = akita.layers.find((layer) => layer.name === 'background')!.data!;
const decor = akita.layers.find((layer) => layer.name === 'decor')!.data!;
const collision = akita.layers.find((layer) => layer.name === 'collision')!.data!;
const objects = akita.layers.find((layer) => layer.name === 'objects')!.objects!;

it('秋田の東西4本と南北の石畳は、住人や飾りに遮られず3列とも端から端まで歩ける', () => {
  const checkStreet = (x: number, z: number) => {
    const i = z * akita.width + x;
    expect([5, 15], `pavement at ${x},${z}`).toContain(ground[i]);
    expect(decor[i], `decor at ${x},${z}`).toBe(0);
    expect(plan.walkTown({ x, z }), `walk at ${x},${z}`).toBe(true);
  };
  for (const first of [8, 19, 30, 36]) {
    for (let z = first; z < first + 3; z++) for (let x = 2; x < akita.width - 2; x++) checkStreet(x, z);
  }
  for (let z = 18; z < akita.height; z++) for (const x of [25, 26, 27]) checkStreet(x, z);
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

it('見聞帳の案内役と町人の保存キーを保ち、散歩中も入口が塞がらない', () => {
  const villagers = plan.townPeople.filter((npc) => npc.role === 'talk');
  expect(villagers.map((npc) => npc.name)).toEqual([
    'npc_talk_1',
    'npc_talk_2',
    'npc_talk_3',
    'npc-akita-haru',
  ]);
  for (const npc of villagers)
    for (const { approach } of plan.homes)
      expect(Math.max(Math.abs(approach.x - npc.x), Math.abs(approach.z - npc.z))).toBeGreaterThan(2);
});

it('南口は3列とも使え、旧出口で保存した位置へ復帰し、出口上や新しい街灯からは入口に戻る', () => {
  const key = 'akita-town';
  const enter = (x: number, y: number) =>
    resolveMapEntry({
      map: { ...akita, key, objects, isWalkable: (x, z) => plan.walkTown({ x, z }) },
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
    [28, 27],
    [18, 26],
    [32, 26],
  ] as const)
    expect(enter(x, y)).toMatchObject({ x: 25, y: 35, source: 'default-spawn' });
});

it('過去のセーブから復帰した際に孤立するマスがなく、9人全員に近づける', () => {
  const neighbors = (x: number, z: number) => [
    { x: x + 1, z },
    { x: x - 1, z },
    { x, z: z + 1 },
    { x, z: z - 1 },
  ];
  const index = ({ x, z }: { x: number; z: number }) => z * akita.width + x;
  const queue = [plan.townStart];
  const reachable = new Set([index(plan.townStart)]);
  for (const point of queue)
    for (const next of neighbors(point.x, point.z)) {
      if (!plan.walkTown(next) || reachable.has(index(next))) continue;
      reachable.add(index(next));
      queue.push(next);
    }
  expect(plan.townPeople).toHaveLength(9);
  for (const npc of plan.townPeople)
    expect(
      neighbors(npc.x, npc.z).some((next) => reachable.has(index(next))),
      npc.name,
    ).toBe(true);
  expect(reachable.size + plan.townPeople.length).toBe(collision.filter((tile) => tile === 0).length);
});
