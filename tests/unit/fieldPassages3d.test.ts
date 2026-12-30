import { readFileSync, readdirSync } from 'node:fs';
import { Box3, Mesh, Scene, Sprite, Vector3 } from 'three';
import { expect, test, vi } from 'vitest';
import { ROAD_TILE } from '../../src/core/world/ground';
import { mountFieldPassages } from '../../experiments/aomori-3d/fieldPassages';
import { buildTravelDiorama } from '../../src/rendering/overworld/travelDiorama';

test('all regional barriers and return paths use model geometry at their original tiles', () => {
  let barriers = 0;
  let exits = 0;
  for (const file of readdirSync('maps').filter((name) => /-(field|town|dungeon|secret)\.json$/.test(name))) {
    const map: {
      tilewidth: number;
      width: number;
      layers: {
        name: string;
        data?: number[];
        objects?: { type: string; x: number; y: number; width: number }[];
      }[];
    } = JSON.parse(readFileSync('maps/' + file, 'utf8'));
    const scene = new Scene();
    const outside = file.endsWith('-field.json');
    const ground = map.layers.find((layer) => layer.name === 'background')!.data!;
    const objects = map.layers.find((layer) => layer.name === 'objects')!.objects!;
    const passages = mountFieldPassages(
      scene,
      {
        tileAt: (x, z) => ground[z * map.width + x] ?? 0,
        height: () => 0,
      },
      !file.endsWith('-town.json'),
      vi.fn(),
    );
    const markers = objects.filter((o) => o.type === (outside ? 'regionGate' : 'transition'));
    if (!outside) expect(markers, file).toHaveLength(1);
    for (const marker of markers) {
      const x = marker.x / map.tilewidth,
        z = marker.y / map.tilewidth;
      if (outside) {
        barriers++;
        passages.gate(x, z);
      } else {
        exits++;
        for (let i = 0; i < marker.width / map.tilewidth; i++) passages.exit(x + i, z, 0);
      }
    }
    passages.finish(0);
    expect(scene.children, file).toHaveLength(markers.length);
    scene.children.forEach((root, i) => {
      const marker = markers[i]!;
      const span = marker.width / map.tilewidth;
      expect(root.position.x, file).toBeCloseTo(marker.x / map.tilewidth + (outside ? 0 : (span - 1) / 2));
      expect(root.position.z, file).toBeCloseTo(marker.y / map.tilewidth);
      expect(
        root.children.some((o) => o instanceof Mesh),
        file,
      ).toBe(true);
    });
  }
  expect({ barriers, exits }).toEqual({ barriers: 108, exits: 141 });
});

test.each([true, false])(
  'a closed barrier spans its road, vanishes when unlocked and can close again (%s)',
  (eastWest) => {
    const scene = new Scene();
    const changed = vi.fn();
    const passage = mountFieldPassages(
      scene,
      {
        tileAt: (x, z) => ((eastWest ? z === 6 : x === 2) ? ROAD_TILE : 1),
        height: () => 0.7,
      },
      false,
      changed,
    );
    passage.gate(2, 6);
    passage.finish(0);
    const fence = scene.children[0]!;
    const bounds = new Box3().setFromObject(fence);
    expect(bounds.min.y).toBeCloseTo(0.7, 2);
    const size = bounds.getSize(new Vector3());
    expect(eastWest ? size.z : size.x).toBeGreaterThan(1.2);
    expect(eastWest ? size.x : size.z).toBeLessThan(0.4);
    expect(size.y).toBeGreaterThan(0.7);
    expect(fence.visible).toBe(true);
    passage.finish(100);
    expect(fence.visible).toBe(false);
    passage.gate(2, 6);
    passage.finish(200);
    expect(scene.children).toHaveLength(1);
    expect(fence.visible).toBe(true);
    expect(changed).toHaveBeenCalledTimes(3);
  },
);

test.each([1, 2, 3])('the exit lights flank all %i trigger tiles, even in reverse order', (width) => {
  const scene = new Scene();
  const passage = mountFieldPassages(scene, undefined, true, vi.fn());
  for (const now of [0, 120]) {
    for (let i = width - 1; i >= 0; i--) passage.exit(25 + i, 38, 0);
    passage.finish(now);
  }
  expect(scene.children).toHaveLength(1);
  const bounds = new Box3().setFromObject(scene.children[0]!);
  expect(bounds.getCenter(new Vector3()).x).toBeCloseTo(25 + (width - 1) / 2);
  expect(bounds.getSize(new Vector3()).x).toBeGreaterThan(width);
  expect(bounds.getSize(new Vector3()).y).toBeGreaterThan(0.55);
  expect(bounds.min.z).toBeGreaterThanOrEqual(37.5);
  expect(bounds.max.z).toBeLessThanOrEqual(38.5);
  scene.traverse((o) => expect(o).not.toBeInstanceOf(Sprite));
});

test.each([
  'travel-ferry',
  'travel-bridge-bicycle',
  'travel-bridge-rail',
  'travel-tunnel-rail',
  'travel-bridge-road',
  'travel-tunnel-walk',
])('%s uses moving solid geometry on the same route through arrival', (icon) => {
  const model = buildTravelDiorama(icon);
  model.frame(0);
  const start = model.vehicle.position.x;
  model.frame(1);
  expect(model.vehicle.position.x).toBeGreaterThan(start);
  let parts = 0;
  model.vehicle.traverse((object) => {
    if (object instanceof Mesh) parts++;
    expect(object).not.toBeInstanceOf(Sprite);
  });
  expect(parts).toBeGreaterThan(5);
  expect(new Box3().setFromObject(model.vehicle).getSize(new Vector3()).z).toBeGreaterThan(0.2);
  model.dispose();
});

test('closing the travel view releases its own geometry and paints without touching another view', () => {
  const first = buildTravelDiorama('travel-bridge-road');
  const second = buildTravelDiorama('travel-bridge-road');
  const mesh = first.vehicle.children.find((o) => o instanceof Mesh)!;
  const other = second.vehicle.children.find((o) => o instanceof Mesh)!;
  expect(mesh.geometry).not.toBe(other.geometry);
  expect(mesh.material).not.toBe(other.material);
  const release = vi.fn();
  mesh.geometry.addEventListener('dispose', release);
  mesh.material.addEventListener('dispose', release);
  first.dispose();
  expect(release).toHaveBeenCalledTimes(2);
  second.dispose();
  expect(release).toHaveBeenCalledTimes(2);
});
