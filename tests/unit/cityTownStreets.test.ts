import { expect, it } from 'vitest';
import { townDoorsteps } from '../../experiments/aomori-3d/interior/doorsteps';
import { townMaps } from '../../experiments/aomori-3d/interior/towns';
import { TOWN_THEMES } from '../../scripts/data/towns';
import { CITY_ROAD_TILES } from '../../src/shared/cityRoadTiles';
import { walkTowns } from '../../src/shared/walkTowns';

const cities = walkTowns.filter((id) => TOWN_THEMES[id]?.style === 'city');
const roads = new Set<number>([...Object.values(CITY_ROAD_TILES), 164, 165]);

it.each(cities)('%s の東西4本と南北5本は駅前・横断歩道・南口まで3列歩ける', (id) => {
  const map = townMaps[id];
  const plan = townDoorsteps(id, map);
  const ground = map.layers.find((layer) => layer.name === 'background')!.data!;
  const decor = map.layers.find((layer) => layer.name === 'decor')!.data!;
  const blocked: string[] = [];
  const check = (x: number, z: number) => {
    const i = z * map.width + x;
    if (!roads.has(ground[i]!) || decor[i] || !plan.walkTown({ x, z })) blocked.push(x + ',' + z);
  };
  for (const y of [8, 18, 30, 36])
    for (let z = y; z < y + 3; z++) for (let x = 2; x < map.width - 2; x++) check(x, z);
  for (const left of [6, 16, 25, 34, 44])
    for (let x = left; x < left + 3; x++)
      for (let z = 4; z < (left === 25 ? map.height : map.height - 1); z++) check(x, z);
  expect(blocked.slice(0, 5)).toEqual([]);
  for (const x of [25, 26, 27]) {
    expect(plan.nearField({ x, z: 37 })).toBe(false);
    expect(plan.nearField({ x, z: 39 })).toBe(true);
  }
});

it.each(cities)('%s の案内役を残し、4店舗と民家の正面から通りに出られる', (id) => {
  const plan = townDoorsteps(id, townMaps[id]);
  expect(plan.townPeople.some((p) => p.name === 'npc-' + id + '-haru')).toBe(true);
  for (const home of plan.homes) {
    const z = home.z + (home.keeper ? 2 : 1);
    expect(home.approach).toEqual({ x: home.x, z });
    expect(plan.walkTown({ x: home.x, z: z + 1 })).toBe(true);
  }
});
