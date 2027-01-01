import { p, sides, sin, cos } from '../centralParts/parts';
import { shape } from '../heroShape';
import type { Model } from '../geometry';

export function steam(m: Model, x: number, y: number, z: number, r: number) {
  shape(
    m,
    p.paper,
    [
      [x, y, z, r * 0.4],
      [x + r, y + r * 1.5, z, r * 0.69],
      [x - r * 0.5, y + r * 3, z, r],
      [x + r * 0.53, y + r * 4.7, z, 0.002],
    ],
    true,
    10,
  );
}

export function plumage(m: Model, color: string, tips: string, y: number, r: number, raised: boolean) {
  m.part(5);
  for (const s of sides) {
    const angle = raised ? 0.83 : 0.31;
    m.ell(color, s * 0.59 * r, y, -0.1, 0.53 * r, 0.29 * r, 0.18 * r, 0, 0, s * angle);
    for (let i = 0; i < 5; i++) {
      const a = angle + 0.51 - i * 0.31;
      const x = s * (0.65 + 0.31 * cos(a)) * r;
      const h = y + (0.16 + 0.41 * sin(a)) * r;
      m.ell(tips, x, h, -0.18, 0.49 * r, 0.114 * r, 0.095 * r, 0, 0, s * a);
      m.ell(color, 0.82 * x, h - 0.046, -0.038, 0.263 * r, 0.11 * r, 0.074 * r, 0, 0, s * a);
    }
  }
  m.part(0);
}

export function dragonHead(m: Model, skin: string, fin: string, y: number) {
  for (const s of sides) {
    for (let j = 0; j < 4; j++)
      m.ell(
        fin,
        s * (0.56 + 0.04 * j),
        y - 0.21 + j * 0.16,
        -0.04,
        0.13,
        0.37,
        0.106,
        0,
        0,
        -s * (1.52 - 0.27 * j),
      );
    shape(
      m,
      p.gold,
      [
        [s * 0.28, y + 0.25, 0, 0.096],
        [s * 0.52, y + 0.51, -0.17, 0.07],
        [s * 0.67, y + 0.54, -0.22, 0.048],
        [s * 0.82, y + 0.77, -0.18, 0.002],
      ],
      true,
    );
    m.rod(p.gold, [s * 0.55, y + 0.51, -0.18], [s * 0.56, y + 0.74, -0.21], 0.065, 0.002);
    shape(
      m,
      fin,
      [
        [s * 0.26, y - 0.28, 0.73, 0.03],
        [s * 0.64, y - 0.35, 0.76, 0.027],
        [s * 0.92, y - 0.24, 0.66, 0.021],
        [s * 1.07, y + 0.08, 0.59, 0.004],
      ],
      true,
      10,
    );
  }
  m.ell(p.night, 0, y - 0.35, 0.59, 0.35, 0.14, 0.21);
  m.ell(skin, 0, y - 0.43, 0.57, 0.342, 0.086, 0.23);
  m.ell(skin, 0, y - 0.21, 0.62, 0.4, 0.159, 0.23);
  for (const s of sides) {
    m.ell(p.ink, s * 0.116, y - 0.15, 0.821, 0.041, 0.028, 0.014);
    m.rod(p.paper, [s * 0.228, y - 0.29, 0.79], [s * 0.216, y - 0.408, 0.817], 0.047, 0.002);
  }
}
