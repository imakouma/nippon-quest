import { Box3, InstancedMesh, Matrix4, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { createFieldBoss } from '../../src/rendering/aomoriAvatar/fieldBoss';
import { placeBoss, residentPlacement, turningRadius } from './actorClearance';
import { buildBuildings } from './buildings';
import { createField } from './fieldModel';
import { buildLandmarks } from './landmarks';
import { northernBuildings } from './northernTown';
import { regionIds } from './regions';
import { buildVegetation, Scenery } from './scenery';
import { dungeonPlan } from './dungeon/plan';
import { gorgeStone } from './dungeon/gorge';

function checkBoss(id: string, x: number, y: number, z: number, scenery: ReturnType<Scenery['finish']>[]) {
  const boss = createFieldBoss(id)!;
  boss.position.set(x, y, z);
  placeBoss(boss, scenery);
  expect(Math.round(boss.position.x)).toBe(x);
  expect(Math.round(boss.position.z)).toBe(z);
  expect(boss.position.y).toBe(y);
  const reach = turningRadius(boss) * boss.scale.x;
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

test.each(regionIds)('%s の主が一周しても建物や木・岩に入らない', (id) => {
  const f = createField(id),
    world = new Scenery(),
    fixtures = new Scenery();
  const { occupied, bounds } = buildLandmarks(world, fixtures, f);
  const plants = buildVegetation(occupied, [...bounds, ...buildBuildings(world, f, bounds, true)], f);
  const scenery = [world.finish(), fixtures.finish(), plants];
  for (const o of f.objects) {
    if (o.type !== 'midboss' && o.type !== 'regionBoss') continue;
    const region = o.properties?.find((p) => p.name === 'region')?.value;
    const monster =
      o.type === 'midboss' ? f.area.midBoss : f.area.regions.find((r) => r.id === region)?.boss?.monsterId;
    const x = o.x / f.tileSize,
      z = o.y / f.tileSize;
    checkBoss(monster!, x, f.height(x, z), z, scenery);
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
  expect(position.z).toBeGreaterThan(29.05);
  expect(Math.round(position.z)).toBe(29);
  expect(
    city.intersects([
      new Box3().setFromCenterAndSize(position.clone().setY(0.95), new Vector3(0.98, 1.9, 0.98)),
    ]),
  ).toBe(false);
});
