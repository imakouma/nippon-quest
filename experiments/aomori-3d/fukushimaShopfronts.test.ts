import { Raycaster, Vector3 } from 'three';
import { expect, test } from 'vitest';
import townMap from '../../maps/fukushima-town.json';
import { fukushimaShopfront } from './fukushimaShopfronts';
import { townPlan } from './interior/plan';
import { northernBuildings } from './northernTown';
import { Scenery } from './scenery';

const shops = townPlan('fukushima').homes.filter((house) => house.role !== 'home');

test('福島市の4店舗は看板や配色に頼らず、屋根の輪郭で区別できる', () => {
  expect(shops.map((house) => house.role)).toEqual(['inn', 'shop', 'smith', 'barber']);
  const scene = new Scenery();
  northernBuildings(scene, 'fukushima');
  const town = scene.finish();
  town.updateMatrixWorld();
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
  const profiles = shops.map(({ x, z }) => {
    const heights = [];
    for (const dx of [-1.5, 0.5, 2.5]) {
      for (const dz of [-3.5, -2, -0.5]) {
        ray.ray.origin.set(x + dx, 8, z + dz);
        heights.push(Math.round(ray.intersectObject(town)[0]!.point.y * 10));
      }
    }
    return heights.join(',');
  });
  expect(new Set(profiles).size).toBe(4);
});

test('福島市の4軒は元の戸口に合い、屋根の飾りや陳列台は通行マスへはみ出さない', () => {
  const bounds = northernBuildings(new Scenery(), 'fukushima');
  const collision = townMap.layers.find((layer) => layer.name === 'collision')!.data!;
  for (const shop of shops) {
    const model = fukushimaShopfront(shop)!;
    const door = model.getObjectByName('door')!.getWorldPosition(new Vector3());
    expect(door.x, shop.role).toBeCloseTo(shop.x);
    expect(Math.round(door.z), shop.role).toBe(shop.z);
    const lot = bounds.find((box) => box.containsPoint(door))!;
    for (let z = Math.round(lot.min.z); z <= Math.round(lot.max.z); z++) {
      for (let x = Math.round(lot.min.x); x <= Math.round(lot.max.x); x++) {
        expect(collision[z * townMap.width + x], shop.role + ' ' + x + ',' + z).not.toBe(0);
      }
    }
  }
});
