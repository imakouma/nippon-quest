import { Box3, Color, Mesh, Raycaster, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { createTownResident } from '../../experiments/aomori-3d/townResident';

test('the ferryman wears the town-npcs/07 peaked cap from every harbor approach', () => {
  const { root } = createTownResident('ferry');
  const head = root.getObjectByName('head');
  if (!(head instanceof Mesh)) throw new Error('missing ferry head');
  const face = new Mesh(head.geometry, head.material);
  const ray = new Raycaster();
  function surface(x: number, y: number, z: number) {
    ray.set(new Vector3(x, y, z), new Vector3(-x, 0, -z).normalize());
    const hit = ray.intersectObject(face, false)[0]!;
    return new Color().fromBufferAttribute(face.geometry.getAttribute('color'), hit.face!.a).getHex();
  }
  for (const [x, z] of [
    [60, 0],
    [-60, 0],
    [0, 60],
    [0, -60],
  ] as const) {
    expect(surface(x, 41, z)).toBe(0xfff3e9);
  }
  expect(surface(0, 18, 60)).toBe(0x282338);
  expect(surface(0, 29, 60)).toBe(0xf6b74c);
});

test('the ferryman turns to talk and breathes without sliding either foot', () => {
  const { root, animate } = createTownResident('ferry');
  const head = root.getObjectByName('head')!;
  const soles = ['leftAnkle', 'rightAnkle'].map((name) => root.getObjectByName(name)!);
  animate(0, 0, false, -Math.PI / 2);
  expect(root.rotation.y).toBeCloseTo(-Math.PI / 2);
  const heights = [];
  for (let frame = 1; frame <= 60; frame++) {
    animate(frame / 60, 0, false, Math.PI);
    root.updateMatrixWorld();
    heights.push(head.getWorldPosition(new Vector3()).y);
    for (const foot of soles) {
      expect(new Box3().setFromObject(foot, true).min.y).toBeCloseTo(0, 4);
    }
  }
  expect(Math.cos(root.rotation.y)).toBeCloseTo(-1);
  expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(0.001);
});
