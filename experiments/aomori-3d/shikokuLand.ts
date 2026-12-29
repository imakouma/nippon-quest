import { ConeGeometry, CylinderGeometry, DodecahedronGeometry } from 'three';
import { Model, ivory, sides, slate } from './model';
import { shore } from './tokyoBaySites';
import { roof } from './keijiTemples';

const rock = new DodecahedronGeometry(0.5);
const cone = new ConeGeometry(0.5, 1, 18);
const tower = new CylinderGeometry(0.364, 0.5, 1, 18);
const pine = (m: Model, x: number, y: number, z: number, h: number) => {
  m.beam(0x673e25, [x, y, z], [x + 0.115, y + h, z], 0.089);
  for (const s of sides) {
    m.beam(0x673e25, [x + 0.062, y + h * 0.56, z], [x + s * 0.301, y + h * 0.818, z + 0.069], 0.063);
    m.oval(s === 1 ? 0x438342 : 0x2f663a, x + s * 0.291, y + h * 0.827, z + 0.092, 0.654, 0.381, 0.564).name =
      'pine';
  }
  m.oval(0x6a9846, x + 0.112, y + h + 0.067, z, 0.773, 0.398, 0.725);
};

export function ritsurin(bridge: boolean) {
  const m = new Model();
  m.oval(0x2d989a, 0, 0.082, 0, 5.614, 0.187, 3.252);
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.539,
      z = 0.092 * x * x - 1.055;
    m.oval(0x77a240, x, 0.22, z, 1.216, 0.479, 1.069);
    if (i % 2 === 0) pine(m, x - 0.094, 0.394, z, 0.655 + 0.213 * Math.cos(i * 3));
  }
  for (const s of sides) {
    m.oval(0x4c9041, s * 1.927, 0.206, 0.305, 1.147, 0.437, 1.042);
    m.part(rock, 0x927861, s * 1.796, 0.334, 0.666, 0.608, 0.513, 0.498);
  }
  const width = bridge ? 1.984 : 1.077,
    offset = bridge ? 0 : 0.782;
  const path = (i: number, h: number, z: number): [number, number, number] => {
    const t = i / 8;
    return [offset + t * width, 0.421 + 0.584 * (1 - t * t) + h, z];
  };
  for (let i = -8; i < 8; i++) {
    m.beam(0x975931, path(i, 0, 0.345), path(i + 1, 0, 0.345), 0.101, 0.701);
    for (const z of [0.023, 0.662]) {
      m.beam(0xdfaa60, path(i, 0.284, z), path(i + 1, 0.284, z), 0.055);
      if (!(i % 2)) m.beam(0x965428, path(i, 0, z), path(i, 0.315, z), 0.064);
    }
  }
  if (!bridge) {
    m.box(0xa86d32, -1.176, 0.359, -0.087, 1.413, 0.123, 0.716);
    for (const s of sides)
      for (const q of sides) m.post(0x6b3926, -1.176 + s * 0.543, 0.702, -0.087 + q * 0.258, 0.063, 0.764);
    roof(m, -1.176, 1.046, -0.087, 1.552, 0.988, 0.382);
  }
  return m.bridgeEnds(width, 0.472, 0.701, 0.345, 0, false, offset);
}

export function katsurahama() {
  const m = shore('beach');
  m.part(rock, 0x635d51, 1.744, 0.518, 0.305, 1.312, 1.254, 1.192).name = 'cape';
  m.oval(0x5e993e, 1.683, 1.022, 0.256, 1.166, 0.361, 0.853);
  m.box(0xbe472d, 1.713, 1.354, 0.301, 0.535, 0.377, 0.393);
  roof(m, 1.713, 1.529, 0.301, 0.869, 0.594, 0.287);
  for (let i = 0; i < 4; i++) pine(m, -1.638 + 0.624 * i, 0.331, -0.763 - 0.184 * i, 0.439 + 0.091 * i);
  for (let i = -4; i <= 4; i++)
    m.oval(0xe1fcfc, i * 0.329, 0.218, 0.597 - i * i * 0.029, 0.439, 0.076, 0.091);
  return m;
}

export function olive(mill: boolean) {
  const m = new Model();
  m.oval(0x81af44, 0, 0.107, 0, 4.323, 0.246, 2.631);
  for (let i = -2; i <= 2; i++)
    for (const s of sides) {
      if (mill && Math.abs(i) < 2) continue;
      const x = i * 0.821,
        z = s * 0.448;
      m.post(0x7a4e2f, x, 0.423, z, 0.116, 0.634);
      for (let j = 0; j < 5; j++) {
        const a = j * Math.PI * 0.4;
        m.part(
          rock,
          j % 2 ? 0x608147 : 0x82974e,
          x + 0.187 * Math.sin(a),
          0.773 + 0.141 * Math.cos(a * 3),
          z + 0.188 * Math.cos(a),
          0.568,
          0.641,
          0.614,
        );
      }
    }
  if (!mill) return m;
  m.part(tower, ivory, 0, 1.272, -0.154, 1.917, 2.204, 1.917);
  m.part(cone, 0x9e5835, 0, 2.707, -0.154, 1.863, 0.867, 1.863);
  m.box(0x475358, 0, 0.644, 0.776, 0.439, 0.909, 0.144);
  for (const s of sides) m.box(slate, s * 0.39, 1.68, 0.568, 0.22, 0.32, 0.115);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.21;
    m.beam(0x725139, [0, 2.356, 0.774], [Math.cos(a) * 1.718, 2.356 + Math.sin(a) * 1.718, 0.774], 0.045);
    const sail = m.box(
      0xfffdf2,
      1.127 * Math.cos(a + 0.13),
      2.356 + 1.127 * Math.sin(a + 0.13),
      0.766,
      1.025,
      0.315,
      0.043,
    );
    sail.rotation.z = a;
    sail.name = 'sail';
  }
  m.oval(0xb18560, 0, 2.356, 0.802, 0.238, 0.238, 0.191);
  return m;
}

export function angelRoad() {
  const m = new Model();
  m.oval(0x35bec6, 0, 0.087, 0, 5.961, 0.207, 3.213);
  for (let i = -8; i <= 8; i++) {
    const x = i * 0.29,
      z = Math.sin(i * 0.384) * 0.49;
    m.oval(0xf3d7a1, x, 0.191, z, 0.722, 0.139, 0.394 + 0.008 * i * i);
    if (Math.abs(i) > 6) {
      m.part(rock, 0x93806a, x, 0.369, z, 0.911, 0.817, 0.982);
      m.oval(0x4a8f41, x, 0.693, z, 0.835, 0.349, 0.781);
    }
  }
  return m;
}

export function capePool() {
  const m = new Model();
  m.oval(0x19788a, 0, 0.174, 0, 4.334, 0.347, 2.29);
  m.oval(0x1dbaaf, 0.138, 0.259, 0.289, 3.692, 0.204, 1.495);
  for (let i = -7; i <= 7; i++) {
    const a = i * 0.265,
      h = 1.251 + 0.439 * Math.sin(i * 1.52);
    const x = Math.sin(a) * 1.931,
      z = -Math.cos(a) * 1.134;
    m.part(rock, i % 2 ? 0x535f58 : 0x657062, x, h * 0.469, z, 0.904, h, 0.983);
    m.oval(0x478043, x, h * 0.927, z, 0.811, 0.319, 0.737);
  }
  for (let i = -2; i <= 2; i++) {
    m.beam(i % 2 ? 0x83efe6 : 0xdcfffe, [i * 0.1, 1.102, -0.841], [i * 0.132, 0.368, -0.241], 0.159);
    m.oval(ivory, i * 0.179, 0.401, -0.168, 0.331, 0.188, 0.238);
  }
  return m;
}
