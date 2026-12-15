import { NQ as p } from '../../palette';
import { body, sides } from '../aomoriParts';
import { type Model, type Vec } from '../geometry';
import { shape } from '../heroShape';

export function tile(
  m: Model,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0.29,
) {
  return body(m, c, [x, y, z], [w, h, d], r);
}
// Lathe sections are ordered from the foot to the top and close around the Y axis.
export function lathe(
  m: Model,
  c: string,
  sections: [number, number][],
  depth = 1,
  x = 0,
  z = 0,
  sides = 18,
) {
  shape(
    m,
    c,
    sections.map(([y, r]) => [x, y, z, r, r * depth]),
    false,
    sides,
  );
}
export function gem(m: Model, x: number, y: number, z: number, radius: number, color: string = p.red) {
  m.ell(p.ochre, x, y, z, radius * 1.34, radius * 1.34, radius * 0.64, 0, 0, 0, 10);
  m.ell(color, x, y, z + radius * 0.35, radius, radius, radius * 0.76, 0, 0, 0, 8);
  m.ell(
    p.cream,
    x - radius * 0.25,
    y + radius * 0.32,
    z + radius * 0.97,
    radius * 0.23,
    radius * 0.23,
    radius * 0.09,
    0,
    0,
    0,
    7,
  );
}
export function crown(m: Model, y: number, r = 0.24, z = 0) {
  lathe(
    m,
    p.gold,
    [
      [y - 0.045, 0.001],
      [y - 0.045, r * 0.85],
      [y + 0.072, r],
      [y + 0.072, r * 0.69],
      [y, r * 0.65],
      [y, 0.001],
    ],
    0.94,
    0,
    z,
  );
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const x = Math.sin(a),
      d = Math.cos(a);
    m.rod(
      p.gold,
      [r * 0.82 * x, y + 0.036, z + r * 0.8 * d],
      [r * x, y + r * (i % 2 ? 0.65 : 0.87), z + r * 0.97 * d],
      r * 0.34,
      0.007,
      6,
    );
    m.ell(p.cream, r * x, y + r * (i % 2 ? 0.65 : 0.87), z + r * 0.97 * d, 0.022, 0.022, 0.022, 0, 0, 0, 8);
  }
  gem(m, 0, y + 0.047, z + 0.93 * r, r * 0.195);
}
export function loop(
  m: Model,
  c: string,
  x: number,
  y: number,
  z: number,
  r: number,
  thick: number,
  axis: 'x' | 'y' | 'z' = 'z',
  ry = r,
) {
  const point = (a: number): Vec => {
    const u = Math.cos(a) * r,
      v = Math.sin(a) * ry;
    return axis === 'x' ? [x, y + v, z + u] : axis === 'y' ? [x + u, y, z + v] : [x + u, y + v, z];
  };
  for (let i = 0; i < 20; i++)
    m.rod(c, point((i * Math.PI) / 10), point(((i + 1) * Math.PI) / 10), thick, thick, 7);
}
export function sash(m: Model, c: string, y: number, w: number, d: number) {
  lathe(
    m,
    c,
    [
      [y - 0.06, 0.001],
      [y - 0.06, w],
      [y + 0.06, w],
      [y + 0.06, 0.001],
    ],
    d / w,
  );
  for (const s of sides) m.ell(c, s * 0.082, y, d, 0.097, 0.067, 0.045, 0, 0, s * 0.4);
  gem(m, 0, y, d + 0.036, 0.055, p.gold);
}
export function tassel(m: Model, x: number, y: number, z: number, col: string = p.red) {
  m.ell(p.gold, x, y, z, 0.055, 0.06, 0.055);
  m.rod(col, [x, y - 0.014, z], [x, y - 0.18, z], 0.025, 0.061, 10);
  m.rod(p.ochre, [x, y - 0.064, z], [x, y - 0.089, z], 0.045);
}
