import { Box3, InstancedMesh, Matrix4 } from 'three';
import { expect, test } from 'vitest';
import { fieldLots } from '../../scripts/terrain/fieldLots';
import { buildBuildings } from './buildings';
import { createField } from './fieldModel';
import { buildLandmarks } from './landmarks';
import { mapKey, regionIds } from './regions';
import { buildVegetation, Scenery } from './scenery';

test.each(regionIds)(
  '%s の敷地と木・岩が段差をまたがない',
  (id) => {
    const f = createField(id);
    const w = f.fieldWidth;
    const lots = fieldLots(mapKey(id));
    const uneven = lots.filter(
      ({ cells }) => new Set(cells.map((i) => f.height(i % w, Math.floor(i / w)))).size > 1,
    );
    const world = new Scenery();
    const { occupied, bounds } = buildLandmarks(world, new Scenery(), f);
    const buildings = buildBuildings(world, f, bounds);
    const plants = buildVegetation(occupied, [...bounds, ...buildings], f);
    const hits = new Set<number>();
    const box = new Box3(),
      matrix = new Matrix4();
    for (const mesh of plants.children) {
      if (!(mesh instanceof InstancedMesh)) continue;
      mesh.geometry.computeBoundingBox();
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        box.copy(mesh.geometry.boundingBox!).applyMatrix4(matrix);
        let base: number | undefined;
        for (let z = Math.floor(box.min.z + 0.501); z < box.max.z + 0.499; z++) {
          for (let x = Math.floor(box.min.x + 0.501); x < box.max.x + 0.499; x++) {
            if (x < 0 || z < 0 || x >= w || z >= f.fieldHeight) continue;
            const y = f.height(x, z);
            base ??= y;
            if (y !== base) hits.add(z * w + x);
          }
        }
      }
    }
    expect(uneven.map((l) => l.name)).toEqual([]);
    expect(hits.size, id + ' ' + [...hits].slice(0, 4)).toBe(0);
  },
  60000,
);
