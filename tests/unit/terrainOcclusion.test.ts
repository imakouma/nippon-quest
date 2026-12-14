import { describe, expect, it } from 'vitest';
import { createField3dCamera, projectField3dPoint } from '../../src/rendering/overworld/field3dProjection';
import { terrainOcclusionGroups } from '../../src/rendering/overworld/terrainOcclusion';

const elevated = [
  { x: 64, z: 32, height: 12 },
  { x: 80, z: 48, height: 4 },
  { x: 64, z: 48, height: 12 },
];
const ground = elevated.map((p) => ({ ...p, height: 0 }));
const far = elevated.map((p) => ({ ...p, x: p.x + 256 }));

describe('terrain occlusion groups', () => {
  it('omits ground-level tiles and keeps distant raised surfaces in different groups', () => {
    const groups = terrainOcclusionGroups(
      [
        {
          triangles: [ground, elevated, far].map((vertices) => ({ vertices })),
          faces: ['ground', 'near', 'far'],
        },
      ],
      16,
    );
    expect(groups.map((g) => g.triangles.map((t) => t.face))).toEqual([['near'], ['far']]);
  });

  it('contains every projected triangle vertex as the camera moves and zooms', () => {
    const [group] = terrainOcclusionGroups([{ triangles: [{ vertices: elevated }], faces: [0] }], 16);
    for (const targetX of [0, 72, 160])
      for (const targetZ of [-900, 32, 220])
        for (const viewportHeight of [90, 240]) {
          const camera = createField3dCamera({ targetX, targetZ, viewportHeight });
          group!.project(camera);
          for (const p of elevated) {
            const { x, y } = projectField3dPoint(p, camera);
            expect(x).toBeGreaterThanOrEqual(group!.left);
            expect(x).toBeLessThanOrEqual(group!.right);
            expect(y).toBeGreaterThanOrEqual(group!.top);
            expect(y).toBeLessThanOrEqual(group!.bottom);
          }
        }
  });
});
