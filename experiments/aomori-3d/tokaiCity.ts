import { TorusGeometry } from 'three';
import { Model, glass, ivory, sides, silver, slate } from './model';

const ring = new TorusGeometry(0.5, 0.025, 6, 32).rotateX(Math.PI / 2);
const chrome = 0xd6e2df,
  sky = 0x4a9ab5,
  concrete = 0xb9aea0;

// The four splayed legs carry a square viewing gallery. Keep the bracing open against the sky.
export function mirai() {
  const m = new Model();
  const widths = [1.3, 0.878, 0.584, 0.396, 0.294, 0.251];
  m.box(0xb3a592, 0, 0.082, 0, 3.296, 0.164, 3.296);
  m.box(glass, 0, 0.485, 0, 1.623, 0.804, 1.623);
  m.box(chrome, 0, 0.944, 0, 1.822, 0.143, 1.822);
  for (let i = 0; i < widths.length - 1; i++) {
    const a = widths[i]!,
      b = widths[i + 1]!,
      y = 0.179 + i;
    for (const s of sides)
      for (const t of sides) {
        m.beam(chrome, [s * a, y, t * a], [s * b, y + 1, t * b], 0.126);
        m.beam(silver, [s * a, y, t * a], [-s * b, y + 1, t * b], 0.055);
        m.beam(silver, [s * a, y, t * a], [s * b, y + 1, -t * b], 0.055);
        if (t === 1) m.box(slate, s * b, y + 1, 0, 0.097, 0.073, b * 2);
        if (s === 1) m.box(slate, 0, y + 1, t * b, b * 2, 0.073, 0.097);
      }
  }
  m.post(slate, 0, 2.608, 0, 0.286, 4.948);
  for (let i = 0; i < 5; i++) {
    const w = i === 1 ? 1.697 : i === 3 ? 1.387 : 1.87 - i * 0.104;
    m.box(i % 2 ? glass : chrome, 0, 5.119 + i * 0.188, 0, w, i % 2 ? 0.275 : 0.132, w);
  }
  for (const s of sides)
    for (let i = -3; i <= 3; i++) {
      m.box(chrome, i * 0.24, 5.29, s * 0.858, 0.042, 0.278, 0.043);
      m.box(chrome, s * 0.858, 5.29, i * 0.24, 0.042, 0.278, 0.043);
    }
  for (let i = 0; i < 6; i++)
    m.post(i % 2 ? 0xdd5135 : chrome, 0, 6.218 + i * 0.407, 0, 0.57 - i * 0.096, 0.44);
  m.post(chrome, 0, 8.683, 0, 0.04, 0.655);
  return m;
}

export function oasis() {
  const m = new Model();
  m.oval(0x7fa44b, 0, 0.086, 0, 5.246, 0.182, 3.469);
  m.oval(concrete, 0, 0.181, 0, 4.876, 0.174, 3.178);
  m.oval(0x467a87, 0, 0.272, 0, 3.645, 0.133, 2.172);
  for (const s of sides)
    for (const t of sides) {
      const x = s * 1.243,
        z = t * 0.638;
      m.post(0x6e8990, x, 0.998, z, 0.176, 1.63);
      m.beam(chrome, [x, 0.973, z], [x + s * 0.696, 1.716, z + t * 0.165], 0.082);
      m.beam(chrome, [x, 1.04, z], [x - s * 0.68, 1.715, z + t * 0.373], 0.077);
    }
  m.oval(sky, 0, 1.731, 0, 5.07, 0.234, 3.07);
  m.part(ring, chrome, 0, 1.773, 0, 5.09, 2.07, 3.098);
  m.oval(0x33c2cf, 0, 1.846, 0, 4.558, 0.166, 2.49);
  m.part(ring, ivory, 0, 1.859, 0, 4.632, 1.085, 2.581);
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.48;
    const length = 2.914 * Math.sqrt(1 - (x / 2.52) ** 2);
    m.box(0x95e1e1, x, 1.907, 0, 0.029, 0.032, length * 0.841);
    m.box(silver, x, 1.603, 0, 0.056, 0.127, length);
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    m.post(chrome, 2.523 * Math.cos(a), 1.901, 1.531 * Math.sin(a), 0.042, 0.226);
  }
  m.part(ring, chrome, 0, 2.019, 0, 5.05, 0.62, 3.06);
  return m;
}

export function planetarium() {
  const m = new Model();
  m.box(concrete, 0, 0.097, 0, 5.649, 0.194, 2.65);
  for (const s of sides) {
    m.box(0xb5bdc0, s * 1.922, 1.224, 0, 1.651, 2.21, 2.356);
    for (let i = 0; i < 5; i++) {
      const y = 0.355 + i * 0.412;
      m.box(glass, s * 1.916, y, 0, 1.707, 0.211, 2.405);
      m.box(0xd2d7d1, s * 1.916, y + 0.156, 0, 1.786, 0.107, 2.45);
    }
    for (let i = -2; i <= 2; i++) m.box(ivory, s * 1.916 + i * 0.312, 1.24, 1.224, 0.04, 2.15, 0.063);
    m.box(slate, s * 1.944, 2.368, 0, 1.87, 0.144, 2.568);
  }
  m.box(glass, 0, 0.456, 0, 2.388, 0.688, 1.754);
  m.box(chrome, 0, 0.762, 0, 2.421, 0.132, 2.431);
  m.oval(0xbac8d2, 0, 1.957, 0.304, 2.625, 2.625, 2.625);
  for (let i = -2; i <= 2; i++) {
    const r = 2.628 * Math.sqrt(1 - (i * 0.287) ** 2);
    m.part(ring, 0x879ca3, 0, 1.957 + i * 0.378, 0.304, r, 0.631, r);
  }
  return m;
}

export function museumWing(kind: 'mie' | 'tsu' | 'plane' | 'pearl' | 'pottery' | 'mist') {
  const m = new Model();
  const brick = kind === 'tsu',
    pearl = kind === 'pearl',
    plane = kind === 'plane',
    pottery = kind === 'pottery';
  const light = kind === 'mist';
  const paint = brick ? 0xa05d45 : pottery ? 0xe1ae77 : light ? 0x353b46 : 0xe2dfd0;
  const w = pearl ? 3.45 : plane ? 5.96 : brick ? 4.63 : pottery ? 4.83 : light ? 5.1 : 5.42;
  m.box(concrete, 0, 0.113, 0, w + 0.42, 0.221, 2.78);
  m.box(paint, 0, 0.833, -0.283, w, 1.367, 1.829);
  m.box(glass, 0, 0.724, 0.715, w * 0.864, 0.912, 0.36);
  for (let i = -4; i <= 4; i++)
    m.box(light ? cedarBrown : chrome, i * w * 0.099, 0.715, 0.915, 0.045, 0.919, 0.058);
  m.box(paint, -w * 0.087, 1.41, 0.943, w * 0.864, 0.335, 0.681);
  m.box(slate, 0, 1.578, -0.202, w + 0.032, 0.128, 2.14);
  if (plane) {
    const craft = new Model();
    craft.oval(silver, 0, 0.254, 0, 0.453, 0.407, 3.29);
    craft.deck(
      chrome,
      [
        [-1.902, 0.381],
        [-0.195, -0.67],
        [0.195, -0.67],
        [1.902, 0.381],
        [1.902, 0.641],
        [0, 0.251],
        [-1.902, 0.641],
      ],
      0.211,
      0.132,
    );
    craft.oval(sky, 0, 0.417, -0.672, 0.32, 0.174, 0.53);
    craft.box(0xc74333, 0, 0.507, 1.216, 0.112, 0.545, 0.54).rotation.x = 0.316;
    craft.box(ivory, 0, 0.349, 1.227, 1.149, 0.107, 0.34);
    craft.rotation.y = 1.183;
    craft.position.y = 1.632;
    m.add(craft);
  } else if (pearl) {
    m.oval(ivory, 0, 2.023, 0, 1.28, 1.28, 1.28);
    m.part(ring, 0xbf9146, 0, 1.688, 0, 1.302, 3.3, 1.302);
  } else if (pottery) {
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 0.657,
        y = 0.263 + Math.abs(i - 3) ** 2 * 0.105;
      m.box(0xbc7754, x, y / 2 + 1.62, -0.265, 0.657, y, 1.943);
      m.box(0x86a44a, x, y + 1.638, -0.265, 0.661, 0.095, 1.972);
    }
  } else {
    m.box(paint, 0.658, 1.913, -0.209, w * 0.64, 0.563, 1.809);
    m.box(glass, 0.658, 1.951, 0.698, w * 0.579, 0.287, 0.056);
    m.box(brick ? 0x784033 : slate, 0.658, 2.235, -0.209, w * 0.66, 0.106, 1.943);
    if (brick) m.part(ring, 0xb55930, -1.321, 0.697, 1.218, 0.886, 2.095, 0.886).rotation.z = 1.21;
    if (kind === 'mie')
      for (let i = 0; i < 6; i++) m.box(0xab8b67, -2.292 + i * 0.192, 0.897, 1.232, 0.085, 1.524, 0.151);
  }
  return m;
}
const cedarBrown = 0x9f764f;

export function imperial() {
  const m = new Model();
  const buff = 0xebc78e,
    brown = 0x885137;
  m.box(0x6ab7b3, 0, 0.112, 1.14, 5.874, 0.203, 1.743);
  m.box(buff, 0, 0.851, -0.461, 5.644, 1.672, 2.371);
  for (const s of sides) {
    m.box(brown, s * 1.924, 1.063, 0.768, 1.928, 1.121, 0.608);
    for (let i = -3; i <= 3; i++) m.box(buff, s * 1.924 + i * 0.279, 1.05, 1.096, 0.091, 1.165, 0.142);
    m.box(0x587063, s * 1.982, 1.773, -0.148, 2.324, 0.184, 2.892);
    m.box(buff, s * 1.102, 1.431, 0.244, 0.459, 2.746, 1.712);
    for (let i = 0; i < 6; i++) m.box(brown, s * 1.102, 0.653 + i * 0.36, 1.113, 0.482, 0.104, 0.105);
    m.box(0x8cae62, s * 2.138, 0.346, 1.655, 1.32, 0.328, 0.376);
  }
  for (let i = -3; i <= 3; i++) m.box(glass, i * 0.244, 1.48, 0.768, 0.188, 1.981, 0.111);
  for (let i = 0; i < 3; i++)
    m.box(i === 1 ? brown : buff, 0, 2.549 + i * 0.122, 0, 2.912 - i * 0.317, 0.141, 2.621 - i * 0.256);
  m.box(0x587063, 0, 1.218, 1.117, 2.069, 0.166, 0.922);
  return m;
}

export function zooEntrance() {
  const m = new Model();
  m.box(0xb2aca1, 0, 0.086, 0, 5.96, 0.169, 1.854);
  for (const side of sides) {
    m.box(ivory, side * 2.219, 0.823, 0, 1.118, 1.315, 1.426);
    m.box(glass, side * 2.219, 0.935, 0, 1.136, 0.608, 1.459);
    for (const face of sides) {
      m.box(0x436a5f, side * 2.219, 0.629, face * 0.811, 1.149, 0.081, 0.225);
      for (let i = -1; i <= 1; i++)
        m.box(chrome, side * 2.219 + i * 0.439, 0.93, face * 0.751, 0.072, 0.682, 0.052);
    }
    m.box(0x406d5d, side * 0.775, 0.553, 0.276, 0.219, 0.762, 0.876);
    m.box(chrome, side * 0.775, 0.94, 0.276, 0.242, 0.064, 0.893);
    m.box(0x558160, side * 2.219, 1.554, 0, 1.41, 0.13, 1.729);
    for (let i = 1; i <= 2; i++) m.post(0x356052, side * i * 0.775, 1.011, 0, 0.132, 1.703);
    m.box(0x499389, side * 0.864, 1.92, 0, 1.92, 0.138, 1.34).rotation.z = -0.129 * side;
    m.oval(0xd1bd73, side * 0.192, 2.378, 0, 0.345, 0.472, 0.22).rotation.z = -0.549 * side;
  }
  m.box(0x24453a, 0, 1.788, 0, 3.67, 0.19, 1.319);
  m.oval(0x8b9f57, 0, 2.235, 0, 0.431, 0.286, 0.339);
  return m;
}
