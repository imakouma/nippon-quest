import { Color, Matrix4, InstancedMesh, Box3 } from 'three';
import { expect, test, vi } from 'vitest';
import { RIDGE_TILE, PREFECTURE_BORDER_TILE } from '../../src/core/world/ground';
import { createField } from './fieldModel';
import { regionIds } from './regions';
import * as source from './field';
import { buildVegetation, Scenery } from './scenery';
import { buildLandmarks } from './landmarks';
import { buildBuildings } from './buildings';

// The game loads one field per page. Switch only this test module's field bindings.
vi.mock('./field', async () => {
  const { createField } = await import('./fieldModel');
  const field = createField('aomori');
  return { field, ...field, regionId: field.id };
});

test.each(regionIds)('%s の岩壁と県境の石壁は門や建物の横でも欠けず、重ならない', (id) => {
  const field = createField(id);
  Object.assign(source, { field, ...field, regionId: id });
  const scene = new Scenery();
  const { occupied, bounds } = buildLandmarks(scene, new Scenery());
  const obstacles = [...bounds, ...buildBuildings(scene, field, bounds)];
  const walls = new Set<number>();
  const { fieldWidth: w, background } = field;
  background.forEach((tile, i) => {
    if (tile === RIDGE_TILE || tile === PREFECTURE_BORDER_TILE) walls.add(i);
  });
  const matrix = new Matrix4(),
    color = new Color(),
    box = new Box3();
  for (const mesh of buildVegetation(occupied, obstacles).children) {
    if (!(mesh instanceof InstancedMesh)) continue;
    mesh.geometry.computeBoundingBox();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getColorAt(i, color);
      // Identify the foundation of each rock cluster or stone wall in the final batches.
      const base = color.getHex();
      if (base !== 0x687053 && base !== 0x6b6660) continue;
      mesh.getMatrixAt(i, matrix);
      const x = Math.round(matrix.elements[12]),
        z = Math.round(matrix.elements[14]);
      box.copy(mesh.geometry.boundingBox!).applyMatrix4(matrix);
      expect(
        obstacles.some((b) => b.intersectsBox(box)),
        id + ' ' + x + ',' + z,
      ).toBe(false);
      walls.delete(z * w + x);
    }
  }
  expect([...walls].map((i) => [i % w, Math.floor(i / w)])).toEqual([]);
});
