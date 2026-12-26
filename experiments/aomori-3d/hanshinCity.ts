import { CylinderGeometry, TorusGeometry, SphereGeometry } from 'three';
import { Model, glass, ivory, sides, silver, slate } from './model';

const hip = new CylinderGeometry(0.27, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
const dome = new SphereGeometry(0.5, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2);
const arch = new TorusGeometry(0.5, 0.073, 5, 16, Math.PI);
const ring = new TorusGeometry(0.5, 0.143, 6, 32).rotateX(-Math.PI / 2);
const ink = 0x233742,
  green = 0x398976,
  brass = 0xf0b63c,
  brick = 0xb54d36;

export function castle(himeji: boolean) {
  const m = new Model(),
    tile = himeji ? 0x4b5763 : green;
  const stone = himeji ? 0xaaa595 : 0x857e70;
  for (let i = 0; i < 4; i++) {
    const w = 4.26 - 0.211 * i,
      d = 3.28 - 0.17 * i;
    m.box(stone, 0, 0.136 + 0.27 * i, 0, w, 0.27, d);
    for (const s of sides)
      for (let j = 0; j < 6; j++)
        m.box(
          [0x938f86, 0x736f65, 0xa6a091][(i + 2 * j) % 3]!,
          (w * (j - 2.5)) / 6,
          0.136 + 0.27 * i,
          s * d * 0.5,
          w / 6 - 0.026,
          0.24,
          0.041,
        );
  }
  // Himeji has an attached lower keep; Osaka rises symmetrically from its stone platform.
  const x = himeji ? 0.38 : 0;
  const tiers = (group: Model, cx: number, cz: number, count: number, shrink: number) => {
    for (let n = 0; n < count; n++) {
      const top = n === count - 1,
        y = 1.08 + n * 0.827 * shrink,
        w = (3.21 - n * 0.421) * shrink,
        d = 0.733 * w;
      const eave = y + 0.672 * shrink,
        black = top && !himeji;
      group.box(black ? ink : ivory, cx, y + 0.34 * shrink, cz, w, 0.68 * shrink, d);
      group.box(himeji ? ivory : ink, cx, y + 0.04 * shrink, cz, w + 0.061, 0.095 * shrink, d + 0.068);
      for (const s of sides) {
        for (let i = -2; i <= 2; i++) {
          const xx = cx + i * w * 0.174,
            zz = cz + s * (d / 2 + 0.02);
          group.box(black ? brass : ink, xx, y + 0.363 * shrink, zz, w * 0.079, 0.29 * shrink, 0.047);
          group.box(black ? ink : ivory, xx, y + 0.363 * shrink, zz + s * 0.036, 0.031, 0.31 * shrink, 0.026);
        }
        for (let k = -1; k <= 1; k++)
          group.box(
            ink,
            cx + s * w * 0.5,
            y + 0.37 * shrink,
            cz + k * d * 0.26,
            0.052,
            0.29 * shrink,
            d * 0.093,
          );
        if (black) {
          group.box(ink, cx, y + 0.082, cz + s * (d * 0.5 + 0.122), w + 0.402, 0.086, 0.37);
          group.box(brass, cx, y + 0.277, cz + s * (d * 0.5 + 0.27), w + 0.418, 0.069, 0.066);
          for (let j = -3; j <= 3; j++)
            group.box(
              brass,
              cx + (j * (w + 0.36)) / 6,
              y + 0.184,
              cz + s * (d * 0.5 + 0.27),
              0.042,
              0.19,
              0.042,
            );
        }
      }
      const rw = w + 0.55 * shrink,
        rd = d + 0.45 * shrink;
      group.box(himeji ? ivory : ink, cx, eave, cz, rw, 0.106 * shrink, rd);
      group.part(hip, tile, cx, eave + 0.185 * shrink, cz, rw, 0.359 * shrink, rd);
      group.box(tile, cx, eave + 0.391 * shrink, cz, rw * 0.583, 0.122 * shrink, 0.146 * shrink);
      for (const s of sides) {
        for (const end of sides) {
          const z = cz + s * rd * 0.5;
          group.beam(
            tile,
            [cx + end * rw * 0.29, eave + 0.043 * shrink, z],
            [cx + end * rw * 0.512, eave + 0.141 * shrink, z],
            0.085 * shrink,
          );
          group.beam(
            tile,
            [cx + end * rw * 0.194, eave + 0.357 * shrink, cz + s * rd * 0.19],
            [cx + end * rw * 0.49, eave + 0.083 * shrink, z],
            0.066 * shrink,
          );
        }
        if (n % 2 === 0 || top) {
          for (const split of n === 2 && himeji ? sides : [0]) {
            const mid = cx + w * 0.237 * split,
              span = w * (split ? 0.214 : 0.319),
              front = cz + s * (rd * 0.5 - 0.084);
            for (const end of sides) {
              group.beam(
                ivory,
                [mid, eave + 0.382 * shrink, front],
                [mid + end * span, eave + 0.048 * shrink, front],
                0.156 * shrink,
                0.261 * shrink,
              );
              group.beam(
                tile,
                [mid, eave + 0.475 * shrink, front],
                [mid + end * span * 1.1, eave + 0.069 * shrink, front],
                0.091 * shrink,
                0.354 * shrink,
              );
            }
            group.box(
              himeji ? ink : brass,
              mid,
              eave + 0.155 * shrink,
              front + s * 0.15,
              0.121 * shrink,
              0.169 * shrink,
              0.052,
            );
          }
        }
        if (top) {
          const fin = cx + s * rw * 0.246;
          group.beam(
            himeji ? tile : brass,
            [fin, eave + 0.412 * shrink, cz],
            [fin + s * 0.169 * shrink, eave + 0.671 * shrink, cz],
            0.118 * shrink,
          ).name = 'shachi';
          group.oval(
            himeji ? tile : brass,
            fin,
            eave + 0.482 * shrink,
            cz,
            0.268 * shrink,
            0.205 * shrink,
            0.189 * shrink,
          );
        }
      }
    }
  };
  tiers(m, x, himeji ? -0.28 : 0, 5, himeji ? 0.828 : 1);
  if (himeji) {
    const wing = new Model();
    wing.name = 'koten-shu';
    tiers(wing, -1.412, 0.742, 3, 0.469);
    m.add(wing);
  }
  return m;
}

export function tsutenkaku() {
  const m = new Model();
  const steel = 0x8a9fa7;
  m.box(0xa39889, 0, 0.076, 0, 3.31, 0.152, 2.91);
  for (const x of sides)
    for (const z of sides) {
      m.box(slate, x * 1.143, 0.253, z * 0.991, 0.55, 0.38, 0.52);
      m.beam(silver, [x * 1.143, 0.369, z * 0.991], [x * 0.485, 1.878, z * 0.485], 0.229);
      m.beam(steel, [x * 0.924, 0.88, z * 0.8], [x * 0.187, 1.531, z * 0.73], 0.086);
      m.box(steel, x * 0.481, 2.904, z * 0.451, 0.12, 2.679, 0.117);
      for (let j = 0; j < 5; j++) {
        const y = 1.891 + j * 0.426;
        m.beam(silver, [x * 0.46, y, z * 0.456], [-x * 0.46, y + 0.417, z * 0.456], 0.046);
        m.beam(silver, [x * 0.477, y, z * 0.442], [x * 0.477, y + 0.417, -z * 0.442], 0.042);
      }
    }
  m.box(0x63868b, 0, 1.479, 0, 2.061, 0.287, 1.929);
  m.box(ivory, 0, 1.664, 0, 2.16, 0.091, 2.053);
  m.box(0x3e687f, 0, 2.96, 0, 0.526, 2.679, 0.772);
  for (const z of sides) {
    m.box(ivory, 0, 2.944, z * 0.498, 0.388, 2.128, 0.071);
    for (let j = -2; j <= 2; j++) m.box(0x286499, 0, 2.944 + j * 0.381, z * 0.549, 0.233, 0.169, 0.034);
  }
  for (let i = 0; i < 3; i++) {
    const y = 4.208 + i * 0.324,
      d = [1.723, 2.089, 1.811][i]!;
    m.post(i === 1 ? 0x387596 : glass, 0, y, 0, d, 0.336);
    m.post(silver, 0, y + 0.131, 0, d + 0.133, 0.072);
  }
  m.box(steel, 0, 5.16, 0, 1.093, 0.437, 1.093);
  for (const s of sides) {
    m.post(ivory, 0, 5.16, s * 0.556, 0.388, 0.051).rotation.x = Math.PI / 2;
    m.box(slate, 0.052, 5.19, s * 0.593, 0.111, 0.041, 0.042);
    m.box(slate, 0, 5.247, s * 0.593, 0.041, 0.149, 0.042);
  }
  m.post(silver, 0, 5.692, 0, 0.105, 0.852);
  m.oval(0xf45739, 0, 6.133, 0, 0.139, 0.144, 0.139);
  return m;
}

export function highTower(umeda: boolean) {
  const m = new Model();
  const bay = (x: number, z: number, w: number, d: number, y: number, h: number, n: number) => {
    m.box(0x35748e, x, y + h / 2, z, w, h, d);
    for (let i = 0; i <= n; i++)
      m.box(i % 4 ? 0x80b2c5 : silver, x, y + (h * i) / n, z, w + 0.055, 0.049, d + 0.055);
    for (const side of sides)
      for (const t of sides)
        m.box(silver, x + w * 0.492 * side, y + h / 2, z + t * d * 0.492, 0.101, h, 0.099);
  };
  if (umeda) {
    m.box(slate, 0, 0.101, 0, 4.159, 0.202, 2.412);
    for (const s of sides) {
      bay(s * 1.31, 0, 1.312, 1.729, 0.183, 4.303, 17);
      m.beam(ivory, [s * 1.056, 3.023, -0.26], [-s * 0.692, 4.259, 0.49], 0.163, 0.261);
      m.box(0x7895a5, s * 1.327, 4.571, 0, 1.412, 0.222, 2.042);
    }
    m.box(silver, 0, 1.618, 0, 2.154, 0.138, 0.391);
    m.part(ring, ivory, 0, 4.628, 0, 2.758, 1.126, 2.145);
    m.part(ring, glass, 0, 4.493, 0, 2.758, 0.846, 2.145);
  } else {
    bay(-0.28, 0, 3.682, 2.24, 0, 1.128, 4);
    bay(0.156, 0, 3.013, 1.91, 1.141, 2.038, 9);
    bay(-0.169, -0.246, 2.52, 1.436, 3.182, 1.996, 8);
    bay(0.253, -0.345, 2.011, 1.168, 5.178, 1.475, 7);
    m.box(ivory, 0.25, 6.748, -0.346, 1.875, 0.131, 1.051);
    for (let j = -1; j <= 1; j++) m.box(0x487944, j * 0.499, 3.261, 0.66, 0.357, 0.23, 0.266);
  }
  return m;
}

export function publicHall() {
  const m = new Model();
  m.box(0x9b9083, 0, 0.098, 0, 4.936, 0.196, 2.794);
  m.box(brick, 0, 1.299, 0, 4.438, 2.259, 2.212);
  m.part(hip, slate, 0, 2.681, 0, 4.778, 0.619, 2.51);
  for (const y of [0.429, 1.255, 2.386]) m.box(ivory, 0, y, 0, 4.587, 0.079, 2.675);
  for (const s of sides) {
    m.box(brick, s * 1.773, 1.443, 0, 0.952, 2.526, 2.583);
    m.part(dome, green, s * 1.773, 2.718, 0, 1.259, 1.116, 2.71);
    m.post(brass, s * 1.773, 3.296, 0, 0.097, 0.337);
    for (let k = -2; k <= 2; k++)
      for (const y of [0.781, 1.654]) {
        const x = k * 0.882,
          z = s * (Math.abs(k) === 2 ? 1.312 : 1.125);
        m.box(glass, x, y, z, 0.462, 0.652, 0.058);
        m.part(arch, ivory, x, y + 0.282, z, 0.594, 0.594, 0.48);
        for (const j of sides) m.box(ivory, x + 0.309 * j, y, z, 0.068, 0.666, 0.11);
      }
  }
  m.box(brick, 0, 1.584, 0, 1.985, 2.761, 2.87);
  for (const s of sides) {
    const z = s * 1.461;
    m.box(glass, 0, 1.912, z, 1.297, 1.15, 0.091);
    m.part(arch, ivory, 0, 2.301, z, 1.508, 1.508, 0.857);
    for (let j = -2; j <= 2; j++) m.box(ivory, j * 0.335, 1.885, z + s * 0.043, 0.058, 1.152, 0.11);
    for (let j = -1; j <= 1; j++) m.box(ink, j * 0.55, 0.668, z, 0.396, 0.89, 0.111);
  }
  m.part(dome, green, 0, 2.936, 0, 2.012, 1.747, 2.933);
  return m;
}
