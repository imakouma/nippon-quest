import { Box3, Mesh, Vector3 } from 'three';
import { expect, test } from 'vitest';
import aichi from '../../maps/aichi-field.json';
import gifu from '../../maps/gifu-field.json';
import mie from '../../maps/mie-field.json';
import { tokaiModel } from './tokai';

test.each([
  [aichi, 70],
  [gifu, 60],
  [mie, 60],
] as const)('東海の原図にある全地点の模型に立体の奥行きがある (%#)', (map, count) => {
  const markers = map.layers.find((l) => l.name === 'real-world-landmarks')!.objects!;
  expect(new Set(markers.map((m) => m.name)).size).toBe(count);
  for (const { name } of markers) {
    const model = tokaiModel(name);
    expect(model, name).toBeDefined();
    const size = new Box3().setFromObject(model!).getSize(new Vector3());
    expect.soft(size.x, name).toBeGreaterThan(0);
    expect.soft(size.y / size.x, name).toBeGreaterThan(0.08);
    expect.soft(size.z / size.x, name).toBeGreaterThan(0.13);
    const depths = new Set<number>();
    model!.traverse((part) => {
      if (part instanceof Mesh) depths.add(Math.round(part.matrixWorld.elements[14]! * 100));
    });
    expect.soft(depths.size, name).toBeGreaterThan(2);
  }
});

test('城の天守・御殿・隅櫓、名古屋の名所と白川郷の主屋を別の形で描き分ける', () => {
  for (const [district, count] of [
    ['aichi-nagoya', 10],
    ['gifu-hida', 3],
    ['mie-iseshima', 6],
  ] as const) {
    const profiles = Array.from({ length: count }, (_, i) => {
      const m = tokaiModel(district + '-' + String(i + 1).padStart(2, '0'))!;
      return new Box3()
        .setFromObject(m)
        .getSize(new Vector3())
        .toArray()
        .map((n) => n.toFixed(3))
        .join(',');
    });
    expect(new Set(profiles).size, district).toBe(count);
  }
  for (const id of ['aichi-nagoya-1', 'gifu-hida-13', 'mie-iseshima-00', 'shizuoka-west-01', 'constructor'])
    expect(tokaiModel(id)).toBeUndefined();
});
