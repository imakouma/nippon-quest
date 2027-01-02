import { Raycaster, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { walkTowns } from '../../src/shared/walkTowns';
import { townPlan } from './interior/plan';
import { townMaps } from './interior/towns';
import { northernBuildings } from './northernTown';
import type { NorthTown } from './northernTownGround';
import { Scenery } from './scenery';
import { townShopfront } from './townShopfronts';

const regional = ['aomori', 'iwate', 'akita', 'miyagi', 'yamagata', 'fukushima'];
const towns = walkTowns.filter((id): id is NorthTown => !regional.includes(id));

test.each(['hokkaido', 'fukui'] as const)('%s の扉の中心は原図の3列目にあり、民家は差し替えない', (id) => {
  const town = townMaps[id];
  const bg = town.layers.find((layer) => layer.name === 'background')!.data!;
  for (const house of townPlan(id).homes) {
    const { x, z } = house;
    let back = z;
    if (id === 'hokkaido') while (back > 0 && bg[back * town.width + x] !== 217) back--;
    const model = townShopfront(house, id === 'hokkaido' ? z - back + 1 : undefined, 0x394459);
    if (house.role === 'home') {
      expect(model).toBeUndefined();
      continue;
    }
    const door = model!.getObjectByName('door')!.getWorldPosition(new Vector3());
    expect(door.x, house.role).toBeCloseTo(x);
    expect(Math.round(door.z), house.role).toBe(z);
  }
});

test.each(towns)('%s の実描画で看板と色を除いても4店舗の屋根の輪郭が異なり、道路に張り出さない', (id) => {
  const town = townMaps[id];
  const collision = town.layers.find((layer) => layer.name === 'collision')!.data!;
  const world = new Scenery();
  const bounds = northernBuildings(world, id);
  const buildings = world.finish();
  buildings.updateMatrixWorld();
  const ray = new Raycaster();
  ray.ray.direction.set(0, -1, 0);
  const profiles = new Set<string>();
  for (const [index, house] of townPlan(id).homes.entries()) {
    if (house.role === 'home') continue;
    const { min, max } = bounds[index]!;
    for (let z = Math.round(min.z); z <= Math.round(max.z); z++)
      for (let x = Math.round(min.x); x <= Math.round(max.x); x++)
        expect(collision[z * town.width + x], house.role + ' ' + x + ',' + z).toBeGreaterThan(0);
    // Sample behind the front wall so that shop signs and merchandise cannot affect the profile.
    const heights: number[] = [];
    for (const x of [-1, 0, 1]) {
      for (const z of [-1.6, -0.8, -0.4]) {
        ray.ray.origin.set(house.x + x, 8, house.z + z);
        heights.push(Math.round(ray.intersectObject(buildings)[0]!.point.y * 10));
      }
    }
    profiles.add(heights.join(','));
  }
  expect(profiles.size).toBe(4);
});
