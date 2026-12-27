import type { RoomArt } from './art';
import type { EastTown } from './craftEast';
const ink = 0x272334,
  red = 0xa52b1d,
  gold = 0xffbd4d,
  cream = 0xffefd0,
  brown = 0x934022;
const bamboo = 0xf0ba70,
  leaf = 0x508b37,
  green = 0x95bc4c,
  iron = 0x464557,
  sides = [-1, 1];

function grill({ box }: RoomArt) {
  box(ink, 0, 0.68, 0, 1.83, 0.16, 0.86);
  for (let i = -4; i <= 4; i++) {
    box(i % 2 === 0 ? 0xf47223 : 0xcb3e1a, i * 0.184, 0.764, 0, 0.163, 0.04, 0.664);
    box(iron, i * 0.197, 0.801, 0, 0.043, 0.048, 0.81);
  }
  for (let i = -2; i <= 2; i++) box(iron, 0, 0.804, i * 0.188, 1.793, 0.048, 0.043);
}
function noodles({ cylinder, box, oval }: RoomArt, town: 'tokyo' | 'nagano' | 'fukui') {
  const daikon = town === 'fukui',
    zaru = town === 'nagano';
  box(ink, 0, 0.63, 0, 1.805, 0.061, 0.844);
  if (zaru) {
    box(bamboo, -0.193, 0.702, 0, 1.153, 0.09, 0.729);
    for (let i = -3; i <= 3; i++) box(brown, -0.193 + i * 0.141, 0.758, 0, 0.029, 0.022, 0.698);
  } else {
    cylinder(daikon ? red : 0x29517b, -0.222, 0.746, 0, 0.317, 0.205, 0.406);
    cylinder(cream, -0.222, 0.85, 0, 0.398, 0.031);
    cylinder(ink, -0.222, 0.868, 0, 0.371, 0.015);
  }
  const y = zaru ? 0.795 : 0.91;
  for (let j = -2; j <= 2; j++)
    for (const s of sides)
      oval(
        j % 2 === 0 ? 0xcfa978 : 0xedd09e,
        -0.209,
        y + s * 0.029,
        0.098 * j,
        0.638 - 0.063 * Math.abs(j) + (zaru ? 0.242 : 0),
        0.083,
        0.085,
        s * 0.159,
      );
  if (daikon) oval(cream, -0.222, 1.03, 0, 0.337, 0.18, 0.348);
  else if (!zaru)
    for (let i = -1; i <= 1; i++) box(ink, -0.173 + i * 0.094, 1.01, 0, 0.042, 0.018, 0.207, -i * 0.17);
  cylinder(red, 0.564, 0.786, -0.106, 0.161, 0.26, 0.191);
  cylinder(ink, 0.564, 0.92, -0.106, 0.164, 0.018);
  oval(green, 0.464, 0.738, 0.184, 0.175, 0.157, 0.17);
  for (const s of sides) box(bamboo, -0.166, 0.722, 0.314 + s * 0.036, 1.047, 0.035, 0.028, 0.035);
}
function tea({ cylinder, oval, box }: RoomArt, matcha: boolean) {
  box(0x4c2827, 0, 0.641, 0, 1.871, 0.082, 0.837);
  if (matcha) {
    cylinder(0x493441, -0.351, 0.808, 0, 0.218, 0.252, 0.351);
    cylinder(green, -0.351, 0.94, 0, 0.327, 0.023);
    for (let i = 0; i < 8; i++)
      oval(0xe1e787, -0.35 + 0.202 * Math.cos(i), 0.958, 0.213 * Math.sin(i), 0.04, 0.029, 0.055);
    cylinder(cream, 0.459, 0.713, 0, 0.309, 0.052);
    for (let i = 0; i < 5; i++)
      oval(
        0xf1a2b1,
        0.453 + 0.127 * Math.sin(i * 1.257),
        0.824,
        0.127 * Math.cos(i * 1.257),
        0.187,
        0.138,
        0.184,
      );
    oval(gold, 0.453, 0.861, 0, 0.113, 0.109, 0.113);
  } else {
    oval(brown, -0.376, 0.881, 0, 0.6, 0.439, 0.56);
    cylinder(red, -0.377, 1.082, 0, 0.223, 0.066, 0.183);
    cylinder(brown, -0.377, 1.143, 0, 0.068, 0.083);
    cylinder(brown, -0.687, 0.964, 0, 0.094, 0.286, 0.064, 0, 0.847);
    cylinder(brown, -0.27, 0.868, 0.296, 0.071, 0.332, 0.084, Math.PI / 2);
    for (const s of sides) {
      cylinder(cream, 0.448, 0.816, s * 0.203, 0.132, 0.266, 0.179);
      cylinder(leaf, 0.448, 0.95, s * 0.203, 0.154, 0.016);
    }
  }
}
function fruit({ oval, box }: RoomArt, grapes: boolean) {
  for (const s of sides) {
    for (const t of sides) {
      box(0xb66b33, 0.458 * s + 0.408 * t, 0.684, 0, 0.037, 0.17, 0.82);
      box(0xb66b33, 0.458 * s, 0.684, 0.388 * t, 0.832, 0.17, 0.041);
    }
    if (grapes && s === -1) {
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 4 - j; k++) {
          const x = -0.458 + (k - (3 - j) / 2) * 0.178;
          oval(
            (j + k) % 2 === 0 ? 0x673986 : 0x8149a4,
            x,
            0.782 + 0.057 * j,
            0.219 * j - 0.23,
            0.219,
            0.23,
            0.23,
          );
        }
      oval(leaf, -0.57, 0.914, -0.262, 0.36, 0.075, 0.176, 0.3);
    } else
      for (const i of sides)
        for (const j of sides) {
          const x = 0.443 * s + 0.19 * i,
            z = 0.184 * j;
          oval(grapes ? 0xfa9993 : 0xf99022, x, 0.813, z, 0.37, 0.307, 0.363);
          for (const t of sides) oval(leaf, x, 0.96, z, 0.202, 0.041, 0.081, t * 0.641);
          oval(grapes ? 0xffd2b0 : 0xffc04c, x - 0.093, 0.914, z + 0.045, 0.072, 0.059, 0.091);
        }
  }
}

export function easternGoods(a: RoomArt, town: EastTown) {
  const { box, oval, cylinder } = a;
  switch (town) {
    case 'tokyo':
    case 'nagano':
    case 'fukui':
      return noodles(a, town);
    case 'shizuoka':
    case 'kyoto':
      return tea(a, town === 'kyoto');
    case 'yamanashi':
    case 'gifu':
      return fruit(a, town === 'yamanashi');
    case 'ibaraki':
    case 'niigata': {
      const natto = town === 'ibaraki';
      box(0x844d2b, 0, 0.637, 0, 1.806, 0.071, 0.821);
      for (let j = -1; j <= 1; j++) {
        const x = j * 0.541;
        oval(natto ? bamboo : leaf, x, 0.79, 0, 0.445, 0.298, 0.703);
        for (const s of sides) {
          oval(natto ? 0xe9b453 : green, x, 0.783, s * 0.337, 0.274, 0.188, 0.172);
          box(natto ? brown : bamboo, x, 0.801, s * 0.256, 0.312, 0.251, 0.041);
        }
        if (natto) {
          oval(brown, x, 0.918, 0, 0.286, 0.056, 0.381);
          for (let i = -1; i <= 1; i++)
            for (const s of sides)
              oval(i === 0 ? 0xf8b751 : 0xe19841, x + s * 0.056, 0.951, i * 0.1, 0.101, 0.072, 0.082);
        } else
          for (let i = -1; i <= 1; i++) box(green, x + i * 0.07, 0.929, 0, 0.024, 0.031, 0.403, i * 0.22);
      }
      break;
    }
    case 'tochigi':
      for (const s of sides) {
        const x = s * 0.437;
        cylinder(iron, x, 0.685, 0, 0.378, 0.154, 0.425);
        cylinder(ink, x, 0.769, 0, 0.376, 0.027);
        for (let j = -1; j <= 1; j++) {
          oval(cream, x + j * 0.208, 0.862, 0, 0.197, 0.179, 0.448);
          oval(0xd68136, x + j * 0.208, 0.934, 0, 0.128, 0.056, 0.33);
          for (let i = -1; i <= 1; i++)
            oval(cream, x + j * 0.204 + 0.052, 0.932, i * 0.098, 0.088, 0.074, 0.067);
        }
      }
      break;
    case 'gunma':
      grill(a);
      for (let j = -1; j <= 1; j++) {
        cylinder(bamboo, 0, 0.891, j * 0.242, 0.029, 1.807, 0.029, 0, Math.PI / 2);
        for (let k = 0; k < 4; k++) {
          const x = -0.599 + k * 0.356,
            z = j * 0.242;
          oval(0xeb9b3b, x, 0.931, z, 0.344, 0.215, 0.239);
          oval(brown, x, 1.011, z, 0.303, 0.075, 0.203);
          oval(0xf5ae52, x - 0.055, 1.046, z, 0.104, 0.02, 0.067);
        }
      }
      break;
    case 'saitama':
      grill(a);
      for (const s of sides)
        for (let j = -1; j <= 1; j++) {
          cylinder(0xc9772d, j * 0.457 - 0.113, 0.871, s * 0.178, 0.179, 0.083);
          cylinder(0xe6a64d, j * 0.457 - 0.113, 0.922, s * 0.178, 0.155, 0.036);
          if (j === 0) box(ink, -0.126, 0.946, s * 0.178, 0.115, 0.021, 0.314);
        }
      box(bamboo, 0.69, 0.873, 0.03, 0.069, 0.069, 0.612, -0.124);
      box(brown, 0.723, 0.882, -0.223, 0.195, 0.091, 0.17, -0.124);
      break;
    case 'chiba':
      for (const s of sides) {
        cylinder(0xad592b, s * 0.438, 0.717, 0, 0.359, 0.224, 0.412);
        cylinder(bamboo, s * 0.438, 0.821, 0, 0.424, 0.069);
        for (let i = -1; i <= 1; i++)
          for (let j = -1; j <= 1; j++) {
            const x = s * 0.438 + i * 0.197,
              y = 0.886 + 0.082 * (1 - Math.abs(i)),
              z = j * 0.199;
            for (const k of sides)
              oval(
                (i + j) % 2 === 0 ? 0xe9af5d : 0xffd386,
                x + 0.045 * k,
                y,
                z + 0.021 * k,
                0.14,
                0.117,
                0.118,
              );
          }
      }
      break;
    case 'kanagawa':
      for (let j = -1; j <= 1; j++) {
        const x = j * 0.577;
        box(bamboo, x, 0.646, 0, 0.534, 0.092, 0.787);
        for (let i = -2; i <= 2; i++) {
          const z = i * 0.131;
          oval(j === 0 ? 0xffeccb : 0xed7990, x, 0.716, z, 0.492, 0.411, 0.113);
          oval(cream, x, 0.716, z + 0.026, 0.391, 0.311, 0.114);
        }
      }
      break;
    case 'toyama':
      for (const s of sides) {
        cylinder(0xb97638, 0.441 * s, 0.732, 0, 0.412, 0.26);
        cylinder(leaf, 0.441 * s, 0.865, 0, 0.396, 0.036);
        cylinder(cream, 0.441 * s, 0.911, 0, 0.35, 0.091);
        cylinder(0xf18668, 0.441 * s, 0.98, 0, 0.352, 0.062);
        for (let i = 0; i < 4; i++)
          box(0xffc5a4, 0.441 * s, 1.013, 0, 0.025, 0.017, 0.694, (i * Math.PI) / 4);
      }
      break;
    case 'ishikawa':
      box(ink, 0, 0.632, 0, 1.808, 0.064, 0.792);
      for (const s of sides) {
        box(cream, 0.442 * s, 0.73, 0, 0.727, 0.138, 0.709);
        box(0xffcb2c, 0.442 * s, 0.809, 0, 0.622, 0.022, 0.622);
        for (const i of sides)
          box(0xffed6c, 0.442 * s + 0.081 * i, 0.827, 0, i === 1 ? 0.09 : 0.033, 0.018, 0.63, -0.38);
      }
      break;
    case 'aichi':
      box(0x283854, 0, 0.654, 0, 1.815, 0.107, 0.813);
      for (let i = -2; i <= 2; i++) {
        const x = i * 0.326;
        oval(0xbf6926, x, 0.797, -0.088, 0.244, 0.19, 0.512, 0.338);
        oval(0xdf8330, x, 0.804, 0.125, 0.194, 0.174, 0.355, -0.61);
        for (let j = -1; j <= 1; j++)
          oval(cream, x + 0.049 * j, 0.896, -0.091 + 0.062 * j, 0.039, 0.025, 0.071, 0.47);
      }
      break;
    case 'mie':
      grill(a);
      for (let i = -1; i <= 1; i++) {
        const x = i * 0.528;
        oval(0xebb888, x, 0.887, 0.088, 0.488, 0.108, 0.401);
        oval(cream, x, 0.929, 0.093, 0.415, 0.072, 0.371);
        oval(0xf2a449, x, 0.992, 0.08, 0.302, 0.099, 0.244);
        oval(0xcd946d, x, 1.053, -0.184, 0.475, 0.422, 0.092, 0, 0, -0.413);
        oval(cream, x, 1.069, -0.146, 0.418, 0.354, 0.079, 0, 0, -0.413);
      }
      break;
    case 'shiga':
      box(0x76361b, -0.392, 0.673, 0, 0.944, 0.145, 0.641);
      box(ink, -0.392, 0.746, 0, 0.843, 0.039, 0.547);
      for (let i = -3; i <= 3; i++) {
        box(bamboo, -0.392 + 0.11 * i, 0.786, 0, 0.025, 0.045, 0.501);
        for (let j = -1; j <= 1; j++)
          oval(gold, -0.392 + 0.11 * i, 0.817, j * 0.117 + 0.043 * (i % 2), 0.098, 0.069, 0.088);
      }
      box(0x404568, 0.498, 0.649, 0, 0.662, 0.098, 0.744);
      box(cream, 0.498, 0.712, 0, 0.619, 0.06, 0.696);
      for (let i = -2; i <= 2; i++) box(brown, 0.494, 0.749, 0.105 * i, 0.45, 0.018, 0.023);
      break;
    case 'hyogo':
      box(0x9a522a, 0, 0.636, 0, 1.825, 0.069, 0.805);
      for (const s of sides) {
        oval(0xda8431, -0.309, 0.81, 0.175 * s, 1.057, 0.27, 0.316);
        for (let i = -1; i <= 1; i++)
          oval(0xffd186, -0.309 + 0.266 * i, 0.93 - 0.02 * Math.abs(i), 0.175 * s, 0.099, 0.056, 0.208, 0.54);
        for (const t of sides)
          oval(t === 1 ? 0xd47b2b : 0xf4ae53, 0.497 + t * 0.171, 0.807, s * 0.166, 0.328, 0.272, 0.33);
      }
      break;
  }
}
