import { Box3, InstancedMesh, Matrix4 } from 'three';
import { expect, test } from 'vitest';
import { ROAD_TILE, STAIRS_TILE } from '../../src/core/world/ground';
import { CITY_ROAD_TILES } from '../../src/shared/cityRoadTiles';
import { walkTowns } from '../../src/shared/walkTowns';
import { createField } from './fieldModel';
import { regionIds } from './regions';
import { Scenery, buildVegetation } from './scenery';
import { buildLandmarks } from './landmarks';
import { buildBuildings } from './buildings';
import { northernTownScenery } from './northernTownScenery';
import { addTownLandscape } from './appleTownScenery';
import { townMaps } from './interior/towns';

function overlaps(
  group: ReturnType<Scenery['finish']>,
  w: number,
  bg: readonly number[],
  roads: readonly number[],
) {
  const hits = new Set<number>(),
    box = new Box3(),
    m = new Matrix4();
  for (const mesh of group.children) {
    if (!(mesh instanceof InstancedMesh)) continue;
    mesh.geometry.computeBoundingBox();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m);
      box.copy(mesh.geometry.boundingBox!).applyMatrix4(m);
      for (let z = Math.floor(box.min.z + 0.501); z < box.max.z + 0.499; z++)
        for (let x = Math.floor(box.min.x + 0.501); x < box.max.x + 0.499; x++) {
          const index = z * w + x;
          if (x >= 0 && x < w && roads.includes(bg[index]!)) hits.add(index);
        }
    }
  }
  return [...hits].map((i) => [i % w, Math.floor(i / w)]);
}
test.each(regionIds)('%s の木と岩は道路と階段に張り出さない', (id) => {
  const f = createField(id),
    ground = new Scenery();
  const { occupied, bounds } = buildLandmarks(ground, new Scenery(), f);
  const buildings = buildBuildings(ground, f, bounds);
  const plants = buildVegetation(occupied, [...bounds, ...buildings], f);
  const hits = overlaps(plants, f.fieldWidth, f.background, [ROAD_TILE, STAIRS_TILE]);
  expect(hits.length, id + ' ' + hits.length + ' ' + JSON.stringify(hits.slice(0, 4))).toBe(0);
});
test.each(walkTowns)('%s の車道と横断歩道に障害物がない', (id) => {
  const m = townMaps[id];
  const layer = (name: string) => m.layers.find((l) => l.name === name)!.data!;
  const decor = layer('decor'),
    collision = layer('collision');
  const roads = [164, 165, ...Object.values(CITY_ROAD_TILES)];
  const blocked = layer('background').flatMap((tile, i) =>
    roads.includes(tile) && (decor[i] || collision[i]) ? [i] : [],
  );
  expect(blocked).toEqual([]);
  const plants = new Scenery();
  if (id === 'aomori') addTownLandscape(new Scenery(), plants);
  else northernTownScenery(new Scenery(), id, new Scenery(), plants);
  expect(overlaps(plants.finish(), m.width, layer('background'), [5, 15, ...roads])).toEqual([]);
});
