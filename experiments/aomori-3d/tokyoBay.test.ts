import { Box3, Mesh, Vector3 } from 'three';
import { expect, test } from 'vitest';
import tokyo from '../../maps/tokyo-field.json';
import islands from '../../maps/tokyo-enclave.json';
import kanagawa from '../../maps/kanagawa-field.json';
import { tokyoBayModel } from './tokyoBay';

test('東京の本土・島しょと神奈川の全名所に奥行きのある立体が割り当たる', () => {
  const ids = [tokyo, islands, kanagawa].flatMap((map) =>
    map.layers.find((layer) => layer.name === 'real-world-landmarks')!.objects!.map((marker) => marker.name),
  );
  expect(new Set(ids).size).toBe(130);
  for (const id of ids) {
    const model = tokyoBayModel(id);
    expect(model, id).toBeDefined();
    const size = new Box3().setFromObject(model!).getSize(new Vector3());
    expect(size.z / size.x, id).toBeGreaterThan(0.13);
    expect(size.y / size.x, id).toBeGreaterThan(0.08);
    const depths = new Set<number>();
    model!.traverse((part) => {
      if (part instanceof Mesh) depths.add(Math.round(part.matrixWorld.elements[14]! * 100));
    });
    expect(depths.size, id).toBeGreaterThan(2);
  }
  for (const id of ['tokyo-central-11', 'tokyo-east-00', 'kanagawa-hakone-1', 'tokyo-west-01', 'toString'])
    expect(tokyoBayModel(id)).toBeUndefined();
});

test('展望塔と鉄塔のシルエットは低い駅舎や体育館と区別できる', () => {
  const aspect = (id: string) => {
    const size = new Box3().setFromObject(tokyoBayModel(id)!).getSize(new Vector3());
    return size.y / size.x;
  };
  expect(aspect('tokyo-east-01')).toBeGreaterThan(2.5);
  expect(aspect('tokyo-central-05')).toBeGreaterThan(1.5);
  expect(aspect('tokyo-central-01')).toBeLessThan(0.8);
  expect(aspect('tokyo-west-north-05')).toBeLessThan(0.8);
});
