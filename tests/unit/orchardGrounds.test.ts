import { expect, it, vi } from 'vitest';
import type { BackdropKind } from '../../src/rendering/battle/pixelArt';
import { grounds } from '../../src/rendering/orchardBattle/grounds';
import * as geometry from '../../src/rendering/orchardBattle/geometry';
import type { Model } from '../../src/rendering/orchardBattle/geometry';

// The shared orchard and distant landscape are large, static meshes. Exercise the
// new terrain builds without regenerating those thousands of trees and flowers.
vi.mock(import('../../src/rendering/orchardBattle/scenery'), async (original) => {
  const scenery = await original();
  const { model } = await import('../../src/rendering/orchardBattle/geometry');
  return { ...scenery, orchard: model, horizon: model, grasses: model };
});

it('builds a distinct, finite 3D landscape for every battle backdrop', () => {
  const kinds: BackdropKind[] = ['field', 'forest', 'farm', 'mountain', 'beach', 'shore', 'dungeon', 'boss'];
  const upload = (m: Model) => {
    expect(m.vertices.every(Number.isFinite)).toBe(true);
    expect(m.indices.length % 3).toBe(0);
    expect(m.indices.every((i) => i >= 0 && i < m.vertices.length / 9)).toBe(true);
    return { vao: {}, count: m.indices.length };
  };
  const layouts = new Set<string>();
  for (const kind of kinds) {
    const objects = grounds(kind, { upload, draw: vi.fn() });
    const materials = objects.map((o) => o.material);
    expect(materials.includes(8), kind).toBe(kind === 'beach' || kind === 'shore');
    expect(materials.includes(5), kind).toBe(kind !== 'dungeon' && kind !== 'boss');
    expect(
      objects.some((o) => (o.material === 1 || o.material === 7) && o.mesh.count > 0),
      kind,
    ).toBe(true);
    layouts.add(objects.map((o) => [o.material, o.mesh.count].join('/')).join(','));
  }
  expect(layouts.size).toBe(kinds.length);
});

it.each(['mountain', 'shore'] as const)(
  'keeps %s rocks clear of trees, including neighboring rocks',
  (kind) => {
    type Footprint = [x: number, z: number, radius: number];
    const trees: Footprint[] = [];
    const rocks: Footprint[] = [];
    const makeModel = geometry.model;
    const spy = vi.spyOn(geometry, 'model').mockImplementation(() => {
      const m = makeModel();
      const { rod, ell } = m;
      m.rod = (...args) => {
        const [color, [x, , z], , radius] = args;
        // Widest pine bough, or the roots extending 0.825 times the beech's size.
        if (color === '#285645') trees.push([x, z, radius]);
        if (color === '#92856d' && radius > 0.4) trees.push([x, z, (0.825 * radius) / 0.4]);
        rod(...args);
      };
      m.ell = (...args) => {
        const [, x, , z, rx, ry, rz, , , , sides] = args;
        if (sides === 6 || sides === 7) rocks.push([x, z, Math.max(rx, ry, rz)]);
        ell(...args);
      };
      return m;
    });
    try {
      grounds(kind, { upload: (m) => ({ vao: {}, count: m.indices.length }), draw: vi.fn() });
    } finally {
      spy.mockRestore();
    }
    expect(trees).toHaveLength(kind === 'mountain' ? 19 : 4);
    expect(rocks.length).toBeGreaterThan(70);
    for (const [x, z, radius] of rocks) {
      const clearance = Math.min(...trees.map(([u, v, size]) => Math.hypot(x - u, z - v) - size - radius));
      expect(clearance, `rock at ${x}, ${z}`).toBeGreaterThan(0);
    }
  },
);
