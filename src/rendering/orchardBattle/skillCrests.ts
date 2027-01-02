import { NQ as p } from '../palette';
import type { Model, Vec } from './geometry';

const { sin, cos, PI } = Math;
const tau = 2 * PI;
const sides = [-1, 1];
const three = [-1, 0, 1];

// A few broad strokes stay readable on a small moving projectile. All details go
// into the existing interleaved buffer, including raised marks and open frames.
function tools(m: Model, accent: string) {
  function rod(c: string, a: Vec, b: Vec, r = 0.12, tip = r) {
    m.rod(c, a, b, r, tip, 5);
  }
  function line(c: string, ...points: Vec[]) {
    for (let i = 1; i < points.length; i++) rod(c, points[i - 1]!, points[i]!);
  }
  function oval(c: string, x: number, y: number, z: number, rx: number, ry = rx, angle = 0) {
    m.ell(c, x, y, z, rx, ry, Math.min(rx, ry), 0, 0, angle, 6);
  }
  function rim(c: string, x: number, y: number, z: number, rx: number, ry = rx, n = 10, offset = 0) {
    const point = (a: number): Vec => [x + rx * sin(a), y + ry * cos(a), z];
    for (let i = 0; i < n; i++)
      rod(c, point(offset + (tau * i) / n), point(offset + (tau * (i + 1)) / n), 0.095);
  }
  function rays(c: string, n: number, inner: number, outer: number, r: number, tip: number, offset = 0) {
    for (let i = 0; i < n; i++) {
      const a = offset + (tau * i) / n;
      rod(c, [inner * sin(a), inner * cos(a), 0.1], [outer * sin(a), outer * cos(a), -0.26], r, tip);
    }
  }
  return { accent, rod, line, oval, rim, rays };
}

type Tools = ReturnType<typeof tools>;
const crests = {
  // Counting, arithmetic, measurement and construction.
  tally({ rod, accent }) {
    for (const i of three) rod(accent, [i * 0.54, -0.26, 0.49], [i * 0.54, 1.18 - i * 0.16, 0.3], 0.13);
  },
  plus({ rod, accent }) {
    rod(accent, [-1.08, 0, 0.57], [1.08, 0, 0.57], 0.17);
    rod(accent, [0, -1.07, 0.57], [0, 1.07, 0.57], 0.17);
  },
  minus({ rod, accent }) {
    rod(accent, [-1.38, 0, 0.49], [1.38, 0, 0.49], 0.21);
    rod(p.ice, [-1.24, 0, 0.66], [1.24, 0, 0.66], 0.062);
  },
  times({ rod, accent }) {
    for (const s of sides) rod(accent, [-s, -1, 0.5], [s, 1, 0.5], 0.165);
  },
  divide({ rod, oval, accent }) {
    rod(accent, [-1.21, 0, 0.58], [1.21, 0, 0.58], 0.143);
    for (const s of sides) oval(p.gold, 0, s * 0.81, 0.62, 0.285);
  },
  signs({ line, accent }) {
    line(accent, [-1.39, 0.52, 0.42], [-0.44, 0.52, 0.42]);
    line(accent, [-0.94, 0, 0.42], [-0.94, 1.04, 0.42]);
    line(p.red, [0.48, 0.14, 0.44], [1.42, 0.14, 0.44]);
  },
  braces({ line, accent }) {
    for (const s of sides)
      line(accent, [s * 0.7, 1.08, 0], [s * 1.22, 0.66, 0.1], [s * 1.22, -0.66, 0.1], [s * 0.7, -1.08, 0]);
  },
  half({ rim, line, accent }) {
    rim(accent, 0, 0, 0.45, 1.15, 1.15, 12);
    line(p.gold, [-0.81, -0.81, 0.53], [0.81, 0.81, 0.53]);
  },
  ratio({ oval, rod, accent }) {
    rod(accent, [-1.06, -1.06, 0.46], [1.06, 1.06, 0.46], 0.146);
    for (const s of sides) oval(p.gold, s * 0.65, -s * 0.65, 0.47, 0.31);
  },
  triangle({ rim, accent }) {
    rim(accent, 0, -0.08, 0.4, 1.5, 1.36, 3);
  },
  hexagon({ rim, accent }) {
    rim(accent, 0, 0, 0.01, 1.32, 1.23, 6, PI / 6);
  },
  angle({ line, rim, accent }) {
    line(accent, [-0.97, 1.1, 0.55], [-0.97, -0.9, 0.55], [1.24, -0.9, 0.55]);
    rim(p.gold, -0.65, -0.58, 0.58, 0.45, 0.45, 4, PI / 4);
  },
  frame({ rim, accent }) {
    rim(accent, 0, 0, 0.17, 1.51, 1.49, 4, PI / 4);
  },
  nested({ rim, accent }) {
    rim(accent, 0, 0, 0, 1.34, 1.34, 4);
    rim(p.gold, 0, 0, 0.54, 0.61, 0.61, 4);
  },
  twin({ rim, accent }) {
    for (const s of sides) rim(accent, 0.72 * s, 0.44 * s, 0.35, 0.74, 0.74, 3, s * 0.47);
  },
  grid({ line, accent }) {
    for (const s of sides) {
      line(accent, [-1.16, 0.45 * s, 0.52], [1.16, 0.45 * s, 0.52]);
      line(accent, [0.47 * s, -1.15, 0.52], [0.47 * s, 1.15, 0.52]);
    }
  },
  axis({ rod, accent }) {
    for (const s of sides) {
      rod(accent, [0, 0, 0.38], [s * 1.47, 0, 0.38], 0.22, 0.025);
      rod(accent, [0, 0, 0.38], [0, s * 1.47, 0.38], 0.22, 0.025);
    }
  },
  hand({ rod, oval, accent }) {
    oval(accent, 0, 0, 0.42, 0.27);
    rod(p.red, [-0.19, -0.42, 0.52], [0.6, 1.29, 0.52], 0.12, 0.05);
  },
  clock({ line, rim, accent }) {
    rim(accent, 0, 0, 0.22, 1.13, 1.13, 12);
    line(p.red, [0, 0.92, 0.58], [0, 0, 0.61], [0.65, 0.28, 0.61]);
  },
  ruler({ line, rod, accent }) {
    rod(accent, [-1.29, -0.78, 0.38], [1.29, 0.74, 0.38], 0.195);
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.52;
      line(p.cream, [x, x * 0.59, 0.46], [x - 0.22, x * 0.59 + (i % 2 ? 0.29 : 0.5), 0.48]);
    }
  },
  scales({ rod, line, accent }) {
    line(accent, [-1.11, 0.74, 0.36], [1.11, 0.74, 0.36]);
    for (const s of sides) {
      line(p.gold, [s * 1.02, 0.74, 0.36], [s * 1.02, -0.31, 0.36]);
      rod(accent, [s * 1.02, -0.63, 0.36], [s * 1.02, -0.31, 0.36], 0.12, 0.44);
    }
  },
  bars({ rod, accent }) {
    for (const i of three) rod(accent, [i * 0.57, -0.79, 0.6], [i * 0.57, 0.7 + i * 0.52, 0.6], 0.2);
  },
  stack({ rod, accent }) {
    for (const i of three)
      rod(i === 0 ? p.cream : accent, [-1 + i * 0.2, i * 0.83, 0.24], [1 + i * 0.2, i * 0.83, 0.24], 0.22);
  },
  steps({ line, accent }) {
    line(
      accent,
      [-1.34, -0.91, 0.37],
      [-0.57, -0.91, 0.37],
      [-0.57, -0.16, 0.37],
      [0.2, -0.16, 0.37],
      [0.2, 0.59, 0.37],
      [0.97, 0.59, 0.37],
      [0.97, 1.26, 0.37],
    );
  },
  bead({ oval, rod, accent }) {
    rod(accent, [-1.35, 1, 0.18], [1.35, 1, 0.18], 0.07);
    for (const i of three) oval(i === 0 ? p.gold : accent, 0.85 * i, 1, 0.18, 0.29, 0.26);
  },
  tens({ oval, accent }) {
    for (let i = 0; i < 10; i++)
      oval(i < 5 ? p.gold : accent, 1.16 * sin((i * tau) / 10), 1.16 * cos((i * tau) / 10), 0, 0.175);
  },
  dice({ rim, oval, accent }) {
    rim(accent, 0, 0, 0.44, 1.45, 1.45, 4, PI / 4);
    for (const i of three) oval(p.red, 0.61 * i, -0.61 * i, 0.59, 0.21);
  },
  drill({ rod, accent }) {
    for (const i of three)
      rod(
        i === 0 ? p.gold : accent,
        [0, 0.35 * i - 0.34, 0.32],
        [0, 0.35 * i + 0.03, 0.32],
        0.35 + i * 0.24,
        0.81 + i * 0.24,
      );
    rod(accent, [0, -0.63, 0.32], [0, -1.42, 0.32], 0.41, 0.01);
  },
  weight({ rim, rod, accent }) {
    rim(p.gold, 0, 0.76, 0, 0.49, 0.49, 8);
    rod(accent, [0, -1.07, 0.46], [0, -0.27, 0.46], 0.7, 0.42);
  },
  pendulum({ line, oval, accent }) {
    line(accent, [0.98, -0.85, 0.54], [0, 1.22, 0.44], [-0.98, -0.85, 0.54]);
    oval(p.gold, 0.98, -0.85, 0.54, 0.34);
  },
  gear({ rays, rim, accent }) {
    rays(accent, 8, 0.81, 1.33, 0.2, 0.16);
    rim(p.gold, 0, 0, 0.08, 0.96, 0.96, 8);
  },
  // Natural forms. Leave the centre clear for the elemental core.
  rays({ rays }) {
    rays(p.gold, 8, 0.62, 1.45, 0.134, 0.006);
  },
  sun({ rays, oval }) {
    rays(p.orange, 12, 0.79, 1.25, 0.14, 0.025);
    oval(p.gold, 0, 0, 0.56, 0.49);
  },
  crescent({ rod }) {
    const moon = (i: number): Vec => [-0.87 * cos(i * 0.33), 1.16 * sin(i * 0.33), 0.43];
    for (let i = -6; i < 6; i++)
      rod(p.gold, moon(i), moon(i + 1), 0.32 - 0.052 * Math.abs(i), 0.32 - 0.052 * Math.abs(i + 1));
  },
  snow({ rays }) {
    rays(p.sky, 6, 0.2, 1.21, 0.098, 0.125);
    rays(p.ice, 6, 1.15, 1.45, 0.235, 0.018);
  },
  ice({ rod }) {
    for (const i of three)
      rod(p.sky, [i * 0.52, -0.5, 0.49], [i * 1.08, 1.38 - 0.46 * Math.abs(i), 0.31], 0.29, 0.03);
  },
  steam({ line }) {
    for (const i of three) {
      const x = i * 0.78;
      line(p.ice, [x, 0.1, 0.53], [x - 0.18, 0.46, 0.44], [x + 0.16, 0.93, 0.31], [x, 1.31, 0.06]);
    }
  },
  cloud({ oval }) {
    for (const i of three) oval(p.sky, i * 0.73, 0.72, 0.44, 0.56, 0.58 - 0.241 * Math.abs(i));
  },
  wind({ rod, accent }) {
    for (const i of three)
      rod(
        i === 0 ? accent : p.mint,
        [-1.41 + Math.abs(i) * 0.39, i * 0.44 - 0.36, 0.44],
        [1.41, i * 0.44 + 0.36, 0.3],
        0.013,
        0.125,
      );
  },
  wave({ line }) {
    line(
      p.azure,
      [-1.38, -0.5, 0.17],
      [-0.94, 0.45, 0.24],
      [-0.38, -0.41, 0.44],
      [0.31, 0.55, 0.36],
      [0.98, -0.41, 0.23],
      [1.39, 0.44, 0.04],
    );
  },
  ripple({ rim }) {
    rim(p.sky, 0, -0.57, 0, 1.36, 0.41);
    rim(p.ice, 0, -0.97, 0, 0.82, 0.25, 8);
  },
  storm({ rod, accent }) {
    for (let i = 0; i < 3; i++) {
      const a = (i * tau) / 3;
      const eye = (b: number, r: number): Vec => [r * cos(a + b), r * sin(a + b), 0.41 - 0.41 * b];
      rod(accent, eye(0, 0.4), eye(0.67, 1.07), 0.16, 0.24);
      rod(accent, eye(0.67, 1.07), eye(1.31, 1.41), 0.24, 0.015);
    }
  },
  spiral({ line, accent }) {
    const point = (i: number): Vec => [
      sin(i * 0.54) * (1.32 - i * 0.06),
      cos(i * 0.54) * (1.32 - i * 0.06),
      i * 0.076 - 0.33,
    ];
    for (let i = 0; i < 16; i++) line(accent, point(i), point(i + 1));
  },
  bolt({ line }) {
    line(p.orange, [0.61, 1.39, 0.37], [-0.73, -0.13, 0.5], [0.62, 0.13, 0.51], [-0.61, -1.39, 0.44]);
  },
  sparks({ rays }) {
    rays(p.orange, 5, 0.93, 1.26, 0.115, 0.178, PI / 5);
  },
  comet({ rod, accent }) {
    for (const i of three)
      rod(
        i === 0 ? accent : p.cream,
        [i * 0.39, 0.14, 0.29],
        [1.14 + i * 0.29, 1.24 - i * 0.29, -0.29],
        0.172,
        0.016,
      );
  },
  constellation({ line, oval }) {
    const stars: Vec[] = [
      [-1.22, -0.71, 0.44],
      [-0.72, 0.77, 0.26],
      [0.24, 0.34, 0.35],
      [1.08, 1.11, 0.16],
    ];
    line(p.ice, ...stars);
    for (const pt of stars) oval(p.gold, ...pt, 0.21);
  },
  bloom({ oval }) {
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3;
      oval(p.blush, sin(a) * 0.87, cos(a) * 0.87, -0.19, 0.27, 0.55, -a);
    }
  },
  sprout({ oval, line }) {
    line(p.green, [0, 0.21, 0.4], [0, 0.93, 0.49]);
    for (const s of sides) oval(p.lime, 0.5 * s, 0.91, 0.44, 0.68, 0.243, 0.36 * s);
  },
  seed({ oval, rod }) {
    oval(p.sand, 0, -0.8, 0.33, 0.64, 0.47);
    rod(p.brown, [0, -0.41, 0.68], [0, -1.2, 0.68], 0.09, 0.02);
  },
  branch({ line, oval }) {
    for (const s of sides) {
      line(p.brown, [0, -0.69, 0.29], [s * 0.98, 0.23, 0.15]);
      oval(p.lime, s * 0.97, 0.38, 0.14, 0.24, 0.62, -s * 0.42);
    }
  },
  rice({ line, oval }) {
    for (const s of sides) {
      line(p.ochre, [s * 0.22, -0.93, 0.3], [s * 1.07, 0.98, 0.19]);
      for (const i of three)
        oval(p.gold, s * (0.91 + i * 0.14), 0.62 + 0.32 * i, 0.31, 0.164, 0.305, -s * 0.91);
    }
  },
  carrot({ rod, line }) {
    rod(p.orange, [0, 0.32, 0.48], [0, -1.44, 0.42], 0.53, 0.03);
    for (const i of sides) line(p.cream, [i * 0.48, 0.08, 0.63], [i * 0.18, 0.1, 0.84]);
  },
  grain({ oval }) {
    for (const i of three) oval(p.indigo, i * 0.66, -0.61 + 0.18 * i, 0.53, 0.29, 0.51, -0.54);
  },
  fish({ rod, oval }) {
    for (const s of sides) rod(p.sky, [-0.49, -0.07, 0], [-1.29, s * 0.66, 0], 0.14, 0.25);
    oval(p.azure, 0.68, -0.06, 0.05, 0.61, 0.42);
    oval(p.night, 0.92, 0.03, 0.4, 0.1);
  },
  paw({ oval }) {
    for (const i of three) oval(p.bark, i * 0.69, 0.84 - 0.18 * Math.abs(i), 0.41, 0.205, 0.29, -i * 0.33);
    oval(p.brown, 0, -0.26, 0.54, 0.6, 0.43);
  },
  fangs({ rod }) {
    for (const s of sides) rod(p.cream, [s * 0.83, 0.38, 0.41], [s * 0.67, -1.36, 0.44], 0.275, 0.012);
  },
  butterfly({ oval }) {
    for (const s of sides) {
      oval(p.blush, s * 0.8, 0.42, 0.01, 0.39, 0.83, -s * 0.76);
      oval(p.berry, s * 0.74, -0.47, 0.13, 0.32, 0.51, s * 0.72);
    }
  },
  bone({ oval, rod }) {
    rod(p.paper, [-0.9, 0.67, 0.44], [0.9, -0.67, 0.44], 0.155);
    for (const s of sides)
      for (const i of sides) oval(p.paper, s * 0.9 + i * 0.11, -s * 0.67 + i * 0.16, 0.44, 0.242);
  },
  heart({ oval, rod }) {
    for (const s of sides) {
      oval(p.red, s * 0.47, 0.55, 0.27, 0.54);
      rod(p.red, [s * 0.47, 0.53, 0.26], [0, -1.08, 0.46], 0.55, 0.027);
    }
  },
  wings({ rod }) {
    for (const s of sides)
      for (const i of three)
        rod(
          i === 0 ? p.sky : p.ice,
          [s * 0.4, -0.25 + i * 0.24, 0.17],
          [s * (1.2 + i * 0.21), 0.31 + i * 0.68, -0.1],
          0.177,
          0.05,
        );
  },
  mountain({ rod }) {
    for (const i of three) {
      const x = i * 0.84,
        h = 1.33 - 0.56 * Math.abs(i);
      rod(p.green, [x, -0.58, -0.19], [x, h, -0.19], 0.63, 0.017);
      rod(p.ice, [x, h - 0.4, -0.19], [x, h + 0.09, -0.19], 0.216, 0.01);
    }
  },
  slope({ line, accent }) {
    for (const s of sides)
      line(
        accent,
        [-1.23, 0.23 + 0.28 * s, 0.38],
        [-0.38, 0.63 + 0.28 * s, 0.44],
        [0.39, -0.36 + 0.28 * s, 0.42],
        [1.18, -0.16 + 0.28 * s, 0.17],
      );
  },
  dust({ oval }) {
    for (const i of three) oval(p.sand, i * 0.84, -0.83 + 0.17 * i, 0.33, 0.55, 0.31);
  },
  shards({ rays, accent }) {
    rays(accent, 5, 0.58, 1.37, 0.3, 0.032);
  },
  // Lenses, signals and experiments.
  lens({ rod, rim }) {
    rod(p.brown, [0.47, -0.5, 0], [1.12, -1.22, -0.1], 0.2);
    rim(p.sky, 0, 0, 0, 0.93, 0.93, 12);
  },
  zoom({ line, accent }) {
    for (const s of sides)
      for (const i of sides)
        line(accent, [s * 0.43, i * 1.1, 0.19], [s * 1.1, i * 1.1, 0.19], [s * 1.1, i * 0.43, 0.19]);
  },
  mirror({ rim, rod }) {
    rim(p.gold, 0, 0, 0.17, 0.94, 1.27);
    rod(p.ice, [-0.48, -0.65, 0.5], [0.48, 0.65, 0.5], 0.27, 0.128);
  },
  orbit({ rim, oval }) {
    rim(p.gold, 0, 0, 0.31, 1.37, 0.47);
    oval(p.red, -1.25, 0.16, 0.39, 0.247);
  },
  radar({ line, oval, rim, accent }) {
    line(accent, [0.12, 0, 0.43], [0.18, 1.29, 0.23]);
    rim(p.mint, 0, 0, 0.14, 1.11);
    oval(p.red, 0.81, -0.77, 0.33, 0.247);
  },
  antenna({ line, oval }) {
    for (const s of sides) {
      line(p.slate, [0, 0.07, 0.4], [s * 0.99, 1.04, 0.28]);
      oval(p.red, s * 0.99, 1.04, 0.28, 0.209);
    }
  },
  magnet({ line, rod }) {
    line(
      p.red,
      [-0.95, 1.02, 0.36],
      [-0.95, -0.76, 0.36],
      [0, -1.12, 0.36],
      [0.95, -0.76, 0.36],
      [0.95, 1.02, 0.36],
    );
    for (const s of sides) rod(p.paper, [s * 0.95, 0.49, 0.36], [s * 0.95, 1.12, 0.36], 0.198);
  },
  thermometer({ rod, oval }) {
    rod(p.red, [0.68, -0.83, 0.48], [0.68, 1.12, 0.48], 0.147);
    oval(p.red, 0.68, -0.9, 0.48, 0.37);
    for (const i of three) rod(p.cream, [0.82, i * 0.42 + 0.34, 0.46], [1.2, i * 0.42 + 0.34, 0.46], 0.079);
  },
  bubbles({ oval }) {
    for (const s of sides) {
      oval(p.sky, s * 0.92, 0.18 * s, 0.27, 0.29);
      oval(p.mint, s * 0.63, 1, 0.22, 0.231);
    }
  },
  pump({ rod }) {
    rod(p.slate, [0, 0.03, 0.52], [0, 1.22, 0.56], 0.136);
    rod(p.red, [-0.83, 1.22, 0.54], [0.83, 1.22, 0.54], 0.16);
  },
  balloon({ oval, line }) {
    oval(p.blush, 0, 0.58, -0.07, 1.05, 0.9);
    line(p.cream, [0, -0.36, 0.52], [0.37, -1, 0.49], [-0.25, -1.3, 0.29]);
  },
  flask({ line, rod }) {
    line(
      p.sky,
      [-0.34, 1.16, 0.42],
      [-0.34, 0.49, 0.48],
      [-1.08, -0.92, 0.31],
      [1.08, -0.92, 0.31],
      [0.34, 0.49, 0.48],
      [0.34, 1.16, 0.42],
    );
    rod(p.mint, [-0.54, 1.14, 0.38], [0.54, 1.14, 0.38], 0.168);
  },
  cup({ line, accent }) {
    line(accent, [-1.18, 0.84, 0.32], [-0.78, -1.02, 0.46], [0.78, -1.02, 0.46], [1.18, 0.84, 0.32]);
    line(p.ice, [1, 0.44, 0.29], [1.44, 0.44, 0.29], [1.34, -0.39, 0.29], [0.94, -0.39, 0.29]);
  },
  slingshot({ line, rod }) {
    for (const s of sides) line(p.brown, [0, -1.23, 0.38], [0, -0.21, 0.38], [s * 0.94, 1.17, 0.38]);
    rod(p.orange, [-0.94, 1.17, 0.38], [0.94, 1.17, 0.38], 0.098);
  },

  // Places, journeys and history.
  gate({ rod }) {
    for (const s of sides) rod(p.vermilion, [s * 0.82, -1.03, 0.48], [s * 0.71, 1.06, 0.39], 0.158);
    rod(p.night, [-1.32, 1.06, 0.48], [1.32, 1.06, 0.48], 0.16);
    rod(p.red, [-1.04, 0.63, 0.43], [1.04, 0.63, 0.43], 0.12);
  },
  pavilion({ rod }) {
    rod(p.gold, [0, 0.74, 0.18], [0, 1.43, 0.18], 1.16, 0.07);
    for (const i of three) rod(p.beige, [i * 0.83, -0.82, 0.28], [i * 0.83, 0.71, 0.28], 0.145);
  },
  home({ line, rod }) {
    line(p.red, [-1.28, 0.42, 0.21], [0, 1.36, 0.21], [1.28, 0.42, 0.21]);
    for (const s of sides) rod(p.brown, [s * 0.94, 0.55, 0.17], [s * 0.94, -0.98, 0.17], 0.154);
  },
  bridge({ line, rod }) {
    line(p.red, [-1.43, -0.35, 0.28], [-0.63, 0.26, 0.44], [0.63, 0.26, 0.44], [1.43, -0.35, 0.28]);
    for (const s of sides) rod(p.bark, [s * 0.8, -0.99, 0.38], [s * 0.8, 0.47, 0.38], 0.151);
  },
  chimney({ rod, oval }) {
    rod(p.brick, [0.69, -0.71, 0], [0.69, 0.62, 0], 0.35, 0.26);
    oval(p.cloud, 0.74, 0.83, 0.05, 0.23);
    oval(p.slate, 1.08, 1.19, 0.1, 0.297);
  },
  lantern({ rod, oval }) {
    for (const s of sides) {
      oval(p.red, s * 0.99, 0.02, 0.04, 0.38, 0.58);
      for (const i of sides) rod(p.bark, [s * 0.99, i * 0.41, 0.04], [s * 0.99, i * 0.59, 0.04], 0.244);
    }
  },
  flag({ rod, line }) {
    line(p.brown, [0.67, -1.1, 0], [0.67, 1.39, 0]);
    rod(p.red, [0.64, 0.86, 0.08], [-1.2, 0.67, 0.08], 0.49, 0.031);
  },
  pin({ rod, rim }) {
    rim(p.red, 0, 0.68, 0.44, 0.58, 0.58, 8);
    rod(p.red, [0, 0.17, 0.41], [0, -1.33, 0.44], 0.42, 0.03);
  },
  globe({ rim }) {
    rim(p.azure, 0, 0, 0.12, 1.19, 1.19, 12);
    rim(p.lime, 0, 0, 0.42, 0.45, 1.18, 8);
  },
  islands({ oval }) {
    for (const i of three) oval(i === 0 ? p.leaf : p.lime, 0.83 * i, 0.74 * i, 0.38, 0.24, 0.51, -0.75);
    oval(p.lime, 0.78, -0.67, 0.34, 0.19);
  },
  recycle({ rod }) {
    for (let i = 0; i < 3; i++) {
      const pt = (j: number): Vec => [1.29 * sin((tau * (i + j)) / 3), 1.29 * cos((tau * (i + j)) / 3), 0.31];
      rod(p.leaf, pt(0), pt(0.66), 0.136);
      rod(p.leaf, pt(0.56), pt(0.98), 0.29, 0.02);
    }
  },
  turn({ line, rod, accent }) {
    line(accent, [-0.66, -1.11, 0.32], [-0.66, 0.5, 0.32], [0.72, 0.5, 0.32]);
    rod(p.gold, [0.49, 0.5, 0.32], [1.43, 0.5, 0.32], 0.53, 0.01);
  },
  wheels({ rim, rod }) {
    for (const s of sides) rim(p.slate, 0.8 * s, -0.62, 0.23, 0.47, 0.47, 8);
    rod(p.red, [-0.83, -0.62, 0.3], [0.83, -0.62, 0.3], 0.101);
  },
  ship({ rod, line }) {
    line(p.brown, [-1.39, -0.25, 0.37], [-0.72, -0.97, 0.37], [0.72, -0.97, 0.37], [1.39, -0.25, 0.37]);
    rod(p.paper, [0.29, 0.05, 0.33], [0.29, 1.33, 0.33], 0.58, 0.018);
  },
  baton({ rod, accent }) {
    rod(accent, [-1.13, -0.94, 0.46], [1.13, 0.94, 0.46], 0.155);
    for (const s of sides) rod(p.gold, [s * 0.83, s * 0.68, 0.46], [s * 1.16, s * 0.97, 0.46], 0.21);
  },
  // Language, instruments and brushwork.
  arc({ line }) {
    for (const i of sides) {
      const pos = (k: number): Vec => [
        (1.27 + i * 0.12) * cos((k * PI) / 8),
        (1.27 + i * 0.12) * sin((k * PI) / 8) - 0.21,
        0.06,
      ];
      for (let j = 0; j < 8; j++) line(i < 0 ? p.sky : p.blush, pos(j), pos(j + 1));
    }
  },
  sound({ line, accent }) {
    for (const s of sides)
      line(
        accent,
        [s * 0.78, 0.98, 0.2],
        [s * 1.21, 0.62, 0.17],
        [s * 1.37, 0, 0.11],
        [s * 1.21, -0.62, 0.17],
        [s * 0.78, -0.98, 0.2],
      );
  },
  bell({ rod, oval }) {
    rod(p.gold, [0, -0.77, 0.41], [0, 0.73, 0.41], 1.02, 0.38);
    oval(p.orange, 0, -0.92, 0.37, 0.27);
    oval(p.cream, 0, 0.94, 0.37, 0.244);
  },
  drum({ rod, oval }) {
    for (const s of sides) {
      rod(p.brown, [s * 0.4, -0.77, 0.54], [s * 1.19, 0.87, 0.44], 0.095);
      oval(p.red, s * 1.19, 0.87, 0.44, 0.21);
    }
  },
  trumpet({ rod }) {
    rod(p.gold, [-1.12, -0.42, 0.26], [0.6, 0.32, 0.26], 0.147, 0.21);
    rod(p.orange, [0.42, 0.24, 0.26], [1.21, 0.62, 0.26], 0.16, 0.65);
  },
  fan({ rod, accent }) {
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.4;
      rod(
        i % 2 === 0 ? p.cream : accent,
        [0, -0.64, 0],
        [1.39 * sin(a), 1.49 * cos(a) - 0.14, -0.23],
        0.072,
        0.32,
      );
    }
  },
  ink({ oval }) {
    for (const i of three) oval(p.night, -0.92 + i * 0.39, -0.17 + i * 0.54, 0.27, 0.18, 0.358, -0.63);
    oval(p.night, 0.84, -0.58, 0.34, 0.27);
  },
  letter({ line, accent }) {
    line(accent, [-1, -1, 0.35], [0, 1.39, 0.35], [1, -1, 0.35]);
    line(p.cream, [-0.76, -0.26, 0.41], [0.76, -0.26, 0.41]);
  },
  envelope({ rim, line }) {
    rim(p.paper, 0, 0, 0.31, 1.49, 1.13, 4, PI / 4);
    line(p.red, [-1, 0.76, 0.34], [0, -0.27, 0.41], [1, 0.76, 0.34]);
  },
  pages({ rod }) {
    for (const s of sides)
      for (const i of three)
        rod(
          i === 0 ? p.paper : p.sand,
          [0, -0.36, 0.2 + i * 0.16],
          [s * 1.18, 0.31 + 0.42 * i, 0.21],
          0.063,
          0.22,
        );
  },
  hands({ rod, oval }) {
    for (const s of sides) {
      rod(p.sand, [s * 1.28, -0.29, 0.46], [s * 0.48, 0.03, 0.52], 0.27, 0.18);
      oval(p.cream, s * 0.88, 0.22, 0.49, 0.16, 0.42, -s * 0.46);
    }
  },
  ribbon({ line, accent }) {
    for (const s of sides)
      line(
        accent,
        [0, -0.21, 0.45],
        [s * 0.89, 0.95, 0.44],
        [s * 1.29, 0.12, 0.37],
        [0, -0.21, 0.45],
        [s * 0.89, -1.17, 0.38],
      );
  },
  links({ rim, accent }) {
    for (const s of sides) rim(accent, s * 0.67, 0.25 * s, 0.31 * s, 0.76, 0.54, 8);
  },
  chain({ rim, accent }) {
    for (const i of three) rim(i === 0 ? p.gold : accent, 0.86 * i, 0.34 * i, 0.48, 0.56, 0.42, 6);
  },
  pairs({ rim, accent }) {
    for (const s of sides) rim(accent, s * 0.81, 0.61 * s, 0.28, 0.58, 0.58, 4, PI / 4);
  },
  key({ rod, rim }) {
    rim(p.gold, 0.26, 0.74, 0.28, 0.56, 0.56, 8);
    rod(p.gold, [0.08, 0.2, 0.38], [-0.61, -1.31, 0.38], 0.157);
    for (const i of sides)
      rod(p.gold, [-0.5 + i * 0.11, -1 + i * 0.22, 0.38], [-0.11 + i * 0.11, -1.19 + i * 0.22, 0.38], 0.117);
  },
  blades({ rod, accent }) {
    for (const s of sides) rod(accent, [s * 0.13, -0.76, 0.53], [s * 1.3, 0.95, 0], 0.251, 0.006);
  },
  split({ rod, accent }) {
    for (const s of sides) rod(accent, [s * 0.53, 0.5, 0.5], [s * 0.53, -1.36, 0.31], 0.174, 0.006);
  },
  lance({ rod, accent }) {
    rod(accent, [-0.94, -0.46, 0.47], [1.42, 0.83, 0.27], 0.32, 0.017);
  },
} satisfies Record<string, (tools: Tools) => void>;

export type SkillCrest = keyof typeof crests;

export function addSkillCrest(m: Model, crest: SkillCrest, accent: string) {
  crests[crest](tools(m, accent));
}
