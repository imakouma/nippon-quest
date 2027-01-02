import { p, sides, cos, sin } from '../centralParts/parts';
import type { Model, Vec } from '../geometry';
import { shape } from '../heroShape';

export function crystal(m: Model, a: Vec, b: Vec, radius: number, color: string, tip: string) {
  const neck = a.map((start, i) => start * 0.28 + b[i]! * 0.72) as Vec;
  m.rod(color, a, neck, radius * 0.86, radius, 6);
  m.rod(tip, neck, b, radius, 0.003, 6);
}

// Sweep the outside feathers up and back, keeping the roots underneath the shoulder.
export function wing(m: Model, side: number, shoulder: Vec, span: number, color: string, edge: string) {
  const [x, y, z] = shoulder;
  m.part(5);
  for (let j = 0; j < 5; j++) {
    const arc = (j - 1) * 0.31;
    const root: Vec = [x, y + j * 0.052, z - 0.08 * j];
    const tip: Vec = [x + side * span * cos(arc), y + span * sin(arc) + 0.13, z - 0.12 * j];
    const mid: Vec = [x + side * span * 0.67 * cos(arc), y + span * 0.62 * sin(arc) + 0.09, z - 0.11 * j];
    m.rod(color, root, mid, span * 0.15, span * 0.165, 12);
    m.rod(edge, mid, tip, span * 0.168, 0.014, 12);
    m.ell(
      color,
      x + side * 0.3 * span * cos(arc),
      y + span * 0.31 * sin(arc) + 0.12,
      z - 0.067 * j + 0.136,
      0.16 * span,
      0.23 * span,
      0.104,
      0,
      0,
      side * (arc - 1.3),
    );
  }
  m.part(0);
}
export function steam(m: Model, x: number, y: number, z: number, scale: number, color: string = p.ice) {
  shape(
    m,
    color,
    Array.from({ length: 12 }, (_, i) => [
      x + 0.052 * scale * sin(i * 0.58),
      y + i * 0.046 * scale,
      z + 0.058 * cos(i * 0.57),
      0.05 * scale * sin((i * Math.PI) / 11) + 0.002,
    ]),
    true,
    8,
  );
}
export function chopsticks(m: Model, x: number, y: number, z: number, color: string) {
  for (const s of sides) {
    m.rod(p.brown, [x - 0.17, y, z + 0.046 * s], [x + 0.53, y + 0.17, z + 0.089 * s], 0.016, 0.031);
    m.rod(p.red, [x + 0.3, y + 0.115, z + 0.075 * s], [x + 0.36, y + 0.129, z + 0.079 * s], 0.03);
  }
  for (let i = 0; i < 3; i++) {
    const offset = i * 0.084;
    shape(
      m,
      color,
      [
        [x - 0.35 + offset, y - 0.46, z, 0.041],
        [x - 0.12 + offset, y - 0.26, z, 0.043],
        [x - 0.099 + offset, y + 0.038, z - 0.052, 0.04],
        [x - 0.08 + offset, y + 0.06, z, 0.041],
        [x - 0.075 + offset, y, z + 0.089, 0.042],
        [x - 0.12 + offset, y - 0.38, z + 0.09, 0.031],
      ],
      true,
      8,
    );
  }
}
