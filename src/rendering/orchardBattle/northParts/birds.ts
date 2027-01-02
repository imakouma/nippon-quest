import { sculpt, p, sides, sin, cos, tau } from '../centralParts/parts';
import { shape } from '../heroShape';

function bird(kind: 'swan' | 'lavender' | 'crane' | 'festival', large: boolean) {
  const { m, rod, ell, head, band, gem, loop, surf } = sculpt();
  const lavender = kind === 'lavender',
    swan = kind === 'swan',
    crane = kind === 'crane',
    star = kind === 'festival';
  const coat = lavender ? (large ? p.violet : p.lavender) : star ? p.teal : p.white;
  const edge = lavender ? p.lavender : crane ? (large ? p.gold : p.ink) : p.sky;
  const streamers = [p.red, p.yellow, p.lime, p.sky, p.lavender];
  const y = swan || crane ? 1.52 : 1.15;
  if (swan) surf(0.71);
  ell(coat, 0, 0.69, -0.09, 0.51, 0.48, 0.6);
  ell(lavender ? p.lavender : p.paper, 0, 0.65, 0.21, 0.405, 0.37, 0.31);
  for (const s of sides) {
    m.part(11);
    rod(crane ? p.night : p.orange, [s * 0.18, 0.38, 0], [s * 0.18, 0.09, 0.04], 0.055);
    ell(crane ? p.slate : p.orange, s * 0.18, 0.085, 0.09, 0.116, 0.068, 0.175);
    m.part(5);
    ell(coat, s * 0.49, 0.88, -0.11, 0.235, 0.38, 0.25, 0, 0, s * (large || crane || star ? -0.84 : 0.5));
    for (let j = 0; j < 5; j++) {
      const spread = large || crane || star;
      const c = star ? streamers[j]! : j < 2 ? edge : crane && large ? p.cream : coat;
      const a = crane && large ? 0.71 + j * 0.244 : spread ? 1.12 + j * 0.194 : 0.39 + j * 0.105;
      const r = spread ? 0.84 - j * 0.067 : 0.37 - j * 0.032;
      const x = s * (0.43 + r * 0.52 * sin(a)),
        h = 0.81 + r * 0.52 * cos(a) - j * 0.032;
      ell(c, x, h, -0.15 + 0.038 * j, 0.106, r * 0.66, 0.089, 0, 0, -s * a);
      if (spread) ell(coat, x * 0.9, h + 0.04, -0.05 + 0.031 * j, 0.078, r * 0.35, 0.078, 0, 0, -s * a);
      if (star) {
        const u = s * (0.87 + j * 0.1);
        shape(
          m,
          c,
          [
            [u + s * 0.09, 0.17 + j * 0.063, -0.3, 0.072, 0.018],
            [u - s * 0.02, 0.34 + j * 0.07, -0.24, 0.067, 0.022],
            [u, 0.62 + j * 0.08, -0.1, 0.075, 0.023],
            [s * 0.62, 1.04, -0.07, 0.06, 0.02],
          ],
          true,
          10,
        );
      }
    }
    m.part(15);
    for (let j = 0; j < 3; j++)
      ell(
        j === 0 ? edge : coat,
        s * (0.065 + j * 0.084),
        0.81,
        -0.57,
        0.082,
        0.426,
        0.096,
        -1.22,
        0,
        -s * j * 0.131,
      );
    m.part(0);
  }
  if (swan || crane)
    shape(m, coat, [
      [0, 0.73, 0.31, 0.24],
      [0, 1.02, 0.22, 0.18],
      [0, 1.23, 0.17, 0.15],
      [0, 1.45, 0.23, 0.17],
    ]);
  head(coat, 0, y, 0.21, swan || crane ? 0.37 : 0.466, 0.367, 0.353, large || crane || star, 0.026, 0.735);
  rod(swan ? p.orange : p.yellow, [0, y - 0.076, 0.5], [0, y - 0.136, crane ? 0.999 : 0.804], 0.113, 0.012);
  if (swan) ell(p.night, 0, y - 0.126, 0.734, 0.052, 0.036, 0.062);
  if (lavender) {
    for (let j = -1; j <= 1; j++) {
      rod(p.green, [0, y + 0.22, 0.19], [j * 0.19, y + 0.58, 0.11], 0.032);
      for (let i = 0; i < 4; i++)
        ell(
          i === 3 ? p.lavender : p.violet,
          j * (0.11 + 0.035 * i),
          y + 0.37 + i * 0.087,
          0.16 - i * 0.017,
          0.105 - i * 0.013,
          0.069,
          0.083,
        );
    }
  } else if (crane) {
    band(p.red, 1.848, 0.206, 0.108, 0.16, 0, 0.21);
    for (let j = 0; j < 2; j++) {
      const h = 1.84 + j * 0.176;
      rod(p.brick, [0, h, 0.21], [0, h + 0.157, 0.21], 0.496 - j * 0.118, 0.225 - j * 0.083, 8);
      rod(p.vermilion, [0, h, 0.21], [0, h + 0.04, 0.21], 0.511 - j * 0.118, 0.501 - j * 0.118, 8);
      for (const s of sides)
        rod(p.gold, [s * 0.226, h, 0.224], [s * (0.538 - j * 0.103), h + 0.098, 0.225], 0.044, 0.016);
    }
    gem(0, 2.029, 0.501, 0.096, p.red);
    if (large) {
      // A pair of rising gold pinions and the glints surrounding the awakened crane.
      for (const s of sides) {
        ell(p.gold, s * 0.611, 1.235, -0.208, 0.111, 0.518, 0.067, 0, 0, -s * 0.473);
        for (let j = 0; j < 3; j++) {
          const x = s * (0.81 + 0.247 * j);
          const h = 1.851 - 0.281 * j;
          ell(p.gold, x, h, -0.097, 0.034, 0.122, 0.034, 0, 0, 0, 6);
          ell(p.cream, x, h, -0.097, 0.093, 0.031, 0.036, 0, 0, 0, 6);
        }
      }
    }
    for (let i = 0; i < 3; i++)
      ell(i % 2 ? p.brick : p.red, 0, 0.48 + i * 0.118, 0.433, 0.391 - i * 0.026, 0.104, 0.105);
  } else if (star) {
    ell(p.yellow, 0, 0.7, 0.53, 0.249, 0.249, 0.197);
    for (let i = 0; i < 10; i++)
      ell(
        streamers[i % 5]!,
        0.178 * sin((i * tau) / 10),
        0.698 + 0.178 * cos((i * tau) / 10),
        0.641,
        0.08,
        0.08,
        0.071,
      );
    for (let i = -1; i <= 1; i++) ell(p.gold, i * 0.108, 1.56, 0.116, 0.062, 0.237, 0.066, 0, 0, -i * 0.37);
  } else if (large) {
    loop(p.sky, 0, 1.823, 0.196, 0.251, 0.231, 0.039);
    for (let i = -2; i <= 2; i++) gem(i * 0.104, 1.949 - 0.036 * Math.abs(i), 0.301, 0.085, p.ice);
  }
  return m;
}

export const birds = {
  'miyagi-shiratorin': () => bird('swan', false),
  'miyagi-oohakucho': () => bird('swan', true),
  'miyagi-midboss-tanabata-dori': () => bird('festival', true),
  'fukushima-boss-tsurugajo-no-nushi': () => bird('crane', false),
  'fukushima-boss-tsurugajo-no-nushi.p0': () => bird('crane', true),
  'hokkaido-lavendori': () => bird('lavender', false),
  'hokkaido-murasaki-kazedori': () => bird('lavender', true),
};
