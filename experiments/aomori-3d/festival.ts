import * as T from 'three';
import { Model, ivory, sides } from './model';

const lacquer = 0xc63828;
const scarlet = 0xf3552e;
const indigo = 0x244677;
const ink = 0x2f2026;
const gold = 0xf5af37;
const paper = 0xffda89;
const timber = 0x8b4928;
const rim = new T.TorusGeometry(0.184, 0.045, 6, 16);
const cone = new T.ConeGeometry(0.5, 1, 8);

function lantern(m: Model, x: number, y: number, z: number) {
  m.oval(paper, x, y, z, 0.148, 0.222, 0.148);
  m.post(lacquer, x, y, z, 0.149, 0.036);
  for (const side of sides) m.post(ink, x, y + side * 0.101, z, 0.087, 0.034);
}

function cart(m: Model) {
  for (const side of sides) {
    m.box(timber, side * 0.84, 0.358, 0, 0.105, 0.113, 2.29);
    for (const face of sides) {
      const x = side * 1.11,
        z = face * 0.55;
      m.part(rim, ink, x, 0.229, z).rotation.y = Math.PI / 2;
      for (let i = 0; i < 4; i++)
        m.box(timber, x, 0.229, z, 0.074, 0.332, 0.04).rotation.x = (i * Math.PI) / 4;
      m.post(gold, x, 0.229, z, 0.115, 0.16).rotation.z = Math.PI / 2;
    }
  }
  m.box(timber, 0, 0.431, 0, 2.63, 0.157, 1.728);
  m.box(ink, 0, 0.529, 0, 2.73, 0.073, 1.816);
  m.box(lacquer, 0, 0.665, 0, 2.56, 0.237, 1.67);
  m.box(gold, 0, 0.797, 0, 2.669, 0.048, 1.778);
  for (const side of sides) {
    for (let i = -4; i <= 4; i++) lantern(m, i * 0.269, 0.667, side * 0.878);
    for (let i = -2; i <= 2; i++) m.box(0xffcb69, side * 1.294, 0.666, i * 0.295, 0.047, 0.146, 0.068);
  }
}

// Tilt the paper face up towards the elevated camera. All markings follow its curved surface.
function head(m: Model, x: number, y: number, z: number, scale: number, ceremonial = false) {
  const h = new Model();
  h.position.set(x, y, z);
  h.scale.setScalar(scale);
  h.rotation.x = -0.36;
  m.add(h);
  h.oval(ink, 0, 0.124, -0.132, 1.164, 1.109, 0.955);
  h.oval(0xffc59b, 0, 0, 0.097, 0.995, 0.937, 0.782);
  h.oval(0xe58860, 0, -0.069, 0.483, 0.124, 0.177, 0.127);
  h.oval(ink, 0, -0.238, 0.423, 0.364, 0.118, 0.067);
  h.oval(ivory, 0, -0.216, 0.458, 0.251, 0.044, 0.022);
  for (const side of sides) {
    h.oval(ink, side * 0.278, 0.163, 0.425, 0.419, 0.075, 0.084).rotation.z = side * 0.35;
    h.oval(ivory, side * 0.218, 0.067, 0.444, 0.257, 0.105, 0.051).rotation.z = side * 0.28;
    h.oval(ink, side * 0.172, 0.065, 0.476, 0.069, 0.097, 0.048);
    h.oval(lacquer, side * 0.296, -0.04, 0.414, 0.316, 0.054, 0.069).rotation.z = side * 0.535;
    h.oval(ink, side * 0.497, 0.031, 0.161, 0.175, 0.6, 0.269).rotation.z = side * 0.43;
  }
  if (ceremonial) {
    h.part(cone, gold, 0, 0.783, -0.097, 1.281, 0.6, 1.122);
    h.oval(paper, 0, 0.503, 0, 1.345, 0.104, 1.193);
  } else {
    h.oval(indigo, 0, 0.469, -0.068, 1.322, 0.507, 1.143);
    h.oval(ink, 0, 0.39, 0.07, 1.4, 0.104, 1.167);
    h.oval(gold, 0, 0.5, 0.505, 0.22, 0.239, 0.117);
    for (const side of sides) {
      h.beam(gold, [0, 0.494, 0.46], [side * 0.43, 0.686, 0.408], 0.109);
      h.beam(gold, [side * 0.413, 0.67, 0.407], [side * 0.615, 1.004, 0.302], 0.079);
    }
  }
}

function figure(m: Model, tall: boolean) {
  const rise = tall ? 0.687 : 0;
  m.oval(indigo, 0, 1.12, 0, 2.309, 0.823, 1.545);
  m.oval(lacquer, 0, 1.359 + rise / 2, 0, 1.681, 1.27 + rise, 1.348);
  for (const side of sides) {
    m.beam(gold, [side * 0.526, 1.846 + rise, 0.477], [-side * 0.25, 1.297 + rise, 0.681], 0.127, 0.065);
    const y = 1.62 + rise + side * 0.148;
    m.oval(scarlet, side * 0.798, y, 0.035, 0.913, 1.047, 0.91).rotation.z = side * 0.63;
    m.oval(indigo, side * 0.993, y, 0.425, 0.773, 0.79, 0.586);
    m.oval(gold, side * 1.007, y, 0.601, 0.598, 0.631, 0.371);
    m.oval(0xffbd89, side * 1.012, y, 0.755, 0.486, 0.504, 0.424);
    for (let i = 0; i < 3; i++) {
      m.oval(i === 1 ? paper : gold, side * (0.41 + i * 0.322), 1.053 + i * 0.085, 0.663, 0.476, 0.36, 0.3);
    }
    if (tall) {
      m.post(ink, side * 1.161, 1.821, -0.659, 0.049, 2.042);
      for (let i = 0; i < 6; i++) lantern(m, side * 1.161, 1.206 + i * 0.288, -0.659);
    }
  }
  m.oval(ink, 0, 1.27 + rise * 0.56, 0, 1.833, 0.235, 1.451);
  m.oval(gold, 0, 1.284 + rise * 0.56, 0.72, 0.341, 0.242, 0.089);
  head(m, 0, 2.218 + rise, 0.298, tall ? 1.19 : 1.162);
}

// Each pair of paper leaves folds around a radial bamboo rib. The reverse carries a sun crest.
function fan(m: Model) {
  const radius = 1.659;
  const point = (i: number, r: number): [number, number, number] => [
    r * Math.sin(i * 0.142),
    0.839 + r * Math.cos(i * 0.142),
    i % 2 === 0 ? -0.116 : 0.051,
  ];
  const wedge = new T.Shape([new T.Vector2(), new T.Vector2(-0.128, radius), new T.Vector2(0.128, radius)]);
  const paperLeaf = new T.ExtrudeGeometry(wedge, { depth: 0.113, bevelEnabled: false });
  for (let i = -8; i < 8; i++) {
    m.part(paperLeaf, i % 2 === 0 ? lacquer : scarlet, 0, 0.839, -0.066).rotation.z = -(i + 0.5) * 0.142;
    m.beam(gold, [0, 0.839, 0], point(i, radius), 0.039, 0.1);
    m.beam(ink, point(i, radius), point(i + 1, radius), 0.086, 0.127);
    m.beam(paper, point(i, radius - 0.094), point(i + 1, radius - 0.094), 0.068, 0.115);
  }
  m.oval(indigo, 0, 1.202, 0, 1.552, 0.728, 0.828);
  m.oval(gold, 0, 1.81, -0.145, 0.957, 0.965, 0.157);
  m.oval(lacquer, 0, 1.81, -0.228, 0.629, 0.629, 0.085);
  head(m, 0, 1.795, 0.153, 0.851);
}

function tiers(m: Model) {
  for (let level = 0; level < 2; level++) {
    const w = 2.416 - level * 0.746;
    const y = 0.946 + level * 0.655;
    m.box(lacquer, 0, y, 0, w, 0.246, w * 0.531);
    m.box(indigo, 0, y + 0.167, 0, w + 0.12, 0.115, w * 0.578);
    m.box(gold, 0, y + 0.247, 0, w + 0.155, 0.065, w * 0.598);
    for (const side of sides) {
      lantern(m, side * w * 0.472, y + 0.442, 0);
      for (let j = -2; j <= 2; j++) m.box(ivory, j * w * 0.181, y, side * w * 0.273, 0.092, 0.154, 0.074);
    }
  }
  for (const side of sides) {
    m.oval(indigo, side * 0.775, 1.35, 0.489, 0.473, 0.501, 0.428);
    head(m, side * 0.775, 1.588, 0.546, 0.355, true);
  }
  m.oval(scarlet, 0, 2.013, 0, 0.952, 0.668, 0.822);
  head(m, 0, 2.31, 0.165, 0.722, true);
}

export function festival(id: string) {
  const m = new Model();
  switch (id) {
    case 'aomori-nebuta':
      figure(m, false);
      break;
    case 'aomori-tachineputa':
      figure(m, true);
      break;
    case 'aomori-hirosaki-neputa':
      fan(m);
      break;
    case 'aomori-sansha-dashi':
      tiers(m);
      break;
    default:
      return undefined;
  }
  cart(m);
  m.userData.isFestivalFloat = true;
  return m;
}
