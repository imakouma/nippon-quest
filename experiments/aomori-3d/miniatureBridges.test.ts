import { bridgeSpans, bridgeTile } from '../../src/core/world/walkBridges';
import { bridgeSites } from './bridgeSites';
import { modelFor } from './architecture';
import { Raycaster, Vector3 } from 'three';
import { test, expect } from 'vitest';
import { liftBridge } from './kyushuNorthWater';
import { seatBridge } from './keijiCity';
import { shimanami, kazura } from './shikokuWater';
import { valleyBridge } from './kantoNorthNature';
import { createField } from './fieldModel';
import { regionIds } from './regions';
import { buildLandmarks } from './landmarks';
import { buildBuildings } from './buildings';
import { Scenery } from './scenery';
import { bridgePaths } from './bridgePaths';
import { ROAD_TILE, STAIRS_TILE } from '../../src/core/world/ground';
test.each([
  ['筑後川昇開橋', liftBridge(), 2.5, 0.6],
  ['手結港可動橋', shimanami('teyui'), 3.15, 0.857],
  ['廻旋橋', seatBridge(true), 2.7, 0.846],
  ['吊り橋', valleyBridge(0xaa2244), 2.25, 0.98],
  ['かずら橋', kazura('iya'), 2.3, 1.799],
] as const)('%s の床面が両岸の間で途切れない', (name, model, r, y) => {
  model.updateMatrixWorld();
  for (let i = -120; i <= 120; i++) {
    const x = (r * i) / 120;
    const level = y - (name === 'かずら橋' ? 0.62 * (1 - (x / 2.33) ** 2) : 0);
    const ray = new Raycaster(new Vector3(x, level + 0.09, 0), new Vector3(0, -1, 0), 0, 0.18);
    expect(ray.intersectObject(model).length, name + ' ' + x).toBeGreaterThan(0);
  }
});

test('全国のミニチュア橋の両岸と、既存の道までの接続を検査する', () => {
  const connected = new Map<string, number>();
  const areas = new Set<string>();
  let approaches = 0,
    connections = 0;
  for (const id of regionIds) {
    const f = createField(id);
    const world = new Scenery();
    const { ends, bounds, decks } = buildLandmarks(world, new Scenery(), f);
    if (!ends.length) continue;
    for (const o of f.landmarks) {
      if (!bridgeSites[o.name]) continue;
      for (const site of bridgeSpans(o.name))
        for (let i = -2; i <= 2; i++) {
          const tile = bridgeTile(site, i);
          expect.soft(f.walkable(tile), o.name + ' ' + i).toBe(true);
          expect(f.height(tile.x, tile.z)).toBe(0);
        }
      const box = bounds[f.landmarks.indexOf(o)]!;
      const size = box.getSize(new Vector3());
      expect.soft(Math.min(size.x, size.z), o.name).toBeGreaterThanOrEqual(1.5);
    }
    for (const { heights } of decks) {
      expect(heights[32], id).toBeGreaterThan(0.3);
      for (let i = 1; i < heights.length; i++)
        expect(Math.abs(heights[i]! - heights[i - 1]!), id).toBeLessThan(0.19);
    }
    areas.add(id.split('-')[0]!);
    const obstacles = [...bounds, ...buildBuildings(world, f, bounds, true)];
    const paths = bridgePaths(f, ends, obstacles);
    approaches += ends.length;
    connections += paths.length;
    for (const end of ends) {
      expect
        .soft(
          paths.some((path) => path[0] === end),
          end.landmark,
        )
        .toBe(true);
      if (bridgeSites[end.landmark]) connected.set(end.landmark, (connected.get(end.landmark) ?? 0) + 1);
    }
    for (const line of paths) {
      const goal = line.at(-1)!;
      if (id.endsWith('-enclave'))
        expect(
          f.objects.some(
            (o) => o.type === 'spawn' && o.x === goal.x * f.tileSize && o.y === goal.z * f.tileSize,
          ),
        ).toBe(true);
      else expect([ROAD_TILE, STAIRS_TILE]).toContain(f.tileAt(goal.x, goal.z));
      for (const [i, point] of line.slice(1).entries()) {
        expect(f.walkable(point), id).toBe(true);
        expect(Math.hypot(point.x - line[i]!.x, point.z - line[i]!.z)).toBeLessThan(1.26);
      }
    }
  }
  expect(Object.keys(bridgeSites)).toHaveLength(175);
  for (const name of Object.keys(bridgeSites))
    expect.soft(connected.get(name) ?? 0, name).toBe(bridgeSpans(name).length * 2);
  expect(areas.size).toBe(47);
  expect(approaches).toBeGreaterThanOrEqual(354);
  expect(connections).toBe(approaches);
}, 120000);

test('全国の橋桁を水面より高い位置で端から端までたどれる', () => {
  let spans = 0;
  const ray = new Raycaster();
  ray.ray.direction.set(0, -1, 0);
  for (const id of regionIds) {
    const f = createField(id);
    for (const o of f.landmarks) {
      const model = modelFor(o.name, id);
      if (!model?.userData.bridgeEnds) continue;
      model.updateMatrixWorld();
      const ramps = model.getObjectsByProperty('name', 'bridge-approach');
      expect(model.getObjectsByProperty('name', 'bridge-quay')).toHaveLength(ramps.length);
      for (let i = 0; i < ramps.length; i += 2) {
        const a = ramps[i]!.parent!.position,
          b = ramps[i + 1]!.parent!.position;
        spans++;
        for (let k = 0; k <= 240; k++) {
          const start = ray.ray.origin.lerpVectors(a, b, k / 240);
          // ニライカナイ橋は谷に沿って曲がる。
          if (o.name === 'okinawa-south-05') start.z = 0.52 * (start.x / 3.302) ** 2 - 0.26;
          start.y = 8;
          const hit = ray.intersectObject(model)[0];
          if (!hit || hit.point.y <= 0.203) throw Error(o.name + ' ' + k + '/240');
        }
      }
    }
  }
  expect(spans).toBeGreaterThanOrEqual(177);
}, 120000);

test('全国177本の橋の下を水が横切り、両岸は陸地に接する', () => {
  let count = 0;
  const dry: string[] = [];
  for (const id of regionIds) {
    const f = createField(id);
    for (const o of f.landmarks)
      for (const site of bridgeSpans(o.name)) {
        count++;
        const [x, z, vertical] = site;
        const wet = [-1, 0, 1].every((k) => {
          const p = bridgeTile(site, k);
          return f.tileAt(p.x, p.z) === 3;
        });
        if (!wet || ![-1, 1].every((d) => f.tileAt(x + (vertical ? d : 0), z + (vertical ? 0 : d)) === 3))
          dry.push(o.name);
        for (const k of [-2, 2]) {
          const p = bridgeTile(site, k);
          expect(f.tileAt(p.x, p.z), o.name).not.toBe(3);
        }
      }
  }
  expect(count).toBe(177);
  expect(dry, dry.length + ' spans').toEqual([]);
});
