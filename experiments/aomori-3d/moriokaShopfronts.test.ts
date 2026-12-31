import { Box3, Raycaster, Vector3 } from 'three';
import { expect, test } from 'vitest';
import town from '../../maps/iwate-town.json';
import { townPlan } from './interior/plan';
import { moriokaShopfront } from './moriokaShopfronts';
import { northernBuildings } from './northernTown';
import { Scenery } from './scenery';

const tiles = town.layers.find((l) => l.name === 'background')!.data!;
const collision = town.layers.find((l) => l.name === 'collision')!.data!;
const shops = townPlan('iwate').homes.filter((house) => house.role !== 'home');

test('盛岡の全4施設は原図の戸口に正面を向け、店先と屋根は道路へはみ出さない', () => {
  expect(shops.map((h) => h.role).sort()).toEqual(['barber', 'inn', 'shop', 'smith']);
  for (const house of shops) {
    const model = moriokaShopfront(house, tiles, town.width)!;
    const box = new Box3().setFromObject(model);
    const door = model.getObjectByName('door')!.getWorldPosition(new Vector3());
    expect(door.x, house.role).toBeCloseTo(house.x);
    expect(Math.round(door.z), house.role).toBe(house.z);
    for (let z = Math.floor(box.min.z + 0.5); z <= Math.floor(box.max.z + 0.5); z++)
      for (let x = Math.floor(box.min.x + 0.5); x <= Math.floor(box.max.x + 0.5); x++)
        expect(collision[z * town.width + x], house.role + ' ' + x + ',' + z).not.toBe(0);
  }
});

test('町の実描画でも屋根の輪郭で宿・そば屋・鉄器工房・床屋を見分けられる', () => {
  const world = new Scenery();
  northernBuildings(world, 'iwate');
  const buildings = world.finish();
  buildings.updateMatrixWorld();
  const ray = new Raycaster();
  ray.ray.direction.set(0, -1, 0);
  const profiles = shops.map((house) => {
    const model = moriokaShopfront(house, tiles, town.width)!;
    model.updateMatrixWorld();
    const heights: number[] = [];
    for (const x of [-1.5, 0, 1.55]) {
      for (const z of [-1.18, -0.58, 0, 1.17]) {
        ray.ray.origin.copy(model.localToWorld(new Vector3(x, 7, z)));
        const roof = ray.intersectObject(model)[0]!.point.y;
        expect(ray.intersectObject(buildings)[0]!.point.y, house.role).toBeCloseTo(roof, 3);
        heights.push(Math.round(roof * 10));
      }
    }
    return heights.join(',');
  });
  expect(new Set(profiles).size).toBe(4);
});
