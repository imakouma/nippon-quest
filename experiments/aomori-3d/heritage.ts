import * as T from 'three';
import { Model, sides } from './model';

// These miniatures share geometry so the field renderer can instance an entire district.
const column = new T.CylinderGeometry(0.5, 0.5, 1, 8);
const spire = new T.CylinderGeometry(0.06, 0.5, 1, 8);
const rock = new T.DodecahedronGeometry(0.5);
const plinth = new T.CylinderGeometry(0.56, 0.707, 1, 4).rotateY(Math.PI / 4);
const tile = 0x364453,
  copper = 0x246963,
  wood = 0x75422d,
  walnut = 0x422821;
const red = 0xc63b24,
  gold = 0xf1b84c,
  plaster = 0xfff3d9,
  glass = 0x345061;

// Cross sections of a hip roof, with a shallow sweep at the eaves and lifted corners.
const courses = [0, 0.3, 0.65, 1];
function roofPoint(t: number, u: number, v: number) {
  return new T.Vector3(
    u * (0.5 - 0.25 * t),
    t * (0.3 + 0.7 * t) + 0.12 * (1 - t) * u ** 4 * v ** 4,
    v * (1 - t) * 0.5,
  );
}
function hipRoof() {
  const vertices: number[] = [];
  const ring = (t: number) => {
    const points: T.Vector3[] = [];
    for (const sign of [1, -1]) {
      for (const u of [-1, -0.5, 0, 0.5]) points.push(roofPoint(t, u * sign, sign));
      for (const v of [1, 0.5, 0, -0.5]) points.push(roofPoint(t, sign, v * sign));
    }
    return points;
  };
  let previous = ring(0).map((p) => p.clone().add(new T.Vector3(0, -0.085, 0)));
  for (const t of courses) {
    const next = ring(t);
    previous.forEach((p, i) => {
      const j = (i + 1) % previous.length;
      for (const v of [p, previous[j]!, next[i]!, next[i]!, previous[j]!, next[j]!])
        vertices.push(v.x, v.y, v.z);
    });
    previous = next;
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}
const hip = hipRoof();
const gable = new T.ExtrudeGeometry(
  new T.Shape([new T.Vector2(-0.5, 0), new T.Vector2(0.5, 0), new T.Vector2(0, 1)]),
  { depth: 1, bevelEnabled: false },
).translate(0, 0, -0.5);

class House extends Model {
  roof(y: number, w: number, d: number, h: number, color = tile, x = 0, z = 0) {
    this.box(walnut, x, y - 0.067, z, w * 0.95, 0.105, d * 0.95);
    this.part(hip, color, x, y, z, w, h, d);
    const ridge = color === copper ? 0x40877b : color === tile ? 0x506273 : 0x833626;
    this.box(ridge, x, y + h + 0.02, z, w * 0.55, 0.12, 0.15);
    for (const sign of sides) {
      this.box(ridge, x + sign * w * 0.273, y + h + 0.064, z, 0.1, 0.18, 0.18);
      for (const front of sides) {
        const corner = (t: number): [number, number, number] => {
          const p = roofPoint(t, sign, front);
          return [x + p.x * w, y + p.y * h + 0.018, z + p.z * d];
        };
        for (let i = 1; i < courses.length; i++) {
          this.beam(ridge, corner(courses[i - 1]!), corner(courses[i]!), 0.082);
        }
      }
    }
  }

  dormer(y: number, z: number, w: number) {
    this.part(gable, plaster, 0, y, z - 0.22, w, w * 0.35, 0.44);
    for (const side of sides) {
      this.box(tile, w * 0.25 * side, y + w * 0.187, z - 0.19, w * 0.69, 0.09, 0.58).rotation.z =
        -side * 0.61;
      this.box(walnut, side * w * 0.085, y + w * 0.12, z + 0.005, 0.074, w * 0.18, 0.035);
    }
  }

  // Window recesses and corner posts continue around the back and both gables.
  storey(y: number, w: number, h: number, d: number, wall: number, frame: number, bays = 3) {
    this.box(wall, 0, y + h * 0.5, 0, w, h, d);
    this.box(frame, 0, y + 0.05, 0, w + 0.08, 0.1, d + 0.08);
    for (const sign of sides) {
      for (const end of sides) this.box(frame, (sign * w) / 2, y + h / 2, (end * d) / 2, 0.09, h, 0.09);
      for (let i = 0; i < bays; i++) {
        const x = w * ((i + 0.5) / bays - 0.5);
        const pane = (w / bays) * 0.45;
        this.box(walnut, x, y + h * 0.54, (sign * d) / 2, pane, h * 0.59, 0.055);
        this.box(glass, x, y + h * 0.55, sign * (d / 2 + 0.033), pane * 0.79, h * 0.45, 0.026);
        this.box(frame, x, y + h * 0.54, sign * (d / 2 + 0.05), 0.045, h * 0.55, 0.025);
      }
      for (const end of sides) {
        this.box(walnut, (sign * w) / 2, y + h * 0.53, end * d * 0.2, 0.06, h * 0.49, d * 0.19);
        this.box(glass, sign * (w / 2 + 0.04), y + h * 0.53, end * d * 0.2, 0.04, h * 0.37, d * 0.14);
      }
    }
  }

  steps(y: number, z: number, width: number, n = 3) {
    for (let i = 0; i < n; i++)
      this.box(
        i % 2 ? 0xb9afa0 : 0xcac1ae,
        0,
        (y * (n - i)) / (2 * n),
        z + 0.13 * i,
        width,
        (y * (n - i)) / n,
        0.19,
      );
  }
}

function keep(m: House) {
  m.part(plinth, 0x706c64, 0, 0.4, 0, 3.65, 0.8, 3.18);
  for (const side of sides)
    for (let row = 0; row < 3; row++) {
      for (let i = -2; i <= 2; i++) {
        m.box(
          [0x88817a, 0x656566, 0xa39b8d][(i + row + 2) % 3]!,
          i * (0.66 - row * 0.052),
          0.14 + row * 0.25,
          side * (1.55 - row * 0.105),
          0.64 - row * 0.05,
          0.231,
          0.15,
        ).rotation.x = -side * 0.39;
      }
    }
  for (let floor = 0; floor < 3; floor++) {
    const y = 0.8 + floor * 1.19,
      w = 2.78 - floor * 0.48;
    m.storey(y, w, 0.98, w * 0.79, plaster, 0x3e3430, 3 - (floor % 2));
    m.roof(y + 1, w + 0.88, w * 0.79 + 0.75, 0.74, copper);
    if (floor < 2) m.dormer(y + 1.02, (w * 0.79 + 0.75) * 0.475, 1.26 - floor * 0.18);
  }
  for (const s of sides) m.box(gold, 0.73 * s, 5.02, 0, 0.11, 0.31, 0.13).rotation.z = -s * 0.4;
}

function gate(m: House, kind: 'castle' | 'temple' | 'shrine') {
  const lacquer = kind === 'shrine';
  const posts = kind === 'castle' ? [-1.88, -0.72, 0.72, 1.88] : [-1.83, -0.69, 0.69, 1.83];
  const pigment = lacquer ? red : wood;
  m.box(0xa69a88, 0, 0.07, 0, 4.24, 0.14, 1.94);
  for (const side of sides) {
    for (const x of posts) {
      m.box(0x77726a, x, 0.22, side * 0.64, 0.32, 0.22, 0.32);
      m.part(column, pigment, x, 0.99, side * 0.64, 0.214, 1.48, 0.214);
      m.box(lacquer ? gold : walnut, x, 1.54, side * 0.64, 0.29, 0.09, 0.31);
      m.box(pigment, x, 1.68, side * 0.64, 0.4, 0.14, 0.44);
    }
    m.box(pigment, 0, 1.48, side * 0.64, 4.33, 0.14, 0.18);
    if (kind === 'castle') {
      m.box(wood, 1.31 * side, 0.83, 0, 1.07, 1.38, 1.21);
      for (let i = -2; i <= 2; i++) m.box(walnut, 1.31 * side + 0.2 * i, 0.81, 0.616, 0.055, 1.3, 0.06);
    }
  }
  m.box(walnut, 0, 1.779, 0, 4.28, 0.14, 1.84);
  if (kind === 'temple') {
    m.box(gold, 0, 1.455, 0.76, 0.39, 0.46, 0.07);
    m.box(0x254644, 0, 1.455, 0.8, 0.31, 0.38, 0.028);
    m.roof(1.92, 4.86, 2.72, 1.17);
    return;
  }
  if (lacquer) {
    m.roof(1.92, 4.86, 2.65, 0.59);
    for (const side of sides) {
      m.box(red, 0, 2.41, 1.01 * side, 3.84, 0.08, 0.1);
      for (let i = -4; i <= 4; i++) m.box(red, i * 0.45, 2.235, side * 1.01, 0.075, 0.5, 0.075);
    }
  }
  const y = lacquer ? 2.15 : 1.84;
  m.storey(y, 3.55, 0.9, 1.59, plaster, lacquer ? red : walnut, 5);
  m.roof(y + 0.94, 4.6, 2.43, 1.15, lacquer ? 0x3f3334 : tile);
}

function shrine(m: House, island: boolean, scarlet: boolean) {
  const y = island ? 0.99 : 0.29;
  if (island) {
    m.part(plinth, 0x708552, 0, 0.43, 0, 4.35, 0.86, 3.07);
    for (const s of sides)
      for (let i = 0; i < 3; i++)
        m.part(rock, 0x677345, s * (1.05 + i * 0.29), 0.34, 1.17 - i * 0.36, 0.98, 0.95, 0.9);
  }
  m.box(wood, 0, y - 0.13, 0, 2.96, 0.26, 1.98);
  m.steps(y, 1.07, 1.04, island ? 8 : 3);
  const beam = scarlet ? red : wood;
  m.storey(y, 2.41, 1.05, 1.36, scarlet ? 0xa43526 : 0x904425, beam);
  m.box(walnut, 0, y + 0.49, 0.704, 0.91, 1, 0.08);
  for (const s of sides) {
    m.box(beam, s * 0.201, y + 0.49, 0.752, 0.374, 0.96, 0.05);
    m.box(gold, s * 0.076, y + 0.47, 0.794, 0.071, 0.12, 0.04);
    m.part(column, beam, s * 0.68, y + 0.57, 1, 0.125, 1.17, 0.125);
    m.box(gold, s * 0.68, y + 1.02, 1, 0.18, 0.084, 0.18);
    m.box(beam, s * 1.05, y + 0.32, 0.9, 0.81, 0.094, 0.085);
    for (let i = 0; i < 3; i++) m.box(beam, s * (0.72 + i * 0.34), y + 0.17, 0.9, 0.064, 0.38, 0.075);
  }
  m.box(beam, 0, y + 1.12, 1, 1.72, 0.13, 0.21);
  m.roof(y + 1.18, 3.61, 2.57, 1.19, scarlet ? tile : 0x433835);
  m.dormer(y + 1.12, 1.47, 1.76);
  m.box(gold, 0, y + 0.98, 1.12, 0.27, 0.24, 0.076);
}

function torii(m: House) {
  for (let i = 0; i < 8; i++) {
    const theta = i * 0.67;
    const x = Math.sin(theta) * 1.22,
      z = 2.4 - i * 0.69;
    const bay = new House();
    bay.position.set(x, 0.053 * i, z);
    bay.rotation.y = -Math.atan(1.14 * Math.cos(theta));
    bay.box(0xc8bd9e, 0, 0.033, 0, 1.15, 0.066, 0.96);
    for (const side of sides) {
      bay.part(column, red, 0.52 * side, 0.797, 0, 0.103, 1.46, 0.103).rotation.z = side * 0.057;
      bay.part(column, walnut, 0.56 * side, 0.158, 0, 0.146, 0.26, 0.146);
    }
    bay.box(red, 0, 1.204, 0, 1.43, 0.112, 0.12);
    bay.box(red, 0, 1.46, 0, 1.6, 0.095, 0.18);
    bay.box(0x28232a, 0, 1.539, 0, 1.72, 0.079, 0.203);
    bay.box(gold, 0, 1.34, 0.074, 0.14, 0.188, 0.035);
    m.add(bay);
  }
}

function orchard(m: House) {
  for (let i = 0; i < 5; i++) {
    const x = ((i % 3) - 1) * 1.48 + (i > 2 ? 0.72 : 0),
      z = i < 3 ? -0.61 : 0.69;
    m.part(rock, 0xa97748, x, 0.04, z, 1.53, 0.15, 0.91);
    m.part(column, wood, x, 0.57, z, 0.189, 1.15, 0.18);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI * 0.5 + i;
      const xx = x + 0.34 * Math.cos(a),
        zz = z + 0.34 * Math.sin(a);
      m.part(rock, k % 2 ? 0x5e9135 : 0x80ae3c, xx, 1.21 + (k % 3) * 0.08, zz, 0.91, 0.86, 0.87);
      m.part(
        rock,
        k === 0 ? 0xffbf2c : 0xcb2521,
        xx + 0.37 * Math.cos(a),
        1.23 + (k % 3) * 0.06,
        zz + 0.37 * Math.sin(a),
        0.246,
        0.244,
        0.246,
      );
    }
  }
  for (const x of [1.52, 1.92]) m.box(wood, x, 0.59, 1.05, 0.066, 1.29, 0.07).rotation.x = -0.32;
  for (let i = 1; i < 6; i++) m.box(0xbc824c, 1.72, 0.18 * i, 1.24 - 0.06 * i, 0.44, 0.061, 0.065);
}

function villa(m: House, hybrid: boolean) {
  m.box(0x91867a, 0, 0.115, 0, 3.99, 0.23, 2.32);
  m.storey(0.23, 3.66, 1.05, 2.14, hybrid ? 0xb27845 : 0xffdfb2, hybrid ? walnut : 0x86422e, 5);
  m.steps(0.23, 1.21, 0.77);
  m.box(walnut, 0, 0.698, 1.1, 0.62, 0.955, 0.08);
  m.box(wood, 0, 0.68, 1.156, 0.47, 0.851, 0.058);
  m.box(glass, 0, 0.9, 1.194, 0.33, 0.32, 0.027);
  const shade = hybrid ? copper : 0xb8472c;
  if (hybrid) {
    m.roof(1.35, 4.41, 2.84, 0.77);
    m.storey(1.7, 2.81, 0.95, 1.69, plaster, 0x689184, 4);
    m.roof(2.686, 3.44, 2.23, 0.871, shade);
  } else {
    m.storey(1.28, 3.66, 0.88, 2.14, 0xffe2ba, 0x90492e, 5);
    m.roof(2.18, 4.19, 2.61, 1.12, shade);
    m.box(0xa85f44, -1.12, 3.07, -0.39, 0.331, 0.98, 0.376);
    m.box(0x633c35, -1.12, 3.57, -0.39, 0.42, 0.099, 0.45);
  }
  // Octagonal corner tower, with glazing inset between the pilasters.
  const x = hybrid ? -1.16 : 1.22,
    z = 0.74,
    base = hybrid ? 1.53 : 0.22,
    top = hybrid ? 2.87 : 2.55;
  const body = m.part(column, plaster, x, (base + top) / 2, z, 1.12, top - base, 1.12);
  body.rotation.y = Math.PI / 8;
  m.part(column, 0xf7e6be, x, top, z, 1.26, 0.13, 1.26);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI * 0.25;
    const dx = Math.sin(angle),
      dz = Math.cos(angle);
    for (const level of hybrid ? [2.31] : [0.8, 1.99]) {
      m.box(glass, x + 0.52 * dx, level, z + 0.52 * dz, 0.24, 0.616, 0.046).rotation.y = angle;
      m.box(plaster, x + 0.55 * dx, level + 0.087, z + 0.55 * dz, 0.25, 0.052, 0.035).rotation.y = angle;
    }
  }
  m.part(spire, shade, x, top + 0.545, z, 1.6, 1.08, 1.6).rotation.y = Math.PI / 8;
  m.part(column, gold, x, top + 1.13, z, 0.115, 0.247, 0.115);
  m.roof(1.18, 1.09, 0.75, 0.29, shade, 0, 1.22);
}

function merchant(m: House, arcade: boolean) {
  const w = arcade ? 5.5 : 4.1;
  m.box(0x82776c, 0, 0.083, 0, w + 0.15, 0.166, 2.02);
  m.storey(0.16, w, 1.09, 1.88, 0x975c39, walnut, arcade ? 7 : 5);
  m.storey(1.25, w, 0.68, 1.88, arcade ? 0x72412d : 0xb78150, wood, arcade ? 8 : 6);
  for (const sign of sides) {
    for (let i = -5; i <= 5; i++) m.box(walnut, (w * i) / 11, 1.05, sign * 0.994, 0.059, 1.73, 0.08);
  }
  m.roof(1.98, w + 0.52, 2.47, arcade ? 0.81 : 1.32, arcade ? tile : 0x453e42);
  m.box(0xb1a194, 0, 0.07, 1.33, w + 0.13, 0.14, 0.82);
  for (let i = 0; i <= 6; i++) {
    const x = w * (i / 6 - 0.5);
    m.box(wood, x, 0.643, 1.59, 0.118, 1.115, 0.118);
    m.box(0x71665e, x, 0.206, 1.59, 0.174, 0.161, 0.174);
  }
  m.box(wood, 0, 1.16, 1.59, w + 0.31, 0.13, 0.15);
  m.box(tile, 0, 1.282, 1.296, w + 0.46, 0.139, 1.038).rotation.x = 0.24;
  if (arcade) {
    for (let i = 0; i < 3; i++) {
      const x = ((i - 1) * w) / 3;
      for (const side of sides)
        m.box([0x345262, 0xb6492a, 0x477469][i]!, x + side * 0.216, 0.974, 1.13, 0.4, 0.409, 0.054);
      m.part(column, 0xf7b147, x + 0.544, 0.909, 1.336, 0.189, 0.321, 0.188);
    }
  } else {
    m.dormer(1.207, 1.907, 1.64);
    m.box(0x4b3127, 0, 0.66, 1.066, 1.06, 1.04, 0.09);
    for (let i = -3; i <= 3; i++) m.box(0x9e6138, i * 0.117, 0.63, 1.127, 0.047, 0.934, 0.054);
  }
}

function bath(m: House) {
  m.box(0x858076, 0, 0.11, 0, 2.29, 0.22, 1.79);
  m.box(wood, 0, 0.922, 0, 2.05, 1.449, 1.61);
  for (const side of sides) {
    for (let i = -5; i <= 5; i++)
      m.box(i % 2 ? 0xac7449 : 0x8a563c, i * 0.187, 0.912, side * 0.812, 0.175, 1.428, 0.052);
    m.box(walnut, side * 1.03, 1.102, 0, 0.071, 0.551, 0.98);
    for (let i = -3; i <= 3; i++) m.box(0xc88d57, side * 1.071, 1.102, i * 0.132, 0.05, 0.56, 0.052);
  }
  m.box(walnut, 0, 0.778, 0.883, 0.86, 1.15, 0.1);
  for (const s of sides) m.box(0x374e61, 0.167 * s, 1.09, 0.948, 0.302, 0.549, 0.044);
  m.roof(1.684, 2.61, 2.21, 1.04, 0x50464a);
  m.box(wood, 0, 2.67, 0, 0.86, 0.416, 0.554);
  m.box(walnut, 0, 2.71, 0.284, 0.721, 0.14, 0.051);
  m.roof(2.907, 1.118, 0.797, 0.313);
  m.steps(0.22, 1.014, 0.88, 2);
}

export function heritage(name: string): T.Group | undefined {
  const model = new House();
  model.name = name;
  switch (name) {
    case 'aomori-hirosaki-keep':
      keep(model);
      break;
    case 'aomori-ote-mon':
      gate(model, 'castle');
      break;
    case 'aomori-iwaki-romon':
      gate(model, 'shrine');
      break;
    case 'aomori-osorezan-gate':
      gate(model, 'temple');
      break;
    case 'aomori-fujita-villa':
      villa(model, false);
      break;
    case 'aomori-seibien':
      villa(model, true);
      break;
    case 'aomori-kuroishi-komise':
      merchant(model, true);
      break;
    case 'aomori-shayokan':
      merchant(model, false);
      break;
    case 'aomori-kabushima':
      shrine(model, true, false);
      break;
    case 'aomori-kushihiki':
      shrine(model, false, false);
      break;
    case 'aomori-benten-shrine':
      shrine(model, false, true);
      break;
    case 'aomori-takayama-inari':
      torii(model);
      break;
    case 'aomori-osore-hot-shed':
      bath(model);
      break;
    case 'aomori-hirosaki-orchard':
      orchard(model);
      break;
    default:
      return;
  }
  return model;
}
