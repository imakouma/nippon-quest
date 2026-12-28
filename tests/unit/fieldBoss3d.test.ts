import { Box3, Color, Raycaster, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { animateFieldBoss, createFieldBoss } from '../../src/rendering/aomoriAvatar/fieldBoss';

test('the Nebuta field lord has feet on the ground and a red mask below its blue helmet', () => {
  const boss = createFieldBoss('aomori-nebuta-musha')!;
  const bounds = new Box3().setFromObject(boss);
  expect(bounds.min.y).toBeCloseTo(0);
  expect(bounds.max.y).toBeCloseTo(1.9);
  expect(bounds.max.z - bounds.min.z).toBeGreaterThan(0.8);

  const colors = boss.geometry.getAttribute('color');
  function frontColor(x: number, y: number) {
    const ray = new Raycaster(new Vector3(x, y, 3), new Vector3(0, 0, -1));
    const face = ray.intersectObject(boss)[0]!.face!;
    return new Color().fromBufferAttribute(colors, face.a).getHex();
  }
  expect(frontColor(0.33, 1.06)).toBe(0xef4228);
  expect(frontColor(0, 1.47)).toBe(0x174d99);
});

test('an unknown monster can use the normal field fallback', () => {
  expect(createFieldBoss('unknown')).toBeUndefined();
});

test.each([
  'hokkaido-dodeka-melon',
  'tokyo-kagayakiriko',
  'osaka-takoyaki-sencho',
  'okinawa-niji-kurage',
  'aichi-midboss-tokoname-neko',
  'kochi-boss-kuroshio-kujira',
  'miyagi-lastboss-date-masamune',
])('%s uses a grounded, solid model', (id) => {
  const mesh = createFieldBoss(id)!;
  const bounds = new Box3().setFromObject(mesh);
  expect(bounds.min.y).toBeCloseTo(0, 3);
  expect(bounds.max.y).toBeCloseTo(1.9, 3);
  expect(bounds.max.z - bounds.min.z).toBeGreaterThan(0.3);
});

test('breathing and a shifting stance leave both feet planted', () => {
  const mesh = createFieldBoss('aomori-nebuta-musha')!;
  mesh.position.set(2, 1, 3);
  animateFieldBoss(mesh, 400, 16, undefined);
  const foot = new Vector3(0.3, 0, 0.2).applyMatrix4(mesh.matrix);
  const head = new Vector3(0, 1.5, 0).applyMatrix4(mesh.matrix);
  animateFieldBoss(mesh, 1200, 16, undefined);
  expect(new Vector3(0.3, 0, 0.2).applyMatrix4(mesh.matrix)).toEqual(foot);
  expect(new Vector3(0, 1.5, 0).applyMatrix4(mesh.matrix).distanceTo(head)).toBeGreaterThan(0.015);
  animateFieldBoss(mesh, 1200, 16, undefined, true);
  expect(new Vector3(0, 1.5, 0).applyMatrix4(mesh.matrix)).toEqual(new Vector3(2, 2.5, 3));
});

test('turning takes the short arc across the angle seam at either frame rate', () => {
  const mesh = createFieldBoss('aomori-nebuta-musha')!;
  const start = Math.PI - 0.1;
  const target = -Math.PI + 0.1;
  mesh.rotation.y = start;
  animateFieldBoss(mesh, 32, 32, target);
  const turned = mesh.rotation.y;
  expect(turned).toBeGreaterThan(start);
  expect(turned).toBeLessThan(Math.PI + 0.1);
  mesh.rotation.y = start;
  animateFieldBoss(mesh, 16, 16, target);
  animateFieldBoss(mesh, 32, 16, target);
  expect(mesh.rotation.y).toBeCloseTo(turned, 10);
});
