import { Box3 } from 'three';
import { expect, test } from 'vitest';
import { ROAD_TILE, STAIRS_TILE } from '../../src/core/world/ground';
import { buildBuildings } from './buildings';
import { createField } from './fieldModel';
import { placeLandmark } from './landmarks';
import { regionIds } from './regions';
import { Scenery } from './scenery';

test.each(regionIds)('%s の名所・町・駅・建物が道と階段をふさがない', (id) => {
  const field = createField(id);
  const hits: string[] = [];
  function check(name: string, box: Box3) {
    for (let z = Math.floor(box.min.z + 0.501); z < box.max.z + 0.499; z++)
      for (let x = Math.floor(box.min.x + 0.501); x < box.max.x + 0.499; x++) {
        const tile = field.tileAt(x, z);
        if (tile === ROAD_TILE || tile === STAIRS_TILE) hits.push(name + ' ' + x + ',' + z);
      }
  }
  const landmarks: Box3[] = [];
  for (const object of field.landmarks) {
    const placed = placeLandmark(object, field);
    if (placed) {
      const box = new Box3().setFromObject(placed.model);
      landmarks.push(box);
      check(object.name, box);
    }
  }
  for (const o of field.objects) {
    const prop = (key: string) => o.properties?.find((p) => p.name === key)?.value;
    const town = o.type === 'transition' && String(prop('targetMap')).endsWith('-town');
    const station =
      o.type === 'interPrefectureLink' &&
      prop('infrastructure') === 'tunnel' &&
      prop('travelMode') === 'rail';
    if (!town && !station && o.type !== 'structure') continue;
    const [bounds] = buildBuildings(new Scenery(), { ...field, objects: [o] }, landmarks);
    expect(bounds, o.name).toBeDefined();
    if (bounds) {
      check(o.name, bounds);
      if ((town || station) && landmarks.some((l) => l.intersectsBox(bounds)))
        hits.push(o.name + ' landmark');
    }
  }
  expect(hits).toEqual([]);
});
