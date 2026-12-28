import type labels from '../content/westRooms.json';
import type { RoomArt } from './art';
import { artisan } from './westCrafts';
import { market } from './westMarket';
import { at, blue, brass, cedar, ink, leaf, linen, maple, oak, red, sides, type Pen } from './westShapes';

export type WestTown = keyof typeof labels;
export const westTextiles: Record<WestTown, number> = {
  osaka: 0xbb3924,
  nara: 0x556e3d,
  wakayama: 0x933548,
  tottori: 0x859a3e,
  shimane: 0x4f4883,
  yamaguchi: 0x31647f,
  hiroshima: 0xc7382c,
  okayama: 0xbb5568,
  kagawa: 0x1c695a,
  tokushima: 0x1f4389,
  kochi: 0x37875d,
  ehime: 0xd15b19,
  fukuoka: 0x962638,
  saga: 0x154c68,
  nagasaki: 0x326c8e,
  kumamoto: 0x3f6840,
  oita: 0x79903a,
  miyazaki: 0xd5721b,
  kagoshima: 0x543878,
  okinawa: 0x0e8e96,
};

function cabinet(a: Pen, cloth: number, small: boolean) {
  const { box, cylinder } = a;
  const w = small ? 0.83 : 1.925,
    d = small ? 0.722 : 0.904;
  box(cedar, 0, 0.056, 0, w - 0.079, 0.112, d - 0.064);
  box(oak, 0, 0.311, 0, w - 0.115, 0.426, d - 0.1);
  box(cloth, 0, 0.318, d / 2 - 0.04, w - 0.214, 0.296, 0.052);
  for (const j of sides) box(brass, 0, 0.318 + j * 0.136, d / 2 - 0.005, w - 0.21, 0.024, 0.02);
  if (small) cylinder(brass, 0, 0.317, d / 2, 0.057, 0.067, 0.057, Math.PI / 2);
  else
    for (let i = -2; i <= 2; i++)
      box(linen, i * 0.32, 0.32, d / 2 - 0.017, 0.107, 0.107, 0.032, 0, Math.PI / 4);
  box(maple, 0, 0.567, 0, w, 0.118, d);
  box(cedar, 0, 0.634, 0, w - 0.048, 0.035, d - 0.06);
}

function supplies(a: Pen, town: WestTown) {
  const { box, cylinder, oval } = a;
  switch (town) {
    case 'miyazaki':
    case 'kumamoto':
      for (let j = -3; j <= 3; j++)
        cylinder(
          town === 'kumamoto' ? 0x9ca849 : maple,
          0,
          0.047,
          j * 0.076,
          0.04,
          1.053,
          0.04,
          0,
          Math.PI / 2,
        );
      for (const j of sides) box(cedar, j * 0.266, 0.097, 0, 0.056, 0.044, 0.539);
      return;
    case 'osaka':
    case 'kagawa':
      box(town === 'kagawa' ? 0x89929c : ink, 0, 0.125, 0, 0.83, 0.258, 0.414);
      box(maple, 0.052, 0.31, 0.063, 0.875, 0.091, 0.094, -0.06);
      box(0x424050, -0.252, 0.339, 0.07, 0.277, 0.206, 0.545, -0.06);
      return;
    case 'tottori':
    case 'kochi':
    case 'nara':
      box(oak, 0, 0.079, 0, 1.058, 0.16, 0.613);
      box(town === 'nara' ? ink : linen, 0, 0.153, 0, 0.928, 0.067, 0.453);
      for (let i = -2; i <= 2; i++) box(maple, 0.176 * i, 0.194, 0, 0.022, 0.025, 0.485);
      return;
    case 'tokushima':
      cylinder(oak, 0, 0.19, 0, 0.311, 0.39, 0.407);
      cylinder(blue, 0, 0.388, 0, 0.355, 0.015);
      for (const y of [0.071, 0.309]) cylinder(cedar, 0, y, 0, 0.333 + y * 0.24, 0.041);
      box(maple, 0.124, 0.517, 0, 0.046, 0.455, 0.053, 0, -0.42);
      return;
    case 'okinawa':
      cylinder(ink, 0, 0.086, 0, 0.028, 1.062, 0.028, 0, Math.PI / 2);
      oval(0xff863c, 0.37, 0.114, 0, 0.392, 0.253, 0.274);
      return;
    default:
      for (const i of [-1, 0, 1]) {
        cylinder(cedar, 0.315 * i, 0.126, 0, 0.133, 0.252, 0.149);
        cylinder(linen, 0.315 * i, 0.253, 0, 0.152, 0.047);
        cylinder(i === 0 ? blue : i < 0 ? red : ink, 0.315 * i, 0.279, 0, 0.117, 0.014);
      }
  }
}

function bench(a: Pen, town: WestTown) {
  const { box, cylinder, oval } = a;
  for (const i of sides)
    for (const j of sides) {
      box(cedar, i * 1.187, 0.334, j * 0.689, 0.187, 0.668, 0.19);
      box(brass, i * 1.187, 0.071, j * 0.689, 0.195, 0.045, 0.201);
    }
  box(oak, 0, 0.592, 0, 2.611, 0.199, 1.574);
  box(maple, 0, 0.71, 0, 2.87, 0.144, 1.823);
  box(westTextiles[town], -0.241, 0.794, 0, 1.348, 0.029, 1.593);
  for (const i of sides) box(linen, -0.241 + i * 0.602, 0.812, 0, 0.032, 0.012, 1.586);
  artisan(at(a, -0.241, 0.815, 0.024, 1.128), town);
  artisan(at(a, 0.865, 0.783, -0.391, 0.658), town);
  supplies(at(a, 0.814, 0.785, 0.481, 0.959), town);
  cylinder(cedar, -1.121, 0.988, 0.288, 0.147, 0.419, 0.164);
  for (const i of [-1, 0, 1]) {
    box(i === 1 ? leaf : maple, -1.128 + i * 0.098, 1.349, 0.294, 0.044, 0.455, 0.044, 0, -i * 0.255);
    oval(i === 0 ? ink : linen, -1.128 + i * 0.165, 1.61, 0.294, 0.075, 0.174, 0.074, 0, -i * 0.255);
  }
}

export function craftWest(
  a: RoomArt,
  town: WestTown,
  kind: 'emblem' | 'specialty' | 'workbench' | 'keepsake',
) {
  switch (kind) {
    case 'emblem':
      return artisan(at(a, 0, -0.311, 0.046, 0.579), town);
    case 'workbench':
      return bench(a, town);
    case 'keepsake':
      cabinet(a, westTextiles[town], true);
      a.box(westTextiles[town], 0, 0.669, 0, 0.763, 0.042, 0.612);
      return artisan(at(a, 0, 0.691, 0, 0.669), town);
    case 'specialty':
      cabinet(a, westTextiles[town], false);
      return market(at(a, 0, 0.651, 0), town);
  }
}
