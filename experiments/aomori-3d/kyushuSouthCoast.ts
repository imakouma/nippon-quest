import { CylinderGeometry, DodecahedronGeometry } from 'three';
import { roof } from './keijiTemples';
import { Model, ivory, sides, slate } from './model';

const column = new CylinderGeometry(0.478, 0.5, 1, 6);
const rock = new DodecahedronGeometry(0.5);
const water = 0x299eaa,
  surf = 0xa0e1d2,
  wood = 0x774127,
  red = 0xc83d1c;
function palm(m: Model, x: number, z: number, h: number) {
  m.beam(wood, [x - 0.15, 0.23, z], [x, h, z], 0.127);
  for (let j = 0; j < 7; j++) {
    const a = (j * Math.PI * 2) / 7;
    const c = Math.cos(a),
      s = Math.sin(a);
    const leaf = m.oval(
      j % 2 ? 0x317744 : 0x528d34,
      x + 0.354 * c,
      h + 0.04,
      z + 0.354 * s,
      0.866,
      0.149,
      0.265,
    );
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = -a;
    leaf.rotation.z = -0.263 + (j % 2) * 0.51;
  }
  for (const s of sides) m.oval(0xac6628, x + 0.084 * s, h - 0.09, z + 0.079, 0.172, 0.207, 0.177);
}
export function aoshima(kind: 'washboard' | 'gate' | 'palms') {
  const m = new Model();
  m.oval(water, 0, 0.07, 0, 5.162, 0.156, 3.264);
  const beach = kind === 'palms';
  if (!beach) {
    const strata = new Model();
    strata.name = 'washboard';
    for (let i = -7; i <= 7; i++) {
      const z = i * 0.165;
      const w = 3.163 - 0.096 * Math.abs(i) + 0.175 * Math.cos(i * 7);
      const layer = strata.box(i % 3 ? 0x96816a : 0xbca17a, -0.583, 0.163, z, w, 0.132, 0.168);
      layer.rotation.x = 0.658;
      strata.box(surf, -0.572 + w * 0.417, 0.213, z + 0.073, 0.44, 0.022, 0.105);
    }
    strata.rotation.y = -0.29;
    m.add(strata);
  }
  m.oval(0xf3d099, beach ? 0 : 1.019, 0.197, -0.07, beach ? 4.465 : 2.745, 0.385, 2.463);
  m.oval(0x75a93d, beach ? 0 : 1.152, 0.354, -0.287, beach ? 4.113 : 2.36, 0.309, 1.822);
  if (kind === 'gate') {
    for (const s of sides) {
      m.post(red, 0.667 * s, 1.184, 0.337, 0.167, 1.932);
      m.beam(slate, [0, 2.297, 0.336], [1.544 * s, 2.424, 0.336], 0.147, 0.325);
    }
    m.box(red, 0, 2.136, 0.336, 2.777, 0.211, 0.273);
    m.box(red, 0, 1.737, 0.336, 2.192, 0.129, 0.188);
    m.box(0xe6b942, 0, 1.906, 0.464, 0.162, 0.335, 0.054);
  }
  for (let i = 0; i < (beach ? 4 : 2); i++)
    palm(
      m,
      beach ? i * 0.879 - 1.274 : 0.74 + 0.79 * i,
      -0.396 + (i % 2) * 0.361,
      beach ? 2.04 + 0.454 * Math.cos(4 * i) : 0.998 + i * 0.382,
    );
  return m;
}

function boat(m: Model, x: number, z: number) {
  m.oval(0xb7e7dc, x, 0.151, z, 0.926, 0.077, 0.437);
  m.oval(0xf4c265, x, 0.252, z, 0.889, 0.26, 0.382);
  m.oval(0x705337, x, 0.331, z, 0.725, 0.143, 0.291);
  for (const s of sides) m.box(ivory, x + s * 0.141, 0.387, z, 0.111, 0.035, 0.322);
  m.beam(wood, [x - 0.2, 0.198, z + 0.38], [x + 0.062, 0.42, z - 0.224], 0.036);
}

// Hexagonal joints bow toward the water and split into fans near the cliff top.
export function takachiho(kind: 'gorge' | 'fall' | 'boat' | 'bridges') {
  const m = new Model();
  if (kind === 'bridges') {
    for (const z of [-2, 0, 2]) {
      const top = 0.75 - z * 0.065;
      m.box(0xb0ada0, 0, top - 0.06, z, 3, 0.12, 0.92);
      m.bridgeEnds(1.5, top, 0.92, z);
      for (const side of [-1, 1]) {
        m.box(0x54453d, 0, top + 0.15, z + side * 0.43, 3, 0.06, 0.06);
        for (let j = -3; j <= 3; j++) m.post(0x746453, j * 0.46, top + 0.075, z + side * 0.43, 0.065, 0.17);
        for (let j = 0; j < 10; j++) {
          const point = (i: number): [number, number, number] => [
            1.35 * Math.cos((i * Math.PI) / 10),
            0.04 + (top - 0.18) * Math.sin((i * Math.PI) / 10),
            z + side * 0.32,
          ];
          m.beam(z === 0 ? 0xc94429 : 0xaba69b, point(j), point(j + 1), 0.11, 0.14);
        }
      }
    }
    return m;
  }
  const fall = kind === 'fall',
    boating = kind === 'boat';
  m.box(0x18737b, 0, 0.071, 0, 4.337, 0.15, 2.742);
  for (const s of sides)
    for (let i = 0; i < 7; i++) {
      const z = -1.152 + i * 0.371;
      const x = s * (1.069 + (boating ? 0.423 : 0)) + 0.252 * Math.sin(2.517 * z);
      const height = (boating ? 0.92 : 2.51) + 0.308 * Math.sin(3.88 * i + s) - 0.129 * i;
      for (let j = 0; j < 3; j++) {
        const xx = x + s * j * 0.369;
        const h = height + 0.174 * j;
        const tint = [0x6f655d, 0x526264, 0x4e504e, 0x897d69][(i + j) % 4]!;
        m.part(column, tint, xx, h * 0.278, z, 0.529, h * 0.56, 0.521).rotation.z = -0.147 * s;
        m.part(column, tint, xx, h * 0.756, z, 0.529, h * 0.547, 0.521).rotation.z = 0.136 * s;
      }
      m.part(rock, i % 2 ? 0x267145 : 0x66a646, x + s * 0.525, height + 0.297, z, 1.107, 0.624, 0.788);
    }
  if (fall || kind === 'gorge') {
    const h = fall ? 2.635 : 2.108;
    const x = 0.655,
      z = -0.268;
    m.box(0x4c988d, 1.499, h - 0.058, z, 1.764, 0.116, 0.392);
    for (let j = -2; j <= 2; j++)
      m.beam(
        j % 2 ? 0xb9f3f2 : 0x8ad4ea,
        [x, h, z + 0.072 * j],
        [x - 0.362, 0.16, z + 0.086 * j],
        0.127,
        0.093,
      ).name = 'manai';
    for (let j = 0; j < 6; j++)
      m.oval(
        j % 2 ? ivory : surf,
        0.296 + 0.194 * Math.sin(j * 2),
        0.189,
        z + 0.294 * Math.cos(j * 3),
        0.325,
        0.213,
        0.384,
      );
  }
  {
    boat(m, -0.087, 0.692);
    if (boating) {
      boat(m, 0.434, -0.186);
      boat(m, -0.458, -0.961);
    }
  }
  return m;
}

export function udo(shrine: boolean) {
  const m = new Model();
  m.oval(water, 0, 0.091, 0, 5.202, 0.164, 3.018);
  m.part(rock, 0x967358, -0.153, 0.279, 0, 4.656, 0.703, 2.684);
  m.part(rock, 0x584533, -0.145, 1.323, -0.844, 4.866, 3.346, 1.434);
  for (const s of sides)
    for (let j = 0; j < 4; j++) {
      const y = j * 0.74 + 0.638;
      m.part(rock, j % 2 ? 0xa38262 : 0x78543f, s * (1.857 - 0.112 * j), y, -0.171, 1.338, 1.453, 1.597);
    }
  m.part(rock, 0xab8a67, -0.161, 2.952, -0.136, 4.519, 1.015, 2.326);
  m.oval(0x578342, -0.14, 3.232, -0.092, 3.982, 0.619, 1.756);
  if (shrine) {
    const hall = new Model();
    hall.name = 'cave-shrine';
    hall.box(red, 0, 1.186, 0.391, 2.225, 1.129, 0.894);
    for (let j = -2; j <= 2; j++) hall.box(0xffe5a6, j * 0.392, 1.224, 0.858, 0.307, 0.759, 0.092);
    for (let j = -3; j <= 3; j++) hall.post(red, j * 0.333, 1.192, 0.986, 0.118, 1.211);
    hall.box(0xffbb3a, 0, 1.653, 0.998, 2.337, 0.118, 0.166);
    roof(hall, 0, 1.788, 0.498, 2.842, 1.692, 0.537, 0x453e3d);
    m.add(hall);
  }
  for (const s of sides) {
    for (let i = 0; i < 5; i++) m.post(red, s * (0.433 + 0.289 * i), 0.762, 1.09, 0.065, 0.488);
    m.box(red, s * 1.008, 0.943, 1.09, 1.308, 0.058, 0.067);
  }
  return m;
}

export function misaki() {
  const m = new Model();
  m.oval(0x4098ae, 0, 0.086, 0, 4.895, 0.168, 2.768);
  m.oval(0x7da947, -0.268, 0.263, 0.134, 4.464, 0.498, 2.311);
  for (const s of sides) {
    const pony = new Model();
    pony.name = 'horse';
    const chestnut = s < 0 ? 0x965839 : 0x603a25;
    for (const x of sides)
      for (const z of sides) {
        pony.beam(chestnut, [0.422 * x, 0.894, z * 0.194], [0.47 * x + 0.112 * z, 0.183, z * 0.214], 0.124);
        pony.box(0x301f17, 0.47 * x + 0.112 * z, 0.089, z * 0.214, 0.154, 0.189, 0.143);
      }
    pony.oval(chestnut, 0, 1, 0, 1.473, 0.699, 0.626);
    pony.beam(chestnut, [0.398, 0.984, 0], [0.723, 1.59, 0], 0.417, 0.391);
    pony.beam(0x39241e, [0.192, 1.197, 0], [0.573, 1.774, 0], 0.19, 0.227);
    pony.oval(chestnut, 0.897, 1.6, 0, 0.742, 0.381, 0.388).rotation.z = -0.334;
    pony.oval(0x412b21, 1.176, 1.488, 0, 0.276, 0.237, 0.291);
    for (const z of sides) {
      pony.oval(chestnut, 0.686, 1.823, z * 0.126, 0.106, 0.28, 0.119);
      pony.oval(0x181618, 0.884, 1.617, z * 0.184, 0.061, 0.067, 0.05);
    }
    pony.beam(0x33211d, [-0.586, 1.103, 0], [-0.953, 0.412, 0], 0.148);
    pony.position.set(-0.263 + s * 0.93, 0.467, s * 0.322);
    pony.scale.setScalar(s < 0 ? 0.939 : 0.667);
    if (s > 0) pony.rotation.y = Math.PI - 0.42;
    m.add(pony);
  }
  return m;
}
