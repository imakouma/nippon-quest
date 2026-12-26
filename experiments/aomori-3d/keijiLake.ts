import { ConeGeometry, DodecahedronGeometry } from 'three';
import { Model, sides, slate, ivory } from './model';
import { roof } from './keijiTemples';
const foliage = new DodecahedronGeometry(0.5);
const conifer = new ConeGeometry(0.5, 1, 7);

export function sandbar() {
  const m = new Model();
  m.oval(0x309ca7, 0, 0.09, 0, 6.312, 0.226, 3.22);
  for (let i = -10; i <= 10; i++) {
    const x = i * 0.257,
      z = 0.614 * Math.sin(i * 0.186);
    m.oval(0xffdea5, x, 0.193, z, 0.959, 0.165, 0.785);
    m.oval(0x74a848, x, 0.267, z - 0.042, 0.834, 0.119, 0.561);
    const h = 0.51 + Math.cos(i * 4) * 0.133;
    m.post(0x865031, x, h * 0.5 + 0.24, z, 0.069, h);
    m.part(foliage, i % 2 ? 0x316c43 : 0x558c37, x, h + 0.253, z, 0.451, 0.376, 0.513);
  }
  return m;
}

export function boats() {
  const m = new Model();
  m.oval(0x3a969a, 0, 0.09, 0, 5.615, 0.194, 2.812);
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.526,
      z = i === 0 ? -0.212 : 0.029;
    m.box(0x422c28, x, 0.799, z - 0.401, 1.319, 1.306, 0.619);
    for (const s of sides) m.box(0x7d4424, x + s * 0.594, 0.821, z, 0.117, 1.359, 1.251);
    m.box(i === 0 ? ivory : 0xc38754, x, 1.269, z, 1.327, 0.76, 1.238);
    m.box(0x331f18, x, 1.29, z + 0.627, 1.156, 0.478, 0.035);
    for (let j = -4; j <= 4; j++) m.box(0x9f6842, x + j * 0.126, 1.29, z + 0.673, 0.048, 0.514, 0.063);
    roof(m, x, 1.654, z, 1.548, 1.704, 0.601, slate);
    m.oval(0xd7a35a, x, 0.333, z + 0.479, 0.576, 0.286, 1.534);
    m.oval(0x6c3e2c, x, 0.396, z + 0.479, 0.389, 0.195, 1.182);
  }
  return m;
}

export function avenue(sakura: boolean) {
  const m = new Model();
  m.box(0x98ba54, 0, 0.082, 0, 3.466, 0.163, 3.97);
  m.box(sakura ? 0x429dba : 0xe1c284, 0, 0.157, 0, 1.649, 0.037, 4);
  for (const s of sides)
    for (let i = -2; i <= 2; i++) {
      const x = s * 1.259,
        z = i * 0.813;
      m.post(0x744321, x, 0.842, z, 0.166, 1.514);
      if (sakura) {
        m.part(foliage, i % 2 ? 0xffbcbb : 0xf496a8, x, 1.459, z, 1.382, 1.092, 1.201);
        m.part(foliage, 0xffcfd3, x - 0.375 * s, 1.678, z + 0.123, 0.819, 0.814, 0.888);
      } else
        for (let j = 0; j < 3; j++)
          m.part(
            conifer,
            [0x316832, 0x548631, 0x7fa332][j]!,
            x,
            1.271 + j * 0.462,
            z,
            1.154 - j * 0.177,
            1.282,
            1.026 - j * 0.12,
          );
    }
  return m;
}

export function canal() {
  const m = new Model();
  m.box(0x419eaa, 0, 0.084, 0, 5.456, 0.168, 2.832);
  for (const s of sides) {
    const z = s * 0.87;
    m.box(0x908779, 0, 0.319, z, 5.48, 0.383, 0.765);
    for (let j = -6; j <= 6; j++)
      m.box(j % 2 ? 0xa8a394 : 0x79766b, j * 0.411, 0.357, z - s * 0.388, 0.398, 0.247, 0.081);
  }
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.645;
    m.box(ivory, x, 1.138, -1.008, 1.493, 1.274, 0.926);
    m.box(0x50352c, x, 0.759, -0.551, 1.493, 0.538, 0.083);
    for (const s of sides) m.box(0x252f35, x + 0.388 * s, 1.417, -0.533, 0.322, 0.372, 0.069);
    roof(m, x, 1.776, -1.008, 1.628, 1.293, 0.419);
  }
  m.oval(0xb16837, 0.214, 0.248, 0, 2.547, 0.253, 0.596);
  m.oval(0xeabb77, 0.214, 0.337, 0, 2.066, 0.101, 0.373);
  return m;
}
