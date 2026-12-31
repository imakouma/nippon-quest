import { walkBridges } from '../../src/core/world/walkBridges';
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
        if (tile !== ROAD_TILE && tile !== STAIRS_TILE) continue;
        // A crossing can meet a road, provided that it remains passable.
        if (walkBridges[name] && field.walkable({ x, z })) continue;
        hits.push(name + ' ' + x + ',' + z);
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

test.each(regionIds)('%s の県間橋の門柱が到着地点への道をふさがない', (id) => {
  const field = createField(id);
  for (const gate of field.objects) {
    if (
      gate.type !== 'interPrefectureLink' ||
      !gate.properties?.some((p) => p.name === 'infrastructure' && p.value === 'bridge')
    )
      continue;
    const spawn = field.objects.find(
      (o) => o.type === 'spawn' && o.name === gate.properties?.find((p) => p.name === 'targetSpawn')?.value,
    )!;
    const [box] = buildBuildings(new Scenery(), { ...field, objects: [gate, spawn] });
    const span = spawn.x !== gate.x ? box!.max.x - box!.min.x : box!.max.z - box!.min.z;
    expect(span, gate.name).toBeLessThan(1);
  }
});
