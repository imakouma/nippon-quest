import { CylinderGeometry, DodecahedronGeometry, PlaneGeometry } from 'three';
import { Model, glass, ivory, sides, slate } from './model';
import { roof } from './keijiTemples';

const stone = new DodecahedronGeometry(0.5);
const spire = new CylinderGeometry(0.23, 0.5, 1, 8);
const pyramid = new CylinderGeometry(0.002, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
const sea = 0x329ba9;

// A broad windward slope and a shorter slip face meet on the winding crest of 馬の背.
function elevation(x: number, z: number) {
  const offset = z + 0.16 - 0.27 * Math.sin(1.25 * x);
  const ridge = Math.exp(-(offset ** 2) * (offset > 0 ? 1.2 : 4));
  return 0.12 + (1.24 - 0.165 * x) * ridge + 0.27 * Math.cos(1.4 * x - 1.25 * z) ** 2;
}
function sandSurface() {
  const plane = new PlaneGeometry(4.8, 2.72, 34, 24).rotateX(-Math.PI / 2);
  const p = plane.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    const edge = Math.min(1, (2.4 - Math.abs(x)) * 4, (1.36 - Math.abs(z)) * 5);
    p.setY(i, Math.max(0, edge) * elevation(x, z));
  }
  plane.computeVertexNormals();
  return plane;
}
const sand = sandSurface();
export function dunes() {
  const m = new Model();
  m.part(sand, 0xefbe72, 0, 0, 0).name = 'dune';
  for (let i = 0; i < 7; i++) {
    const point = (j: number): [number, number, number] => {
      const x = -1.24 + 0.14 * i + j * 0.24,
        z = 0.28 + 0.112 * i + 0.27 * Math.sin(1.25 * x);
      return [x, elevation(x, z) + 0.008, z];
    };
    for (let j = 0; j < 6; j++) m.beam(0xffdb91, point(j), point(j + 1), 0.021);
  }
  for (const x of [-1.85, 1.49, 1.71]) {
    const z = 0.91;
    for (const s of sides)
      m.beam(0x829143, [x, elevation(x, z), z], [x + 0.12 * s, elevation(x, z) + 0.23, z - 0.09], 0.062);
  }
  return m;
}

export function daisen(south: boolean) {
  const m = new Model();
  m.oval(0x48824d, 0, 0.13, 0, 4.58, 0.32, 2.55);
  for (let i = -4; i <= 4; i++) {
    const h = 2.45 - Math.abs(i) * (south ? 0.22 : 0.41) + 0.08 * Math.sin(i * 5);
    const z = Math.sin(i * 3.4) * 0.44;
    const snow = south ? 0.13 : 0.39;
    m.part(spire, south ? 0x847d74 : 0x607978, i * 0.4, h * 0.51, z, 1.41, h, 1.72);
    m.part(stone, 0xf4f3e9, i * 0.4, h - 0.06, z, 0.89, snow + 0.13, 0.98);
    m.part(stone, i % 2 ? 0x387247 : 0x599043, i * 0.45, 0.32, z + 0.75, 1.02, h * 0.39, 0.78);
  }
  return m;
}

export function okiCoast(kind: 'candle' | 'three' | 'red' | 'tuff') {
  const m = new Model();
  m.oval(sea, 0, 0.084, 0, 4.22, 0.265, 2.4);
  const columns = kind === 'three' ? 3 : kind === 'candle' ? 1 : 7;
  for (let i = 0; i < columns; i++) {
    const x = (i - (columns - 1) / 2) * (columns === 3 ? 1.1 : 0.52);
    const z = 0.16 * Math.cos(4 * i);
    const h = kind === 'candle' ? 3.3 : 2.16 - 0.33 * Math.abs(x) + 0.28 * Math.cos(4.2 * i);
    m.oval(0xc2eff0, x, 0.178, z, 1.28, 0.16, 1.54);
    if (kind === 'tuff') {
      for (let j = 0; j < 7; j++)
        m.box(j % 2 ? 0x484448 : 0xc5b9a4, x, 0.24 + j * 0.208 + 0.11 * x, z, 0.57, 0.21, 1.08).rotation.z =
          0.11;
    } else {
      const color = kind === 'red' ? (i % 2 ? 0x88392c : 0xbd6341) : 0x77665a;
      m.part(spire, color, x, h * 0.5 + 0.16, z, 1.03, h, 1.22).rotation.z = 0.06 * Math.cos(i * 4);
      if (kind === 'candle')
        m.part(stone, 0x887361, x - 0.115, h + 0.22, z, 0.39, 0.61, 0.46).name = 'candle';
      else m.oval(0x609438, x, h + 0.15, z, 0.76, 0.24, 0.72);
    }
    for (const k of sides) m.part(stone, 0x765a49, x + k * 0.32, 0.32, z + 0.46, 0.48, 0.54, 0.4);
  }
  return m;
}
export function benten() {
  const m = new Model();
  m.oval(sea, 0, 0.09, 0, 4.58, 0.18, 2.76);
  m.oval(0x8ae3d7, 0, 0.15, 0, 3.54, 0.16, 1.94);
  m.part(stone, 0x73625a, 0, 0.53, 0, 2.94, 1.44, 1.87);
  for (const s of sides) m.oval(0x448142, 0.44 * s, 1.08, -0.08, 1, 0.44, 1.04);
  m.box(ivory, 0, 1.55, 0, 0.78, 0.62, 0.63);
  m.box(0x7f4025, 0, 1.55, 0.32, 0.4, 0.62, 0.05);
  roof(m, 0, 1.85, 0, 1.21, 0.93, 0.29);
  return m;
}

export function karst(cave: boolean) {
  const m = new Model();
  const ground = cave ? 0x695746 : 0x83ad52;
  m.oval(ground, 0, 0.26, 0, 4.95, 0.64, 2.82);
  if (cave) {
    for (let i = 0; i < 7; i++) {
      const y = 0.21 + i * 0.11,
        z = 1.09 - 0.33 * i;
      for (const s of sides) {
        const x = s * 0.69 + 0.087 * Math.sin(3 * i);
        m.oval(0xdfbd8d, x, y, z, 1.96, 0.36, 0.97);
        m.oval(0x519a95, x, y + 0.111, z, 1.57, 0.17, 0.68);
      }
    }
  } else {
    for (let i = 0; i < 29; i++) {
      const theta = i * 2.4,
        r = Math.sqrt(i / 29);
      const x = 2.16 * r * Math.sin(theta),
        z = 1.25 * r * Math.cos(theta);
      const h = 0.53 + 0.12 * Math.sin(i * 2) + 0.29 * (1 - r);
      m.part(stone, i % 2 ? 0xe2dfc9 : 0xcacac1, x, 0.33 + h * 0.31, z, 0.49, h, 0.36).rotation.z = -0.35;
    }
  }
  return m;
}

export function sandMuseum() {
  const m = new Model();
  m.box(slate, 0, 0.125, 0, 4.35, 0.25, 2.3);
  for (let i = -2; i <= 2; i++) {
    const d = i === 0 ? 2.26 : 1.19,
      h = 0.91 * d;
    const x = i === 0 ? 0 : Math.sign(i) * (Math.abs(i) === 1 ? 1.52 : 1.45);
    const z = i === 0 ? 0 : Math.abs(i) === 1 ? -0.48 : 0.58;
    m.part(pyramid, i === 0 ? 0x8bbec5 : glass, x, h / 2 + 0.25, z, d, h, d);
    for (const a of sides)
      for (const b of sides) {
        m.beam(ivory, [x + (a * d) / 2, 0.25, z + (b * d) / 2], [x, h + 0.25, z], 0.04);
        m.beam(
          0x607885,
          [x + (a * d) / 4, 0.25 + h / 2, z + (b * d) / 4],
          [x - (a * d) / 4, 0.25 + h / 2, z + (b * d) / 4],
          0.031,
        );
      }
  }
  return m;
}
