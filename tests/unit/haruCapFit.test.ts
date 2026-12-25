import { MeshStandardMaterial, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { createHair } from '../../src/rendering/aomoriAvatar/hair';

it('keeps hair above the cap band inside the crown', () => {
  const hair = createHair(new MeshStandardMaterial(), '#754a28', 0, '#ed5757');
  const crown = hair.children[0]!;
  hair.updateMatrixWorld(true);
  const positions = hair.geometry.getAttribute('position');
  const point = new Vector3();
  let aboveBand = 0;
  let outerRadius = 0;
  for (let i = 0; i < positions.count; i++) {
    point.fromBufferAttribute(positions, i);
    if (point.y < crown.position.y) continue;
    aboveBand++;
    outerRadius = Math.max(outerRadius, crown.worldToLocal(point).length());
  }
  expect(aboveBand).toBeGreaterThan(100);
  expect(outerRadius).toBeLessThan(0.94);
});
