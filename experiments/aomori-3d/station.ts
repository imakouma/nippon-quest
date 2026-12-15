import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Scenery } from './scenery';

const box = new T.BoxGeometry();
const soft = new RoundedBoxGeometry(1, 1, 1, 1, 0.13);
const ring = new T.CylinderGeometry(0.5, 0.5, 1, 18);
const steel = 0xa2b3bc;
const ink = 0x1d354b;
const teal = 0x008e88;
const white = 0xf0f2ee;

// Successive cross-sections ease the roof and sides into the rounded train nose.
// Separate arcs keep the paint stripe continuous all the way around the tip.
const sections = [
  [-1.4, 0.195, 0.17],
  [-1.35, 0.221, 0.2],
  [0.17, 0.221, 0.2],
  [0.36, 0.217, 0.19],
  [0.51, 0.207, 0.162],
  [0.69, 0.197, 0.119],
  [0.95, 0.168, 0.09],
  [1.21, 0.125, 0.079],
  [1.325, 0.068, 0.054],
  [1.37, 0.001, 0.001],
] as const;

function skin(from: number, to: number) {
  const points = [];
  const indices = [];
  const steps = 10;
  for (const [i, [x, width, height]] of sections.entries()) {
    for (let j = 0; j <= steps; j++) {
      const a = from + ((to - from) * j) / steps;
      const c = Math.cos(a);
      const s = Math.sin(a);
      points.push(x, Math.sign(s) * Math.abs(s) ** 0.69 * height, Math.sign(c) * Math.abs(c) ** 0.7 * width);
      if (i && j) {
        const n = i * (steps + 1) + j;
        indices.push(n - steps - 2, n - 1, n, n - steps - 2, n, n - steps - 1);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function station(s: Scenery, x: number, y: number, z: number) {
  function panel(tint: number, dx: number, h: number, dz: number, w: number, rise: number, depth: number) {
    s.put(box, tint, x + dx, y + h, z + dz, w, rise, depth);
  }
  // Annexe, concourse and a raised canopy over the recessed ticket gates.
  s.put(soft, 0x7c898c, x, y + 0.062, z - 0.37, 3.11, 0.13, 1.42);
  panel(0xc8c7bb, 0, 0.141, -0.36, 3.07, 0.043, 1.38);
  panel(0x898e8a, 0, 0.614, -0.455, 2.78, 0.94, 1.016);
  panel(ink, 0, 0.12, 0.365, 0.94, 0.073, 0.184);
  panel(0xd0cabe, 0, 0.059, 0.403, 1.07, 0.104, 0.208);
  panel(0xffcc4b, 0, 0.168, 0.222, 0.121, 0.016, 0.34);
  for (const side of [-1, 1]) {
    const dx = side * 0.913;
    panel(white, dx, 0.644, -0.43, 0.927, 1.013, 1.1);
    // Glazed ends and wrap-around window wall give the station a finished rear.
    for (const face of [-1, 1]) {
      const edge = -0.43 + face * 0.563;
      panel(ink, dx, 0.623, edge, 0.81, 0.631, 0.05);
      panel(0x3f788d, dx, 0.63, edge + face * 0.033, 0.748, 0.539, 0.036);
      panel(0x83bdcc, dx, 0.777, edge + face * 0.053, 0.749, 0.216, 0.014);
      for (let i = -1; i <= 1; i++)
        panel(white, dx + i * 0.193, 0.626, edge + face * 0.069, 0.024, 0.553, 0.024);
      panel(steel, dx, 0.314, edge + face * 0.045, 0.864, 0.048, 0.113);
    }
    panel(ink, side * 1.395, 0.612, -0.46, 0.029, 0.69, 0.887);
    panel(0x649fb2, side * 1.416, 0.62, -0.46, 0.029, 0.57, 0.78);
    for (let i = -1; i <= 1; i++) panel(white, side * 1.447, 0.62, -0.46 + i * 0.21, 0.04, 0.57, 0.027);
    panel(ink, side * 0.216, 0.502, 0.074, 0.43, 0.699, 0.055);
    panel(0x36738c, side * 0.193, 0.51, 0.107, 0.336, 0.627, 0.036);
    panel(0xe4e7d9, side * 0.193, 0.52, 0.127, 0.332, 0.049, 0.012);
    panel(white, side * 0.452, 0.524, 0.327, 0.072, 0.788, 0.074);
    panel(steel, side * 0.452, 0.204, 0.327, 0.112, 0.124, 0.112);
    panel(0xb8b8aa, side * 0.221, 0.64, -0.969, 0.366, 0.89, 0.045);
  }
  panel(ink, 0, 0.955, 0.184, 1.127, 0.136, 0.529);
  panel(0xe4f3e9, 0, 0.973, 0.448, 1.09, 0.085, 0.022);
  panel(teal, 0, 1.022, 0.06, 2.784, 0.088, 0.323);
  // Platform edge, sleepers and twin rails under the streamliner.
  panel(ink, 0, 1.119, -0.4, 3.091, 0.153, 1.34);
  panel(steel, 0, 1.205, -0.4, 3.092, 0.045, 1.316);
  for (let i = -10; i <= 10; i++) panel(0x61574b, i * 0.144, 1.245, -0.42, 0.065, 0.042, 0.559);
  for (const side of [-1, 1]) {
    panel(ink, 0, 1.275, -0.42 + side * 0.156, 3.12, 0.034, 0.043);
    panel(0xffce54, 0, 1.239, -0.416 + side * 0.379, 3.05, 0.023, 0.049);
    for (const dx of [-1.295, -0.263, 0.387]) panel(ink, dx, 1.342, -0.42 + side * 0.132, 0.29, 0.132, 0.08);
  }

  const railZ = z - 0.42;
  const centre = y + 1.527;
  s.put(skin(0, Math.PI), teal, x, centre, railZ, 1, 1, 1);
  s.put(skin(Math.PI, 2 * Math.PI), white, x, centre, railZ, 1, 1, 1);
  s.put(soft, white, x - 1.387, centre, railZ, 0.064, 0.36, 0.41);
  s.put(soft, ink, x + 0.468, centre + 0.128, railZ, 0.391, 0.087, 0.341, -0.198);
  s.put(soft, 0x4e8597, x + 0.505, centre + 0.162, railZ - 0.014, 0.165, 0.031, 0.29, -0.198);
  for (const side of [-1, 1]) {
    const front = railZ + side * 0.221;
    s.put(box, 0xb4416e, x - 0.545, centre, front, 1.687, 0.024, 0.014);
    for (let i = 0; i < 7; i++)
      s.put(soft, ink, x - 1.251 + i * 0.189, centre + 0.065, front, 0.111, 0.088, 0.021);
    s.put(
      soft,
      0xffedbf,
      x + 1.03,
      centre + 0.038,
      railZ + side * 0.145,
      0.161,
      0.036,
      0.043,
      0,
      side * 0.157,
    );
  }

  // Slatted platform shelter leaves the long tapered cab and rails visible from above.
  for (const dx of [-1.42, -0.646]) {
    for (const side of [-1, 1]) {
      panel(white, dx, 1.544, -0.41 + side * 0.49, 0.05, 0.632, 0.067);
      panel(ink, dx, 1.83, -0.41 + side * 0.491, 0.095, 0.08, 0.14);
    }
  }
  panel(ink, -1.022, 1.879, -0.406, 1.061, 0.101, 1.283);
  for (let i = -4; i <= 4; i++)
    panel(i % 2 ? 0x879ba7 : 0xbbcbd0, -1.022 + i * 0.115, 1.943, -0.408, 0.115, 0.052, 1.261);
  // Analog clock is readable from the approach even at a small scale.
  s.put(ring, ink, x, y + 1.1, z + 0.351, 0.29, 0.117, 0.29, 0, 0, Math.PI / 2);
  s.put(ring, 0xfff4d8, x, y + 1.1, z + 0.421, 0.244, 0.046, 0.244, 0, 0, Math.PI / 2);
  panel(ink, -0.031, 1.1, 0.452, 0.077, 0.021, 0.015);
  panel(ink, 0, 1.136, 0.452, 0.02, 0.093, 0.015);
}
