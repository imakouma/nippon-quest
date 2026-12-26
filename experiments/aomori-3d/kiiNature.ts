import { CylinderGeometry, DodecahedronGeometry } from 'three';
import { Model, ivory, sides } from './model';

const crag = new DodecahedronGeometry(0.5);
const cedar = new CylinderGeometry(0.02, 0.5, 1, 8);
const lava = new CylinderGeometry(0.285, 0.5, 1, 6);
const water = 0x267e92,
  foam = 0xd6f5f0;
function evergreen(m: Model, x: number, y: number, z: number, h: number) {
  m.post(0x6d4832, x, y + h * 0.415, z, 0.111, h * 0.83);
  for (let j = 0; j < 3; j++) {
    const d = h * (0.465 - j * 0.074);
    m.part(cedar, [0x14583a, 0x23734a, 0x439245][j]!, x, y + h * (0.444 + 0.173 * j), z, d, h * 0.52, d);
  }
}
export function wakakusa() {
  const m = new Model();
  for (let i = 0; i < 3; i++) {
    m.oval(
      [0x568832, 0x76a534, 0x9fba4d][i]!,
      i * 0.274,
      i * 0.458 - 0.072,
      -0.15 - i * 0.478,
      5.08 - 0.918 * i,
      1.224,
      3.511 - 0.822 * i,
    );
  }
  for (const side of sides) evergreen(m, side * 1.755, 0.18, -0.269, 1.164);
  const deer = new Model();
  deer.name = 'deer';
  const fur = 0xb9652e,
    muzzle = 0xffdeac;
  deer.oval(fur, 0, 0.764, 0, 1.331, 0.701, 0.539);
  deer.oval(muzzle, -0.489, 0.795, 0, 0.453, 0.51, 0.549);
  deer.beam(fur, [0.437, 0.742, 0], [0.731, 1.507, 0.076], 0.333, 0.353);
  deer.oval(fur, 0.764, 1.547, 0.116, 0.623, 0.55, 0.562);
  deer.oval(muzzle, 0.985, 1.451, 0.251, 0.346, 0.315, 0.418);
  deer.oval(0x372621, 1.158, 1.502, 0.342, 0.141, 0.112, 0.144);
  for (const s of sides) {
    for (const t of sides) {
      deer.beam(fur, [s * 0.416, 0.691, t * 0.165], [s * 0.497, 0.073, t * 0.197], 0.107);
      deer.box(0x49382f, s * 0.497, 0.06, t * 0.197, 0.124, 0.118, 0.118);
    }
    deer.oval(0x302123, 0.872, 1.593, 0.121 + s * 0.261, 0.084, 0.119, 0.065);
    deer.oval(fur, 0.629, 1.781, 0.131 + s * 0.268, 0.311, 0.185, 0.151).rotation.z = -0.56;
    deer.beam(0x704329, [0.671, 1.738, 0.141 + s * 0.125], [0.463, 2.159, 0.141 + s * 0.284], 0.063);
    deer.beam(0x704329, [0.575, 1.948, 0.141 + s * 0.201], [0.732, 2.097, 0.141 + s * 0.258], 0.06);
    for (let i = 0; i < 4; i++)
      deer.oval(ivory, i * 0.164 - 0.275, 0.879 + 0.052 * (i % 2), s * 0.251, 0.083, 0.093, 0.04);
  }
  deer.position.set(-0.34, 0.387, 0.651);
  deer.rotation.y = -0.27;
  m.add(deer);
  return m;
}

export function nachi() {
  const m = new Model();
  m.oval(water, 0, 0.135, 0, 4.71, 0.294, 2.824);
  for (let i = -5; i <= 5; i++) {
    const h = 3.933 - 0.386 * Math.abs(i) + 0.211 * Math.sin(i * 4);
    const z = -0.665 + i * i * 0.036;
    m.part(lava, [0x5a625e, 0x827d6c, 0x756a5d][(i + 5) % 3]!, i * 0.378, h * 0.5, z, 0.991, h, 1.367);
    evergreen(m, i * 0.359, h - 0.13, z - 0.124, 0.81 + 0.29 * Math.sin(i));
    if (Math.abs(i) > 1) evergreen(m, i * 0.363, 0.174, z + 0.504, 1.294 + 0.436 * Math.cos(i));
  }
  // A single narrow cascade fans out at the plunge pool.
  for (let i = -2; i <= 2; i++) {
    const z = -0.146 + 0.039 * Math.cos(i * 2);
    m.beam(
      i % 2 ? 0x8bd6e6 : foam,
      [i * 0.079, 3.831, z - 0.093],
      [i * 0.142, 0.36, z + 0.695],
      0.188,
      0.153,
    ).name = 'waterfall';
    m.oval(foam, i * 0.174, 0.349, 0.616 + 0.17 * Math.sin(i), 0.461, 0.281, 0.442);
    m.oval(0x6ac8ca, i * 0.251, 0.27, 0.876 + 0.163 * Math.cos(i * 3), 0.48, 0.078, 0.219);
  }
  for (const s of sides)
    for (let t = 1; t < 5; t++)
      m.part(
        crag,
        0x817f70,
        s * t * 0.32 + s * 0.388,
        0.282,
        0.73 + 0.271 * Math.sin(t * 3.24),
        0.612,
        0.51 + 0.233 * Math.cos(t),
        0.694,
      );
  return m;
}

export function cedars(avenue: boolean) {
  const m = new Model();
  m.box(0x618347, 0, 0.092, 0, 3.344, 0.184, 2.629);
  if (avenue)
    for (let i = 0; i < 9; i++) {
      m.box(
        i % 2 ? 0x928575 : 0xb1a58e,
        0,
        0.169 + i * 0.071,
        1.176 - i * 0.298,
        1.952,
        0.16 + i * 0.139,
        0.316,
      );
      if (i % 2 === 0)
        for (const s of sides) evergreen(m, s * 1.229, 0.168, 1.176 - i * 0.298, 2.145 + 0.159 * i);
    }
  else {
    for (const s of sides) evergreen(m, s * 0.736, 0.178, s * 0.266, 3.467 + s * 0.294);
    for (let i = -3; i < 3; i++)
      m.beam(
        0xc59951,
        [i * 0.259, 0.867 + 0.033 * i * i, 0.546],
        [(i + 1) * 0.259, 0.867 + 0.033 * (i + 1) ** 2, 0.546],
        0.09,
      );
    for (let i = -1; i <= 1; i++) m.box(ivory, i * 0.33, 0.788, 0.586, 0.096, 0.212, 0.05).rotation.z = 0.181;
  }
  return m;
}

export function megalith(kind: 'ishibutai' | 'gotobiki' | 'split' | 'turtle') {
  const m = new Model();
  m.oval(0x729248, 0, 0.055, 0, 4.172, 0.337, 2.654);
  const basalt = 0x766e61;
  if (kind === 'ishibutai') {
    for (const s of sides) {
      m.part(crag, basalt, s * 0.947, 0.749, 0.251, 1.343, 1.532, 1.917);
      m.part(crag, 0x989181, s * 0.663, 1.589, -0.08, 2.094, 1.348, 2.614).rotation.z = s * 0.117;
    }
    m.part(crag, 0x484b44, 0, 0.642, -0.761, 2.608, 1.592, 1.326);
  } else if (kind === 'gotobiki') {
    m.part(crag, basalt, 0.357, 0.484, 0, 3.795, 1.379, 1.972);
    m.part(crag, 0xa49881, 0.465, 1.621, -0.262, 2.991, 2.384, 2.326).rotation.z = 0.25;
    m.box(0xba2f1e, -1.1, 0.701, 0.765, 1.028, 1.053, 0.74);
    for (const s of sides)
      m.box(0x383437, -1.101 + s * 0.33, 1.368, 0.765, 0.905, 0.128, 1.013).rotation.z = -s * 0.537;
  } else if (kind === 'split') {
    for (const s of sides)
      m.part(
        crag,
        s > 0 ? 0x9b9385 : basalt,
        s * 0.756,
        1.103,
        -s * 0.168,
        1.826,
        2.64 - s * 0.134,
        2.379,
      ).rotation.z = -s * 0.209;
  } else {
    m.part(crag, 0xa59c88, 0, 0.721, -0.213, 3.548, 1.821, 2.176);
    m.oval(0x908972, 0, 0.497, 0.776, 1.699, 0.959, 1.15);
    for (const s of sides) m.oval(0x524c42, s * 0.417, 0.658, 1.252, 0.155, 0.133, 0.093);
    m.oval(0x544d41, 0, 0.414, 1.335, 0.599, 0.051, 0.057);
  }
  return m;
}

export function strait(kind: 'raft' | 'canyon' | 'river' | 'steam') {
  const m = new Model();
  m.oval(water, 0, 0.089, 0, 4.799, 0.171, 2.823);
  for (const s of sides)
    for (let i = 0; i < 6; i++) {
      const x = i * 0.8 - 2,
        z = s * 1.063 + 0.151 * Math.sin(i);
      if (s < 0 || kind !== 'raft') {
        const h = (kind === 'canyon' ? 1.064 : 0.296) * (1.322 + 0.514 * Math.sin(i * 4.5));
        m.part(crag, 0x767868, x, h * 0.429, z, 0.99, h, 0.852);
        if (s < 0 && i % 2 === 0) evergreen(m, x, h * 0.698, z - 0.161, kind === 'canyon' ? 1.14 : 0.769);
      }
      m.oval(0x76babe, x, 0.18, s * 0.479, 0.381, 0.033, 0.092);
      if (kind === 'steam' && i % 2) m.oval(foam, x, 0.3 + i * 0.057, s * 0.382, 0.339, 0.152, 0.194);
    }
  if (kind === 'raft') {
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++)
        m.post(i % 2 ? 0xd39247 : 0xb57031, j * 0.82, 0.246, i * 0.182, 0.174, 0.8).rotation.z = Math.PI / 2;
    for (const s of sides) {
      m.box(0x8b522a, s * 1.683, 0.366, 0, 0.096, 0.127, 1.089);
      m.post(0xd8572f, s * 1.249, 0.554, 0, 0.221, 0.48);
      m.oval(0xfadc95, s * 1.249, 0.846, 0, 0.258, 0.253, 0.241);
      m.beam(0x694127, [s * 1.196, 0.861, 0.067], [s * 1.84, 0.154, 0.628], 0.068);
    }
  }
  return m;
}

export function coastRocks(kind: 'pillars' | 'shelf' | 'white' | 'sandstone') {
  const m = new Model();
  m.oval(0x298fa7, 0, 0.074, 0, 4.891, 0.187, 2.7);
  const stone = kind === 'sandstone' ? 0xc9ac79 : kind === 'white' ? 0xe3ded3 : 0x8b7862;
  for (let i = -5; i <= 5; i++) {
    const h = 1.271 + 0.624 * Math.sin(i * 2.573);
    const z = 0.242 * Math.sin(1.74 * i);
    if (kind === 'shelf' || kind === 'sandstone') {
      for (let j = 0; j < 3; j++)
        m.box(
          j === 1 ? 0xb19878 : stone,
          i * 0.379,
          0.151 + j * (kind === 'sandstone' ? 0.151 : 0.436),
          z + j * 0.13 - 0.241,
          0.393,
          kind === 'sandstone' ? 0.163 : 0.477,
          1.882 - 0.156 * j,
        );
    } else {
      m.part(lava, stone, i * 0.383, h * 0.5, z, 0.64, h, kind === 'pillars' ? 0.526 : 1.094);
      m.part(crag, kind === 'white' ? 0xf5f3dd : 0x796e62, i * 0.383, h * 0.974, z, 0.45, h * 0.263, 0.438);
    }
    m.oval(foam, i * 0.368, 0.183, z + 0.672, 0.42, 0.039, 0.121);
  }
  return m;
}

export function banryutei() {
  const m = new Model();
  m.box(0xc7bfa9, 0, 0.126, 0, 5.423, 0.252, 2.938);
  for (let i = -8; i <= 8; i++) m.box(0xe7e1d0, 0, 0.251, i * 0.164, 5.377, 0.021, 0.056);
  for (let i = 0; i < 11; i++) {
    const x = 0.419 * (i - 5),
      z = 0.651 * Math.sin(i * 1.022),
      h = 0.276 + 0.557 * Math.cos(i * 0.847) ** 2;
    m.oval(0x6e8f44, x, 0.278, z, 0.765, 0.064, 0.657);
    m.part(crag, i % 2 ? 0x706a5f : 0x96917f, x, 0.212 + h * 0.44, z, 0.469, h, 0.479).rotation.z =
      Math.sin(i) * 0.288;
  }
  m.box(0xcdaa76, 0, 0.634, -1.361, 5.441, 0.871, 0.146);
  for (let i = -3; i <= 3; i++) m.box(0x714a31, 0.838 * i, 0.651, -1.267, 0.088, 0.924, 0.104);
  m.box(0x56534d, 0, 1.094, -1.363, 5.595, 0.153, 0.444);
  return m;
}
