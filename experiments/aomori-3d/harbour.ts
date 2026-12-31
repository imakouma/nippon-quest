import * as T from 'three';
import { Model, glass, ivory, sides, silver, slate } from './model';

function forecourt(m: Model, w: number, d: number) {
  m.box(0x7c8382, 0, 0.02, 0, w, 0.14, d);
  m.box(0xccc8b5, 0, 0.09, 0, w - 0.04, 0.055, d - 0.04);
  for (const s of sides) {
    m.box(0x927457, s * w * 0.36, 0.175, d * 0.42, 0.69, 0.125, 0.22);
    for (let i = -2; i <= 2; i++)
      m.oval(
        i % 2 ? 0x5c8f3e : 0x81ab44,
        s * w * 0.36 + i * 0.12,
        0.25,
        d * 0.42,
        0.2,
        0.2 + 0.03 * Math.cos(i),
        0.2,
      );
  }
}

// The glass façade is recessed into a continuous, triangular aluminium shell.
function aspam() {
  const m = new Model();
  forecourt(m, 4, 1.95);
  const triangle = new T.Shape([
    new T.Vector2(-1.83, 0.12),
    new T.Vector2(1.83, 0.12),
    new T.Vector2(0, 3.47),
  ]);
  m.part(new T.ExtrudeGeometry(triangle, { depth: 1.09, bevelEnabled: false }), 0x78929e, 0, 0, -0.545);
  for (const s of sides) {
    m.beam(0xc6d3da, [s * 1.86, 0.15, 0], [0, 3.5, 0], 0.19, 1.37);
    // Panel seams follow the slanted outer faces and return around both edges.
    for (let i = 1; i < 15; i++) {
      const t = i / 15;
      m.box(
        i % 3 === 0 ? 0x869aaa : 0xacbdc6,
        s * (1.86 * (1 - t) + 0.08),
        0.2 + 3.35 * t,
        0,
        0.05,
        0.023,
        1.38,
      );
    }
    for (const z of [-0.68, 0.68]) {
      m.beam(0xf4f5ee, [s * 1.87, 0.15, z], [0, 3.51, z], 0.075, 0.05);
      m.beam(0x4f6679, [s * 1.68, 0.2, z], [0, 3.23, z], 0.055, 0.049);
    }
    for (let floor = 0; floor < 12; floor++) {
      const y = 0.32 + floor * 0.234,
        w = (3.34 - y) * 1.07;
      m.box(glass, 0, y, s * 0.557, w, 0.205, 0.045);
      const bays = Math.max(2, Math.round(w / 0.225));
      for (let i = 0; i < bays; i++) {
        const x = w * ((i + 0.5) / bays - 0.5);
        const light = Math.abs(x + 0.5 - y * 0.38) < 0.37;
        m.box(
          light ? 0x70abc0 : floor % 3 === 1 ? 0x447691 : 0x386379,
          x,
          y + 0.017,
          s * 0.586,
          w / bays - 0.014,
          0.141,
          0.018,
        );
      }
      m.box(floor === 9 ? 0xf8e7c6 : 0xacc2cc, 0, y - 0.109, s * 0.594, w + 0.09, 0.043, 0.08);
    }
    m.box(slate, 0, 0.29, s * 0.65, 1.13, 0.36, 0.22);
    for (let i = -2; i <= 2; i++)
      m.box(i === 0 ? 0xedb363 : 0x78abb3, i * 0.19, 0.275, s * 0.768, 0.168, 0.306, 0.02);
    m.box(ivory, 0, 0.487, s * 0.716, 1.32, 0.069, 0.47);
    for (const x of [-0.57, 0.57]) m.post(0xadbab9, x, 0.295, s * 0.874, 0.048, 0.38);
  }
  m.box(ivory, 0, 3.53, 0, 0.14, 0.096, 1.4);
  return m;
}

function waRasse() {
  const m = new Model();
  forecourt(m, 4, 2.32);
  m.box(0x361f26, 0, 0.852, 0, 3.53, 1.47, 1.65);
  for (const side of sides) {
    for (let i = -9; i <= 9; i++) {
      m.box(i % 4 === 2 ? 0x557684 : 0x344b54, i * 0.18, 0.57, side * 0.841, 0.167, 0.86, 0.04);
      m.box(0x96a1a3, i * 0.18, 0.578, side * 0.873, 0.165, 0.018, 0.02);
    }
    m.box(0x201d26, 0, 1.06, side * 0.86, 3.58, 0.09, 0.12);
    // The twisting red metal fins lift over the two glazed entrances.
    for (let i = -17; i <= 17; i++) {
      const x = i * 0.106;
      const curve = Math.exp(-(((x + 0.42 * side) / 0.69) ** 2));
      const bottom = 0.158 + 0.676 * curve;
      const z = side * (0.953 - 0.076 * curve);
      m.box(
        i % 3 === 0 ? 0xa71821 : 0xc52624,
        x,
        (bottom + 1.66) / 2,
        z,
        0.048,
        1.66 - bottom,
        0.171,
      ).rotation.y = 0.5 * Math.sin(x * 2.1);
      m.box(0xef4332, x, (bottom + 1.66) / 2, z + side * 0.086, 0.024, 1.66 - bottom, 0.019);
    }
    for (let i = -8; i <= 8; i++)
      m.box(i % 2 ? 0xc52124 : 0xe4342b, side * 1.807, 0.9, i * 0.107, 0.16, 1.5, 0.052).rotation.y =
        0.28 * Math.sin(i * 0.35);
    m.box(0xe4a345, -side * 0.42, 0.55, side * 0.883, 0.69, 0.043, 0.072);
    for (const dx of [-0.21, 0, 0.21])
      m.box(0xc0bbbb, dx - side * 0.42, 0.326, side * 0.885, 0.024, 0.409, 0.069);
  }
  m.box(0x862228, 0, 1.674, 0, 3.8, 0.06, 2.081);
  m.box(0x6b7477, 0, 1.708, 0, 3.56, 0.028, 1.83);
  for (let i = -7; i <= 7; i++) m.box(0x838b8e, i * 0.23, 1.732, 0, 0.024, 0.022, 1.82);
  for (const x of [0.71, 1.09]) {
    m.box(0xbac3c0, x, 1.795, -0.385, 0.31, 0.13, 0.63);
    for (const z of [-0.54, -0.25]) m.post(0x485965, x, 1.87, z, 0.221, 0.026);
  }
  return m;
}

function ferry(cruise: boolean) {
  const m = new Model();
  const yellow = cruise ? ivory : 0xf0ae30;
  const hull: [number, number][] = [
    [-2.37, -0.43],
    [-1.91, -0.63],
    [1.58, -0.63],
    [2.13, -0.42],
    [2.55, 0],
    [2.13, 0.42],
    [1.58, 0.63],
    [-1.91, 0.63],
    [-2.37, 0.43],
  ];
  const layer = (color: number, y: number, h: number, s: number) =>
    m.deck(
      color,
      hull.map(([x, z]) => [x * s, z * s]),
      y,
      h,
    );
  layer(0x173849, 0, 0.12, 0.93);
  layer(0x224d79, 0.1, 0.23, 0.972);
  layer(yellow, 0.32, 0.31, 1);
  layer(0xf8dfad, 0.624, 0.04, 1);
  layer(0xb08351, 0.661, 0.018, 0.963);
  m.box(ivory, -0.17, 0.83, 0, 3.74, 0.337, 1.05);
  m.box(0xe1e7db, -0.16, 1.015, 0, 3.9, 0.064, 1.145);
  m.box(ivory, 0.1, 1.145, 0, 2.74, 0.23, 0.95);
  m.box(0xe6f0ea, 0.1, 1.27, 0, 2.92, 0.043, 1.042);
  for (const side of sides) {
    for (let i = 0; i < 16; i++) m.box(glass, -1.85 + i * 0.219, 0.847, 0.529 * side, 0.155, 0.149, 0.026);
    for (let i = 0; i < 12; i++) m.box(0x244057, -1.133 + i * 0.216, 1.156, 0.48 * side, 0.174, 0.121, 0.028);
    for (let i = -7; i <= 7; i++) {
      m.box(0x593631, i * 0.245, 0.498, 0.63 * side, 0.082, 0.063, 0.02);
      m.post(ivory, i * 0.245, 1.113, 0.551 * side, 0.019, 0.138);
    }
    m.box(ivory, 0, 1.18, 0.554 * side, 3.52, 0.023, 0.023);
    for (const dx of [-1.43, -0.79]) {
      m.oval(0xe55e26, dx, 1.279, 0.503 * side, 0.52, 0.141, 0.178);
      m.oval(ivory, dx, 1.309, 0.503 * side, 0.462, 0.13, 0.19);
    }
    for (const x of [-1.86, 1.8]) m.box(ivory, x, 0.75, side * 0.45, 0.043, 0.21, 0.043);
    m.beam(ivory, [1.8, 0.84, side * 0.45], [2.37, 0.84, 0], 0.031);
    m.box(0xb25734, 1.182, 1.452, side * 0.43, 0.117, 0.097, 0.157);
  }
  for (const z of [-0.32, -0.16, 0, 0.16, 0.32]) m.box(0x25526b, 1.48, 1.159, z, 0.036, 0.128, 0.116);
  m.post(yellow, -0.52, 1.495, 0, 0.413, 0.412).scale.z = 0.33;
  m.post(0x273845, -0.52, 1.71, 0, 0.43, 0.126).scale.z = 0.35;
  m.post(0x4e626b, -0.52, 1.781, 0, 0.27, 0.025);
  for (const x of [-1.74, 1.09]) {
    const base = x < 0 ? 1.035 : 1.274;
    m.post(ivory, x, base + 0.369, 0, 0.04, 0.76);
    m.box(ivory, x, base + 0.542, 0, 0.06, 0.04, 0.64);
    m.beam(0xa9b5b6, [x, base + 0.634, 0], [x - 0.32, base, 0], 0.017);
    m.box(0xe64c2e, x - 0.121, base + 0.681, 0, 0.24, 0.132, 0.026);
  }
  return m;
}

function bayBridge() {
  const m = new Model();
  for (const x of [-1.32, 1.32]) {
    m.box(0x78909b, x, 0.165, 0, 0.61, 0.33, 1.14);
    for (const side of sides) {
      const z = side * 0.45;
      m.box(silver, x, 0.675, z, 0.21, 0.94, 0.202);
      m.beam(ivory, [x, 1, z], [x, 2.87, side * 0.1], 0.132, 0.138);
      for (let step = 1; step <= 6; step++) {
        const y = 2.82 - step * 0.135;
        for (const dir of sides)
          m.beam(
            0xf7f5e6,
            [x, y, side * (0.11 + 0.025 * step)],
            [x + dir * (1.44 - 0.184 * step), 1.028, z],
            0.024,
          );
      }
    }
    m.box(0xf1eee5, x, 2.795, 0, 0.178, 0.238, 0.358);
    m.box(0xd74631, x, 2.942, 0, 0.086, 0.078, 0.086);
  }
  m.box(0x496973, 0, 0.805, 0, 5.72, 0.154, 0.81);
  m.box(0x606671, 0, 0.915, 0, 5.8, 0.092, 1.02);
  for (let i = -9; i <= 9; i++) m.box(ivory, i * 0.295, 0.966, 0, 0.154, 0.013, 0.023);
  for (const side of sides) {
    m.box(0xabc9d2, 0, 0.932, side * 0.49, 5.82, 0.14, 0.075);
    m.box(ivory, 0, 1.093, side * 0.49, 5.82, 0.033, 0.04);
    for (let i = -10; i <= 10; i++) m.box(silver, i * 0.281, 1.037, side * 0.49, 0.025, 0.126, 0.04);
  }
  return m.bridgeEnds(2.9, 0.961, 0.92);
}

export function harbour(id: string) {
  switch (id) {
    case 'aomori-aspam':
      return aspam();
    case 'aomori-wa-rasse':
      return waRasse();
    case 'aomori-bay-bridge':
      return bayBridge();
    case 'aomori-hakkodamaru':
      return ferry(false);
    case 'aomori-towada-cruise':
      return ferry(true);
  }
}
