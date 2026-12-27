import { Scenery } from './scenery';
import { drawPiece } from './interior/models';
import { residentModels } from './interior/residents';
import { expect, test } from 'vitest';
import town from '../../maps/aomori-town.json';
import {
  homes,
  townStart,
  nearField,
  roomLayout,
  availableDoor,
  walkTown,
  roomStep,
  furnishingsAt,
  entry,
  threshold,
} from './interior/plan';
test('町の原図にある全扉と店主の位置に対応し、屋外のNPCには重ならない', () => {
  const seen = town.layers[0]!.data!.flatMap((t, i) =>
    t === 21 ? [[i % town.width, Math.floor(i / town.width)]] : [],
  );
  expect(seen).toHaveLength(18);
  expect(homes.map((h) => [h.x, h.z])).toEqual(seen);
  expect(homes.filter((h) => h.role !== 'home')).toHaveLength(7);
  expect(new Set(homes.map((h) => h.id)).size).toBe(18);
  for (const h of homes) {
    expect(walkTown(h.approach)).toBe(true);
    expect(availableDoor(h.approach)).toBe(h);
    expect(walkTown(h)).toBe(false);
    if (h.role !== 'home') expect(walkTown({ x: h.x, z: h.z + 1 })).toBe(false);
  }
  expect(availableDoor({ x: 13, z: 19 })?.id).toBe('shop');
  expect(availableDoor({ x: 31, z: 12 })).toBeUndefined();
});
test('各室内は家具を通り抜けず、入口から出口と全設備のそばに歩いて行ける', () => {
  for (const house of homes) {
    const room = roomLayout(house);
    const queue = [entry];
    const reached = new Set<string>(),
      touched = new Set();
    for (const p of queue) {
      const key = p.x + ',' + p.z;
      if (reached.has(key)) continue;
      reached.add(key);
      for (const [dx, dz] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ] as const) {
        const next = { x: p.x + dx, z: p.z + dz };
        const piece = furnishingsAt(room, next);
        if (piece) touched.add(piece);
        if (roomStep(room, next)) queue.push(next);
      }
    }
    expect(reached.has(threshold.x + ',' + threshold.z)).toBe(true);
    expect(roomStep(room, { x: 7, z: 6 })).toBe(true);
    expect(roomStep(room, { x: -1, z: 2 })).toBe(false);
    const filled = new Set<string>();
    for (const f of room) {
      expect(touched.has(f), house.id + ' ' + f.kind).toBe(true);
      for (let x = f.x; x < f.x + f.w; x++)
        for (let z = f.z; z < f.z + f.d; z++) {
          expect(x >= 0 && x < 13 && z >= 0 && z < 8).toBe(true);
          expect(filled.has(x + ',' + z), house.id + ' ' + f.kind).toBe(false);
          filled.add(x + ',' + z);
          expect(roomStep(room, { x, z })).toBe(false);
        }
    }
  }
});

test('町の到着地点から歩いて全戸の玄関と町の出口に着ける', () => {
  const queue = [townStart],
    seen = new Set<string>();
  for (const p of queue) {
    const key = p.x + ',' + p.z;
    if (seen.has(key)) continue;
    seen.add(key);
    for (const [dx, dz] of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ] as const) {
      const next = { x: p.x + dx, z: p.z + dz };
      if (walkTown(next)) queue.push(next);
    }
  }
  expect(queue.some(nearField)).toBe(true);
  for (const h of homes) expect(seen.has(h.approach.x + ',' + h.approach.z), h.id).toBe(true);
  expect(new Set(homes.filter((h) => h.role === 'home').map((h) => h.family)).size).toBe(4);
});
test('家具と店員の立体モデルが通路にはみ出さない', () => {
  for (const h of homes)
    for (const f of roomLayout(h)) {
      const scene = new Scenery();
      drawPiece(scene, h, f);
      const { min, max } = scene.bounds();
      const tag = h.id + ' ' + f.kind;
      expect(min.x, tag).toBeGreaterThanOrEqual(f.x - 0.55);
      expect(min.z, tag).toBeGreaterThanOrEqual(f.z - 0.55);
      expect(max.x, tag).toBeLessThanOrEqual(f.x + f.w - 0.45);
      expect(max.z, tag).toBeLessThanOrEqual(f.z + f.d - 0.45);
      expect(Math.abs(min.y), tag).toBeLessThan(0.055);
      expect(max.y, tag).toBeGreaterThan(0.15);
    }
});

test('散策版の町で通行を塞ぐ全員に実際のモデルがある', () => {
  const expected = town.layers.flatMap((l) => l.objects ?? []).filter((o) => o.type === 'npc');
  expect(expected).toHaveLength(12);
  const drawn = new Set<string>();
  for (const { x, z, model } of residentModels()) {
    const { min, max } = model.bounds();
    expect(max.y - min.y).toBeGreaterThan(1);
    expect(walkTown({ x, z })).toBe(false);
    expect(Math.abs((min.x + max.x) / 2 - x)).toBeLessThan(0.15);
    expect(Math.abs((min.z + max.z) / 2 - z)).toBeLessThan(0.15);
    drawn.add(x + ',' + z);
  }
  expect(drawn).toEqual(new Set(expected.map((o) => o.x / town.tilewidth + ',' + o.y / town.tileheight)));
});
