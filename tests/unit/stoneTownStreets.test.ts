import { expect, it } from 'vitest';
import { townDoorsteps } from '../../experiments/aomori-3d/interior/doorsteps';
import { townMaps } from '../../experiments/aomori-3d/interior/towns';
import { TOWN_THEMES } from '../../scripts/data/towns';
import { walkTowns } from '../../src/shared/walkTowns';

const towns = walkTowns.filter((id) => TOWN_THEMES[id]?.style !== 'city');

it.each(walkTowns)('%s の全戸は南から歩いて近づけ、通行可能な上方向の道を入口が奪わない', (id) => {
  const { homes, walkTown, availableDoor } = townDoorsteps(id, townMaps[id]);
  for (const house of homes) {
    const { x, z } = house.approach;
    expect(walkTown({ x, z: z + 1 })).toBe(true);
    expect(availableDoor({ x, z: z + 1 })).toBeUndefined();
    expect(walkTown({ x, z })).toBe(true);
    expect(availableDoor({ x, z })).toBe(house);
    expect(walkTown({ x, z: z - 1 })).toBe(false);
  }
});

it.each(towns)('%s の石畳は店員を除いても全ての通りを3列歩ける', (id) => {
  const map = townMaps[id];
  const plan = townDoorsteps(id, map);
  const ground = map.layers.find((layer) => layer.name === 'background')!.data!;
  const decor = map.layers.find((layer) => layer.name === 'decor')!.data!;
  const blocked: string[] = [];
  const check = (x: number, z: number) => {
    const i = z * map.width + x;
    if (![5, 15].includes(ground[i]!) || decor[i] || !plan.walkTown({ x, z })) blocked.push(x + ',' + z);
  };
  for (const row of [8, 19, 30, 36])
    for (let z = row; z < row + 3; z++) for (let x = 2; x < map.width - 2; x++) check(x, z);
  for (let z = 18; z < map.height; z++) for (const x of [25, 26, 27]) check(x, z);
  expect(blocked.slice(0, 5)).toEqual([]);
  for (const x of [25, 26, 27]) {
    expect(plan.nearField({ x, z: 37 })).toBe(false);
    expect(plan.nearField({ x, z: 39 })).toBe(true);
  }
  for (const h of plan.homes) expect(h.approach).toEqual({ x: h.x, z: h.z + (h.keeper ? 2 : 1) });
  expect(plan.townPeople.some((p) => p.name === 'npc-' + id + '-haru')).toBe(true);
});

it('福島の4軒は南から直進して上入力で入れる。もも屋前の桃の木と街灯は道の外に残す', () => {
  const town = townMaps.fukushima;
  const plan = townDoorsteps('fukushima', town);
  for (const [x, role] of [
    [6, 'inn'],
    [13, 'shop'],
    [37, 'smith'],
    [44, 'barber'],
  ] as const) {
    for (let z = 22; z >= 19; z--) expect(plan.walkTown({ x, z })).toBe(true);
    expect(plan.availableDoor({ x, z: 19 })?.role).toBe(role);
  }
  const decor = town.layers.find((l) => l.name === 'decor')!.data!;
  expect(decor[22 * town.width + 11]).toBe(75);
  for (const x of [8, 16, 24, 28, 35, 43]) expect(decor[22 * town.width + x]).toBe(88);
});

it('青森の南側の店と物語4地点、盛岡の案内役を道の拡幅後も維持する', () => {
  const town = townMaps.aomori;
  const plan = townDoorsteps('aomori', town);
  for (const [x, role] of [
    [6, 'review-exchange'],
    [13, 'arena'],
    [37, 'barber'],
  ] as const)
    expect(plan.availableDoor({ x, z: 30 })?.role).toBe(role);
  const events = town.layers.find((l) => l.name === 'objects')!.objects!.filter((o) => o.type === 'event');
  expect(events.map((o) => o.name)).toEqual([
    'story.final.85',
    'story.final.86',
    'story.final.87',
    'story.final.ending',
  ]);
  for (const event of events)
    expect(plan.walkTown({ x: event.x / town.tilewidth, z: event.y / town.tileheight })).toBe(true);
  const iwate = townDoorsteps('iwate', townMaps.iwate);
  expect(iwate.townPeople.find((p) => p.name === 'npc-iwate-musubi')).toMatchObject({
    role: 'talk',
    x: 18,
    z: 26,
  });
});
