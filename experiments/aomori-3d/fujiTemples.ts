import { CylinderGeometry } from 'three';
import { Model, ivory, sides, slate } from './model';

const tile = 0x303c48,
  wood = 0x744328,
  bronze = 0x296854,
  gold = 0xf1b544;
const hip = new CylinderGeometry(0.243, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
const plinth = new CylinderGeometry(0.591, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);

function eaves(
  m: Model,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  paint: number,
  edge: number,
) {
  m.box(edge, x, y, z, w, 0.102, d);
  m.part(hip, paint, x, y + h / 2 + 0.033, z, w + 0.076, h, d + 0.06);
  m.box(paint, x, y + h + 0.054, z, w * 0.37, 0.113, d * 0.36);
  m.box(paint, x, y + h + 0.139, z, w * 0.52, 0.12, 0.136);
  for (const side of sides) {
    m.box(edge, x + side * w * 0.251, y + h + 0.19, z, 0.112, 0.163, 0.18);
    for (const end of sides) {
      const xx = x + side * w * 0.512,
        zz = z + end * d * 0.506;
      m.beam(paint, [x + side * w * 0.168, y + h + 0.085, z + end * d * 0.166], [xx, y + 0.124, zz], 0.101);
      m.beam(edge, [x + side * w * 0.313, y + 0.015, zz], [xx, y + 0.096, zz], 0.076);
    }
  }
}

// Five black storeys with an attached north tower and the red viewing gallery.
// A smaller stone battery and two levels distinguish the low gatehouse turrets.
export function keep(kind: 'matsumoto' | 'sumpu' | 'kofu' | 'hamamatsu' | 'kakegawa' | 'takashima' | 'ueda') {
  const m = new Model();
  const crow = kind === 'matsumoto',
    black = crow || kind === 'hamamatsu';
  const gun = kind === 'kofu' || kind === 'ueda' || kind === 'sumpu';
  const n = crow ? 5 : gun ? 2 : 3;
  const base = gun ? 0.991 : 1.195;
  const roof = kind === 'takashima' ? 0x715545 : tile;
  function tower(x: number, z: number, w: number, floors: number, step: number) {
    const d = w * 0.743;
    m.part(plinth, 0x766f62, x, base / 2, z, w * 1.28, base, d * 1.37);
    for (let row = 0; row < 4; row++) {
      const width = w * (1.25 - row * 0.051),
        depth = d * (1.34 - row * 0.055);
      for (const s of sides)
        for (let j = 0; j < 6; j++) {
          const px = ((j - 2.5) * width) / 6,
            pz = ((j - 2.5) * depth) / 6;
          const tone = (j + row) % 3 === 0 ? 0x746b62 : 0x9f9782;
          m.box(
            tone,
            x + px,
            ((row + 0.5) * base) / 4,
            z + (s * depth) / 2,
            width * 0.159,
            base * 0.235,
            0.085,
          );
          m.box(
            tone,
            x + (s * width) / 2,
            ((row + 0.5) * base) / 4,
            z + pz,
            0.086,
            base * 0.235,
            depth * 0.156,
          );
        }
    }
    for (let i = 0; i < floors; i++) {
      const y = base + step * i,
        a = w * (1 - 0.118 * i),
        b = d * (1 - 0.11 * i);
      m.box(ivory, x, y + step * 0.425, z, a, step * 0.85, b);
      m.box(
        black ? 0x1e2229 : 0x423733,
        x,
        y + step * 0.21,
        z,
        a + 0.033,
        step * (black ? 0.521 : 0.126),
        b + 0.037,
      );
      for (const sign of sides) {
        for (let j = -1; j <= 1; j++) {
          m.box(
            0x1e2327,
            x + j * a * 0.278,
            y + step * 0.564,
            z + sign * b * 0.5,
            a * 0.122,
            step * 0.19,
            0.063,
          );
          m.box(
            0x1e2327,
            x + sign * a * 0.5,
            y + step * 0.564,
            z + j * b * 0.296,
            0.038,
            step * 0.18,
            b * 0.116,
          );
        }
        if (i === floors - 1 || i === 1) {
          const zz = z + sign * b * 0.56;
          for (const t of sides) {
            m.beam(ivory, [x + t * a * 0.24, y + step * 0.693, zz], [x, y + step * 1.022, zz], 0.137, 0.244);
            m.beam(
              roof,
              [x + t * a * 0.284, y + step * 0.736, zz + sign * 0.036],
              [x, y + step * 1.128, zz + sign * 0.036],
              0.104,
              0.317,
            );
          }
        }
      }
      eaves(
        m,
        x,
        y + step * 0.714,
        z,
        a * 1.215,
        b * 1.268,
        (i === floors - 1 ? 0.486 : 0.328) * step,
        roof,
        black ? 0x191f25 : slate,
      );
    }
  }
  if (crow) {
    tower(-0.41, -0.155, 2.582, 5, 0.894);
    tower(1.757, -0.252, 1.32, 3, 0.817);
    m.box(0x2a2730, -1.14, 1.591, 1.07, 1.452, 0.685, 0.862);
    eaves(m, -1.14, 1.93, 1.07, 1.742, 1.098, 0.39, roof, tile);
    m.box(0x99321e, -1.14, 1.274, 1.494, 1.752, 0.098, 0.525);
    m.box(0xc6492a, -1.14, 1.568, 1.717, 1.752, 0.067, 0.057);
    for (let i = -3; i <= 3; i++) m.box(0xb33822, -1.14 + 0.253 * i, 1.42, 1.717, 0.054, 0.294, 0.055);
  } else if (kind === 'sumpu') {
    tower(-0.41, 0.186, 2.18, n, 1.09);
    tower(1.054, -0.61, 1.341, n, 0.92);
  } else {
    tower(0, 0, kind === 'kofu' ? 2.253 : 2.68, n, kind === 'ueda' ? 0.89 : 1.037);
  }
  return m;
}

export function sanctuary(kind: 'zenkoji' | 'takeda' | 'kunozan' | 'sengen' | 'stage' | 'suwa' | 'kuonji') {
  const m = new Model();
  const zen = kind === 'zenkoji',
    regal = kind === 'kunozan',
    stage = kind === 'stage',
    red = kind === 'sengen';
  const paint = regal ? 0xab2718 : red ? 0xcd3e21 : zen ? 0x653c2b : wood;
  const trim = regal || red ? gold : 0xad7d49;
  const roof = regal || zen ? bronze : kind === 'suwa' ? 0x704424 : tile;
  const w = zen ? 5.93 : stage ? 5.16 : kind === 'kuonji' ? 5.51 : 4.27;
  const bays = zen ? 7 : 5;
  const d = zen ? 3.24 : 2.46,
    h = zen ? 2.091 : 1.727;
  m.box(0x93897a, 0, 0.123, 0, w + 0.732, 0.246, d + 0.628);
  m.box(paint, 0, 0.335, 0, w + 0.371, 0.188, d + 0.39);
  for (let i = 0; i < 3; i++)
    m.box(0xc4baa8, 0, 0.062 + i * 0.123, d / 2 + 0.316 + (2 - i) * 0.164, w * 0.426, 0.134, 0.355);
  m.box(stage ? 0x503024 : 0xe4cc9a, 0, 0.414 + h * 0.44, -0.12, w - 0.128, h * 0.91, d - 0.49);
  for (const s of sides) {
    const z = (s * d) / 2;
    for (let j = 0; j <= bays; j++) {
      const x = w * (j / bays - 0.5);
      m.post(paint, x, 0.408 + h * 0.489, z, 0.149, h);
      m.post(trim, x, 0.502, z, 0.187, 0.135);
      m.box(paint, x, h + 0.227, z, 0.298, 0.176, 0.367);
      if (j === bays) continue;
      const cx = x + w / (2 * bays);
      const opening = Math.abs(cx) < w * 0.23;
      m.box(
        opening ? 0x2d2023 : regal ? 0x17372f : 0x673e2a,
        cx,
        0.344 + h * 0.421,
        z - s * 0.107,
        (w / bays) * 0.858,
        h * 0.746,
        0.079,
      );
      if (!opening || !stage)
        for (let k = -2; k <= 2; k++)
          m.box(
            regal ? gold : 0xb0875d,
            cx + ((k * w) / bays) * 0.143,
            h * 0.506 + 0.39,
            z - s * 0.061,
            0.025,
            h * 0.501,
            0.022,
          );
      m.box(trim, cx, h * 0.741 + 0.395, z, w / bays, 0.079, 0.092);
    }
    for (let j = -2; j <= 2; j++)
      m.box(paint, s * w * 0.5, 0.453 + h * 0.451, j * d * 0.165, 0.14, h * 0.893, 0.126);
    m.box(paint, 0, h + 0.096, z, w + 0.266, 0.215, 0.19);
    if (regal || red) {
      m.box(0x27735d, 0, h + 0.202, z + s * 0.108, w + 0.376, 0.147, 0.089);
      for (let j = -9; j <= 9; j++) m.box(gold, (j * w) / 19, h + 0.203, z + s * 0.166, 0.075, 0.119, 0.039);
    }
  }
  eaves(m, 0, h + 0.402, 0, w + 1.048, d + 1.117, zen ? 1.554 : 0.979, roof, trim);
  if (!stage) {
    for (const s of sides) {
      m.post(paint, s * w * 0.202, 1.062, d * 0.5 + 0.699, 0.122, 1.833);
      m.oval(zen ? ivory : 0xe14624, s * w * 0.146, 1.461, d * 0.5 + 0.64, 0.22, 0.39, 0.22);
      m.box(0x212423, s * w * 0.146, 1.251, d * 0.5 + 0.64, 0.128, 0.056, 0.119);
    }
    eaves(m, 0, 1.818, d * 0.5 + 0.479, w * 0.534, 1.069, 0.615, roof, trim);
    m.box(0x352521, 0, 1.647, d / 2 + 0.877, 0.291, 0.391, 0.085);
    m.box(gold, 0, 1.654, d / 2 + 0.922, 0.078, 0.268, 0.014);
  }
  return m;
}

export function gate(kind: 'sanmon' | 'nio' | 'zuishin' | 'romon' | 'iron' | 'taiko' | 'east') {
  const m = new Model();
  const tower = kind === 'sanmon' || kind === 'romon' || kind === 'nio';
  const red = kind === 'romon' || kind === 'zuishin';
  const w =
    kind === 'sanmon'
      ? 4.832
      : kind === 'iron'
        ? 4.24
        : kind === 'east'
          ? 5.216
          : kind === 'taiko'
            ? 3.157
            : 3.885;
  const d = kind === 'nio' ? 1.575 : 1.877;
  const color = red ? 0xbe341e : kind === 'iron' ? 0x312925 : wood;
  const trim = red ? gold : 0xc99053;
  for (const s of sides) {
    m.box(0xa19581, s * w * 0.324, 0.151, 0, w * 0.357, 0.302, d + 0.29);
    m.box(tower ? color : 0xe8dec9, s * w * 0.324, 0.893, 0, w * 0.34, 1.33, d - 0.156);
    for (const t of sides) {
      const z = (t * d) / 2;
      for (const ratio of [0.145, 0.47]) {
        m.post(color, s * w * ratio, 0.988, z, 0.188, 1.925);
        m.post(0x514035, s * w * ratio, 0.223, z, 0.244, 0.163);
      }
      m.box(0x3b2c25, s * w * 0.312, 0.947, z, w * 0.213, 1, 0.168);
      for (let j = -2; j <= 2; j++)
        m.box(trim, s * w * 0.312 + 0.124 * j, 0.947, z + t * 0.1, 0.041, 1.072, 0.036);
    }
  }
  m.box(color, 0, 1.617, 0, w + 0.122, 0.224, d + 0.127);
  if (tower) {
    m.box(0x48271b, 0, 1.854, 0, w + 0.44, 0.158, d + 0.596);
    m.box(color, 0, 2.349, 0, w * 0.92, 0.951, d * 0.843);
    for (const s of sides) {
      m.box(red ? 0xb63318 : 0x854120, 0, 2.259, s * (d / 2 + 0.251), w + 0.484, 0.08, 0.089);
      for (let i = -7; i <= 7; i++)
        m.box(trim, (i * (w + 0.376)) / 14, 2.089, s * (d / 2 + 0.241), 0.05, 0.371, 0.061);
      for (let i = -2; i <= 2; i++)
        m.box(i === 0 ? 0x292729 : 0xf2d594, i * w * 0.174, 2.453, s * d * 0.43, w * 0.115, 0.517, 0.117);
    }
  }
  eaves(
    m,
    0,
    tower ? 2.89 : 1.779,
    0,
    w + 0.755,
    d + 0.834,
    kind === 'zuishin' ? 1.21 : kind === 'nio' ? 0.782 : 1.002,
    red ? bronze : tile,
    red ? gold : color,
  );
  return m;
}
