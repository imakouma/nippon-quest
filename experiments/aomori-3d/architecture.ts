import { chugokuModel } from './chugoku';
import { shikokuModel } from './shikoku';
import { kyushuNorthModel } from './kyushuNorth';
import { kyushuSouthModel } from './kyushuSouth';
import { okinawaModel } from './okinawa';
import { hokkaidoModel } from './hokkaido';
import { ouNorthModel } from './ouNorth';
import { ouSouthModel } from './ouSouth';
import { hokurikuModel } from './hokuriku';
import { fujiModel } from './fuji';
import { tokaiModel } from './tokai';
import { keijiModel } from './keiji';
import { hanshinModel } from './hanshin';
import { kiiModel } from './kii';
import { tokyoBayModel } from './tokyoBay';
import { kantoEastModel } from './kantoEast';
import { kantoNorthModel } from './kantoNorth';
import { travelGroup, type RegionId } from './regions';
import { peaks } from './peaks';
import { exhibit } from './exhibits';
import { waterside } from './waterside';
import { Model, glass, ivory, sides, silver, slate } from './model';
import { harbour } from './harbour';
import { heritage } from './heritage';
import { coast } from './coast';
import { festival } from './festival';

function hall(id: string) {
  const m = new Model();
  const tower = id === 'aomori-tachineputa-hall';
  const gallery = id === 'aomori-hacchi';
  const lodge = id === 'aomori-oirase-museum';
  const w = tower ? 3 : 4.3,
    depth = 2.36;
  m.box(0xadaba0, 0, 0.059, 0, w, 0.118, depth);
  const facade = (x: number, z: number, width: number, d: number, h: number, pane: number, paint: number) => {
    m.box(paint, x, h / 2 + 0.11, z, width, h, d);
    m.box(0x585f5c, x, h + 0.108, z, width + 0.04, 0.055, d + 0.04);
    m.box(0xcbd0c7, x, h + 0.149, z, width + 0.074, 0.043, d + 0.074);
    m.box(0x929d9d, x, h + 0.174, z, width - 0.126, 0.02, d - 0.126);
    const floors = Math.round(h / 0.66);
    for (const side of sides) {
      for (let i = 0; i < floors; i++) {
        const step = h / floors;
        const y = 0.1 + step * (i + 0.5);
        const cols = Math.max(2, Math.floor(width / 0.45));
        const spacing = (width - 0.19) / cols;
        for (let j = 0; j < cols; j++) {
          const wx = x + (j - (cols - 1) * 0.5) * spacing;
          const wz = z + side * (d / 2 + 0.017);
          m.box(glass, wx, y, wz, spacing * pane, step * 0.79, 0.04);
          m.box(
            (j + i) % 4 === 1 ? 0x659aa9 : 0x417392,
            wx,
            y + 0.04,
            wz + side * 0.024,
            spacing * pane * 0.87,
            step * 0.54,
            0.015,
          );
        }
        for (const dz of [-0.24, 0, 0.24])
          m.box(0x33546b, x + side * (width * 0.5 + 0.012), y, z + dz * d, 0.027, step * 0.65, d * 0.137);
      }
    }
  };
  if (tower || gallery) {
    const h = tower ? 4.04 : 2.36;
    facade(0, -0.11, w - 0.38, 1.82, h, 0.95, tower ? 0x8d796b : 0xe4e8e2);
    for (const s of sides) {
      m.box(
        tower ? 0xb4a18d : ivory,
        s * (w * 0.5 - 0.3),
        h * 0.5 + 0.12,
        0.86,
        tower ? 0.34 : 0.115,
        h,
        0.18,
      );
      m.box(slate, s * 0.72, h + 0.293, -0.35, 0.49, 0.233, 0.72);
      for (let i = -2; i <= 2; i++) m.box(silver, s * 0.72 + i * 0.079, h + 0.414, -0.35, 0.024, 0.028, 0.65);
    }
  } else if (lodge) {
    facade(0, 0, 3.76, 1.73, 1.34, 0.6, 0xc68754);
    for (let i = -9; i <= 9; i++) {
      m.box(0x8c5332, i * 0.195, 0.8, 0.919, 0.041, 1.34, 0.1);
      m.box(0x5f7771, i * 0.195, 1.558, 0, 0.024, 0.033, 1.79);
    }
    m.box(0x385e51, 0, 1.54, 0, 4.14, 0.125, 2.17);
    m.box(0xa67453, 1.36, 1.76, -0.48, 0.3, 0.48, 0.36);
  } else if (id === 'aomori-towada-art-center') {
    facade(0, 0, 3.86, 0.63, 0.85, 0.95, 0xbae1e5);
    for (const [x, z, w, h] of [
      [-1.56, 0.236, 0.99, 1.39],
      [-0.115, -0.18, 1.28, 2.12],
      [1.421, 0.16, 1.12, 1.64],
    ] as const)
      facade(x, z, w, 1.219, h, 0.44, 0xfffdf4);
  } else {
    facade(-0.64, -0.211, 2.831, 1.692, 1.62, 0.32, 0xf8faf1);
    facade(1.18, 0.095, 1.57, 1.941, 1.105, 0.52, ivory);
    m.box(ivory, -0.99, 1.856, -0.154, 1.4, 0.32, 1.104);
    for (const x of [-1.35, -0.99, -0.63]) m.box(0x8aaab4, x, 2.026, -0.154, 0.23, 0.03, 0.713);
  }
  const door = tower || gallery ? 0 : lodge ? -0.46 : 1.1;
  for (const side of sides) m.box(0x243b44, door + side * 0.159, 0.385, 0.992, 0.297, 0.535, 0.123);
  m.box(lodge ? 0x794931 : ivory, door, 0.682, 1.005, 0.968, 0.105, 0.459);
  for (const side of sides) m.box(slate, door + side * 0.397, 0.389, 1.122, 0.043, 0.601, 0.043);
  return m;
}

// Six chestnut posts and three open timber platforms, including the
// crosspieces below each deck, remain visible from all four directions.
function pillars() {
  const m = new Model();
  const cedar = 0x965535;
  for (const x of [-1.03, 0, 1.03])
    for (const z of [-0.59, 0.59]) {
      m.post(cedar, x, 1.611, z, 0.218, 3.222);
      m.post(0xd7a671, x, 3.235, z, 0.201, 0.026);
      m.post(0x695042, x, 0.084, z, 0.314, 0.16);
      for (const y of [0.78, 1.81, 2.84]) {
        m.post(0x603724, x, y - 0.186, z, 0.25, 0.147);
        m.post(0xd0a369, x, y - 0.165, z, 0.254, 0.061);
        m.box(0xad7146, x, y - 0.087, 0, 0.14, 0.137, 1.719);
      }
    }
  for (const y of [0.78, 1.81, 2.84]) {
    for (const s of sides) m.box(0x78452d, 0, y - 0.079, s * 0.479, 2.745, 0.15, 0.158);
    for (let i = -9; i <= 9; i++)
      m.box(i % 3 === 0 ? 0xc58a54 : 0xda9e67, i * 0.139, y + 0.039, 0, 0.132, 0.086, 1.521);
  }
  for (const dx of [-0.166, 0.166]) m.beam(cedar, [dx - 0.55, 0, 1.349], [dx - 0.55, 2.941, 0.809], 0.067);
  for (let i = 0; i < 16; i++)
    m.box(0xc49062, -0.55, i * 0.182 + 0.09, 1.34 - i * 0.0335, 0.385, 0.048, 0.066);
  return m;
}

function railcar() {
  const m = new Model();
  for (let i = -7; i <= 7; i++) m.box(0x866145, i * 0.31, 0.055, 0, 0.149, 0.109, 1.36);
  for (const s of sides) {
    m.box(slate, 0, 0.149, s * 0.378, 4.53, 0.111, 0.09);
    for (const x of [-1.62, -1.053, 1.053, 1.62])
      m.post(0x33313b, x, 0.314, 0.38 * s, 0.388, 0.163).rotation.x = Math.PI / 2;
  }
  m.box(0x893426, 0, 0.903, 0, 4.2, 0.966, 1.116);
  for (const s of sides) {
    m.box(0xf1b24f, 0, 0.86, s * 0.566, 4.18, 0.068, 0.029);
    for (let i = -5; i <= 5; i++) {
      m.box(ivory, i * 0.341, 1.125, s * 0.559, 0.291, 0.365, 0.036);
      m.box(glass, i * 0.341, 1.125, s * 0.583, 0.235, 0.301, 0.035);
    }
    m.box(slate, s * 2.11, 0.929, 0, 0.05, 0.895, 0.46);
  }
  m.oval(slate, 0, 1.394, 0, 4.52, 0.368, 1.366);
  m.post(0x352f2c, 0.83, 1.702, 0, 0.156, 0.443);
  m.post(0x64504a, 0.83, 1.922, 0, 0.26, 0.055);
  return m;
}

export function modelFor(id: string, region: RegionId = 'aomori') {
  if (region === 'hokkaido') return hokkaidoModel(id);
  if (region === 'iwate' || region === 'akita') return ouNorthModel(id);
  if (region === 'tokyo' || region === 'tokyo-enclave' || region === 'kanagawa') return tokyoBayModel(id);
  if (region === 'chiba' || region === 'saitama') return kantoEastModel(id);
  if (region === 'ibaraki' || region === 'tochigi' || region === 'gunma') return kantoNorthModel(id);
  if (
    region === 'niigata' ||
    region === 'niigata-enclave' ||
    region === 'toyama' ||
    region === 'ishikawa' ||
    region === 'fukui'
  )
    return hokurikuModel(id);
  if (region === 'yamanashi' || region === 'nagano' || region === 'shizuoka') return fujiModel(id);
  if (region === 'aichi' || region === 'gifu' || region === 'mie') return tokaiModel(id);
  if (region === 'kyoto' || region === 'shiga') return keijiModel(id);
  if (region === 'hyogo' || region === 'hyogo-enclave' || region === 'osaka') return hanshinModel(id);
  if (region === 'nara' || region === 'wakayama') return kiiModel(id);
  const group = travelGroup(region);
  if (group === 'chugoku') return chugokuModel(id);
  if (group === 'shikoku') return shikokuModel(id);
  if (group === 'kyushu') {
    if (region === 'okinawa' || region === 'okinawa-enclave') return okinawaModel(id);
    if (region === 'kagoshima' || region === 'kagoshima-enclave' || region === 'miyazaki')
      return kyushuSouthModel(id);
    return kyushuNorthModel(id);
  }
  if (region !== 'aomori') return ouSouthModel(id);
  switch (id) {
    case 'aomori-sannai-pillars':
      return pillars();
    case 'aomori-stove-train':
      return railcar();
    case 'aomori-pref-museum':
    case 'aomori-hacchi':
    case 'aomori-tachineputa-hall':
    case 'aomori-towada-art-center':
    case 'aomori-oirase-museum':
      return hall(id);
    default:
      return (
        harbour(id) ?? heritage(id) ?? coast(id) ?? festival(id) ?? peaks(id) ?? exhibit(id) ?? waterside(id)
      );
  }
}
