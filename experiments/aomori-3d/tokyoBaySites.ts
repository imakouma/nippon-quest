import { ConeGeometry, DodecahedronGeometry, TorusGeometry } from 'three';
import { Model, glass, ivory, sides, slate } from './model';

const cap = new ConeGeometry(0.5, 1, 12);
const rock = new DodecahedronGeometry(0.5);
const bronze = 0x458178;

export function diet() {
  const m = new Model();
  const stone = 0xdbc7a4;
  m.box(0x938e84, 0, 0.107, 0, 5.07, 0.214, 2.35);
  m.box(stone, 0, 0.832, 0, 4.88, 1.367, 1.41);
  m.box(ivory, 0, 1.49, 0, 4.97, 0.14, 1.53);
  for (const s of sides) {
    for (let i = -8; i <= 8; i++) m.box(glass, i * 0.274, 0.93, 0.714 * s, 0.14, 0.69, 0.048);
    m.box(stone, 1.975 * s, 1.042, 0, 0.86, 1.72, 1.71);
    m.box(ivory, 1.975 * s, 1.921, 0, 0.947, 0.156, 1.8);
  }
  m.box(stone, 0, 1.39, 0, 1.39, 2.46, 1.728);
  for (const s of sides) {
    m.box(glass, 0, 1.29, s * 0.886, 1.21, 1.71, 0.054);
    for (const x of [-0.54, -0.18, 0.18, 0.54]) m.box(ivory, x, 1.29, 0.947 * s, 0.166, 1.96, 0.24);
    m.box(stone, 0, 2.28, s * 0.89, 1.55, 0.223, 0.53);
  }
  for (let i = 0; i < 9; i++)
    m.box(i % 2 ? 0xb5ab91 : stone, 0, 2.6 + i * 0.095, 0, 1.63 - i * 0.124, 0.118, 1.77 - i * 0.132);
  return m;
}

export function palaceBridge() {
  const m = new Model(),
    c = 0xb2a897;
  m.box(0x46979c, 0, 0.066, 0, 5.32, 0.135, 1.86);
  for (const x of [-2.29, 0, 2.29]) m.box(0x888680, x, 0.52, 0, 0.45, 0.94, 1.291);
  for (const s of sides) {
    for (let i = 0; i <= 16; i++) {
      const a = (i * Math.PI) / 16,
        x = s * 1.143 + Math.cos(a) * 1.036,
        y = 0.308 + 0.79 * Math.sin(a);
      m.box(i % 3 ? c : 0x9d9682, x, y, 0, 0.277, 0.267, 1.168).rotation.z = a;
      m.box(0x928e85, x, (1.28 + y) * 0.5, 0, 0.205, 1.28 - y, 1.06);
    }
    for (let i = -10; i <= 10; i++) m.post(c, i * 0.249, 1.55, s * 0.528, 0.075, 0.406);
    m.box(c, 0, 1.77, s * 0.528, 5.13, 0.113, 0.138);
    for (const z of sides) {
      m.post(slate, s * 1.95, 2.06, z * 0.531, 0.057, 0.72);
      m.oval(0xffe3a1, s * 1.95, 2.429, z * 0.531, 0.187, 0.29, 0.187);
      m.part(cap, slate, s * 1.95, 2.625, z * 0.531, 0.23, 0.134, 0.23);
    }
  }
  m.box(c, 0, 1.32, 0, 5.11, 0.175, 1.23);
  return m.bridgeEnds(2.555, 1.407, 1.23);
}

export function torii(lake: boolean) {
  const m = new Model(),
    paint = lake ? 0xd94328 : 0x865329;
  m.oval(lake ? 0x298ea8 : 0x92916e, 0, 0.07, 0, 4.03, 0.14, 1.61);
  for (const s of sides) {
    m.post(paint, s * 1.19, 1.29, 0, 0.297, 2.49).rotation.z = s * 0.057;
    m.post(slate, s * 1.26, 0.27, 0, 0.391, 0.46);
    for (const z of sides) m.oval(0x787971, s * 1.32, 0.125, z * 0.39, 0.43, 0.277, 0.406);
    m.beam(paint, [0, 2.6, 0], [s * 2.07, 2.74, 0], 0.239, 0.398);
    m.beam(slate, [0, 2.764, 0], [s * 2.14, 2.904, 0], 0.105, 0.424);
  }
  m.box(paint, 0, 2.057, 0, 3.41, 0.162, 0.203);
  m.box(0x61442b, 0, 2.33, 0, 0.43, 0.55, 0.245);
  return m;
}

export function monument(kind: 'dog' | 'buddha' | 'moyai' | 'geta') {
  const m = new Model(),
    dog = kind === 'dog',
    c = dog ? 0x544f42 : bronze;
  m.box(0x89857c, 0, 0.19, 0, 2.54, 0.38, 1.94);
  m.box(0xb0a898, 0, 0.41, 0, 2.69, 0.105, 2.07);
  if (kind === 'geta') {
    for (const s of sides) {
      m.box(0x954028, 0.71 * s, 0.793, 0, 1.14, 0.34, 1.95);
      for (const z of sides) {
        m.box(0x81422c, 0.71 * s, 0.581, z * 0.61, 1.075, 0.296, 0.24);
        m.beam(0xd64624, [0.71 * s, 1.25, 0.59], [0.71 * s + 0.436 * z, 1, -0.47], 0.175);
      }
    }
  } else if (kind === 'moyai') {
    m.part(rock, 0x787867, 0, 1.53, 0, 1.96, 2.67, 1.68);
    m.box(0x655e51, 0, 1.57, 0.659, 0.34, 0.705, 0.44);
    for (const s of sides) m.box(0x3e3b34, s * 0.364, 1.964, 0.623, 0.434, 0.148, 0.187);
    m.box(0x54504a, 0, 1.084, 0.642, 0.843, 0.088, 0.1);
  } else if (dog) {
    m.box(0x747270, 0, 0.784, 0, 1.663, 0.668, 1.463);
    m.box(0xb09858, 0, 0.763, 0.737, 0.681, 0.29, 0.061);
    m.oval(c, 0, 1.842, 0, 1.07, 1.58, 0.91).rotation.x = 0.27;
    m.oval(c, 0, 2.77, 0.3, 1.09, 0.987, 0.908);
    m.oval(0x75644c, 0, 2.65, 0.764, 0.683, 0.482, 0.527);
    m.oval(0x272822, 0, 2.73, 0.984, 0.248, 0.177, 0.122);
    for (const s of sides) {
      m.part(cap, c, 0.351 * s, 3.213, 0.24, 0.44, 0.6, 0.39).rotation.z = -s * 0.23;
      m.oval(0x1f211b, 0.235 * s, 2.87, 0.699, 0.107, 0.089, 0.089);
      m.oval(c, 0.43 * s, 1.403, -0.2, 0.562, 0.631, 0.983);
      m.beam(c, [0.259 * s, 1.26, 0.472], [0.303 * s, 1.971, 0.34], 0.196);
      m.oval(c, 0.26 * s, 1.21, 0.517, 0.323, 0.243, 0.458);
    }
    m.part(new TorusGeometry(0.323, 0.112, 7, 12), c, 0.515, 1.643, -0.479, 1, 1, 1).rotation.y = Math.PI / 2;
  } else {
    m.oval(c, 0, 1.47, 0, 1.94, 1.912, 1.23);
    m.oval(c, 0, 0.931, 0.337, 2.75, 0.932, 1.74);
    m.oval(c, 0, 2.675, 0.11, 1.433, 1.514, 1.387);
    m.oval(0x264e48, 0, 3.171, 0.01, 1.577, 0.971, 1.41);
    m.oval(0x325e54, 0, 3.633, 0.012, 0.682, 0.521, 0.61);
    for (const s of sides) {
      m.oval(bronze, 0.712 * s, 2.596, 0.06, 0.238, 0.697, 0.438);
      m.box(0x214739, 0.281 * s, 2.719, 0.768, 0.312, 0.055, 0.033);
      m.oval(c, s * 0.854, 1.645, 0.227, 0.638, 1.198, 0.863).rotation.z = s * 0.216;
      m.oval(c, s * 0.271, 1.311, 0.862, 1.033, 0.368, 0.548);
    }
  }
  return m;
}

export function rocket() {
  const m = new Model();
  m.box(0x898d88, 0, 0.122, 0, 2.57, 0.24, 1.8);
  m.post(ivory, 0, 2.2, 0, 0.869, 4.08);
  for (const y of [0.473, 1.012, 2.782, 3.346, 4.064])
    m.post(y < 2 ? slate : 0xcc552e, 0, y, 0, 0.892, 0.141);
  for (const s of sides)
    for (const z of sides) m.beam(slate, [0.286 * s, 1.368, 0.289 * z], [0.712 * s, 0.21, 0.62 * z], 0.102);
  m.part(cap, ivory, 0, 4.843, 0, 0.913, 1.411, 0.913);
  return m;
}

export function shore(kind: 'cove' | 'sand' | 'beach' | 'island' | 'park' | 'spring') {
  const m = new Model();
  m.oval(0x208ca6, 0, 0.06, 0, 4.73, 0.186, 2.87);
  m.oval(0x43c4c3, 0, 0.151, -0.096, 4.238, 0.102, 2.271);
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI * (i / 16),
      x = 1.943 * Math.cos(a),
      z = -Math.sin(a);
    m.oval(0xf2d398, x, 0.168, z, 0.836, 0.22, 0.761);
    if (kind === 'cove' || kind === 'spring' || i % 7 === 0)
      m.part(rock, 0x6d7269, x, 0.314, z - 0.162, 0.53, 0.72 + 0.32 * Math.cos(i * 2), 0.572);
    if (kind === 'island' || kind === 'park' || (kind === 'beach' && i > 9))
      m.oval(i % 2 ? 0x648a3c : 0x86ae49, x, 0.377, z - 0.296, 0.78, 0.317 + 0.33 * Math.sin(a), 0.581);
    if (i % 3 === 0) m.box(0xe0fcf1, x * 0.781, 0.213, 0.572 + 0.22 * Math.sin(i), 0.389, 0.033, 0.051);
  }
  if (kind === 'spring')
    for (const i of [-1, 0, 1]) m.oval(0xb5ded7, i * 0.57, 0.539, 0.12, 0.22, 0.566, 0.24);
  return m;
}

export function reservoir(n: number) {
  const m = new Model();
  m.oval(0x347f97, 0, 0.09, 0, 4.6, 0.18, 2.54);
  const dam = n % 2 === 0,
    green = n === 1 || n === 7;
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.275,
      z = -0.694 + Math.sin(i * n * 0.813) * 0.291;
    const h = 0.479 + 0.475 * Math.sin(i * 0.655 + n) ** 2;
    m.part(rock, green ? 0x629151 : 0x617c51, x, h * 0.5, z, 0.867, h, 0.964);
    if (i % 3 === 1) m.oval(0x355f40, x, 0.721, z, 0.494, 0.72, 0.547);
    if (dam) {
      const edge = 0.281 + x * x * 0.105;
      m.box(i % 2 ? 0x9b9d96 : 0xaeb1af, x, 0.649, edge, 0.277, 1.137, 0.52);
      m.box(ivory, x, 1.219, edge, 0.28, 0.093, 0.615);
      if (i % 4 === 0) m.box(glass, x, 1.354, edge, 0.268, 0.174, 0.426);
    }
  }
  if (dam) m.box(0x68bfca, 0, 0.558, 0.631, 0.64, 0.961, 0.183).rotation.x = -0.288;
  else
    for (const x of [-0.806, 0.147, 1.13]) m.box(0xa2e8e3, x, 0.191, 0.53 + 0.327 * x, 0.435, 0.027, 0.075);
  return m;
}
