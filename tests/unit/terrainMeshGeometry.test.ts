import { describe, expect, it } from 'vitest';
import type { TerrainElevation } from '../../src/core/world/terrainElevation';
import { createField3dCamera } from '../../src/rendering/overworld/field3dProjection';
import {
  appleTreeFrame,
  buildTerrainGeometry,
  fieldPointForBillboard,
  isCliffFaceVisible,
  shouldRenderTerrainProp,
  orchardTreeDepth,
  terrainBrightnessBand,
  terrainPropObscuresBillboard,
} from '../../src/rendering/overworld/terrainMeshGeometry';

const elevation = (width: number, height: number, tiles: number[]): TerrainElevation => ({
  width,
  height,
  tiles,
});

describe('terrain mesh geometry', () => {
  it('uses the original palette at ground level and four brighter bands above it', () => {
    expect([0, 1, 2, 3, 4, 5].map(terrainBrightnessBand)).toEqual([0, 1, 2, 3, 4, 4]);
  });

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

  it('hides overlapping foreground terrain props and keeps nearby or background props', () => {
    const tree = { left: 40, right: 56, top: 20, bottom: 44 };
    const building = { depth: 80, bounds: { left: 37, right: 59, top: 12, bottom: 39 } };

    expect(terrainPropObscuresBillboard(88, tree, [building])).toBe(true);
    expect(terrainPropObscuresBillboard(72, tree, [building])).toBe(false);
    expect(
      terrainPropObscuresBillboard(88, tree, [{ ...building, bounds: { ...building.bounds, left: 56 } }]),
    ).toBe(false);
  });

  it('draws a tree behind the hero when its trunk overlaps the projected head', () => {
    const tree = { left: 40, right: 56, top: 20, bottom: 44 };
    const hero = { depth: 80, bounds: { left: 37, right: 59, top: 39, bottom: 88 } };

    expect(orchardTreeDepth(88, tree, hero)).toBe(79);
    expect(orchardTreeDepth(72, tree, hero)).toBe(72);
    expect(orchardTreeDepth(88, tree, { ...hero, bounds: { ...hero.bounds, top: 45 } })).toBe(88);
    expect(orchardTreeDepth(88, tree, null)).toBe(88);
  });

  it('recovers a raised billboard ground point without changing its stored 2D anchor', () => {
    const terrain = elevation(2, 3, [0, 0, 0, 0, 0, 4]);

    expect(fieldPointForBillboard(terrain, 16, 24, 24, 4)).toEqual({ x: 24, height: 16, z: 40 });
    expect(fieldPointForBillboard(terrain, 16, 24, 40)).toEqual({ x: 24, height: 16, z: 40 });
    expect(fieldPointForBillboard(terrain, 16, 8, 24)).toEqual({ x: 8, height: 0, z: 24 });
  });

  it('builds two textured triangles for each visible ground tile', () => {
    const geometry = buildTerrainGeometry([17, 18], elevation(2, 1, [0, 0]), 16, {
      x: 0,
      y: 0,
      width: 2,
      height: 1,
    });

    expect(geometry.tops).toHaveLength(4);
    expect(geometry.faces).toHaveLength(0);
  });

  it('gives a raised terrace a front and both readable corner faces', () => {
    const geometry = buildTerrainGeometry([17, 17, 17, 17, 17, 17], elevation(3, 2, [0, 4, 0, 0, 0, 0]), 16, {
      x: 0,
      y: 0,
      width: 3,
      height: 2,
    });

    expect(geometry.faces.filter((face) => face.side === 'south')).toHaveLength(8);
    expect(geometry.faces.filter((face) => face.side === 'east')).toHaveLength(8);
    expect(geometry.faces.filter((face) => face.side === 'west')).toHaveLength(8);
    expect(Math.max(...geometry.faces.flatMap((face) => face.vertices.map((vertex) => vertex.height)))).toBe(
      16,
    );
    expect(new Set(geometry.faces.flatMap((face) => face.vertices.map((vertex) => vertex.height)))).toEqual(
      new Set([0, 4, 8, 12, 16]),
    );
    expect(geometry.faces.filter((face) => face.side === 'south').map((face) => face.band)).toEqual([
      'top',
      'top',
      'middle',
      'middle',
      'middle',
      'middle',
      'bottom',
      'bottom',
    ]);
  });

  it('turns consecutive stair heights into separate real risers', () => {
    const geometry = buildTerrainGeometry([93, 93, 93, 93], elevation(1, 4, [4, 3, 2, 1]), 16, {
      x: 0,
      y: 0,
      width: 1,
      height: 4,
    });

    const risers = geometry.faces.filter((face) => face.side === 'south');
    expect(risers).toHaveLength(6);
    expect(risers.map((face) => face.band)).toEqual([
      'single',
      'single',
      'single',
      'single',
      'single',
      'single',
    ]);
    expect(new Set(risers.flatMap((face) => face.vertices.map((vertex) => vertex.height)))).toEqual(
      new Set([4, 8, 12, 16]),
    );
  });

  it('shows an elevated edge only from its low side', () => {
    const { faces } = buildTerrainGeometry(Array(6).fill(17), elevation(3, 2, [0, 4, 0, 0, 0, 0]), 16, {
      x: 0,
      y: 0,
      width: 3,
      height: 2,
    });
    const visibleSides = (targetX: number, targetZ: number) => {
      const camera = createField3dCamera({ targetX, targetZ, viewportHeight: 64 });
      return [...new Set(faces.filter((face) => isCliffFaceVisible(face, camera)).map((face) => face.side))];
    };
    expect(visibleSides(24, 8)).toEqual(['south']);
    expect(visibleSides(40, 8)).toEqual(['south', 'east']);
    expect(visibleSides(8, 8)).toEqual(['south', 'west']);
    expect(visibleSides(24, -40)).toEqual([]);
  });

  it('puts the rim on the high side of a drop and leaves the gradual steps open', () => {
    const { rims } = buildTerrainGeometry([17, 17, 17, 17], elevation(4, 1, [0, 4, 3, 2]), 16, {
      x: 0,
      y: 0,
      width: 4,
      height: 1,
    });
    expect(rims).toEqual([
      [
        { x: 16.5, height: 16, z: 0 },
        { x: 16.5, height: 16, z: 16 },
      ],
    ]);
  });
});
