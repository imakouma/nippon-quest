import * as T from 'three';
import { cherry } from './cherry';
import { createRng } from '../../core/rng';

/** Bake the stationary shoreline, castle, flowering cherry and Fuji into a single lit mesh. */
export function headland() {
  const rng = createRng('title:dawn');
  const positions: number[] = [];
  const colors: number[] = [];
  const vector = new T.Vector3();
  const tint = new T.Color();
  const matrix = new T.Object3D();
  const rock = new T.DodecahedronGeometry(0.5);
  const block = new T.BoxGeometry().toNonIndexed();
  const taper = new T.CylinderGeometry(0.24, 0.5, 1, 8).toNonIndexed();
  const eaves = new T.CylinderGeometry(0.28, 0.5, 1, 4, 1, false, Math.PI / 4).toNonIndexed();
  function vertex(color: number, x: number, y: number, z: number) {
    tint.setHex(color);
    positions.push(x, y, z);
    colors.push(tint.r, tint.g, tint.b);
  }
  function add(
    form: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    roll = 0,
    yaw = 0,
  ) {
    matrix.position.set(x, y, z);
    matrix.rotation.set(0, yaw, roll);
    matrix.scale.set(w, h, d);
    matrix.updateMatrix();
    const pos = form.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      vector.fromBufferAttribute(pos, i).applyMatrix4(matrix.matrix);
      vertex(color, vector.x, vector.y, vector.z);
    }
  }

  // Jagged snowline with long tongues of snow following the ridges of the cone.
  const sides = 64;
  const ridges = Array.from({ length: sides }, () => [rng.next(), rng.next()] as const);
  function peak(i: number, band: number) {
    const a = (i * Math.PI * 2) / sides;
    const [seam, snow] = ridges[i % sides]!;
    const t = [0, 0.17, 0.22 + snow * 0.16, 0.66, 1][band]!;
    const radius = 2.8 + 32 * t ** 1.54 + t * seam * 2.8;
    return [-22 + Math.cos(a) * radius, 9.3 - 15.3 * t, -109 + Math.sin(a) * radius] as const;
  }
  for (let i = 0; i < sides; i++) {
    for (let n = 0; n < 4; n++) {
      const color = n < 2 ? (i % 3 ? 0xffefe3 : 0xcacbea) : i % 3 ? 0x6c659c : 0x56528e;
      const a = peak(i, n),
        b = peak(i + 1, n),
        c = peak(i, n + 1),
        d = peak(i + 1, n + 1);
      for (const point of [a, b, c, c, b, d]) vertex(color, ...point);
    }
  }
  for (let i = 0; i < 38; i++) {
    const x = (i - 17) * 3.7;
    if (x > 14 && x < 38) continue;
    add(
      rock,
      rng.pick([0x53466c, 0x64527c, 0x574f81]),
      x,
      -6.6,
      -69 + rng.next() * 6,
      12 + rng.next() * 13,
      4 + rng.next() * 4.5,
      9,
      0,
      rng.next(),
    );
  }
  for (let i = 0; i < 25; i++) {
    add(
      rock,
      rng.pick([0x22375b, 0x28355b, 0x394665]),
      23 + rng.next() * 12,
      -4.4,
      -41 + 3 * rng.next(),
      5,
      2.4 + rng.next() * 2,
      4,
      0,
      rng.next(),
    );
  }
  for (let i = 0; i < 39; i++) {
    const x = 21.8 + rng.next() * 12;
    add(taper, 0x193552, x, -3.9 + rng.next(), -38, 0.75, 1 + rng.next() * 1.8, 0.75);
  }
  // An island keep with deep tiled eaves, white plaster and amber lantern windows.
  const tower = 25.8;
  add(eaves, 0x34314a, tower, -2.45, -41, 6.6, 2.2, 5.6);
  for (let i = 0; i < 3; i++) {
    const span = 5.1 - i * 1.06;
    const y = -0.85 + i * 1.16;
    add(block, 0xe1c2a4, tower, y, -41, span * 0.57, 1.06, span * 0.48);
    add(eaves, 0x182b48, tower, y + 0.69, -41, span * 1.27, 0.88, span);
    add(block, 0x131d3b, tower, y + 0.28, -41, span * 0.88, 0.12, span * 0.71);
    for (const sign of [-1, 1]) {
      add(
        block,
        0x182b48,
        tower + sign * span * 0.39,
        y + 0.43,
        -41,
        span * 0.23,
        0.18,
        span * 0.67,
        sign * 0.35,
      );
      add(block, 0xffad58, tower + sign * span * 0.12, y - 0.08, -41 + span * 0.245, 0.18, 0.37, 0.05);
    }
  }
  add(taper, 0xe8964e, tower, 2.81, -41, 0.2, 0.87, 0.2);
  // An irregular grass lip and loose groups of wildflowers at the edge of the lookout.
  add(block, 0x6a934b, -5.15, -0.6, 1.2, 6.16, 1.2, 4.95);
  for (let i = 0; i < 68; i++) {
    const x = -2.38 + rng.next() * 0.55,
      z = -1.06 + rng.next() * 4.9;
    add(rock, rng.pick([0x504559, 0x644958, 0x3c3a55]), x, -1.38, z, 1, 2.44, 1, 0, rng.next());
    add(rock, 0x7fa955, x - 0.046, -0.13, z, 0.9, 0.45, 1, 0, rng.next());
  }
  for (let i = 0; i < 420; i++) {
    const x = -7.25 + rng.next() * 5.2,
      z = -1.19 + rng.next() * 4.91;
    const h = 0.07 + rng.next() * 0.19;
    if (Math.hypot(x + 3.48, z) < 0.54) continue;
    const color = rng.pick([0x7ab75a, 0xc0c75b, 0x5c9d4e, 0xb6bc47]);
    for (const k of [-1, 1]) {
      vertex(color, x - 0.046, 0, z);
      vertex(color, x + 0.046, 0, z);
      vertex(color, x + k * 0.08, h, z);
    }
    if (i % 8 === 0) add(rock, rng.pick([0xffb7ae, 0xfff087, 0xfff6cf]), x, h * 0.74, z, 0.114, 0.085, 0.105);
  }
  // The lower face of the lookout is visible below the original 16:9 frame.
  add(block, 0x3c384e, -5.15, -3.1, 1.2, 6.1, 5.9, 4.9);
  for (let i = 0; i < 28; i++) {
    const x = -5.7 + (i % 14) * 0.28;
    const z = 3.65 - (i < 14 ? 0 : 0.3) + rng.next() * 0.25;
    const height = 2.6 + rng.next() * 1.2;
    add(
      rock,
      rng.pick([0x504559, 0x644958, 0x3c3a55]),
      x,
      -height / 2 - 0.16,
      z,
      1.25,
      height,
      1.35,
      0,
      rng.next(),
    );
    add(rock, 0x7fa955, x, -0.15, z, 0.8, 0.4, 0.84, 0, rng.next());
    add(rock, 0x393950, x, -4.1, z, 1.55, 4.3, 1.7, 0, rng.next());
  }
  cherry(vertex);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return new T.Mesh(geometry, new T.MeshLambertMaterial({ vertexColors: true }));
}
