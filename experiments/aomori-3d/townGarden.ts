import { DodecahedronGeometry, SphereGeometry } from 'three';
import type { RoomArt } from './interior/art';

const leaf = new DodecahedronGeometry(0.5);
const fruit = new SphereGeometry(0.5, 7, 5);
const shades = [0x316e3c, 0x548b31, 0x98bf43];
const sides = [-1, 1];

export function grove({ box, cylinder, oval }: RoomArt, tile: number, h: number) {
  if (tile === 71) {
    // A segmented trunk and a fan of drooping fronds.
    for (let i = 0; i < 5; i++)
      cylinder(
        i % 2 ? 0xae7850 : 0x936238,
        0,
        h * (0.072 + 0.137 * i),
        0,
        0.129 - 0.01 * i,
        h * 0.146,
        0.114 - 0.01 * i,
      );
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7;
      const dx = Math.sin(a) * h,
        dz = Math.cos(a) * h;
      const paint = shades[i % 3]!;
      oval(paint, dx * 0.155, h * 0.737, dz * 0.155, h * 0.125, h * 0.052, h * 0.421, a, 0, -0.214);
      oval(paint, dx * 0.36, h * 0.67, dz * 0.36, h * 0.106, h * 0.047, h * 0.249, a, 0, 0.657);
    }
    for (const s of sides) oval(0x9e6529, 0.088 * s, h * 0.647, 0.066, 0.153, 0.188, 0.151);
  } else {
    // A small staggered cluster of bamboo culms.
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.207,
        z = i === 0 ? 0.112 : -0.12;
      const height = h * (0.86 - 0.1 * i);
      cylinder(0x84a841, x, height / 2, z, 0.058, height, 0.041, 0, 0, 7);
      for (let k = 1; k <= 5; k++) {
        const y = (height * k) / 5;
        cylinder(0x567d35, x, y, z, 0.059, 0.044, 0.064, 0, 0, 7);
        if (k < 3) continue;
        const side = (k + i) % 2 ? -1 : 1;
        box(0x69983a, x + side * 0.094, y + 0.072, z, 0.235, 0.029, 0.041, 0, side * 0.63);
        oval(0x3e8a44, x + side * 0.177, y + 0.079, z, 0.27, 0.082, 0.112, 0, -side * 0.41);
        oval(0x86b43b, x + side * 0.177, y + 0.165, z + 0.062, 0.273, 0.088, 0.123, 0.14, side * 0.37);
      }
    }
  }
}

export function townCrop({ box, stage }: RoomArt, x: number, z: number, tile: number) {
  const bud = (c: number, u: number, h: number, v: number, w: number, d = w, b = w, rz = 0) =>
    stage.put(fruit, c, x + u, h, z + v, w, b, d, rz);
  const green = (
    u: number,
    h: number,
    v: number,
    w: number,
    d: number,
    b: number,
    rz = 0,
    paint = 0x639635,
  ) => stage.put(leaf, paint, x + u, h, z + v, w, b, d, rz);
  if (tile === 77) {
    for (const s of sides) box(0x825338, s * 0.405, 0.471, 0, 0.057, 0.942, 0.059);
    for (const s of sides) box(0xa67549, 0, 0.915, s * 0.225, 0.962, 0.06, 0.054);
    for (let i = -2; i <= 2; i++) {
      const u = 0.191 * i;
      box(0x86593b, u, 0.87, 0, 0.054, 0.067, 0.766);
      green(u, 0.981, 0, 0.467, 0.869, 0.29, 0.05 * i, shades[(i + 2) % 3]);
      if (i % 2 === 0) {
        for (const s of sides) {
          bud(0x674179, u + 0.039 * s, 0.801, 0.251, 0.105);
          bud(0x874188, u + 0.034 * s, 0.722, 0.291, 0.091);
        }
        bud(0x714283, u, 0.648, 0.297, 0.08);
      }
    }
    return;
  }
  if (tile === 79) {
    for (const side of sides) {
      const v = side * 0.241;
      green(0, 0.221, v, 1.157, 0.531, 0.497, 0, 0x43772a);
      for (let i = -2; i <= 2; i++)
        green(i * 0.209, 0.367, v, 0.308, 0.441, 0.224, 0, i % 2 ? 0x8fbc37 : 0x73a62a);
    }
    return;
  }
  for (const a of sides)
    for (const b of sides) {
      const u = a * 0.235,
        v = b * 0.229;
      const tone = Math.abs(x * 3 + z + a + b) % 3;
      if (tile === 82) {
        for (const side of sides)
          green(u + side * 0.113, 0.158, v, 0.201, 0.442, 0.283, side * 0.58, 0x477833);
        bud(0x9dcb61, u, 0.202, v, 0.312, 0.333, 0.307);
        green(u - 0.027, 0.323, v, 0.144, 0.299, 0.087, 0.131, 0xbada6a);
      } else if (tile === 83) {
        for (const side of sides) {
          green(u + 0.094 * side, 0.145, v, 0.084, 0.143, 0.334, -0.727 * side, 0x3e7b47);
          green(u + 0.039 * side, 0.51, v, 0.088, 0.104, 0.229, -0.423 * side, 0x5d903c);
        }
        bud(0xf7ad2d, u, 0.315, v, 0.203, 0.201, 0.315);
        for (const side of sides)
          for (const k of [0, 1])
            bud(0xc87923, u + side * 0.041, 0.269 + 0.081 * k, v + 0.078, 0.033, 0.032, 0.047);
      } else if (tile === 87) {
        green(u, 0.086, v, 0.524, 0.397, 0.115, 0.049);
        bud(0x408654, u, 0.22, v, 0.363, 0.368, 0.347);
        for (const side of sides) bud(0x1d5b43, u + 0.069 * side, 0.218, v, 0.07, 0.35, 0.327);
      } else if (tile === 85) {
        for (const side of sides) {
          green(u + side * 0.054, 0.152, v, 0.207, 0.265, 0.225, side * 0.69, 0x3e7735);
          bud(0xe7452a, u + side * 0.097, 0.132, v + 0.104, 0.105, 0.113, 0.152);
          green(u + side * 0.099, 0.19, v + 0.105, 0.089, 0.093, 0.034);
        }
      } else if (tile === 86 || tile === 80) {
        for (const side of sides) {
          const q = u + side * 0.084;
          box(tile === 86 ? 0xb88d33 : 0x697932, q, 0.179, v, 0.026, 0.358, 0.029);
          bud(tile === 86 ? 0xffce58 : 0x8558be, q, 0.409, v, 0.114, 0.091, 0.257, -0.202 * side);
        }
      } else {
        const tulip = tile === 81;
        const c = tulip ? [0xeb4846, 0xf6c743, 0xe76e92] : [0x558ed8, 0x76b1f6, 0xa8d9ee];
        for (const s of sides) green(u + s * 0.046, 0.142, v, 0.134, 0.196, 0.288, -s * 0.551);
        bud(c[tone]!, u, 0.297, v, tulip ? 0.138 : 0.297, tulip ? 0.138 : 0.29, tulip ? 0.219 : 0.18);
        if (!tulip) bud(0xf9f2c1, u, 0.372, v, 0.081);
      }
    }
}

export function plazaAnimal({ box, oval, cylinder }: RoomArt, shisa: boolean, flip: number) {
  const hide = shisa ? 0xba5833 : 0xa56633,
    cream = 0xffdfaf;
  if (shisa) {
    box(0x817166, 0, 0.085, 0, 0.876, 0.171, 0.722);
    box(0xbca282, 0, 0.192, 0, 0.924, 0.074, 0.745);
    oval(hide, 0, 0.52, -0.07, 0.538, 0.543, 0.606);
    oval(0x8b341c, 0, 0.793, 0.091, 0.753, 0.728, 0.526);
    oval(0xd8753d, 0, 0.777, 0.205, 0.605, 0.512, 0.413);
    oval(0x592e28, 0, 0.698, 0.384, 0.407, flip < 0 ? 0.202 : 0.069, 0.129);
    oval(0x432b29, 0, 0.798, 0.431, 0.164, 0.088, 0.081);
    for (const s of sides) {
      oval(hide, 0.229 * s, 0.392, 0.122, 0.193, 0.404, 0.264);
      cylinder(0xdb8e51, 0.241 * s, 1.011, 0.123, 0.128, 0.316, 0.016, 0, -0.362 * s, 5);
      oval(cream, 0.129 * s, 0.869, 0.366, 0.154, 0.135, 0.096);
      oval(0x352626, 0.125 * s, 0.862, 0.413, 0.063, 0.081, 0.032);
      if (flip < 0) box(cream, 0.101 * s, 0.748, 0.455, 0.052, 0.082, 0.043);
      for (const h of [0.641, 0.83, 0.994]) oval(0xa34523, 0.293 * s, h, 0.165, 0.196, 0.205, 0.145);
    }
    return;
  }
  oval(hide, -0.083 * flip, 0.483, 0, 0.644, 0.347, 0.38);
  oval(cream, -0.372 * flip, 0.529, 0, 0.205, 0.219, 0.26);
  oval(hide, 0.144 * flip, 0.699, 0.057, 0.223, 0.536, 0.248, 0, -0.296 * flip);
  oval(hide, 0.251 * flip, 0.947, 0.135, 0.316, 0.286, 0.32);
  oval(cream, 0.274 * flip, 0.899, 0.247, 0.244, 0.154, 0.25);
  oval(0x3c2b22, 0.28 * flip, 0.93, 0.365, 0.102, 0.064, 0.045);
  for (const s of sides) {
    oval(hide, 0.251 * flip + 0.148 * s, 1.048, 0.091, 0.145, 0.219, 0.083, 0, -0.87 * s);
    oval(0x322423, 0.251 * flip + 0.101 * s, 0.974, 0.26, 0.045, 0.064, 0.047);
    for (const k of sides) {
      box(0x633d2a, 0.179 * s - 0.082 * flip, 0.209, k * 0.103, 0.061, 0.424, 0.065);
      oval(cream, 0.084 * s - 0.09 * flip, 0.528, 0.168 * k, 0.062, 0.059, 0.042);
    }
  }
}
