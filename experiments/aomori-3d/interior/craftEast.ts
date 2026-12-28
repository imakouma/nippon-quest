import type { RoomArt } from './art';
import type labels from '../content/eastRooms.json';
import { easternGoods } from './eastMarket';
import { localCraft } from './eastObjects';

export type EastTown = keyof typeof labels;
type Kind = 'emblem' | 'specialty' | 'workbench' | 'keepsake';
const walnut = 0x4c2723,
  oak = 0xa75b30,
  pine = 0xe7a657,
  flax = 0xffdf9c;
export const eastTextiles: Record<EastTown, number> = {
  ibaraki: 0x236760,
  tochigi: 0x7d4b39,
  gunma: 0xb72a22,
  saitama: 0x365078,
  chiba: 0x10878c,
  tokyo: 0x284283,
  kanagawa: 0x963f27,
  niigata: 0x526032,
  toyama: 0x26646c,
  ishikawa: 0x3f2437,
  fukui: 0x257d91,
  nagano: 0x802534,
  yamanashi: 0x623f89,
  shizuoka: 0x48772d,
  aichi: 0x235986,
  gifu: 0x353956,
  mie: 0x9a4f39,
  shiga: 0x2a5562,
  kyoto: 0x883454,
  hyogo: 0x2c576d,
};

// One motif at three sizes: full-size work in progress, a household keepsake, and a shallow shop sign.
function miniature(
  a: RoomArt,
  y: number,
  size: number,
  depth = size,
): Pick<RoomArt, 'box' | 'oval' | 'cylinder'> {
  const shape =
    (put: RoomArt['box']): RoomArt['box'] =>
    (c, x, h, z, w, t, d, ry, rz, rx) =>
      put(c, x * size, y + h * size, z * depth, w * size, t * size, d * depth, ry, rz, rx);
  return {
    box: shape(a.box),
    oval: shape(a.oval),
    cylinder: (c, x, h, z, r, t, top = r, rx, rz, sides) =>
      a.cylinder(c, x * size, y + h * size, z * depth, r * size, t * size, top * size, rx, rz, sides),
  };
}

function stand(a: RoomArt, w: number, d: number, tint: number) {
  const { box } = a;
  box(walnut, 0, 0.06, 0, w - 0.19, 0.12, d - 0.15);
  box(oak, 0, 0.29, 0, w - 0.23, 0.41, d - 0.2);
  box(tint, 0, 0.29, d / 2 - 0.086, w - 0.34, 0.32, 0.05);
  for (const s of [-1, 1]) {
    box(pine, s * (w / 2 - 0.14), 0.29, d / 2 - 0.081, 0.092, 0.37, 0.078);
    box(flax, 0, 0.29 + s * 0.124, d / 2 - 0.058, w - 0.36, 0.021, 0.023);
  }
  for (let i = 1 - w; i < w; i += 2)
    box(0xffc450, i * 0.31, 0.29, d / 2 - 0.052, 0.119, 0.119, 0.027, 0, Math.PI / 4);
  box(walnut, 0, 0.49, 0, w - 0.09, 0.092, d - 0.065);
  box(pine, 0, 0.56, 0, w - 0.045, 0.08, d - 0.04);
}

function workbench(a: RoomArt, town: EastTown, tint: number) {
  const { box, cylinder, oval } = a;
  stand(a, 3, 2, tint);
  box(tint, 0, 0.616, 0, 1.62, 0.032, 1.825);
  for (const s of [-1, 1]) box(flax, s * 0.744, 0.635, 0, 0.03, 0.015, 1.825);
  const metal = ['niigata', 'gifu', 'hyogo'].includes(town);
  const turning = ['ibaraki', 'tochigi', 'aichi', 'shiga', 'mie'].includes(town);
  if (turning) {
    cylinder(walnut, 0, 0.69, 0, 0.68, 0.117);
    cylinder(0xecc383, 0, 0.767, 0, 0.66, 0.04);
    for (const z of [-0.36, 0.32]) oval(0xaa6841, -1.05, 0.735, z, 0.42, 0.28, 0.47);
  } else if (metal) {
    box(0x584d4b, -1.09, 0.68, 0, 0.465, 0.16, 1.29);
    box(0xa1acab, -1.09, 0.767, 0, 0.43, 0.025, 1.24);
    box(oak, 1.074, 0.665, 0, 0.147, 0.13, 1.29);
    box(0x363c4d, 1.074, 0.737, -0.4, 0.614, 0.3, 0.33);
  } else {
    for (const z of [-0.46, 0.19]) {
      cylinder(walnut, -1.086, 0.723, z, 0.206, 0.252, 0.221);
      cylinder(z < 0 ? 0x2a2432 : 0xc83b29, -1.086, 0.855, z, 0.18, 0.022);
    }
  }
  if (!metal)
    for (const side of [-1, 1]) {
      const x = 1.103 + side * 0.12;
      box(side === 1 ? walnut : oak, x, 0.644, 0.05, 0.079, 0.088, 1.135);
      box(0xd69648, x, 0.66, -0.446, 0.112, 0.101, 0.18);
      oval(flax, x, 0.671, -0.629, 0.118, 0.114, 0.26);
    }
  localCraft(miniature(a, turning ? 0.787 : 0.632, 1), town);
}

export function craftEast(a: RoomArt, town: EastTown, kind: Kind) {
  const tint = eastTextiles[town];
  switch (kind) {
    case 'specialty':
      stand(a, 2, 1, tint);
      return easternGoods(a, town);
    case 'workbench':
      return workbench(a, town, tint);
    case 'keepsake':
      stand(a, 1, 1, tint);
      a.box(tint, 0, 0.616, 0, 0.86, 0.032, 0.83);
      return localCraft(miniature(a, 0.632, 0.655), town);
    case 'emblem':
      a.box(flax, 0, -0.288, 0, 0.855, 0.055, 0.205);
      return localCraft(miniature(a, -0.26, 0.55, 0.4), town);
  }
}
