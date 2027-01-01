import { Box3 } from 'three';
import { buildBuildings } from '../../experiments/aomori-3d/buildings';
import { createField } from '../../experiments/aomori-3d/fieldModel';
import { placeLandmark } from '../../experiments/aomori-3d/landmarks';
import { mapKey, outdoorTarget, regionIds } from '../../experiments/aomori-3d/regions';
import { Scenery } from '../../experiments/aomori-3d/scenery';

// Measure final lots after the 3D renderer has fitted models around roads.
// Use flat input so regenerating terrain never depends on yesterday's heights.
export function fieldLots(key: string) {
  const id = regionIds.find((region) => mapKey(region) === key);
  if (!id) throw Error('Missing field: ' + key);
  const f = { ...createField(id), height: () => 0 };
  const landmarks: Box3[] = [];
  const lots: { name: string; cells: number[] }[] = [];
  function add(name: string, box: Box3, x: number, z: number) {
    const cells = new Set<number>();
    function include(col: number, row: number) {
      if (f.tileAt(col, row) !== 3) cells.add(row * f.fieldWidth + col);
    }
    include(x, z);
    for (let row = Math.floor(box.min.z + 0.501); row < box.max.z + 0.499; row++)
      for (let col = Math.floor(box.min.x + 0.501); col < box.max.x + 0.499; col++) include(col, row);
    lots.push({ name, cells: [...cells] });
  }
  for (const o of f.landmarks) {
    const placed = placeLandmark(o, f);
    if (!placed) continue;
    const box = new Box3().setFromObject(placed.model);
    landmarks.push(box);
    if (!placed.model.userData.bridgeEnds)
      add(o.name, box, Math.floor(o.x / f.tileSize), Math.floor(o.y / f.tileSize));
  }
  for (const o of f.objects) {
    const prop = (k: string) => o.properties?.find((p) => p.name === k)?.value;
    if (o.type === 'transition' && outdoorTarget(prop('targetMap'))) continue;
    if (o.type === 'interPrefectureLink' && prop('travelMode') === 'ferry') continue;
    if (!['structure', 'transition', 'regionGate', 'interPrefectureLink'].includes(o.type ?? '')) continue;
    const [box] = buildBuildings(new Scenery(), { ...f, objects: [o] }, landmarks);
    if (box) add(o.name, box, Math.floor(o.x / f.tileSize), Math.floor(o.y / f.tileSize));
  }
  return lots;
}
