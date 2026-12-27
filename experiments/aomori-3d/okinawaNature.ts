import { DodecahedronGeometry } from 'three';
import { Model, ivory, sides, slate, glass } from './model';
const foliage = new DodecahedronGeometry(0.5);

export function forest(kind: 'fukugi' | 'banyan' | 'mangrove' | 'walkway' | 'sugarcane' | 'pine') {
  const m = new Model(),
    wet = kind === 'mangrove' || kind === 'walkway';
  const single = kind === 'banyan' || kind === 'pine';
  const path = kind === 'fukugi' || kind === 'sugarcane';
  m.box(wet ? 0x288f84 : 0x78a63e, 0, 0.069, 0, 4.081, 0.138, 3.241);
  if (path) m.box(0xe7c787, 0, 0.152, 0, 1.168, 0.068, 3.244);
  if (kind === 'sugarcane') {
    for (const s of sides)
      for (let i = 0; i < 5; i++)
        for (let j = -4; j <= 4; j++) {
          const x = s * (0.759 + i * 0.279),
            z = j * 0.346,
            h = 0.786 + 0.198 * Math.sin(i * 3 + j);
          m.post(0x9fbd45, x, h * 0.5 + 0.136, z, 0.093, h);
          for (const q of sides)
            m.oval(q > 0 ? 0x6c9637 : 0x487d3f, x + q * 0.141, h + 0.188, z, 0.103, 0.642, 0.173).rotation.z =
              -q * 0.619;
        }
    return m;
  }
  const n = single ? 1 : 8;
  for (let i = 0; i < n; i++) {
    const x = single ? 0 : (i % 2 === 0 ? 1 : -1) * (wet ? 1.052 + 0.395 * Math.sin(i) : 1.224);
    const z = single ? 0 : (Math.floor(i / 2) - 1.5) * 0.838;
    const y = single ? 1.831 : wet ? 0.933 + 0.249 * Math.cos(i) : 1.723 + 0.221 * Math.cos(i);
    m.post(0x6e482b, x, y * 0.636, z, single ? 0.356 : 0.141, y * 0.841);
    for (let j = 0; j < (single ? 11 : 4); j++) {
      const a = j * 2.401 + i;
      const px = x + (single ? 1.256 : 0.519) * Math.cos(a),
        pz = z + (single ? 0.918 : 0.424) * Math.sin(a);
      const upper = y * (0.934 + 0.132 * Math.sin(a * 3));
      m.beam(0x64422d, [x, y * 0.663, z], [px, upper, pz], single ? 0.16 : 0.078);
      if (wet || kind === 'banyan') {
        const elbow: [number, number, number] = [
          x * 0.437 + px * 0.563,
          upper * 0.538,
          z * 0.437 + pz * 0.563,
        ];
        m.beam(0x704428, [x, upper * 0.765, z], elbow, 0.073);
        m.beam(0x855437, elbow, [px, 0.078, pz], 0.067).name = 'aerial-root';
      }
      const leaf = m.part(
        foliage,
        j % 2 ? 0x286e43 : 0x397e39,
        px,
        upper,
        pz,
        single ? 1.679 : 0.862,
        kind === 'fukugi' ? 1.409 : 0.779,
        single ? 1.347 : 0.862,
      );
      if (kind === 'fukugi') leaf.name = 'fukugi';
    }
    m.oval(
      0x75a44a,
      x,
      y * 1.227,
      z,
      single ? 2.386 : 1.114,
      kind === 'fukugi' ? 1.089 : 0.746,
      single ? 1.627 : 1.088,
    );
  }
  if (kind === 'walkway') {
    for (let i = -6; i <= 6; i++) {
      const z = i * 0.247;
      m.box(0xb87c48, 0, 0.578, z, 0.965, 0.096, 0.239);
      if (i % 3 === 0) for (const s of sides) m.post(0x6e4429, s * 0.436, 0.551, z, 0.092, 1.094);
    }
    for (const s of sides) m.box(0xb47646, s * 0.436, 1.09, 0, 0.087, 0.085, 3.19);
  }
  return m;
}

export function yanbaru() {
  const m = new Model(),
    red = 0xd8452c,
    dark = 0x303337;
  m.oval(0x538638, 0, 0.188, 0, 3.432, 0.416, 2.119);
  for (const s of sides) {
    const x = s * 0.519;
    m.post(red, x, 0.707, 0, 0.148, 0.933);
    for (let i = -1; i <= 1; i++) m.beam(red, [x, 0.367, 0], [x + 0.204 * i, 0.329, 0.49], 0.076);
  }
  m.oval(dark, 0, 1.507, 0, 2.628, 1.689, 1.426);
  m.oval(0x78563c, -0.32, 1.841, 0, 2.373, 1.384, 1.497);
  for (const s of sides) {
    for (let j = 0; j < 5; j++)
      m.oval(
        ivory,
        -0.094,
        1.033 + 0.116 * j,
        s * (0.486 + 0.059 * j),
        1.606 + 0.092 * j,
        0.067,
        0.067,
      ).rotation.z = -0.086;
    m.oval(0x64452e, -0.377, 1.809, 0.639 * s, 1.899, 0.842, 0.313).rotation.z = 0.204;
    m.box(slate, -0.573, 1.903, 0.799 * s, 0.676, 0.19, 0.052);
  }
  m.oval(dark, 0.878, 2.407, 0, 1.131, 1.29, 1.044);
  m.oval(0x815a39, 0.837, 2.887, 0, 1.027, 0.563, 0.965);
  for (const s of sides) {
    m.oval(ivory, 0.811, 2.504, s * 0.493, 0.926, 0.133, 0.075).rotation.z = 0.243;
    m.oval(red, 1.024, 2.739, s * 0.49, 0.211, 0.209, 0.057);
    m.oval(0x241d19, 1.027, 2.742, s * 0.525, 0.099, 0.104, 0.056);
  }
  m.oval(red, 1.564, 2.524, 0, 0.919, 0.263, 0.411).name = 'rail-bill';
  m.oval(0xff9841, 1.907, 2.512, 0, 0.345, 0.184, 0.241);
  return m;
}

export function churaumi() {
  const m = new Model();
  // A spotted whale shark sculpture stands between the stepped concrete entrance and its plunge pool.
  m.box(0xb6af93, 0, 0.101, 0, 5.373, 0.202, 3.092);
  m.box(0xb2ac93, 0, 0.991, -0.533, 5.157, 1.689, 1.966);
  for (let j = 0; j < 3; j++) {
    const y = 1.786 + j * 0.194,
      z = -0.446 - j * 0.368;
    m.box(ivory, 0, y, z, 5.277, 0.294, 1.431 - j * 0.224);
  }
  for (let i = -4; i <= 4; i++) {
    m.box(glass, i * 0.564, 1.019, 0.458, 0.452, 1.278, 0.114);
    m.box(0x4695aa, i * 0.564, 1.47, 0.523, 0.382, 0.331, 0.049);
  }
  m.box(0x2eabb7, 0, 0.242, 0.989, 4.714, 0.147, 1.069);
  for (const s of sides) {
    m.box(ivory, 2.259 * s, 0.991, 0.639, 0.368, 1.793, 1.079);
    m.post(slate, s * 0.496, 0.531, 0.992, 0.101, 0.566);
  }
  const shark = 0x274f6b;
  m.oval(shark, -0.216, 0.998, 1.021, 2.835, 0.691, 0.844).name = 'whale-shark';
  m.oval(0x96c8cc, -0.525, 0.855, 1.262, 1.95, 0.324, 0.456);
  m.oval(shark, -1.264, 1.029, 1.022, 0.9, 0.562, 0.914);
  m.oval(slate, -1.66, 0.991, 1.051, 0.182, 0.104, 0.742);
  m.oval(shark, 1.256, 0.959, 1.021, 1.31, 0.294, 0.298);
  for (const s of sides) {
    m.oval(shark, 1.821, 0.953 + s * 0.239, 1.025, 0.228, 0.772, 0.096).rotation.z = -0.703 * s;
    m.oval(shark, -0.189, 0.926, 1.022 + s * 0.436, 0.809, 0.136, 0.272).rotation.y = 0.647 * s;
    m.oval(0x172023, -1.452, 1.085, 1.023 + s * 0.395, 0.119, 0.116, 0.093);
  }
  m.oval(shark, 0.202, 1.348, 1.022, 0.391, 0.696, 0.108).rotation.z = -0.527;
  for (let i = -4; i <= 3; i++)
    for (const s of sides)
      m.oval(ivory, i * 0.268 - 0.233, 1.298 - i * i * 0.006, 1.021 + s * 0.172, 0.079, 0.083, 0.089);
  return m;
}
