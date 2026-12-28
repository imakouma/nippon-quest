import type { RoomArt } from './art';

export type Pen = Pick<RoomArt, 'box' | 'oval' | 'cylinder'>;
export const oak = 0x9c512c,
  cedar = 0x603228,
  maple = 0xe8a858,
  linen = 0xffedc2,
  brass = 0xf1bc43,
  red = 0xd33e26,
  ink = 0x261e29,
  leaf = 0x447c35,
  blue = 0x22548d;
export const sides = [-1, 1];

// Make a scale model for the household stand from the same work the artisan displays.
export function at(a: Pen, x: number, y: number, z: number, scale = 1): Pen {
  const solid =
    (draw: Pen['box']): Pen['box'] =>
    (c, u, v, t, w, h, d, ...rot) =>
      draw(c, x + u * scale, y + v * scale, z + t * scale, w * scale, h * scale, d * scale, ...rot);
  return {
    box: solid(a.box),
    oval: solid(a.oval),
    cylinder: (c, u, v, t, r, h, top = r, ...rot) =>
      a.cylinder(c, x + u * scale, y + v * scale, z + t * scale, r * scale, h * scale, top * scale, ...rot),
  };
}
export function circle(n: number, fn: (x: number, z: number, theta: number) => void) {
  for (let i = 0; i < n; i++) {
    const t = (2 * Math.PI * i) / n;
    fn(Math.sin(t), Math.cos(t), t);
  }
}
export function dots(a: Pen, x: number, y: number, z: number, r: number, count: number, tint: number) {
  circle(count, (u, v) => a.oval(tint, x + u * r, y, z + v * r, 0.046, 0.02, 0.046));
}
