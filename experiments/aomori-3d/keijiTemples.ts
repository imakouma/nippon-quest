import { BufferGeometry, Float32BufferAttribute } from 'three';
import { Model, ivory, sides, slate } from './model';

const wood = 0x774226,
  gold = 0xffc648,
  dark = 0x372624,
  red = 0xc74023;

// The four planes meet along a short ridge. Turn up the corners and ease the pitch into the eaves.
function cypressRoof() {
  const mesh = new BufferGeometry(),
    vertices: number[] = [];
  const ring = (level: number) => {
    const edge = level / 5,
      y = (1 - edge) ** 1.65,
      w = 0.21 + edge * 0.29,
      d = edge / 2;
    return [
      [-w, -d],
      [w, -d],
      [w, d],
      [-w, d],
    ].flatMap(([x, z], i) => {
      const points: number[][] = [];
      for (let k = 0; k < 8; k++) {
        const t = k / 8;
        points.push([
          x! * (i % 2 ? 1 : 1 - 2 * t),
          y + 0.17 * edge ** 3 * (2 * t - 1) ** 4,
          z! * (i % 2 ? 1 - 2 * t : 1),
        ]);
      }
      return points;
    });
  };
  let top = ring(0);
  for (let j = 1; j <= 5; j++) {
    const base = ring(j);
    for (let k = 0; k < base.length; k++) {
      const a = top[k]!,
        b = top[(k + 1) % base.length]!,
        c = base[k]!,
        d = base[(k + 1) % base.length]!;
      vertices.push(...a, ...b, ...c, ...c, ...b, ...d);
      if (j === 5) vertices.push(...c, ...d, 0, -0.08, 0);
    }
    top = base;
  }
  mesh.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  mesh.computeVertexNormals();
  return mesh;
}
const hip = cypressRoof();
export function roof(
  m: Model,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  paint = slate,
) {
  m.part(hip, paint, x, y, z, w, h, d);
  m.box(paint, x, y + h, z, w * 0.5, 0.102, 0.127);
  for (const s of sides) {
    m.box(paint, x + s * w * 0.242, y + h + 0.05, z, 0.089, 0.161, 0.175);
    for (const t of sides)
      m.beam(
        paint,
        [x + s * w * 0.227, y, z + t * d * 0.5],
        [x + s * w * 0.503, y + h * 0.17, z + t * d * 0.5],
        0.064,
      );
  }
}
function hall(
  m: Model,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  posts: number,
  plaster: number,
  bays: number,
) {
  m.box(plaster, x, y + h * 0.49, z, w, h * 0.98, d).name = 'storey';
  m.box(posts, x, y, z, w + 0.29, 0.128, d + 0.3);
  for (const side of sides) {
    const face = z + side * (d / 2 + 0.034);
    for (let i = 0; i <= bays; i++) {
      const px = x + w * (i / bays - 0.5);
      m.box(posts, px, y + h * 0.5, face, 0.078, h, 0.094);
      m.box(posts, px, y + h - 0.078, face + 0.074 * side, 0.155, 0.127, 0.21);
      if (i < bays) {
        const mid = px + w / (2 * bays);
        m.box(dark, mid, y + h * 0.48, face, (w / bays) * 0.68, h * 0.57, 0.044);
        m.box(posts, mid, y + h * 0.48, face + side * 0.024, 0.035, h * 0.582, 0.035);
      }
    }
    for (let i = -1; i < 2; i++)
      m.box(posts, x + (side * w) / 2, y + h / 2, z + i * d * 0.284, 0.094, h, 0.073);
    m.box(posts, x, y + h - 0.024, face, w + 0.4, 0.122, 0.28);
  }
}

export function pavilion(golden: boolean) {
  const m = new Model();
  m.oval(0x339d9f, 0, 0.08, 0.26, 4.25, 0.195, 3.23);
  for (let j = -2; j <= 2; j++)
    m.oval(0x91d9cb, 0.528 * j, 0.17, 1.36 + 0.13 * Math.cos(j * 3), 0.396, 0.026, 0.061);
  const levels = golden ? 3 : 2;
  for (let i = 0; i < levels; i++) {
    const w = (golden ? 2.67 : 2.97) - i * 0.389,
      d = 1.743 - i * 0.238,
      y = 0.27 + 0.971 * i;
    const trim = golden && i > 0 ? gold : wood;
    hall(m, 0, y, 0, w, d, 0.923, trim, i > 0 && golden ? 0xe59a26 : ivory, i === 0 ? 5 : 3);
    roof(
      m,
      0,
      y + 0.925,
      0,
      w + 0.923,
      d + 0.989,
      i === levels - 1 ? 0.835 : 0.48,
      golden ? 0x533b2b : 0x3e4249,
    );
    if (i > 0)
      for (const s of sides) {
        m.box(trim, 0, y + 0.287, s * (d / 2 + 0.14), w + 0.29, 0.061, 0.057);
        for (let j = -4; j <= 4; j++)
          m.post(trim, (j * (w + 0.21)) / 8, y + 0.133, s * (d / 2 + 0.14), 0.052, 0.3);
      }
  }
  const top = 0.27 + (levels - 1) * 0.971 + 1.85;
  m.post(gold, 0, top, 0, 0.081, 0.302);
  m.oval(gold, 0, top + 0.162, 0, 0.159, 0.185, 0.248);
  for (const s of sides) m.oval(gold, s * 0.124, top + 0.228, 0, 0.328, 0.085, 0.106).rotation.z = s * 0.7;
  return m;
}
export function kiyomizu() {
  const m = new Model();
  for (const z of [-1, 0.015, 1.1])
    for (let i = -3; i <= 3; i++) {
      m.post(dark, i * 0.686, 0.71, z, 0.19, 1.42).name = 'post';
      if (i === 0) for (const y of [0.399, 0.883, 1.28]) m.box(wood, 0, y, z, 4.57, 0.143, 0.154);
      m.box(wood, i * 0.686, 1.335, 0, 0.171, 0.153, 2.776);
    }
  m.box(0xb57e47, 0, 1.505, 0, 4.848, 0.17, 3.055).name = 'stage';
  for (let j = -8; j <= 8; j++) m.post(dark, j * 0.287, 1.797, 1.49, 0.083, 0.515);
  for (const y of [1.68, 1.976]) m.box(wood, 0, y, 1.493, 4.785, 0.093, 0.086);
  hall(m, 0, 1.586, -0.507, 4.2, 1.87, 1.37, wood, 0x643726, 7);
  roof(m, 0, 2.967, -0.531, 5.513, 3.53, 1.473, 0x4e382d);
  return m;
}
export function phoenix() {
  const m = new Model();
  m.oval(0x489ba3, 0, 0.081, 0, 7.6, 0.194, 3.26);
  m.oval(0xc6b094, 0, 0.166, -0.157, 7.2, 0.176, 2.132);
  hall(m, 0, 0.27, 0, 2, 1.73, 1.435, red, ivory, 3);
  roof(m, 0, 1.14, 0, 2.56, 2.16, 0.361);
  roof(m, 0, 1.725, 0, 2.728, 2.384, 0.744);
  for (const s of sides) {
    m.oval(gold, s * 0.58, 2.678, 0, 0.174, 0.347, 0.19).rotation.z = s * 0.385;
    for (let i = 0; i <= 5; i++) m.post(red, s * (1.145 + i * 0.322), 0.659, 0.17, 0.091, 0.89);
    roof(m, 2.063 * s, 1.1, -0.118, 2.13, 1.234, 0.299);
    hall(m, 2.751 * s, 0.262, 0.215, 0.946, 1.084, 1.291, red, ivory, 2);
    for (const y of [0.937, 1.561]) roof(m, s * 2.751, y, 0.215, 1.379, 1.455, 0.358);
  }
  return m;
}
export function toriiRow(sanno: boolean) {
  const m = new Model(),
    paint = sanno ? 0x9f4326 : 0xe64a1c;
  const count = sanno ? 1 : 7;
  m.box(0xbba181, 0, 0.054, 0, 1.81, 0.108, sanno ? 1.29 : 3.467);
  if (sanno) {
    // The bracing posts sit in front of and behind the main pair, clear of the opening.
    for (const side of sides) {
      const x = side * 0.869;
      m.box(paint, x, 0.823, 0, 0.117, 0.095, 1.176);
      for (const end of sides) {
        m.post(0x77716a, x, 0.105, end * 0.491, 0.28, 0.21);
        m.post(paint, x, 0.523, end * 0.491, 0.129, 0.867);
        m.post(dark, x, 0.955, end * 0.491, 0.173, 0.07);
      }
    }
  }
  for (let i = 0; i < count; i++) {
    const z = (i - (count - 1) / 2) * 0.495;
    for (const s of sides) {
      m.post(paint, s * 0.869, 1.162, z, 0.21, 2.324);
      m.post(0x272732, s * 0.869, 0.273, z, 0.229, 0.546);
      m.beam(dark, [s * 0.796, 2.428, z], [s * 1.424, 2.504, z], 0.113, 0.295);
      if (sanno) m.beam(paint, [s * 1.273, 2.505, z], [0, 3.154, z], 0.179, 0.255);
    }
    m.box(paint, 0, 1.88, z, 2.507, 0.145, 0.151);
    m.box(paint, 0, 2.261, z, 2.739, 0.215, 0.267);
    m.box(dark, 0, 2.407, z, 1.773, 0.124, 0.306);
  }
  return m;
}

export function tahoto(redTower: boolean) {
  const m = new Model(),
    paint = redTower ? red : wood;
  m.box(0x8d8981, 0, 0.129, 0, 3.15, 0.258, 2.835);
  hall(m, 0, 0.28, 0, 2.308, 2.308, 1.322, paint, ivory, 3);
  roof(m, 0, 1.611, 0, 3.844, 3.844, 0.671, 0x493630);
  m.oval(ivory, 0, 2.047, 0, 2.38, 1.092, 2.38);
  m.post(paint, 0, 2.657, 0, 1.511, 0.777);
  for (let j = 0; j < 12; j++)
    m.post(
      dark,
      Math.cos((j * Math.PI) / 6) * 0.761,
      2.663,
      Math.sin((j * Math.PI) / 6) * 0.761,
      0.07,
      0.754,
    );
  roof(m, 0, 3.006, 0, 3.442, 3.442, 0.902, 0x45372c);
  m.post(dark, 0, 4.47, 0, 0.11, 1.242);
  for (let j = 0; j < 8; j++) m.post(0x897046, 0, 4.103 + j * 0.102, 0, 0.525 - j * 0.029, 0.057);
  return m;
}

export function lakeHall(floating: boolean) {
  const m = new Model(),
    paint = floating ? wood : 0x9c3f23;
  if (floating) {
    m.oval(0x389aa4, 0, 0.079, 0, 4.11, 0.173, 3.405);
    for (const s of sides)
      for (let j = -2; j <= 2; j++) m.post(dark, j * 0.635, 0.32, s * 1.154, 0.104, 0.64);
    m.box(wood, 0, 0.66, 0, 2.979, 0.138, 2.643);
    m.box(0xad794b, 0, 0.649, 1.523, 0.573, 0.113, 1.05);
  } else {
    for (let i = 0; i < 4; i++)
      m.box(0x98928b, 0, 0.084 + i * 0.138, 0.311 - i * 0.1, 5.11 - i * 0.179, 0.163, 3.847 - i * 0.38);
  }
  const w = floating ? 2.084 : 4.364,
    base = floating ? 0.762 : 0.567;
  hall(m, 0, base, 0, w, 2, 1.253, paint, ivory, floating ? 3 : 7);
  roof(m, 0, base + 1.262, 0, w + 1.059, 3.188, floating ? 0.849 : 1.207, floating ? 0x504436 : 0x2e705e);
  return m;
}
