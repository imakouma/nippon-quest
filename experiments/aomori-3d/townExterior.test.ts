import { Box3, InstancedMesh, Matrix4, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { townPlan } from './interior/plan';
import { townMaps } from './interior/towns';
import { MORIOKA_TORII_FIRST_TILE } from '../../src/shared/moriokaToriiTiles';
import { walkTowns } from '../../src/shared/walkTowns';
import { Scenery } from './scenery';
import { northernBuildings } from './northernTown';
import { northernTownScenery } from './northernTownScenery';
import { hasPort, isCity, type NorthTown } from './northernTownGround';

const towns = walkTowns.filter((id): id is NorthTown => id !== 'aomori');
test('専用の青森と合わせて47都道府県の町に対応する', () => {
  expect(towns).toHaveLength(46);
  expect(towns.filter(isCity)).toHaveLength(10);
});
test.each(towns)('%s の全戸と広場、街路、農地に原図の立体がある', (id) => {
  const m = townMaps[id];
  const bg = m.layers.find((l) => l.name === 'background')!.data!;
  const decor = m.layers.find((l) => l.name === 'decor')!.data!;
  const world = new Scenery(),
    fixtures = new Scenery();
  northernBuildings(world, id);
  northernTownScenery(world, id, fixtures);
  expect(isCity(id)).toBe(bg.filter((tile) => tile === 21).length === 8);
  expect(hasPort(id)).toBe(bg[0] === 3);
  // Project instanced geometry onto the original cells, leaving a small margin at seams.
  const levels = new Float32Array(bg.length);
  const part = new Box3(),
    matrix = new Matrix4();
  for (const group of [world.finish(), fixtures.finish()]) {
    for (const mesh of group.children) {
      if (!(mesh instanceof InstancedMesh)) throw Error('Invalid town model');
      mesh.geometry.computeBoundingBox();
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        part.copy(mesh.geometry.boundingBox!).applyMatrix4(matrix);
        const { min, max } = part;
        for (let z = Math.max(0, Math.ceil(min.z - 0.4)); z <= Math.min(m.height - 1, max.z + 0.4); z++)
          for (let x = Math.max(0, Math.ceil(min.x - 0.4)); x <= Math.min(m.width - 1, max.x + 0.4); x++) {
            const j = z * m.width + x;
            levels[j] = Math.max(levels[j]!, max.y);
          }
      }
    }
  }
  for (const [i, tile] of bg.entries()) {
    const d = decor[i]!;
    const tag = [id, i % m.width, Math.floor(i / m.width), tile, d].join('/');
    if (tile === 21 || (tile >= 184 && tile <= 207)) expect(levels[i], tag).toBeGreaterThan(1.5);
    // The top half of the torii sprite projects above the actual row of its posts.
    if (d >= MORIOKA_TORII_FIRST_TILE && d < MORIOKA_TORII_FIRST_TILE + 5)
      expect(levels[i + m.width], tag).toBeGreaterThan(2);
    else if (d || tile === 95 || tile === 112 || tile === 183) expect(levels[i], tag).toBeGreaterThan(0.06);
  }
  const centre = new Box3().setFromCenterAndSize(
    id === 'miyagi' ? new Vector3(30.5, 0.5, 14) : new Vector3(25.5, 0.5, 13),
    new Vector3(1.9, 0.9, 2.9),
  );
  expect(world.intersects([centre]) || fixtures.intersects([centre])).toBe(true);
  if (id === 'miyagi') {
    // The old castle stood across all three lanes of the road through the square.
    const avenue = new Box3(new Vector3(24.65, 0.05, 10.6), new Vector3(27.35, 1.6, 16.4));
    expect(world.intersects([avenue]) || fixtures.intersects([avenue])).toBe(false);
  }
});

test('盛岡の鳥居は柱にだけ足元の立体があり、3列ともくぐり抜けられる', () => {
  const world = new Scenery();
  northernTownScenery(world, 'iwate', new Scenery());
  const { walkTown, nearField, townStart, homes } = townPlan('iwate');
  const probe = (x: number, z: number, y: number, height: number) =>
    new Box3().setFromCenterAndSize(new Vector3(x, y, z), new Vector3(0.55, height, 0.55));
  for (const x of [24, 28]) {
    expect(world.intersects([probe(x, 15, 0.7, 1.3)])).toBe(true);
    expect(walkTown({ x, z: 15 })).toBe(false);
  }
  for (const x of [25, 26, 27]) {
    expect(world.intersects([probe(x, 15, 2.5, 0.5)])).toBe(true);
    for (const z of [14, 15, 16]) {
      expect(walkTown({ x, z })).toBe(true);
      expect(world.intersects([probe(x, z, 0.85, 1.6)])).toBe(false);
    }
    expect(nearField({ x, z: 37 })).toBe(false);
    expect(nearField({ x, z: 39 })).toBe(true);
  }
  expect(townStart).toEqual({ x: 25, z: 35 });
  expect(nearField(townStart)).toBe(false);
  expect(homes).toHaveLength(18);
});
