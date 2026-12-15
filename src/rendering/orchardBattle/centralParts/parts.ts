import { model, type Vec } from '../geometry';
import { body, face, sides, boots } from '../aomoriParts';
import { shape } from '../heroShape';
import { NQ as p } from '../../palette';
export { sides, p };
export { sprout, blossom } from '../aomoriParts';
export const tau = Math.PI * 2;
export const { sin, cos } = Math;

/** Solids and trim shared by the central prefectures. Front is +Z. */
export function sculpt() {
  const m = model();
  const { ell, rod } = m;
  function block(color: string, x: number, y: number, z: number, w: number, h: number, d: number, e = 0.32) {
    return body(m, color, [x, y, z], [w, h, d], e);
  }
  function head(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    stern: boolean,
    dy = 0,
    scale = 1,
    e = 1,
  ) {
    const skin = block(color, x, y, z, w, h, d, e);
    face(m, skin, y + dy, 0.226 * scale, scale, stern ? 'stern' : 'smile');
    return skin;
  }
  function band(color: string, y: number, r: number, h: number, top = r, x = 0, z = 0) {
    rod(color, [x, y - h / 2, z], [x, y + h / 2, z], r, top, 28);
  }
  function feet(c: string, gap = 0.32, scale = 0.78) {
    boots(m, c, gap, scale);
  }
  function crown(y: number, scale = 1, z = 0) {
    band(p.ochre, y, 0.249 * scale, 0.105 * scale, 0.279 * scale, 0, z);
    for (let i = 0; i < 7; i++) {
      const a = (i * tau) / 7,
        x = sin(a) * scale,
        b = cos(a) * scale;
      rod(
        p.gold,
        [x * 0.19, y, z + b * 0.19],
        [x * 0.29, y + 0.22 * scale, z + b * 0.29],
        0.121 * scale,
        0.024 * scale,
      );
      ell(p.cream, x * 0.29, y + 0.22 * scale, z + b * 0.29, 0.035 * scale, 0.035 * scale, 0.035 * scale);
    }
    ell(p.berry, 0, y + 0.066 * scale, z + 0.287 * scale, 0.054 * scale, 0.077 * scale, 0.037 * scale);
  }
  function loop(
    color: string,
    x: number,
    y: number,
    z: number,
    rx: number,
    rz: number,
    r: number,
    vertical = false,
  ) {
    const pt = (a: number): Vec => [
      x + rx * sin(a),
      y + (vertical ? rz * cos(a) : 0),
      z + (vertical ? 0 : rz * cos(a)),
    ];
    for (let i = 0; i < 28; i++) rod(color, pt((i * tau) / 28), pt(((i + 1) * tau) / 28), r, r, 7);
  }
  function flame(x: number, y: number, z: number, r: number) {
    shape(m, p.vermilion, [
      [x, y, z, 0.02],
      [x, y + 0.63 * r, z, r],
      [x + 0.14 * r, y + 1.28 * r, z, 0.78 * r],
      [x - 0.3 * r, y + 2.78 * r, z, 0.002],
    ]);
    ell(p.gold, x, y + 0.81 * r, z + r * 0.74, 0.58 * r, 0.91 * r, 0.33 * r, 0, 0, -0.12);
  }
  function gem(x: number, y: number, z: number, r: number, c: string = p.sky) {
    rod(c, [x, y - r * 1.18, z], [x, y, z], 0.001, r, 6);
    rod(c, [x, y, z], [x, y + r * 1.18, z], r, 0.001, 6);
    ell(p.white, x - r * 0.24, y + r * 0.25, z + r * 0.77, r * 0.17, r * 0.25, r * 0.11);
  }
  function surf(width: number) {
    ell(p.azure, 0, 0.117, 0, width, 0.1, 0.62);
    for (let i = 0; i < 18; i++) {
      const a = (i * tau) / 18,
        x = sin(a) * width * 0.91,
        z = cos(a) * 0.54;
      ell(i % 3 === 0 ? p.ice : p.sky, x, 0.18, z, 0.12, 0.071 + 0.04 * sin(a * 3), 0.094);
    }
  }
  function talon(s: number, x: number, y: number, z: number, r: number, c: string = p.vermilion) {
    ell(c, s * x, y, z, 0.18 * r, 0.16 * r, 0.165 * r);
    for (const f of sides)
      shape(
        m,
        c,
        [
          [s * x + f * 0.081 * r, y, z, 0.088 * r],
          [s * x + f * 0.141 * r, y + 0.16 * r, z, 0.087 * r],
          [s * x + f * 0.113 * r, y + 0.26 * r, z + 0.018, 0.052 * r],
          [s * x + f * 0.044 * r, y + 0.343 * r, z + 0.037, 0.003],
        ],
        true,
        11,
      );
  }
  return { m, ell, rod, block, head, band, feet, crown, loop, flame, gem, surf, talon };
}
