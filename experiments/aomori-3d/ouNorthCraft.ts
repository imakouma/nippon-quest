import * as T from 'three';
import { Model, glass, ivory, sides, slate, silver } from './model';
const wood = 0x7d4626,
  gold = 0xefb441;
const hip = new T.CylinderGeometry(0.28, 0.707, 1, 4).rotateY(Math.PI / 4);
const cap = new T.ConeGeometry(0.5, 1, 10);
const stone = new T.DodecahedronGeometry(0.5);

export function tower(
  kind:
    | 'windmill'
    | 'selion'
    | 'silo'
    | 'lookout'
    | 'banya'
    | 'barn'
    | 'dog'
    | 'thatch'
    | 'wheel'
    | 'gold'
    | 'snow'
    | 'ginga',
) {
  const m = new Model();
  m.box(0x8a8783, 0, 0.07, 0, 2.96, 0.14, 1.74);
  if (kind === 'silo') {
    for (const s of sides) {
      m.post(0x929593, s * 0.646, 1.47, 0.218 * s, 1.184, 2.81);
      m.oval(slate, s * 0.646, 2.83, 0.218 * s, 1.24, 0.858, 1.24);
      for (let i = 0; i < 7; i++) m.post(silver, s * 0.646, 0.31 + i * 0.362, 0.218 * s, 1.211, 0.05);
    }
  } else if (kind === 'lookout' || kind === 'selion') {
    const tall = kind === 'selion',
      h = tall ? 5 : 1.72;
    if (!tall) m.oval(0x648f43, 0, 0.17, 0, 3.9, 1.29, 2.44);
    m.post(tall ? glass : slate, 0, h / 2, 0, 1, h);
    for (let i = 0; i < 8; i++)
      m.post(silver, 0.5 * Math.sin((i * Math.PI) / 4), h / 2, 0.5 * Math.cos((i * Math.PI) / 4), 0.064, h);
    m.post(0x42719a, 0, h, 0, 2.19, 0.62);
    for (const s of sides) m.post(ivory, 0, h + s * 0.35, 0, 2.34, 0.13);
    m.post(slate, 0, h + 0.84, 0, 0.109, 1.2);
  } else if (kind === 'snow') {
    m.oval(0xe1eef5, 0, 0.49, 0, 2.943, 2.79, 2.45);
    m.oval(0x69402d, 0, 0.532, 1.099, 1, 1.573, 0.456);
    m.oval(0xfca740, 0, 0.471, 1.218, 0.652, 1.263, 0.301);
  } else {
    const mill = kind === 'windmill',
      golden = kind === 'gold',
      watch = kind === 'banya',
      gate = kind === 'ginga';
    const h = mill ? 2.87 : watch ? 1.84 : 1.46;
    const wall = golden
      ? gold
      : watch || gate || mill || kind === 'dog' || kind === 'barn'
        ? ivory
        : 0xbb8351;
    const thatch = kind === 'wheel' || kind === 'thatch';
    m.box(wall, 0, h / 2, 0, mill ? 1.73 : 2.67, h, 1.57);
    for (const s of sides) {
      for (const x of [-1, -0.61, 0.61, 1])
        if (!mill || Math.abs(x) < 0.8) m.box(glass, x, h * 0.594, s * 0.794, 0.234, 0.539, 0.053);
      m.box(wood, 0, 0.63, s * 0.795, gate ? 1.17 : 0.623, 1.13, 0.096);
      m.box(wood, 0, h - 0.1, s * 0.79, mill ? 1.81 : 2.74, 0.1, 0.083);
      if (!mill)
        for (let i = -5; i <= 5; i++)
          m.box(golden ? 0xffe761 : wood, i * 0.26, h / 2, s * 0.846, 0.056, h, 0.059);
    }
    const w = mill ? 2.29 : 3.22;
    m.part(
      hip,
      thatch ? 0xbd8648 : mill || kind === 'barn' ? 0x982919 : slate,
      0,
      h + 0.347,
      0,
      w,
      0.8,
      2.08,
    );
    m.box(thatch ? wood : slate, 0, h + 0.769, 0, w * 0.45, 0.126, 0.91);
    if (mill || kind === 'wheel') {
      const x = mill ? 0 : 1.43,
        y = mill ? 2.35 : 0.864;
      for (let i = 0; i < (mill ? 4 : 12); i++) {
        const a = (i * Math.PI) / (mill ? 2 : 6) + 0.73,
          r = mill ? 2 : 0.754;
        m.beam(wood, [x, y, 1.17], [x + r * Math.cos(a), y + r * Math.sin(a), 1.17], 0.105);
        m.box(
          mill ? ivory : wood,
          x + r * 0.845 * Math.cos(a),
          y + r * 0.845 * Math.sin(a),
          1.172,
          mill ? 0.984 : 0.137,
          mill ? 0.31 : 0.392,
          0.17,
        ).rotation.z = a;
      }
      m.post(gold, x, y, 1.309, 0.341, 0.375).rotation.x = Math.PI / 2;
    }
    if (watch) {
      m.box(ivory, 0, 2.88, 0, 0.96, 1.12, 0.95);
      for (const s of sides) m.box(glass, 0, 3.068, s * 0.474, 0.629, 0.387, 0.07);
      m.part(hip, slate, 0, 3.662, 0, 1.4, 0.62, 1.45);
    }
  }
  if (kind === 'dog') {
    const dog = figure('dog');
    dog.scale.setScalar(0.49);
    dog.position.set(-0.94, 0, 1.33);
    m.add(dog);
  }
  return m;
}

export function figure(kind: 'dog' | 'fish' | 'statue' | 'amber' | 'hat' | 'bowl' | 'noodles' | 'firework') {
  const m = new Model();
  m.oval(0x726f6b, 0, 0.076, 0, 2.41, 0.184, 1.568);
  if (kind === 'dog') {
    m.oval(ivory, 0, 0.522, 0, 1.313, 0.84, 0.719);
    m.oval(ivory, 0.57, 0.906, 0.129, 0.828, 0.756, 0.781);
    m.oval(ivory, -0.674, 0.748, 0, 0.376, 0.53, 0.372);
    for (const s of sides) {
      m.part(cap, ivory, 0.57, 1.27, s * 0.203 + 0.136, 0.337, 0.367, 0.3);
      m.oval(slate, 0.779, 1.006, 0.26 + s * 0.174, 0.096, 0.107, 0.13);
      for (const x of [-0.38, 0.426]) m.post(ivory, x, 0.269, s * 0.22, 0.223, 0.449);
    }
    m.oval(slate, 0.917, 0.897, 0.392, 0.167, 0.11, 0.146);
  } else if (kind === 'amber' || kind === 'hat') {
    m.part(
      kind === 'amber' ? stone : cap,
      kind === 'hat' ? 0xf3c978 : 0xffa107,
      0,
      0.697,
      0,
      2.213,
      1.365,
      1.432,
    );
    for (let i = 0; i < 11; i++)
      m.beam(0xffdf81, [0, 1.32, 0], [Math.sin(i * 0.571), 0.168, 0.7 * Math.cos(i * 0.571)], 0.046);
  } else if (kind === 'fish' || kind === 'statue') {
    const paint = kind === 'fish' ? ivory : gold;
    m.part(cap, paint, 0, 1.516, 0, 1.388, 2.79, 1.291);
    for (const s of sides) m.part(stone, 0x8c8778, 0.613 * s, 0.205, -0.292 * s, 0.68, 0.526, 0.764);
    m.oval(paint, 0, 2.636, 0, 0.747, 0.914, 0.642);
    m.oval(paint, 0, 3.221, 0, 0.296, 0.384, 0.287);
    for (const s of sides) m.beam(paint, [s * 0.269, 2.222, 0], [s * 0.27, 1.492, 0.396], 0.219);
    if (kind === 'fish') m.oval(0xc6dadf, 0, 1.675, 0.493, 1.13, 0.311, 0.248);
  } else if (kind === 'noodles') {
    for (const s of sides) m.post(wood, s * 1.248, 1, 0, 0.124, 2);
    m.box(wood, 0, 1.842, 0, 2.893, 0.113, 0.118);
    for (let i = -11; i <= 11; i++)
      for (const s of sides) m.post(ivory, i * 0.096, 1.129, s * 0.079, 0.051, 1.503);
  } else if (kind === 'bowl') {
    for (const s of sides) {
      const x = s * 0.69,
        z = s * 0.273;
      m.post(0x22212a, x, 0.29, z, 0.642, 0.283);
      m.oval(0x2e1620, x, 0.488, z, 1.348, 0.76, 1.268);
      m.post(0xb71f17, x, 0.711, z, 1.15, 0.163);
      m.oval(gold, x, 0.729, z + 0.55, 0.281, 0.078, 0.062);
    }
  } else {
    for (let i = 0; i < 34; i++) {
      const a = i * 2.4,
        z = 0.73 * Math.sin(i * 5),
        r = 1.206 + 0.25 * Math.cos(i * 0.72);
      const c = [0xf7b544, 0xe34b6a, 0xffe5a0, 0x619bcf][i % 4]!;
      m.beam(c, [0, 1.927, 0], [Math.cos(a) * r, 1.927 + Math.sin(a) * r, z], 0.033);
      m.oval(c, Math.cos(a) * r, 1.927 + Math.sin(a) * r, z, 0.127, 0.126, 0.13);
    }
  }
  return m;
}

export function bridge(n: number) {
  const m = new Model();
  const w = 4.74 / n;
  m.box(0x3da9c5, 0, 0.089, 0, 5, 0.132, 1.7);
  for (let i = 0; i <= n; i++) m.box(0x868080, w * (i - n * 0.5), 0.682, 0, 0.164, 1.161, 0.858);
  if (n === 5)
    for (let i = 0; i < n; i++)
      for (let j = 0; j <= 8; j++) {
        const a = (j * Math.PI) / 8;
        m.box(
          0xa9988b,
          w * (i - (n - 1) / 2) + 0.5 * w * Math.cos(a),
          0.785 + 0.415 * Math.sin(a),
          0,
          0.222,
          0.18,
          0.869,
        ).rotation.z = a;
      }
  m.box(0x797877, 0, 1.25, 0, 5, 0.174, 1.02);
  for (const s of sides) {
    m.box(slate, 0, 1.548, s * 0.471, 4.984, 0.06, 0.058);
    for (let i = -9; i <= 9; i++) m.box(0x676a6f, i * 0.264, 1.417, s * 0.473, 0.047, 0.236, 0.047);
  }
  return m.bridgeEnds(2.5, 1.337, 1.02);
}
