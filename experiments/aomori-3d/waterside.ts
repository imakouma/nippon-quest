import * as T from 'three';
import { Model, sides } from './model';

const boulder = new T.DodecahedronGeometry(0.5);
const cone = new T.CylinderGeometry(0.08, 0.5, 1, 8);
const shelf = new T.CylinderGeometry(0.46, 0.5, 1, 6);
const foam = 0xe2f8f2;

// Reuse one irregular shoreline for successive shallow contours. Tiny height
// differences leave the water practically level and keep the layers distinct.
const shore = new T.Shape();
for (let i = 0; i < 36; i++) {
  const a = (i * Math.PI) / 18,
    r = 0.5 + 0.026 * Math.sin(a * 4) + 0.015 * Math.cos(a * 7);
  const x = r * Math.cos(a),
    z = r * Math.sin(a);
  if (i === 0) shore.moveTo(x, z);
  else shore.lineTo(x, z);
}
const pool = new T.ExtrudeGeometry(shore, { depth: 1, bevelEnabled: false });
pool.rotateX(-Math.PI / 2);

function rock(m: Model, x: number, z: number, w: number, h: number, moss = false) {
  const yaw = x * 9 + z * 4;
  m.part(boulder, Math.cos(yaw) > 0.2 ? 0x7a7467 : 0x625e55, x, h * 0.46, z, w, h, w * 0.85).rotation.y = yaw;
  if (moss)
    m.part(boulder, 0x6b992f, x - 0.034, h * 0.807, z, w * 0.91, h * 0.439, w * 0.72).rotation.y = yaw;
}

function tree(m: Model, x: number, z: number, h: number, sakura = false, base = 0.08) {
  m.post(0x83523b, x, base + h * 0.295, z, h * 0.114, h * 0.59);
  if (sakura) {
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI) / 2;
      const d = i === 4 ? 0 : 0.196 * h;
      m.part(
        boulder,
        i === 4 ? 0xffc4d2 : i % 2 ? 0xf497ae : 0xf7aec7,
        x + d * Math.sin(a),
        base + h * (i === 4 ? 0.81 : 0.644),
        z + d * Math.cos(a),
        0.587 * h,
        0.556 * h,
        0.552 * h,
      );
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const w = h * (0.63 - i * 0.124);
      m.part(
        cone,
        [0x195941, 0x277549, 0x50923b][i]!,
        x,
        base + h * (0.44 + 0.185 * i),
        z,
        w,
        h * 0.49,
        w,
      ).rotation.y = i;
    }
  }
}

function lake(kind: 'aoike' | 'ashinoko' | 'towada' | 'usori') {
  const m = new Model();
  const tones = {
    aoike: [0x5ddab5, 0x27bbb8, 0x1d92bf, 0x0d6ba9, 0x13499e, 0x13337a],
    ashinoko: [0x92dac4, 0x76cebe, 0x5cbbbe, 0x45a8c2, 0x348cba, 0x377fba],
    towada: [0x70d7c8, 0x3fc2cc, 0x299bbc, 0x2776ab, 0x1e659a, 0x17598d],
    usori: [0xc2ece0, 0xace5d8, 0x8bdad5, 0x66c9cd, 0x59bfcc, 0x48b3bb],
  }[kind];
  const white = kind === 'usori',
    pink = kind === 'ashinoko';
  m.part(pool, white ? 0xf1e7d4 : 0x779445, 0, 0, 0, 3.87, 0.044, 2.18);
  m.part(pool, white ? 0xfaf4df : 0xb9b880, 0, 0.04, 0, 3.67, 0.019, 1.95);
  for (let i = 0; i < tones.length; i++) {
    m.part(
      pool,
      tones[i]!,
      i * 0.032,
      0.053 + i * 0.005,
      -i * 0.018,
      3.42 - i * 0.378,
      0.012,
      1.827 - i * 0.184,
    ).rotation.y = 0.028 * i;
  }
  for (let j = 0; j < 27; j++) {
    const a = (j * 2 * Math.PI) / 27;
    const x = Math.sin(a) * 1.713,
      z = Math.cos(a) * 0.94;
    const w = 0.235 + 0.119 * Math.cos(3 * a);
    if (white) {
      const h = 0.18 + (j % 4) * 0.113;
      if (z < -0.24) m.part(boulder, j % 2 ? 0xe0cfb5 : 0xcab9a8, x, h * 0.47, z, w, h, w);
    } else {
      rock(m, x, z, w + 0.092, 0.173 + 0.09 * Math.sin(a * 5), j % 3 !== 0);
      if (z < 0.161 && j % 2 === 0) tree(m, x, z, 0.59 + 0.22 * Math.sin(j * 4.6), pink);
    }
  }
  if (kind === 'towada') {
    // Raised wooded headland of Nakayama, connected at the south-west bank.
    for (let i = 0; i < 6; i++) {
      const x = -0.825 + i * 0.209,
        z = 0.846 - i * 0.179;
      m.part(boulder, 0x526b40, x, 0.173, z, 0.768, 0.363, 0.529);
      m.part(boulder, 0x7bb43e, x, 0.227, z, 0.703, 0.236, 0.489);
      tree(m, x, z, 0.317 + 0.103 * Math.cos(i), false, 0.281);
    }
  } else if (pink) {
    for (let i = 0; i < 3; i++) m.box(0x9a623c, -1.47 + i * 0.16, 0.11, 0.333, 0.148, 0.05, 0.469);
    for (const side of sides) m.post(0x6c452c, -1.126, 0.16, 0.333 + side * 0.178, 0.058, 0.149);
  } else if (white) {
    for (let i = 0; i < 4; i++)
      m.oval(0xfff9eb, -0.77, 0.117 + 0.091 * i, 0.841, 0.452 - i * 0.079, 0.117, 0.362 - i * 0.068);
  }
  for (let i = 0; i < 9; i++) {
    const x = Math.sin(i * 5) * 1.14,
      z = Math.cos(i * 2.56) * 0.5;
    m.oval(i % 3 ? 0x7ecfdc : foam, x, 0.089, z, 0.115 + 0.053 * (i % 3), 0.012, 0.03);
  }
  return m;
}

function stream(kind: 'gorge' | 'ashura' | 'outlet') {
  const m = new Model();
  const outlet = kind === 'outlet',
    fast = kind === 'ashura';
  const channel = (t: number) => 0.604 * Math.sin(t * 4.98 - 0.51) + (outlet ? 0.31 : 0);
  const width = (t: number) => (outlet ? 1.56 - t * 1.16 : 0.7 + 0.121 * Math.cos(t * 9));
  m.part(pool, 0x577c39, 0, 0, 0, 3.63, 0.038, 2.16);
  for (let band = 0; band < 4; band++) {
    const outline: [number, number][] = [];
    for (const side of sides)
      for (let i = 0; i <= 18; i++) {
        const t = (side === 1 ? i : 18 - i) / 18;
        const w = (width(t) + 0.048 * Math.sin(t * 23 + side)) * (1 - 0.208 * band);
        outline.push([channel(t) + side * w, 2.02 * t - 1.01]);
      }
    m.deck([0x9dd7b6, 0x65ceb9, 0x38aaa0, 0x238a91][band]!, outline, 0.032 + band * 0.009, 0.018);
  }
  for (const s of sides)
    for (let j = 0; j <= 10; j++) {
      const t = j / 10,
        z = 2 * t - 1;
      const x = channel(t) + s * (width(t) + 0.062 * Math.cos(j * 2));
      rock(m, x, z, 0.34 + (j % 3) * 0.137, 0.25 + 0.144 * Math.cos(3 * j), true);
      if (j % 3 === 1 || (j === 6 && s === -1))
        tree(m, x + s * 0.218, z, 0.718 + 0.281 * Math.sin(j * 2 + s));
    }
  const count = fast ? 8 : 3;
  for (let j = 0; j < count; j++) {
    const t = (j + 1) / (count + 1),
      z = 2 * t - 1;
    const x = channel(t) + Math.sin(5 * j + 0.35) * width(t) * 0.52;
    rock(m, x, z, 0.269 + 0.103 * Math.sin(j * 3), 0.199 + 0.067 * Math.cos(j * 2), !fast);
    for (const side of sides) {
      const a = x + side * 0.129;
      m.oval(foam, a, 0.091, z + 0.067, 0.128, 0.052, 0.215);
      m.oval(
        0xb7f2e4,
        a + 0.112 * Math.cos(t * 4.98 - 0.51),
        0.086,
        z + 0.212,
        0.047,
        0.026,
        fast ? 0.341 : 0.171,
      ).rotation.y = 0.79 * Math.cos(t * 4.98 - 0.51);
    }
  }
  if (outlet) {
    for (let j = 0; j < 7; j++)
      m.box(j % 2 ? 0x9d774e : 0xbe925a, -1.33 + 0.17 * j, 0.158, -0.514, 0.16, 0.084, 0.436);
    for (const s of sides) m.post(0x674830, -0.312, 0.181, -0.514 + s * 0.167, 0.059, 0.321);
  }
  return m;
}

function beach(kind: 'shelf' | 'dunes' | 'lawn') {
  const m = new Model();
  const rockShelf = kind === 'shelf',
    lawn = kind === 'lawn';
  // Two intersecting crescent shapes, with wet sand between beach and surf.
  m.part(pool, 0x389cb7, 0, 0, 0, 3.78, 0.039, 2.03);
  m.part(pool, 0x50c5c2, 0, 0.032, 0.16, 3.72, 0.018, 1.848);
  m.part(pool, 0x8ae3d0, 0, 0.046, 0.274, 3.642, 0.017, 1.78);
  const crest = (x: number) => 0.224 - 0.171 * x * x + 0.037 * Math.sin(x * 6.1);
  for (const [y, color] of [
    [0.056, 0xfff9db],
    [0.073, 0xcda969],
    [0.087, lawn ? 0x8fc444 : rockShelf ? 0x938673 : 0xf9da99],
  ] as const) {
    const outline: [number, number][] = [];
    for (let j = -16; j <= 16; j++) {
      const x = j * 0.104;
      outline.push([x, crest(x) + (y - 0.056) * 5.5]);
    }
    outline.push(
      [1.456, 0.652],
      [0.96, 0.99],
      [0.324, 1.094],
      [-0.42, 1.057],
      [-1.22, 0.856],
      [-1.61, 0.469],
    );
    m.deck(color, outline, y, 0.019);
  }
  for (let j = -7; j <= 7; j++) {
    const x = 0.224 * j,
      z = crest(x) - 0.097;
    m.oval(foam, x, 0.074, z + 0.048 * Math.sin(j * 2), 0.178, 0.035, 0.056).rotation.y = x * 0.31;
    if (rockShelf) {
      for (let k = 0; k < 3; k++) {
        const top = 0.122 + 0.036 * (Math.sin(j * 4 + k) + 1) + k * 0.026;
        m.part(
          shelf,
          [0x8b7b69, 0xb2a590, 0x756858][(j + 8 + k) % 3]!,
          x,
          top / 2,
          z + 0.243 * k,
          0.356,
          top,
          0.397,
        ).rotation.y = 0.137 * Math.sin(j);
      }
    } else if (lawn) {
      if (j % 3 === 0) rock(m, x, z + 0.146, 0.39, 0.351, true);
      for (let k = 0; k < 3; k++)
        m.part(
          cone,
          k === 2 ? 0xb3d445 : 0x7db632,
          x + 0.07 * k,
          0.179,
          z + 0.536 + 0.066 * Math.cos(j),
          0.07,
          0.226,
          0.061,
        ).rotation.z = 0.46 * (1 - k);
    } else {
      m.oval(0xffebbb, x, 0.115, z + 0.374 + 0.106 * Math.sin(2 * j), 0.109, 0.027, 0.053);
    }
  }
  if (rockShelf) {
    rock(m, -1.36, 0.28, 0.637, 0.485);
    rock(m, -1.03, 0.496, 0.384, 0.298);
  } else {
    for (const side of sides) {
      rock(m, side * 1.442, 0.28, 0.611, 0.439, lawn);
      tree(m, side * 1.421, 0.44, lawn ? 0.653 : 0.472);
    }
  }
  return m;
}

export function waterside(id: string) {
  switch (id) {
    case 'aomori-aoike':
      return lake('aoike');
    case 'aomori-ashinoko':
      return lake('ashinoko');
    case 'aomori-towada-lake':
      return lake('towada');
    case 'aomori-usoriko':
      return lake('usori');
    case 'aomori-oirase-stream':
      return stream('gorge');
    case 'aomori-oirase-ashura':
      return stream('ashura');
    case 'aomori-nenokuchi':
      return stream('outlet');
    case 'aomori-senjojiki':
      return beach('shelf');
    case 'aomori-osuka':
      return beach('dunes');
    case 'aomori-tanesashi':
      return beach('lawn');
  }
}
