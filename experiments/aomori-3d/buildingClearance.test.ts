import { Box3, InstancedMesh, Matrix4 } from 'three';
import { expect, test, vi } from 'vitest';
import { regionIds } from './regions';
import { createField } from './fieldModel';
import { buildLandmarks } from './landmarks';
import { buildBuildings } from './buildings';
import { Scenery, buildVegetation } from './scenery';
import { walkTowns } from '../../src/shared/walkTowns';
import { northernTownScenery } from './northernTownScenery';
import { northernBuildings } from './northernTown';
import { buildAppleTown } from './appleTown';
vi.mock('./appleTownGround', async (orig) => ({
  ...(await orig<typeof import('./appleTownGround')>()),
  buildTownGround: () => ({}),
}));

function checkBuildings(boxes: Box3[]) {
  expect(boxes.length).toBeGreaterThan(0);
  for (const [i, a] of boxes.entries())
    for (const b of boxes.slice(0, i)) {
      if (a.clone().expandByScalar(-0.001).intersectsBox(b)) throw Error(JSON.stringify([a, b]));
    }
}
function checkPlants(plants: ReturnType<Scenery['finish']>, boxes: Box3[]) {
  const matrix = new Matrix4(),
    box = new Box3();
  for (const mesh of plants.children)
    if (mesh instanceof InstancedMesh) {
      mesh.geometry.computeBoundingBox();
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        box.copy(mesh.geometry.boundingBox!).applyMatrix4(matrix);
        if (boxes.some((b) => b.intersectsBox(box))) throw Error(JSON.stringify(box));
      }
    }
}
test.each(regionIds)('%s の名所・建物・入口と木や岩は重ならない', (id) => {
  const f = createField(id),
    s = new Scenery();
  const { occupied, bounds } = buildLandmarks(s, new Scenery(), f);
  const objects = f.objects.filter(
    (o) =>
      o.type === 'structure' ||
      o.type === 'transition' ||
      (o.type === 'interPrefectureLink' &&
        o.properties?.some((p) => p.name === 'travelMode' && p.value === 'rail')),
  );
  const buildings = buildBuildings(new Scenery(), { ...f, objects }, bounds);
  checkBuildings([...bounds, ...buildings]);
  const obstacles = [...bounds, ...buildBuildings(s, f, bounds)];
  checkPlants(buildVegetation(occupied, obstacles, f), obstacles);
});
test.each(walkTowns)('%s の町で各棟と樹木が重ならない', (id) => {
  const world = new Scenery(),
    plants = new Scenery(),
    fixtures = new Scenery();
  const boxes = id === 'aomori' ? [] : northernBuildings(world, id);
  if (id === 'aomori') buildAppleTown(world, fixtures, plants, boxes);
  else northernTownScenery(world, id, fixtures, plants, boxes);
  checkBuildings(boxes);
  checkPlants(plants.finish(), boxes);
});
