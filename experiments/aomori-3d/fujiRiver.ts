import { DodecahedronGeometry } from 'three';
import { Model, glass, ivory, sides, slate } from './model';

const rock = new DodecahedronGeometry(0.5);
const wood = 0x8a502c;

export function riverBoat() {
  const m = new Model();
  m.oval(0x21879b, 0, 0.127, 0, 5.212, 0.295, 2.539);
  m.deck(
    0x5c391f,
    [
      [-2.247, -0.374],
      [1.375, -0.59],
      [2.336, 0],
      [1.375, 0.59],
      [-2.247, 0.374],
    ],
    0.216,
    0.244,
  );
  m.deck(
    0xdba568,
    [
      [-2.068, -0.315],
      [1.332, -0.51],
      [2.104, 0],
      [1.332, 0.51],
      [-2.068, 0.315],
    ],
    0.457,
    0.062,
  );
  for (const s of sides) {
    m.beam(wood, [-2.247, 0.567, s * 0.374], [1.375, 0.618, s * 0.59], 0.106);
    m.beam(wood, [1.375, 0.618, s * 0.59], [2.336, 0.794, 0], 0.113);
    for (let i = -2; i <= 2; i++) m.oval(0xbaf3f1, 0.759 * i, 0.219, 0.793 * s, 0.495, 0.056, 0.096);
  }
  for (let j = -2; j <= 2; j++) m.box(wood, j * 0.467, 0.596, 0, 0.207, 0.097, 0.923);
  m.beam(0xb27d49, [-2.138, 0.133, 1.042], [-1.157, 1.729, -0.582], 0.061);
  m.post(0x264568, -1.616, 0.911, 0, 0.389, 0.802);
  m.oval(0xd29b6f, -1.616, 1.407, 0, 0.329, 0.345, 0.329);
  m.oval(0xf1d490, -1.616, 1.559, 0, 0.658, 0.171, 0.658);
  return m;
}

export function timberSpan(kind: 'narai' | 'saru' | 'horai') {
  const m = new Model(),
    arch = kind === 'narai',
    cliff = kind === 'saru';
  const y = (i: number) => (cliff ? 1.66 : 0.74) + (arch ? 0.573 * (1 - (i * i) / 100) : 0);
  m.box(0x319699, 0, 0.084, 0, 5.659, 0.168, 1.931);
  for (const s of sides) {
    if (cliff) {
      // Saruhashi's paired banks carry four tiers of projecting, roofed beams.
      for (let i = -2; i <= 2; i++)
        m.part(rock, i % 2 ? 0x76766b : 0x638562, s * 2.48, 0.692, i * 0.356, 1.029, 1.745, 0.872);
      for (let j = 0; j < 4; j++)
        for (const t of sides) {
          const x = s * (1.967 - j * 0.28),
            height = 0.518 + j * 0.267;
          m.box(wood, x, height, 0.375 * t, 1.611, 0.201, 0.247).rotation.z = -0.141 * s;
          m.box(slate, x - s * 0.714, height + 0.257, 0.375 * t, 0.574, 0.092, 0.484).rotation.z = -0.141 * s;
        }
    } else if (!arch) {
      for (let i = -4; i <= 4; i++) m.post(wood, i * 0.56, 0.403, s * 0.433, 0.112, 0.776);
    }
    for (let i = -10; i <= 10; i++) {
      const x = 0.252 * i;
      if (i % 2 === 0) m.box(wood, x, y(i) + 0.244, s * 0.541, 0.08, 0.51, 0.08);
      if (i === 10) continue;
      for (const dy of [-0.135, 0.454])
        m.beam(
          wood,
          [x, y(i) + dy, s * 0.541],
          [x + 0.252, y(i + 1) + dy, s * 0.541],
          dy < 0 ? 0.162 : 0.067,
        );
      if (arch) {
        m.beam(0x70422b, [x, y(i) - 0.372, s * 0.379], [x + 0.252, y(i + 1) - 0.372, s * 0.379], 0.149);
        m.box(wood, x, y(i) - 0.218, s * 0.379, 0.073, 0.294, 0.075);
      }
    }
  }
  for (let i = -10; i <= 10; i++)
    m.box(0xc69250, i * 0.252, y(i), 0, 0.284, 0.129, 1.168).rotation.z = arch ? -i * 0.044 : 0;
  return m.bridgeEnds(2.64, y(10) + 0.02, 1.16);
}

export function lakeStation() {
  const m = new Model();
  const red = 0xa83e2c;
  m.box(0x796656, 0, 1.125, 0, 5.966, 0.11, 0.84);
  m.box(0x25898f, 0, 0.069, 0, 6.035, 0.139, 2.125);
  m.oval(0x44784b, -0.41, 0.236, -0.175, 2.094, 1.17, 1.848);
  for (let i = -2; i <= 2; i++) m.box(0x847b70, i * 1.256, 0.438, 0, 0.212, 0.838, 0.781);
  for (const side of sides) {
    for (const y of [0.748, 1.154]) m.box(red, 0, y, side * 0.437, 5.938, 0.091, 0.073);
    for (let i = 0; i < 20; i++)
      m.beam(
        red,
        [i * 0.294 - 2.94, i % 2 ? 0.735 : 1.158, 0.437 * side],
        [(i + 1) * 0.294 - 2.94, i % 2 ? 1.158 : 0.735, 0.437 * side],
        0.054,
      );
    m.box(slate, 0, 1.193, side * 0.253, 5.985, 0.055, 0.064);
    m.box(red, 0.456 + side * 0.813, 1.479, 0, 1.547, 0.575, 0.695);
    m.box(ivory, 0.456 + side * 0.813, 1.817, 0, 1.601, 0.125, 0.748);
    for (const s of sides)
      for (let j = -2; j <= 2; j++)
        m.box(glass, 0.456 + side * 0.813 + j * 0.271, 1.587, s * 0.351, 0.208, 0.206, 0.036);
  }
  return m.bridgeEnds(2.98, 1.18, 0.84);
}
