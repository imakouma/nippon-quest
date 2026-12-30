import { expect, test } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { dungeonPlan } from './dungeon/plan';
import { createField } from './fieldModel';
import { ENCLAVES } from '../../src/core/content/enclaves';
import { areas, regionIds, isInset, isRegion } from './regions';
import { dungeonFromMap, dungeonFromQuery, walkDungeons } from '../../src/shared/walkDungeons';
import type sample from '../../maps/aomori-dungeon.json';

const folder = new URL('../../maps/', import.meta.url);
const keys = readdirSync(folder).map((n) => n.replace(/\.json$/, ''));
const islands = regionIds.filter(isInset);
const isWalkIsland = (key: string) => ENCLAVES.some((e) => e.enclaveId === key);
test('通常と裏を区別し、実在する離島だけを受け付ける', () => {
  expect(keys.filter((k) => k.endsWith('-secret')).sort()).toEqual(
    walkDungeons.map((id) => id + '-secret').sort(),
  );
  expect(keys.filter((k) => k.endsWith('-enclave')).sort()).toEqual([...islands].sort());
  expect(islands).toHaveLength(8);
  for (const id of [
    'aomori-enclave',
    'unknown-secret',
    'tokyo-secret-secret',
    'aomori-field',
    'toString',
    '',
  ]) {
    expect(dungeonFromMap(id)).toBeUndefined();
    expect(dungeonFromQuery(id)).toBeUndefined();
    expect(isWalkIsland(id)).toBe(false);
  }
});
for (const id of walkDungeons) {
  test(id + ' の裏の全マス・宝箱・あるじ・入口と出口を元データに合わせる', () => {
    const key = id + '-secret';
    expect(dungeonFromMap(key)).toEqual({ id, secret: true });
    expect(dungeonFromQuery(key)).toEqual({ id, secret: true });
    expect(dungeonFromMap(id + '-dungeon')).toEqual({ id, secret: false });
    expect(dungeonFromQuery(id)).toEqual({ id, secret: false });
    const d = dungeonPlan(id, true);
    const m: typeof sample = JSON.parse(readFileSync(new URL(key + '.json', folder), 'utf8'));
    const layer = (name: string) => m.layers.find((l) => l.name === name)!;
    const objects = layer('objects').objects!;
    const pos = (name: string) => {
      const o = objects.find((o) => o.name === name)!;
      return { x: o.x / m.tilewidth, z: o.y / m.tileheight };
    };
    const gate = objects.find((o) => o.name === 'to_field')!;
    expect(d.secret).toBe(true);
    expect(d.boss).toEqual(pos('lastboss_' + id));
    expect(d.spawn).toEqual(pos('from_field'));
    expect(d.exit).toEqual({ ...pos('to_field'), width: gate.width / m.tilewidth });
    expect(d.background).toEqual(layer('background').data);
    expect(d.decor).toEqual(layer('decor').data);
    expect(d.chests).toHaveLength(3);
    expect(d.chests).toEqual(
      objects
        .filter((o) => o.type === 'chest')
        .map((o) => {
          const props = Object.fromEntries(o.properties!.map((p) => [p.name, p.value]));
          const item = JSON.parse(
            readFileSync(new URL('../content/items/' + props.itemId + '.json', folder), 'utf8'),
          );
          return { ...pos(o.name), id: o.name, item: item.name, quantity: props.count };
        }),
    );
    const occupied = [...d.chests, d.boss];
    const w = m.width;
    const index = ({ x, z }: { x: number; z: number }) => z * w + x;
    const solid = new Set(occupied.map(index));
    const collision = layer('collision').data!;
    expect(collision.map((_, i) => d.walkable(i % w, Math.floor(i / w)))).toEqual(
      collision.map((v, i) => !v && !solid.has(i)),
    );
    expect(d.background.map((_, i) => d.wall(i % w, Math.floor(i / w)))).toEqual(
      d.background.map((v) => [52, 53, 239, 240, 243, 244, 251, 252].includes(v)),
    );
    const reached = new Set([index(d.spawn)]);
    function adjacent(i: number) {
      return [i - w, i + w, ...(i % w ? [i - 1] : []), ...(i % w < w - 1 ? [i + 1] : [])];
    }
    for (const i of reached)
      for (const n of adjacent(i)) if (d.walkable(n % w, Math.floor(n / w))) reached.add(n);
    for (const p of occupied) expect(adjacent(index(p)).some((n) => reached.has(n))).toBe(true);
    expect(reached.has(index(d.exit))).toBe(true);
    expect(reached.has(index(d.treasureStart))).toBe(true);
    const field = createField(id, 'from_secret');
    expect(field.nearbyPlace(field.start)?.secret).toBe(id);
    expect(areas[id].area.secret.boss).toContain('-lastboss-');
  });
}
for (const id of islands) {
  test(id + ' の島の宝箱・特産品を原図の位置で調べられる', () => {
    expect(isWalkIsland(id)).toBe(true);
    const field = createField(id, 'from_field');
    for (const gate of field.objects.filter((o) => o.type === 'transition')) {
      const target = gate.properties!.find((p) => p.name === 'targetSpawn')!.value;
      const tile = { x: gate.x / field.tileSize, z: gate.y / field.tileSize };
      expect(field.nearbyPlace(tile)?.travel?.spawn).toBe(target);
      const spawn = gate.name
        .replace('ferry_to_', 'ferry_return_')
        .replace('ferry_back_', 'ferry_arrive_')
        .replace('to_field', 'from_field');
      const arrival = createField(id, spawn);
      expect(arrival.nearbyPlace(arrival.start)?.travel?.spawn, gate.name).toBe(target);
    }
    const orig = field.objects.filter((o) => o.type === 'chest' || o.type === 'specialty');
    expect(field.treasures.map((t) => t.id)).toEqual(orig.map((o) => o.name));
    for (const o of orig) {
      const t = field.treasures.find((t) => t.id === o.name)!;
      expect([t.x, t.z]).toEqual([o.x / field.tileSize, o.y / field.tileSize]);
      expect(field.walkable(t)).toBe(false);
      const p = Object.fromEntries(o.properties!.map((p) => [p.name, p.value]));
      const itemId = p.itemId ?? field.area.id + '-' + p.motifId;
      const item = JSON.parse(readFileSync(new URL('../content/items/' + itemId + '.json', folder), 'utf8'));
      expect([t.item, t.quantity]).toEqual([item.name, p.count ?? 1]);
      const tile = field.approach(t);
      expect(tile).toBeDefined();
      expect(field.nearbyPlace(tile!)?.treasure?.id).toEqual(o.name);
    }
    expect(field.nearbyPlace(field.start)?.travel?.region).toBe(areas[id].area.id);
  });
}

test.each(islands)('%s では本土の港から上陸し、上下左右の移動と船だけで全ての箱を調べられる', (id) => {
  const mainland = areas[id].area.id;
  if (!isRegion(mainland)) throw new Error(mainland);
  const pier = createField(mainland, 'from_' + id);
  expect(pier.nearbyPlace(pier.start)?.travel).toEqual({ region: id, spawn: 'from_field' });
  const map = createField(id, 'from_field');
  const w = map.fieldWidth;
  const reached = new Set([map.start.z * w + map.start.x]);
  const boxes = new Set<string>();
  const ferries = new Set<string>();
  for (const n of reached) {
    const x = n % w,
      z = Math.floor(n / w);
    const place = map.nearbyPlace({ x, z });
    if (place?.treasure) boxes.add(place.treasure.id);
    if (place?.travel?.region === id && !ferries.has(place.travel.spawn)) {
      ferries.add(place.travel.spawn);
      const start = createField(id, place.travel.spawn).start;
      reached.add(start.z * w + start.x);
    }
    for (const p of [
      { x: x - 1, z },
      { x: x + 1, z },
      { x, z: z + 1 },
      { x, z: z - 1 },
    ])
      if (map.walkable(p)) reached.add(p.z * w + p.x);
  }
  expect(boxes).toEqual(new Set(map.treasures.map((t) => t.id)));
  expect(ferries.size).toBe(
    map.objects.filter((o) => o.type === 'transition' && o.name.startsWith('ferry_')).length,
  );
});
