import { Box3, Mesh, Vector3 } from 'three';
import { expect, test } from 'vitest';
import niigata from '../../maps/niigata-field.json';
import sado from '../../maps/niigata-enclave.json';
import toyama from '../../maps/toyama-field.json';
import ishikawa from '../../maps/ishikawa-field.json';
import fukui from '../../maps/fukui-field.json';
import { hokurikuModel } from './hokuriku';

test.each([niigata, sado, toyama, ishikawa, fukui])(
  '北陸・佐渡の原図の名所がすべて奥行きのある立体になる (%#)',
  (map) => {
    const markers = map.layers.find((l) => l.name === 'real-world-landmarks')!.objects!;
    expect(new Set(markers.map((m) => m.name)).size).toBe(map === sado ? 10 : 60);
    for (const { name } of markers) {
      const m = hokurikuModel(name);
      expect(m, name).toBeDefined();
      // Placement computes the model bounds before applying the atlas scale to its root.
      expect(m!.scale.toArray(), name).toEqual([1, 1, 1]);
      const size = new Box3().setFromObject(m!).getSize(new Vector3());
      expect(size.z / size.x, name).toBeGreaterThan(0.13);
      expect(size.y / size.x, name).toBeGreaterThan(0.08);
      const depth = new Set<number>();
      m!.traverse((child) => {
        if (child instanceof Mesh) depth.add(Math.round(child.matrixWorld.elements[14]! * 100));
      });
      expect(depth.size, name).toBeGreaterThan(2);
    }
  },
);
test('原図の地区・識別子を厳密に使い、ほかの地方や存在しない番号に模型を置かない', () => {
  for (const id of [
    'niigata-constructor',
    'niigata-sado',
    'toyama-tonami-00',
    'toyama-kurobe-13',
    'fukui-tannan-1',
    'ishikawa-kanazawa-16',
    'tokyo-central-01',
    'constructor',
  ])
    expect(hokurikuModel(id), id).toBeUndefined();
});
test('雪の大谷に挟まれた道と、金沢駅の門の通り抜け部分を残す', () => {
  for (const id of ['toyama-tateyama-06', 'ishikawa-kanazawa-10']) {
    const site = hokurikuModel(id)!;
    const bounds = new Box3().setFromObject(site);
    const probe = bounds.getCenter(new Vector3());
    probe.y = bounds.min.y + (bounds.max.y - bounds.min.y) * 0.33;
    const supports = new Set<number>();
    site.traverse((child) => {
      if (!(child instanceof Mesh)) return;
      const box = new Box3().setFromObject(child);
      expect(box.containsPoint(probe), id).toBe(false);
      if (box.min.y < probe.y && box.max.y > probe.y)
        supports.add(Math.sign(child.matrixWorld.elements[12]!));
    });
    expect([...supports].sort()).toEqual([-1, 1]);
  }
});
