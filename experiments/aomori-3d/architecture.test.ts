import { bridgeSites } from './bridgeSites';
import { Box3, BoxGeometry, InstancedMesh, Matrix4, Mesh, Vector3 } from 'three';
import { expect, test, vi } from 'vitest';
import { createField } from './fieldModel';
import { isInset, regionIds } from './regions';
import { ROAD_TILE } from '../../src/core/world/ground';
import { landmarks, tileSize, tileAt } from './field';
import { buildBuildings, bindSignStars } from './buildings';
import { buildLandmarks, placeLandmark } from './landmarks';
import { buildVegetation, Scenery } from './scenery';

test('青森の全名所が立体で、指定された位置と地面または水面にそろう', () => {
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
    const site = bridgeSites[key];
    expect(bounds.max.z, key).toBeCloseTo(site ? site[1] + size.z / 2 : object.y / tileSize - 0.5);
    expect((bounds.min.x + bounds.max.x) / 2, key).toBeCloseTo(site?.[0] ?? object.x / tileSize - 0.5);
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

test('青森の山車は台座ごと建物と別のグループにまとめる', () => {
  const buildings = new Scenery();
  const floats = new Scenery();
  const buildingModels = vi.spyOn(buildings, 'model');
  const floatModels = vi.spyOn(floats, 'model');
  buildLandmarks(buildings, floats);
  const names = floatModels.mock.calls.map(([model]) => model.name).sort();
  expect(names).toEqual([
    'aomori-hirosaki-neputa',
    'aomori-nebuta',
    'aomori-sansha-dashi',
    'aomori-tachineputa',
  ]);
  const buildingNames = buildingModels.mock.calls.map(([model]) => model.name);
  expect(buildingNames).toContain('aomori-tachineputa-hall');
  expect(buildingNames.filter((name) => names.includes(name))).toEqual([]);
});

test('名所の立体範囲に入る背景パーツを除き、周囲の背景を残す', () => {
  const scene = new Scenery();
  const { occupied, bounds } = buildLandmarks(scene, new Scenery());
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
  const { occupied, bounds } = buildLandmarks(scene, new Scenery());
  const buildings = buildBuildings(scene);
  const obstacles = [...bounds, ...buildings];
  const signs = [new Vector3(41, 0.79, 87 - 0.19), new Vector3(44, 0.79, 86 - 0.19)];
  const signBounds = buildings.filter((bound) =>
    signs.some(({ x, z }) => x >= bound.min.x && x <= bound.max.x && z >= bound.min.z && z <= bound.max.z),
  );
  expect(signBounds.length).toBeGreaterThanOrEqual(2);
  // The approach to the Nebuta sign is now a clear road across the ledge.
  const nebuta = buildings.find(({ min, max }) => min.x < 68 && max.x > 68 && min.z < 63.81 && max.z > 63.81);
  expect(nebuta).toBeDefined();
  expect([tileAt(68, 65), tileAt(68, 66)]).toEqual([ROAD_TILE, ROAD_TILE]);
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
  const vegetation = buildVegetation(occupied, obstacles);
  expect(overlaps(vegetation, obstacles)).toBe(false);
  // The ridge east of the Sannai tower continues past its overhanging decks.
  for (let z = 53; z <= 57; z++) {
    const cell = new Box3(new Vector3(52.9, 0, z - 0.1), new Vector3(53.1, 5, z + 0.1));
    expect(overlaps(vegetation, [cell]), `ridge at 53,${z}`).toBe(true);
  }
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
      const site = bridgeSites[object.name];
      expect(bounds.max.z, object.name).toBeCloseTo(
        site ? site[1] + size.z / 2 : object.y / region.tileSize - 0.5,
      );
      expect((bounds.min.x + bounds.max.x) / 2, object.name).toBeCloseTo(
        site?.[0] ?? object.x / region.tileSize - 0.5,
      );
    }
  },
);

test('全都道府県の本編でイベント看板の星を更新でき、開閉する宝箱に固定模型が重ならない', () => {
  for (const id of regionIds.filter((id) => !isInset(id))) {
    const source = createField(id);
    const objects = source.objects.filter((o) => o.type === 'chest' || o.type === 'specialty');
    const props = new Scenery();
    expect(buildBuildings(props, { ...source, objects }, [], true), id).toHaveLength(objects.length);
    expect(props.bounds().isEmpty(), id).toBe(true);
    const events = source.objects.filter((o) =>
      source.area.events.some((event) => event.trigger.objectName === o.name),
    );
    expect(events.length, id).toBeGreaterThan(0);
    buildBuildings(props, { ...source, objects: events }, [], true);
    const sync = bindSignStars(props.finish());
    for (const event of events) {
      expect(sync(event.x / source.tileSize, event.y / source.tileSize, 'fld.sign.done'), event.name).toBe(
        true,
      );
    }
  }
});

test('立体看板のあるマスだけ星の色を同期し、未挑戦の！は残す', () => {
  const ground = new Scenery();
  buildBuildings(ground);
  const group = ground.finish();
  const sync = bindSignStars(group);
  expect(sync(41, 87, 'fld.sign')).toBe(true);
  expect(sync(41, 87, 'fld.chest')).toBe(false);
  expect(sync(-1, -1, 'fld.sign')).toBe(false);
  const versions = () =>
    group.children
      .filter((c) => c instanceof InstancedMesh)
      .map((c) => c.instanceColor?.version ?? 0)
      .reduce((a, b) => a + b, 0);
  const before = versions();
  expect(sync(41, 87, 'fld.sign.todo')).toBe(true);
  expect(sync(41, 87, 'fld.sign.todo')).toBe(true);
  expect(versions()).toBe(before + 1);
  expect(sync(41, 87, 'fld.sign.done')).toBe(true);
  expect(versions()).toBe(before + 2);
});
