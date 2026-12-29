import { ConeGeometry, DodecahedronGeometry } from 'three';
import { glass, ivory, Model, sides, slate } from './model';
const stone = new DodecahedronGeometry(0.5);
const peak = new ConeGeometry(0.5, 1, 9);
const wood = 0x8c5735,
  pool = 0x229faa;

export function flowerbed(kind: 'plum' | 'peach' | 'iris' | 'blue' | 'rose' | 'azalea') {
  const m = new Model(),
    orchard = kind === 'plum' || kind === 'peach',
    hill = kind === 'blue';
  m.oval(kind === 'iris' ? pool : 0x76a943, 0, 0.101, 0, 4.3, 0.249, 2.69);
  if (orchard) {
    for (let i = 0; i < 7; i++) {
      const x = i < 4 ? (i - 1.5) * 0.997 : (i - 5) * 1.194,
        z = i < 4 ? -0.482 : 0.462;
      const h = 1.26 + Math.sin(i * 2.05) * 0.242;
      m.post(0x71442d, x, h * 0.413, z, 0.11, h * 0.74);
      for (const s of sides) {
        m.beam(wood, [x, h * 0.46, z], [x + s * 0.289, h * 0.84, z + s * 0.12], 0.065);
        m.part(
          stone,
          kind === 'peach' ? 0xff8da2 : i % 3 ? 0xe56185 : 0xfff1eb,
          x + s * 0.26,
          h * 0.82,
          z + s * 0.095,
          0.71,
          0.628,
          0.779,
        );
      }
      m.part(stone, kind === 'peach' ? 0xffb4b7 : i % 3 ? 0xffb2cd : ivory, x, h, z, 0.94, 0.651, 0.74);
    }
    return m;
  }
  if (hill) m.oval(0x5490d5, 0, 0.178, 0, 4.07, 1.174, 2.57);
  const colors = {
    blue: [0x79c6fb, 0x589be8, 0x96d5f7],
    iris: [0x5c54b9, 0xa56cc9, ivory],
    rose: [0xe34152, 0xff9d6c, 0xffdc74],
    azalea: [0xf6628c, 0xcf2758, 0xffaec5],
  }[kind];
  for (let i = -5; i <= 5; i++)
    for (let j = -3; j <= 3; j++) {
      const r = (i / 5.59) ** 2 + (j / 3.76) ** 2;
      if (r > 1) continue;
      const y = 0.233 + (hill ? 0.533 * Math.sqrt(1 - r) : kind === 'azalea' ? 0.207 : 0);
      const x = i * 0.353,
        z = j * 0.338;
      m.part(stone, 0x448538, x, y, z, 0.523, 0.474, 0.482);
      m.part(stone, colors[(i * 2 + j + 18) % 3]!, x + 0.051, y + 0.208, z - 0.046, 0.382, 0.301, 0.371);
    }
  if (kind === 'rose')
    for (const s of sides) {
      m.box(0xe2ce9c, s * 0.757, 0.341, 0, 0.296, 0.353, 2.423);
      for (let i = -3; i < 4; i++)
        m.box(ivory, s * 0.757, 0.608 - i * i * 0.012, i * 0.33, 0.24, 0.37, 0.241);
    }
  return m;
}

export function bamboo() {
  const m = new Model();
  m.oval(0x75a545, 0, 0.089, 0, 3.74, 0.254, 2.375);
  for (let i = 0; i < 25; i++) {
    const x = Math.sin(i * 11) * 1.5,
      z = Math.cos(i * 2.19) * 0.77,
      h = 2.15 + Math.sin(i * 1.89) * 0.717;
    if (Math.abs(x) < 0.45) continue;
    m.post(i % 2 ? 0x538638 : 0x659741, x, h / 2, z, 0.089, h);
    for (let j = 1; j < 5; j++) m.post(0xbed184, x, (h * j) / 5, z, 0.092, 0.042);
    for (const s of sides)
      m.oval(
        i % 3 ? 0x84b746 : 0x42843f,
        x + s * 0.176,
        h - 0.1,
        z + s * 0.04,
        0.569,
        0.184,
        0.372,
      ).rotation.z = s * 0.48;
  }
  return m;
}

export function valleyBridge(paint: number) {
  const m = new Model();
  m.box(0x4cabab, 0, 0.052, 0, 5.1, 0.129, 1.66);
  for (const s of sides) {
    for (let i = -2; i <= 2; i++)
      m.part(
        stone,
        i % 2 ? 0x669d4b : 0x737c58,
        s * 2.247,
        0.435,
        i * 0.318,
        0.838,
        1.258 - 0.104 * i * i,
        0.69,
      );
    m.box(paint, s * 1.84, 1.926, 0, 0.154, 0.162, 1.419);
    m.box(paint, 0, 0.937, s * 0.611, 4.693, 0.112, 0.081);
    for (const t of sides) m.box(paint, s * 1.84, 1.061, t * 0.616, 0.146, 1.936, 0.146);
    const p = (i: number): [number, number, number] => [i * 0.23, 1.269 + i * i * 0.0103, s * 0.591];
    for (let i = -8; i < 8; i++) {
      m.beam(paint, p(i), p(i + 1), 0.052);
      m.beam(slate, [i * 0.23, 0.94, s * 0.591], p(i), 0.029);
    }
  }
  for (let i = -10; i <= 10; i++) m.box(wood, i * 0.229, 0.928, 0, 0.231, 0.103, 1.166);
  return m.bridgeEnds(2.397, 0.98, 1.166);
}

export function falls(steps: number, split: boolean) {
  const m = new Model();
  m.oval(0x289eca, 0, 0.067, 0.56, 4.045, 0.232, 1.77);
  for (let i = 0; i < steps; i++) {
    const h = (steps === 1 && split ? 0.813 : 2.717) / steps,
      y = h * i,
      z = 0.74 - (i * 1.351) / steps;
    m.box(i % 2 ? 0x706f64 : 0x62645e, 0, (y + h) * 0.49, z - 1.047, 3.601, y + h, 1.965);
    for (let j = -5; j <= 5; j++) {
      const x = j * (steps === 1 && !split ? 0.077 : 0.232);
      if (split && Math.abs(j) <= 1) continue;
      const color = j % 3 === 0 ? 0xe3f7f7 : j % 2 ? 0x87ceee : 0x5cadd8;
      m.box(color, x, y + h * 0.51, z, 0.257, h * 1.062, 0.162);
      m.box(color, x, y + h, z - 0.667 / steps, 0.258, 0.061, 1.35 / steps + 0.134);
      m.oval(0xd4f7fa, x, y + 0.106, z + 0.075, 0.415, 0.239, 0.424);
    }
    for (const s of sides) {
      m.part(stone, 0x646861, 1.565 * s, y + h * 0.432, z, 0.898, h * 1.279, 1.274);
      m.part(stone, 0x448050, 1.646 * s, y + h + 0.054, z - 0.083, 0.913, 0.672, 1.063);
    }
  }
  return m;
}

export function ridge(kind: 'green' | 'twin' | 'snow' | 'crags') {
  const m = new Model(),
    snow = kind === 'snow',
    crags = kind === 'crags';
  m.oval(0x4f8b47, 0, 0.195, 0, 4.2, 0.628, 2.339);
  const n = crags ? 7 : kind === 'green' ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const x = ((i - (n - 1) / 2) * 3.4) / n,
      h = 1.98 + Math.sin(i * 2.1 + 0.1) * 0.493,
      z = Math.cos(i * 2.7) * 0.233;
    m.part(peak, crags ? 0x817364 : snow ? 0x677d88 : 0x448351, x, h / 2, z, crags ? 1.519 : 2.77, h, 2.02);
    if (snow) m.part(peak, ivory, x, h * 0.815, z, 1.13, h * 0.4, 0.853);
    if (crags) m.part(stone, 0x807968, x, h * 0.66, z, 0.73, h * 0.745, 0.982);
    for (let j = 0; j < 7; j++)
      m.part(
        stone,
        j % 2 ? 0x417247 : 0x539145,
        x + 0.382 * Math.cos(j),
        0.441,
        z + Math.sin(j) * 0.562,
        0.62,
        0.74,
        0.56,
      );
  }
  return m;
}

export function spa(kind: 'stairs' | 'yubatake') {
  const m = new Model();
  if (kind === 'yubatake') {
    m.box(0x8e8174, 0, 0.145, 0, 4.5, 0.29, 2.67);
    m.box(0x69d4b2, 0, 0.299, 0, 4.218, 0.108, 2.415);
    for (let i = -3; i <= 3; i++) {
      const z = i * 0.305;
      m.box(0x924c25, 0, 0.536, z, 3.299, 0.354, 0.268);
      m.box(0x9fe1c7, 0, 0.714, z, 3.301, 0.059, 0.168);
      for (const s of sides) {
        m.box(0xa3e8d7, s * 1.669, 0.547, z, 0.081, 0.372, 0.15);
        m.oval(ivory, s * 1.721, 0.378, z, 0.214, 0.168, 0.263);
      }
    }
    for (const s of sides) m.box(wood, s * 1.341, 0.774, 0, 0.089, 0.105, 2.239);
    return m;
  }
  for (let i = 0; i < 14; i++) {
    const y = 0.071 * (i + 1),
      z = 1.359 - i * 0.217;
    m.box(i % 2 ? 0x9b9082 : 0xb0a79c, 0, y, z, 1.584, y * 2, 0.22);
    if (i % 4) continue;
    for (const s of sides) {
      m.box(wood, s * 1.387, y + 0.492, z, 1.31, y * 2 + 0.985, 0.973);
      m.box(ivory, s * 1.387, 2 * y + 0.612, z + 0.481, 1.082, 0.562, 0.046);
      m.box(glass, s * 1.387, 2 * y + 0.612, z + 0.512, 0.86, 0.367, 0.032);
      m.box(slate, s * 1.387, 2 * y + 1.035, z, 1.48, 0.164, 1.089);
      m.oval(0xd7462b, s * 0.908, 2 * y + 0.733, z + 0.612, 0.222, 0.339, 0.224);
    }
  }
  return m;
}

export function sail() {
  const m = new Model();
  m.oval(pool, 0, 0.113, 0, 4.32, 0.213, 2.217);
  m.deck(
    wood,
    [
      [-2, 0],
      [-1.21, -0.447],
      [1.51, -0.433],
      [1.99, 0],
      [1.51, 0.433],
      [-1.21, 0.447],
    ],
    0.201,
    0.36,
  );
  m.post(wood, 0, 1.793, 0, 0.082, 2.904);
  for (let i = -5; i <= 5; i++) {
    const z = 0.411 - 0.012 * i * i;
    m.box(i % 2 ? ivory : 0xddded0, i * 0.266, 1.972, z, 0.271, 2.056, 0.109).rotation.y = i * 0.092;
  }
  for (const s of sides) {
    m.beam(wood, [0, 3.187, 0], [s * 1.748, 0.574, 0.08], 0.028);
    m.box(wood, 0, 1.967 + s * 1.024, 0.19, 3.178, 0.073, 0.154);
  }
  return m;
}
