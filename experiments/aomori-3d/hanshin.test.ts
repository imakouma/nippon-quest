import { Box3, Mesh, Vector3 } from 'three';
import { expect, test } from 'vitest';
import osaka from '../../maps/osaka-field.json';
import hyogo from '../../maps/hyogo-field.json';
import { hanshinModel } from './hanshin';

test.each([
  [osaka, 64],
  [hyogo, 60],
] as const)('阪神の原図の全名所が立体で、回転しても奥行きがある (%#)', (map, count) => {
  const markers = map.layers.find((l) => l.name === 'real-world-landmarks')!.objects!;
  expect(new Set(markers.map((m) => m.name)).size).toBe(count);
  for (const { name } of markers) {
    const m = hanshinModel(name);
    expect(m, name).toBeDefined();
    const size = new Box3().setFromObject(m!).getSize(new Vector3());
    expect(size.x, name).toBeGreaterThan(0);
    expect.soft(size.y / size.x, name).toBeGreaterThan(0.08);
    expect.soft(size.z / size.x, name).toBeGreaterThan(0.13);
    const depths = new Set<number>();
    m!.traverse((part) => {
      if (part instanceof Mesh) depths.add(Math.round(part.matrixWorld.elements[14]! * 100));
    });
    expect.soft(depths.size, name).toBeGreaterThan(2);
  }
});

test('大阪と神戸の出発点付近では建物の輪郭が重複しない', () => {
  for (const [district, count] of [
    ['osaka-city', 12],
    ['hyogo-kobe', 10],
  ] as const) {
    const outlines = Array.from({ length: count }, (_, i) => {
      const m = hanshinModel(district + '-' + String(i + 1).padStart(2, '0'))!;
      return new Box3()
        .setFromObject(m)
        .getSize(new Vector3())
        .toArray()
        .map((v) => v.toFixed(2))
        .join(',');
    });
    expect(new Set(outlines).size).toBe(count);
  }
  for (const id of ['osaka-city-13', 'hyogo-kobe-1', 'hyogo-awaji-00', 'kyoto-kyoto-city-01', 'constructor'])
    expect(hanshinModel(id)).toBeUndefined();
});

test('大阪城には金の鯱、姫路城には小天守、神戸港には交差する鉄骨がある', () => {
  expect(hanshinModel('osaka-city-01')!.getObjectByName('shachi')).toBeDefined();
  expect(hanshinModel('hyogo-harima-01')!.getObjectByName('koten-shu')).toBeDefined();
  const tower = hanshinModel('hyogo-kobe-01')!;
  const braces = tower.children.filter((o) => o.name === 'lattice');
  expect(braces.length).toBeGreaterThanOrEqual(16);
  expect(braces.some((b) => b.quaternion.x > 0)).toBe(true);
  expect(braces.some((b) => b.quaternion.x < 0)).toBe(true);
});
