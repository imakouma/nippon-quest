import { type Model, type Vec, unit, sub, cross } from '../geometry';
import { body, face, sides } from '../aomoriParts';
import { NQ as p } from '../../palette';
import { shape, surface } from '../heroShape';

const { PI, sin, cos } = Math;
export function circle(n: number, each: (x: number, z: number, a: number, i: number) => void) {
  for (let i = 0; i < n; ++i) {
    const a = (i * PI * 2) / n;
    each(sin(a), cos(a), a, i);
  }
}
export function pipe(m: Model, c: string, points: Vec[], r: number, end = r) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!,
      b = points[i]!,
      u = r + ((end - r) * (i - 1)) / (points.length - 1),
      v = r + ((end - r) * i) / (points.length - 1);
    m.rod(c, a, b, u, v, 9);
    if (i < points.length - 1) m.ell(c, ...b, v, v, v, 0, 0, 0, 8);
  }
}
export function band(m: Model, c: string, y: number, w: number, d: number, r: number, x = 0, z = 0) {
  const rows = Array.from({ length: 9 }, (_, j) => {
    const a = (j / 8 - 0.25) * PI * 2;
    return Array.from({ length: 32 }, (_, i): Vec => [
      x + sin((i * PI) / 16) * (w + r * cos(a)),
      y + r * sin(a),
      z + cos((i * PI) / 16) * (d + r * cos(a)),
    ]);
  });
  surface(m, c, rows);
}
export function ring(
  m: Model,
  c: string,
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  r: number,
) {
  const nodes = Array.from({ length: 21 }, (_, j): Vec => [
    x + rx * sin((PI * j) / 10),
    y + ry * cos((PI * j) / 10),
    z,
  ]);
  pipe(m, c, nodes, r);
}
export function flare(m: Model, x: number, y: number, z: number, size: number) {
  const flame = (c: string, u: number, h: number) =>
    shape(m, c, [
      [x, y, u, 0.01],
      [x, y + 0.22 * h, u, 0.185 * h, 0.14 * h],
      [x + 0.045 * h, y + 0.43 * h, u, 0.15 * h, 0.11 * h],
      [x - 0.03 * h, y + 0.6 * h, u, 0.08 * h, 0.05 * h],
      [x + 0.08 * h, y + 0.79 * h, u, 0.002],
    ]);
  flame(p.vermilion, z, size);
  flame(p.yellow, z + size * 0.08, 0.73 * size);
}
export function steam(m: Model, x: number, y: number, z: number, s: number, c: string = p.paper) {
  shape(
    m,
    c,
    [
      [x, y, z, 0.012],
      [x - 0.08 * s, y + 0.2 * s, z, 0.056 * s],
      [x + 0.08 * s, y + 0.4 * s, z, 0.076 * s],
      [x + 0.025 * s, y + 0.53 * s, z, 0.044 * s],
      [x - 0.045 * s, y + 0.66 * s, z, 0.003],
    ],
    true,
    12,
  );
}
export function gleam(m: Model, x: number, y: number, z: number, s: number, c: string = p.gold) {
  for (const t of [0, PI / 2]) m.ell(c, x, y, z, s * 0.25, s, s * 0.25, 0, 0, t, 8);
  m.ell(p.cream, x, y, z + s * 0.14, s * 0.29, s * 0.29, s * 0.23, 0, 0, 0, 9);
}
export function crown(m: Model, y: number, z = 0, r = 0.26) {
  m.rod(p.ochre, [0, y - 0.06, z], [0, y + 0.105, z], r * 0.85, r, 24);
  band(m, p.gold, y - 0.03, r * 0.86, r * 0.86, 0.026, 0, z);
  circle(8, (u, v, _, i) =>
    m.rod(
      p.gold,
      [u * r * 0.84, y + 0.05, z + v * r * 0.84],
      [u * r * 1.05, y + r * (i % 2 ? 0.71 : 0.99), z + v * r * 1.05],
      r * 0.41,
      r * 0.066,
      8,
    ),
  );
  m.ell(p.berry, 0, y + 0.07, z + r, 0.049, 0.055, 0.029, 0, 0, 0.785, 7);
}
export function eyes(
  m: Model,
  skin: ReturnType<typeof body>,
  y: number,
  gap: number,
  s = 1,
  c: string = p.white,
) {
  for (const side of sides) {
    const x = side * gap,
      z = skin(x, y);
    m.ell(c, x, y, z, 0.088 * s, 0.12 * s, 0.044 * s);
    m.ell(p.ink, x - 0.017 * side * s, y - 0.015 * s, z + 0.034 * s, 0.043 * s, 0.077 * s, 0.017 * s);
    m.ell(p.white, x - 0.006 * side * s, y + 0.032 * s, z + 0.051 * s, 0.017 * s, 0.02 * s, 0.008 * s);
    m.rod(
      p.ink,
      [x - side * 0.103 * s, y + 0.073 * s, skin(x - side * 0.103 * s, y + 0.073 * s) + 0.042],
      [x + side * 0.124 * s, y + 0.152 * s, skin(x + side * 0.124 * s, y + 0.152 * s) + 0.038],
      0.035 * s,
      0.017 * s,
    );
  }
}
export function head(
  m: Model,
  c: string,
  pos: Vec,
  size: Vec,
  expression: boolean,
  y: number,
  gap = 0.235,
  s = 0.96,
  e = 1,
) {
  const skin = body(m, c, pos, size, e);
  face(m, skin, y, gap, s, expression ? 'stern' : 'smile');
  return skin;
}
export function leaf(m: Model, c: string, start: Vec, end: Vec, w: number, v: string = p.lime) {
  const tangent = unit(sub(end, start));
  const axis = unit(cross(tangent, Math.abs(tangent[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1]));
  const front = cross(axis, tangent);
  function point(t: number, k: number): Vec {
    const l = Math.max(0.002, Math.sin(PI * t));
    return start.map(
      (n, i) => n + (end[i]! - n) * t + w * l * (axis[i]! * k + front[i]! * (0.43 - 0.29 * Math.abs(k))),
    ) as Vec;
  }
  const rows = Array.from({ length: 10 }, (_, i) => [
    point(i / 9, 0),
    point(i / 9, 1),
    point(i / 9, 0).map((n, k) => n - front[k]! * 0.51 * w * Math.sin((i / 9) * PI)) as Vec,
    point(i / 9, -1),
  ]);
  surface(m, c, rows);
  pipe(
    m,
    v,
    rows.slice(0, 9).map((r) => r[0]!),
    0.016,
    0.005,
  );
}
export { p, body, face, sides, shape };
export { model, type Model, type Vec } from '../geometry';
export { blossom, sprout, boots } from '../aomoriParts';
