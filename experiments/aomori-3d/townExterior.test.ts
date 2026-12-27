import { Box3, InstancedMesh, Matrix4, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { townMaps } from './interior/towns';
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
    if (d || tile === 95 || tile === 112 || tile === 183) expect(levels[i], tag).toBeGreaterThan(0.06);
  }
  const centre = new Box3().setFromCenterAndSize(new Vector3(25.5, 0.5, 13), new Vector3(1.9, 0.9, 2.9));
  expect(world.intersects([centre]) || fixtures.intersects([centre])).toBe(true);
});
