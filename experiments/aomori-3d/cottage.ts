import { Model } from './model';
import * as T from 'three';

// The tiled shopfront is shared. Keep Ringo-no-machi's apple crest in Aomori.
const shop = {
  aomori: [0xbf4930, 0xd65a37, 0xe56844, 0xd05232, 0xe5754e],
  iwate: [0x36546b, 0x42627d, 0x4f6881, 0x486179],
  akita: [0x83522a, 0x975a33, 0xb16d3b, 0xa06334],
  miyagi: [0x21574f, 0x326455, 0x367468, 0x2e665e],
  yamagata: [0x514e5c, 0x63616c, 0x615867, 0x525361],
  fukushima: [0x923843, 0xb14e54, 0xa84041, 0xb75549],
  ibaraki: [0x334453, 0x465767, 0x536574, 0x394d5b],
  saitama: [0x39393e, 0x41434b, 0x54555c, 0x4b4951],
};
export function createCottage(region: keyof typeof shop = 'aomori', street = false): T.Group {
  const cottage = new Model();
  const oak = 0x925335;
  const cedar = 0x663c2b;
  const dark = 0x452d26;
  const honey = 0xc3834b;
  const plaster = 0xffedc9;
  const slate = 0x35445a;
  const brass = 0xffc562;
  const ball = new T.SphereGeometry(0.5, 10, 7);
  const foliage = new T.DodecahedronGeometry(0.5);
  const rod = new T.CylinderGeometry(0.5, 0.5, 1, 12);
  const plank = cottage.box.bind(cottage);
  const part = cottage.part.bind(cottage);
  function gable(halfWidth: number, rise: number, depth: number) {
    const triangle = new T.Shape();
    triangle.moveTo(-halfWidth, 0);
    triangle.lineTo(0, rise);
    triangle.lineTo(halfWidth, 0);
    return new T.ExtrudeGeometry(triangle, { depth, bevelEnabled: false });
  }

  // Dark joint lines and individually staggered stones keep the house grounded.
  plank(0x69594a, 0, 0.135, 0, 4.77, 0.27, 2.28);
  plank(plaster, 0, 1.15, 0, 4.55, 1.86, 2.12);
  plank(cedar, 0, 0.34, 0, 4.68, 0.15, 2.21);
  plank(dark, 0, 1.94, 0, 4.91, 0.19, 2.39);
  part(gable(1.1, 0.98, 4.55), plaster, 2.275, 2.01, 0).rotation.y = -Math.PI / 2;
  for (const side of [-1, 1]) {
    for (let i = -4; i <= 4; i++) {
      plank(i % 3 === 0 ? 0x9f9180 : 0xad9d8a, i * 0.52, 0.149, side * 1.14, 0.506, 0.22, 0.083);
    }
    for (let i = -2; i <= 2; i++) {
      plank(i % 2 ? 0x928472 : 0xad9d8a, side * 2.385, 0.149, i * 0.45, 0.064, 0.22, 0.432);
    }
    // Posts, wall plates and a small vent in each exposed gable.
    for (const face of [-1, 1]) {
      plank(cedar, side * 2.25, 1.11, face * 1.066, 0.15, 1.66, 0.16);
      plank(oak, side * 0.78, 1.1, face * 1.075, 0.105, 1.62, 0.108);
      plank(honey, side * 2.33, 2.51, face * 0.56, 0.095, 0.079, 1.57).rotation.x = face * 0.735;
    }
    plank(oak, side * 2.304, 2.03, 0, 0.13, 0.14, 2.22);
    plank(cedar, side * 2.3, 2.41, 0, 0.096, 0.74, 0.105);
    plank(dark, side * 2.35, 2.39, 0, 0.09, 0.44, 0.79);
    for (let i = -1; i <= 1; i++) plank(oak, side * 2.407, 2.39 + i * 0.135, 0, 0.091, 0.067, 0.73);
    // Recessed blue glass, reflected upper sash and projecting sills on each side.
    plank(cedar, side * 2.288, 1.1, 0, 0.09, 1.02, 1.37);
    plank(0x386677, side * 2.35, 1.075, 0, 0.063, 0.81, 1.17);
    plank(0x91c8cd, side * 2.388, 1.27, 0, 0.022, 0.42, 1.17);
    for (const z of [-0.35, 0, 0.35]) plank(honey, side * 2.414, 1.07, z, 0.044, 0.84, 0.052);
    plank(cedar, side * 2.41, 1.104, 0, 0.05, 0.052, 1.23);
    plank(oak, side * 2.396, 0.59, 0, 0.27, 0.091, 1.54);
    plank(slate, side * 2.46, 1.68, 0, 0.56, 0.095, 1.81).rotation.z = -side * 0.24;

    // A continuous row of rafters below the overhanging tiled roof.
    for (let i = -6; i <= 6; i++) {
      plank(oak, i * 0.37, 1.895, side * 1.24, 0.083, 0.13, 0.51).rotation.x = side * 0.25;
    }
    plank(cedar, 0, 1.835, side * 1.426, 5.2, 0.14, 0.14);
    plank(0xaf7043, 0, 1.819, side * 1.512, 5.15, 0.048, 0.043);
  }

  // Curved pantiles overlap down the pitch. The dark backing shows only in their seams.
  const profile = new T.Shape();
  profile.moveTo(-0.151, -0.043);
  profile.lineTo(-0.151, 0.01);
  profile.quadraticCurveTo(-0.116, 0.094, -0.066, 0.04);
  profile.quadraticCurveTo(0.01, -0.008, 0.151, 0.032);
  profile.lineTo(0.151, -0.043);
  const tile = new T.ExtrudeGeometry(profile, { depth: 0.36, curveSegments: 3, bevelEnabled: false });
  tile.translate(0, 0, -0.18);
  const pitch = Math.atan2(1.1, 1.52);
  const colors = shop[region];
  for (const face of [-1, 1]) {
    plank(region === 'aomori' ? 0x903523 : slate, 0, 2.48, face * 0.76, 5.27, 0.14, 1.89).rotation.x =
      face * pitch;
    for (let row = 0; row < 6; row++) {
      const t = (row + 0.5) / 6;
      for (let col = -8; col <= 8; col++) {
        const tint = colors[(row * 3 + (col + 8) * 7 + Math.floor((col + 8) / 4)) % colors.length]!;
        part(tile, tint, col * 0.303, 3.135 - 1.1 * t, face * 1.52 * t).rotation.x = face * (pitch - 0.104);
      }
    }
    for (const side of [-1, 1]) {
      plank(
        region === 'aomori' ? 0x873925 : cedar,
        side * 2.58,
        2.554,
        face * 0.768,
        0.128,
        0.156,
        1.966,
      ).rotation.x = face * pitch;
      plank(0xf1c89d, side * 2.642, 2.474, face * 0.768, 0.029, 0.064, 1.966).rotation.x = face * pitch;
    }
    part(rod, slate, face * 2.58, 3.14, 0, 0.37, 0.21, 0.37).rotation.z = Math.PI / 2;
    part(rod, brass, face * 2.696, 3.14, 0, 0.16, 0.035, 0.16).rotation.z = Math.PI / 2;
  }
  part(rod, slate, 0, 3.126, 0, 0.26, 5.19, 0.26).rotation.z = Math.PI / 2;
  for (let i = -4; i <= 4; i++)
    part(rod, 0x4d6073, i * 0.57, 3.126, 0, 0.293, 0.07, 0.293).rotation.z = Math.PI / 2;

  // Small timber dormer, its gable and miniature roof are visible from the path.
  plank(plaster, 0, 2.655, 0.87, 1.2, 0.52, 0.82);
  part(gable(0.604, 0.4, 0.91), plaster, 0, 2.9, 0.38);
  plank(cedar, 0, 2.506, 1.31, 1.31, 0.092, 0.136);
  plank(dark, 0, 2.749, 1.305, 0.89, 0.39, 0.055);
  for (let i = -2; i <= 2; i++) {
    plank(0x80b8bc, i * 0.155, 2.75, 1.341, 0.119, 0.255, 0.029);
  }
  for (const side of [-1, 1]) {
    plank(oak, side * 0.53, 2.738, 1.318, 0.095, 0.457, 0.098);
    plank(cedar, side * 0.34, 3.065, 0.887, 0.903, 0.102, 1.184).rotation.z = -side * 0.57;
    plank(0x40637a, side * 0.35, 3.135, 0.899, 0.93, 0.112, 1.22).rotation.z = -side * 0.57;
    for (let i = 0; i < 5; i++)
      plank(0x578092, side * 0.35, 3.21, 0.419 + i * 0.26, 0.95, 0.046, 0.038).rotation.z = -side * 0.57;
  }
  part(rod, slate, 0, 3.383, 0.91, 0.14, 1.34, 0.14).rotation.x = Math.PI / 2;

  // The double sliding door sits behind a split indigo noren with a gold apple crest.
  plank(dark, 0, 1, 1.114, 1.26, 1.7, 0.135);
  for (let i = -4; i <= 4; i++) plank(i % 2 ? oak : 0xaa6637, i * 0.118, 0.96, 1.19, 0.108, 1.45, 0.053);
  plank(cedar, 0, 0.45, 1.225, 1.14, 0.09, 0.053);
  plank(cedar, 0, 0.92, 1.245, 0.063, 1.37, 0.046);
  // On town streets the next tile is also the shopkeeper’s standing space.
  plank(oak, 0, 0.22, street ? 1.25 : 1.324, 1.61, 0.182, street ? 0.32 : 0.484);
  plank(0xc5af93, 0, 0.092, street ? 1.43 : 1.607, 1.87, 0.184, street ? 0.3 : 0.46);
  for (const side of [-1, 1]) {
    part(ball, brass, side * 0.102, 0.882, 1.252, 0.075, 0.15, 0.066);
    plank(0x214960, side * 0.31, 1.451, 1.386, 0.593, 0.61, 0.046);
    plank(0x82a5a4, side * 0.31, 1.18, 1.412, 0.59, 0.036, 0.018);
    if (region === 'aomori') {
      part(ball, 0xffdc88, side * 0.31, 1.42, 1.418, 0.208, 0.197, 0.061);
      part(ball, 0xffdc88, side * 0.31 + 0.065, 1.56, 1.418, 0.104, 0.044, 0.047).rotation.z = 0.56;
    } else plank(brass, side * 0.31, 1.454, 1.42, 0.156, 0.156, 0.03).rotation.z = Math.PI / 4;
    // Flower boxes, brackets and lanterns frame the doorway without obstructing it.
    const x = side * 1.48;
    for (const face of [-1, 1]) {
      plank(cedar, x, 1.122, face * 1.093, 1.146, 1.058, 0.107);
      plank(0x33566c, x, 1.112, face * 1.152, 0.983, 0.915, 0.038);
      plank(0x659eac, x, 1.083, face * 1.18, 0.9, 0.747, 0.031);
      plank(0x99d0d3, x, 1.331, face * 1.203, 0.903, 0.262, 0.021);
      for (const dx of [-0.219, 0.219]) plank(honey, x + dx, 1.102, face * 1.226, 0.043, 0.77, 0.039);
      plank(oak, x, 1.202, face * 1.233, 0.953, 0.054, 0.057);
      plank(oak, x, 0.641, face * 1.192, 1.225, 0.084, 0.275);
    }
    plank(cedar, x, 0.483, 1.263, 1.09, 0.267, 0.39);
    plank(honey, x, 0.59, 1.265, 1.15, 0.078, 0.406);
    for (let i = -2; i <= 2; i++) {
      part(foliage, i % 2 ? 0x3d772e : 0x6aab39, x + i * 0.209, 0.672, 1.316, 0.38, 0.313, 0.364);
      part(ball, i % 2 ? 0xffce47 : 0xff6542, x + i * 0.205, 0.76, 1.414, 0.147, 0.138, 0.143);
    }
    const post = side * 0.789;
    plank(dark, post, 1.67, 1.276, 0.058, 0.071, 0.413);
    part(ball, 0xff9934, post, 1.408, 1.426, 0.233, 0.393, 0.233);
    for (const y of [1.22, 1.594]) part(rod, cedar, post, y, 1.426, 0.162, 0.068, 0.162);
    for (let i = 0; i < 4; i++) {
      const radius = 0.39 + (i % 3) * 0.096;
      part(
        foliage,
        [0x376639, 0x548734, 0x73a43b, 0x97bd51][i]!,
        side * (2.23 + i * 0.08),
        0.21 + i * 0.052,
        1.14 - i * 0.185,
        radius,
        radius,
        radius,
      );
    }
  }
  for (let i = -3; i <= 3; i++) plank(i % 2 ? oak : cedar, i * 0.168, 1.01, -1.087, 0.157, 1.252, 0.079);
  plank(honey, 0, 1.55, -1.147, 1.36, 0.075, 0.129);
  return cottage;
}
