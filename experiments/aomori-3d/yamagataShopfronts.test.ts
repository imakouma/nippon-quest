import { Raycaster, Vector3 } from 'three';
import { expect, test } from 'vitest';
import townMap from '../../maps/yamagata-town.json';
import { townPlan } from './interior/plan';
import { northernBuildings } from './northernTown';
import { Scenery } from './scenery';
import { yamagataShopfront } from './yamagataShopfronts';

const shops = townPlan('yamagata').homes.filter((house) => house.role !== 'home');

test('山形の宿・くだもの屋・将棋駒工房・床屋は看板を除いた屋根の形でも見分けられる', () => {
  expect(shops.map((house) => house.role).sort()).toEqual(['barber', 'inn', 'shop', 'smith']);
  const scene = new Scenery();
  northernBuildings(scene, 'yamagata');
  const town = scene.finish();
  town.updateMatrixWorld();
  const ray = new Raycaster();
  ray.ray.direction.set(0, -1, 0);
  const profiles = shops.map((house) => {
    const heights: number[] = [];
    for (const x of [-1.25, 0.5, 2.25]) {
      for (const z of [-3.5, -2, -0.5]) {
        ray.ray.origin.set(house.x + x, 8, house.z + z);
        heights.push(Math.round(ray.intersectObject(town)[0]!.point.y * 10));
      }
    }
    return heights.join(',');
  });
  expect(new Set(profiles).size).toBe(4);
});

test('山形の戸口は元の入口と一致し、看板・庇・商品も通行できるマスを塞がない', () => {
  const buildings = northernBuildings(new Scenery(), 'yamagata');
  const collision = townMap.layers.find((layer) => layer.name === 'collision')!.data!;
  for (const house of shops) {
    const model = yamagataShopfront(house)!;
    const door = model.getObjectByName('door')!.getWorldPosition(new Vector3());
    expect(door.x, house.role).toBeCloseTo(house.x);
    expect(Math.round(door.z), house.role).toBe(house.z);
    const bounds = buildings.find((box) => box.containsPoint(door))!;
    for (let z = Math.round(bounds.min.z); z <= Math.round(bounds.max.z); z++) {
      for (let x = Math.round(bounds.min.x); x <= Math.round(bounds.max.x); x++) {
        expect(collision[z * townMap.width + x], house.role + ' ' + x + ',' + z).not.toBe(0);
      }
    }
  }
});
