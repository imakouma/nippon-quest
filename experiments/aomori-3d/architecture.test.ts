import { Box3, BoxGeometry, InstancedMesh, Mesh, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { createField } from './fieldModel';
import { regionIds } from './regions';
import { landmarks, tileSize } from './field';
import { buildLandmarks, placeLandmark } from './landmarks';
import { buildVegetation, Scenery } from './scenery';

test('青森の全名所が立体で、元の入口と地面または水面にそろう', () => {
  expect(landmarks).toHaveLength(60);
  for (const object of landmarks) {
    const key = object.name;
    const placed = placeLandmark(object);
    expect(placed, key).toBeDefined();
    const { model, ground, width } = placed!;
    const bounds = new Box3().setFromObject(model);
    const size = bounds.getSize(new Vector3());
    expect(size.x, key).toBeCloseTo(width);
    expect(bounds.min.y, key).toBeCloseTo(ground);
    expect(bounds.max.z, key).toBeCloseTo(object.y / tileSize - 0.5);
    expect((bounds.min.x + bounds.max.x) / 2, key).toBeCloseTo(object.x / tileSize - 0.5);
    expect(size.z / size.x, key).toBeGreaterThan(0.13);
    expect(size.y / size.x, key).toBeGreaterThan(0.08);
    const depths = new Set<number>();
    model.traverse((child) => {
      if (child instanceof Mesh) depths.add(Math.round(child.matrixWorld.elements[14]! * 100));
    });
    expect(depths.size, key).toBeGreaterThan(2);
  }
});
test('非表示の名所と未登録の印は配置しない', () => {
  expect(placeLandmark({ ...landmarks[0]!, visible: false })).toBeUndefined();
  expect(placeLandmark({ ...landmarks[0]!, name: 'unknown' })).toBeUndefined();
});

test('名所の立体範囲に入る背景パーツを除き、周囲の背景を残す', () => {
  const scene = new Scenery();
  const { occupied, bounds } = buildLandmarks(scene);
  const count = (group: ReturnType<typeof buildVegetation>) =>
    group.children.reduce((sum, mesh) => sum + (mesh instanceof InstancedMesh ? mesh.count : 0), 0);
  const before = count(buildVegetation(occupied, []));
  const after = count(buildVegetation(occupied, bounds));
  expect(bounds).toHaveLength(60);
  expect(after).toBeGreaterThan(0);
  expect(after).toBeLessThan(before);
});

test('背景パーツの幅・奥行き・高さを比較する', () => {
  const prop = new Scenery();
  prop.put(new BoxGeometry(), 0xffffff, 0, 1, 0, 1, 2, 1);
  expect(prop.intersects([new Box3(new Vector3(0.4, 0.5, 0.4), new Vector3(2, 2, 2))])).toBe(true);
  expect(prop.intersects([new Box3(new Vector3(0.4, 2.1, 0.4), new Vector3(2, 3, 2))])).toBe(false);
});

test.each(regionIds.filter((id) => id !== 'aomori'))(
  '%s の全名所が原図と同じ接地点・幅・向きに収まる',
  (id) => {
    const region = createField(id);
    for (const object of region.landmarks) {
      const placed = placeLandmark(object, region);
      expect(placed, object.name).toBeDefined();
      const { model, width, ground } = placed!;
      const bounds = new Box3().setFromObject(model);
      const size = bounds.getSize(new Vector3());
      expect(size.x, object.name).toBeCloseTo(width);
      expect(size.y, object.name).toBeGreaterThan(0);
      expect(size.z, object.name).toBeGreaterThan(0);
      expect(bounds.min.y, object.name).toBeCloseTo(ground);
      expect(bounds.max.z, object.name).toBeCloseTo(object.y / region.tileSize - 0.5);
      expect((bounds.min.x + bounds.max.x) / 2, object.name).toBeCloseTo(object.x / region.tileSize - 0.5);
    }
  },
);
