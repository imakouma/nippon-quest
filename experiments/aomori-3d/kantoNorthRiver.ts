import { DodecahedronGeometry } from 'three';
import { glass, ivory, Model, sides, silver, slate } from './model';

const rock = new DodecahedronGeometry(0.5);

// Cut away the near side of the mountain so the tracks, the long stair and
// the concrete arches of Doai station remain visible from the field camera.
export function undergroundStation() {
  const m = new Model();
  m.box(0x59565a, 0, 0.085, 0, 4.82, 0.17, 2.657);
  m.box(0x938f85, 0, 0.267, -0.49, 4.73, 0.363, 1.584);
  m.box(0xd7b35b, 0, 0.463, 0.191, 4.73, 0.031, 0.114);
  for (let i = -9; i <= 9; i++) m.box(0x6a5144, i * 0.25, 0.202, 0.818, 0.118, 0.074, 0.926);
  for (const s of sides) m.box(silver, 0, 0.259, 0.818 + s * 0.312, 4.83, 0.064, 0.054);
  for (const s of sides) {
    m.box(0x585860, s * 1.519, 1.302, -1.106, 1.921, 1.807, 0.419);
    for (let i = 0; i <= 3; i++) {
      const x = s * (0.564 + i * 0.576);
      m.box(0x9c9f9e, x, 1.085, -0.899, 0.155, 1.261, 0.31);
      m.beam(0x9c9f9e, [x, 1.649, -0.914], [x, 2.136, -0.518], 0.158);
      m.beam(0x9c9f9e, [x, 2.136, -0.518], [x, 2.206, 0.003], 0.158);
    }
    m.box(slate, s * 1.48, 2.103, -0.112, 1.823, 0.101, 0.324);
    m.box(0xfff4c9, s * 1.48, 2.034, -0.045, 1.658, 0.087, 0.184);
    m.box(ivory, s * 1.439, 1.318, -0.731, 0.941, 0.488, 0.073);
    m.box(0x25867d, s * 1.439, 1.211, -0.685, 0.931, 0.116, 0.036);
    m.box(glass, s * 1.439, 1.398, -0.685, 0.451, 0.041, 0.033);
    for (let i = 0; i < 7; i++)
      m.part(
        rock,
        i % 2 ? 0x7a786d : 0x716953,
        s * (0.75 + i * 0.249),
        2.055,
        -1.177,
        0.726,
        0.746 + Math.cos(i * 1.728) * 0.243,
        0.817,
      );
    m.beam(silver, [s * 0.476, 0.719, -0.369], [s * 0.476, 2.227, -1.924], 0.048);
  }
  for (let i = 0; i < 12; i++) {
    const h = 0.127 * (i + 1);
    m.box(0xb4aaa2, 0, 0.448 + h * 0.5, -0.457 - i * 0.132, 1.033, h, 0.138);
  }
  return m;
}

// The rows of bamboo slats angle up out of the Naka River between two
// stone embankments. A narrow catwalk leads to the thatched fishing shelter.
export function fishWeir() {
  const m = new Model();
  m.oval(0x318f9b, 0, 0.078, 0, 4.89, 0.237, 3.272);
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.181;
    m.beam(i % 3 ? 0xc7a065 : 0xf1cf90, [x, 0.163, 0.867], [x, 0.675, -0.423], 0.145, 0.084);
    m.oval(0xbaeee0, x, 0.206, 0.896 + Math.cos(i) * 0.086, 0.226, 0.123, 0.273);
    m.box(0xbfdfd0, x, 0.186, -0.861 + Math.cos(i) * 0.117, 0.079, 0.027, 0.418);
  }
  for (const s of sides) {
    for (let i = 0; i < 7; i++) {
      const x = s * (1.281 + i * 0.133),
        z = -0.442 + i * 0.257;
      m.part(rock, i % 2 ? 0x807966 : 0xa0967e, x, 0.235, z, 0.525, 0.491, 0.573);
      m.post(0x654935, x, 0.473, z, 0.089, 0.721);
    }
    for (let j = -2; j <= 2; j++) m.post(0x7d5331, j * 0.777, 0.375, -0.627 + s * 0.218, 0.092, 0.662);
    m.box(0xa57a4c, 0, 0.712, -0.627 + s * 0.158, 3.985, 0.078, 0.288);
    m.box(0x7d5331, 0, 0.441 + s * 0.167, 0.215 - s * 0.415, 2.429, 0.075, 0.083);
    for (const t of sides) m.post(0x704731, 1.519 + s * 0.413, 1.113, -0.707 + t * 0.351, 0.093, 0.823);
    m.box(0xbe8d54, 1.519, 1.665, -0.707 + s * 0.263, 1.357, 0.165, 0.746).rotation.x = s * 0.536;
  }
  m.box(0x806241, 1.519, 1.874, -0.707, 1.313, 0.107, 0.161);
  return m;
}
