import { bridgeSpans, bridgeTile } from '../../src/core/world/walkBridges';
import { expect, test } from 'vitest';
import map from '../../maps/aomori-field.json';
import { createField } from './fieldModel';
import { shouldRenderTerrainProp, appleTreeFrame } from '../../src/rendering/overworld/terrainMeshGeometry';
import {
  fieldWidth,
  fieldHeight,
  objects,
  landmarks,
  structureTiles,
  start,
  tileAt,
  level,
  treeAt,
  walkable,
  nearbyPlace,
  regionName,
} from './field';

const bg = map.layers.find((l) => l.name === 'background')!.data!;
const solid = map.layers.find((l) => l.name === 'collision')!.data!;
test('恐山を出ると本編の出口に戻り、そこから入り直せる', () => {
  const outside = createField('aomori', 'from_dungeon');
  expect(outside.start).toEqual({ x: 84, z: 24 });
  expect(outside.walkable(outside.start)).toBe(true);
  expect(outside.nearbyPlace(outside.start)?.dungeon).toBe('aomori');
  expect(outside.nearbyPlace({ x: 84, z: 23 })?.dungeon).toBe('aomori');
});
test('本編の開始位置と2マス北の町、三内の建築と名所を同じマップから取得する', () => {
  expect([fieldWidth, fieldHeight]).toEqual([128, 124]);
  expect(start).toEqual({ x: 61, z: 69 });
  expect(level(61, 69)).toBe(4);
  expect(regionName(start)).toMatch(/ねぶた/);
  expect(objects.find((o) => o.name === 'to_town')).toMatchObject({ x: 61 * 16, y: 67 * 16 });
  expect(objects.filter((o) => o.type === 'structure')).toHaveLength(18);
  expect(landmarks).toHaveLength(60);
  expect(nearbyPlace({ x: 61, z: 68 })?.name).toMatch(/りんご/);
});
test('全マスの背景・道・通行不可と本編の果樹の間引き・品種を照合する', () => {
  const errors: number[] = [];
  let apples = 0,
    sakura = 0;
  const decks = new Set(
    landmarks.flatMap((o) =>
      bridgeSpans(o.name).flatMap((site) =>
        [-1, 0, 1].map((k) => {
          const { x, z } = bridgeTile(site, k);
          return z * map.width + x;
        }),
      ),
    ),
  );
  bg.forEach((id, i) => {
    const x = i % map.width,
      z = Math.floor(i / map.width);
    const apple = id === 157 && shouldRenderTerrainProp(x, z, !!solid[i]);
    const tree = treeAt(x, z);
    if (tree?.kind === 'apple') apples++;
    if (tree?.kind === 'sakura') sakura++;
    if (
      tileAt(x, z) !== id ||
      (solid[i] && walkable({ x, z }) && !(id === 3 && decks.has(i))) ||
      (tree?.kind === 'apple') !== apple ||
      (apple && tree?.variant !== appleTreeFrame(x, z)) ||
      (tree?.kind === 'sakura') !== (id === 160)
    )
      errors.push(i);
  });
  expect(errors).toEqual([]);
  expect([apples, sakura]).toEqual([557, 22]);
  expect([...structureTiles].filter((i) => bg[i] === 157 && solid[i])).toHaveLength(52);
  expect(walkable(start)).toBe(true);
});
test('ねぶた祭エリア西の岩山や県境の石垣には木を植えない', () => {
  expect(tileAt(56, 69)).toBe(159);
  expect(walkable({ x: 56, z: 69 })).toBe(false);
  const extraTrees = bg.filter(
    (id, i) => (id === 159 || id === 301) && treeAt(i % map.width, Math.floor(i / map.width)),
  );
  expect(extraTrees).toHaveLength(0);
});
test('アスパムの足元は通れず、近くで調べられる。海上・範囲外には進めない', () => {
  expect(walkable({ x: 57, z: 63 })).toBe(false);
  expect(nearbyPlace({ x: 57, z: 64 })?.name).toMatch(/アスパム/);
  for (const [x, z] of [
    [61, 65],
    [-1, 0],
    [128, 10],
    [100, 124],
  ] as const)
    expect(walkable({ x, z })).toBe(false);
});

test('青森の山地は津軽平野より高く、起伏は緩やかで海岸と段丘につながる', () => {
  const f = createField('aomori');
  const high = (x: number, z: number) =>
    Math.max(...Array.from({ length: 49 }, (_, i) => f.height(x + (i % 7) - 3, z + Math.floor(i / 7) - 3)));
  for (const [x, z] of [
    [32, 82],
    [70, 81],
    [24, 102],
  ] as const)
    expect(high(x, z)).toBeGreaterThan(0.4);
  expect(f.height(43, 73)).toBeLessThan(0.7);
  expect(f.height(61, 69)).toBeCloseTo(1.4);
  let worst = 0;
  for (let z = 0; z < fieldHeight; z++)
    for (let x = 0; x < fieldWidth; x++) {
      const rise = (a: number, b: number) => f.height(a, b) - f.level(a, b) * 0.35;
      if (f.tileAt(x, z) === 3) expect(rise(x, z)).toBe(0);
      if (x + 1 < fieldWidth) worst = Math.max(worst, Math.abs(rise(x, z) - rise(x + 1, z)));
      if (z + 1 < fieldHeight) worst = Math.max(worst, Math.abs(rise(x, z) - rise(x, z + 1)));
    }
  expect(worst).toBeLessThanOrEqual(0.50001);
});

test('青森の段差は踏み出しと着地で高さの変化が小さい', () => {
  const { relief } = createField('aomori');
  const start = relief(75, 67);
  const end = relief(76, 67);
  expect(end - start).toBeCloseTo(0.5);
  expect(relief(75.25, 67) - start).toBeLessThan((end - start) / 4);
  expect(end - relief(75.75, 67)).toBeLessThan((end - start) / 4);
});

test('青森の山道の上下に縦横4マスの平場が続く', () => {
  const { relief } = createField('aomori');
  for (const left of [88, 92]) {
    const y = relief(left, 108);
    expect(y).toBeGreaterThan(0);
    for (let z = 108; z < 112; z++) for (let x = left; x < left + 4; x++) expect(relief(x, z)).toBe(y);
  }
});

test('果樹園の階段の外に次の段差まで平らな道を残す', () => {
  const { relief } = createField('aomori');
  for (const x of [55, 56, 71, 72]) expect(relief(x, 67)).toBe(0);
  for (const z of [77, 78]) expect(relief(65, z)).toBe(0);
});
