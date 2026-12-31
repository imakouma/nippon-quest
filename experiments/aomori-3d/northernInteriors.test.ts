import { expect, test } from 'vitest';
import { townMaps } from './interior/towns';
import { townPlan, roomLayout, roomStep, entry, threshold, furnishingsAt } from './interior/plan';
import { Scenery } from './scenery';
import { drawPiece } from './interior/models';
import { residentModels } from './interior/residents';
import { roomName, roomText } from './interior/roomText';
import world from '../../content/world/japan.json';
import { walkTowns, townRoute, townFromQuery } from '../../src/shared/walkTowns';
import { createField } from './fieldModel';
const ids = walkTowns.filter((id) => id !== 'aomori');
test('全47町の扉は746か所。離島と不正な町名は町の別名として扱わない', () => {
  expect([...walkTowns].sort()).toEqual(world.islands.flatMap((i) => i.areas).sort());
  expect(Object.keys(townMaps).sort()).toEqual([...walkTowns].sort());
  for (const id of walkTowns) expect(townFromQuery(new URLSearchParams(townRoute(id)))).toBe(id);
  for (const town of ['tokyo-enclave', 'unknown', 'constructor'])
    expect(townFromQuery(new URLSearchParams({ town }))).toBeUndefined();
  expect(walkTowns.flatMap((id) => townPlan(id).homes)).toHaveLength(746);
});
const neighbors = (x: number, z: number) => [
  { x: x + 1, z },
  { x: x - 1, z },
  { x, z: z - 1 },
  { x, z: z + 1 },
];
function reach(start: { x: number; z: number }, allowed: (p: typeof start) => boolean) {
  const queue = [start],
    seen = new Set<string>();
  for (const p of queue) {
    const key = p.x + ',' + p.z;
    if (seen.has(key)) continue;
    seen.add(key);
    queue.push(...neighbors(p.x, p.z).filter(allowed));
  }
  return (p: typeof start) => seen.has(p.x + ',' + p.z);
}
test.each(ids)('%s の原図の扉・店員・出入り口を一致させる', (id) => {
  const { homes, availableDoor, townStart, walkTown, townPeople } = townPlan(id);
  const map = townMaps[id];
  const urban = [
    'hokkaido',
    'miyagi',
    'saitama',
    'chiba',
    'tokyo',
    'kanagawa',
    'aichi',
    'hyogo',
    'osaka',
    'fukuoka',
  ].includes(id);
  const original = map.layers
    .find((l) => l.name === 'background')!
    .data!.flatMap((v, i) => (v === 21 ? [[i % map.width, Math.floor(i / map.width)]] : []));
  expect(homes.map((h) => [h.x, h.z])).toEqual(original);
  expect(homes).toHaveLength(urban ? 8 : 18);
  expect(new Set(homes.map((h) => h.id)).size).toBe(homes.length);
  expect(townPeople).toHaveLength(9);
  expect(
    homes
      .filter((h) => h.role !== 'home')
      .map((h) => h.role)
      .sort(),
  ).toEqual(['barber', 'inn', 'shop', 'smith']);
  const accessible = reach(townStart, walkTown);
  for (const house of homes) {
    expect(accessible(house.approach)).toBe(true);
    expect(availableDoor(house.approach)).toBe(house);
    expect(house.town).toBe(id);
    if (house.role !== 'home') {
      const npc = townPeople.find((p) => p.role === house.role)!;
      expect(house.keeper).toEqual(npc);
      expect(house.approach).toEqual({ x: npc.x, z: npc.z + 1 });
    }
  }
  if (id === 'miyagi') {
    expect(availableDoor({ x: 39, z: 18 })?.role).toBe('barber');
    expect(availableDoor({ x: 39, z: 29 })?.role).toBe('home');
    expect(availableDoor({ x: 39, z: 35 })?.role).toBe('home');
    for (const z of [19, 30, 36]) expect(availableDoor({ x: 39, z })).toBeUndefined();
  } else if (urban) {
    expect(availableDoor({ x: 39, z: 19 })?.role).toBe('barber');
    expect(availableDoor({ x: 39, z: 30 })?.role).toBe('home');
    expect(availableDoor({ x: 39, z: 36 })?.role).toBe('home');
  }
});
test.each(ids)('%s 全戸で名物家具に手が届き出口へ歩いて戻れる', (id) => {
  for (const h of townPlan(id).homes) {
    const room = roomLayout(h);
    const next = reach(entry, (p) => roomStep(room, p));
    const ks = room.map((f) => f.kind);
    expect(ks).toContain(h.role === 'shop' ? 'specialty' : h.role === 'smith' ? 'workbench' : 'keepsake');
    expect(ks).not.toContain('appleBasket');
    expect(ks).not.toContain('produce');
    expect(next(threshold)).toBe(true);
    const cells = new Set<string>();
    for (const f of room) {
      let accessible = false;
      for (let x = f.x; x < f.x + f.w; x++)
        for (let z = f.z; z < f.z + f.d; z++) {
          expect(x >= 0 && x < 13 && z >= 0 && z < 8).toBe(true);
          expect(cells.has(x + ',' + z), h.id + ' ' + f.kind).toBe(false);
          cells.add(x + ',' + z);
          expect(furnishingsAt(room, { x, z })).toBe(f);
          if (neighbors(x, z).some(next)) accessible = true;
        }
      expect(accessible, h.id + ' ' + f.kind).toBe(true);
    }
  }
});
test.each(ids)('%s 町を出た地点で町へ入ることができる', (id) => {
  const field = createField(id, 'from_town');
  expect(field.nearbyPlace(field.start)?.town).toBe(id);
  const at = field.objects.find((o) => o.name === 'from_town')!;
  expect(field.start).toEqual({ x: at.x / field.tileSize, z: at.y / field.tileSize });
});
test('追加の40町は店舗等160戸と民家480戸', () => {
  const added = ids.filter(
    (id) => !['hokkaido', 'iwate', 'miyagi', 'akita', 'yamagata', 'fukushima'].includes(id),
  );
  const homes = added.flatMap((id) => townPlan(id).homes);
  expect(added).toHaveLength(40);
  expect(homes.filter((h) => h.role === 'home')).toHaveLength(480);
  expect(homes.filter((h) => h.role !== 'home')).toHaveLength(160);
});

test.each(ids)('%s 室内の全家具に説明があり、立体は通行判定内に収まる', (id) => {
  const drawn = new Set<string>();
  for (const h of townPlan(id).homes) {
    expect(roomName(h).length).toBeGreaterThan(1);
    for (const f of roomLayout(h)) {
      const tag = [h.role, h.family, f.kind, f.x, f.z].join('/');
      expect(roomText(h, f.kind).length, tag).toBeGreaterThan(1);
      if (drawn.has(tag)) continue;
      drawn.add(tag);
      const scene = new Scenery();
      drawPiece(scene, h, f);
      const { min, max } = scene.bounds();
      expect(min.x, tag).toBeGreaterThanOrEqual(f.x - 0.55);
      expect(min.z, tag).toBeGreaterThanOrEqual(f.z - 0.55);
      expect(max.x, tag).toBeLessThanOrEqual(f.x + f.w - 0.45);
      expect(max.z, tag).toBeLessThanOrEqual(f.z + f.d - 0.45);
      expect(Math.abs(min.y), tag).toBeLessThan(0.055);
      expect(max.y, tag).toBeGreaterThan(0.15);
    }
  }
});
test.each(ids)('%s 通行を塞ぐ住人はすべて表示する', (id) => {
  const { townPeople, walkTown } = townPlan(id);
  const actors = residentModels(id);
  expect(actors.map(({ x, z }) => [x, z])).toEqual(townPeople.map(({ x, z }) => [x, z]));
  for (const { x, z, model } of actors) {
    const { min, max } = model.bounds();
    expect(max.y - min.y).toBeGreaterThan(1);
    expect(walkTown({ x, z })).toBe(false);
    expect(Math.abs((min.x + max.x) / 2 - x)).toBeLessThan(0.15);
    expect(Math.abs((min.z + max.z) / 2 - z)).toBeLessThan(0.15);
  }
});
