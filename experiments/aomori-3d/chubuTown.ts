import { CylinderGeometry, ExtrudeGeometry, Shape, SphereGeometry } from 'three';
import { Model, glass, ivory, sides, slate } from './model';

// These are the town entrance icons, separate from the atlas landmarks.
const fronts = {
  niigata: { wall: 0xe6dfce, roof: 0x3a444e, cloth: 0x285681, pitch: 0.51 },
  toyama: { wall: 0xe7c8a4, roof: 0x334457, cloth: 0x1b6464, pitch: 0.59 },
  ishikawa: { wall: 0xad5140, roof: 0x383d49, cloth: 0x702643, pitch: 0.4 },
  fukui: { wall: 0xe6c099, roof: 0x455058, cloth: 0x375868, pitch: 0.52 },
  nagano: { wall: 0xf5e6cb, roof: 0x413d42, cloth: 0x315465, pitch: 0.54 },
  yamanashi: { wall: 0xfbf2d8, roof: 0x363c52, cloth: 0x673f75, pitch: 0.41 },
  shizuoka: { wall: 0xf3d799, roof: 0x3d5357, cloth: 0x39753b, pitch: 0.35 },
  aichi: { wall: 0xb95838, roof: 0x286159, cloth: 0x18504f, pitch: 0.4 },
  gifu: { wall: 0xb87946, roof: 0x745335, cloth: 0x314562, pitch: 0.7 },
  mie: { wall: 0xefce8b, roof: 0x423e41, cloth: 0x953726, pitch: 0.34 },
};
type Town = keyof typeof fronts;
export const isChubuTown = (id: string): id is Town => Object.hasOwn(fronts, id);

const dark = 0x472a20,
  wood = 0x764425,
  brass = 0xe7b14a;
const cap = new CylinderGeometry(0.27, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
const dome = new SphereGeometry(0.5, 14, 6, 0, 2 * Math.PI, 0, Math.PI / 2);

function copperTower(m: Model, roof: number) {
  m.part(cap, roof, 0, 2.53, 0, 4.1, 0.74, 2.69);
  for (const s of sides) {
    m.box(ivory, s * 1.59, 1.34, 1.1, 0.16, 2.09, 0.16);
    m.part(cap, roof, s * 1.43, 2.57, 0.55, 1.23, 0.71, 1.66);
    m.post(brass, s * 1.43, 2.98, 0.55, 0.105, 0.27);
  }
  m.box(0xb35637, 0, 2.56, 0.61, 1.03, 1.28, 1.22);
  m.box(ivory, 0, 3.12, 0.61, 1.17, 0.12, 1.31);
  m.post(brass, 0, 2.735, 1.247, 0.623, 0.081).rotation.x = Math.PI / 2;
  m.post(ivory, 0, 2.735, 1.306, 0.505, 0.052).rotation.x = Math.PI / 2;
  m.box(slate, 0, 2.816, 1.344, 0.04, 0.193, 0.027);
  m.box(slate, 0.083, 2.728, 1.344, 0.181, 0.039, 0.027);
  m.part(dome, roof, 0, 3.16, 0.61, 1.31, 1.29, 1.31);
  m.post(brass, 0, 3.877, 0.61, 0.091, 0.323);
  m.oval(brass, 0, 4.048, 0.61, 0.188, 0.188, 0.188);
}

function tiledGable(m: Model, id: Town) {
  const { pitch, roof, wall } = fronts[id];
  const rise = Math.tan(pitch) * 1.31;
  const ridge = 2.26 + rise;
  const end = new Shape();
  end.moveTo(-1.1, 0);
  end.lineTo(0, rise * 0.84);
  end.lineTo(1.1, 0);
  end.closePath();
  const gable = new ExtrudeGeometry(end, { depth: 3.51, bevelEnabled: false });
  gable.rotateY(Math.PI / 2);
  m.part(gable, wall, -1.755, ridge - rise * 0.84, 0);
  m.box(wall, 0, 2.31, 0, 3.51, 0.35, 2.2);
  for (const s of sides) {
    const slope = m.box(
      roof,
      0,
      ridge - rise / 2,
      s * 0.655,
      4.01,
      id === 'gifu' ? 0.25 : 0.121,
      1.38 / Math.cos(pitch),
    );
    slope.rotation.x = s * pitch;
    for (let j = -11; j <= 11; j++)
      m.box(
        id === 'gifu' ? 0x886a43 : 0x252f36,
        j * 0.174,
        ridge - rise / 2 + (id === 'gifu' ? 0.141 : 0.066),
        s * 0.655,
        0.039,
        0.044,
        1.38 / Math.cos(pitch),
      ).rotation.x = s * pitch;
    m.box(wood, s * 1.77, 2.29 + rise * 0.45, 0, 0.065, rise * 0.98, 0.084);
    m.box(dark, s * 1.77, 2.39, 0, 0.088, 0.101, 2.11);
    for (const z of sides) m.beam(wood, [s * 1.79, 2.3, z * 1.25], [s * 1.79, ridge - 0.045, 0], 0.092);
  }
  m.box(roof, 0, ridge + 0.096, 0, 4.13, 0.184, 0.192);
  if (id === 'gifu')
    for (let i = -4; i <= 4; i++) m.box(dark, i * 0.398, ridge + 0.137, 0, 0.098, 0.095, 0.55);
}

export function chubuTown(id: Town) {
  const m = new Model();
  const { wall, roof, cloth } = fronts[id];
  const city = id === 'aichi';
  const frame = city ? 0xe8d3ad : dark;
  const port = id === 'niigata';
  m.box(0x837565, 0, 0.104, 0, 3.66, 0.208, 2.36);
  // The Niigata marker sits on the shoreline, with the rear wall over water.
  if (port) {
    for (const side of sides)
      for (let i = -4; i <= 4; i++) m.box(0x635b51, 0.4 * i, 0.1, 1.153 * side, 0.38, 0.2, 0.14);
  }
  m.box(wall, 0, 1.226, 0, 3.51, 2.085, 2.205);
  for (const y of [0.26, 1.31, 2.226]) m.box(frame, 0, y, 0, 3.645, 0.114, 2.283);
  for (const s of sides) {
    for (const x of [-1.725, -0.546, 0.546, 1.725]) m.box(frame, x, 1.212, 1.114 * s, 0.102, 2.12, 0.103);
    for (const x of [-1.14, 0, 1.14]) {
      for (const y of [0.815, 1.778]) {
        if (!x && y < 1) continue;
        m.box(frame, x, y, s * 1.123, 0.989, 0.748, 0.091);
        m.box(city ? glass : 0xffd994, x, y, s * 1.172, 0.863, 0.602, 0.036);
        const panes = city ? 2 : id === 'ishikawa' ? 7 : 4;
        for (let j = 1; j < panes; j++)
          m.box(frame, x + 0.88 * (j / panes - 0.5), y, s * 1.204, 0.042, 0.632, 0.044);
        m.box(frame, x, y + 0.111, s * 1.215, 0.914, 0.045, 0.037);
      }
    }
    for (const z of [-0.64, 0, 0.64]) {
      m.box(frame, s * 1.76, 1.72, z, 0.08, 0.724, 0.491);
      m.box(glass, s * 1.81, 1.72, z, 0.055, 0.584, 0.385);
      m.box(frame, s * 1.85, 1.72, z, 0.024, 0.627, 0.048);
    }
    m.box(wood, s * 0.244, 0.73, 1.15, 0.469, 1.05, 0.099);
    m.box(glass, s * 0.244, 0.766, 1.211, 0.376, 0.747, 0.028);
    m.box(dark, s * 1.62, 0.717, 1.42, 0.089, 1.363, 0.089);
    m.post(dark, s * 0.806, 1.035, 1.55, 0.184, 0.421);
    m.oval(city ? 0xffdf90 : 0xf05c37, s * 0.806, 1.042, 1.55, 0.266, 0.367, 0.267);
    m.post(0xffd273, s * 0.806, 1.04, 1.55, 0.268, 0.046);
  }
  m.box(0xb29f85, 0, 0.072, 1.443, 1.51, 0.144, 0.697);
  m.box(0xc9b79b, 0, 0.157, 1.34, 1.25, 0.12, 0.435);
  m.box(roof, 0, 1.391, 1.371, 3.886, 0.107, 0.817).rotation.x = 0.274;
  m.box(city ? brass : wood, 0, 1.284, 1.768, 3.91, 0.073, 0.059);
  for (let i = -2; i <= 2; i++) m.box(cloth, i * 0.232, 1.048, 1.413, 0.22, 0.435, 0.042);
  m.post(ivory, 0, 1.064, 1.447, 0.175, 0.032).rotation.x = Math.PI / 2;
  if (city) copperTower(m, roof);
  else tiledGable(m, id);
  if (id === 'ishikawa' || id === 'mie' || id === 'nagano') {
    m.box(wood, 0, 1.512, 1.333, 3.517, 0.073, 0.384);
    m.box(dark, 0, 1.835, 1.462, 3.536, 0.064, 0.065);
    for (let k = -11; k <= 11; k++) m.box(wood, 0.155 * k, 1.68, 1.466, 0.038, 0.332, 0.053);
  }
  if (id === 'shizuoka' || id === 'yamanashi' || id === 'toyama') {
    for (const s of sides) {
      m.post(wood, s * 1.261, 0.263, 1.537, 0.386, 0.445);
      for (const y of [0.173, 0.358]) m.post(slate, s * 1.261, y, 1.537, 0.406, 0.048);
      if (id === 'shizuoka') m.oval(0x84b737, s * 1.261, 0.485, 1.537, 0.374, 0.174, 0.368);
    }
  }
  m.scale.set(id === 'ishikawa' || id === 'yamanashi' || port ? 0.385 : 0.463, 0.488, 0.455);
  return m;
}
