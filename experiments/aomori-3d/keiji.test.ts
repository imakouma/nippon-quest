import { Box3, Mesh, Vector3 } from 'three';
import { expect, test } from 'vitest';
import kyoto from '../../maps/kyoto-field.json';
import shiga from '../../maps/shiga-field.json';
import { keijiModel } from './keiji';

test.each([kyoto, shiga])('京滋の原図の全名所に、元寸法を適用できる立体がある (%#)', (map) => {
  const objects = map.layers.find((layer) => layer.name === 'real-world-landmarks')!.objects!;
  expect(new Set(objects.map((o) => o.name)).size).toBe(map === kyoto ? 60 : 70);
  for (const { name } of objects) {
    const group = keijiModel(name);
    expect(group, name).toBeDefined();
    expect(group!.scale.toArray(), name).toEqual([1, 1, 1]);
    const size = new Box3().setFromObject(group!).getSize(new Vector3());
    expect(size.z / size.x, name).toBeGreaterThan(0.13);
    expect(size.y / size.x, name).toBeGreaterThan(0.08);
    const depth = new Set<number>();
    group!.traverse((child) => {
      if (child instanceof Mesh) depth.add(Math.round(child.matrixWorld.elements[14]! * 100));
    });
    expect(depth.size, name).toBeGreaterThan(2);
  }
});

test('清水の舞台は柱の上に張り出し、千本鳥居の中央は奥まで開く', () => {
  const hall = keijiModel('kyoto-kyoto-city-01')!;
  const stage = new Box3().setFromObject(hall.getObjectByName('stage')!);
  const pillar = new Box3().setFromObject(hall.getObjectByName('post')!);
  expect(stage.min.y).toBeCloseTo(pillar.max.y);
  expect(stage.max.z).toBeGreaterThan(pillar.max.z);
  const gates = keijiModel('kyoto-kyoto-city-04')!;
  const line = new Set<number>();
  gates.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const box = new Box3().setFromObject(part);
    if (box.min.y < 1 && box.max.y > 1) {
      expect(box.min.x * box.max.x).toBeGreaterThan(0);
      line.add(box.min.z);
    }
  });
  expect(line.size).toBeGreaterThanOrEqual(5);
});

test('金閣と銀閣は階数が異なり、彦根城に両端の破風がある', () => {
  for (const [id, tiers] of [
    ['kyoto-kyoto-city-02', 3],
    ['kyoto-kyoto-city-03', 2],
  ] as const) {
    expect(keijiModel(id)!.children.filter((child) => child.name === 'storey')).toHaveLength(tiers);
  }
  expect(keijiModel('shiga-koto-01')!.children.filter((child) => child.name === 'gable')).toHaveLength(2);
  for (const id of ['shiga-koto-11', 'shiga-otsu-1', 'kyoto-forest-13', 'kyoto-kyoto-city-00', 'constructor'])
    expect(keijiModel(id)).toBeUndefined();
});
