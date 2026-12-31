import { describe, expect, it } from 'vitest';
import { appleTreeFrame, shouldRenderTerrainProp } from '../../src/rendering/overworld/terrainMeshGeometry';

describe('terrain props', () => {
  it('thins decorative props without hiding blocked props', () => {
    expect(shouldRenderTerrainProp(1, 0, false)).toBe(false);
    expect(shouldRenderTerrainProp(1, 0, true)).toBe(true);
    expect(shouldRenderTerrainProp(2, 0, false)).toBe(true);
  });

  it('uses all four apple tree frames on the orchard checkerboard', () => {
    const frames = new Set<number>();
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) if (shouldRenderTerrainProp(x, y, false)) frames.add(appleTreeFrame(x, y));
    expect([...frames].sort()).toEqual([0, 1, 2, 3]);
  });
});
