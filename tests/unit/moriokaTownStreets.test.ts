import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { CLIFF_TILE, STAIRS_TILE } from '../../src/core/world/ground';
import { MORIOKA_TORII_FIRST_TILE } from '../../src/shared/moriokaToriiTiles';
import { resolveMapEntry, type MapEntryObject } from '../../src/scenes/overworld/mapEntry';

const map = JSON.parse(readFileSync(new URL('../../maps/iwate-town.json', import.meta.url), 'utf8')) as {
  width: number;
  height: number;
  tilesets: { firstgid: number; tilecount: number }[];
  layers: { name: string; data?: number[]; objects?: MapEntryObject[] }[];
};
const ground = map.layers.find((layer) => layer.name === 'background')!.data!;
const decor = map.layers.find((layer) => layer.name === 'decor')!.data!;
const collision = map.layers.find((layer) => layer.name === 'collision')!.data!;
const objects = map.layers.find((layer) => layer.name === 'objects')!.objects!;

it('盛岡の東西4本と南北の石畳は端から端まで3マス幅で、路面に障害物がない', () => {
  const checkStreet = (x: number, y: number) => {
    const i = y * map.width + x;
    expect([5, 15], `pavement at ${x},${y}`).toContain(ground[i]);
    expect([decor[i], collision[i]], `${x},${y}`).toEqual([0, 0]);
  };
  for (const first of [8, 18, 30, 36]) {
    for (let y = first; y < first + 3; y++) for (let x = 2; x < map.width - 2; x++) checkStreet(x, y);
  }
  for (let y = 18; y < map.height; y++) for (const x of [25, 26, 27]) checkStreet(x, y);
  expect(objects.find((o) => o.name === 'to_field')).toMatchObject({ x: 25 * 16, y: 39 * 16, width: 48 });
});

it('旧南出口のセーブから復帰でき、鳥居の柱・現出口で保存されていれば町の初期地点に戻る', () => {
  const key = 'iwate-town';
  const enter = (x: number, y: number, spawnName?: string) =>
    resolveMapEntry({
      map: { ...map, key, objects, isWalkable: (tx, ty) => collision[ty * map.width + tx] === 0 },
      request: { targetMap: key, reason: 'script', spawnName },
      saved: { mapKey: key, x, y },
    });
  expect(enter(25, 38)).toMatchObject({ x: 25, y: 38, source: 'saved-position' });
  for (const [x, y] of [
    [24, 15],
    [27, 39],
  ] as const)
    expect(enter(x, y)).toMatchObject({ x: 25, y: 35, source: 'default-spawn' });
  expect(enter(0, 0, 'from_field')).toMatchObject({ x: 25, y: 35, source: 'named-spawn' });
});

it('そば屋・宿・工房・床屋の2D屋根を入口から見分けられる', () => {
  for (const [x, roof] of [
    [13, 6],
    [6, 16],
    [37, 65],
    [44, 17],
  ] as const) {
    expect(ground[17 * map.width + x]).toBe(21);
    expect(ground[15 * map.width + x]).toBe(roof);
  }
});

it('盛岡の鳥居のタイルは崖・階段と重ならず、原図とタイルセットに収まる', () => {
  const first = MORIOKA_TORII_FIRST_TILE;
  const tiles = Array.from({ length: 10 }, (_, offset) => first + offset);
  expect(tiles).not.toContain(CLIFF_TILE);
  expect(tiles).not.toContain(STAIRS_TILE);
  const atlas = map.tilesets[0]!;
  expect(first).toBeGreaterThanOrEqual(atlas.firstgid);
  expect(first + 9).toBeLessThan(atlas.firstgid + atlas.tilecount);
  const left = 14 * map.width + 24;
  expect(decor.slice(left, left + 5)).toEqual(tiles.slice(0, 5));
  expect(decor.slice(left + map.width, left + map.width + 5)).toEqual([first + 5, 0, 0, 0, first + 9]);
});
