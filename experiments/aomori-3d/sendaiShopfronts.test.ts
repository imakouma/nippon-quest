import { Box3, Raycaster, Vector3 } from 'three';
import { expect, test } from 'vitest';
import town from '../../maps/miyagi-town.json';
import { sendaiShopfront } from './sendaiShopfronts';
import { townPlan } from './interior/plan';
import { northernBuildings } from './northernTown';
import { Scenery } from './scenery';

test('仙台の4店舗は町の実描画で屋根の輪郭を区別できる', () => {
  const world = new Scenery();
  northernBuildings(world, 'miyagi');
  const buildings = world.finish();
  buildings.updateMatrixWorld();
  const ray = new Raycaster();
  ray.ray.direction.set(0, -1, 0);
  const shops = townPlan('miyagi').homes.filter((house) => house.role !== 'home');
  expect(shops.map((house) => house.role).sort()).toEqual(['barber', 'inn', 'shop', 'smith']);
  const profiles = shops.map((house) => {
    const heights: number[] = [];
    for (const x of [-1.5, -0.5, 0.8]) {
      for (const z of [-1.6, -0.8, -0.1]) {
        ray.ray.origin.set(house.x + x, 8, house.z + z);
        heights.push(Math.round(ray.intersectObject(buildings)[0]!.point.y * 10));
      }
    }
    return heights.join(',');
  });
  expect(new Set(profiles).size).toBe(4);
});

test('仙台の店先は実扉に重なり、全ての部材が建物の占有面に収まる', () => {
  const bg = town.layers.find((layer) => layer.name === 'background')!.data!;
  const collision = town.layers.find((layer) => layer.name === 'collision')!.data!;
  for (const house of townPlan('miyagi').homes) {
    if (house.role === 'home') {
      expect(sendaiShopfront(house, 5)).toBeUndefined();
      continue;
    }
    let back = house.z;
    while (back > 0 && bg[back * town.width + house.x] !== 217) back--;
    expect(back).toBeGreaterThan(0);
    const model = sendaiShopfront(house, house.z - back + 1)!;
    const bounds = new Box3().setFromObject(model);
    const door = model.getObjectByName('door')!.getWorldPosition(new Vector3());
    expect(door.x, house.role).toBeCloseTo(house.x);
    expect(Math.round(door.z), house.role).toBe(house.z);
    expect(bounds.min.x).toBeGreaterThan(house.x - 2.5);
    expect(bounds.max.x).toBeLessThan(house.x + 1.5);
    expect(bounds.min.z).toBeGreaterThan(back - 0.5);
    expect(bounds.max.z).toBeLessThan(house.z + 0.5);
    for (let z = Math.round(bounds.min.z); z <= Math.round(bounds.max.z); z++) {
      for (let x = Math.round(bounds.min.x); x <= Math.round(bounds.max.x); x++) {
        expect(collision[z * town.width + x], house.role + ' ' + x + ',' + z).not.toBe(0);
      }
    }
  }
});
