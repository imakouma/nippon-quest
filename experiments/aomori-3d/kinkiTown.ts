import { CylinderGeometry, ExtrudeGeometry, Shape } from 'three';
import { Model, glass, ivory, sides, slate } from './model';

// Small town entrances use the transition tile, separate from full-size landmark markers.
const shops = {
  shiga: { wall: 0xfff7e3, roof: 0x445263, cloth: 0x184964, pitch: 0.52 },
  kyoto: { wall: 0xd7a073, roof: 0x313947, cloth: 0x993232, pitch: 0.36 },
  hyogo: { wall: 0xa6d0b1, roof: 0x973f32, cloth: 0x296364, pitch: 0.55 },
  osaka: { wall: 0xb45936, roof: 0x354052, cloth: 0xda3928, pitch: 0.32 },
  nara: { wall: 0xf4daae, roof: 0x545964, cloth: 0x573367, pitch: 0.445 },
  wakayama: { wall: 0xf7e2aa, roof: 0x305d55, cloth: 0xe99028, pitch: 0.41 },
};
type Town = keyof typeof shops;
export const isKinkiTown = (id: string): id is Town => Object.hasOwn(shops, id);
const timber = 0x582d21,
  eaves = 0x382523,
  gold = 0xeaad49;
const hip = new CylinderGeometry(0.18, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);

function roofTiles(m: Model, tint: number, pitch: number) {
  const rise = 1.34 * Math.tan(pitch);
  const end = new Shape();
  end.moveTo(-1.13, 0);
  end.lineTo(0, rise * 0.85);
  end.lineTo(1.13, 0);
  end.closePath();
  const gable = new ExtrudeGeometry(end, { depth: 3.52, bevelEnabled: false });
  m.part(gable.rotateY(Math.PI / 2), ivory, -1.76, 2.28 + 0.15 * rise, 0);
  for (const s of sides) {
    const d = 1.39 / Math.cos(pitch);
    m.box(tint, 0, 2.28 + rise * 0.5, 0.67 * s, 4.03, 0.128, d).rotation.x = s * pitch;
    for (let i = -11; i <= 11; i++)
      m.box(0x242f39, i * 0.175, 2.35 + rise * 0.5, 0.67 * s, 0.039, 0.046, d).rotation.x = s * pitch;
    m.box(eaves, 0, 2.203, 1.32 * s, 4.025, 0.084, 0.11);
    for (const z of sides) m.beam(timber, [1.77 * s, 2.28, z * 1.3], [1.77 * s, 2.28 + rise, 0], 0.072);
  }
  m.box(tint, 0, 2.346 + rise, 0, 4.12, 0.16, 0.19);
}

function lantern(m: Model, x: number, y: number, z: number, tint: number) {
  m.post(eaves, x, y, z, 0.2, 0.52);
  m.oval(tint, x, y, z, 0.352, 0.468, 0.352);
  for (const s of sides) m.post(gold, x, y + s * 0.105, z, 0.333, 0.035);
}

export function kinkiTown(id: Town) {
  const { wall, roof, cloth, pitch } = shops[id];
  const m = new Model();
  const port = id === 'hyogo';
  const trim = port ? ivory : timber;
  m.box(0x988678, 0, 0.101, 0, 3.76, 0.202, 2.43);
  m.box(wall, 0, 1.255, 0, 3.52, 2.15, 2.26);
  for (const y of [0.26, 1.36, 2.27]) m.box(trim, 0, y, 0, 3.66, 0.103, 2.32);
  for (const s of sides) {
    for (const x of [-1.72, -0.57, 0.57, 1.72]) m.box(trim, x, 1.24, s * 1.139, 0.1, 2.12, 0.11);
    for (const x of [-1.15, 0, 1.15]) {
      for (const y of [0.81, 1.81]) {
        if (!x && y < 1) continue;
        m.box(trim, x, y, 1.15 * s, 0.98, 0.731, 0.12);
        m.box(port ? glass : 0xffdb99, x, y, 1.218 * s, 0.862, 0.61, 0.027);
        const slats = port ? 1 : id === 'kyoto' || id === 'nara' ? 7 : 3;
        for (let k = 1; k <= slats; k++)
          m.box(trim, x + 0.87 * (k / (slats + 1) - 0.5), y, 1.241 * s, 0.044, 0.65, 0.036);
        m.box(trim, x, y + 0.08, 1.253 * s, 0.91, 0.044, 0.039);
      }
    }
    for (const z of [-0.62, 0.08, 0.72]) {
      m.box(trim, 1.77 * s, 1.81, z, 0.089, 0.697, 0.461);
      m.box(glass, 1.825 * s, 1.81, z, 0.033, 0.557, 0.369);
      m.box(trim, 1.85 * s, 1.81, z, 0.02, 0.59, 0.04);
    }
    m.box(trim, 0.239 * s, 0.773, 1.186, 0.456, 1.11, 0.143);
    m.box(glass, 0.239 * s, 0.775, 1.266, 0.346, 0.897, 0.033);
    m.box(trim, 1.669 * s, 0.74, 1.537, 0.099, 1.43, 0.099);
  }
  roofTiles(m, roof, pitch);
  m.box(0xc2ac96, 0, 0.082, 1.442, 1.32, 0.164, 0.655);
  m.box(roof, 0, 1.442, 1.453, 3.862, 0.112, 0.818).rotation.x = 0.24;
  m.box(trim, 0, 1.319, 1.842, 3.89, 0.078, 0.063);
  if (port) {
    // A projecting bay, white veranda and brick chimney on the hillside of Kobe.
    m.box(wall, -1, 1.82, 1.398, 1.044, 0.812, 0.573);
    m.part(hip, roof, -1, 2.416, 1.36, 1.46, 0.46, 1.04);
    for (const x of [-1.316, -1, -0.684]) {
      m.box(ivory, x, 1.841, 1.691, 0.317, 0.67, 0.035);
      m.box(glass, x, 1.841, 1.719, 0.254, 0.55, 0.023);
    }
    m.box(0x993a29, 1.11, 2.965, -0.61, 0.37, 1.28, 0.41);
    m.box(ivory, 1.11, 3.59, -0.61, 0.461, 0.101, 0.514);
    for (const s of sides)
      for (let i = 0; i < 7; i++) m.box(ivory, (0.646 + i * 0.164) * s, 0.533, 1.568, 0.069, 0.674, 0.072);
  } else {
    for (let i = -2; i <= 2; i++) m.box(cloth, i * 0.238, 1.043, 1.572, 0.221, 0.472, 0.034);
    m.post(ivory, 0, 1.08, 1.601, 0.149, 0.035).rotation.x = Math.PI / 2;
    for (const s of sides) lantern(m, 0.87 * s, 1.013, 1.631, id === 'nara' ? 0xffd873 : 0xed4628);
    if (id === 'osaka') {
      // A bold three-dimensional octopus sign above the arcade.
      m.oval(0xd93325, 0, 2.102, 1.446, 1.12, 1.056, 0.855);
      for (const s of sides) {
        m.oval(ivory, s * 0.212, 2.151, 1.823, 0.216, 0.225, 0.088);
        m.oval(eaves, s * 0.216, 2.145, 1.869, 0.096, 0.123, 0.036);
        for (let j = 0; j < 3; j++)
          m.oval(0xfa5231, s * (0.23 + j * 0.269), 1.733, 1.598, 0.346, 0.262, 0.362);
      }
      m.post(0xfe945b, 0, 1.959, 1.877, 0.286, 0.173).rotation.x = Math.PI / 2;
      m.post(0x912519, 0, 1.959, 1.971, 0.148, 0.03).rotation.x = Math.PI / 2;
    } else if (id === 'shiga') {
      for (const s of sides) {
        m.box(ivory, s * 1.75, 2.38, 0, 0.202, 0.58, 2.46);
        m.part(hip, slate, s * 1.75, 2.72, 0, 0.39, 0.44, 2.742);
      }
    } else if (id === 'wakayama') {
      for (const s of sides) {
        m.box(0x9e5d26, 1.27 * s, 0.246, 1.554, 0.64, 0.306, 0.479);
        for (let j = -1; j <= 1; j++)
          m.oval(0xff9912, 1.27 * s + j * 0.185, 0.413, 1.554, 0.204, 0.203, 0.197);
        m.oval(0x4e872d, 1.27 * s, 0.55, 1.55, 0.198, 0.074, 0.096);
      }
    } else {
      // Kyoto's balcony and the red hanging charms of Naramachi.
      m.box(timber, 0, 1.882, 1.498, 3.61, 0.076, 0.071);
      for (let i = -11; i <= 11; i++) m.box(timber, i * 0.156, 1.694, 1.503, 0.033, 0.356, 0.04);
      if (id === 'nara')
        for (let i = 0; i < 5; i++) m.oval(0xcf392e, 1.455, 1.105 - i * 0.143, 1.654, 0.154, 0.144, 0.152);
    }
  }
  m.scale.set(id === 'shiga' || port ? 0.37 : 0.454, 0.493, 0.438);
  return m;
}

// The puppet theatre is the island's original inspectable landmark, not a mainland atlas entry.
export function awajiStage() {
  const m = new Model();
  m.box(timber, 0, 0.079, 0, 0.934, 0.158, 0.591);
  m.box(0x2f2431, 0, 0.496, -0.19, 0.851, 0.72, 0.135);
  for (const s of sides) {
    m.box(0x9e331d, 0.394 * s, 0.51, 0.118, 0.069, 0.785, 0.078);
    m.box(0x763455, 0.314 * s, 0.531, 0.161, 0.134, 0.73, 0.048);
    m.box(slate, 0, 0.929, s * 0.155, 0.984, 0.072, 0.391).rotation.x = s * 0.39;
    m.oval(s === 1 ? 0xe95233 : 0x368d9e, 0.137 * s, 0.359, 0.086, 0.243, 0.318, 0.157);
    m.oval(ivory, 0.137 * s, 0.567, 0.101, 0.155, 0.162, 0.128);
    m.oval(eaves, 0.154 * s, 0.638, 0.083, 0.192, 0.091, 0.161);
  }
  m.box(gold, 0, 0.765, 0.176, 0.608, 0.059, 0.058);
  return m;
}
