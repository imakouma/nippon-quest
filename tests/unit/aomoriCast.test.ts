import { readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import { aomoriModel } from '../../src/rendering/orchardBattle/aomoriCast';

const roster = readdirSync('content/monsters')
  .filter((name) => name.startsWith('aomori-') && name.endsWith('.json'))
  .map((name) => name.slice(0, -5));

it('builds a distinct, grounded WebGL mesh for every Aomori encounter, evolution and boss', () => {
  const shapes = new Set<string>();
  expect(roster).toHaveLength(30);
  for (const id of roster) {
    const mesh = aomoriModel(id);
    expect(mesh, id).toBeDefined();
    const { vertices, indices } = mesh!;
    expect(vertices.length % 9, id).toBe(0);
    expect(vertices.every(Number.isFinite), id).toBe(true);
    expect(indices.length % 3, id).toBe(0);
    expect(
      indices.every((i) => Number.isInteger(i) && i >= 0 && i < vertices.length / 9),
      id,
    ).toBe(true);
    const ys = vertices.filter((_, i) => i % 9 === 1);
    const zs = vertices.filter((_, i) => i % 9 === 2);
    expect(Math.abs(Math.min(...ys)), id).toBeLessThan(0.015);
    expect(Math.max(...ys), id).toBeGreaterThan(1.75);
    expect(Math.max(...ys), id).toBeLessThan(2.05);
    expect(Math.max(...zs) - Math.min(...zs), id).toBeGreaterThan(0.25);
    // Sample only positions, so a palette swap cannot stand in for another character.
    shapes.add(vertices.filter((_, i) => i % (9 * 67) < 3).join(','));
  }
  expect(shapes.size).toBe(roster.length);
});

it('supports the Tsugaru wind phase and lets unknown actors use the existing fallback', () => {
  expect(aomoriModel('aomori-boss-tsugaru-no-nushi.p0')).toBeDefined();
  expect(aomoriModel('aomori-unknown')).toBeUndefined();
  expect(aomoriModel('toString')).toBeUndefined();
});
