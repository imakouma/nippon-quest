import { BoxGeometry, MeshLambertMaterial, Vector3 } from 'three';
import { Scenery } from './scenery';
import { expect, it } from 'vitest';
import { walkTowns } from '../../src/shared/walkTowns';
import { townMaps } from './interior/towns';
import { townRoadMask, townStreetView } from './townRoadMask';

it('札幌の工房・とこやの前は手前の屋根よりも3列の道路を優先する', () => {
  const mask = townRoadMask('hokkaido');
  const at = (x: number, z: number) => mask.data[z * mask.width + x];
  for (const [x, z] of [
    [30, 30],
    [39, 18],
  ] as const) {
    expect([at(x, z), at(x, z + 1), at(x, z + 2)]).toEqual([1, 1, 1]);
    expect(at(x, z - 2)).toBe(0);
    expect(at(x, z + 3)).toBe(0);
  }
  expect(mask.data.filter(Boolean)).toHaveLength(924);
});

it('全国の道路と横断歩道を原図に合わせて保護し、建物・敷地は残す', () => {
  for (const id of walkTowns) {
    const map = townMaps[id];
    const mask = townRoadMask(id);
    expect([mask.width, mask.height]).toEqual([map.width, map.height]);
    const bg = map.layers.find((l) => l.name === 'background')!.data!;
    const mismatch = bg.findIndex(
      (tile, i) => [5, 15, 164, 165, 302, 303, 304].includes(tile) !== Boolean(mask.data[i]),
    );
    expect(mismatch, id).toBe(-1);
  }
});

it('札幌で道の手前にある建物は屋根と壁を一緒に収め、反対側からは元の形が見える', () => {
  const material = new MeshLambertMaterial();
  const view = townStreetView('hokkaido', material);
  const model = new Scenery();
  model.put(new BoxGeometry(), 0xffffff, 30, 1.5, 33.5, 2, 3, 2);
  const bounds = model.bounds();
  view.add(model, bounds);
  const house = view.root.children[0]!;
  const target = new Vector3(30, 1.15, 31);
  for (const z of [30, 31, 32]) {
    target.z = z;
    view.update(target, 0);
    house.updateMatrix();
    const actual = bounds.clone().applyMatrix4(house.matrix);
    expect(actual.max.z).toBeCloseTo(bounds.max.z);
    expect(actual.max.y).toBeGreaterThan(1);
    expect(actual.min.z - actual.max.y).toBeGreaterThanOrEqual(32.5 - 1e-6);
  }
  view.update(target, Math.PI);
  expect(house.scale.toArray()).toEqual([1, 1, 1]);
  expect(house.position.length()).toBeCloseTo(0);
  expect(material.transparent).toBe(false);
  expect(material.opacity).toBe(1);
  expect(model.bounds()).toEqual(bounds);
  material.dispose();
});
