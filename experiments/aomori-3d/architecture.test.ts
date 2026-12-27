import { Box3, BoxGeometry, InstancedMesh, Matrix4, Mesh, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { createField } from './fieldModel';
import { regionIds } from './regions';
import { landmarks, tileSize } from './field';
import { buildBuildings } from './buildings';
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

test('弘前の看板を含む全模型に木や岩がめり込まない', () => {
  const scene = new Scenery();
  const { occupied, bounds } = buildLandmarks(scene);
  const buildings = buildBuildings(scene);
  const obstacles = [...bounds, ...buildings];
  const signs = [new Vector3(41, 0.79, 87 - 0.19), new Vector3(44, 0.79, 86 - 0.19)];
  const signBounds = buildings.filter((bound) =>
    signs.some(({ x, z }) => x >= bound.min.x && x <= bound.max.x && z >= bound.min.z && z <= bound.max.z),
  );
  expect(signBounds.length).toBeGreaterThanOrEqual(2);
  // A tree on the next row used to hide the star from the normal camera.
  const nebuta = buildings.find(({ min, max }) => min.x < 68 && max.x > 68 && min.z < 63.81 && max.z > 63.81);
  expect(nebuta?.max.z).toBeGreaterThanOrEqual(64.7);
  const matrix = new Matrix4();
  const part = new Box3();
  function overlaps(group: ReturnType<typeof buildVegetation>, targets: readonly Box3[]) {
    for (const mesh of group.children) {
      if (!(mesh instanceof InstancedMesh)) continue;
      mesh.geometry.computeBoundingBox();
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        part.copy(mesh.geometry.boundingBox!).applyMatrix4(matrix);
        if (targets.some((bound) => bound.intersectsBox(part))) return true;
      }
    }
    return false;
  }
  expect(overlaps(buildVegetation(occupied, bounds), signBounds)).toBe(true);
  expect(overlaps(buildVegetation(occupied, obstacles), obstacles)).toBe(false);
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
