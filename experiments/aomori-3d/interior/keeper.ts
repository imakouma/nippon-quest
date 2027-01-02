import { merchantCap, elderMerchant } from './vendors';
import type { TownId } from './towns';
import { textiles } from './regionalArt';
import type { RoomArt } from './art';
import type { Service } from './plan';

const ink = 0x33202c;
const ivory = 0xffebca;
const gold = 0xffc85a;
const crimson = 0xc83938;
const navy = 0x293755;
const sides = [-1, 1];

// Hair, sleeves, apron or waistcoat, and accent follow the town sprite sheets
// picked by townNpcSpriteId. The apple seller has silver hair under her kerchief.
export type Costume = Service | 'guide' | 'elder' | 'traveller' | 'baker' | 'student';
const costumes: Record<Costume, [number, number, number, number]> = {
  guide: [0x34263c, ivory, 0xb9702c, 0xffdfb8],
  elder: [0xafa1b8, 0x778061, 0x4c473e, ivory],
  traveller: [0x552732, 0xd06427, 0xaa4023, 0xe7b577],
  baker: [0x6f3936, 0xf9dcb7, 0xd38a46, 0xffdebb],
  student: [0x382431, 0x285348, 0x254337, ivory],
  shop: [0x8e8391, ivory, navy, crimson],
  inn: [0x6a5067, 0x78314c, 0xefbe92, ivory],
  smith: [0x3c2531, 0xe7ae78, 0x7a4029, crimson],
  dex: [0x512b42, 0x898053, 0x793858, ivory],
  arena: [0x432a24, navy, navy, gold],
  barber: [0x54344c, ivory, 0xb97489, 0xffdfb3],
  'review-exchange': [0x533332, 0x8c2637, 0x8c2637, gold],
};

function glasses(a: RoomArt) {
  a.box(ink, 0, 1.152, 0.381, 0.094, 0.022, 0.026);
  for (const s of sides) {
    for (let i = 0; i < 10; i++) {
      const t = (i * Math.PI) / 5;
      a.box(
        ink,
        s * 0.153 + 0.112 * Math.cos(t),
        1.14 + 0.098 * Math.sin(t),
        0.38,
        0.024,
        0.078,
        0.025,
        0,
        t,
      );
    }
    a.box(ink, s * 0.324, 1.154, 0.288, 0.024, 0.024, 0.226, -s * 0.566);
  }
}

function uniformCap(a: RoomArt, captain: boolean) {
  const wool = captain ? navy : 0x992d3e;
  a.cylinder(ink, 0, 1.405, 0, 0.394, 0.116);
  a.cylinder(wool, 0, 1.505, 0, 0.401, 0.141, 0.459);
  a.oval(wool, 0, 1.569, 0, 0.917, 0.158, 0.917);
  a.oval(ink, 0, 1.375, 0.292, 0.649, 0.059, 0.337);
  a.cylinder(gold, 0, 1.42, 0, 0.402, 0.031);
  a.oval(gold, 0, 1.493, 0.415, 0.181, 0.158, 0.086);
  if (!captain) {
    a.box(ivory, 0, 1.495, 0.46, 0.119, 0.079, 0.012);
    return;
  }
  for (const s of sides) {
    a.oval(ivory, s * 0.059, 1.67, -0.018, 0.089, 0.205, 0.087, 0, -s * 0.65);
    a.oval(gold, s * 0.113, 1.506, 0.401, 0.151, 0.057, 0.044, s * 0.31, s * 0.386);
  }
}

type Joint = (name: string, parent: string, x: number, y: number, z: number) => RoomArt;

export function shopkeeper(surface: RoomArt | Joint, role: Costume, town: TownId = 'aomori') {
  // Use exactly the same design for static bounds checks and the animated cast.
  const part = typeof surface === 'function' ? surface : () => surface;
  const [baseHair, coat, baseApron, baseAccent] = costumes[role];
  const local = town !== 'aomori' && role === 'shop';
  const vendor = local && merchantCap(town);
  const hair = local && !elderMerchant(town) ? 0x492b29 : baseHair;
  const apron = local ? textiles[town] : baseApron;
  const accent = local ? (vendor ? navy : town === 'yamagata' ? 0xe77490 : ivory) : baseAccent;
  const skin = role === 'smith' || role === 'arena' ? 0xe69961 : 0xffce98;
  const uniform = role === 'arena' || role === 'review-exchange';
  const torso = part('torso', 'root', 0, 0.33, 0);
  for (const s of sides) {
    const side = s > 0 ? 'left' : 'right';
    const hip = part(side + 'Hip', 'root', s * 0.122, 0.33, 0);
    const knee = part(side + 'Knee', side + 'Hip', s * 0.122, 0.24, 0);
    const ankle = part(side + 'Ankle', side + 'Knee', s * 0.122, 0.15, 0);
    hip.box(ink, s * 0.122, 0.29, 0, 0.177, 0.11, 0.217);
    knee.box(ink, s * 0.122, 0.196, 0, 0.177, 0.094, 0.217);
    ankle.box(0x503132, s * 0.122, 0.101, 0.042, 0.189, 0.202, 0.29);
    const shoulder = part(side + 'Shoulder', 'torso', s * 0.25, 0.744, 0);
    const elbow = part(side + 'Elbow', side + 'Shoulder', s * 0.301, 0.567, 0.024);
    const wrist = part(side + 'Wrist', side + 'Elbow', s * 0.316, 0.529, 0.124);
    shoulder.oval(coat, s * 0.279, 0.629, 0, 0.231, 0.353, 0.287, 0, s * 0.27);
    elbow.oval(accent, s * 0.316, 0.541, 0.108, 0.191, 0.101, 0.198);
    wrist.oval(skin, s * 0.316, 0.495, 0.166, 0.183, 0.194, 0.176);
  }
  torso.cylinder(coat, 0, 0.535, 0, 0.298, 0.549, 0.224);
  torso.cylinder(apron, 0, 0.382, 0, 0.324, 0.245, 0.285);
  torso.cylinder(accent, 0, 0.31, 0, 0.322, 0.035);
  torso.box(apron, 0, 0.608, 0.216, 0.36, 0.292, 0.103);
  for (const s of sides) {
    torso.box(uniform ? gold : apron, s * 0.135, 0.732, 0.202, 0.07, 0.214, 0.099, 0, -s * 0.36);
    torso.oval(gold, s * 0.111, 0.672, 0.274, 0.048, 0.048, 0.026);
  }
  torso.oval(accent, 0, 0.797, 0.089, 0.539, 0.161, 0.445);

  const a = part('head', 'torso', 0, 0.866, 0);
  const eyes = part('eyes', 'head', 0, 1.155, 0);
  // The face tilts up toward the room camera. Keep the fringe clear of the eyes.
  a.oval(hair, 0, 1.19, -0.055, 0.846, 0.821, 0.768);
  a.oval(skin, 0, 1.128, 0.067, 0.771, 0.702, 0.631);
  for (const s of sides) {
    a.oval(skin, s * 0.36, 1.095, 0.081, 0.15, 0.186, 0.144);
    a.oval(hair, s * 0.336, 1.246, 0.155, 0.134, 0.353, 0.211, 0, s * 0.217);
    a.oval(hair, s * 0.18, 1.403, 0.208, 0.424, 0.201, 0.228, 0, -s * 0.54);
    eyes.oval(ink, s * 0.153, 1.155, 0.353, 0.081, 0.138, 0.048);
    eyes.oval(0xfffcf3, s * 0.153 - 0.013, 1.185, 0.374, 0.029, 0.033, 0.014);
    a.oval(0xf48977, s * 0.237, 1.074, 0.31, 0.094, 0.052, 0.034, s * 0.62);
    a.oval(0x873f37, s * 0.025, 1.017, 0.367, 0.062, 0.022, 0.022, 0, s * 0.34);
    if (role === 'smith' || role === 'arena' || vendor) {
      a.oval(hair, s * 0.079, 1.052, 0.375, 0.185, 0.08, 0.072, s * 0.26, s * 0.083);
    }
  }
  if ((role === 'shop' && (!local || elderMerchant(town))) || role === 'dex' || role === 'student')
    glasses(a);
  if (uniform) return uniformCap(a, role === 'arena');
  if (role === 'traveller') {
    a.cylinder(accent, 0, 1.45, 0, 0.479, 0.056);
    a.cylinder(accent, 0, 1.55, 0, 0.374, 0.19, 0.325);
    a.cylinder(0x83503a, 0, 1.51, 0, 0.377, 0.068, 0.366);
    a.box(gold, 0.13, 1.51, 0.353, 0.082, 0.067, 0.026);
  } else if (role === 'guide') {
    a.cylinder(ivory, 0, 1.455, -0.018, 0.39, 0.068, 0.364);
    for (const s of sides) a.oval(ivory, 0.245 + 0.072 * s, 1.54, 0.228, 0.135, 0.222, 0.124, 0, -s * 0.67);
  } else if (role === 'baker') {
    a.oval(accent, 0, 1.45, -0.093, 0.878, 0.475, 0.78);
    for (const s of sides)
      for (let i = 0; i < 3; i++) a.oval(hair, s * 0.322, 0.993 - i * 0.107, 0.102, 0.147, 0.146, 0.139);
  } else if (role === 'student') {
    a.oval(hair, 0.016, 1.59, -0.05, 0.098, 0.178, 0.11, 0, 0.7);
  } else if (role === 'elder') {
    for (const s of sides) a.oval(hair, s * 0.319, 1.17, -0.133, 0.283, 0.429, 0.399);
  } else if (role === 'smith') {
    for (let i = -2; i <= 2; i++)
      a.oval(hair, i * 0.129, 1.514 - Math.abs(i) * 0.053, -0.053, 0.221, 0.383, 0.303, 0, -0.52);
    a.cylinder(crimson, 0, 1.403, 0, 0.416, 0.131, 0.401);
    a.oval(crimson, 0.353, 1.307, -0.199, 0.143, 0.379, 0.1, 0, 0.445);
  } else if (vendor) {
    a.cylinder(accent, 0, 1.42, 0, 0.414, 0.14, 0.394);
    a.oval(accent, 0, 1.516, -0.026, 0.814, 0.248, 0.826);
    a.oval(ivory, 0, 1.394, 0.34, 0.596, 0.065, 0.284);
  } else if (role === 'shop' || role === 'barber') {
    a.oval(accent, 0, 1.407, -0.046, 0.886, 0.462, 0.8, 0, 0, -0.24);
    a.oval(hair, 0, 1.184, -0.331, 0.483, 0.33, 0.264);
    for (const s of sides) a.oval(accent, s * 0.355, 1.115, -0.131, 0.223, 0.127, 0.165, 0, s * 0.537);
  } else {
    a.oval(hair, 0, 1.54, -0.254, 0.363, 0.33, 0.375);
    a.cylinder(accent, 0, 1.55, -0.191, 0.146, 0.068);
    if (role === 'dex')
      for (const s of sides) a.oval(ivory, -0.166 + s * 0.077, 1.56, 0.03, 0.198, 0.107, 0.1, 0, s * 0.373);
  }
}
