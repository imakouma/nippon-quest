import { expect, test } from 'vitest';
import { canTraverseElevation } from '../../src/core/world/terrainElevation';
import { createField } from './fieldModel';
import { areas, routeFor, selectRegion } from './regions';

const expected = [
  ['hokkaido', 33, 55, 60],
  ['aomori', 61, 69, 60],
  ['iwate', 20, 39, 60],
  ['akita', 19, 46, 80],
  ['miyagi', 34, 54, 60],
  ['yamagata', 40, 61, 60],
  ['fukushima', 53, 16, 70],
] as const;

test.each(expected)('%s の原図・通行判定・出発点と県境のつながり', (id, x, z, count) => {
  const source = areas[id];
  const world = createField(id);
  expect(world.base.key).toBe(id + '-field');
  expect(world.start).toEqual({ x, z });
  expect(world.walkable(world.start)).toBe(true);
  expect(world.landmarks).toHaveLength(count);
  expect(world.background).toEqual(source.map.layers.find((l) => l.name === 'background')!.data);
  const blocked = source.map.layers.find((l) => l.name === 'collision')!.data!;
  expect(
    blocked.some(
      (value, i) => value && world.walkable({ x: i % world.fieldWidth, z: Math.floor(i / world.fieldWidth) }),
    ),
  ).toBe(false);
  expect(world.walkable({ x: -1, z })).toBe(false);
  expect(world.regionName(world.start)).toBeTruthy();
  // A valid spawn on each side is insufficient if the gate is cut off behind a model.
  const queue = [world.start];
  const index = (x: number, z: number) => z * world.fieldWidth + x;
  const seen = new Set([index(x, z)]);
  for (const from of queue) {
    for (const [dx, dz] of [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ] as const) {
      const to = { x: from.x + dx, z: from.z + dz };
      if (seen.has(index(to.x, to.z)) || !world.walkable(to)) continue;
      if (!canTraverseElevation(world.level(from.x, from.z), world.level(to.x, to.z))) continue;
      queue.push(to);
      seen.add(index(to.x, to.z));
    }
  }
  const gates = world.objects.filter((o) => o.type === 'interPrefectureLink');
  for (const gate of gates) {
    const target = gate.properties!.find((p) => p.name === 'targetArea')!.value as string;
    const tile = { x: gate.x / world.tileSize, z: gate.y / world.tileSize };
    const travel = world.nearbyPlace(tile)?.travel;
    if (!Object.hasOwn(areas, target)) {
      expect(travel).toBeUndefined();
      continue;
    }
    expect(seen.has(index(tile.x, tile.z)), gate.name).toBe(true);
    expect(travel?.region).toBe(target);
    const arrival = createField(travel!.region, travel!.spawn);
    expect(arrival.walkable(arrival.start)).toBe(true);
    const spawn = arrival.objects.find((o) => o.name === travel!.spawn && o.type === 'spawn')!;
    expect(arrival.start).toEqual({ x: spawn.x / arrival.tileSize, z: spawn.y / arrival.tileSize });
    expect(arrival.nearbyPlace(arrival.start)?.travel?.region).toBe(id);
  }
});
test('対象外の地域や不正な到着地点を指定しても通常の開始地点で開く', () => {
  expect(selectRegion('toString')).toBe('aomori');
  expect(selectRegion('tokyo')).toBe('aomori');
  expect(selectRegion(null)).toBe('aomori');
  expect(createField('hokkaido', 'from_town').start).toEqual({ x: 33, z: 55 });
  expect(routeFor('hokkaido')).toBe('?region=hokkaido');
});
