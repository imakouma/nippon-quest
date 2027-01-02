import * as T from 'three';
import { Model, sides } from '../../../experiments/aomori-3d/model';
import { NQ } from '../palette';
export { Model, sides };

export const paint = (hex: string) => Number.parseInt(hex.slice(1), 16);
export const colors = Object.fromEntries(Object.entries(NQ).map(([k, v]) => [k, paint(v)])) as Record<
  keyof typeof NQ,
  number
>;
export const turn = Math.PI * 2;
export const seedOf = (id: string) =>
  [...id].reduce((n, ch) => (Math.imul(31, n) + ch.charCodeAt(0)) >>> 0, 7);
export const cone = new T.ConeGeometry(0.5, 1, 12);
export const gem = new T.OctahedronGeometry(0.5);
export const hoop = new T.TorusGeometry(0.5, 0.07, 6, 24);
export function ring(m: Model, c: number, x: number, y: number, z: number, w: number, h = w) {
  return m.part(hoop, c, x, y, z, w, h, Math.min(w, h));
}
export function flower(m: Model, c: number, x: number, y: number, z: number, r: number, n = 5) {
  for (let i = 0; i < n; i++) {
    const t = (turn * i) / n;
    m.oval(c, x + r * 0.59 * Math.sin(t), y + r * 0.59 * Math.cos(t), z, r * 0.68, r, r * 0.55).rotation.z =
      -t;
  }
  m.oval(colors.gold, x, y, z + 0.2 * r, r * 0.68, r * 0.68, r * 0.52);
}
export function eyes(m: Model, x: number, y: number, z: number, spacing: number) {
  for (const s of sides) {
    m.oval(colors.ink, x + s * spacing, y, z, spacing * 0.52, spacing * 0.73, spacing * 0.4);
    m.oval(
      colors.paper,
      x + s * spacing - 0.05 * spacing,
      y + 0.13 * spacing,
      z + 0.19 * spacing,
      spacing * 0.19,
      spacing * 0.19,
      spacing * 0.1,
    );
  }
}
