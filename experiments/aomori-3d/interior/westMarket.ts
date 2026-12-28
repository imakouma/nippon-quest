import type { WestTown } from './craftWest';
import {
  at,
  blue,
  brass,
  cedar,
  circle,
  dots,
  ink,
  leaf,
  linen,
  maple,
  oak,
  red,
  sides,
  type Pen,
} from './westShapes';

function foodPlate(a: Pen, color: number) {
  a.cylinder(cedar, 0, 0.034, 0, 0.269, 0.068);
  a.cylinder(color, 0, 0.098, 0, 0.315, 0.093, 0.419);
  a.cylinder(linen, 0, 0.148, 0, 0.369, 0.018);
}
function noodles(a: Pen, ramen: boolean) {
  const { cylinder, oval, box } = a;
  cylinder(ink, 0, 0.035, 0, 0.177, 0.07);
  cylinder(ramen ? red : blue, 0, 0.211, 0, 0.197, 0.313, 0.38);
  cylinder(linen, 0, 0.37, 0, 0.387, 0.048);
  cylinder(ramen ? 0xeac49a : 0x9c5421, 0, 0.394, 0, 0.351, 0.015);
  for (let k = -2; k <= 2; k++) {
    box(ramen ? brass : linen, 0, 0.41, 0.092 * k, 0.51, 0.036, ramen ? 0.043 : 0.065, 0.05 * k);
    oval(leaf, -0.132 + k * 0.048, 0.443, 0.148 + Math.sin(k) * 0.044, 0.066, 0.03, 0.049);
  }
  if (ramen) {
    oval(0xc96c45, 0.126, 0.44, -0.115, 0.256, 0.028, 0.214);
    for (let k = -1; k <= 1; k++) box(0xe94650, -0.12 + k * 0.063, 0.444, -0.13, 0.038, 0.031, 0.123, 0.387);
  } else {
    oval(linen, 0.129, 0.449, -0.09, 0.243, 0.078, 0.215);
    oval(0xf0a11b, 0.129, 0.479, -0.09, 0.118, 0.054, 0.114);
  }
  for (const i of sides) box(maple, 0.32 + 0.036 * i, 0.418, 0.008, 0.027, 0.027, 0.746, -0.24);
}
function crate({ box }: Pen, x: number) {
  box(oak, x, 0.049, 0, 0.826, 0.098, 0.756);
  for (const i of sides) {
    box(maple, x + i * 0.387, 0.136, 0, 0.047, 0.206, 0.753);
    box(maple, x, 0.124, i * 0.351, 0.786, 0.168, 0.047);
  }
}
function fruits(a: Pen, town: 'tokushima' | 'oita' | 'kochi' | 'ehime' | 'tottori') {
  const { oval, box, cylinder } = a;
  const tint = { tokushima: 0x3c9b34, oita: 0x8bb634, kochi: 0xffd420, ehime: 0xff8512, tottori: 0xc6d95f }[
    town
  ];
  const r = town === 'tokushima' ? 0.237 : town === 'tottori' ? 0.338 : 0.307;
  for (const sign of sides) {
    const x = sign * 0.456;
    crate(a, x);
    for (const i of sides)
      for (const j of sides) {
        const u = x + i * 0.17,
          v = j * 0.15;
        if (town === 'oita' && sign === 1 && i === 1 && j === 1) {
          cylinder(tint, u, 0.201, v, 0.133, 0.183, 0.164);
          cylinder(linen, u, 0.299, v, 0.147, 0.014);
          circle(7, (du, dv, t) =>
            oval(0xfbe479, u + 0.076 * du, 0.312, v + 0.076 * dv, 0.048, 0.013, 0.106, t),
          );
          continue;
        }
        oval(tint, u, 0.103 + r * 0.49, v, r, r * 0.957, r);
        oval(0xffedab, u - 0.048, 0.103 + r * 0.85, v + 0.074, 0.063, 0.042, 0.059);
        if (town === 'tottori') box(cedar, u, 0.103 + r, v, 0.028, 0.115, 0.028, 0, -0.213);
        if (town === 'kochi') dots(a, u, 0.103 + r * 0.891, v, 0.092, 7, 0xffec56);
      }
    if (town === 'tokushima')
      for (const t of [-1, 0, 1]) oval(0x5aba3c, x + t * 0.19, 0.362, 0, 0.211, 0.195, 0.215);
    if (town === 'ehime' || town === 'tokushima' || town === 'kochi') {
      oval(leaf, x + 0.13, 0.103 + r + 0.026, -0.086, 0.225, 0.054, 0.116, 0.26, 0.283);
    }
  }
}
function sweet(a: Pen, castella: boolean) {
  const { box, oval } = a;
  box(cedar, 0, 0.051, 0, 1.728, 0.102, 0.704);
  box(castella ? linen : leaf, 0, 0.112, 0, 1.59, 0.028, 0.653);
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.304;
    if (castella) {
      box(0x8e3c19, x, 0.146, 0, 0.278, 0.057, 0.527);
      box(0xffce49, x, 0.321, 0, 0.278, 0.298, 0.521);
      box(0xb95a21, x, 0.487, 0, 0.279, 0.057, 0.537);
      for (const k of [-1, 0, 1]) box(linen, x + 0.091 * k, 0.168, 0.268, 0.036, 0.036, 0.036, 0, 0.41 * k);
    } else {
      box(0xfff7e2, x, 0.241, 0, 0.266, 0.229, 0.504);
      for (const j of [-1, 0, 1])
        oval(0xe3d4bb, x + 0.058 * j, 0.259 + j * 0.035, 0.251, 0.026, 0.025, 0.015);
    }
  }
}
function streetFood(a: Pen, tako: boolean) {
  const { box, cylinder, oval } = a;
  box(0x473638, 0, 0.094, 0, 1.803, 0.19, 0.804);
  box(ink, 0, 0.199, 0, 1.774, 0.034, 0.743);
  for (const i of sides) box(cedar, 0.903 * i, 0.218, 0, 0.067, 0.089, 0.811);
  if (tako) {
    for (let i = -2; i <= 2; i++)
      for (const j of sides) {
        const x = i * 0.332,
          z = 0.178 * j;
        cylinder(0x584c4d, x, 0.217, z, 0.162, 0.025);
        oval(0xef9e38, x, 0.289, z, 0.29, 0.274, 0.289);
        oval(0x8c3825, x, 0.388, z, 0.217, 0.092, 0.221);
        box(linen, x, 0.434, z, 0.201, 0.022, 0.041, 0.37);
        oval(leaf, x + 0.034, 0.444, z + 0.059, 0.052, 0.026, 0.051);
      }
  } else
    for (const i of sides) {
      const x = i * 0.414;
      for (const [k, c] of [maple, 0xa8c451, linen, 0xd28a38, 0x963920].entries()) {
        cylinder(c, x, 0.245 + 0.062 * k, 0, 0.349 - k * 0.004, 0.066);
      }
      for (let j = -2; j <= 2; j++)
        box(linen, x, 0.537, j * 0.094, 0.54 - Math.abs(j) * 0.04, 0.028, 0.036, 0.127);
      dots(a, x, 0.552, 0, 0.163, 9, leaf);
    }
}

function localDish(a: Pen, town: 'shimane' | 'yamaguchi' | 'kumamoto' | 'miyazaki' | 'okinawa' | 'nara') {
  const { oval, cylinder, box } = a;
  foodPlate(a, town === 'okinawa' ? 0x1daaa2 : blue);
  switch (town) {
    case 'nara':
      for (const i of sides) {
        box(linen, 0.163 * i, 0.25, 0, 0.292, 0.184, 0.48);
        box(i === 1 ? 0xfb8d55 : leaf, 0.163 * i, 0.346, 0, 0.288, 0.055, 0.486);
        if (i === -1) {
          box(leaf, -0.163, 0.257, 0, 0.316, 0.235, 0.501);
          box(0x97b942, -0.173, 0.378, 0, 0.026, 0.018, 0.485, 0.157);
        } else oval(leaf, 0.218, 0.266, -0.198, 0.211, 0.079, 0.334, 0, 0, 0.592);
      }
      return;
    case 'shimane':
      circle(7, (u, v, t) => {
        oval(ink, u * 0.235, 0.223, v * 0.235, 0.196, 0.123, 0.255, t);
        oval(0x595368, u * 0.237, 0.268, v * 0.237, 0.098, 0.063, 0.163, t);
      });
      for (const i of sides) oval(0x433742, 0.064 * i, 0.315, 0, 0.156, 0.264, 0.245, 0, -0.557 * i);
      oval(maple, 0, 0.26, 0.07, 0.13, 0.108, 0.133);
      return;
    case 'yamaguchi':
      oval(0x618294, 0, 0.392, 0, 0.584, 0.472, 0.588);
      oval(linen, 0, 0.332, 0.054, 0.561, 0.347, 0.584);
      for (const i of sides) {
        oval(0x2a3549, 0.142 * i, 0.489, 0.237, 0.086, 0.109, 0.059);
        oval(0xfffbca, 0.142 * i - 0.015, 0.511, 0.259, 0.03, 0.034, 0.023);
        oval(0x93b7b2, 0.29 * i, 0.378, -0.034, 0.187, 0.068, 0.195, 0, 0.35 * i);
      }
      oval(0xf3826a, 0, 0.376, 0.339, 0.109, 0.082, 0.044);
      for (let i = -1; i <= 1; i++) oval(ink, 0.117 * i, 0.611 - 0.025 * i * i, -0.035, 0.059, 0.039, 0.078);
      return;
    case 'kumamoto':
      cylinder(0xdc8717, 0, 0.258, 0, 0.322, 0.2);
      cylinder(0xffdea0, 0, 0.365, 0, 0.301, 0.018);
      circle(8, (u, v) => cylinder(0xf2a311, u * 0.203, 0.38, v * 0.203, 0.062, 0.019));
      cylinder(0xe68924, 0, 0.38, 0, 0.066, 0.018);
      return;
    case 'miyazaki':
      for (let k = -1; k <= 1; k++) {
        oval(leaf, k * 0.155, 0.241, -0.167, 0.289, 0.173, 0.301);
        oval(0xc3631e, k * 0.181, 0.257, 0.062, 0.263, 0.235, 0.453, 0.13);
        oval(linen, k * 0.161, 0.356, 0.073, 0.224, 0.098, 0.267);
        oval(leaf, k * 0.168, 0.407, 0.067, 0.042, 0.023, 0.078);
      }
      return;
    case 'okinawa':
      for (const i of sides) {
        for (const j of sides) box(linen, i * 0.133, 0.233, j * 0.143, 0.182, 0.156, 0.173, 0.31 * i * j);
        for (let n = 0; n < 3; n++) {
          const x = i * 0.146,
            z = (n - 1) * 0.193;
          oval(leaf, x, 0.337, z, 0.253, 0.092, 0.159);
          oval(0xb1d947, x, 0.373, z, 0.153, 0.058, 0.086);
        }
      }
  }
}

export function market(a: Pen, town: WestTown) {
  switch (town) {
    case 'osaka':
    case 'hiroshima':
      return streetFood(a, town === 'osaka');
    case 'ehime':
    case 'oita':
    case 'kochi':
    case 'tokushima':
    case 'tottori':
      return fruits(a, town);
    case 'kagoshima':
    case 'nagasaki':
      return sweet(a, town === 'nagasaki');
    default:
      break;
  }
  for (const i of sides) {
    const p = at(a, 0.457 * i, 0, 0),
      { box, oval, cylinder } = p;
    switch (town) {
      case 'wakayama':
        cylinder(i === 1 ? oak : ink, 0, 0.184, 0, 0.289, 0.367, 0.362);
        cylinder(maple, 0, 0.367, 0, 0.383, 0.056);
        circle(7, (u, v) => oval(red, u * 0.212, 0.435, v * 0.212, 0.197, 0.177, 0.193));
        oval(0xb21836, 0, 0.481, 0, 0.254, 0.212, 0.259);
        break;
      case 'okayama':
        crate(p, 0);
        if (i === 1) {
          for (const k of [-1, 0, 1])
            for (const j of [-1, 0, 1]) oval(0x643879, k * 0.207, 0.211, j * 0.185, 0.219, 0.224, 0.219);
          for (const j of sides) oval(0x915598, 0.125 * j, 0.361, 0, 0.235, 0.225, 0.224);
        } else
          for (const j of sides) {
            for (const s of sides)
              oval(
                s > 0 ? 0xff9e98 : 0xffc6ac,
                0.169 * j + 0.057 * s,
                0.277,
                0,
                0.229,
                0.312,
                0.321,
                0,
                -s * 0.206,
              );
            oval(leaf, 0.169 * j + 0.041, 0.43, 0, 0.162, 0.04, 0.094, 0.264);
          }
        break;
      case 'fukuoka':
      case 'kagawa':
        noodles(p, town === 'fukuoka');
        break;
      case 'saga':
        for (const s of sides) box(maple, s * 0.372, 0.314, 0, 0.053, 0.641, 0.056);
        box(maple, 0, 0.62, 0, 0.825, 0.049, 0.056);
        box(0x183632, 0, 0.347, 0.051, 0.654, 0.511, 0.033);
        for (let j = -2; j <= 2; j++) box(0x305345, 0.126 * j, 0.34, 0.072, 0.027, 0.453, 0.014);
        for (const s of sides) box(brass, s * 0.23, 0.585, 0.065, 0.058, 0.093, 0.058);
        break;
      default:
        localDish(p, town);
    }
  }
}
