import { textiles, localPiece } from './regionalArt';
import { createRng } from '../../../src/core/rng';
import { RoomArt } from './art';
import { snowTowns, type House } from './plan';

const beam = 0x643622,
  dark = 0x482521,
  oak = 0xae6238,
  flax = 0xffdea2,
  brass = 0xe4a34a,
  red = 0xc02d24;
const themes = {
  shop: 0x9f2122,
  smith: 0x254155,
  barber: 0x14615e,
  inn: 0x254a77,
  arena: 0x783734,
  dex: 0x24545a,
  'review-exchange': 0x744277,
  home: 0x304d61,
};

const bays = new Set([
  'kanagawa',
  'chiba',
  'hyogo',
  'mie',
  'wakayama',
  'tottori',
  'shimane',
  'hiroshima',
  'yamaguchi',
  'kagawa',
  'tokushima',
  'ehime',
  'kochi',
  'fukuoka',
  'saga',
  'nagasaki',
  'oita',
  'miyazaki',
  'kagoshima',
  'okinawa',
]);
const towers = new Set(['tokyo', 'osaka', 'aichi', 'saitama']);
const citrus = new Set(['ehime', 'wakayama', 'kochi', 'yamaguchi', 'saga', 'shizuoka', 'kagawa']);

function lattice(a: RoomArt, x: number, cloth: number, town: House['town']) {
  const snow = snowTowns.has(town);
  const { box, oval } = a;
  box(dark, x, 1.85, -0.34, 2.48, 1.88, 0.15);
  // Tiny layered orchard beyond the glass.
  box(0x93d9e8, x, 1.86, -0.24, 2.24, 1.62, 0.055);
  for (const side of [-1, 1]) {
    oval(0xeaffeb, x + side * 0.54, 2.27, -0.2, 0.74, 0.18, 0.05);
    if (bays.has(town)) {
      box(town === 'okinawa' ? 0x2abbb6 : 0x458eac, x + side * 0.55, 1.4, -0.202, 1.12, 0.68, 0.033);
      oval(0x458365, x + side * 0.87, 1.73, -0.174, 0.79, 0.33, 0.04);
      for (let k = 0; k < 3; k++)
        box(0xbcf4e7, x + side * (0.18 + k * 0.32), 1.35 + 0.13 * (k % 2), -0.16, 0.21, 0.033, 0.028);
      box(0x8d4431, x + side * 0.48, 1.64, -0.152, 0.27, 0.06, 0.038);
      box(0xfffcda, x + side * 0.47, 1.81, -0.145, 0.035, 0.35, 0.03);
      for (let k = 0; k < 5; k++)
        box(
          0xfff0c2,
          x + side * (0.5 + k * 0.019),
          1.72 + 0.048 * (4 - k),
          -0.138,
          0.03 + 0.04 * k,
          0.047,
          0.03,
        );
      continue;
    }
    if (towers.has(town)) {
      for (let k = 0; k < 3; k++) {
        const cx = x + side * (0.19 + k * 0.37),
          top = 1.64 + 0.18 * ((k + (side < 0 ? 1 : 0) + (x > 6 ? 1 : 0)) % 3);
        box([0x517482, 0x73899b, 0x5d8295][k]!, cx, (1 + top) / 2, -0.18, 0.34, top - 1, 0.034);
        for (let row = 0; row < 3; row++)
          for (const col of [-1, 1])
            box(0xffdf99, cx + 0.076 * col, top - 0.15 - row * 0.155, -0.146, 0.077, 0.087, 0.025);
      }
      continue;
    }
    oval(snow ? 0xd0e9ef : 0x6cb268, x + side * 0.55, 1.34, -0.19, 1.15, 0.73, 0.06);
    oval(snow ? 0x75a5b7 : 0x397957, x + side * 0.75, 1.27, -0.17, 0.68, 0.75, 0.06);
    for (const i of [0, 1])
      oval(
        snow
          ? 0xffffff
          : town === 'fukushima' || town === 'yamanashi' || town === 'okayama'
            ? 0xff9eac
            : citrus.has(town)
              ? 0xffb72b
              : town === 'kyoto'
                ? 0xf697a7
                : red,
        x + side * (0.84 - i * 0.22),
        1.3 + i * 0.15,
        -0.12,
        0.1,
        0.105,
        0.065,
      );
  }
  for (const offset of [-1.12, -0.56, 0, 0.56, 1.12])
    box(beam, x + offset, 1.84, -0.085, offset === 0 ? 0.1 : 0.05, 1.65, 0.09);
  for (const y of [1.07, 1.87, 2.65]) box(beam, x, y, -0.078, 2.34, 0.06, 0.088);
  box(oak, x, 1, -0.045, 2.61, 0.11, 0.41);
  for (const s of [-1, 1]) {
    box(cloth, x + s * 1.12, 1.9, 0.005, 0.27, 1.71, 0.18, 0, -0.04 * s);
    box(brass, x + s * 1.11, 1.66, 0.113, 0.29, 0.105, 0.08);
  }
  box(beam, x, 2.77, -0.04, 2.7, 0.1, 0.28);
}
function lantern(a: RoomArt, x: number, z: number) {
  const { box, cylinder, oval } = a;
  box(dark, x, 2.93, z, 0.047, 0.62, 0.047);
  oval(0xff9a34, x, 2.42, z, 0.56, 0.77, 0.56);
  for (let n = -2; n <= 2; n++) cylinder(0xffc35c, x, 2.42 + n * 0.106, z, 0.283 - n * n * 0.011, 0.078);
  for (const y of [2.06, 2.78]) cylinder(dark, x, y, z, 0.178, 0.082);
  cylinder(brass, x, 1.96, z, 0.039, 0.14);
}
function carpet(a: RoomArt, cloth: number, apple: boolean) {
  const { box, oval } = a;
  box(0x64302b, 6, 0.013, 4.68, 4.76, 0.024, 3.22);
  box(cloth, 6, 0.029, 4.68, 4.69, 0.014, 3.16);
  for (const s of [-1, 1]) {
    for (const gap of [0, 0.105]) {
      const c = gap === 0 ? 0xf2bb69 : 0xf7de94;
      box(c, 6, 0.039, 4.68 + s * (1.48 - gap), 4.46 - 2 * gap, 0.009, 0.044);
      box(c, 6 + s * (2.23 - gap), 0.039, 4.68, 0.044, 0.009, 2.96 - gap * 2);
    }
    for (let n = 0; n < 12; n++) box(flax, 6 + s * 2.39, 0.019, 3.27 + n * 0.255, 0.14, 0.022, 0.07);
    for (const k of [-1, 1]) {
      const x = 6 + s * 1.85,
        z = 4.68 + k * 1.08;
      box(flax, x, 0.044, z, 0.21, 0.01, 0.21, Math.PI / 4);
      box(cloth, x, 0.052, z, 0.105, 0.01, 0.105, Math.PI / 4);
    }
  }
  if (!apple) {
    for (const s of [-1, 1])
      for (const k of [-1, 1]) {
        box(flax, 6 + s * 0.225, 0.043, 4.65 + k * 0.225, 0.294, 0.012, 0.294, Math.PI / 4);
        box(cloth, 6 + s * 0.225, 0.052, 4.65 + k * 0.225, 0.138, 0.01, 0.138, Math.PI / 4);
      }
    return;
  }
  for (const k of [-1, 1]) oval(0xf3c27a, 6 + 0.18 * k, 0.043, 4.62, 0.68, 0.012, 0.93, k * -0.24);
  box(0xffda92, 6, 0.044, 4.08, 0.065, 0.012, 0.28, -0.36);
  oval(0x98b96a, 6.22, 0.046, 4.03, 0.37, 0.014, 0.155, -0.38);
}
export function buildShell(a: RoomArt, house: House) {
  const cloth =
      house.town === 'aomori'
        ? themes[house.role]
        : house.role === 'shop' || house.role === 'home' || house.role === 'smith'
          ? textiles[house.town]
          : themes[house.role],
    { box, oval } = a;
  const rng = createRng((house.town === 'aomori' ? 'apple' : house.town) + '-room/' + house.id);
  // Stepped stone base and drop sill on the south side of a roofless dollhouse.
  box(0x402932, 6, -0.45, 3.5, 13.76, 0.55, 8.69);
  box(oak, 6, -0.235, 3.5, 13.72, 0.16, 8.68);
  box(dark, 6, -0.118, 3.5, 13.52, 0.18, 8.51);
  for (let i = 0; i < 18; i++) {
    const z = -0.5 + ((i + 0.5) * 8) / 18;
    let x = -0.5;
    while (x < 12.49) {
      const length = Math.min(12.5 - x, x === -0.5 ? 1 + ((i * 7) % 5) * 0.58 : 2.7 + rng.next() * 1.65);
      const color = [0xd99f62, 0xd19557, 0xcd8f51, 0xe1a867, 0xce9157][Math.floor(rng.next() * 5)]!;
      box(color, x + length / 2, -0.042, z, length - 0.013, 0.082, 8 / 18 - 0.012);
      if (length > 1.1) {
        const knot = x + 0.28 + (length - 0.56) * rng.next();
        oval(0xb87946, knot, 0, z + 0.03, 0.14, 0.008, 0.058);
        for (const s of [-1, 1]) oval(0xc08450, knot + 0.05, 0.001, z + 0.03 + s * 0.059, 0.49, 0.006, 0.012);
        box(0xe3ad70, x + length * 0.43, 0.001, z - 0.134, length * 0.65, 0.003, 0.012);
      }
      x += length;
    }
  }
  carpet(a, cloth, house.town === 'aomori');
  box(0xffe3a8, 6, 1.65, -0.594, 13.53, 3.3, 0.25);
  box(0x975336, 6, 0.47, -0.42, 13.3, 0.94, 0.19);
  for (let i = 0; i <= 35; i++)
    box(i % 2 ? 0x9b5531 : 0xb56a3e, -0.4 + i * 0.365, 0.49, -0.301, 0.346, 0.92, 0.06);
  for (const y of [0.15, 0.95, 2.99, 3.37]) box(y === 3.37 ? oak : beam, 6, y, -0.425, 13.83, 0.165, 0.46);
  for (const x of [-0.59, 1.13, 3.89, 5, 7, 8.11, 10.87, 12.59]) box(beam, x, 1.71, -0.37, 0.165, 3.38, 0.31);
  // Noren with the town's own crest.
  for (let i = -2; i <= 2; i++) {
    const x = 6 + i * 0.385;
    box(cloth, x, 2.402, -0.14, 0.378, 1.04 - (i % 2) * 0.08, 0.105);
    box(flax, x, 1.98 + (i % 2) * 0.04, -0.079, 0.374, 0.042, 0.022);
  }
  if (house.town !== 'aomori') localPiece(new RoomArt(a.stage, 6, 0.025, 2.41), house.town, 'emblem');
  else {
    for (const s of [-1, 1]) oval(flax, 6 + s * 0.118, 2.4, -0.061, 0.402, 0.478, 0.048, 0, s * 0.24);
    oval(0x9ec355, 6.12, 2.7, -0.032, 0.275, 0.1, 0.055, 0, 0.53);
  }
  for (const side of [-1, 1]) {
    lattice(a, 6 + side * 3.5, cloth, house.town);
    lantern(a, 6 + side * 4.97, 0.19);
    const x = 6 + side * 6.62;
    box(0xeec48e, x, 1.12, 0.92, 0.28, 2.24, 3.12);
    for (const z of [-0.5, 1.1, 2.5]) box(beam, x, 1.25, z, 0.34, 2.53, 0.23);
    box(oak, x, 2.36, 1, 0.4, 0.19, 3.32);
    for (let i = 0; i < 5; i++) {
      const h = [1.74, 1.15, 0.66, 0.56, 0.56][i]!;
      box(0xb87044, x, h / 2, 3 + i, 0.24, h, 1.01);
      box(beam, x, h, 3 + i, 0.34, 0.13, 1.04);
    }
    box(beam, 6 + side * 3.86, 0.17, 7.58, 5.78, 0.34, 0.25);
    box(0xc8854b, 6 + side * 3.86, 0.37, 7.58, 5.79, 0.095, 0.31);
    for (const offset of [1.04, 6.62]) {
      box(beam, 6 + side * offset, 0.307, 7.58, 0.34, 0.63, 0.35);
      box(brass, 6 + side * offset, 0.58, 7.58, 0.345, 0.05, 0.36);
      box(oak, 6 + side * offset, 0.68, 7.58, 0.41, 0.13, 0.4);
    }
  }
  for (let i = 0; i < 3; i++)
    box(i % 2 ? 0x986040 : 0xc4824c, 6, -0.11 - i * 0.188, 7.69 + i * 0.33, 1.89 + i * 0.12, 0.21, 0.385);
  box(cloth, 6, 0.012, 7.04, 1.69, 0.023, 0.69);
  for (const s of [-1, 1]) box(flax, 6 + s * 0.139, 0.031, 7.04, 0.363, 0.014, 0.086, s * 0.56);
}
