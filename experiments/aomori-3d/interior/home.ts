import type { TownId } from './towns';
import { textiles } from './regionalArt';
import type { RoomArt } from './art';

export type HomePiece =
  | 'bed'
  | 'table'
  | 'stool'
  | 'hearth'
  | 'kitchen'
  | 'dresser'
  | 'plant'
  | 'bookcase'
  | 'appleBasket'
  | 'desk'
  | 'sofa';

const walnut = 0x643b2d;
const cedar = 0x99542f;
const oak = 0xc18049;
const maple = 0xe7ad6b;
const brass = 0xffc052;
const linen = 0xffefd1;
const indigo = 0x334c77;
const teal = 0x257e79;
const red = 0xce402d;
const iron = 0x39404b;
const sides = [-1, 1];

function fruit(art: RoomArt, x: number, y: number, z: number, skin = red) {
  art.oval(skin, x, y, z, 0.23, 0.215, 0.22);
  art.cylinder(walnut, x, y + 0.11, z, 0.012, 0.08, 0.012, 0, 0.3);
  art.oval(0x77a735, x + 0.05, y + 0.13, z, 0.14, 0.034, 0.069, 0, 0.35);
}

function tea(art: RoomArt, x: number, y: number, z: number) {
  art.cylinder(indigo, x, y + 0.02, z, 0.165, 0.04);
  art.cylinder(linen, x, y + 0.12, z, 0.075, 0.16, 0.11);
  art.cylinder(0x8a9b49, x, y + 0.201, z, 0.088, 0.004);
}

function leaves(art: RoomArt, x: number, z: number) {
  art.cylinder(0xb94b2e, x, 0.18, z, 0.17, 0.36, 0.25);
  art.cylinder(maple, x, 0.23, z, 0.228, 0.055, 0.24);
  art.cylinder(0xe37d48, x, 0.36, z, 0.275, 0.08);
  art.cylinder(walnut, x, 0.398, z, 0.234, 0.015);
  for (let i = 0; i < 9; i++) {
    const angle = (i * Math.PI * 2) / 9;
    const tall = i % 2 === 0;
    const r = tall ? 0.107 : 0.2;
    art.oval(
      tall ? 0x6aab45 : 0x318356,
      x + Math.cos(angle) * r,
      tall ? 0.65 : 0.52,
      z - Math.sin(angle) * r,
      0.18,
      tall ? 0.57 : 0.48,
      0.12,
      angle,
      tall ? -0.42 : -1.08,
    );
  }
}

function readingDesk(art: RoomArt) {
  // Open field notes, a ribbon bookmark, ink well and an angled brush.
  art.box(indigo, -0.12, 0.686, 0.045, 0.84, 0.03, 0.55);
  for (const side of sides) {
    const cx = -0.12 + side * 0.194;
    art.box(linen, cx, 0.728, 0.045, 0.38, 0.057, 0.51, 0, side * 0.054);
    for (let i = 0; i < 4; i++)
      art.box(0xa68d74, cx, 0.758, i * 0.075 - 0.078, i === 3 ? 0.18 : 0.265, 0.008, 0.018, 0, side * 0.054);
  }
  art.box(red, -0.12, 0.75, 0.18, 0.036, 0.014, 0.39);
  art.cylinder(iron, 0.61, 0.75, -0.15, 0.132, 0.16, 0.1);
  art.cylinder(brass, 0.61, 0.83, -0.15, 0.099, 0.036);
  art.cylinder(walnut, 0.668, 0.988, -0.15, 0.024, 0.4, 0.027, 0, -0.336);
  tea(art, -0.72, 0.67, -0.15);
}

function fireplace(art: RoomArt) {
  // A sunken charcoal brazier with a black iron kettle on a three-footed trivet.
  art.box(walnut, 0, 0.115, 0, 1.75, 0.23, 1.75);
  art.box(0x9b8877, 0, 0.231, 0, 1.38, 0.047, 1.38);
  for (const side of sides) {
    art.box(oak, 0, 0.25, side * 0.795, 1.86, 0.18, 0.27);
    art.box(maple, side * 0.795, 0.25, 0, 0.27, 0.18, 1.3);
    art.box(0x483433, 0, 0.315, side * 0.21, 1.035, 0.135, 0.16, 0.27);
    art.box(0xef6a2d, side * 0.21, 0.322, 0, 0.105, 0.14, 0.85, 0.27);
    art.box(iron, side * 0.315, 0.414, 0, 0.066, 0.32, 0.077);
    art.box(iron, side * 0.294, 0.99, 0, 0.05, 0.33, 0.058, 0, side * 0.38);
  }
  art.cylinder(iron, 0, 0.54, 0, 0.369, 0.061);
  art.oval(0x333747, 0, 0.719, 0, 0.76, 0.494, 0.718);
  art.cylinder(iron, -0.385, 0.823, 0, 0.12, 0.38, 0.065, 0, 0.891);
  art.cylinder(0x59606b, 0, 0.937, 0, 0.235, 0.064, 0.168);
  art.oval(brass, 0, 0.99, 0, 0.103, 0.095, 0.103);
  art.box(iron, 0, 1.14, 0, 0.501, 0.05, 0.06);
  art.box(cedar, 0, 1.14, 0, 0.29, 0.074, 0.077);
}

function cabinet(art: RoomArt, w: number, kitchen: boolean) {
  const count = kitchen ? 3 : 2;
  const span = (w - 0.24) / count;
  art.box(walnut, 0, 0.4, 0, w - 0.16, 0.8, 0.76);
  art.box(maple, 0, 0.849, 0, w - 0.065, 0.1, 0.91);
  for (let n = 0; n < count; n++) {
    const x = (n - (count - 1) / 2) * span;
    for (const y of [0.257, 0.59]) {
      art.box(cedar, x, y, 0.393, span - 0.031, 0.295, 0.047);
      art.box(oak, x, y, 0.417, span - 0.109, 0.222, 0.023);
      art.oval(brass, x, y, 0.448, 0.151, 0.078, 0.075);
    }
  }
  if (!kitchen) {
    for (const [i, color] of [indigo, red, linen].entries()) {
      art.box(color, -0.42, 0.957 + i * 0.119, 0, 0.68, 0.119, 0.53, 0.048 * i);
      art.box(brass, -0.63, 0.958 + i * 0.119, 0.263 + i * 0.01, 0.046, 0.118, 0.016);
    }
    art.cylinder(walnut, 0.49, 0.962, 0, 0.19, 0.125);
    art.oval(0xffcf6e, 0.49, 1.187, 0, 0.444, 0.51, 0.444);
    art.cylinder(cedar, 0.49, 1.414, 0, 0.172, 0.062);
    for (const y of [1.11, 1.27]) art.cylinder(0xd17a3c, 0.49, y, 0, 0.219, 0.021);
    return;
  }
  art.box(iron, -0.91, 0.937, 0, 0.833, 0.075, 0.704);
  art.cylinder(red, -0.91, 1.106, 0, 0.247, 0.295, 0.297);
  art.cylinder(linen, -0.91, 1.265, 0, 0.316, 0.064, 0.192);
  art.oval(iron, -0.91, 1.331, 0, 0.104, 0.084, 0.104);
  art.box(iron, -0.91, 1.165, 0, 0.764, 0.063, 0.107);
  art.box(cedar, 0, 0.924, 0, 0.713, 0.063, 0.48, -0.132);
  fruit(art, 0.11, 1.061, 0);
  art.box(0x9fa6a5, 0.91, 0.932, 0, 0.8, 0.083, 0.658);
  art.box(0x49646b, 0.91, 0.97, 0, 0.67, 0.026, 0.52);
  art.cylinder(brass, 0.91, 1.14, -0.283, 0.042, 0.365);
  art.box(brass, 0.91, 1.317, -0.162, 0.081, 0.073, 0.31);
}

export function furnishHome(art: RoomArt, kind: HomePiece, w: number, d: number, town: TownId = 'aomori') {
  const legs = (height: number, inset: number) => {
    for (const sx of sides)
      for (const sz of sides)
        art.box(walnut, sx * (w / 2 - inset), height / 2, sz * (d / 2 - inset), 0.138, height, 0.138);
  };
  switch (kind) {
    case 'bed': {
      legs(0.33, 0.19);
      art.box(cedar, 0, 0.294, 0, w - 0.09, 0.212, d - 0.11);
      art.box(oak, 0, 0.621, -1.342, w - 0.16, 0.735, 0.135);
      art.box(walnut, 0, 1.001, -1.342, w - 0.05, 0.084, 0.174);
      art.box(linen, 0, 0.46, 0.039, w - 0.23, 0.211, d - 0.41);
      art.oval(0xfff6e4, 0, 0.608, -0.904, 1.376, 0.293, 0.615);
      art.box(indigo, 0, 0.528, 0.454, w - 0.136, 0.217, 1.892);
      art.box(town === 'aomori' ? 0x4278a1 : textiles[town], 0, 0.634, 0.456, w - 0.17, 0.062, 1.725);
      art.box(linen, 0, 0.675, -0.391, w - 0.127, 0.114, 0.264);
      for (const x of sides) {
        art.box(brass, x * 0.72, 0.669, 0.475, 0.044, 0.012, 1.489);
        if (town === 'aomori') art.oval(red, x * 0.127, 0.668, 0.426, 0.43, 0.02, 0.54);
      }
      if (town !== 'aomori') {
        for (const side of [-1, 1])
          for (const k of [-1, 1])
            art.box(linen, 0.129 * side, 0.67, 0.468 + 0.13 * k, 0.15, 0.015, 0.15, Math.PI / 4);
      } else art.oval(0xaac952, 0.102, 0.67, 0.088, 0.266, 0.02, 0.136, 0.42);
      for (let i = -2; i <= 2; i++) art.box(linen, i * 0.259, 0.67, 1.009, 0.107, 0.013, 0.107, Math.PI / 4);
      break;
    }
    case 'desk':
    case 'table': {
      legs(0.55, 0.222);
      art.box(cedar, 0, 0.509, 0, w - 0.31, 0.152, d - 0.31);
      art.box(oak, 0, 0.611, 0, w - 0.1, 0.118, d - 0.092);
      if (kind === 'desk') return readingDesk(art);
      art.box(teal, 0, 0.683, 0, 0.704, 0.031, d - 0.084);
      for (const side of sides) {
        art.box(teal, 0, 0.57, side * (d / 2 - 0.036), 0.704, 0.25, 0.034);
        art.box(linen, side * 0.28, 0.701, 0, 0.038, 0.01, d - 0.07);
        tea(art, side * (w / 2 - 0.391), 0.67, side * 0.262);
      }
      art.cylinder(linen, 0, 0.753, 0, 0.16, 0.138, 0.332);
      for (const side of sides) fruit(art, side * 0.114, 0.883, 0.071);
      fruit(art, 0, 0.9, -0.126, 0xf1ae38);
      break;
    }
    case 'stool':
      legs(0.343, 0.31);
      art.box(oak, 0, 0.347, 0, 0.626, 0.117, 0.609);
      art.oval(teal, 0, 0.425, 0, 0.68, 0.172, 0.653);
      break;
    case 'sofa':
      legs(0.246, 0.214);
      art.box(walnut, 0, 0.274, 0, 1.836, 0.164, 0.771);
      art.box(0x185557, 0, 0.65, -0.291, 1.838, 0.73, 0.241);
      for (const side of sides) {
        art.box(teal, side * 0.397, 0.426, 0.1, 0.777, 0.199, 0.65);
        art.box(0x328d82, side * 0.395, 0.731, -0.174, 0.768, 0.51, 0.208, 0, 0, -0.116);
        art.box(oak, side * 0.872, 0.493, 0.034, 0.154, 0.381, 0.748);
        art.oval(side > 0 ? brass : red, side * 0.549, 0.673, 0.054, 0.39, 0.437, 0.246, 0, side * -0.393);
      }
      break;
    case 'appleBasket':
      art.cylinder(oak, 0, 0.181, 0, 0.302, 0.362, 0.402);
      art.cylinder(walnut, 0, 0.36, 0, 0.409, 0.047);
      art.cylinder(maple, 0, 0.103, 0, 0.343, 0.046);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        fruit(art, 0.25 * Math.sin(a), 0.455, 0.25 * Math.cos(a), i % 3 ? red : 0xffac3d);
      }
      fruit(art, 0, 0.563, 0);
      break;
    case 'bookcase': {
      art.box(walnut, 0, 0.897, -0.294, 1.816, 1.794, 0.109);
      for (const s of sides) art.box(cedar, s * 0.882, 0.897, 0, 0.119, 1.794, 0.694);
      const colors = [indigo, teal, red, 0xe19a41, 0x77a456, 0x93474e];
      for (let row = 0; row < 4; row++) {
        const y = 0.12 + row * 0.549;
        art.box(oak, 0, y, 0, 1.927, 0.115, 0.786);
        if (row === 3) break;
        for (let n = 0; n < 9; n++) {
          const h = 0.41 - ((n + row) % 3) * 0.04;
          const x = (n - 4) * 0.17;
          art.box(colors[(n * 5 + row * 2) % colors.length]!, x, y + 0.058 + h / 2, 0.048, 0.159, h, 0.45);
          art.box(linen, x, y + h - 0.033, 0.274, 0.111, 0.038, 0.012);
        }
      }
      break;
    }
    case 'plant':
      return leaves(art, 0, 0);
    case 'hearth':
      return fireplace(art);
    case 'kitchen':
    case 'dresser':
      return cabinet(art, w, kind === 'kitchen');
  }
}
