import { Box3, BoxGeometry, Group, Scene, InstancedMesh, Matrix4, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { createFieldBoss } from '../../src/rendering/aomoriAvatar/fieldBoss';
import { placeBoss, residentPlacement, turningRadius } from './actorClearance';
import { buildBuildings } from './buildings';
import { createField } from './fieldModel';
import { buildLandmarks } from './landmarks';
import { northernBuildings } from './northernTown';
import { areas, regionIds } from './regions';
import { buildVegetation, Scenery } from './scenery';
import { dungeonPlan } from './dungeon/plan';
import { gorgeStone } from './dungeon/gorge';

import { mountChests } from './dungeon/treasure';
import { walkDungeons } from '../../src/shared/walkDungeons';

function checkBoss(
  id: string,
  x: number,
  y: number,
  z: number,
  scenery: ReturnType<Scenery['finish']>[],
  props: Box3[] = [],
) {
  const boss = createFieldBoss(id)!;
  boss.position.set(x, y, z);
  placeBoss(boss, scenery, props);
  expect(Math.round(boss.position.x)).toBe(x);
  expect(Math.round(boss.position.z)).toBe(z);
  expect(boss.position.y).toBe(y);
  const reach = turningRadius(boss) * boss.scale.x;
  for (const box of props) {
    if (box.min.y > y + 1.96 || box.max.y < y) continue;
    const point = box.clampPoint(boss.position, new Vector3());
    expect(Math.hypot(point.x - boss.position.x, point.z - boss.position.z), id).toBeGreaterThan(reach);
  }
  const part = new Box3(),
    matrix = new Matrix4();
  for (const group of scenery)
    for (const mesh of group.children) {
      if (!(mesh instanceof InstancedMesh)) continue;
      mesh.geometry.computeBoundingBox();
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        part.copy(mesh.geometry.boundingBox!).applyMatrix4(matrix);
        if (part.min.y > y + 1.96 || part.max.y < y + 0.015) continue;
        const nearest = part.clampPoint(boss.position, new Vector3());
        if (Math.hypot(nearest.x - boss.position.x, nearest.z - boss.position.z) < reach)
          throw Error(id + ' ' + JSON.stringify(part));
      }
    }
}

test.each(regionIds)('%s の主が一周しても建物や木・岩・看板・宝箱に入らない', (id) => {
  const f = createField(id),
    world = new Scenery(),
    fixtures = new Scenery();
  const { occupied, bounds } = buildLandmarks(world, fixtures, f);
  const props: Box3[] = [];
  const plants = buildVegetation(occupied, [...bounds, ...buildBuildings(world, f, bounds, true, props)], f);
  const items = f.objects
    .filter((o) => o.type === 'chest' || o.type === 'specialty')
    .map((o) => ({ id: o.name, x: o.x / f.tileSize, z: o.y / f.tileSize }));
  props.push(...mountChests(new Scene(), items, () => {}, f.height, bounds).chestBounds);
  const scenery = [world.finish(), fixtures.finish(), plants];
  for (const o of f.objects) {
    if (o.type !== 'midboss' && o.type !== 'regionBoss') continue;
    const region = o.properties?.find((p) => p.name === 'region')?.value;
    const monster =
      o.type === 'midboss' ? f.area.midBoss : f.area.regions.find((r) => r.id === region)?.boss?.monsterId;
    const x = o.x / f.tileSize,
      z = o.y / f.tileSize;
    checkBoss(monster!, x, f.height(x, z), z, scenery, props);
  }
});

test('茨城の洞窟の主と両側の岩壁に隙間がある', () => {
  const plan = dungeonPlan('ibaraki');
  checkBoss('ibaraki-boss-tsukuba-gama-o', plan.boss.x, 0, plan.boss.z, [gorgeStone(plan).walls]);
});

test('秋田の店先の段差と北海道のひさしに住人が入り込まない', () => {
  const world = new Scenery();
  northernBuildings(world, 'akita');
  expect(world.intersects([new Box3(new Vector3(12.7, 0, 17.69), new Vector3(13.3, 0.19, 18.31))])).toBe(
    false,
  );
  const city = new Scenery();
  northernBuildings(city, 'hokkaido');
  const place = residentPlacement(city.finish());
  const position = new Vector3(30, 0, 29);
  place(position);
  // The new workshop leaves the keeper's original spot clear.
  expect(position.toArray()).toEqual([30, 0, 29]);
  expect(
    city.intersects([
      new Box3().setFromCenterAndSize(position.clone().setY(0.95), new Vector3(0.98, 1.9, 0.98)),
    ]),
  ).toBe(false);
});

test('建物を別の描画グループに分けても、張り出したひさしから住人を同じマス内で離す', () => {
  const buildings = new Scenery();
  buildings.put(new BoxGeometry(), 0xffffff, 30, 1.7, 28.1, 2, 0.2, 1);
  const town = new Group();
  town.add(buildings.finish());
  const position = new Vector3(30, 0, 29);
  residentPlacement(town)(position);
  expect(position.z).toBeCloseTo(29.12);
  expect(Math.round(position.z)).toBe(29);
});

test.each(walkDungeons)('%s の通常・裏ステージで主が開閉どちらの宝箱にも入らない', (id) => {
  for (const secret of [false, true]) {
    const plan = dungeonPlan(id, secret);
    const scene = new Scene();
    const api = mountChests(scene, plan.chests, () => {});
    const area = areas[id].area;
    checkBoss(secret ? area.secret.boss : area.boss, plan.boss.x, 0, plan.boss.z, [], api.chestBounds);
    for (const [i, c] of plan.chests.entries()) {
      const root = scene.getObjectByName(c.id)!;
      for (const open of [false, true]) {
        api.setChest(c.x, c.z, open);
        expect(api.chestBounds[i]!.containsBox(new Box3().setFromObject(root))).toBe(true);
      }
    }
  }
});
