import type { RoomArt } from './art';

type Town = 'hokkaido' | 'iwate' | 'akita';
type Craft = 'specialty' | 'workbench' | 'keepsake' | 'emblem';
const dark = 0x422526,
  oak = 0x985132,
  honey = 0xd88e47,
  birch = 0xf1be75,
  ivory = 0xffefd1;
const ink = 0x252438,
  green = 0x5c963b,
  red = 0xd13222,
  gold = 0xffbe42,
  steel = 0x8ba7ab;
const sides = [-1, 1];
const accent = { hokkaido: 0x286285, iwate: 0x9a2421, akita: 0x6b7337 };

function stand(a: RoomArt, town: Town, w: number, d: number) {
  const { box } = a;
  const half = w / 2 - 0.13;
  box(dark, 0, 0.052, 0, w - 0.18, 0.104, d - 0.14);
  box(oak, 0, 0.275, 0, w - 0.23, 0.39, d - 0.22);
  box(accent[town], 0, 0.286, d / 2 - 0.103, w - 0.34, 0.29, 0.043);
  for (const side of sides) {
    box(honey, half * side, 0.284, d / 2 - 0.094, 0.1, 0.383, 0.1);
    box(birch, 0, 0.282 + side * 0.119, d / 2 - 0.075, w - 0.33, 0.022, 0.03);
  }
  for (let i = 1 - w; i < w; i += 2)
    box(gold, i * 0.35, 0.285, d / 2 - 0.069, 0.115, 0.115, 0.038, 0, Math.PI / 4);
  box(dark, 0, 0.485, 0, w - 0.12, 0.08, d - 0.08);
  box(honey, 0, 0.556, 0, w - 0.06, 0.088, d - 0.056);
}

// The salmon from the fishmonger also appears in the carver's bear.
function salmon(a: RoomArt, x: number, y: number, z: number, s: number) {
  const { oval } = a;
  const blue = 0x35526c;
  oval(steel, x, y, z, 0.75 * s, 0.225 * s, 0.19 * s);
  oval(blue, x, y + 0.055 * s, z - 0.014 * s, 0.707 * s, 0.151 * s, 0.169 * s);
  oval(ivory, x, y - 0.042 * s, z + 0.039 * s, 0.606 * s, 0.112 * s, 0.121 * s);
  for (const side of sides)
    oval(blue, x - 0.41 * s, y + 0.054 * s * side, z, 0.211 * s, 0.105 * s, 0.087 * s, 0, -side * 0.62);
  oval(0xdd8060, x + 0.04 * s, y + 0.005 * s, z + 0.086 * s, 0.202 * s, 0.077 * s, 0.047 * s, 0, 0.4);
  oval(ink, x + 0.244 * s, y + 0.028 * s, z + 0.078 * s, 0.059 * s, 0.059 * s, 0.04 * s);
}
function market(a: RoomArt) {
  const { box, oval } = a;
  stand(a, 'hokkaido', 2, 1);
  box(0x76cde0, -0.258, 0.632, 0, 1.283, 0.072, 0.82);
  for (let i = -3; i <= 3; i++)
    for (let j = -2; j <= 2; j++) {
      box(
        (i + j) % 2 ? 0xc8f7fd : 0x97dfe8,
        -0.26 + 0.17 * i,
        0.666,
        0.153 * j,
        0.136,
        0.089,
        0.124,
        i * j * 0.46,
      );
    }
  salmon(a, -0.223, 0.815, -0.217, 1.09);
  // Paired claws and three legs on each side, visible from the steep room camera.
  const shell = 0xef4524;
  for (const side of sides) {
    for (let j = -1; j <= 1; j++)
      box(shell, -0.26 + side * 0.292, 0.769, 0.166 + j * 0.1, 0.233, 0.054, 0.053, -side * j * 0.41);
    oval(shell, -0.26 + side * 0.239, 0.835, 0.295, 0.173, 0.133, 0.174);
    oval(ink, -0.26 + side * 0.094, 0.89, 0.241, 0.057, 0.063, 0.057);
  }
  oval(shell, -0.26, 0.796, 0.133, 0.463, 0.206, 0.298);
  oval(0xff9953, -0.26, 0.882, 0.126, 0.277, 0.052, 0.193);
  for (const side of sides) box(birch, 0.602 + side * 0.239, 0.671, 0, 0.057, 0.151, 0.835);
  for (let row = -1; row <= 1; row++) {
    box(birch, 0.602, 0.667, 0.389 * row, 0.524, 0.135, 0.04);
    for (const side of sides) {
      const x = 0.612 + side * 0.106,
        z = row * 0.227 - 0.02;
      oval(row === 1 ? 0xdd9438 : 0xe5b365, x, 0.758, z, 0.205, 0.207, 0.196);
      if (row === 1) oval(green, x, 0.87, z, 0.051, 0.12, 0.063);
      else oval(oak, x + 0.027, 0.858, z + 0.019, 0.046, 0.021, 0.037);
    }
  }
}

function soba(a: RoomArt) {
  const { box, oval, cylinder } = a;
  stand(a, 'iwate', 2, 1);
  box(ink, 0, 0.625, 0, 1.827, 0.05, 0.825);
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.51;
    const count = i === 0 ? 5 : i > 0 ? 3 : 4;
    for (let n = 0; n < count; n++) {
      const y = 0.713 + 0.124 * n;
      cylinder(0x491918, x, y, -0.178, 0.119, 0.128, 0.209);
      cylinder(red, x, y + 0.06, -0.178, 0.211, 0.034);
      cylinder(0x8d251e, x, y + 0.08, -0.178, 0.183, 0.012);
    }
    cylinder(red, x, 0.734, 0.241, 0.118, 0.17, 0.206);
    cylinder(0xf4c282, x, 0.819, 0.241, 0.177, 0.021);
    for (const side of sides) {
      oval(ivory, x + 0.051 * side, 0.839, 0.241, 0.113, 0.044, 0.201, 0.59 * side);
      oval(green, x - 0.027 * side, 0.857, 0.221, 0.063, 0.043, 0.06);
    }
  }
  for (const side of sides) box(birch, 0.802 + side * 0.033, 0.679, 0.03, 0.025, 0.026, 0.68, -0.096);
}

function hearth(a: RoomArt) {
  const { box, oval, cylinder } = a;
  box(dark, 0, 0.184, 0, 1.782, 0.368, 0.778);
  box(oak, 0, 0.398, 0, 1.934, 0.135, 0.927);
  box(0x382f32, 0, 0.461, 0, 1.712, 0.035, 0.735);
  for (const side of sides) {
    box(honey, 0, 0.483, 0.403 * side, 1.895, 0.059, 0.082);
    box(honey, 0.888 * side, 0.483, 0, 0.084, 0.059, 0.81);
  }
  for (let i = -3; i <= 3; i++)
    for (let j = -1; j <= 1; j++)
      oval(
        j === 0 ? 0xff732a : (i + j) % 2 ? 0x534343 : 0xc73921,
        i * 0.194,
        0.505,
        j * 0.176,
        0.235,
        0.121,
        0.187,
      );
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.327,
      z = i % 2 === 0 ? 0.077 : -0.115,
      t = -i * 0.096;
    cylinder(birch, x, 0.758, z, 0.026, 0.645, 0.026, 0, t);
    oval(0xffde91, x + 0.033 * i, 1.071, z, 0.169, 0.613, 0.174, 0, t);
    for (let j = -1; j <= 1; j++) {
      oval(0xbb622e, x + 0.033 * i + j * 0.011 * i, 1.066 + j * 0.114, z + 0.075, 0.122, 0.051, 0.032, 0, t);
    }
  }
}

function bench(a: RoomArt, town: Town) {
  const { box } = a;
  for (const side of sides) {
    for (const end of sides) {
      box(dark, side * 1.221, 0.334, end * 0.674, 0.208, 0.668, 0.208);
      box(honey, side * 1.221, 0.14, end * 0.674, 0.226, 0.083, 0.226);
    }
    box(oak, 0, 0.477, 0.683 * side, 2.54, 0.206, 0.114);
  }
  box(oak, 0, 0.63, 0, 2.87, 0.137, 1.834);
  for (let i = -2; i <= 2; i++) box(i % 2 ? honey : 0xe1a05a, 0, 0.749, i * 0.37, 2.923, 0.102, 0.364);
  box(accent[town], 0.015, 0.816, 0, 1.674, 0.032, 1.585);
  for (const side of sides) box(birch, side * 0.756, 0.837, 0, 0.037, 0.014, 1.57);
  // Chisels and a mallet on the clear end of the bench.
  for (const side of sides) {
    const x = 1.142 + 0.116 * side;
    box(steel, x, 0.842, 0.16, 0.099, 0.081, 0.551);
    box(dark, x, 0.872, 0.523, 0.127, 0.126, 0.373);
    box(gold, x, 0.872, 0.362, 0.132, 0.132, 0.053);
  }
  box(oak, 1.124, 0.879, -0.396, 0.117, 0.123, 0.661);
  box(town === 'iwate' ? ink : birch, 1.124, 0.917, -0.581, 0.509, 0.224, 0.212);
}

function bear(a: RoomArt) {
  const { box, oval, cylinder } = a;
  const fur = 0x60301d,
    belly = 0x9e542a;
  cylinder(dark, 0, 0.891, 0, 0.692, 0.115, 0.659, 0, 0, 10);
  oval(fur, 0, 1.304, -0.09, 1.135, 0.872, 0.969);
  for (const side of sides) {
    oval(fur, side * 0.411, 1.112, 0.159, 0.329, 0.413, 0.526);
    oval(belly, side * 0.373, 1.049, 0.359, 0.317, 0.184, 0.31);
    oval(fur, side * 0.34, 1.967, 0.098, 0.313, 0.321, 0.209);
    oval(belly, side * 0.34, 1.967, 0.179, 0.188, 0.175, 0.11);
  }
  oval(0x743817, 0, 1.699, 0.181, 1.035, 0.849, 0.785);
  oval(0xd28642, 0, 1.581, 0.547, 0.52, 0.369, 0.294);
  for (const side of sides) {
    oval(ink, side * 0.198, 1.783, 0.515, 0.098, 0.112, 0.085);
    oval(ivory, side * 0.205, 1.809, 0.549, 0.034, 0.034, 0.034);
  }
  oval(ink, 0, 1.67, 0.678, 0.206, 0.135, 0.114);
  salmon(a, 0.067, 1.45, 0.633, 1.44);
  for (let i = 0; i < 3; i++)
    box(i % 2 ? birch : honey, -1.102, 0.898 + i * 0.189, -0.393, 0.53, 0.19, 0.724, i * 0.114);
  for (let i = -1; i <= 1; i++)
    oval(birch, -1.134 + i * 0.124, 0.877, 0.417 + i * 0.109, 0.223, 0.114, 0.104, i * 0.7);
}

function kettle(a: RoomArt, x: number, y: number, z: number, s: number) {
  const { oval, cylinder, box } = a;
  const iron = 0x303849,
    edge = 0x495464;
  cylinder(ink, x, y + 0.05 * s, z, 0.336 * s, 0.1 * s);
  oval(iron, x, y + 0.316 * s, z, 1.025 * s, 0.645 * s, 0.94 * s);
  for (let i = 0; i < 11; i++) {
    const t = (Math.PI * (i + 0.5)) / 11;
    box(
      ink,
      x + 0.426 * s * Math.cos(t),
      y + (0.51 + 0.558 * Math.sin(t)) * s,
      z,
      0.068 * s,
      0.18 * s,
      0.087 * s,
      0,
      t,
    );
  }
  for (const side of sides) {
    oval(edge, x + side * 0.443 * s, y + 0.491 * s, z, 0.148 * s, 0.163 * s, 0.175 * s);
    oval(gold, x + side * 0.443 * s, y + 0.495 * s, z + 0.078 * s, 0.07 * s, 0.086 * s, 0.051 * s);
  }
  cylinder(ink, x, y + 0.611 * s, z, 0.359 * s, 0.075 * s, 0.267 * s);
  oval(edge, x, y + 0.656 * s, z, 0.552 * s, 0.082 * s, 0.555 * s);
  oval(ink, x, y + 0.719 * s, z, 0.163 * s, 0.139 * s, 0.159 * s);
  cylinder(iron, x + 0.502 * s, y + 0.422 * s, z, 0.13 * s, 0.504 * s, 0.069 * s, 0, -0.738);
  cylinder(ink, x + 0.672 * s, y + 0.607 * s, z, 0.086 * s, 0.047 * s, 0.105 * s);
  for (let i = -3; i <= 3; i++)
    for (let j = 0; j < 3; j++) {
      const t = i * 0.371 + j * 0.117;
      const r = (j === 0 ? 0.469 : j === 1 ? 0.478 : 0.414) * s;
      oval(
        edge,
        x + r * Math.sin(t),
        y + (0.248 + 0.111 * j) * s,
        z + r * Math.cos(t),
        0.056 * s,
        0.06 * s,
        0.058 * s,
      );
    }
}
function foundry(a: RoomArt) {
  const { box, cylinder, oval } = a;
  kettle(a, -0.119, 0.832, 0, 1.181);
  // Beside the finished kettle, two halves of its sand mould and a casting ladle.
  for (const side of sides) {
    cylinder(oak, -1.12, 0.936, 0.38 * side, 0.272, 0.27);
    cylinder(0xcb9458, -1.12, 1.071, 0.38 * side, 0.246, 0.039);
    oval(dark, -1.12, 1.09, 0.38 * side, 0.355, 0.07, 0.347);
    cylinder(ink, -1.12, 1.119, 0.38 * side, 0.133, 0.034);
  }
  box(ink, -1.412, 0.87, 0, 0.056, 0.058, 0.763);
  oval(ink, -1.349, 0.896, 0.505, 0.174, 0.165, 0.263);
}
function lunchbox(a: RoomArt, x: number, y: number, z: number, r: number, filled: boolean) {
  const { cylinder, oval, box } = a;
  const h = r * 0.711;
  cylinder(honey, x, y + h / 2, z, r, h);
  for (let i = 0; i <= 2; i++)
    cylinder(i === 1 ? 0xd2934f : birch, x, y + h * (0.128 + i * 0.37), z, r + 0.009, h * 0.205);
  for (const side of sides)
    box(0x823c20, x + r * side * 0.112, y + h * 0.469, z + r, r * 0.122, h * 0.785, 0.026);
  cylinder(filled ? ivory : 0xffd78b, x, y + h, z, r * 0.9, 0.04);
  if (!filled) return;
  oval(red, x - 0.139 * r, y + h + 0.046, z + 0.106 * r, r * 0.44, r * 0.257, r * 0.44);
  for (let j = -1; j <= 1; j++) {
    box(0xffbe27, x + r * 0.551, y + h + 0.067, z + j * 0.266 * r, r * 0.42, 0.155, r * 0.217);
    oval(green, x + r * 0.267, y + h + 0.069, z + j * 0.303 * r, r * 0.204, 0.112, r * 0.411, 0.539);
  }
}
function cedarShop(a: RoomArt) {
  const { cylinder, box } = a;
  lunchbox(a, -0.133, 0.832, 0.146, 0.611, true);
  cylinder(honey, -0.083, 1.318, -0.481, 0.572, 0.149, 0.572, 1.11);
  cylinder(birch, -0.083, 1.354, -0.41, 0.559, 0.033, 0.559, 1.11);
  for (const side of sides)
    box(oak, -0.083, 1.376 + 0.116 * side, -0.389 - 0.214 * side, 0.802, 0.034, 0.074, 0, 0, 1.11);
  for (let i = 0; i < 3; i++) lunchbox(a, -1.123, 0.8 + 0.21 * i, -0.361, 0.272, false);
  for (let j = -1; j <= 1; j++)
    box(j ? birch : honey, -1.114 + j * 0.113, 0.851, 0.448, 0.089, 0.102, 0.703, 0.103);
}

function souvenir(a: RoomArt, town: Town) {
  const { box, oval, cylinder } = a;
  stand(a, town, 1, 1);
  if (town === 'iwate') {
    box(0xa32d25, 0, 0.619, 0, 0.779, 0.038, 0.708);
    kettle(a, -0.103, 0.638, -0.074, 0.662);
    cylinder(ivory, 0.25, 0.714, 0.236, 0.107, 0.157, 0.128);
    cylinder(0x9b9e4a, 0.25, 0.799, 0.236, 0.11, 0.012);
  } else if (town === 'hokkaido') {
    oval(0x38658f, 0, 0.797, 0, 0.495, 0.486, 0.462);
    cylinder(0xacc8cb, 0, 1.011, 0, 0.128, 0.145, 0.157);
    for (let i = -2; i <= 2; i++) {
      const h = 1.427 - Math.abs(i) * 0.086,
        z = i % 2 === 0 ? 0.071 : -0.044;
      cylinder(green, i * 0.059, (h + 1.02) / 2, z, 0.017, h - 0.971, 0.017, 0, -i * 0.209);
      for (let j = 0; j < 3; j++)
        oval(
          j % 2 ? 0xa087de : 0x8040ae,
          i * (0.122 + j * 0.016),
          h + j * 0.08,
          z,
          0.138 - 0.019 * j,
          0.168,
          0.128,
          0,
          -i * 0.192,
        );
    }
    for (const side of sides) oval(green, side * 0.183, 1.157, 0.104, 0.341, 0.091, 0.135, 0, side * 0.373);
  } else {
    cylinder(dark, 0, 0.654, 0, 0.286, 0.108);
    cylinder(honey, 0, 1.165, 0, 0.026, 0.971);
    for (let i = 0; i < 3; i++) {
      const y = 1.047 + i * 0.293;
      box(honey, 0, y, 0, 0.811, 0.039, 0.045);
      for (let j = -1; j <= 1; j++) {
        const x = j * 0.264;
        cylinder(dark, x, y - 0.143, 0, 0.067, 0.264);
        oval(0xffc040, x, y - 0.145, 0, 0.222, 0.24, 0.222);
        oval(red, x, y - 0.145, 0.103, 0.078, 0.083, 0.028);
      }
    }
  }
}

function crest(a: RoomArt, town: Town) {
  const { oval, box } = a;
  if (town === 'hokkaido') {
    for (let i = 0; i < 6; i++) {
      const t = (i * Math.PI) / 3,
        x = Math.cos(t),
        y = Math.sin(t);
      box(ivory, x * 0.171, y * 0.171, 0, 0.336, 0.049, 0.048, 0, t);
      for (const side of sides)
        box(
          0xb7eeff,
          x * 0.251 - y * side * 0.044,
          y * 0.251 + x * side * 0.044,
          0.007,
          0.141,
          0.041,
          0.043,
          0,
          t + side * 0.735,
        );
    }
    oval(gold, 0, 0, 0.031, 0.156, 0.156, 0.061);
  } else if (town === 'iwate') {
    oval(gold, 0, -0.089, 0, 0.766, 0.387, 0.084);
    box(ivory, 0, -0.277, 0.01, 0.343, 0.081, 0.074);
    box(red, 0, -0.084, 0.054, 0.706, 0.087, 0.036);
    oval(ink, 0, 0.034, 0.027, 0.642, 0.087, 0.04);
    for (let j = -1; j <= 1; j++)
      box(birch, -0.106 + j * 0.062, 0.124, 0.051, 0.03, 0.211, 0.026, 0, j * 0.078);
    for (const side of sides) box(ivory, 0.12, 0.183 + 0.084 * side, 0.028, 0.789, 0.042, 0.041, 0, 0.164);
  } else {
    box(birch, 0, -0.021, 0, 0.774, 0.045, 0.06, 0, 0.79);
    oval(gold, 0.222, 0.203, 0.023, 0.241, 0.117, 0.086, 0, 0.79);
    for (let j = -1; j <= 1; j++)
      for (const side of sides)
        oval(
          gold,
          0.087 * j + 0.07 * side,
          0.087 * j - 0.087 * side,
          0.017,
          0.192,
          0.103,
          0.084,
          0,
          side < 0 ? 1.408 : 0.112,
        );
    oval(0xb6ce60, -0.242, -0.054, -0.002, 0.306, 0.115, 0.082, 0, -0.831);
  }
}

export function craftNorth(a: RoomArt, town: Town, kind: Craft): void {
  if (kind === 'emblem') return crest(a, town);
  if (kind === 'keepsake') return souvenir(a, town);
  if (kind === 'specialty') {
    if (town === 'hokkaido') return market(a);
    if (town === 'iwate') return soba(a);
    return hearth(a);
  }
  bench(a, town);
  if (town === 'hokkaido') return bear(a);
  if (town === 'iwate') return foundry(a);
  cedarShop(a);
}
