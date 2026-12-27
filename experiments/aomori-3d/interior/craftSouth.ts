import type { RoomArt } from './art';

type Town = 'miyagi' | 'yamagata' | 'fukushima';
type Craft = 'specialty' | 'workbench' | 'keepsake' | 'emblem';

const ink = 0x2f2029,
  lacquer = 0xc72827,
  cream = 0xffecc1,
  bronze = 0xe9a83e;
const oak = 0x9c512c,
  light = 0xe8a356,
  cedar = 0x613528,
  green = 0x347146;
const sides = [-1, 1];
const runner = { miyagi: 0x256275, yamagata: 0x763453, fukushima: 0xb63027 };

function cherries(a: RoomArt, x: number, y: number, z: number, s: number) {
  for (const i of sides) {
    const dx = x + i * 0.172 * s;
    a.oval(i < 0 ? 0xd11b34 : 0xf24336, dx, y + 0.148 * s, z, 0.31 * s, 0.308 * s, 0.29 * s);
    a.oval(0xffb49a, dx - 0.05 * s, y + 0.238 * s, z + 0.096 * s, 0.074 * s, 0.052 * s, 0.058 * s);
    a.box(green, x + i * 0.084 * s, y + 0.431 * s, z, 0.033 * s, 0.37 * s, 0.033 * s, 0, i * 0.52);
  }
  a.oval(0x7aa92d, x + 0.12 * s, y + 0.591 * s, z, 0.314 * s, 0.105 * s, 0.102 * s, 0, -0.27);
}
function peach(a: RoomArt, x: number, y: number, z: number, s: number) {
  for (const i of sides) {
    a.oval(
      i < 0 ? 0xff9987 : 0xf77c77,
      x + i * 0.099 * s,
      y + 0.235 * s,
      z,
      0.352 * s,
      0.48 * s,
      0.467 * s,
      0,
      -i * 0.21,
    );
  }
  a.oval(0xffd9ab, x - 0.109 * s, y + 0.358 * s, z + 0.177 * s, 0.105 * s, 0.073 * s, 0.089 * s);
  a.oval(0x488440, x + 0.11 * s, y + 0.494 * s, z, 0.326 * s, 0.107 * s, 0.143 * s, 0.04, 0.36);
  a.box(cedar, x, y + 0.468 * s, z, 0.032 * s, 0.15 * s, 0.036 * s, 0, -0.15);
}
function pear(a: RoomArt, x: number, y: number, z: number, s: number) {
  a.oval(0xc6bc40, x, y + 0.17 * s, z, 0.369 * s, 0.34 * s, 0.345 * s);
  a.cylinder(0xc6bc40, x, y + 0.305 * s, z, 0.161 * s, 0.201 * s, 0.075 * s);
  a.oval(0xc6bc40, x, y + 0.4 * s, z, 0.153 * s, 0.107 * s, 0.149 * s);
  a.box(cedar, x - 0.017 * s, y + 0.457 * s, z, 0.032 * s, 0.152 * s, 0.032 * s, 0, 0.28);
  a.oval(green, x + 0.056 * s, y + 0.496 * s, z, 0.194 * s, 0.056 * s, 0.089 * s, 0, -0.47);
}

// Dark slatted grill, glowing charcoal, and the toasted marks on the fish cakes.
function fishStall(a: RoomArt) {
  const { box, oval } = a;
  box(ink, 0, 0.69, 0, 1.79, 0.18, 0.806);
  for (let i = -5; i <= 5; i++) {
    const x = i * 0.149;
    oval(i % 3 === 0 ? 0xc6361d : 0xff8437, x, 0.778, 0, 0.127, 0.066, 0.64);
  }
  for (let i = -4; i <= 4; i++) box(0x716663, 0, 0.825, i * 0.084, 1.76, 0.035, 0.033);
  for (const i of [-2, -1, 0, 1, 2]) {
    const x = i * 0.34;
    box(light, x, 0.88, 0.05, 0.037, 0.029, 0.837);
    oval(cream, x, 0.928, -0.034, 0.271, 0.141, 0.652);
    for (let k = -1; k <= 1; k++) {
      oval(k === 0 ? 0xba5425 : 0xed9750, x, 0.996, -0.034 + k * 0.131, 0.19, 0.022, 0.065, -0.3);
    }
  }
  for (const i of sides) box(ink, i * 0.89, 0.771, 0, 0.066, 0.195, 0.817);
}

function market(a: RoomArt, town: Town) {
  const { box } = a;
  box(cedar, 0, 0.08, 0, 1.794, 0.16, 0.787);
  box(oak, 0, 0.37, 0, 1.746, 0.467, 0.76);
  box(runner[town], 0, 0.373, 0.394, 1.654, 0.323, 0.047);
  box(light, 0, 0.605, 0, 1.92, 0.12, 0.904);
  for (const i of [-2, -1, 0, 1, 2]) box(cream, i * 0.309, 0.37, 0.432, 0.111, 0.111, 0.04, 0, 0.785);
  if (town === 'miyagi') return fishStall(a);
  for (const i of sides) {
    const x = i * 0.465;
    box(0x646d30, x, 0.67, 0, 0.9, 0.063, 0.78);
    for (const side of sides) {
      box(oak, x + side * 0.431, 0.757, 0, 0.051, 0.236, 0.79);
      for (const row of [0, 1]) box(light, x, 0.712 + row * 0.109, side * 0.387, 0.896, 0.079, 0.047);
    }
    if (town === 'fukushima') {
      for (const k of sides) for (const j of sides) peach(a, x + k * 0.202, 0.701, j * 0.183, 0.747);
      peach(a, x, 0.946, 0, 0.731);
    } else if (i < 0) {
      for (const k of sides) for (const j of sides) cherries(a, x + k * 0.197, 0.717, j * 0.199, 0.58);
      cherries(a, x, 0.829, -0.052, 0.635);
    } else {
      for (const k of sides) for (const j of sides) pear(a, x + k * 0.202, 0.704, j * 0.178, 0.945);
    }
  }
}

// Paint the same craft at two scales: a workshop showpiece and the household version.
function ornament(a: RoomArt, town: Town, ox: number, oy: number, oz: number, s: number) {
  const oval = (c: number, x: number, y: number, z: number, w: number, h: number, d: number, roll = 0) =>
    a.oval(c, ox + x * s, oy + y * s, oz + z * s, w * s, h * s, d * s, 0, roll);
  const box = (c: number, x: number, y: number, z: number, w: number, h: number, d: number, roll = 0) =>
    a.box(c, ox + x * s, oy + y * s, oz + z * s, w * s, h * s, d * s, 0, roll);
  const cyl = (c: number, y: number, r: number, h: number, top = r) =>
    a.cylinder(c, ox, oy + y * s, oz, r * s, h * s, top * s);

  if (town === 'miyagi') {
    // Naruko's broad, rounded head and hand-painted chrysanthemum.
    cyl(cream, 0.35, 0.274, 0.7, 0.211);
    cyl(cream, 0.707, 0.213, 0.132, 0.263);
    for (const y of [0.047, 0.127, 0.647, 0.718])
      cyl(y === 0.127 ? green : lacquer, y, y < 0.2 ? 0.273 : 0.247, 0.037);
    for (let i = 0; i < 7; i++) {
      const t = (i * Math.PI * 2) / 7;
      oval(lacquer, 0.102 * Math.sin(t), 0.405 + 0.11 * Math.cos(t), 0.227, 0.092, 0.162, 0.064, -t);
    }
    oval(bronze, 0, 0.405, 0.259, 0.124, 0.121, 0.046);
    oval(cream, 0, 1.021, 0, 0.739, 0.683, 0.687);
    oval(ink, 0, 1.221, -0.05, 0.727, 0.346, 0.696);
    for (const side of sides) {
      oval(ink, side * 0.296, 1.08, 0.083, 0.16, 0.406, 0.254, side * 0.249);
      oval(ink, side * 0.132, 1.043, 0.319, 0.111, 0.03, 0.033, side * 0.087);
      oval(0xf29d78, side * 0.192, 0.973, 0.28, 0.083, 0.052, 0.037);
      oval(lacquer, side * 0.093, 1.382, 0.036, 0.202, 0.053, 0.142, -side * 0.16);
    }
    oval(lacquer, 0, 0.945, 0.33, 0.129, 0.029, 0.028);
  } else if (town === 'yamagata') {
    // Taper both sides and form the pointed top of the king piece.
    for (let i = 0; i < 16; i++) {
      const width = i < 12 ? 0.958 - i * 0.018 : (16 - i) * 0.189;
      box(i === 0 ? oak : light, 0, 0.039 + i * 0.075, 0, width, 0.078, 0.302);
    }
    for (const side of sides) {
      box(cedar, 0.429 * side, 0.456, 0.15, 0.029, 0.914, 0.026, 0.122 * side);
      box(cedar, 0.175 * side, 1.025, 0.15, 0.036, 0.466, 0.026, 0.89 * side);
    }
    box(cedar, 0, 0.053, 0.15, 0.89, 0.029, 0.03);
    for (const y of [0.25, 0.528, 0.798]) box(ink, 0, y, 0.166, y === 0.25 ? 0.603 : 0.477, 0.068, 0.035);
    box(ink, 0, 0.528, 0.167, 0.082, 0.572, 0.036);
  } else {
    // The head hangs forward on the short neck. The sides carry black-and-white rings.
    for (const i of sides)
      for (const j of sides) {
        box(lacquer, 0.147 + i * 0.24, 0.166, j * 0.156, 0.158, 0.312, 0.148);
        box(ink, 0.147 + i * 0.24, 0.046, j * 0.156, 0.163, 0.092, 0.157);
      }
    oval(lacquer, 0.134, 0.389, 0, 0.863, 0.494, 0.516);
    oval(ink, 0.117, 0.563, 0, 0.347, 0.182, 0.518);
    for (const i of sides) {
      oval(cream, 0.139, 0.396, 0.258 * i, 0.255, 0.269, 0.036);
      oval(ink, 0.139, 0.396, 0.277 * i, 0.157, 0.168, 0.035);
      oval(cream, 0.382, 0.444, 0.198 * i, 0.089, 0.083, 0.041);
      oval(cream, -0.097, 0.444, 0.214 * i, 0.073, 0.074, 0.039);
    }
    oval(lacquer, -0.253, 0.496, 0.055, 0.393, 0.265, 0.289);
    oval(lacquer, -0.427, 0.511, 0.14, 0.516, 0.44, 0.428);
    for (const side of sides) {
      oval(ink, -0.427 + side * 0.22, 0.651, 0.149, 0.204, 0.115, 0.131, side * 0.49);
      oval(cream, -0.427 + side * 0.12, 0.737, 0.14, 0.061, 0.169, 0.061, -side * 0.317);
      oval(cream, -0.427 + side * 0.115, 0.548, 0.326, 0.125, 0.129, 0.044);
      oval(ink, -0.427 + side * 0.115, 0.547, 0.344, 0.077, 0.086, 0.04);
    }
    oval(ink, -0.443, 0.425, 0.326, 0.327, 0.167, 0.171);
    for (const side of sides) oval(cream, -0.445 + side * 0.078, 0.432, 0.405, 0.04, 0.046, 0.025);
    oval(ink, 0.523, 0.293, 0, 0.085, 0.263, 0.088, 0.35);
  }
}

function workshop(a: RoomArt, town: Town) {
  const { box, oval, cylinder } = a;
  for (const x of sides)
    for (const z of sides) {
      box(cedar, x * 1.21, 0.346, z * 0.686, 0.188, 0.692, 0.187);
      box(0xa9753a, x * 1.21, 0.113, z * 0.686, 0.197, 0.054, 0.193);
    }
  box(oak, 0, 0.474, 0, 2.565, 0.323, 1.424);
  for (let i = -1; i <= 1; i++) {
    box(light, i * 0.809, 0.467, 0.733, 0.769, 0.231, 0.07);
    oval(bronze, i * 0.809, 0.477, 0.796, 0.148, 0.071, 0.056);
    box(i === 0 ? 0xd88a45 : 0xe6a153, 0, 0.682, i * 0.586, 2.854, 0.122, 0.581);
  }
  box(runner[town], -0.463, 0.763, -0.114, 1.757, 0.04, 1.341);
  for (const i of sides) box(cream, -0.463, 0.786, -0.114 + i * 0.584, 1.725, 0.012, 0.032);
  const scale = town === 'fukushima' ? 1.225 : town === 'miyagi' ? 1.177 : 1.261;
  ornament(a, town, -0.442, 0.784, -0.099, scale);
  ornament(a, town, 0.837, 0.743, -0.393, scale * 0.523);
  // Open pots of pigment and a vessel of brushes.
  for (const i of [-1, 0, 1]) {
    const x = 0.807 + i * 0.293;
    cylinder(cedar, x, 0.824, 0.57, 0.116, 0.162);
    cylinder(cream, x, 0.899, 0.57, 0.126, 0.044);
    cylinder(i === 0 ? ink : i < 0 ? lacquer : green, x, 0.921, 0.57, 0.096, 0.012);
  }
  cylinder(oak, -1.153, 0.949, 0.464, 0.117, 0.41, 0.152);
  for (const i of [-1, 0, 1]) {
    const x = -1.153 + i * 0.101;
    box(light, x, 1.284, 0.464, 0.044, 0.489, 0.044, 0, -i * 0.224);
    oval(ink, x + i * 0.063, 1.568, 0.464, 0.069, 0.162, 0.069, -i * 0.224);
  }
}

function keepsake(a: RoomArt, town: Town) {
  const { box, cylinder } = a;
  box(cedar, 0, 0.051, 0, 0.792, 0.102, 0.672);
  box(oak, 0, 0.271, 0, 0.723, 0.41, 0.603);
  box(light, 0, 0.287, 0.318, 0.592, 0.292, 0.037);
  cylinder(bronze, 0, 0.297, 0.362, 0.041, 0.057, 0.041, Math.PI / 2);
  box(cedar, 0, 0.487, 0, 0.86, 0.089, 0.75);
  box(runner[town], 0, 0.554, 0, 0.789, 0.051, 0.682);
  const scale = town === 'fukushima' ? 0.659 : town === 'miyagi' ? 0.816 : 0.78;
  ornament(a, town, town === 'fukushima' ? 0.046 : 0, 0.58, 0, scale);
}

function emblem(a: RoomArt, town: Town) {
  const { oval, box } = a;
  if (town === 'miyagi') {
    for (const i of sides) oval(green, i * 0.145, -0.05, -0.025, 0.67, 0.205, 0.07, 0, i * 0.462);
    oval(cream, 0, 0.018, 0.036, 0.823, 0.262, 0.081, 0, 0.235);
    for (let k = -1; k <= 1; k++)
      oval(oak, k * 0.152, 0.028 + k * 0.036, 0.075, 0.041, 0.163, 0.018, 0, 0.51);
  } else if (town === 'yamagata') {
    for (const i of sides) {
      box(green, 0.1 * i, 0.097, 0, 0.032, 0.383, 0.047, 0, i * 0.528);
      oval(lacquer, 0.195 * i, -0.157, 0.009, 0.348, 0.342, 0.161);
      oval(cream, 0.195 * i - 0.059, -0.091, 0.081, 0.083, 0.056, 0.021);
    }
    oval(0x7db144, 0.168, 0.243, 0.01, 0.337, 0.103, 0.054, 0, -0.293);
  } else {
    for (const i of sides)
      oval(i < 0 ? 0xff9987 : 0xf77c77, 0.143 * i, -0.049, 0, 0.48, 0.508, 0.161, 0, -i * 0.26);
    oval(cream, -0.165, 0.04, 0.081, 0.142, 0.064, 0.025, 0, 0.38);
    oval(green, 0.16, 0.236, -0.023, 0.377, 0.118, 0.104, 0, 0.338);
  }
}

export function craftSouth(a: RoomArt, town: Town, kind: Craft): void {
  switch (kind) {
    case 'specialty':
      return market(a, town);
    case 'workbench':
      return workshop(a, town);
    case 'keepsake':
      return keepsake(a, town);
    case 'emblem':
      return emblem(a, town);
  }
}
