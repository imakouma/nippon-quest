import {
  BufferGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Float32BufferAttribute,
  TorusGeometry,
} from 'three';
import { Model, ivory, glass, slate, sides } from './model';

const boulder = new DodecahedronGeometry(0.5);
const cone = new CylinderGeometry(0.024, 0.5, 1, 14);
const taper = new CylinderGeometry(0.271, 0.5, 1, 10);
const rim = new TorusGeometry(0.5, 0.084, 6, 22).rotateX(Math.PI / 2);
const sea = 0x278fab,
  gold = 0xf1a93b,
  leaf = 0x428342,
  bark = 0x70432b;

// Radial erosion gullies extend continuously from the crater rim to the lava apron.
function volcanoShape() {
  const points: number[] = [];
  const sample = (i: number, n: number) => {
    const a = (Math.PI * i) / 16,
      t = n / 8;
    const channel = 0.081 * Math.cos(a * 9) + 0.059 * Math.sin(a * 15) + 0.034 * Math.sin(a * 3);
    const radius = (0.19 + 0.81 * t) * (1 + channel);
    return [
      radius * Math.cos(a),
      (1.059 - t) ** 1.54 * (0.93 + channel + 0.098 * Math.cos(3 * a)),
      radius * Math.sin(a),
    ];
  };
  for (let i = 0; i < 32; i++)
    for (let j = 0; j < 8; j++) {
      const a = sample(i, j),
        b = sample(i + 1, j),
        c = sample(i, j + 1),
        d = sample(i + 1, j + 1);
      points.push(...a, ...b, ...c, ...c, ...b, ...d);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  geometry.computeVertexNormals();
  return geometry;
}
const ridges = volcanoShape();
export function volcano(kind: 'sakurajima' | 'kaimon' | 'kirishima' | 'sulphur') {
  const m = new Model(),
    sakura = kind === 'sakurajima',
    sulphur = kind === 'sulphur',
    kaimon = kind === 'kaimon';
  m.oval(kind === 'kirishima' ? 0x6c953f : sea, 0, 0.085, 0, 5.136, 0.169, 3.153);
  m.oval(sulphur ? 0xa58359 : 0x567f38, 0, 0.234, -0.014, 4.731, 0.441, 2.854);
  const peaks = sakura ? 3 : 1;
  for (let i = 0; i < peaks; i++) {
    const x = sakura ? (i - 1) * 0.921 : 0,
      z = i === 1 ? -0.212 : 0;
    const w = sakura ? 1.34 : 2.125,
      h = sakura ? [1.612, 2.286, 1.85][i]! : kaimon ? 2.411 : 2.156;
    const tint = sulphur ? 0xad8a57 : kaimon ? 0x3e6a4f : i === 2 ? 0x796359 : 0x696763;
    m.part(ridges, tint, x, 0.299, z, w, h, 1.286);
    m.part(rim, sulphur ? 0xe7bb5d : tint, x, h + 0.293, z, 0.376 * w, 0.844, 0.485).name = 'crater';
    m.oval(0x453a37, x, h + 0.228, z, 0.353 * w, 0.121, 0.403);
  }
  for (let i = -4; i <= 4; i++) {
    const t = i * 0.288;
    m.part(
      boulder,
      i % 2 ? 0x577743 : 0x415f3a,
      1.948 * Math.sin(t),
      0.376,
      1.105 * Math.cos(t),
      0.744,
      0.447,
      0.478,
    );
  }
  if (sakura || sulphur)
    for (let i = 0; i < 5; i++) {
      const d = 0.276 + i * 0.116;
      m.oval(
        i % 2 ? 0xb8b1a6 : 0xd8cfc4,
        (sakura ? 0.92 : 0) + 0.103 * i * i,
        (sakura ? 2.143 : 2.423) + i * 0.245,
        -0.039 * i,
        d,
        d * 0.821,
        d * 0.925,
      );
    }
  return m;
}

export function buriedTorii() {
  const m = new Model();
  m.oval(0x8b847e, 0, 0.119, 0, 4.336, 0.316, 2.277);
  for (const s of sides) {
    m.beam(0x989682, [s * 1.148, 0, 0], [s * 1.053, 1.427, 0], 0.363, 0.39);
    m.beam(0xb3b3a2, [0, 1.521, 0], [s * 2.025, 1.701, 0], 0.237, 0.457);
    m.beam(0x635f58, [0, 1.664, 0], [s * 2.129, 1.867, 0], 0.169, 0.54);
  }
  m.box(0xb6ad9d, 0, 0.751, 0, 3.513, 0.205, 0.247);
  m.box(0x554539, 0, 1.132, 0.106, 0.36, 0.606, 0.186);
  for (let j = -5; j <= 5; j++) {
    m.part(
      boulder,
      j % 2 ? 0x655c55 : 0x968674,
      j * 0.317,
      0.217,
      0.407 * Math.sin(j * 5),
      0.588,
      0.388 + 0.186 * Math.cos(j),
      0.671,
    );
  }
  return m;
}
export function ferry() {
  const m = new Model();
  m.oval(sea, 0, 0.076, 0, 5.249, 0.163, 2.462);
  m.deck(
    0x216b71,
    [
      [-2.214, -0.735],
      [1.883, -0.735],
      [2.349, 0],
      [1.883, 0.735],
      [-2.214, 0.735],
    ],
    0.129,
    0.437,
  );
  for (let j = 0; j < 3; j++) {
    const y = 0.616 + j * 0.536,
      w = 4.442 - 0.396 * j;
    m.box(ivory, 0, y, 0, w, 0.146, 1.551);
    m.box(ivory, 0, y + 0.265, 0, w - 0.567, 0.382, 1.327);
    for (const s of sides) {
      for (let i = -4; i <= 4; i++)
        m.box(glass, (i * (w - 0.658)) / 9, y + 0.265, s * 0.677, (w - 0.683) / 11, 0.212, 0.044);
      m.box(j ? 0x289485 : gold, 0, y + 0.055, 0.782 * s, w, 0.071, 0.055);
    }
  }
  m.box(0x2f8469, 0, 2.147, 0, 3.149, 0.127, 1.464);
  m.box(ivory, 0.902, 2.368, 0, 0.784, 0.334, 1.156);
  for (const s of sides) {
    m.post(0xc7472a, -0.746, 2.41, s * 0.352, 0.394, 0.448);
    m.post(slate, -0.746, 2.66, s * 0.352, 0.404, 0.11);
  }
  return m;
}
export function launchSite() {
  const m = new Model();
  m.box(0x629346, 0, 0.094, 0, 4.1, 0.189, 2.425);
  m.box(0xc1bfad, 0, 0.213, 0, 3.707, 0.21, 1.948);
  for (const s of sides) {
    const x = s * 1.422;
    for (const t of sides)
      m.beam(0x889fa7, [x + t * 0.263, 0.32, -0.457], [x + t * 0.047, 4.494, -0.457], 0.081);
    for (let i = 0; i < 8; i++) {
      const r = (0.286 - i * 0.024) * (i % 2 === 0 ? 1 : -1);
      m.beam(0xb1babc, [x - r, 0.332 + i * 0.517, -0.457], [x + r, 0.849 + i * 0.517, -0.457], 0.06);
    }
    m.post(ivory, x, 4.772, -0.457, 0.067, 0.593);
  }
  const stack = new Model();
  stack.name = 'rocket';
  stack.post(0xe78c26, 0, 2.28, 0.095, 0.816, 3.144);
  for (const y of [0.689, 2.44, 3.698]) stack.post(0xf9f8ed, 0, y, 0.095, 0.839, 0.22);
  stack.post(ivory, 0, 4.109, 0.095, 0.916, 0.722);
  stack.part(cone, ivory, 0, 4.694, 0.095, 0.924, 0.518, 0.924);
  stack.oval(0xd8392c, 0, 4.102, 0.551, 0.286, 0.281, 0.056);
  for (const s of sides) {
    const x = s * 0.554;
    stack.post(ivory, x, 1.513, 0.095, 0.361, 1.891);
    stack.part(cone, ivory, x, 2.665, 0.095, 0.379, 0.438, 0.379);
    stack.part(taper, slate, x, 0.462, 0.095, 0.336, 0.265, 0.336);
  }
  stack.part(taper, slate, 0, 0.473, 0.095, 0.583, 0.283, 0.583);
  m.add(stack);
  for (let i = 0; i < 6; i++) {
    m.box(0x44709a, -0.672, 0.534 + 0.532 * i, -0.502, 0.615, 0.518, 0.586);
    m.box(ivory, -0.604, 0.765 + 0.532 * i, -0.502, 0.832, 0.063, 0.627);
  }
  return m;
}

export function ancientTree(kind: 'jomon' | 'kigen' | 'camphor') {
  const m = new Model(),
    old = kind === 'jomon',
    broad = kind === 'camphor';
  m.oval(0x71973d, 0, 0.12, 0, 4.43, 0.281, 2.434);
  const h = old ? 2.828 : 3.536;
  m.part(taper, bark, 0, h * 0.5 + 0.157, 0, old ? 1.398 : 0.964, h, 1.125).name = 'cedar';
  for (let i = 0; i < 10; i++) {
    const angle = i * 2.39996;
    const x = Math.cos(angle),
      z = Math.sin(angle);
    const bend = old ? 0.536 : 0.382;
    const tint = i % 2 ? 0x70442f : 0x926744;
    m.beam(tint, [x * 1.298, 0.22, z * 0.897], [x * bend, 0.752, z * bend], 0.295);
    m.beam(tint, [x * bend, 0.742, z * bend], [x * (bend - 0.213), h * 0.824, z * (bend - 0.186)], 0.226);
    const y = 1.577 + i * 0.162;
    m.beam(bark, [0, y, 0], [x * 1.352, y + 0.505, z * 0.902], 0.261);
    m.beam(bark, [x * 1.352, y + 0.505, z * 0.902], [x * 1.577, y + 0.866, z * 1.097], 0.183);
    m.part(
      boulder,
      i % 2 ? leaf : 0x27653c,
      1.352 * x,
      y + 0.91,
      z * 0.859,
      broad ? 2.713 : 1.533,
      broad ? 1.978 : 1.068,
      1.469,
    );
    m.oval(0x638f3e, 0.934 * x, 0.339, 0.831 * z, 0.631, 0.323, 0.425);
  }
  m.part(boulder, 0x477d37, 0.093, h + 0.953, 0.196, 2.145, broad ? 1.835 : 1.157, 1.633);
  if (old) m.oval(0x3f2b24, 0.064, 0.883, 0.585, 0.395, 0.656, 0.142);
  return m;
}

export function mangrove() {
  const m = new Model();
  m.oval(0x318e78, 0, 0.075, 0, 5.364, 0.156, 2.868);
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.902,
      z = i % 2 === 0 ? -0.488 : 0.399;
    const h = 1.586 + 0.388 * Math.cos(i * 2);
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3;
      const joint: [number, number, number] = [x + 0.347 * Math.cos(a), 0.521, z + 0.347 * Math.sin(a)];
      m.beam(bark, [x, 0.936, z], joint, 0.078).name = 'prop-root';
      m.beam(bark, joint, [x + 0.548 * Math.cos(a), 0.136, z + 0.548 * Math.sin(a)], 0.066);
    }
    m.post(bark, x, h * 0.724, z, 0.199, h * 0.635);
    for (const s of sides)
      m.part(boulder, s === 1 ? 0x37783a : 0x649a3c, x + s * 0.264, h - 0.074 * s, z, 1.137, 0.9, 1.321);
  }
  return m;
}

export function napoleonRock() {
  const m = new Model();
  m.oval(sea, 0, 0.061, 0, 3.751, 0.141, 2.172);
  m.oval(0xbeebe7, 0, 0.104, 0, 2.347, 0.122, 1.397);
  m.part(boulder, 0x625548, 0, 0.678, 0, 1.986, 1.377, 1.164);
  m.part(boulder, 0x8e7358, 0.198, 1.514, 0, 1.088, 1.411, 0.853);
  m.part(boulder, 0x655445, -0.058, 2.152, 0, 1.604, 0.65, 0.779).rotation.z = -0.32;
  m.part(boulder, 0x706052, -0.058, 2.526, 0.051, 0.931, 0.58, 0.567).name = 'napoleon';
  m.part(boulder, 0x91826c, 0.816, 1.652, 0.052, 0.696, 0.383, 0.508).rotation.z = -0.392;
  for (const s of sides) m.part(boulder, 0x66554a, s * 0.778, 0.206, 0.32, 0.566, 0.434, 0.595);
  return m;
}
