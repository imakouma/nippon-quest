import { CylinderGeometry, DodecahedronGeometry } from 'three';
import { Model, glass, ivory, sides, silver, slate } from './model';

const cyan = 0x609eb2,
  enamel = 0xe1e8e4,
  steel = 0x64788b;
const vault = new CylinderGeometry(0.5, 0.5, 1, 20).rotateZ(Math.PI / 2);
const flared = new CylinderGeometry(0.5, 0.39, 1, 24);
const boulder = new DodecahedronGeometry(0.5);

function entrance(m: Model, x: number, z: number, w: number) {
  for (const side of sides) {
    m.box(glass, x + side * w * 0.22, 0.48, z, w * 0.42, 0.76, 0.085);
    m.box(silver, x + side * w * 0.39, 0.48, z + 0.23, 0.046, 0.85, 0.046);
  }
  m.box(enamel, x, 0.93, z + 0.13, w, 0.1, 0.49);
}

// The low halls have repeating red barrel vaults and a glazed concourse along the bay.
export function messe() {
  const m = new Model();
  m.box(0x939390, 0, 0.08, 0, 5.45, 0.16, 2.86);
  m.box(steel, 0, 0.81, -0.16, 5.13, 1.33, 2.03);
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.73;
    m.part(vault, 0xb4513c, x, 1.44, -0.16, 1.7, 0.82, 2.43);
    for (const side of sides) {
      m.part(vault, 0xd87a58, x + side * 0.813, 1.44, -0.16, 0.04, 0.854, 2.45);
      m.box(0xd7d7c9, x + side * 0.82, 0.8, -0.16, 0.106, 1.31, 2.16);
    }
    m.box(glass, x, 0.95, -1.191, 1.4, 0.68, 0.071);
  }
  m.box(glass, 0, 0.586, 1.096, 5.15, 0.88, 0.48);
  for (let i = -10; i <= 10; i++) {
    m.box(i % 3 === 0 ? 0x6699a7 : 0x80b3bd, i * 0.24, 0.72, 1.349, 0.218, 0.59, 0.033);
    m.box(enamel, i * 0.24, 1.19, 1.03, 0.038, 0.04, 0.91).rotation.x = 0.448;
  }
  m.box(0x428593, 0, 1.15, 1.036, 5.3, 0.091, 0.892).rotation.x = 0.448;
  m.box(0xd7e0de, 0, 0.99, 1.463, 5.34, 0.1, 0.09);
  entrance(m, 0, 1.42, 1.52);
  return m;
}

// Open stands leave the green infield and clay diamond visible from above.
export function marineStadium() {
  const m = new Model();
  m.post(0x83898c, 0, 0.09, 0, 4.28, 0.18);
  m.post(0x5ba53b, 0, 0.19, 0, 3.47, 0.09);
  m.box(0xe6b275, 0, 0.252, 0.38, 1.035, 0.035, 1.035).rotation.y = Math.PI / 4;
  m.box(0x7cbb52, 0, 0.278, 0.38, 0.797, 0.031, 0.797).rotation.y = Math.PI / 4;
  m.post(0xc89459, 0, 0.307, 0.38, 0.245, 0.039);
  const count = 28;
  for (let i = 0; i < count; i++) {
    const a = (i * 2 * Math.PI) / count,
      x = Math.sin(a),
      z = Math.cos(a);
    for (let j = 0; j < 3; j++) {
      const r = 1.54 + j * 0.213;
      m.box([0x608fb8, 0x3f74a5, 0x365983][j]!, x * r, 0.252 + j * 0.2, z * r, 0.48, 0.36, 0.256).rotation.y =
        a;
    }
    m.box(ivory, x * 2.11, 0.58, z * 2.11, 0.49, 0.86, 0.165).rotation.y = a;
    if (i % 2 === 0) m.box(0x45607a, x * 2.201, 0.59, z * 2.201, 0.31, 0.332, 0.04).rotation.y = a;
    if (z > -0.4) m.box(silver, x * 2.018, 1.031, z * 2.018, 0.491, 0.064, 0.449).rotation.y = a;
  }
  for (const s of sides)
    for (const t of sides) {
      m.post(steel, 1.53 * s, 1.04, 1.33 * t, 0.073, 1.76);
      m.box(enamel, 1.53 * s, 1.849, 1.33 * t, 0.522, 0.321, 0.113).rotation.y = s * t * 0.57;
    }
  m.box(slate, 0, 1.277, -1.97, 1.49, 0.77, 0.145);
  m.box(0x90d5cf, 0, 1.28, -1.89, 1.23, 0.45, 0.03);
  return m;
}

export function portTower() {
  const m = new Model();
  m.box(0xb8bab6, 0, 0.132, 0, 2.75, 0.264, 1.94);
  // Narrow diamond-shaped reflective shaft with a two-storey observation deck.
  m.box(0x31788f, 0, 2.55, 0, 1.36, 4.74, 1.36).rotation.y = Math.PI / 4;
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.5) * Math.PI) / 2,
      x = Math.sin(a),
      z = Math.cos(a);
    m.box(i % 2 === 0 ? 0x69bdd1 : 0x3b8dad, x * 0.688, 2.05, z * 0.688, 1.25, 3.32, 0.036).rotation.y = a;
    m.box(0xb1e6e2, x * 0.694 + z * 0.314, 2.05, z * 0.694 - x * 0.314, 0.148, 3.32, 0.05).rotation.y = a;
  }
  for (let i = 0; i < 3; i++)
    m.box(i === 1 ? glass : enamel, 0, 3.86 + i * 0.362, 0, 1.471, i === 1 ? 0.68 : 0.095, 1.471).rotation.y =
      Math.PI / 4;
  m.box(cyan, 0, 4.22, 0, 1.505, 0.083, 1.505).rotation.y = Math.PI / 4;
  m.post(slate, 0, 5.093, 0, 0.052, 0.418);
  entrance(m, 0, 1.03, 1.51);
  return m;
}

export function scienceHall() {
  const m = new Model();
  m.box(0x91999d, 0, 0.1, 0, 3.61, 0.2, 2.18);
  m.box(0xd2d5ca, 0, 2.38, -0.31, 3.34, 4.46, 1.37);
  for (const s of sides) {
    for (let j = 0; j < 9; j++) {
      const y = 0.477 + j * 0.48;
      m.box(glass, 0, y, -0.31 + s * 0.696, 3.184, 0.306, 0.052);
      m.box(cyan, 0, y + 0.058, -0.31 + s * 0.73, 3.154, 0.119, 0.03);
      m.box(glass, s * 1.68, y, -0.291, 0.05, 0.312, 0.98);
    }
    m.box(enamel, s * 1.47, 1.472, 0.646, 0.46, 2.72, 0.83);
    m.box(steel, s * 1.54, 2.38, -0.31, 0.17, 4.6, 1.52);
  }
  // The planetarium sphere faces the atrium between the stair cores.
  m.box(glass, 0, 1.47, 0.461, 2.57, 2.53, 0.259);
  m.oval(0xe3ac62, 0, 1.77, 0.65, 1.896, 1.896, 1.46);
  m.box(silver, 0, 2.895, 0.746, 3.52, 0.18, 1.287);
  for (let i = -5; i <= 5; i++) m.box(enamel, i * 0.292, 3.72, 0.431, 0.061, 1.63, 0.075);
  m.box(steel, 0, 4.64, -0.31, 3.436, 0.12, 1.56);
  m.box(silver, -0.594, 4.82, -0.413, 1.55, 0.302, 0.67);
  entrance(m, 0, 1.176, 1.43);
  return m;
}

export function arena() {
  const m = new Model();
  m.box(0xacaeaa, 0, 0.089, 0, 4.74, 0.178, 2.88);
  m.part(flared, glass, 0, 0.738, 0, 4.18, 1.18, 2.73);
  m.part(flared, 0x93a8b1, 0, 1.682, 0, 4.51, 0.843, 2.936);
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18;
    const x = Math.sin(a),
      z = Math.cos(a);
    m.beam(enamel, [1.69 * x, 0.22, 1.096 * z], [2.214 * x, 2.146, 1.49 * z], 0.069);
  }
  m.oval(silver, 0, 2.16, 0, 4.8, 0.44, 3.22);
  for (const side of sides) {
    const x = 1.555 * side;
    m.box(0x697c8c, x, 1.508, 0, 0.26, 2.947, 1.407);
    for (const t of sides) {
      m.box(enamel, x, 1.513, 0.63 * t, 0.286, 2.992, 0.202);
      m.beam(0xe5ece5, [x, 2.934, 0.63 * t], [0.219 * side, 2.379, 0.63 * t], 0.063);
      m.beam(0xe5ece5, [x, 2.934, 0.63 * t], [2.123 * side, 2.219, 0.63 * t], 0.063);
    }
    m.box(steel, x, 3.011, 0, 0.38, 0.109, 1.653);
  }
  for (let i = -4; i <= 4; i++) m.box(0x7d96a7, i * 0.292, 2.379 - i * i * 0.003, 0, 0.1, 0.054, 1.89);
  entrance(m, 0, 1.166, 1.48);
  return m;
}

export function museum(kind: 'art' | 'media' | 'rock' | 'bonsai' | 'mall' | 'dolls' | 'rail' | 'tidal') {
  const m = new Model();
  m.box(0xa9a395, 0, 0.092, 0, 4.6, 0.184, 2.52);
  if (kind === 'rock') {
    m.part(boulder, 0x8e8983, 0, 1.38, 0, 4.32, 3.24, 2.81).rotation.z = 0.341;
    m.part(boulder, 0xb0a798, -1.19, 1.11, 0.104, 2.343, 2.473, 2.486).rotation.z = -0.193;
    m.box(glass, 0, 0.5, 1.13, 2.076, 0.8, 0.34);
    return m;
  }
  const floors = kind === 'media' ? 5 : kind === 'art' ? 3 : kind === 'bonsai' || kind === 'tidal' ? 1 : 2;
  const wall = kind === 'dolls' ? 0x774936 : kind === 'art' ? 0x928d7e : kind === 'tidal' ? 0xb88355 : enamel;
  const h = 0.649 * floors + 0.35;
  m.box(wall, 0, h * 0.5 + 0.167, -0.209, 4.23, h, 1.926);
  for (const s of sides) {
    for (let j = 0; j < floors; j++) {
      const y = 0.564 + j * 0.65;
      m.box(glass, 0, y, s * 0.984 - 0.209, 4.126, 0.456, 0.054);
      m.box(kind === 'media' ? 0x3a8fa2 : 0x6590a1, 0, y + 0.116, s * 1.017 - 0.209, 4.116, 0.132, 0.026);
      m.box(glass, 2.12 * s, y, -0.21, 0.068, 0.438, 1.691);
      if (kind === 'art') m.box(wall, 0, y - 0.291, s * 1.118 - 0.209, 4.483, 0.108, 0.349);
    }
    for (let i = -5; i <= 5; i++)
      m.box(wall, i * 0.396, h * 0.5 + 0.16, s * 1.053 - 0.209, kind === 'art' ? 0.128 : 0.056, h, 0.17);
  }
  m.box(kind === 'rail' ? 0x576b73 : wall, 0, h + 0.23, -0.21, 4.49, 0.146, 2.237);
  if (kind === 'rail' || kind === 'tidal') {
    for (const s of sides)
      m.box(
        kind === 'rail' ? 0x6b8086 : 0x455747,
        0,
        h + 0.41,
        -0.21 + s * 0.567,
        4.54,
        0.124,
        1.211,
      ).rotation.x = s * 0.231;
    m.box(kind === 'rail' ? 0xdf4e35 : 0x54814f, 0, h + 0.064, 0.912, 4.421, 0.137, 0.13);
  }
  if (kind === 'mall') m.box(0xaa3971, 0, h + 0.055, 0.951, 4.31, 0.191, 0.092);
  if (kind === 'media') m.box(0x406a81, -1.27, 2.22, -0.321, 1.43, 4.262, 1.91);
  if (kind === 'bonsai') {
    m.box(0x6d834b, 0, 0.189, 1.159, 4.344, 0.101, 0.592);
    for (const s of sides) {
      m.box(0x785543, s * 1.445, 0.329, 1.14, 0.69, 0.234, 0.457);
      m.beam(0x62431e, [s * 1.44, 0.43, 1.14], [s * 1.61, 0.894, 1.13], 0.108);
      for (let i = 0; i < 3; i++)
        m.oval(
          i === 2 ? 0x558c44 : 0x20643d,
          s * (1.464 + 0.167 * Math.sin(i * 4)),
          0.702 + i * 0.151,
          1.123,
          0.659 - i * 0.099,
          0.22,
          0.436,
        );
    }
  }
  entrance(m, 0, 1.019, 1.203);
  return m;
}
