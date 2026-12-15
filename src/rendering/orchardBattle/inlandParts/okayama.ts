import {
  band,
  body,
  boots,
  blossom,
  crown,
  face,
  flame,
  model,
  p,
  path,
  shape,
  sides,
  sprout,
  twinHead,
  horn,
  type Builders,
  PI,
  cos,
  sin,
} from './parts';

function peach(princess: boolean) {
  const m = model();
  for (const s of sides) {
    m.ell(p.blush, s * 0.267, 0.76, 0, 0.481, 0.639, 0.616, 0, 0, -s * 0.163);
    sprout(m, 0, 1.302, -0.058, s * 0.94);
  }
  const skin = body(m, p.skinLight, [0, 0.741, 0.149], [0.66, 0.565, 0.568]);
  face(m, skin, 0.911, 0.228, 0.955, princess ? 'stern' : 'smile');
  if (princess) {
    m.ell(p.paper, 0, 1.201, -0.092, 0.799, 0.387, 0.687);
    for (const s of sides) {
      shape(m, p.paper, [
        [s * 0.899, 0.159, -0.055, 0.018],
        [s * 0.719, 0.07, 0.005, 0.158, 0.267],
        [s * 0.652, 0.474, -0.08, 0.187, 0.408],
        [s * 0.648, 1.125, 0.011, 0.189, 0.352],
        [s * 0.472, 1.367, 0.015, 0.248, 0.27],
      ]);
      blossom(m, s * 0.493, 1.335, 0.406, 0.136, p.blush);
    }
    blossom(m, 0, 1.375, 0.543, 0.083, p.blush);
  } else {
    m.rod(p.sand, [0, 0.018, 0], [0, 0.552, 0], 0.658, 0.764, 13);
    band(m, p.beige, 0.542, 0.743, 0.741, 0.047);
    m.ell(p.blush, 0.251, 1.209, 0.392, 0.285, 0.214, 0.116, 0, 0, -0.36);
    for (const s of sides) m.rod(p.tan, [s * 0.311, 0.53, 0.682], [s * 0.148, 0.048, 0.664], 0.025);
  }
  return m;
}

function kiln(great: boolean) {
  const m = model(),
    w = great ? 0.803 : 0.653;
  const skin = body(m, p.sand, [0, 0.751, 0], [w, 0.645, 0.618], 0.813);
  face(m, skin, 0.756, 0.224, 0.96, great ? 'stern' : 'smile');
  m.rod(p.tan, [0, 0.021, 0], [0, 0.172, 0], 0.369, 0.414, 20);
  m.rod(p.brown, [0, 1.169, 0], [0, 1.386, 0], 0.384, 0.404);
  band(m, p.amber, 1.381, 0.427, 0.419, 0.088);
  m.ell(p.ink, 0, 1.405, 0, 0.384, 0.029, 0.388);
  for (let i = -1; i <= 1; i++) flame(m, i * 0.246, 1.414, 0, i ? 0.546 : 0.861);
  for (const s of sides) {
    const points: Array<[number, number, number]> = [];
    for (let i = 0; i < 11; i++) {
      const y = 0.289 + 0.097 * i,
        x = s * (0.541 - (0.268 * i) / 10 + 0.028 * sin(2 * i));
      points.push([x, y, skin(x, y) + 0.011]);
    }
    path(m, p.brick, 0.029, points);
    m.ell(p.tan, s * w, 0.726, -0.027, 0.14, 0.126, 0.116);
    if (great) {
      const x = s * w * 0.799;
      shape(
        m,
        p.amber,
        [
          [x, 0.611, 0, 0.072],
          [x + s * 0.266, 0.872, 0, 0.102],
          [x + s * 0.265, 1.106, 0, 0.098],
          [x, 1.218, 0, 0.065],
        ],
        true,
      );
      flame(m, s * 0.427, 1.343, -0.04, 0.57);
    }
  }
  return m;
}
function denim(bushi: boolean) {
  const m = model();
  for (const s of sides) {
    const x = s * 0.456;
    twinHead(m, p.denim, x, 0.879, 0.429, 0.492, 0.417, bushi);
    for (let j = 0; j < 6; j++) {
      const a = (j * PI) / 3;
      m.rod(p.tan, [x, 0.435, 0], [x + 0.294 * sin(a), 0.046, 0.209 * cos(a)], 0.048, 0.059, 9);
      m.ell(p.brown, x + 0.298 * sin(a), 0.055, 0.209 * cos(a), 0.066, 0.052, 0.067);
    }
    m.ell(p.blue, x + s * 0.105, 1.252, 0, 0.281, 0.278, 0.269, 0, 0, -s * 0.388);
    if (bushi) {
      m.rod(p.gold, [x, 1.236, 0], [x, 1.362, 0], 0.341, 0.273, 19);
      m.ell(p.red, x, 1.288, 0.314, 0.076, 0.063, 0.022);
      for (let j = -3; j <= 3; j++)
        m.ell(p.gold, x + sin(j * 0.4) * 0.365, 0.661, cos(j * 0.4) * 0.384, 0.024, 0.02, 0.02);
    }
  }
  return m;
}
function oni(angry: boolean) {
  const m = model(),
    c = angry ? p.red : p.azure;
  boots(m, p.navy, 0.271, 1.185);
  const skin = body(m, c, [0, 1.716, 0], [0.526, 0.437, 0.424], 0.606);
  face(m, skin, 1.772, 0.197, 0.987, 'stern');
  body(m, c, [0, 0.924, 0], [0.576, 0.516, 0.414], 0.768);
  m.rod(p.night, [0, 1.299, 0], [0, 1.419, 0], 0.402, 0.45);
  m.rod(p.orange, [0, 0.312, 0], [0, 0.616, 0], 0.552, 0.403, 18);
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    m.rod(
      p.night,
      [0.478 * sin(a), 0.47, 0.478 * cos(a)],
      [0.535 * sin(a + 0.125), 0.323, 0.535 * cos(a + 0.125)],
      0.048,
      0.02,
    );
    m.ell(p.ink, 0.44 * sin(a), 2.059, 0.322 * cos(a), 0.142, 0.128, 0.122);
  }
  for (const s of sides) {
    m.ell(c, s * 0.259, 1.051, 0.307, 0.282, 0.196, 0.119);
    m.ell(c, s * 0.582, 1.121, 0, 0.241, 0.219, 0.219);
    m.rod(c, [s * 0.58, 1.09, 0], [s * 0.688, 0.844, 0.262], 0.152, 0.19);
    m.ell(c, s * 0.691, 0.856, 0.303, 0.182, 0.178, 0.173);
    horn(m, 0.302 * s, 1.978, 0.016, s * (angry ? 1.307 : 0.914), p.cream);
    m.rod(p.cream, [s * 0.15, 1.506, 0.424], [s * 0.168, 1.619, 0.463], 0.045, 0.005);
    if (angry) {
      flame(m, 0.748 * s, 1.71, -0.068, 0.604);
      flame(m, 0.718 * s, 1.259, -0.041, 0.524);
    }
  }
  m.rod(p.slate, [-0.766, 0.058, 0.397], [-0.766, 1.936, 0.397], 0.039, 0.068);
  body(m, p.gray, [-0.766, 1.711, 0.397], [0.122, 0.476, 0.122], 0.525);
  for (let j = 0; j < 4; j++) m.ell(p.silver, -0.766, 1.399 + j * 0.186, 0.52, 0.039, 0.04, 0.03);
  crown(m, 2.13, 0.251);
  return m;
}
export const okayama: Builders = {
  'okayama-fukuromomo': () => peach(false),
  'okayama-hakuto-hime': () => peach(true),
  'okayama-bizentsubon': () => kiln(false),
  'okayama-bizen-ootsubo': () => kiln(true),
  'okayama-aizomen': () => denim(false),
  'okayama-denim-bushi': () => denim(true),
  'okayama-boss-kibi-no-onio': () => oni(false),
  'okayama-boss-kibi-no-onio.p0': () => oni(true),
};
