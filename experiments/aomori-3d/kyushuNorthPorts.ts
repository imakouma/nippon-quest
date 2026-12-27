import { ConeGeometry, CylinderGeometry, TorusGeometry } from 'three';
import { Model, sides, ivory, glass, slate, silver } from './model';

const spire = new ConeGeometry(0.5, 1, 8);
const rose = new TorusGeometry(0.5, 0.065, 6, 12);
const gold = 0xf5bc49,
  jade = 0x367e77,
  charcoal = 0x3c3b40,
  brick = 0xaf5237;

// Three joined reflective faces, with the public observation deck set between two bands.
export function fukuokaTower() {
  const m = new Model();
  m.box(0x938e80, 0, 0.084, 0, 2.4, 0.168, 1.96);
  m.box(glass, 0, 0.33, 0, 2.02, 0.42, 1.51);
  m.box(silver, 0, 0.57, 0, 2.16, 0.097, 1.63);
  for (let j = 0; j < 3; j++) {
    const face = new Model();
    face.rotation.y = (j * Math.PI * 2) / 3;
    face.box([0x427c99, 0x205375, 0x559db0][j]!, 0, 2.64, 0.396, 1.414, 4.68, 0.046).name = 'mirror';
    for (let i = -3; i <= 3; i++)
      face.box(i === 3 ? ivory : 0x92bbca, i * 0.231, 2.65, 0.42, 0.025, 4.68, 0.023);
    for (let i = 1; i <= 17; i++) face.box(0x9fd0dc, 0, 0.53 + i * 0.246, 0.424, 1.414, 0.014, 0.02);
    face.box(glass, 0, 3.946, 0.435, 1.49, 0.355, 0.05);
    for (const s of sides) face.box(silver, 0, 3.946 + s * 0.195, 0.461, 1.57, 0.046, 0.101);
    for (let i = -3; i <= 3; i++) face.box(0x8eb5c8, i * 0.19, 3.943, 0.47, 0.034, 0.348, 0.033);
    face.box(ivory, 0, 4.98, 0.416, 1.433, 0.066, 0.065);
    m.add(face);
  }
  m.part(new CylinderGeometry(0.842, 0.842, 0.07, 3).rotateY(Math.PI), silver, 0, 4.96, 0);
  for (let i = 0; i < 5; i++)
    m.post(i % 2 ? ivory : 0xc52e26, 0, 5.085 + i * 0.164, 0, 0.119 - i * 0.017, 0.166);
  return m;
}

export function opam() {
  const m = new Model();
  m.box(0x918782, 0, 0.103, 0, 4.9, 0.206, 2.41);
  m.box(glass, 0, 1.142, 0, 4.54, 1.905, 2.119);
  for (const s of sides) {
    const z = s * 1.075;
    m.box(0xf5d296, 0, 1.604, z, 4.6, 0.992, 0.067).name = 'lattice';
    for (let i = -9; i <= 9; i++) m.box(0x8cacaf, 0.232 * i, 0.625, z, 0.028, 0.835, 0.067);
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.501;
      for (const a of sides) {
        m.beam(0xb78546, [x + a * 0.256, 1.108, z * 1.038], [x - a * 0.251, 2.1, z * 1.038], 0.058);
        m.beam(ivory, [x + a * 0.245, 1.626, z * 1.046], [x, 2.1, z * 1.046], 0.036);
      }
    }
    m.box(0xdcb478, s * 2.264, 1.596, 0, 0.121, 1, 2.187);
  }
  m.box(ivory, 0, 1.093, 0, 4.789, 0.101, 2.281);
  m.box(ivory, 0, 2.112, 0, 4.811, 0.119, 2.243);
  for (const i of [-1, 0, 1]) m.oval(0x9ebbbd, i * 1.33, 2.171, 0, 1.09, 0.124, 0.849);
  return m;
}

type Church =
  | 'oura'
  | 'urakami'
  | 'hirado'
  | 'dozaki'
  | 'mizunoura'
  | 'aosagaura'
  | 'kashiragashima'
  | 'gorin'
  | 'sakitsu'
  | 'oe';
export function church(style: Church) {
  const m = new Model(),
    twin = style === 'urakami' || style === 'oe';
  const wall = {
    oura: ivory,
    urakami: brick,
    hirado: 0x97c2a1,
    dozaki: 0xb1533a,
    mizunoura: ivory,
    aosagaura: 0xac5039,
    kashiragashima: 0xada394,
    gorin: 0x915e37,
    sakitsu: 0x898784,
    oe: 0xf3dfb7,
  }[style];
  const roof = style === 'oura' || style === 'urakami' || style === 'hirado' ? jade : slate;
  const trim = wall === ivory ? 0xbca885 : ivory;
  const gothic = style !== 'gorin',
    tall = style === 'oura' || style === 'hirado' || style === 'sakitsu';
  m.box(0x878379, 0, 0.08, 0, 3.27, 0.16, 3.14);
  m.box(wall, 0, 0.924, 0, 2.62, 1.54, 2.68);
  const window = (wing: Model, x: number, y: number, z: number, w: number, h: number) => {
    wing.box(trim, x, y, z, w + 0.091, h + 0.033, 0.066);
    wing.oval(trim, x, y + h / 2, z, w + 0.09, w + 0.09, 0.068);
    wing.box(glass, x, y, z + 0.025, w, h, 0.055);
    wing.oval(glass, x, y + h / 2, z + 0.026, w, w, 0.056);
    wing.box(0xd4aa6a, x, y + 0.069, z + 0.063, 0.025, h + 0.119, 0.024);
  };
  for (const s of sides) {
    const wing = new Model();
    wing.rotation.y = (s * Math.PI) / 2;
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.505;
      window(wing, x, 0.897, 1.325, 0.223, 0.69);
      wing.box(trim, x - 0.25, 0.79, 1.344, 0.095, 1.362, 0.18);
    }
    m.add(wing);
    m.box(roof, s * 0.692, 2.022, 0, 1.665, 0.116, 3.01).rotation.z = -s * 0.542;
    m.box(trim, s * 0.693, 2.012, 1.476, 1.67, 0.139, 0.114).rotation.z = -s * 0.542;
    window(m, s * 0.87, 0.94, 1.348, 0.298, 0.758);
  }
  for (let k = 0; k < 8; k++) m.box(wall, 0, 1.706 + k * 0.094, 0, 2.45 - 0.31 * k, 0.095, 2.67);
  m.box(roof, 0, 2.46, 0, 0.167, 0.172, 3.09);
  m.box(0x553823, 0, 0.604, 1.63, 0.59, 0.97, 0.659);
  m.oval(0x553823, 0, 1.073, 1.714, 0.59, 0.597, 0.493);
  m.box(trim, 0, 0.662, 1.97, 0.041, 1.02, 0.037);
  for (let i = 0; i < 3; i++) m.box(0xbab2a5, 0, 0.051 + i * 0.084, 2.096 - i * 0.13, 1.05, 0.099, 0.277);
  const crown = tall ? 3.21 : twin ? 2.29 : 2.744;
  if (gothic)
    for (const x of twin ? [-1.114, 1.114] : [0]) {
      const width = twin ? 0.59 : 0.873;
      m.box(wall, x, 0.73 + crown / 2, 1.533, width, crown - 1.46, 0.757);
      for (const s of sides)
        m.box(trim, x + width * s * 0.423, 0.796 + crown / 2, 1.917, 0.094, crown - 1.529, 0.106);
      window(m, x, crown - 0.367, 1.922, 0.199, 0.368);
      m.box(trim, x, crown, 1.528, width + 0.155, 0.115, 0.942);
      m.part(
        spire,
        roof,
        x,
        crown + (tall ? 0.659 : 0.329),
        1.528,
        width + 0.196,
        tall ? 1.352 : 0.677,
        1.038,
      );
    }
  const z = twin || !gothic ? 1.469 : 1.942;
  m.oval(glass, 0, 1.797, z, 0.477, 0.477, 0.101);
  m.part(rose, trim, 0, 1.797, z + 0.044, 0.498, 0.498, 0.48);
  for (let i = 0; i < 4; i++)
    m.box(gold, 0, 1.797, z + 0.099, 0.029, 0.451, 0.023).rotation.z = (i * Math.PI) / 4;
  const y = gothic && !twin ? crown + (tall ? 1.369 : 0.723) : 2.677;
  m.box(gold, 0, y, 1.485, 0.065, 0.415, 0.058).name = 'cross';
  m.box(gold, 0, y + 0.049, 1.485, 0.269, 0.054, 0.062);
  return m;
}

export function dejima() {
  const m = new Model();
  m.deck(
    0x82796a,
    [
      [-2.7, -1.47],
      [2.7, -1.47],
      [2.775, 0.897],
      [1.311, 1.348],
      [0, 1.493],
      [-1.311, 1.348],
      [-2.775, 0.897],
    ],
    0,
    0.224,
  );
  m.box(0xffe6ba, 0, 1.181, -0.214, 4.55, 1.934, 1.931);
  for (const s of sides)
    m.box(slate, 0, 2.517, -0.204 + s * 0.62, 5.314, 0.138, 1.465).rotation.x = s * 0.483;
  m.box(slate, 0, 2.885, -0.204, 5.353, 0.132, 0.197);
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.634;
    for (const y of [0.732, 1.663]) {
      m.box(0x345d51, x, y, 0.769, 0.425, 0.649, 0.073);
      m.box(glass, x, y, 0.811, 0.293, 0.52, 0.045);
      m.box(ivory, x, y, 0.846, 0.033, 0.539, 0.033);
      m.box(ivory, x, y, 0.846, 0.294, 0.033, 0.032);
    }
  }
  m.box(0x915c3a, 0, 1.219, 0.992, 4.85, 0.077, 0.523).name = 'veranda';
  m.box(jade, 0, 1.599, 1.235, 4.869, 0.052, 0.062);
  for (let i = -4; i <= 4; i++) m.box(0x456b51, i * 0.59, 1.222, 1.23, 0.079, 2.01, 0.075);
  for (let i = -15; i <= 15; i++) m.box(jade, i * 0.156, 1.401, 1.235, 0.036, 0.377, 0.047);
  return m;
}

export function hashima() {
  const m = new Model();
  m.deck(
    0x585957,
    [
      [-2.862, 0.467],
      [-2.13, -1.04],
      [1.718, -1.152],
      [2.676, -0.603],
      [2.936, 0.416],
      [1.104, 1.036],
      [-1.892, 1.114],
    ],
    0,
    0.317,
  );
  for (const [x, z, height, width] of [
    [-1.623, -0.13, 1.348, 1.334],
    [-0.078, -0.52, 1.753, 1.497],
    [1.444, -0.196, 1.208, 1.407],
    [0.112, 0.448, 0.969, 2.005],
  ] as const) {
    m.box(0x928a7b, x, 0.266 + height / 2, z, width, height, 0.708).name = 'ruin';
    m.box(0x66615c, x, height + 0.274, z, width + 0.03, 0.082, 0.73);
    for (let i = 0; i < height - 0.23; i += 0.237)
      for (let j = 0; j < width - 0.128; j += 0.206)
        m.box(charcoal, x - width / 2 + 0.132 + j, 0.422 + i, z + 0.36, 0.135, 0.143, 0.036);
    for (const s of sides) m.box(0x6f6756, x + s * width * 0.429, height + 0.39, z, 0.063, 0.2, 0.588);
  }
  m.post(0x725044, 2.324, 1.029, -0.164, 0.141, 1.607);
  return m;
}
