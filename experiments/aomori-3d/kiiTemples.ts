import { CylinderGeometry } from 'three';
import { Model, ivory, sides, slate } from './model';
import { gate } from './fujiTemples';

const gold = 0xf0b545,
  vermilion = 0xc03d23,
  timber = 0x74422b,
  dark = 0x392924;
const hip = new CylinderGeometry(0.225, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
const octagonal = new CylinderGeometry(0.5, 0.5, 1, 8).rotateY(Math.PI / 8);
const cone = new CylinderGeometry(0.04, 0.5, 1, 8).rotateY(Math.PI / 8);
function tiled(m: Model, y: number, w: number, d: number, h: number, tile = slate) {
  m.box(dark, 0, y - 0.055, 0, w, 0.108, d);
  m.part(hip, tile, 0, y + h * 0.5, 0, w, h, d).name = 'tier';
  m.box(tile, 0, y + h + 0.028, 0, w * 0.34, 0.122, d * 0.34);
  for (const i of sides)
    for (const j of sides) {
      const x = w * i * 0.5,
        z = d * j * 0.5;
      m.beam(tile, [x * 0.31, y + h + 0.04, z * 0.31], [x, y + 0.108, z], 0.096);
      m.beam(tile, [x * 0.61, y + 0.012, z], [x * 1.02, y + 0.123, z], 0.113);
    }
}

function finial(m: Model, y: number, h: number) {
  m.post(0x86662b, 0, y + h * 0.42, 0, 0.088, h);
  for (let i = 0; i < 7; i++) m.post(gold, 0, y + h * (0.1 + i * 0.095), 0, 0.321 - i * 0.024, h * 0.046);
  m.oval(gold, 0, y + h * 0.915, 0, 0.155, 0.235, 0.155);
}

export function pagoda(
  kind: 'horyuji' | 'hokkiji' | 'east' | 'west' | 'kofukuji' | 'yakushiji' | 'tanzan' | 'muroji' | 'nachi',
) {
  const m = new Model();
  const count = {
    horyuji: 5,
    hokkiji: 3,
    east: 3,
    west: 3,
    kofukuji: 5,
    yakushiji: 3,
    tanzan: 13,
    muroji: 5,
    nachi: 3,
  }[kind];
  const thin = kind === 'tanzan',
    paired = kind === 'yakushiji';
  const lacquer = ['muroji', 'nachi', 'yakushiji', 'tanzan'].includes(kind);
  const c = lacquer ? vermilion : kind === 'kofukuji' ? 0x483227 : timber;
  const w =
    kind === 'muroji'
      ? 2.46
      : kind === 'horyuji'
        ? 3.55
        : kind === 'east'
          ? 3.09
          : kind === 'west'
            ? 3.27
            : 3.35;
  const step = thin ? 0.48 : paired ? 1.63 : kind === 'nachi' ? 1.31 : 1.063;
  m.box(0xa19986, 0, 0.105, 0, w * 0.77, 0.21, w * 0.77);
  for (let i = 0; i < count; i++) {
    const a = w * (1 - i * (thin ? 0.032 : 0.083)),
      f = a * 0.594,
      b = 0.2 + i * step;
    m.box(lacquer ? ivory : 0xf3d6aa, 0, b + step * 0.4, 0, f, step * 0.8, f);
    for (const s of sides) {
      m.box(c, 0, b + 0.042, s * f * 0.52, f * 1.19, 0.092, 0.209);
      m.box(c, 0, b + step * 0.66, s * f * 0.52, f * 1.27, 0.111, 0.187);
      m.box(dark, 0, b + step * 0.383, s * f * 0.504, f * 0.29, step * 0.57, 0.045);
      for (const q of [-0.49, -0.162, 0.162, 0.49]) {
        m.box(c, q * f, b + step * 0.369, s * f * 0.52, 0.106, step * 0.74, 0.103);
        if (!thin) m.box(c, s * f * 0.51, b + step * 0.371, q * f, 0.105, step * 0.75, 0.105);
      }
    }
    if (paired) tiled(m, b + 0.536, a * 0.828, a * 0.828, 0.282);
    const roofHeight = step * (paired ? 0.192 : 0.32);
    tiled(m, b + step * 0.763, a, a, roofHeight, kind === 'nachi' ? 0x344e50 : slate);
  }
  finial(m, 0.21 + count * step, thin ? 0.888 : 1.341);
  return m;
}

// The rear row of posts and the clerestory remain visible when the player orbits.
export function greatHall(
  kind: 'todaiji' | 'horyuji' | 'toshodaiji' | 'zao' | 'kondo' | 'kongo' | 'lantern',
) {
  const m = new Model(),
    todaiji = kind === 'todaiji',
    lit = kind === 'lantern';
  const bays = todaiji ? 9 : kind === 'toshodaiji' || kind === 'kongo' ? 7 : 5;
  const w = bays * 0.59 + 0.33,
    d = todaiji ? 3.37 : 2.45,
    h = todaiji ? 2.16 : kind === 'zao' ? 1.98 : 1.51;
  const timberPaint = lit ? 0xa63e23 : kind === 'kondo' ? 0xb14f31 : timber;
  const double = todaiji || kind === 'horyuji' || kind === 'zao';
  m.box(0xa8a092, 0, 0.12, 0, w + 0.67, 0.24, d + 0.55);
  m.box(0xc6bb9e, 0, 0.29, 0, w + 0.48, 0.115, d + 0.365);
  m.box(0xe4c69b, 0, 0.335 + h * 0.47, 0, w - 0.35, h * 0.94, d - 0.42);
  for (const s of sides) {
    const z = s * d * 0.5;
    m.box(dark, 0, 0.41, z, w + 0.33, 0.135, 0.405);
    for (let i = 0; i <= bays; i++) {
      const x = w * (i / bays - 0.5);
      m.post(timberPaint, x, 0.336 + h * 0.5, z, 0.16, h);
      m.box(timberPaint, x, 0.258 + h, z, 0.336, 0.158, 0.327);
      if (i === bays) continue;
      const mid = x + (0.5 * w) / bays;
      m.box(
        Math.abs(mid) < 0.33 ? 0x251d19 : 0x583125,
        mid,
        0.368 + h * 0.407,
        z - s * 0.137,
        (w / bays) * 0.86,
        h * 0.762,
        0.168,
      );
      for (const q of [-1, 0, 1])
        m.box(0x996038, mid + q * 0.125, 0.349 + h * 0.445, z - s * 0.035, 0.032, 0.702 * h, 0.031);
      if (lit) for (const f of [0.72, 1.21]) m.oval(0xffc450, mid, f, z + s * 0.153, 0.225, 0.301, 0.186);
    }
    for (const k of [-1, 0, 1]) m.post(timberPaint, s * w * 0.5, 0.324 + h * 0.5, k * d * 0.24, 0.151, h);
    m.box(timberPaint, 0, h + 0.12, z, w + 0.29, 0.163, 0.327);
    m.box(ivory, 0, h + 0.236, z, w + 0.38, 0.086, 0.327);
  }
  for (let i = 0; i < 4; i++)
    m.box(0xc8bea8, 0, 0.055 + i * 0.096, d * 0.5 + 0.685 - i * 0.164, w * 0.29, 0.111, 0.293);
  let y = h + 0.366;
  if (double) {
    tiled(m, y, w + 0.97, d + 1.08, 0.683);
    y += 0.61;
    m.box(ivory, 0, y + 0.335, 0, w * 0.826, 0.806, d * 0.754);
    for (const sign of sides)
      for (let j = -3; j <= 3; j++) {
        m.box(timberPaint, j * w * 0.131, y + 0.34, sign * d * 0.38, 0.128, 0.69, 0.129);
        m.box(dark, j * w * 0.129, y + 0.353, sign * d * 0.391, 0.214, 0.37, 0.048);
      }
    y += 0.694;
  }
  const rise = todaiji ? 1.432 : kind === 'zao' ? 1.347 : 0.934;
  tiled(
    m,
    y,
    w + (double ? 0.428 : 0.984),
    d + (double ? 0.454 : 0.967),
    rise,
    kind === 'kongo' ? 0x665341 : slate,
  );
  m.box(slate, 0, y + rise + 0.152, 0, w * 0.581, 0.17, 0.207);
  if (todaiji) {
    for (const s of sides) {
      m.beam(
        gold,
        [s * w * 0.239, y + rise + 0.173, 0],
        [s * w * 0.307, y + rise + 0.642, 0],
        0.192,
        0.241,
      ).name = 'shibi';
      m.oval(gold, s * w * 0.267, y + rise + 0.301, 0, 0.316, 0.452, 0.282);
      m.beam(0x468683, [0, h + 0.911, d * 0.5 + 0.582], [s * 1.21, h + 0.341, d * 0.5 + 0.582], 0.164, 0.707);
      m.beam(gold, [0, h + 0.848, d * 0.5 + 0.954], [s * 1.21, h + 0.277, d * 0.5 + 0.954], 0.088, 0.084);
    }
  }
  return m;
}

export function roundHall(koya: boolean) {
  const m = new Model();
  const c = koya ? vermilion : timber;
  m.part(octagonal, 0xa39a86, 0, 0.125, 0, 4.03, 0.25, 4.03);
  m.part(octagonal, ivory, 0, 0.886, 0, 3.01, 1.319, 3.01);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * Math.PI) / 4;
    m.post(c, 1.55 * Math.sin(a), 0.935, 1.55 * Math.cos(a), 0.169, 1.412);
    const b = (i * Math.PI) / 4;
    m.box(
      koya ? 0x4e3026 : 0x765030,
      1.404 * Math.sin(b),
      0.806,
      1.404 * Math.cos(b),
      0.718,
      1.12,
      0.076,
    ).rotation.y = b;
  }
  if (koya) {
    tiled(m, 1.642, 4.289, 4.289, 0.748);
    m.oval(ivory, 0, 2.272, 0, 3.367, 1.242, 3.367);
    m.post(vermilion, 0, 2.963, 0, 2.263, 0.748);
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7;
      m.post(0xfb7e38, 1.129 * Math.sin(a), 3.025, 1.129 * Math.cos(a), 0.097, 0.704);
    }
    tiled(m, 3.377, 3.84, 3.84, 0.977);
    finial(m, 4.449, 1.07);
  } else {
    m.part(cone, slate, 0, 2.159, 0, 4.659, 1.278, 4.659);
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * Math.PI) / 4;
      m.beam(0x536270, [0, 2.794, 0], [2.317 * Math.sin(a), 1.611, 2.317 * Math.cos(a)], 0.099);
    }
    m.oval(gold, 0, 2.927, 0, 0.294, 0.39, 0.294);
  }
  return m;
}

export function romon(kind: 'nara' | 'suzaku' | 'koya' | 'toshogu' | 'kii') {
  const darkWood = kind === 'nara';
  const m = gate(darkWood ? 'sanmon' : 'romon');
  const c = darkWood ? 0x55392b : vermilion;
  tiled(m, 1.875, darkWood ? 5.38 : 4.482, 2.629, 0.395, kind === 'toshogu' ? 0x45675a : slate);
  for (const s of sides) {
    m.post(c, s * 0.745, 0.961, 1.017, 0.19, 1.918);
    if (kind === 'suzaku' || kind === 'koya') {
      const x = s * 2.467;
      m.box(0x9e9483, x, 0.113, 0, 1.174, 0.226, 2.143);
      for (const t of sides) m.post(c, x, 0.975, t * 0.859, 0.186, 1.817);
      m.box(c, x, 1.644, 0, 1.393, 0.177, 1.973);
      m.box(slate, x, 1.876, 0, 1.632, 0.148, 2.556);
    }
  }
  if (kind === 'toshogu')
    for (let j = -6; j <= 6; j++) m.oval(gold, j * 0.322, 1.699, 1.087, 0.089, 0.121, 0.093);
  return m;
}
