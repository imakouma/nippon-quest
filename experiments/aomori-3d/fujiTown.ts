import { CylinderGeometry, TorusGeometry } from 'three';
import { Model, ivory, sides, slate, glass, silver } from './model';

const hip = new CylinderGeometry(0.27, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
const spire = new CylinderGeometry(0.048, 0.5, 1, 8);
const frustum = new CylinderGeometry(0.5, 0.168, 1, 24);
const hex = new CylinderGeometry(0.5, 0.5, 1, 8);
const arch = new TorusGeometry(0.415, 0.052, 5, 16, Math.PI);
const bronze = 0x335454,
  wood = 0x794126,
  limestone = 0xe5d4ae;

// The seated general's crested helmet, armour skirts and folded fan.
export function shingen() {
  const m = new Model();
  m.box(0x786f68, 0, 0.164, 0, 3.71, 0.328, 2.294);
  m.part(hip, 0x9a8f7e, 0, 0.443, 0, 3.587, 0.396, 2.241);
  m.box(0xb69d65, 0, 0.287, 1.051, 1.101, 0.297, 0.111);
  m.box(0x36504c, 0, 0.781, 0, 1.494, 0.372, 0.989);
  m.oval(bronze, 0, 1.354, 0, 1.415, 1.352, 1.063);
  for (const s of sides) {
    m.oval(0x284343, s * 0.684, 1.016, 0.331, 0.941, 0.494, 0.816);
    m.oval(bronze, s * 0.769, 0.695, 0.795, 0.449, 0.244, 0.676);
    for (let i = 0; i < 4; i++) {
      m.box(
        i % 2 ? 0x536d60 : 0x314b48,
        s * (0.664 + 0.064 * i),
        1.852 - 0.126 * i,
        0.001,
        0.642,
        0.136,
        0.796,
      ).rotation.z = -s * 0.289;
      m.box(
        i % 2 ? 0x345353 : 0x466557,
        s * 0.561,
        1.246 - 0.119 * i,
        0.671 + i * 0.038,
        0.753,
        0.131,
        0.269,
      ).rotation.z = -s * 0.115;
    }
    m.beam(bronze, [s * 0.759, 1.533, 0.117], [s * 0.631, 1.229, 0.716], 0.329);
    m.oval(0x668273, s * 0.606, 1.315, 0.751, 0.323, 0.298, 0.326);
    m.oval(0x293f3c, s * 0.397, 2.196, -0.038, 0.318, 0.628, 0.587);
    m.beam(0xc39547, [s * 0.09, 2.571, 0.331], [s * 0.683, 2.868, 0.194], 0.091);
    m.beam(0x7f7751, [s * 0.683, 2.861, 0.194], [s * 0.799, 3.109, 0.192], 0.079);
  }
  m.oval(0x637d6c, 0, 2.226, 0.094, 0.751, 0.79, 0.658);
  m.oval(bronze, 0, 2.52, -0.042, 1.056, 0.543, 0.937);
  m.oval(0x2a4942, 0, 2.439, 0.161, 1.243, 0.141, 0.885);
  m.oval(0x203532, 0, 2.102, 0.393, 0.379, 0.094, 0.125);
  m.beam(0x97835e, [-0.746, 1.731, 0.794], [-0.491, 1.04, 0.666], 0.131);
  return m;
}

export function kaichi() {
  const m = new Model(),
    blue = 0x426c87;
  m.box(0xa59c8e, 0, 0.149, 0, 5.691, 0.298, 2.63);
  m.box(ivory, 0, 1.451, 0, 5.508, 2.387, 2.443);
  for (const y of [0.39, 1.473, 2.566]) m.box(blue, 0, y, 0, 5.553, 0.126, 2.535);
  for (const s of sides) {
    for (let i = -4; i <= 4; i++)
      for (const y of [0.929, 2.019]) {
        const x = i * 0.597;
        m.box(blue, x, y, s * 1.262, 0.424, 0.786, 0.094);
        m.box(glass, x, y, s * 1.31, 0.311, 0.664, 0.053);
        m.box(ivory, x, y, s * 1.341, 0.041, 0.68, 0.036);
        m.box(ivory, x, y, s * 1.344, 0.336, 0.043, 0.029);
      }
    for (const z of [-0.71, 0, 0.71])
      for (const y of [0.932, 2.017]) m.box(glass, s * 2.766, y, z, 0.073, 0.702, 0.399);
    m.post(blue, s * 0.557, 1.452, 1.796, 0.124, 2.252);
  }
  m.box(ivory, 0, 1.41, 1.537, 1.461, 0.157, 0.808);
  m.box(blue, 0, 1.649, 1.882, 1.319, 0.134, 0.096);
  m.part(hip, slate, 0, 2.971, 0, 5.929, 0.852, 2.986);
  m.part(hip, 0x647881, 0, 2.632, 1.631, 1.669, 0.503, 0.945);
  m.part(hex, ivory, 0, 3.737, 0, 1.609, 0.953, 1.609);
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * Math.PI * 0.25;
    m.box(blue, Math.sin(a) * 0.749, 3.771, Math.cos(a) * 0.749, 0.316, 0.544, 0.062).rotation.y = a;
  }
  m.part(spire, 0x28676d, 0, 4.738, 0, 2.082, 1.131, 2.082);
  m.post(0xe1b558, 0, 5.43, 0, 0.081, 0.511);
  return m;
}

export function street(kind: 'narai' | 'tsumago' | 'fukushima' | 'karuizawa' | 'utsunoya' | 'perry') {
  const m = new Model(),
    port = kind === 'perry',
    western = kind === 'karuizawa';
  const roofs = western ? [0x324846, 0x8d362b, 0x4c6358] : [slate, 0x483a36, 0x47515c];
  const n = kind === 'narai' ? 5 : 4;
  m.box(port ? 0x378491 : 0xb09a76, 0, 0.107, 0, n * 1.429, 0.214, 2.991);
  if (port) m.box(0x928f82, 0, 0.192, 0.573, n * 1.431, 0.171, 0.416);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 1.426;
    const h =
      kind === 'utsunoya'
        ? 1.276 + (i % 2) * 0.491
        : kind === 'fukushima'
          ? 1.384 + i * 0.246
          : 1.842 + 0.182 * Math.sin(i + kind.length);
    const z = port ? -0.556 : 0;
    const roof = roofs[i % 3]!;
    const color = western || port ? ivory : kind === 'tsumago' ? 0x784632 : 0xac713d;
    m.box(color, x, 0.213 + h / 2, z, 1.327, h, 1.453);
    m.part(hip, roof, x, h + 0.438, z, 1.496, 0.523, 1.903);
    m.box(roof, x, h + 0.716, z, 0.842, 0.116, 0.338);
    for (const side of sides) {
      m.box(wood, x + side * 0.604, 0.217 + h / 2, z + 0.737, 0.064, h, 0.078);
      m.box(glass, x + side * 0.273, h - 0.168, z + 0.757, 0.419, 0.411, 0.051);
      m.box(wood, x + side * 0.272, h - 0.168, z + 0.788, 0.042, 0.398, 0.044);
    }
    m.box(slate, x, 0.633, z + 0.741, 1.057, 0.856, 0.054);
    for (let j = -3; j <= 3; j++) m.box(wood, x + 0.142 * j, 0.633, z + 0.798, 0.053, 0.826, 0.073);
    m.box(roof, x, 1.112, z + 0.929, 1.43, 0.111, 0.614).rotation.x = 0.22;
    m.box(i % 2 ? 0xa73824 : 0x234764, x, 0.95, z + 1.114, 0.616, 0.243, 0.042);
    m.oval(0xe46535, x + 0.493, 0.934, z + 1.151, 0.148, 0.288, 0.142);
  }
  return m;
}

export function terrace(center: boolean) {
  const m = new Model();
  if (center) {
    // Inverted timber lattice cone mirrored in the reflecting pool.
    m.box(0x39889b, 0, 0.068, 0, 5.114, 0.136, 3.717);
    m.box(0x534945, 0, 1.033, -0.784, 4.911, 1.873, 1.428);
    m.part(frustum, 0x764823, 0, 1.105, 0.264, 3.286, 2, 3.286);
    for (let j = 0; j < 32; j++) {
      const a = (j * Math.PI) / 16;
      for (const s of sides)
        m.beam(
          0xd69a54,
          [Math.sin(a) * 0.567, 0.138, 0.264 + Math.cos(a) * 0.567],
          [Math.sin(a + s * 0.419) * 1.676, 2.106, 0.264 + Math.cos(a + s * 0.419) * 1.676],
          0.048,
        );
    }
    m.post(slate, 0, 2.189, 0.264, 3.535, 0.189);
    m.post(glass, 0, 2.36, 0.264, 3.117, 0.197);
    m.post(ivory, 0, 2.478, 0.264, 3.399, 0.081);
  } else {
    for (let k = 0; k < 3; k++) {
      const y = 0.102 + k * 0.951,
        r = 1.094 + 0.185 * k;
      m.part(hex, wood, 0, y, 0, r * 2.09, 0.146, r * 2.09);
      m.part(hex, glass, 0, y + 0.473, 0, r * 1.842, 0.814, r * 1.842);
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4,
          x = Math.sin(a),
          z = Math.cos(a);
        for (const s of sides)
          m.beam(
            0xd6994e,
            [x * r, y, z * r],
            [x * (r + 0.136) + s * 0.384 * z, y + 0.951, z * (r + 0.136) - s * 0.384 * x],
            0.103,
          );
      }
    }
    m.part(hex, slate, 0, 2.943, 0, 3.611, 0.13, 3.611);
    m.part(spire, 0x637778, 0, 3.443, 0, 3.606, 0.972, 3.606);
  }
  return m;
}

export function furnace() {
  const m = new Model();
  m.box(0x7b7665, 0, 0.13, 0, 3.819, 0.26, 2.785);
  for (const x of [-1.02, 1.02])
    for (const z of [-0.689, 0.689]) {
      m.box(0xa45339, x, 0.954, z, 1.263, 1.537, 1.204);
      m.box(0x3b2c29, x, 0.587, z + 0.604, 0.714, 0.749, 0.061);
      m.part(arch, 0xd9a075, x, 0.935, z + 0.637);
      m.box(0x96533b, x, 3.045, z, 0.816, 3.398, 0.816);
      for (let i = 0; i <= 5; i++) m.box(slate, x, 1.584 + i * 0.64, z, 0.946, 0.086, 0.946);
      for (const s of sides)
        for (let j = 0; j < 5; j++)
          m.beam(
            slate,
            [x - s * 0.458, 1.606 + j * 0.64, z + 0.444],
            [x + s * 0.458, 2.21 + j * 0.64, z + 0.444],
            0.045,
          );
    }
  return m;
}

export function actTower() {
  const m = new Model();
  m.box(0xa49177, 0, 0.221, 0, 3.678, 0.442, 2.413);
  for (const i of [-1, 0, 1]) {
    const x = i * 0.953;
    const n = i === 0 ? 19 : 16;
    m.box(limestone, x, 0.354 + n * 0.138, 0, 0.985, n * 0.276, 1.829);
    for (let j = 0; j < n; j++)
      for (const s of sides) m.box(glass, x, 0.453 + j * 0.276, s * 0.918, 0.841, 0.17, 0.061);
    for (const s of sides) m.box(silver, x + 0.449 * s, 0.361 + n * 0.139, 0, 0.111, 0.293 * n, 2.019);
  }
  return m;
}

export function floodgate() {
  const m = new Model();
  for (const s of sides) {
    const x = 1.567 * s;
    m.box(0x998d7c, x, 0.197, 0, 1.1, 0.394, 1.943);
    m.box(ivory, x, 1.799, 0, 0.817, 3.088, 1.379);
    for (const face of sides)
      for (let j = 0; j < 6; j++) m.box(glass, x, 0.693 + j * 0.43, face * 0.701, 0.537, 0.269, 0.059);
    m.oval(0x70929a, x, 3.627, 0, 1.03, 0.738, 1.764);
  }
  m.box(glass, 0, 3.127, 0, 4.319, 0.578, 1.241);
  for (let j = -8; j <= 8; j++) m.box(silver, j * 0.252, 3.144, 0, 0.057, 0.598, 1.281);
  m.box(ivory, 0, 3.467, 0, 4.568, 0.114, 1.434);
  m.box(slate, 0, 2.734, 0, 3.884, 0.273, 0.456);
  m.box(0x308795, 0, 0.101, 0, 4.358, 0.201, 2.676);
  return m;
}

export function maglev() {
  const m = new Model();
  m.box(0x99999e, 0, 0.132, 0, 5.419, 0.264, 1.219);
  m.box(ivory, -0.759, 0.739, 0, 3.794, 0.829, 0.948);
  m.oval(ivory, 0.856, 0.586, 0, 3.342, 0.64, 0.941);
  m.oval(glass, 0.856, 0.947, 0, 1.567, 0.334, 0.806).rotation.z = -0.15;
  for (const s of sides) {
    m.box(0x245a9c, -0.716, 0.572, s * 0.469, 3.824, 0.129, 0.052);
    m.beam(0x245a9c, [1.182, 0.567, s * 0.456], [2.171, 0.433, s * 0.272], 0.071);
    for (let i = 0; i < 8; i++) m.box(glass, -2.351 + i * 0.342, 0.891, s * 0.474, 0.208, 0.208, 0.044);
  }
  return m;
}
