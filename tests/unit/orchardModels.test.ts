import { expect, it } from 'vitest';
import { ringoron } from '../../src/rendering/orchardBattle/ringoron';
import { kagurabi } from '../../src/rendering/orchardBattle/kagurabi';
import { hero } from '../../src/rendering/orchardBattle/hero';

const apple = ringoron();
const points = Array.from({ length: apple.vertices.length / 9 }, (_, i) => {
  const [x, y, z, , , , r, g, b] = apple.vertices.slice(i * 9, i * 9 + 9) as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  return { x, y, z, r, g, b };
});
it('has just two short feet side by side as in the Ringoron turnaround', () => {
  const floor = points.filter((p) => p.y < 0.03);
  expect(floor.some((p) => p.x < -0.3)).toBe(true);
  expect(floor.some((p) => p.x > 0.3)).toBe(true);
  expect(floor.every((p) => Math.abs(p.z) < 0.19)).toBe(true);
});
it('has two raised shoulders above the stem socket', () => {
  const fruit = points.filter((p) => p.r > 0.6 && p.g < 0.35);
  const high = (lo: number, hi: number) =>
    Math.max(
      ...fruit
        .filter((p) => Math.abs(p.x) >= lo && Math.abs(p.x) < hi && Math.abs(p.z) < 0.07)
        .map((p) => p.y),
    );
  expect(high(0.26, 0.55)).toBeGreaterThan(high(0, 0.07) + 0.095);
});
it('keeps narrow white eyes and a small dark mouth on the front surface', () => {
  const white = points.filter(
    (p) => p.r > 0.82 && p.b > 0.65 && p.g > 0.76 && p.z > 0.58 && p.x > 0.17 && p.y < 1.22,
  );
  const span = (pts: typeof points, axis: 'x' | 'y') =>
    Math.max(...pts.map((p) => p[axis])) - Math.min(...pts.map((p) => p[axis]));
  expect(span(white, 'x')).toBeGreaterThan(0.08);
  expect(span(white, 'x')).toBeLessThan(0.135);
  expect(span(white, 'y')).toBeGreaterThan(span(white, 'x') * 1.5);
  const smile = points.filter((p) => p.r < 0.4 && p.z > 0.72 && Math.abs(p.x) < 0.15);
  expect(span(smile, 'x')).toBeGreaterThan(0.14);
  expect(span(smile, 'y')).toBeLessThan(0.132);
});
it('supplies complete triangles and finite positions, normals and colours for each model', () => {
  for (const mesh of [apple, kagurabi(), hero()]) {
    expect(mesh.vertices.length % 9).toBe(0);
    expect(mesh.vertices.every(Number.isFinite)).toBe(true);
    expect(mesh.indices.length % 3).toBe(0);
    expect(mesh.indices.every((i) => Number.isInteger(i) && i >= 0 && i < mesh.vertices.length / 9)).toBe(
      true,
    );
  }
});

it('keeps the traveller’s hands below the shoulders and his face above the hood', () => {
  const { vertices } = hero();
  const skin = [];
  for (let i = 0; i < vertices.length; i += 9) {
    const y = vertices[i + 1]!,
      r = vertices[i + 6]!,
      g = vertices[i + 7]!,
      b = vertices[i + 8]!;
    if (r > 0.95 && g > 0.61 && g < 0.84 && b > 0.42 && b < 0.67) skin.push(y);
  }
  expect(skin.some((y) => y > 0.48 && y < 0.6)).toBe(true);
  expect(skin.some((y) => y > 0.78 && y < 1.13)).toBe(true);
  expect(skin.some((y) => y > 1.3 && y < 1.5)).toBe(false);
  expect(skin.some((y) => y > 1.72 && y < 1.8)).toBe(true);
});
