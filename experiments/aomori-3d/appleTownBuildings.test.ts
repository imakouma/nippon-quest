import { Box3, Raycaster, Vector3 } from 'three';
import { expect, test } from 'vitest';
import town from '../../maps/aomori-town.json';
import { TOWN_ROOFS } from '../../src/rendering/overworld/townView';
import { appleTownHouse } from './appleTownBuildings';
import { homes, services, type House } from './interior/plan';

const background = town.layers.find((l) => l.name === 'background')!.data!;
const collision = town.layers.find((l) => l.name === 'collision')!.data!;
const buildingTiles = new Set<number>([...TOWN_ROOFS, 19, 20, 21]);
const models = homes.map((house) => ({ house, model: appleTownHouse(house, background, town.width) }));

test('青森の全18戸は通行止めの屋根・壁のマスに収まり、元の扉と戸口が重なる', () => {
  expect(models).toHaveLength(18);
  for (const { house, model } of models) {
    const bounds = new Box3().setFromObject(model);
    const door = model.getObjectByName('door')!.getWorldPosition(new Vector3());
    expect(door.x, house.id).toBeCloseTo(house.x, 6);
    expect(Math.round(door.z), house.id).toBe(house.z);
    for (let z = Math.floor(bounds.min.z + 0.5); z <= Math.floor(bounds.max.z + 0.5); z++) {
      for (let x = Math.floor(bounds.min.x + 0.5); x <= Math.floor(bounds.max.x + 0.5); x++) {
        const i = z * town.width + x;
        expect(buildingTiles.has(background[i]!), house.id + ' ' + x + ',' + z).toBe(true);
        expect(collision[i], house.id).not.toBe(0);
      }
    }
  }
});

// Sample the upper outline, ignoring roof colour, the door position and the size of the original lot.
function roofProfile(house: House) {
  const model = appleTownHouse(house, background, town.width);
  model.position.set(0, 0, 0);
  model.scale.set(1, 1, 1);
  model.updateMatrixWorld();
  const ray = new Raycaster();
  ray.ray.direction.set(0, -1, 0);
  const heights: number[] = [];
  for (const z of [-1.4, -0.6, 0, 0.7, 1.55]) {
    for (const x of [-2.1, -1.3, -0.4, 0, 0.4, 1.3, 2.1]) {
      ray.ray.origin.set(x, 6, z);
      heights.push(Math.round(ray.intersectObject(model)[0]!.point.y * 10));
    }
  }
  return heights.join(',');
}

test('7施設と4種の民家は色に頼らず屋根の輪郭で見分けられる', () => {
  const representatives = [
    ...services.map((role) => homes.find((h) => h.role === role)!),
    ...[0, 1, 2, 3].map((family) => homes.find((h) => h.role === 'home' && h.family === family)!),
  ];
  expect(new Set(representatives.map(roofProfile)).size).toBe(representatives.length);
});
