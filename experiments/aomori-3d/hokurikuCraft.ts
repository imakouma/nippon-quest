import { CylinderGeometry, ConeGeometry, TorusGeometry, DodecahedronGeometry } from 'three';
import { Model, glass, ivory, sides, slate } from './model';

const hip = new CylinderGeometry(0.243, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
const fading = new CylinderGeometry(0.489, 0.388, 1, 20);
const ring = new TorusGeometry(0.5, 0.018, 5, 24).rotateX(Math.PI / 2);
const cone = new ConeGeometry(0.5, 1, 5);
const rock = new DodecahedronGeometry(0.5);
const wood = 0x884c31,
  dark = 0x462920,
  leaf = 0x517f44;

export function tarai() {
  const m = new Model();
  m.oval(0x2c9ba6, 0, 0.083, 0.03, 4.337, 0.229, 2.36);
  for (let i = 0; i < 6; i++)
    m.oval(0x81d6d5, 1.639 * Math.cos(i * 2.47), 0.162, 0.823 * Math.sin(i * 2.47), 0.476, 0.055, 0.163);
  m.part(fading, 0xb87b40, 0, 0.657, 0, 2.449, 1.054, 2.139);
  m.post(0x725133, 0, 1.193, 0, 2.151, 0.063).scale.z *= 0.864;
  for (let i = 0; i < 22; i++) {
    const a = (i * Math.PI) / 11;
    m.beam(
      i % 3 ? 0xcf9051 : 0xb77442,
      [0.936 * Math.cos(a), 0.185, 0.823 * Math.sin(a)],
      [1.192 * Math.cos(a), 1.233, 1.034 * Math.sin(a)],
      0.085,
      0.091,
    );
  }
  for (const [y, d] of [
    [0.383, 2.032],
    [0.844, 2.265],
    [1.175, 2.433],
  ] as const)
    m.part(ring, 0x674b35, 0, y, 0, d, d, d * 0.871);
  m.box(0xe5b568, 0, 1.244, -0.284, 2.163, 0.097, 0.495);
  m.beam(wood, [1.628, 0.214, 0.721], [0.168, 2.413, 0.219], 0.084);
  m.beam(0xcea06a, [1.68, 0.127, 0.743], [1.254, 0.776, 0.587], 0.202, 0.075);
  return m;
}

export function village(
  kind: 'snow' | 'port' | 'tea' | 'kaga' | 'merchant' | 'straw' | 'inn' | 'shukunegi' | 'salmon' | 'market',
) {
  const m = new Model(),
    thatch = kind === 'straw';
  const count = kind === 'shukunegi' || kind === 'salmon' ? 1 : kind === 'kaga' || kind === 'inn' ? 2 : 3;
  const pal =
    kind === 'tea'
      ? [0x904c2f, 0xa25a40, 0x72412c]
      : kind === 'port'
        ? [0x986343, 0x674330, 0xc09268]
        : [0xf2d29c, 0xffedce, 0xdab885];
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) * 0.5) * 2.229;
    const z = (i % 2) * -0.262;
    const h = thatch ? 1.034 : 2.217 + (i % 2) * 0.282;
    const tint = pal[i]!;
    const one = new Model();
    one.box(0x77716a, 0, 0.079, 0, 2.063, 0.16, 2.373);
    if (kind === 'shukunegi') {
      one.deck(
        0x94532d,
        [
          [-1, -1.14],
          [1, -1.14],
          [1, 0.37],
          [0.284, 1.635],
          [-0.284, 1.635],
          [-1, 0.37],
        ],
        0.135,
        h,
      );
      for (const s of sides) {
        for (let j = 0; j < 8; j++)
          one.box(dark, (0.327 + j * 0.088) * s, 1.251, 1.591 - j * 0.154, 0.045, 2.206, 0.063);
        one.beam(dark, [s * 0.254, 2.335, 1.664], [s * 1.052, 2.335, 0.312], 0.106);
      }
    } else one.box(tint, 0, h / 2 + 0.131, 0, 1.978, h, 2.269);
    for (const s of sides) {
      const side = s * 1.159;
      for (const dx of [-0.917, 0, 0.917]) one.box(dark, dx, h / 2 + 0.113, side, 0.083, h, 0.093);
      for (const y of thatch ? [0.663] : [0.652, h - 0.349]) {
        one.box(glass, 0, y, side, 1.581, 0.709, 0.079);
        for (let j = -5; j <= 5; j++)
          one.box(kind === 'tea' ? 0xc98e5d : wood, j * 0.156, y, side + s * 0.066, 0.052, 0.769, 0.065);
      }
      if (!thatch) {
        one.box(dark, 0, 1.177, side, 2.062, 0.125, 0.145);
        one.box(
          kind === 'market' ? 0xad3327 : slate,
          0,
          1.332,
          side + s * 0.161,
          2.114,
          0.083,
          0.566,
        ).rotation.x = s * 0.363;
      }
      for (let j = -2; j <= 2; j++) one.box(wood, s * 0.995, h / 2 + 0.122, j * 0.426, 0.054, h, 0.057);
      if (thatch) {
        one.box(0xb58649, s * 0.559, 1.989, 0, 2.527, 0.243, 2.667).rotation.z = -s * 1.06;
        for (let j = -4; j <= 4; j++)
          one.beam(0xcba566, [s * 1.127, 0.952, j * 0.287], [0, 3.162, j * 0.287], 0.083);
        one.box(glass, 0, 1.81, s * 1.119, 0.604, 0.423, 0.054);
        one.beam(dark, [s * 1.059, 1.01, 1.234], [-s * 0.115, 3.411, 1.234], 0.113);
      } else {
        one.box(kind === 'snow' ? 0xecf6fd : slate, 0, h + 0.394, s * 0.642, 2.221, 0.185, 1.483).rotation.x =
          s * 0.421;
      }
    }
    if (thatch) {
      one.box(0x98673e, 0, 1.656, 0, 1.356, 1.171, 2.198);
      one.box(wood, 0, 2.326, 0, 0.78, 0.814, 2.198);
    }
    one.box(
      thatch ? dark : 0x293b49,
      0,
      thatch ? 3.17 : h + 0.706,
      0,
      thatch ? 0.294 : 2.229,
      0.136,
      thatch ? 2.803 : 0.141,
    );
    if (kind === 'salmon') {
      one.box(wood, 0, 1.317, 1.674, 2.109, 0.101, 0.162);
      for (let j = -3; j <= 3; j++) {
        const x = j * 0.274;
        one.oval(j % 2 ? 0xa96845 : 0xca835b, x, 0.831, 1.682, 0.176, 0.832, 0.166);
        one.part(cone, 0x7e4433, x, 1.212, 1.679, 0.204, 0.218, 0.182).rotation.x = Math.PI;
      }
    }
    if (kind === 'tea' || kind === 'inn' || kind === 'kaga') {
      one.oval(0xcb302a, 0.735, 1.149, 1.623, 0.271, 0.417, 0.274);
      one.post(0x372522, 0.735, 1.397, 1.622, 0.19, 0.094);
    }
    if (kind === 'snow') {
      for (const dx of sides) one.post(wood, 0.831 * dx, 0.659, 1.754, 0.089, 1.249);
      one.box(ivory, 0, 1.351, 1.627, 2.218, 0.172, 0.93).rotation.x = 0.168;
    }
    one.position.set(x, 0, z);
    m.add(one);
  }
  return m;
}

export function spaFootbath() {
  const m = new Model();
  m.box(0x94785c, 0, 0.096, 0, 4.55, 0.192, 2.429);
  m.box(0x64bbbe, 0, 0.179, 0, 3.982, 0.139, 1.341);
  for (const s of sides) {
    m.box(0xdb9e5d, 0, 0.357, s * 0.763, 4.088, 0.214, 0.291);
    for (const x of [-1.899, -0.668, 0.668, 1.899]) m.post(wood, x, 1.054, s * 1.006, 0.129, 1.844);
    m.box(dark, 0, 1.897, s * 1.012, 4.398, 0.197, 0.135);
    m.box(slate, 0, 2.322, 0.698 * s, 4.761, 0.194, 1.591).rotation.x = s * 0.432;
    for (let i = -9; i <= 9; i++)
      m.box(0x718187, i * 0.242, 2.415, s * 0.701, 0.044, 0.055, 1.582).rotation.x = s * 0.432;
  }
  m.box(0x33454c, 0, 2.692, 0, 4.827, 0.134, 0.181);
  for (const x of [-1.152, 1.152]) {
    m.post(0xbdb09f, x, 0.584, 0, 0.451, 0.776);
    m.oval(0xb3e0da, x, 0.973, 0, 0.387, 0.058, 0.396);
  }
  return m;
}

export function gardenBridge(kind: 'tenmon' | 'bandai' | 'gallery' | 'red' | 'timber') {
  const m = new Model();
  const covered = kind === 'gallery';
  const cream = 0xdfd2b5;
  const post = kind === 'red' ? 0xb33623 : kind === 'timber' || covered ? wood : slate;
  const deck = kind === 'bandai' ? 0xada18d : kind === 'tenmon' ? 0x819593 : 0xbb8052;
  m.oval(0x338fa9, 0, 0.092, 0, 6.366, 0.196, 2.634);
  m.box(deck, 0, 1.096, 0, 5.992, 0.183, 1.086);
  for (const s of sides) {
    for (let i = -12; i <= 12; i++) m.post(post, i * 0.237, 1.332, s * 0.482, 0.043, 0.373);
    m.box(post, 0, 1.534, s * 0.487, 5.973, 0.063, 0.061);
    if (covered) {
      for (let i = -4; i <= 4; i++) m.box(wood, i * 0.688, 1.699, 0.489 * s, 0.116, 1.119, 0.114);
      m.box(0xddd6bc, 0, 1.785, 0.461 * s, 5.584, 0.89, 0.043);
      m.box(slate, 0, 2.354, 0.372 * s, 6.07, 0.125, 0.91).rotation.x = s * 0.528;
    }
  }
  for (const x of [-2.764, -1.829, -0.92, 0, 0.92, 1.829, 2.764])
    m.box(kind === 'bandai' ? 0xa49a86 : post, x, 0.581, 0, 0.157, 0.991, 0.919);
  if (kind === 'tenmon') {
    for (const s of sides) {
      const x = s * 1.997;
      m.box(0xa36a53, x, 1.37, 0, 0.762, 2.632, 1.15);
      m.box(glass, x, 2.648, 0, 0.881, 0.459, 1.228);
      m.box(cream, x, 2.941, 0, 0.943, 0.137, 1.304);
      m.box(0x386f64, x, 3.085, 0, 0.812, 0.221, 1.145);
      for (const z of sides) m.box(ivory, x, 1.449, z * 0.582, 0.152, 1.869, 0.042);
    }
    m.box(0xd44536, 0, 2.547, 0, 3.377, 0.042, 0.047);
  } else if (kind === 'bandai') {
    for (let i = -3; i < 3; i++)
      for (let j = 0; j < 9; j++) {
        const a = (j * Math.PI) / 8;
        m.box(
          cream,
          (i + 0.5) * 0.92 + 0.423 * Math.cos(a),
          0.364 + 0.593 * Math.sin(a),
          0,
          0.191,
          0.141,
          0.952,
        ).rotation.z = a;
      }
    for (let i = -3; i <= 3; i++)
      for (const s of sides) {
        m.post(slate, i * 0.919, 1.591, 0.491 * s, 0.063, 0.902);
        m.oval(ivory, i * 0.919, 2.013, 0.491 * s, 0.159, 0.204, 0.163);
      }
  }
  return m.bridgeEnds(2.996, 1.187, 1.01);
}

export function castleAnnex(kind: 'wall' | 'longhouse' | 'gate' | 'stage') {
  const m = new Model();
  const earth = kind === 'wall',
    open = kind === 'gate' || kind === 'stage';
  const w = kind === 'longhouse' ? 5.98 : 4.252;
  m.box(0x887e70, 0, 0.208, 0, w, 0.416, 1.741);
  if (!open) m.box(earth ? 0xdba561 : ivory, 0, 1.008, 0, w - 0.102, 1.266, 1.343);
  if (kind === 'stage') m.box(0xba844c, 0, 1.172, -0.694, 2.681, 1.61, 0.108);
  if (kind === 'gate') m.box(ivory, 0, 2.416, 0, 3.827, 0.849, 1.574);
  for (const s of sides) {
    if (!open) {
      for (let j = -5; j <= 5; j++)
        m.box(
          earth ? 0xbd844c : glass,
          (j * w) / 11.41,
          1.263,
          s * 0.687,
          earth ? 0.036 : 0.196,
          earth ? 1.132 : 0.387,
          0.072,
        );
    } else {
      m.box(dark, s * 1.395, 1.295, 0, 0.296, 1.934, 1.701);
      m.box(wood, 1.669 * s, 1.117, 0.23, 0.198, 1.632, 1.501);
      m.box(wood, 0, 1.866, s * 0.651, 3.711, 0.17, 0.159);
    }
    if (kind === 'gate') {
      for (let i = -3; i <= 3; i++) m.box(glass, i * 0.476, 2.428, s * 0.796, 0.147, 0.326, 0.038);
    }
  }
  const y = kind === 'gate' ? 2.936 : open ? 2.193 : 1.721;
  m.part(hip, slate, 0, y + 0.226, 0, w + 0.251, 0.592, 2.138);
  m.box(0x26353d, 0, y + 0.569, 0, w * 0.466, 0.112, 0.113);
  if (earth)
    for (const s of sides) {
      m.post(wood, s * 1.691, 1.517, -0.551, 0.155, 2.72);
      for (let i = 0; i <= 3; i++)
        m.part(
          rock,
          leaf,
          s * (1.533 + 0.389 * Math.sin(i * 2.315)),
          2.675 + i * 0.16,
          -0.548 + 0.25 * Math.cos(i),
          0.879,
          0.689,
          0.944,
        );
    }
  return m;
}
