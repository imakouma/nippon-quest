import type { RoomArt } from './art';

export type TradePiece =
  | 'counter'
  | 'produce'
  | 'potions'
  | 'forge'
  | 'anvil'
  | 'toolRack'
  | 'mirror'
  | 'barberChair'
  | 'display'
  | 'trophy'
  | 'training'
  | 'mail'
  | 'till';

const dark = 0x492e25,
  cedar = 0x784129,
  oak = 0xac6239,
  honey = 0xdc9550;
const iron = 0x374052,
  steel = 0x80929c,
  gold = 0xe7a134,
  brass = 0xffcd63;
const cream = 0xffefc7,
  red = 0xbd382e,
  teal = 0x246562,
  ink = 0x223c46;
const sides = [-1, 1];

export function furnishTrade(art: RoomArt, kind: TradePiece, w: number, d: number) {
  const box = art.box.bind(art);
  const oval = art.oval.bind(art);
  const cyl = art.cylinder.bind(art);
  const edge = w / 2 - 0.15;
  const front = d / 2 - 0.08;

  function drawers(height: number, count: number) {
    box(dark, 0, 0.055, 0, w - 0.14, 0.11, d - 0.18);
    box(cedar, 0, height / 2, 0, w - 0.22, height - 0.04, d - 0.26);
    box(honey, 0, height - 0.05, 0, w - 0.06, 0.1, d - 0.08);
    const span = (w - 0.32) / count;
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * span;
      box(oak, x, height / 2, front - 0.033, span - 0.045, height - 0.25, 0.045);
      oval(brass, x, height / 2, front + 0.013, 0.089, 0.073, 0.074);
    }
  }

  function hutch(height: number, back = ink) {
    drawers(0.48, 3);
    box(back, 0, height / 2 + 0.22, -0.365, w - 0.28, height - 0.44, 0.09);
    for (const s of sides) {
      box(cedar, s * edge, height / 2 + 0.22, -0.07, 0.115, height - 0.44, 0.71);
      box(honey, s * edge, height / 2 + 0.22, 0.282, 0.052, height - 0.44, 0.029);
    }
    box(cedar, 0, height, -0.065, w - 0.065, 0.115, 0.82);
    box(honey, 0, height + 0.065, -0.065, w - 0.14, 0.05, 0.76);
    box(gold, 0, height, 0.351, 0.37, 0.07, 0.018);
  }

  if (kind === 'counter') {
    const panels = Math.round(w);
    box(dark, 0, 0.31, 0, w - 0.18, 0.62, d - 0.26);
    box(oak, 0, 0.1, 0, w - 0.11, 0.09, d - 0.16);
    for (let i = 0; i < panels; i++) {
      const span = (w - 0.23) / panels;
      const x = (i - (panels - 1) / 2) * span;
      box(honey, x, 0.37, front - 0.03, span - 0.03, 0.43, 0.06);
      box(teal, x, 0.37, front + 0.006, span - 0.115, 0.34, 0.023);
      box(gold, x, 0.37, front + 0.03, 0.16, 0.16, 0.032, 0, Math.PI / 4);
    }
    box(cedar, 0, 0.633, 0, w - 0.05, 0.1, d - 0.055);
    for (let i = -1; i <= 1; i++) box(i ? honey : 0xe2a05b, 0, 0.694, i * 0.303, w - 0.09, 0.055, 0.3);
    const bell = -w * 0.27;
    cyl(ink, bell, 0.75, 0.08, 0.165, 0.06);
    oval(gold, bell, 0.801, 0.08, 0.287, 0.225, 0.287);
    cyl(brass, bell, 0.92, 0.08, 0.044, 0.052);
    box(red, 0.31, 0.746, -0.05, 0.64, 0.047, 0.44);
    for (const s of sides) {
      box(cream, 0.31 + s * 0.144, 0.792, -0.05, 0.28, 0.05, 0.402, 0, -s * 0.09);
      for (let i = -1; i <= 1; i++)
        box(0x997b60, 0.31 + s * 0.144, 0.818, -0.05 + 0.085 * i, 0.183, 0.01, 0.012, 0, -s * 0.09);
    }
    box(teal, 0.32, 0.831, 0.093, 0.036, 0.012, 0.228);
  } else if (kind === 'produce') {
    for (const row of [0, 1]) {
      const z = 0.218 - row * 0.44;
      const y = 0.295 + row * 0.25;
      box(cedar, 0, y / 2, z, w - 0.16, y, 0.416);
      for (let i = -1; i <= 1; i++) {
        const x = i * 0.627;
        box(oak, x, y + 0.021, z, 0.607, 0.145, 0.406);
        for (const s of sides) {
          box(honey, x, y + 0.04 * s, z + 0.202, 0.595, 0.049, 0.03);
          box(0xe8bb71, x + s * 0.24, y + 0.038, z + 0.215, 0.049, 0.175, 0.025);
        }
        for (let j = -1; j <= 1; j++) {
          const ax = x + j * 0.18;
          const az = z + (j ? 0.035 : -0.055);
          oval((row + i) % 3 ? (j ? red : 0xe34727) : 0xf3b62e, ax, y + 0.153, az, 0.202, 0.188, 0.195);
          oval(0x739233, ax + 0.036, y + 0.252, az, 0.095, 0.038, 0.057, 0, 0.46);
        }
      }
    }
  } else if (kind === 'potions') {
    hutch(1.64);
    box(oak, 0, 1.05, -0.02, w - 0.34, 0.067, 0.602);
    const elixirs = [0x48bcb3, 0xed8657, 0x82ae51, 0xaa88bf, 0xdf3944];
    for (const row of [0, 1]) {
      const y = row ? 1.084 : 0.48;
      elixirs.forEach((_, i) => {
        const color = elixirs[(i + row * 2) % elixirs.length]!;
        const x = (i - 2) * 0.303;
        const h = (i + row) % 2 ? 0.247 : 0.312;
        oval(color, x, y + h / 2, 0.058, 0.238, h, 0.238);
        cyl(color, x, y + h, 0.058, 0.059, 0.145);
        cyl(honey, x, y + h + 0.096, 0.058, 0.064, 0.071);
        box(cream, x, y + h / 2, 0.174, 0.107, 0.094, 0.018, 0, 0.785);
      });
    }
  } else if (kind === 'forge') {
    box(iron, 0, 0.155, 0, w - 0.115, 0.31, d - 0.18);
    box(0x31252b, 0, 0.74, -0.57, 2.46, 1.19, 0.45);
    for (const s of sides) {
      for (let i = 0; i < 5; i++)
        box(i % 2 ? 0x726462 : 0x685c59, s * 0.965, 0.432 + i * 0.256, -0.17, 0.49, 0.245, 1.2);
      box(iron, s * 1.218, 0.719, -0.16, 0.086, 0.94, 0.89);
      box(gold, s * 0.958, 1.432, 0.439, 0.143, 0.143, 0.05, 0, Math.PI / 4);
    }
    box(0x554843, 0, 1.506, -0.18, 2.653, 0.2, 1.39);
    box(0x9e5542, 0, 1.871, -0.278, 1.482, 0.57, 0.922);
    box(iron, 0, 2.163, -0.278, 1.632, 0.135, 1.044);
    for (const s of sides) box(0x232831, s * 0.31, 2.232, -0.278, 0.525, 0.016, 0.58);
    for (let i = -3; i <= 3; i++) {
      const angle = (i * Math.PI) / 7;
      box(
        i % 2 ? 0xa77258 : 0xbc865e,
        Math.sin(angle) * 0.709,
        0.74 + Math.cos(angle) * 0.59,
        0.396,
        0.305,
        0.264,
        0.257,
        0,
        -angle,
      );
      const x = i * 0.174;
      const h = 0.71 - Math.abs(i) * 0.09 + (i % 2) * 0.09;
      oval(0xe74a20, x, 0.39 + h / 2, 0.075, 0.26, h, 0.26, 0, 0.145 * i);
      oval(0xffb332, x, 0.363 + h * 0.34, 0.165, 0.193, 0.69 * h, 0.187);
      oval(0xffef75, x, 0.416, 0.27, 0.143, 0.17, 0.155);
      box(i % 2 ? 0xa74a2b : 0x594548, x, 0.362, 0.445, 0.139, 0.106, 0.15, i);
    }
    for (let i = -2; i <= 2; i++) box(steel, i * 0.528, 0.319, 0.739, 0.514, 0.134, 0.349);
  } else if (kind === 'anvil') {
    cyl(oak, 0, 0.154, 0, 0.328, 0.308, 0.3, 0, 0, 9);
    cyl(iron, 0, 0.206, 0, 0.323, 0.069);
    box(iron, -0.06, 0.352, 0, 0.6, 0.1, 0.42);
    box(iron, -0.06, 0.47, 0, 0.293, 0.193, 0.272);
    box(iron, -0.089, 0.624, 0, 0.659, 0.18, 0.317);
    cyl(steel, 0.351, 0.647, 0, 0.126, 0.254, 0.01, 0, -Math.PI / 2);
    box(steel, -0.089, 0.713, 0, 0.67, 0.052, 0.323);
    box(honey, -0.046, 0.779, 0.046, 0.484, 0.059, 0.054, -0.39);
    box(iron, -0.225, 0.804, -0.029, 0.126, 0.133, 0.288, -0.39);
  } else if (kind === 'toolRack') {
    drawers(0.47, 2);
    for (let i = -2; i <= 2; i++) box(i % 2 ? oak : cedar, i * 0.34, 1, -0.31, 0.329, 1.25, 0.153);
    for (const y of [0.695, 1.39]) box(dark, 0, y, -0.194, w - 0.16, 0.131, 0.108);
    for (const s of sides) {
      const x = s * 0.51;
      box(honey, x, 1, -0.076, 0.075, 0.855, 0.094);
      box(iron, x, 1.336, -0.07, 0.427, 0.181, 0.162);
      box(steel, x + 0.178 * s, 1.336, -0.067, 0.109, s > 0 ? 0.369 : 0.202, 0.178);
      box(steel, s * 0.06, 1, -0.04, 0.041, 0.74, 0.041, 0, 0.26 * s);
    }
    oval(brass, 0, 1.222, 0, 0.09, 0.09, 0.073);
  } else if (kind === 'mirror') {
    drawers(0.626, 3);
    oval(cedar, 0, 1.195, -0.253, 1.41, 1.348, 0.257);
    oval(brass, 0, 1.195, -0.199, 1.341, 1.271, 0.205);
    oval(0x9ed5df, 0, 1.195, -0.154, 1.256, 1.176, 0.174);
    for (const s of sides) {
      box(cream, 0.145 + s * 0.076, 1.26, -0.066, s > 0 ? 0.079 : 0.039, 0.574, 0.016, 0, -0.547);
      cyl(s > 0 ? teal : red, s * 0.757, 0.752, 0.093, 0.112, 0.255);
      cyl(brass, s * 0.757, 0.907, 0.093, 0.053, 0.078);
    }
    for (let i = 0; i < 2; i++) box(i ? cream : teal, -0.3, 0.669 + i * 0.078, 0.15, 0.435, 0.077, 0.271);
  } else if (kind === 'barberChair') {
    cyl(iron, 0, 0.053, 0, 0.381, 0.106, 0.34);
    cyl(steel, 0, 0.239, 0, 0.105, 0.295);
    box(gold, 0, 0.388, 0, 0.745, 0.101, 0.674);
    box(red, 0, 0.486, 0, 0.724, 0.168, 0.651);
    box(red, 0, 0.734, -0.31, 0.754, 0.66, 0.156, 0, 0, -0.122);
    box(cream, 0, 1.076, -0.341, 0.548, 0.19, 0.199);
    for (const s of sides) {
      box(gold, s * 0.37, 0.533, 0.147, 0.062, 0.302, 0.081);
      box(cedar, s * 0.37, 0.701, 0, 0.136, 0.091, 0.541);
    }
    box(steel, 0, 0.218, 0.348, 0.465, 0.068, 0.257);
    box(iron, 0, 0.303, 0.269, 0.092, 0.209, 0.069);
  } else if (kind === 'display') {
    drawers(0.569, 2);
    box(teal, 0, 0.587, 0, w - 0.22, 0.042, d - 0.23);
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.556;
      cyl(gold, x, 0.65, 0, 0.211, 0.093, 0.182);
      box(cream, x, 0.628, 0.287, 0.246, 0.04, 0.126);
    }
    // A spotted egg, a horned fossil and a cluster of crystals on separate mounts.
    oval(0x67bf98, -0.556, 0.926, 0, 0.348, 0.472, 0.332);
    oval(cream, -0.551, 1.024, 0.141, 0.116, 0.113, 0.032);
    oval(cream, -0.652, 0.862, 0.119, 0.077, 0.079, 0.035);
    oval(cream, -0.447, 0.898, 0.117, 0.064, 0.065, 0.032);
    oval(cream, 0, 0.918, 0, 0.416, 0.388, 0.318);
    box(0xe2c798, 0, 0.77, 0.058, 0.275, 0.138, 0.211);
    for (const s of sides) {
      cyl(honey, s * 0.159, 1.086, 0, 0.071, 0.279, 0.008, 0, -s * 0.54);
      oval(ink, s * 0.083, 0.927, 0.136, 0.111, 0.126, 0.055);
      box(cream, s * 0.059, 0.757, 0.172, 0.098, 0.116, 0.046);
      cyl(0x64c3f8, 0.556 + s * 0.087, 0.829, 0, 0.077, 0.318, 0.01, 0, -s * 0.445, 5);
    }
    cyl(0x358fc4, 0.556, 0.903, 0, 0.129, 0.446, 0.014, 0, 0, 5);
    for (const s of sides) {
      for (const t of sides) box(gold, s * edge, 0.98, t * 0.365, 0.05, 0.79, 0.05);
      box(brass, 0, 1.376, s * 0.365, w - 0.24, 0.049, 0.065);
      box(brass, s * edge, 1.376, 0, 0.065, 0.049, 0.755);
    }
  } else if (kind === 'trophy') {
    hutch(1.573, 0x783036);
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.516;
      const metal = i === 0 ? brass : i > 0 ? 0xcf7b43 : 0xc2d2dc;
      box(dark, x, 0.563, 0, 0.395, 0.165, 0.319);
      box(metal, x, 0.563, 0.159, 0.219, 0.089, 0.022);
      cyl(metal, x, 0.729, 0, 0.101, 0.202, 0.044);
      cyl(metal, x, 0.934, 0, 0.067, 0.268, 0.167);
      cyl(0xa36330, x, 1.07, 0, 0.127, 0.01);
      for (const s of sides) {
        oval(metal, x + s * 0.155, 0.992, 0, 0.168, 0.17, 0.048);
        box(teal, x + s * 0.035, 1.408, -0.263, 0.064, 0.216, 0.066, 0, -s * 0.32);
      }
      cyl(metal, x, 1.28, -0.226, 0.088, 0.036, 0.088, Math.PI / 2);
    }
  } else if (kind === 'training') {
    cyl(cedar, 0, 0.083, 0, 0.317, 0.166, 0.262);
    cyl(oak, 0, 0.704, 0, 0.079, 1.146);
    cyl(honey, 0, 0.92, 0, 0.082, 0.882, 0.082, 0, Math.PI / 2);
    cyl(0xd7a759, 0, 0.841, 0, 0.2, 0.62, 0.231);
    for (const y of [0.597, 1.078]) cyl(cedar, 0, y, 0, 0.238, 0.062);
    oval(cream, 0, 1.367, 0, 0.389, 0.427, 0.389);
    cyl(red, 0, 1.423, 0, 0.205, 0.092);
    for (const s of sides) oval(ink, s * 0.069, 1.353, 0.18, 0.045, 0.053, 0.038);
    for (let i = 0; i < 3; i++)
      cyl(
        i === 1 ? cream : red,
        0,
        0.858,
        0.21 + i * 0.014,
        0.191 - i * 0.063,
        0.036,
        undefined,
        Math.PI / 2,
      );
  } else if (kind === 'mail') {
    hutch(1.634, dark);
    for (let i = 0; i < 3; i++) {
      const y = 0.502 + i * 0.366;
      for (let j = 0; j < 4; j++) {
        const x = (j - 1.5) * 0.39;
        if (j < 3) box(oak, x + 0.195, y + 0.18, -0.02, 0.046, 0.353, 0.571);
        if ((i + j) % 3 === 0) continue;
        box(cream, x, y + 0.134, 0.103, 0.293, 0.216, 0.056, 0, 0, -0.24);
        oval(red, x, y + 0.137, 0.143, 0.066, 0.066, 0.036);
      }
      box(honey, 0, y, 0.02, w - 0.33, 0.046, 0.605);
    }
  } else if (kind === 'till') {
    drawers(0.58, 1);
    box(teal, 0, 0.651, 0, 0.686, 0.135, 0.578);
    box(teal, 0, 0.802, -0.151, 0.618, 0.365, 0.291);
    box(gold, 0, 1.006, -0.151, 0.671, 0.068, 0.318);
    box(ink, 0, 0.876, 0.002, 0.449, 0.126, 0.023);
    for (let i = -2; i <= 2; i++) {
      box(brass, i * 0.079, 0.876, 0.018, 0.041, 0.069, 0.01);
      for (const j of [0, 1]) cyl(i === 2 ? red : cream, i * 0.1, 0.751, 0.068 + j * 0.121, 0.039, 0.07);
    }
    cyl(gold, 0.378, 0.815, -0.115, 0.022, 0.18, 0.022, 0, Math.PI / 2);
    oval(red, 0.446, 0.815, -0.115, 0.092, 0.092, 0.092);
  }
}
