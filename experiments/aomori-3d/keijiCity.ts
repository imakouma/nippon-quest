import { CylinderGeometry, ExtrudeGeometry, Shape } from 'three';
import { Model, glass, ivory, sides, slate } from './model';
import { roof } from './keijiTemples';
import { keep } from './tokaiHeritage';

const copper = 0x3c826b,
  brick = 0xaa4e32,
  wood = 0x854823;
const shaft = new CylinderGeometry(0.19, 0.421, 1, 16);
export function candleTower() {
  const m = new Model();
  m.box(0xe4d9c5, 0, 0.516, 0, 2.479, 1.032, 1.773);
  for (let f = 0; f < 3; f++)
    for (const s of sides) m.box(glass, 0, 0.23 + f * 0.284, s * 0.888, 2.261, 0.142, 0.073);
  m.part(shaft, ivory, 0, 2.568, 0, 1, 3.146, 1);
  for (const [index, tone] of [brick, ivory, glass, brick, glass, ivory, brick].entries())
    m.post(tone, 0, 3.88 + index * 0.141, 0, 1.053 + 0.385 * Math.sin((index * Math.PI) / 6), 0.147);
  m.post(0xca3526, 0, 5.43, 0, 0.133, 1.281);
  for (const y of [5.314, 5.775]) m.post(ivory, 0, y, 0, 0.152, 0.193);
  return m;
}

export function station() {
  const m = new Model();
  m.box(0x737f88, 0, 0.101, 0, 5.311, 0.202, 2.516);
  for (const s of sides) {
    m.box(0x405b75, 1.711 * s, 1.153, 0, 1.82, 2.088, 1.828);
    for (let j = 0; j < 5; j++) m.box(0x8cb7cd, 1.711 * s, 0.605 + j * 0.333, 0.946, 1.662, 0.218, 0.048);
    for (let j = 0; j < 6; j++) m.box(0xb4c3c8, s * (0.957 + j * 0.296), 1.285, 0.993, 0.043, 1.707, 0.047);
  }
  m.box(glass, 0, 1.311, -0.496, 1.65, 2.26, 0.709);
  for (let i = -4; i <= 4; i++)
    m.beam(0x9bacb7, [i * 0.189, 2.471, -0.792], [i * 0.189, 2.005, 1.125], 0.083);
  m.box(0xa5d6e2, 0, 2.245, 0.141, 1.681, 0.051, 1.98).rotation.x = 0.235;
  m.box(0x83898b, 0, 1.917, 1.098, 5.315, 0.167, 0.194);
  for (const s of sides) m.post(0xd6dbde, 0.723 * s, 1.086, 1.083, 0.109, 1.873);
  return m;
}

// Continuous paired brick courses, with clear semicircular openings under the canal.
export function aqueduct() {
  const m = new Model(),
    arch = new Shape().moveTo(-0.67, 0).lineTo(-0.457, 0);
  arch
    .absarc(0, 0, 0.457, Math.PI, 0, true)
    .lineTo(0.67, 0)
    .lineTo(0.67, 0.904)
    .lineTo(-0.67, 0.904)
    .closePath();
  const arcade = new ExtrudeGeometry(arch, { depth: 1.14, bevelEnabled: false }).translate(0, 0, -0.57);
  for (let i = -2; i <= 2; i++) {
    const x = 1.34 * i;
    m.part(arcade, brick, x, 0.799, 0);
    for (const s of sides) {
      m.box(0x873c28, x + s * 0.564, 0.407, 0, 0.215, 0.814, 1.137);
      for (let j = 0; j < 9; j++) {
        const a = ((j + 0.5) * Math.PI) / 9;
        m.box(
          j === 4 ? 0xe6ac86 : 0xc57652,
          x + 0.525 * Math.cos(a),
          0.795 + 0.525 * Math.sin(a),
          s * 0.587,
          0.139,
          0.157,
          0.106,
        ).rotation.z = a;
      }
    }
  }
  m.box(0x7c3427, 0, 1.642, 0, 6.855, 0.128, 1.335);
  for (const s of sides) m.box(brick, 0, 1.79, s * 0.553, 6.815, 0.266, 0.164);
  m.box(0x4b9da8, 0, 1.778, 0, 6.693, 0.055, 0.951);
  return m;
}

export function hikone() {
  const m = keep('iga');
  // Two outer gables below the central one and a projecting upper balcony.
  for (const s of sides) {
    const x = 0.914 * s;
    m.box(ivory, x, 2.381, 1.127, 0.958, 0.334, 0.361).name = 'gable';
    for (const t of sides) m.beam(slate, [x, 2.781, 1.207], [x + t * 0.583, 2.347, 1.207], 0.123, 0.44);
    m.box(0x343239, x, 2.411, 1.326, 0.346, 0.152, 0.045);
    m.box(slate, 0, 3.253, s * 0.877, 2.395, 0.093, 0.438);
    for (let i = -6; i <= 6; i++) m.box(0x362b25, i * 0.19, 3.394, s * 1.033, 0.043, 0.246, 0.046);
    m.box(0x362b25, 0, 3.499, s * 1.033, 2.413, 0.063, 0.073);
  }
  return m;
}
export function tenbin() {
  const m = new Model();
  m.box(0x8e8274, 0, 0.291, 0, 5.881, 0.582, 2.021);
  m.box(ivory, 0, 1.112, 0, 5.571, 1.193, 1.58);
  roof(m, 0, 1.712, 0, 5.89, 1.922, 0.55);
  m.box(0x492f22, 0, 1.122, 0.812, 1.223, 1.191, 0.207);
  for (const sign of sides) {
    const x = sign * 2.055;
    m.box(ivory, x, 1.421, 0.096, 1.64, 1.847, 1.865);
    for (let k = -1; k <= 1; k++) {
      m.box(0x312525, x + k * 0.376, 1.271, 1.041, 0.158, 0.418, 0.077);
      m.box(0x382921, x + k * 0.334, 2.137, 1.041, 0.224, 0.27, 0.057);
    }
    for (const y of [1.774, 2.356]) roof(m, x, y, 0.096, 2.19, 2.234, 0.461);
  }
  return m;
}
export function biwaMuseum() {
  const m = new Model();
  m.box(0xb9ac8d, 0, 0.125, 0, 5.313, 0.25, 2.228);
  for (const s of sides) {
    m.box(0xe5d6bc, s * 1.751, 0.923, 0, 1.816, 1.394, 1.973);
    for (let j = 0; j < 5; j++) m.box(glass, s * (1.069 + 0.331 * j), 0.961, 0.998, 0.215, 0.846, 0.061);
    roof(m, 1.722 * s, 1.606, 0, 2.147, 2.329, 0.436, copper);
  }
  m.box(glass, 0, 1.074, 0.117, 1.783, 1.77, 2.148);
  for (let j = -3; j <= 3; j++) {
    const a = j * 0.321;
    m.box(0x73acb7, 1.158 * Math.sin(a), 1.61 + 0.727 * Math.cos(a), 0.267, 0.382, 0.082, 2.528).rotation.z =
      -a;
    m.box(ivory, 1.153 * Math.sin(a), 1.291, 1.202, 0.047, 1.91, 0.056);
  }
  return m;
}

export function seatBridge(turning: boolean) {
  const m = new Model(),
    color = turning ? 0xbb3325 : 0xd78a32;
  m.oval(0x2f9ca9, 0, 0.09, 0, 6.102, 0.222, 2.316);
  for (let i = -2; i <= 2; i++) {
    m.post(0x767368, i * 1.106, 0.422, 0, turning && i === 0 ? 1.125 : 0.385, 0.68);
    const span = new Model();
    span.box(wood, 0, 0.766, 0, 1.11, 0.159, 0.914);
    for (const s of sides) {
      span.box(color, 0, 1.108, 0.426 * s, 1.107, 0.069, 0.063);
      for (const j of [-1, 0, 1]) {
        span.post(color, 0.441 * j, 0.977, 0.426 * s, 0.069, 0.483);
        span.oval(copper, 0.441 * j, 1.239, 0.426 * s, 0.102, 0.161, 0.102);
      }
    }
    span.position.x = i * 1.106;
    // The turntable remains visible under the closed centre span.
    m.add(span);
  }
  return m.bridgeEnds(2.765, 0.846, 0.914);
}
