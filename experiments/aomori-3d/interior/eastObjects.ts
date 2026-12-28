import type { EastTown } from './craftEast';
import type { RoomArt } from './art';

type Art = Pick<RoomArt, 'box' | 'oval' | 'cylinder'>;
const ebony = 0x2b2030,
  cream = 0xffedc9,
  gold = 0xffc446,
  red = 0xcf3225,
  blue = 0x235b9e;
const oak = 0x99552b,
  cane = 0xe2a151,
  steel = 0xb5d6dd,
  sides = [-1, 1];

function flower(a: Art, x: number, y: number, z: number, color: number) {
  for (let i = 0; i < 5; i++) {
    const t = i * Math.PI * 0.4;
    a.oval(color, x + Math.sin(t) * 0.085, y + Math.cos(t) * 0.085, z, 0.094, 0.151, 0.051, 0, -t);
  }
  a.oval(gold, x, y, z + 0.025, 0.103, 0.103, 0.047);
}

function vase(a: Art, town: 'ibaraki' | 'toyama' | 'aichi') {
  const { cylinder, oval } = a;
  const bronze = town === 'toyama',
    porcelain = town === 'aichi';
  const color = bronze ? 0x3c887b : porcelain ? 0xf5efda : 0x975234;
  const trim = bronze ? 0xde9c4e : porcelain ? blue : 0x4c9c8b;
  cylinder(color, 0, 0.117, 0, 0.28, 0.234, 0.39);
  oval(color, 0, 0.442, 0, bronze ? 0.87 : 1, 0.744, 0.89);
  cylinder(color, 0, 0.785, 0, 0.298, 0.285, bronze ? 0.14 : 0.244);
  cylinder(trim, 0, 0.932, 0, bronze ? 0.15 : 0.254, 0.095, 0.29);
  cylinder(ebony, 0, 0.98, 0, 0.205, 0.018);
  if (porcelain) {
    flower(a, 0, 0.46, 0.43, blue);
    for (const s of sides) flower(a, s * 0.33, 0.511, 0.317, blue);
  } else if (bronze) {
    for (const s of sides) {
      oval(trim, s * 0.41, 0.602, 0, 0.273, 0.101, 0.142, 0, s * 0.59);
      oval(trim, s * 0.476, 0.49, 0, 0.081, 0.266, 0.128, 0, s * -0.51);
    }
    cylinder(trim, 0, 0.106, 0, 0.348, 0.05);
  } else {
    cylinder(trim, 0, 0.683, 0, 0.405, 0.119, 0.282);
    for (let i = 0; i < 10; i++) {
      const t = i * Math.PI * 0.2;
      oval(trim, Math.sin(t) * 0.43, 0.61, Math.cos(t) * 0.391, 0.126, 0.249 + (i % 3) * 0.14, 0.127);
    }
  }
}

function doll(a: Art, tanuki: boolean) {
  const { cylinder, oval, box } = a;
  const body = tanuki ? 0x845239 : red;
  oval(body, 0, 0.437, 0, 0.963, 0.966, 0.875);
  oval(cream, 0, tanuki ? 0.278 : 0.613, 0.324, tanuki ? 0.66 : 0.817, tanuki ? 0.464 : 0.52, 0.233);
  if (tanuki) {
    oval(body, 0, 0.726, 0, 0.943, 0.635, 0.82);
    cylinder(cane, 0, 0.974, 0, 0.602, 0.225, 0.246);
    cylinder(0xf6cc78, 0, 0.889, 0, 0.645, 0.055, 0.609);
    for (const s of sides) oval(ebony, s * 0.185, 0.733, 0.335, 0.346, 0.236, 0.129, 0, s * 0.31);
    oval(cream, 0, 0.587, 0.41, 0.309, 0.196, 0.125);
    oval(ebony, 0, 0.641, 0.467, 0.135, 0.095, 0.065);
  } else {
    for (let i = -2; i <= 2; i++) box(gold, i * 0.094, 0.196, 0.393, 0.046, 0.173, 0.029, 0, i * 0.162);
    for (const s of sides) {
      oval(ebony, s * 0.192, 0.748, 0.413, 0.29, 0.062, 0.088, 0, s * 0.29);
      oval(ebony, s * 0.109, 0.47, 0.433, 0.242, 0.05, 0.059, 0, s * -0.354);
    }
  }
  for (const s of sides) {
    const y = tanuki ? 0.74 : 0.602;
    oval(cream, s * 0.172, y, 0.423, 0.19, 0.179, 0.057);
    oval(ebony, s * 0.172, y, 0.455, 0.087, 0.111, 0.037);
    if (tanuki) oval(body, s * 0.379, 0.278, 0.224, 0.19, 0.36, 0.162, 0, s * 0.39);
  }
}

function paper(a: Art, town: 'saitama' | 'fukui' | 'kyoto') {
  const { box, cylinder } = a;
  const dye = town === 'kyoto',
    wave = town === 'fukui';
  box(oak, 0, 0.041, 0, 1.244, 0.082, 0.606);
  for (const s of sides) box(cane, s * 0.56, 0.546, 0, 0.09, 1.028, 0.122);
  box(dye ? 0xb64061 : cream, 0, 0.586, 0, 1.075, 0.829, 0.091);
  for (const y of [0.158, 1.014])
    cylinder(dye ? 0xd5ab59 : oak, 0, y, 0.012, 0.069, 1.237, 0.069, 0, Math.PI / 2);
  if (wave) {
    for (let i = 0; i < 3; i++)
      for (let j = -2; j <= 2; j++)
        box(
          i === 1 ? 0x8cded1 : 0x4177a6,
          j * 0.19,
          0.36 + i * 0.16 + (j % 2 === 0 ? 0.041 : -0.041),
          0.052,
          0.235,
          0.059,
          0.028,
          0,
          (j % 2 === 0 ? 1 : -1) * 0.377,
        );
  } else {
    if (dye) for (let i = -4; i <= 4; i++) box(0xe27780, i * 0.111, 0.586, 0.055, 0.023, 0.806, 0.015);
    for (let j = -1; j <= 1; j++) flower(a, j * 0.301, 0.565 + j * 0.175, 0.087, dye ? cream : 0xe08894);
  }
}

function glass(a: Art) {
  const { cylinder, box } = a;
  for (const s of sides) {
    const x = s * 0.314,
      y = s > 0 ? 0.085 : 0,
      tint = s > 0 ? blue : 0xc62950;
    cylinder(0x97dfe9, x, 0.045 + y, 0, 0.237, 0.09 + y, 0.248);
    cylinder(tint, x, 0.407 + y, 0, 0.245, 0.677, 0.294);
    cylinder(0xe3ffff, x, 0.752 + y, 0, 0.297, 0.032);
    cylinder(s > 0 ? 0x1c397a : 0x812349, x, 0.773 + y, 0, 0.245, 0.017);
    for (const side of sides)
      for (let i = -1; i <= 1; i++)
        box(0xb5e9f4, x + i * 0.137, 0.454 + y, i === 0 ? 0.267 : 0.224, 0.028, 0.387, 0.031, 0, side * 0.44);
  }
}

function tools(a: Art, town: 'niigata' | 'gifu' | 'hyogo') {
  const { box, oval } = a;
  if (town === 'hyogo') {
    box(cane, 0, 0.152, 0, 1.232, 0.304, 0.607);
    box(oak, 0, 0.312, 0, 0.384, 0.031, 0.42);
    box(0x39485c, 0.016, 0.495, 0, 0.131, 0.623, 0.47, 0, 0.461);
    box(steel, -0.12, 0.755, 0, 0.134, 0.071, 0.484, 0, 0.461);
    oval(cream, 0.298, 0.419, 0, 0.319, 0.194, 0.365);
  } else if (town === 'niigata') {
    box(oak, 0, 0.057, 0, 0.99, 0.114, 0.486);
    box(cane, 0, 0.28, 0, 0.936, 0.069, 0.24);
    for (let i = -1; i <= 1; i++) {
      box(steel, i * 0.324, 0.45, 0, 0.099, 0.754, 0.075, 0, -i * 0.122);
      oval(0xc8e9ed, i * 0.373, 0.863, 0, 0.295, 0.392, 0.146, 0, -i * 0.122);
      oval(0x7495a7, i * 0.374, 0.847, 0.062, 0.21, 0.292, 0.062, 0, -i * 0.122);
      oval(cream, i * 0.373 - 0.061, 0.903, 0.104, 0.042, 0.132, 0.017);
    }
  } else {
    box(ebony, 0, 0.069, 0, 1.165, 0.138, 0.461);
    for (const s of sides) box(ebony, s * 0.343, 0.31, 0, 0.09, 0.503, 0.18);
    box(oak, -0.496, 0.491, 0, 0.344, 0.114, 0.123);
    box(gold, -0.32, 0.491, 0, 0.059, 0.289, 0.202);
    box(steel, 0.119, 0.495, 0, 0.843, 0.133, 0.069);
    box(cream, 0.12, 0.448, 0.039, 0.842, 0.042, 0.012);
    oval(steel, 0.545, 0.524, 0, 0.248, 0.114, 0.073, 0, 0.28);
  }
}

export function localCraft(a: Art, town: EastTown) {
  const { box, cylinder, oval } = a;
  switch (town) {
    case 'ibaraki':
    case 'toyama':
    case 'aichi':
      return vase(a, town);
    case 'gunma':
    case 'shiga':
      return doll(a, town === 'shiga');
    case 'fukui':
    case 'saitama':
    case 'kyoto':
      return paper(a, town);
    case 'tokyo':
      return glass(a);
    case 'niigata':
    case 'gifu':
    case 'hyogo':
      return tools(a, town);
    case 'ishikawa':
    case 'tochigi': {
      const lacquer = town === 'ishikawa',
        color = lacquer ? ebony : 0x975039;
      cylinder(color, 0, 0.067, 0, 0.286, 0.134);
      cylinder(color, 0, 0.337, 0, 0.298, 0.45, 0.584);
      cylinder(lacquer ? gold : cream, 0, 0.563, 0, 0.593, 0.046);
      cylinder(lacquer ? red : 0xcc9560, 0, 0.592, 0, 0.53, 0.018);
      if (lacquer) {
        cylinder(gold, 0, 0.071, 0, 0.29, 0.026);
        for (const s of sides) oval(gold, 0.082 * s, 0.396, 0.466, 0.194, 0.072, 0.052, 0, s * 0.433);
      } else
        for (let i = -3; i <= 3; i++)
          oval(cream, i * 0.141, 0.414, 0.477 - 0.022 * i * i, 0.101, 0.183, 0.073);
      break;
    }
    case 'chiba':
      box(oak, 0, 0.041, 0, 0.712, 0.082, 0.459);
      cylinder(cane, 0, 0.347, 0, 0.062, 0.59);
      oval(0x1879a0, 0, 0.721, 0, 1.103, 0.846, 0.134);
      for (let j = -3; j <= 3; j++) {
        const t = j * 0.241;
        box(0xd9b362, Math.sin(t) * 0.28, 0.334 + Math.cos(t) * 0.28, 0.077, 0.023, 0.572, 0.038, 0, -t);
      }
      flower(a, 0.16, 0.82, 0.114, cream);
      break;
    case 'kanagawa':
      box(oak, 0, 0.288, 0, 1.125, 0.576, 0.857);
      box(ebony, 0, 0.569, 0, 1.159, 0.097, 0.889);
      for (let i = -2; i <= 2; i++) {
        const c = i % 2 === 0 ? cream : cane;
        box(c, 0.213 * i, 0.332, 0.43, 0.158, 0.158, 0.036, 0, Math.PI / 4);
        for (let j = -1; j <= 1; j++)
          box(j === 0 ? c : 0xa45932, 0.213 * i, 0.631, 0.216 * j, 0.152, 0.042, 0.152, Math.PI / 4);
      }
      break;
    case 'nagano':
      for (let i = 0; i < 3; i++) {
        box(i % 2 === 1 ? ebony : red, 0, 0.126 + i * 0.232, 0, 1.061, 0.242, 0.819);
        box(gold, 0, 0.234 + i * 0.232, 0, 1.072, 0.023, 0.831);
      }
      flower(a, 0, 0.579, 0.425, gold);
      break;
    case 'yamanashi':
      cylinder(0x5f506d, 0, 0.08, 0, 0.535, 0.16, 0.492, 0, 0, 8);
      for (let i = -1; i <= 1; i++) {
        const h = i === 0 ? 0.677 : 0.349;
        cylinder(i === 0 ? 0x8ce2ff : 0xab9ceb, i * 0.3, 0.16 + h / 2, 0, 0.173, h, 0.173, 0, 0, 6);
        cylinder(0xe7fcff, i * 0.3, 0.284 + h, 0, 0.173, 0.248, 0, 0, 0, 6);
        box(0xe2faff, i * 0.3 - 0.06, 0.162 + h / 2, 0.146, 0.037, h, 0.022);
      }
      break;
    case 'shizuoka':
      for (const y of [0.061, 0.23, 0.738, 0.883]) cylinder(oak, 0, y, 0, 0.415, 0.067);
      for (let i = 0; i < 14; i++) {
        const t = (i * Math.PI) / 7;
        cylinder(cane, 0.38 * Math.sin(t), 0.458, 0.38 * Math.cos(t), 0.025, 0.903);
      }
      break;
    case 'mie':
      cylinder(oak, 0, 0.217, 0, 0.335, 0.434, 0.547);
      cylinder(0x633626, 0, 0.456, 0, 0.565, 0.127);
      cylinder(0xefcf9a, 0, 0.579, 0, 0.533, 0.201, 0.243);
      cylinder(0x633626, 0, 0.746, 0, 0.139, 0.139);
      oval(ebony, 0.247, 0.642, 0.144, 0.068, 0.058, 0.074);
      for (const s of sides) box(oak, 0.541 * s, 0.351, 0, 0.257, 0.163, 0.281);
      break;
  }
}
