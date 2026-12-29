import { expect, it } from 'vitest';
import sendai from '../../maps/miyagi-town.json';
import { townDoorsteps } from '../../experiments/aomori-3d/interior/doorsteps';
import { CITY_ROAD_TILES } from '../../src/shared/cityRoadTiles';
import { resolveMapEntry } from '../../src/scenes/overworld/mapEntry';

const plan = townDoorsteps('miyagi', sendai);
const ground = sendai.layers.find((layer) => layer.name === 'background')!.data!;
const decor = sendai.layers.find((layer) => layer.name === 'decor')!.data!;
const roads = [...Object.values(CITY_ROAD_TILES), 164, 165];

it('仙台の東西4本と南北5本の車道は交差点から南の出口まで3列すべてを歩ける', () => {
  const checkRoad = (x: number, z: number) => {
    const index = z * sendai.width + x;
    expect(roads, `road at ${x},${z}`).toContain(ground[index]);
    expect(decor[index], `decor at ${x},${z}`).toBe(0);
    expect(plan.walkTown({ x, z }), `walk at ${x},${z}`).toBe(true);
  };
  for (const y of [8, 18, 30, 36]) {
    for (let x = 2; x < sendai.width - 2; x++) for (let z = y; z < y + 3; z++) checkRoad(x, z);
  }
  for (const left of [6, 16, 25, 34, 44]) {
    for (let z = 4; z < (left === 25 ? sendai.height : sendai.height - 1); z++) {
      for (let x = left; x < left + 3; x++) checkRoad(x, z);
    }
  }
  for (const x of [25, 26, 27]) {
    expect(plan.nearField({ x, z: 37 })).toBe(false);
    expect(plan.nearField({ x, z: 39 })).toBe(true);
  }
});

it('横断歩道は車道の3列すべてに同じ向きの白線がある', () => {
  for (const x of [6, 16, 25, 34, 44]) {
    for (const z of [8, 18, 30, 36]) {
      for (let lane = 0; lane < 3; lane++) {
        expect(ground[(z + lane) * sendai.width + x - 2]).toBe(164);
        if (z < 36) expect(ground[(z + 3) * sendai.width + x + lane]).toBe(165);
      }
    }
  }
});

it('縦横の中央線は交差点の間と南出口で3列の真ん中に来る', () => {
  for (const y of [8, 18, 30, 36])
    expect([0, 1, 2].map((lane) => ground[(y + lane) * sendai.width + 11])).toEqual([
      CITY_ROAD_TILES.road,
      CITY_ROAD_TILES.lineH,
      CITY_ROAD_TILES.road,
    ]);
  for (const x of [6, 16, 25, 34, 44])
    expect(ground.slice(24 * sendai.width + x, 24 * sendai.width + x + 3)).toEqual([
      CITY_ROAD_TILES.road,
      CITY_ROAD_TILES.lineV,
      CITY_ROAD_TILES.road,
    ]);
  expect(ground[39 * sendai.width + 26]).toBe(CITY_ROAD_TILES.lineV);
});

it('仙台の4店と民家4軒は戸口から南側の車道へ出られる', () => {
  expect(plan.homes.map((home) => home.role).sort()).toEqual([
    'barber',
    'home',
    'home',
    'home',
    'home',
    'inn',
    'shop',
    'smith',
  ]);
  for (const home of plan.homes) {
    const z = home.z + (home.role === 'home' ? 1 : 2);
    expect(home.approach).toEqual({ x: home.x, z });
    expect(plan.walkTown(home.approach)).toBe(true);
    expect(plan.walkTown({ x: home.x, z: z + 1 })).toBe(true);
  }
});

it('以前からいる4人の町人は散歩の範囲内で玄関を塞がない', () => {
  const villagers = plan.townPeople.filter((p) => p.role === 'talk');
  expect(villagers.map((p) => p.name)).toEqual([
    'npc-miyagi-talk',
    'npc_talk_2',
    'npc_talk_3',
    'npc-miyagi-haru',
  ]);
  for (const villager of villagers)
    for (const home of plan.homes)
      expect(
        Math.max(Math.abs(villager.x - home.approach.x), Math.abs(villager.z - home.approach.z)),
      ).toBeGreaterThan(2);
});

it('旧床屋前・旧南口のセーブを再開し、城の移築位置で保存していたときは町の入口へ戻る', () => {
  const key = 'miyagi-town';
  const objects = sendai.layers.find((layer) => layer.name === 'objects')!.objects!;
  const collision = sendai.layers.find((layer) => layer.name === 'collision')!.data!;
  const enter = (x: number, y: number) =>
    resolveMapEntry({
      map: { ...sendai, key, objects, isWalkable: (tx, ty) => collision[ty * sendai.width + tx] === 0 },
      request: { targetMap: key, reason: 'script' },
      saved: { mapKey: key, x, y },
    });
  for (const [x, y] of [
    [39, 19],
    [25, 38],
    [26, 38],
  ] as const)
    expect(enter(x, y)).toMatchObject({ x, y, source: 'saved-position' });
  for (const [x, y] of [
    [31, 13],
    [27, 39],
  ] as const)
    expect(enter(x, y)).toMatchObject({ x: 25, y: 35, source: 'default-spawn' });
});

it('全9人へ道から歩いて話しかけられ、城前の掲示板係には南から近づける', () => {
  const directions = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const;
  const index = (x: number, z: number) => z * sendai.width + x;
  const reachable = new Set([index(plan.townStart.x, plan.townStart.z)]);
  const queue = [plan.townStart];
  for (const { x, z } of queue)
    for (const [dx, dz] of directions) {
      const next = { x: x + dx, z: z + dz };
      const tile = index(next.x, next.z);
      if (plan.walkTown(next) && !reachable.has(tile)) {
        reachable.add(tile);
        queue.push(next);
      }
    }
  expect(plan.townPeople).toHaveLength(9);
  for (const npc of plan.townPeople)
    expect(
      directions.some(([dx, dz]) => reachable.has(index(npc.x + dx, npc.z + dz))),
      npc.name,
    ).toBe(true);
  expect(reachable.has(index(31, 17))).toBe(true);
  expect(decor[index(32, 16)]).toBe(34);
});
