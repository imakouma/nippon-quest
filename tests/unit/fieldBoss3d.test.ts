import { Box3, Color, Raycaster, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { createFieldBoss } from '../../src/rendering/aomoriAvatar/fieldBoss';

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
