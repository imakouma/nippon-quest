import { Box3, Mesh, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { landmarks, tileSize } from './field';
import { placeLandmark } from './landmarks';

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
