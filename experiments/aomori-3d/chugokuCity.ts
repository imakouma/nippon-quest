import { CylinderGeometry, TorusGeometry } from 'three';
import { Model, glass, ivory, sides, slate } from './model';

const ring = new TorusGeometry(0.5, 0.019, 6, 24).rotateX(-Math.PI / 2);
const plinth = new CylinderGeometry(0.28, 0.5, 1, 8);
const iron = 0x34373a;

// The masonry core is open above the window arches. Only the ribs and bands of the cupola remain.
export function peaceDome() {
  const m = new Model();
  const brick = 0xaf8168,
    stone = 0xb8ad9d;
  m.box(0x849853, 0, 0.066, 0, 4.94, 0.132, 2.865);
  for (const s of sides) {
    for (const z of [-0.94, 0.572]) {
      for (let col = 0; col < 5; col++) {
        const x = s * (0.573 + 0.375 * col);
        const h = 1.408 + 0.26 * ((col + (z > 0 ? 1 : 0)) % 3);
        m.box(col % 2 ? brick : stone, x, h / 2 + 0.105, z, 0.184, h, 0.232);
      }
      for (const y of [0.26, 0.924, 1.538]) m.box(stone, s * 1.356, y, z, 1.743, 0.164, 0.244);
    }
    for (let j = 0; j < 4; j++) m.box(brick, s * 2.078, 0.77, 0.478 * j - 0.937, 0.213, 1.504, 0.163);
    m.box(stone, s * 2.078, 1.367, -0.169, 0.254, 0.182, 1.633);
  }
  m.post(0x796b63, 0, 0.598, 0.354, 1.363, 1.051);
  for (let i = 0; i < 12; i++) {
    const angle = (Math.PI * i) / 6;
    const x = Math.cos(angle) * 0.701,
      z = 0.354 + Math.sin(angle) * 0.701;
    m.box(i % 3 ? stone : brick, x, 1.418, z, 0.145, 2.478, 0.17).rotation.y = -angle;
    m.box(brick, x, 2.353, z, 0.187, 0.523, 0.364).rotation.y = -angle;
  }
  for (const y of [0.981, 1.606, 2.419, 2.624]) m.post(stone, 0, y, 0.354, 1.566, 0.13);
  const cage = new Model();
  cage.name = 'dome-cage';
  for (let i = 0; i < 12; i++) {
    const theta = (i * Math.PI) / 6;
    const point = (n: number): [number, number, number] => {
      const a = n * 0.286;
      return [
        0.63 * Math.cos(a) * Math.cos(theta),
        2.663 + 0.912 * Math.sin(a),
        0.354 + 0.63 * Math.cos(a) * Math.sin(theta),
      ];
    };
    for (let j = 0; j < 5; j++) cage.beam(iron, point(j), point(j + 1), 0.04);
  }
  for (const a of [0.26, 0.836, 1.343]) {
    const d = Math.cos(a) * 1.269;
    cage.part(ring, iron, 0, 2.663 + Math.sin(a) * 0.912, 0.354, d, 1, d);
  }
  m.add(cage);
  return m;
}
export function peaceMuseum() {
  const m = new Model();
  m.box(0xa9b487, 0, 0.04, 0, 6.078, 0.08, 2.214);
  for (let i = -4; i <= 4; i++)
    for (const s of sides) m.box(0xbdb6a9, 0.569 * i, 0.413, s * 0.535, 0.138, 0.846, 0.225);
  m.box(0xcecbba, 0, 1.392, 0, 5.736, 1.179, 1.786);
  for (const s of sides) {
    m.box(glass, 0, 1.434, 0.903 * s, 5.344, 0.795, 0.028);
    for (let j = -13; j <= 13; j++) m.box(0x948f82, 0.201 * j, 1.428, 0.943 * s, 0.056, 0.81, 0.138);
  }
  m.box(ivory, 0, 2.009, 0, 5.905, 0.089, 1.963);
  return m;
}
export function cenotaph() {
  const m = new Model();
  m.box(0x49a4b0, 0, 0.056, 0, 4.156, 0.115, 2.604);
  m.box(0xaaa994, 0, 0.176, 0.091, 3.268, 0.198, 2.264);
  m.box(iron, 0, 0.48, 0.061, 1.284, 0.418, 0.56);
  const point = (i: number): [number, number, number] => {
    const a = (Math.PI * i) / 18;
    return [1.182 * Math.cos(a), 0.269 + 1.279 * Math.sin(a), 0];
  };
  for (let i = 0; i < 18; i++) m.beam(0xc1b6a7, point(i), point(i + 1), 0.224, 1.168);
  for (const side of sides) m.box(0x8e877c, 1.174 * side, 0.291, 0, 0.502, 0.165, 1.281);
  return m;
}

export function kintai() {
  const m = new Model();
  const wood = 0xb37536,
    rail = 0xe0ab66;
  m.oval(0x468f9c, 0, 0.082, 0, 7.845, 0.178, 2.249);
  for (let j = -2; j <= 2; j++) {
    const mid = j * 1.44;
    const span = new Model();
    span.name = 'span';
    const point = (i: number, z: number, dy = 0): [number, number, number] => {
      const t = i / 4 - 1;
      const y = Math.abs(j) === 2 ? 0.104 * (1 - (j * t) / 2) : 0.206 + 0.408 * (1 - t * t);
      return [mid + t * 0.72, 0.448 + y + dy, z];
    };
    for (let i = 0; i < 8; i++) {
      span.beam(wood, point(i, 0), point(i + 1, 0), 0.113, 0.77);
      for (const s of sides) {
        const z = s * 0.353;
        span.beam(rail, point(i, z, 0.187), point(i + 1, z, 0.187), 0.039);
        if (i % 2 === 0) span.beam(wood, point(i, z), point(i, z, 0.217), 0.042);
      }
    }
    m.add(span);
    if (j < 2) {
      m.part(plinth, 0x797972, mid + 0.72, 0.358, 0, 0.553, 0.612, 1.219);
      m.oval(0xa6dccc, mid + 0.72, 0.15, 0, 0.832, 0.083, 1.571);
    }
  }
  return m.bridgeEnds(3.6, 0.504, 0.77);
}

export function submarine() {
  const m = new Model();
  for (const s of sides) {
    m.box(0x8e9895, s * 1.144, 0.329, 0, 0.257, 0.657, 0.797);
    for (const z of sides) {
      m.beam(slate, [s * 1.144, 0.124, z * 0.437], [s * 1.144, 0.821, z * 0.308], 0.152);
      m.box(0xd4c7ae, s * 1.144, 0.079, z * 0.44, 0.441, 0.153, 0.432);
    }
  }
  m.oval(0xbf4832, 0, 0.827, 0, 4.632, 0.96, 1.077);
  m.oval(0x283941, 0, 1.036, 0, 4.677, 0.861, 1.129);
  m.box(iron, 0.364, 1.705, 0, 0.751, 0.857, 0.389);
  m.box(0x26333c, 0.39, 1.739, 0, 0.324, 0.066, 1.633);
  m.box(iron, -1.882, 1.373, 0, 0.372, 0.911, 0.112);
  m.box(iron, -2.032, 0.938, 0, 0.434, 0.086, 1.197);
  for (const s of sides) m.post(slate, 0.374 + 0.174 * s, 2.267, 0, 0.071, 0.413 + s * 0.084);
  return m;
}

export function tomonoura() {
  const m = new Model();
  m.oval(0x369cad, 0, 0.093, 0, 3.536, 0.175, 2.736);
  for (let i = 0; i < 4; i++)
    m.box(i % 2 ? 0x8d8274 : 0x736c64, 0, 0.25 + i * 0.23, 0, 2.495 - 0.329 * i, 0.234, 1.928 - 0.218 * i);
  m.part(plinth, 0xa49886, 0, 1.51, 0, 1.067, 1.082, 1.012);
  m.box(0x635b53, 0, 2.041, 0, 1.158, 0.131, 1.194);
  m.box(0xffde83, 0, 2.484, 0, 0.853, 0.839, 0.852);
  for (const x of sides) for (const z of sides) m.box(iron, 0.411 * x, 2.522, z * 0.411, 0.084, 0.87, 0.084);
  m.part(plinth, slate, 0, 3.056, 0, 1.483, 0.335, 1.473);
  m.oval(0xaca090, 0, 3.332, 0, 0.249, 0.315, 0.24);
  return m;
}
export function xavier() {
  const m = new Model();
  m.box(glass, 0, 0.895, -0.1, 3.586, 1.79, 1.975);
  for (const s of sides) {
    const x = 1.165 * s;
    m.box(ivory, x, 1.731, 0.884, 0.641, 3.462, 0.79);
    for (const n of [-1, 0, 1]) m.box(glass, x + n * 0.138, 2.311, 1.307, 0.064, 1.531, 0.046);
    m.box(0xe6e8e6, x, 3.441, 0.941, 0.765, 0.136, 1.064);
    m.beam(ivory, [0, 2.752, -0.163], [2.166 * s, 0.811, -0.163], 0.216, 2.827);
    m.beam(ivory, [0, 1.263, 1.364], [0.901 * s, 0.124, 1.364], 0.122, 1.066);
  }
  m.box(iron, 1.165, 3.919, 0.964, 0.081, 0.986, 0.08);
  m.box(iron, 1.165, 4.096, 0.964, 0.454, 0.084, 0.08);
  return m;
}
