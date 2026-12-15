import * as T from 'three';
import { Model, ivory, sides, slate, silver } from './model';

const ink = 0x312326,
  gold = 0xf8bd4f,
  red = 0xc52e2a;
const spindle = (profile: [number, number][]) =>
  new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    16,
  );
const hoop = new T.TorusGeometry(0.5, 0.076, 6, 16);

function kokeshi(m: Model) {
  const maple = 0xf4c68b;
  m.part(
    spindle([
      [0, 0],
      [0.39, 0],
      [0.4, 0.085],
      [0.345, 0.675],
      [0.414, 1.02],
      [0.247, 1.186],
      [0, 1.203],
    ]),
    maple,
    0,
    0,
    0,
  );
  for (const y of [0.06, 0.124, 0.953, 1.034]) m.post(y === 0.124 ? 0x285d50 : red, 0, y, 0, 0.818, 0.028);
  for (const y of [0.374, 0.745]) {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      m.oval(
        i % 2 ? red : 0xe35131,
        0.106 * Math.cos(a),
        y + 0.106 * Math.sin(a),
        0.363,
        0.147,
        0.143,
        0.064,
      );
    }
    m.oval(gold, 0, y, 0.39, 0.116, 0.116, 0.042);
  }
  m.oval(maple, 0, 1.586, 0, 1.17, 1.043, 1.1);
  m.oval(ink, 0, 1.721, -0.092, 1.215, 0.952, 1.104);
  for (const side of sides) {
    m.oval(ink, side * 0.25, 1.898, 0.37, 0.65, 0.268, 0.234).rotation.z = side * -0.425;
    m.oval(ink, side * 0.194, 1.644, 0.51, 0.19, 0.032, 0.048).rotation.z = -side * 0.118;
    m.oval(0xed8b63, side * 0.289, 1.51, 0.471, 0.116, 0.081, 0.042);
    m.oval(red, side * 0.281, 2.138, 0, 0.274, 0.094, 0.196).rotation.z = -side * 0.326;
  }
  m.oval(red, 0, 1.396, 0.516, 0.132, 0.047, 0.041);
}

function clayFigure(m: Model, seated: boolean) {
  const clay = seated ? 0xa46541 : 0x996442,
    rim = 0xc28a5f;
  const y = seated ? 1.18 : 1.52;
  m.oval(clay, 0, y - 0.514, 0, 0.841, 0.854, 0.616);
  m.oval(clay, 0, y, -0.031, seated ? 0.782 : 1.09, 0.686, 0.652).rotation.x = -0.205;
  m.oval(rim, 0, y + 0.311, -0.073, 0.636, 0.191, 0.437);
  m.oval(ink, 0, y - 0.133, 0.308, 0.117, 0.047, 0.048);
  for (const side of sides) {
    m.oval(rim, side * 0.201, y + 0.351, -0.065, 0.246, 0.166, 0.324);
    m.oval(rim, side * (seated ? 0.385 : 0.507), y, 0, 0.164, 0.215, 0.164);
    const x = side * (seated ? 0.143 : 0.22);
    m.oval(ink, x, y + 0.062, 0.264, seated ? 0.122 : 0.451, seated ? 0.058 : 0.297, 0.164);
    if (seated) {
      m.oval(clay, side * 0.27, 0.431, 0.191, 0.452, 0.85, 0.54).rotation.x = 0.372;
      m.oval(clay, side * 0.2, 0.151, 0.601, 0.348, 0.269, 0.39);
      m.oval(clay, side * 0.431, 0.707, 0.195, 0.232, 0.46, 0.324).rotation.x = -0.946;
      m.beam(rim, [side * 0.399, 0.61, 0.311], [side * 0.063, 0.864, 0.582], 0.161);
      m.oval(clay, side * 0.058, 0.902, 0.584, 0.122, 0.277, 0.175);
    } else {
      m.oval(rim, x, y + 0.062, 0.328, 0.365, 0.203, 0.105);
      m.oval(ink, x, y + 0.062, 0.377, 0.326, 0.044, 0.04);
      m.oval(clay, side * 0.236, 0.438, 0, 0.442, 0.808, 0.486).rotation.z = -side * 0.141;
      m.post(rim, side * 0.26, 0.108, 0, 0.41, 0.195);
      m.oval(clay, side * 0.486, 1.025, 0, 0.352, 0.643, 0.41).rotation.z = side * 0.652;
      m.part(hoop, rim, side * 0.218, 0.537, 0.222, 0.219, 0.219, 0.219);
    }
  }
  if (!seated) for (const dy of [0.84, 0.941]) m.oval(rim, 0, dy, 0, 0.887, 0.055, 0.624);
}

function eboshi(m: Model) {
  m.post(ink, 0, 0.113, 0, 0.99, 0.226);
  m.oval(red, 0, 0.234, 0, 1.151, 0.15, 0.765);
  // Swept-back horse crest with a gold edge and tassels along the brow.
  const outline = new T.Shape(
    [
      [-0.535, 0.245],
      [-0.422, 0.868],
      [0.342, 1.75],
      [0.639, 1.376],
      [0.445, 0.245],
    ].map(([x, y]) => new T.Vector2(x, y)),
  );
  const shell = new T.ExtrudeGeometry(outline, {
    depth: 0.331,
    bevelThickness: 0.064,
    bevelSize: 0.032,
    bevelSegments: 2,
  });
  m.part(shell, ink, 0, 0, -0.166);
  for (const s of sides) {
    m.beam(red, [-0.421, 0.414, 0.247 * s], [0.337, 1.54, 0.247 * s], 0.196, 0.053);
    m.beam(gold, [-0.239, 0.396, 0.287 * s], [0.473, 1.373, 0.287 * s], 0.058, 0.04);
    m.part(hoop, gold, 0.187, 1.157, 0.312 * s, 0.314, 0.314, 0.28);
    for (let i = -2; i <= 2; i++)
      m.box(i % 2 ? ivory : gold, i * 0.22, 0.212, 0.389 * s, 0.067, 0.364, 0.05).rotation.z = i * 0.113;
  }
}

function maidens(m: Model) {
  m.box(0x747065, 0, 0.093, 0, 1.684, 0.186, 0.9);
  m.box(0xb0a998, 0, 0.217, 0, 1.811, 0.096, 1.028);
  const bronze = 0x4f6558,
    patina = 0x617f70;
  for (const s of sides) {
    const x = 0.52 * s;
    for (const leg of sides) {
      m.oval(bronze, x + 0.035 * leg, 0.73, 0.102 * leg, 0.187, 1.018, 0.196).rotation.x = leg * 0.117;
      m.oval(bronze, x - 0.062 * s, 0.313, 0.158 * leg, 0.291, 0.107, 0.134);
    }
    m.oval(patina, x, 1.131, 0, 0.449, 0.394, 0.514);
    m.oval(bronze, x, 1.464, 0, 0.369, 0.731, 0.481).rotation.z = s * 0.081;
    m.post(bronze, x - 0.034 * s, 1.824, 0, 0.156, 0.29);
    m.oval(patina, x - 0.069 * s, 1.992, 0, 0.308, 0.398, 0.314);
    m.oval(bronze, x + 0.011 * s, 2.046, 0, 0.231, 0.351, 0.331);
    m.oval(bronze, x - 0.192 * s, 1.991, 0, 0.11, 0.068, 0.072);
    for (const arm of sides) {
      const end = arm === s ? 1.976 : 1.571;
      m.beam(patina, [x, 1.701, 0.213 * arm], [s * 0.32, 1.519, 0.238 * arm], 0.11);
      m.beam(patina, [s * 0.32, 1.519, 0.238 * arm], [0, end, 0.178 * arm], 0.101);
      m.oval(bronze, 0, end, 0.178 * arm, 0.115, 0.119, 0.127);
    }
  }
}

function tuna(m: Model) {
  m.box(0x70675b, 0, 0.119, 0, 2.561, 0.238, 1.025);
  m.box(0xafaa97, 0, 0.28, 0, 2.687, 0.106, 1.087);
  m.box(gold, 0, 0.152, 0.523, 0.682, 0.118, 0.022);
  for (const side of sides) m.post(slate, side * 0.655, 0.53, 0, 0.076, 0.452);
  const body = spindle([
    [0, -1.246],
    [0.272, -0.973],
    [0.457, -0.45],
    [0.469, -0.144],
    [0.381, 0.407],
    [0.176, 0.971],
    [0.074, 1.263],
    [0, 1.293],
  ]);
  m.part(body, slate, -0.155, 1.001, 0, 1, 1, 0.701).rotation.z = -Math.PI / 2;
  m.oval(silver, -0.294, 0.867, 0, 2.148, 0.668, 0.623);
  for (const s of sides) {
    m.oval(slate, 1.31, 1.003 + s * 0.236, 0, 0.194, 0.845, 0.104).rotation.z = -s * 0.64;
    m.oval(gold, -1.037, 1.04, s * 0.225, 0.134, 0.134, 0.048);
    m.oval(ink, -1.037, 1.042, s * 0.249, 0.081, 0.081, 0.031);
    m.oval(0x455d72, -0.201, 0.944, s * 0.331, 0.781, 0.148, 0.075).rotation.z = -0.31;
  }
  m.oval(slate, -0.119, 1.489, 0, 0.164, 0.59, 0.098).rotation.z = -0.68;
}

export function exhibit(id: string) {
  const m = new Model();
  switch (id) {
    case 'aomori-tsugaru-jumbo-kokeshi':
      kokeshi(m);
      break;
    case 'aomori-gassho-dogu':
      clayFigure(m, true);
      break;
    case 'aomori-kamegaoka':
      clayFigure(m, false);
      break;
    case 'aomori-enburi':
      eboshi(m);
      break;
    case 'aomori-towada-statue':
      maidens(m);
      break;
    case 'aomori-oma-tuna':
      tuna(m);
      break;
    default:
      return undefined;
  }
  return m;
}
