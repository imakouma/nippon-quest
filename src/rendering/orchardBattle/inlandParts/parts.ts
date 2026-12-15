import { NQ as p } from '../../palette';
import { type Model, type Vec } from '../geometry';
import { body, face, sides } from '../aomoriParts';
import { shape, surface } from '../heroShape';

export { p, body, face, sides, shape };
export { model, type Vec, type Model } from '../geometry';
export { blossom, sprout, boots } from '../aomoriParts';
export type Builders = Readonly<Record<string, () => Model>>;
export const { sin, cos, PI } = Math;

/** Closed horizontal band, with an elliptical bore and circular cross section. */
export function band(m: Model, c: string, y: number, w: number, d: number, t: number, x = 0, z = 0) {
  const rows: Vec[][] = [];
  for (let i = 0; i <= 8; i++) {
    const r = (i * PI) / 4;
    rows.push(
      Array.from({ length: 26 }, (_, j): Vec => {
        const a = (j * PI) / 13;
        return [x + (w + t * cos(r)) * sin(a), y + t * sin(r), z + (d + t * cos(r)) * cos(a)];
      }),
    );
  }
  surface(m, c, rows);
}

export function path(m: Model, c: string, r: number, points: Vec[]) {
  for (let i = 1; i < points.length; i++) {
    m.rod(c, points[i - 1]!, points[i]!, r, r, 8);
    if (i < points.length - 1) m.ell(c, ...points[i]!, r, r, r, 0, 0, 0, 8);
  }
}

export function crown(m: Model, y: number, r = 0.31, x = 0, z = 0) {
  m.rod(p.orange, [x, y - 0.06, z], [x, y + 0.085, z], 0.88 * r, r, 18);
  band(m, p.gold, y - 0.022, r, 0.99 * r, 0.026, x, z);
  for (let j = 0; j < 7; j++) {
    const a = (j * 2 * PI) / 7;
    m.rod(
      p.gold,
      [x + 0.7 * r * sin(a), y + 0.06, z + 0.7 * r * cos(a)],
      [x + 1.05 * r * sin(a), y + (j === 0 ? 0.29 : 0.21), z + 1.05 * r * cos(a)],
      r * 0.42,
      0.012,
      7,
    );
  }
  m.ell(p.red, x, y + 0.068, z + r, 0.054, 0.079, 0.034);
}

export function flame(m: Model, x: number, y: number, z: number, scale = 1, cold = false) {
  shape(
    m,
    cold ? p.azure : p.vermilion,
    [
      [x, y, z, 0.02],
      [x, y + 0.12 * scale, z, 0.16 * scale],
      [x + 0.03 * scale, y + 0.24 * scale, z, 0.135 * scale],
      [x - 0.03 * scale, y + 0.36 * scale, z, 0.066 * scale],
      [x + 0.045 * scale, y + 0.54 * scale, z, 0.003],
    ],
    false,
    12,
  );
  m.ell(
    cold ? p.ice : p.gold,
    x,
    y + 0.148 * scale,
    z + 0.1 * scale,
    0.086 * scale,
    0.146 * scale,
    0.073 * scale,
    0,
    0,
    -0.2,
  );
}

// Used on small sidekicks whose faces are offset from the central axis.
export function eye(m: Model, x: number, y: number, z: number, s = 1) {
  m.ell(p.paper, x, y, z, 0.085 * s, 0.113 * s, 0.047 * s);
  m.ell(p.ink, x, y - 0.01 * s, z + 0.032 * s, 0.06 * s, 0.093 * s, 0.035 * s);
  m.ell(p.white, x + 0.02 * s, y + 0.03 * s, z + 0.062 * s, 0.022 * s, 0.023 * s, 0.01 * s, 0, 0, 0, 8);
}
export function glint(m: Model, x: number, y: number, z: number, r = 0.1) {
  m.ell(p.cream, x, y, z, r, 0.021, 0.022);
  m.ell(p.white, x, y, z, 0.02, r * 1.23, 0.02);
}
export function horn(m: Model, x: number, y: number, z: number, s: number, c: string = p.gold) {
  shape(
    m,
    c,
    [
      [x, y, z, Math.abs(s) * 0.127],
      [x + 0.16 * s, y + Math.abs(s) * 0.14, z - 0.04, 0.089 * Math.abs(s)],
      [x + 0.28 * s, y + Math.abs(s) * 0.4, z - 0.08, 0.003],
    ],
    true,
    12,
  );
}
export function twinHead(
  m: Model,
  c: string,
  x: number,
  y: number,
  w: number,
  h: number,
  d: number,
  stern: boolean,
) {
  body(m, c, [x, y, 0], [w, h, d], 0.88);
  eye(m, x + (x < 0 ? 1 : -1) * w * 0.24, y + 0.015, d, 0.81);
  m.ell(p.blush, x + Math.sign(x) * 0.04, y - 0.117, d, 0.045, 0.022, 0.013);
  if (stern) m.rod(p.night, [x - 0.13, y + 0.13, 0.95 * d], [x + 0.13, y + 0.13, 0.95 * d], 0.022);
}

export function spiral(
  m: Model,
  c: string,
  y: number,
  r: number,
  rise: number,
  turns: number,
  thick: number,
) {
  const points: Vec[] = Array.from({ length: 33 }, (_, i) => {
    const a = (turns * 2 * PI * i) / 32;
    return [sin(a) * r * (1 - i / 53), y + (rise * i) / 32, cos(a) * r * (1 - i / 53)];
  });
  path(m, c, thick, points);
}
