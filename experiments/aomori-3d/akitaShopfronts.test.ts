import { Raycaster, Vector3 } from 'three';
import { expect, test } from 'vitest';
import town from '../../maps/akita-town.json';
import { akitaShopfront } from './akitaShopfronts';
import { townPlan } from './interior/plan';
import { northernBuildings } from './northernTown';
import { Scenery } from './scenery';

const { homes } = townPlan('akita');

test('秋田の4店舗は看板を含まない屋根の断面でも見分けられる', () => {
  const shops = homes.filter((house) => house.role !== 'home');
  expect(shops.map((house) => house.role).sort()).toEqual(['barber', 'inn', 'shop', 'smith']);
  const scenery = new Scenery();
  northernBuildings(scenery, 'akita');
  const buildings = scenery.finish();
  buildings.updateMatrixWorld();
  const ray = new Raycaster();
  ray.ray.direction.set(0, -1, 0);
  const profiles = shops.map((house) => {
    const heights: number[] = [];
    for (const x of [-1.25, 0.5, 2.25]) {
      for (const z of [-3.5, -2, -0.5]) {
        ray.ray.origin.set(house.x + x, 8, house.z + z);
        heights.push(Math.round(ray.intersectObject(buildings)[0]!.point.y * 10));
      }
    }
    return heights.join(',');
  });
  expect(new Set(profiles).size).toBe(4);
});

test('秋田の戸口は元の扉位置と一致し、雪を含む店全体が道路や隣の空き地を塞がない', () => {
  const lots = northernBuildings(new Scenery(), 'akita');
  const collision = town.layers.find((layer) => layer.name === 'collision')!.data!;
  for (const house of homes) {
    const model = akitaShopfront(house);
    if (house.role === 'home') {
      expect(model).toBeUndefined();
      continue;
    }
    const door = model!.getObjectByName('door')!.getWorldPosition(new Vector3());
    expect(door.x, house.role).toBeCloseTo(house.x);
    expect(Math.round(door.z), house.role).toBe(house.z);
    const bounds = lots.find((box) => box.containsPoint(door))!;
    for (let z = Math.round(bounds.min.z); z <= Math.round(bounds.max.z); z++) {
      for (let x = Math.round(bounds.min.x); x <= Math.round(bounds.max.x); x++) {
        expect(collision[z * town.width + x], house.role + ' ' + x + ',' + z).not.toBe(0);
      }
    }
  }
});
