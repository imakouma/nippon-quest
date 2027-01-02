import { Box3, Mesh, type Object3D, Vector3 } from 'three';
import { createHash } from 'node:crypto';
import { expect } from 'vitest';

/** Compare actual shapes and mesh transforms, not names, UUIDs, or thumbnail URLs. */
export function geometryOf(model: Object3D | undefined, id: string, withPaint = true) {
  expect(model, id).toBeDefined();
  const bounds = new Box3().setFromObject(model!, true).getSize(new Vector3());
  expect(
    bounds.toArray().every((n) => Number.isFinite(n) && n > 0.01),
    id,
  ).toBe(true);
  const pieces: string[] = [];
  model!.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const color = withPaint ? part.material.color?.getHex() : '';
    pieces.push(
      [
        part.geometry.type,
        part.geometry.attributes.position.count,
        color,
        ...part.matrixWorld.elements.map((n) => n.toFixed(4)),
      ].join(','),
    );
  });
  expect(pieces.length, id).toBeGreaterThan(1);
  return createHash('sha256').update(pieces.join('|')).digest('hex');
}
