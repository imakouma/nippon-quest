import { CylinderGeometry, ConeGeometry } from 'three';
import { glass, ivory, Model, sides, silver, slate } from './model';

const brick = 0xb64a35,
  stone = 0xbdb6a8,
  timber = 0x784530,
  copper = 0x35766c;
const cap = new ConeGeometry(0.5, 1, 4);
const dome = new CylinderGeometry(0.28, 0.5, 1, 8);
const lookout = new CylinderGeometry(0.5, 0.5, 1, 5);

// Two sloped metal sheets with standing seams and a continuous ridge.
function roof(m: Model, x: number, y: number, z: number, w: number, d: number, rise: number, paint: number) {
  const length = Math.hypot(d / 2, rise);
  for (const s of sides) {
    const pitch = s * Math.atan2(rise, d / 2);
    m.box(paint, x, y + rise / 2, z + (s * d) / 4, w, 0.104, length).rotation.x = pitch;
    m.box(ivory, x, y - 0.01, z + (s * d) / 2, w, 0.077, 0.07);
    for (let i = -4; i <= 4; i++)
      m.box(paint, x + (i * w) / 9, y + rise / 2 + 0.063, z + (s * d) / 4, 0.031, 0.033, length).rotation.x =
        pitch;
    for (const edge of sides) {
      const dx = x + edge * (w / 2 - 0.095);
      m.beam(ivory, [dx, y + 0.04, z + (s * d) / 2], [dx, y + rise + 0.04, z], 0.075);
    }
  }
  m.box(paint, x, y + rise + 0.052, z, w + 0.04, 0.079, 0.104);
}

function sash(m: Model, x: number, y: number, z: number, w: number, h: number, trim: number) {
  const s = Math.sign(z);
  m.box(trim, x, y, z, w + 0.09, h + 0.09, 0.06);
  m.box(glass, x, y, z + s * 0.037, w, h, 0.04);
  m.box(0x5a8da4, x, y + h * 0.21, z + s * 0.065, w * 0.84, h * 0.38, 0.016);
  m.box(trim, x, y + 0.03, z + s * 0.081, w, 0.022, 0.021);
  m.box(trim, x, y - h / 2, z + s * 0.05, w + 0.127, 0.065, 0.132);
}

export function clockHouse() {
  const m = new Model(),
    red = 0xb83f2d;
  m.box(0x8f8b77, 0, 0.09, 0, 3.64, 0.18, 2.15);
  m.box(ivory, 0, 1.056, 0, 3.35, 1.78, 1.93);
  for (const s of sides) {
    for (let i = 1; i < 14; i++) m.box(0xd5d4c6, 0, 0.17 + 0.124 * i, s * 0.97, 3.33, 0.014, 0.014);
    for (const x of [-1.32, -0.82, 0.82, 1.32])
      for (const y of [0.64, 1.54]) sash(m, x, y, s * 0.985, 0.245, 0.526, 0xffffff);
    for (const z of [-0.69, 0, 0.69]) m.box(glass, s * 1.683, 1.07, z, 0.062, 1.18, 0.313);
  }
  roof(m, 0, 1.98, 0, 3.78, 2.34, 0.69, red);
  m.box(ivory, 0, 1.58, 0.735, 1.103, 2.89, 0.962);
  m.box(timber, 0, 0.595, 1.233, 0.592, 0.93, 0.12);
  for (const s of sides) m.box(glass, s * 0.134, 0.73, 1.3, 0.186, 0.4, 0.044);
  for (let i = 0; i < 3; i++)
    m.box(stone, 0, 0.038 + i * 0.045, 1.55 - i * 0.118, 0.951, 0.076 + i * 0.09, 0.21);
  for (const y of [1.17, 2.035, 3.047]) m.box(0xfffef1, 0, y, 0.735, 1.233, 0.105, 1.113);
  sash(m, 0, 1.606, 1.23, 0.39, 0.501, 0xffffff);
  // Each dial faces outwards, so the time remains visible after a camera turn.
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      dx = Math.sin(a),
      dz = Math.cos(a),
      r = i % 2 ? 0.56 : 0.492;
    for (const [d, tint, off] of [
      [0.805, slate, 0],
      [0.698, ivory, 0.038],
    ] as const) {
      const dial = m.post(tint, dx * (r + off), 2.53, 0.735 + dz * (r + off), d, 0.06);
      dial.rotation.x = Math.PI / 2;
      dial.rotation.z = -a;
    }
    const x = dx * (r + 0.08),
      z = 0.735 + dz * (r + 0.08);
    m.beam(slate, [x, 2.53, z], [x, 2.816, z], 0.045);
    m.beam(slate, [x, 2.53, z], [x + dz * 0.2, 2.46, z - dx * 0.2], 0.053);
  }
  m.part(cap, red, 0, 3.424, 0.735, 1.975, 0.72, 1.93).rotation.y = Math.PI / 4;
  m.post(0xe2b455, 0, 3.822, 0.735, 0.061, 0.27);
  return m;
}

export function civic(hall: boolean) {
  const m = new Model(),
    paint = hall ? 0x5e8796 : brick,
    trim = hall ? 0xfbd174 : ivory;
  m.box(stone, 0, 0.13, 0, 4.56, 0.26, 2);
  m.box(paint, 0, 1.055, 0, 4.28, 1.69, 1.685);
  roof(m, 0, 1.96, 0, 4.53, 2, 0.52, hall ? 0x445565 : slate);
  for (const s of sides) {
    for (const x of [-1.785, -1.21, -0.675, 0.675, 1.21, 1.785])
      for (const y of [0.661, 1.495]) {
        m.oval(trim, x, y + 0.205, s * 0.858, 0.395, 0.31, 0.093);
        sash(m, x, y, s * 0.866, 0.26, 0.429, trim);
      }
    for (const y of [0.243, 1.078, 1.911]) m.box(trim, 0, y, s * 0.861, 4.394, 0.077, 0.12);
    for (const z of [-0.545, 0, 0.545])
      for (const y of [0.66, 1.51]) m.box(glass, s * 2.145, y, z, 0.052, 0.493, 0.269);
    for (let j = 0; j < 9; j++)
      m.box(j % 2 ? paint : trim, s * 2.073, 0.35 + j * 0.18, 0.851, 0.171, 0.161, 0.057);
  }
  m.box(paint, 0, 1.15, 0.795, 1.033, 2.07, 0.663);
  m.box(glass, 0, 0.61, 1.14, 0.584, 0.844, 0.13);
  sash(m, 0, 1.574, 1.145, 0.536, 0.477, trim);
  m.box(trim, 0, 1.11, 1.325, 1.377, 0.121, 0.699);
  for (const s of sides) m.post(trim, s * 0.532, 0.626, 1.519, 0.119, 0.922);
  for (let i = 0; i < 3; i++)
    m.box(stone, 0, 0.04 + i * 0.037, 1.787 - i * 0.16, 1.488, 0.08 + i * 0.075, 0.206);
  if (hall) {
    m.box(trim, 0, 1.395, 1.633, 1.383, 0.071, 0.085);
    for (let i = -5; i <= 5; i++) m.post(trim, i * 0.12, 1.26, 1.633, 0.04, 0.299);
    roof(m, 0, 2.237, 0.79, 1.37, 1.119, 0.396, slate);
  } else {
    m.part(dome, copper, 0, 2.467, 0.337, 1.59, 0.634, 1.577);
    m.post(0x205555, 0, 2.793, 0.337, 0.934, 0.12);
    m.post(brick, 0, 3.002, 0.337, 0.671, 0.411);
    for (let i = 0; i < 8; i++)
      m.post(
        trim,
        Math.sin((i * Math.PI) / 4) * 0.33,
        3,
        0.337 + Math.cos((i * Math.PI) / 4) * 0.33,
        0.049,
        0.371,
      );
    m.part(dome, copper, 0, 3.348, 0.337, 0.877, 0.336, 0.877);
    m.post(0xd8af53, 0, 3.691, 0.337, 0.066, 0.433);
  }
  return m;
}

export function tower(tv: boolean) {
  const m = new Model();
  m.box(stone, 0, 0.108, 0, 2.587, 0.216, 2.012);
  if (tv) {
    const red = 0xcb3928;
    const segments = [
      [0.16, 1.13],
      [1.35, 0.747],
      [2.54, 0.451],
      [3.57, 0.319],
      [4.314, 0.201],
    ] as const;
    for (let i = 1; i < segments.length; i++) {
      const [ay, a] = segments[i - 1]!,
        [by, b] = segments[i]!;
      for (const s of sides) {
        for (const t of sides) {
          m.beam(red, [s * a, ay, t * a * 0.742], [s * b, by, t * b * 0.742], 0.13);
          m.beam(red, [s * a, ay, t * a * 0.742], [-s * b, by, t * b * 0.742], 0.058);
          m.beam(red, [s * a, ay, t * a * 0.742], [s * b, by, -t * b * 0.742], 0.05);
        }
        m.box(red, 0, by, s * b * 0.742, b * 2 + 0.092, 0.087, 0.117);
      }
    }
    m.box(0x3a747b, 0, 0.632, 0, 1.731, 0.914, 1.193);
    for (const y of [0.973, 1.286, 3.503, 4.16]) m.box(red, 0, y, 0, y < 2 ? 2.21 : 1.514, 0.141, 1.179);
    m.box(glass, 0, 3.823, 0, 1.348, 0.491, 1.086);
    for (const s of sides)
      for (let i = -3; i <= 3; i++) m.box(silver, 0.199 * i, 3.81, s * 0.554, 0.039, 0.481, 0.03);
    for (let i = 0; i < 7; i++) m.post(i % 2 ? ivory : red, 0, 4.35 + i * 0.247, 0, 0.304 - i * 0.032, 0.251);
  } else {
    m.post(ivory, 0, 2.147, 0, 0.64, 4.153);
    m.box(ivory, 0, 0.49, -0.19, 1.96, 0.56, 1.33);
    m.box(glass, 0, 0.471, 0.487, 1.71, 0.423, 0.059);
    m.box(silver, 0, 0.777, 0, 2.12, 0.116, 1.803);
    for (const s of sides) m.box(silver, s * 0.295, 2.14, 0.139, 0.134, 4.166, 0.213);
    for (const [y, w, h, c] of [
      [3.93, 1.64, 0.407, silver],
      [4.288, 2.411, 0.543, glass],
      [4.612, 2.582, 0.168, ivory],
      [4.773, 2.147, 0.183, silver],
    ] as const)
      m.part(lookout, c, 0, y, 0, w, h, w);
    m.post(ivory, 0, 5.03, 0, 0.11, 0.616);
  }
  return m;
}

export function storehouse(kind: string) {
  const m = new Model(),
    canal = kind === 'otaru-canal',
    brickwork = kind === 'kanemori',
    wood = kind === 'kofuku' || kind === 'kunimare';
  const w = canal ? 1.833 : 3.757,
    z = canal ? -0.644 : 0,
    paint = wood ? timber : brickwork ? brick : stone;
  m.box(0x867c70, 0, 0.108, z, canal ? 4.154 : 4, 0.216, 1.973);
  for (const x of canal ? [-1.012, 1.012] : [0]) {
    m.box(paint, x, 0.867, z, w, 1.422, 1.61);
    roof(m, x, 1.605, z, w + 0.209, 1.961, 0.567, wood ? 0x433838 : slate);
    for (const s of sides) {
      for (let i = -4; i <= 4; i++) {
        const px = x + (w * i) / 9;
        if (wood) m.box(0xa5774c, px, 0.849, z + s * 0.818, 0.045, 1.386, 0.041);
        else
          for (let row = 0; row < 6; row++)
            if ((i + row) % 3 === 0)
              m.box(
                brickwork ? 0x943626 : 0x948f81,
                px,
                0.35 + row * 0.2,
                z + s * 0.813,
                w * 0.099,
                0.158,
                0.034,
              );
      }
      m.box(0x3f3933, x, 0.747, z + s * 0.855, w * 0.306, 1.081, 0.117);
      for (const sign of sides) {
        const wx = x + sign * w * 0.318;
        m.box(0xefe3c9, wx, 1.066, z + s * 0.868, w * 0.17, 0.584, 0.073);
        m.box(glass, wx, 1.064, z + s * 0.907, w * 0.136, 0.47, 0.051);
        m.box(0xb3b2a3, wx, 1.064, z + s * 0.935, 0.033, 0.476, 0.026);
      }
      m.box(wood ? timber : slate, x, 1.354, z + s * 0.918, w * 0.41, 0.096, 0.37);
    }
  }
  if (canal) {
    m.box(0x289496, 0, 0.049, 0.967, 4.18, 0.098, 1.247);
    for (let i = -4; i <= 4; i++)
      m.box(0x86d7c8, i * 0.44, 0.108, 0.954 + Math.sin(i) * 0.323, 0.207, 0.025, 0.055);
    for (const x of [-1.671, 0, 1.671]) {
      m.post(slate, x, 0.52, 0.334, 0.062, 0.883);
      m.oval(0xffd785, x, 0.971, 0.334, 0.205, 0.29, 0.205);
    }
  }
  return m;
}
