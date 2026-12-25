import { NQ as p } from '../palette';
import { body, face, sides } from './aomoriParts';
import { model, type Model } from './geometry';
import { shape } from './heroShape';
import { gem, lathe, loop, sash, tassel, tile } from './westBosses/parts';

function traveler(
  coat: string,
  trousers: string,
  trim: string,
  style: 'poet' | 'painter' | 'surveyor' | 'banker' | 'professor',
) {
  const m = model();
  const professor = style === 'professor';
  const hood = style === 'poet' || style === 'painter';
  const hair = style === 'painter' ? p.cloud : professor ? p.brown : p.hairBlack;
  const skin = body(m, p.skinLight, [0, 1.495, 0.028], [0.352, 0.347, 0.339], 0.83);
  m.ell(hood ? p.slate : hair, 0, 1.536, -0.117, 0.39, 0.376, 0.326);
  if (style === 'poet') {
    for (const s of sides) {
      m.ell(p.bark, s * 0.133, 1.499, 0.355, 0.068, 0.013, 0.017, 0, s * 0.282);
      m.ell(p.gray, s * 0.146, 1.576, 0.343, 0.077, 0.021, 0.022, 0, s * 0.283, s * 0.103);
    }
    m.ell(p.brown, 0, 1.381, 0.366, 0.057, 0.011, 0.014);
  } else face(m, skin, 1.53, 0.143, 0.669, 'calm');
  if (hood) {
    const wrap = style === 'poet' ? p.slate : p.night;
    for (const s of sides) m.ell(wrap, s * 0.337, 1.515, 0, 0.095, 0.271, 0.231, 0, 0, s * 0.179);
    m.ell(wrap, 0, 1.797, 0, 0.409, 0.178, 0.387, 0.118);
    m.ell(wrap, -0.311, 1.734, -0.277, 0.113, 0.119, 0.091);
    m.ell(wrap, -0.434, 1.629, -0.304, 0.208, 0.073, 0.071, 0, 0, 0.678);
  } else {
    for (const s of sides) {
      m.ell(p.skinMid, s * 0.344, 1.466, 0.027, 0.059, 0.091, 0.065);
      for (let j = 0; j < 3; j++)
        m.ell(
          j === 0 ? p.gray : hair,
          s * (0.352 - j * 0.038),
          1.584 + j * 0.088,
          0.012,
          0.066 + j * 0.032,
          0.123,
          0.186,
        );
    }
    if (professor) m.ell(hair, -0.043, 1.811, 0.154, 0.319, 0.114, 0.172, 0, 0, -0.222);
  }
  if (professor || style === 'painter') {
    for (const s of sides) {
      m.ell(hair, s * 0.079, 1.422, 0.368, 0.114, 0.037, 0.036, 0, 0, -s * 0.25);
      m.ell(hair, s * 0.146, 1.635, 0.336, 0.084, 0.025, 0.025, 0, s * 0.324, s * 0.17);
      for (let i = 0; i < 3; i++)
        m.ell(
          i === 1 ? p.silver : hair,
          s * 0.065 * i,
          1.266 + i * 0.022,
          0.245,
          0.078,
          0.119,
          0.067,
          0,
          0,
          -s * 0.286,
        );
    }
  }
  for (const s of sides) {
    m.rod(trousers, [s * 0.123, 0.632, 0], [s * 0.195, 0.118, 0], 0.124, 0.112);
    tile(m, p.bark, s * 0.201, 0.084, 0.048, 0.134, 0.079, 0.195, 0.64);
    if (!professor) {
      m.rod(p.paper, [s * 0.188, 0.26, 0], [s * 0.195, 0.144, 0], 0.124, 0.122);
      m.rod(p.sand, [s * 0.147, 0.142, 0.138], [s * 0.22, 0.111, 0.228], 0.019);
    }
  }
  if (!professor) {
    lathe(
      m,
      trousers,
      [
        [0.236, 0.002],
        [0.238, 0.405],
        [0.768, 0.308],
      ],
      0.726,
    );
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      m.ell(
        i % 2 ? coat : trousers,
        0.343 * Math.sin(a),
        0.488,
        0.243 * Math.cos(a),
        0.079,
        0.26,
        0.047,
        -0.172,
        a,
      );
    }
  }
  tile(m, coat, 0, 0.929, 0, 0.339, 0.346, 0.225, 0.542);
  for (const s of sides) {
    const raised = professor && s === -1;
    m.rod(
      coat,
      [s * 0.289, 1.105, 0],
      [s * (raised ? 0.681 : 0.46), raised ? 1.36 : 0.697, 0.135],
      0.144,
      professor ? 0.091 : 0.168,
    );
    m.ell(p.skinLight, s * (raised ? 0.719 : 0.47), raised ? 1.39 : 0.676, 0.189, 0.089, 0.103, 0.092);
    m.rod(professor ? p.paper : trim, [s * 0.184, 1.194, 0.198], [-s * 0.024, 0.924, 0.246], 0.052, 0.041);
  }
  if (professor) {
    m.rod(p.skinLight, [-0.699, 1.377, 0.201], [-0.925, 1.525, 0.234], 0.041, 0.031);
    m.ell(p.skinLight, -0.926, 1.526, 0.234, 0.032, 0.032, 0.032);
    m.ell(p.red, 0, 1.109, 0.255, 0.053, 0.077, 0.04);
    m.rod(p.brick, [0, 1.076, 0.257], [0, 0.892, 0.276], 0.031, 0.061, 4);
    tile(m, p.night, 0, 0.641, -0.184, 0.339, 0.298, 0.111);
    for (let i = 0; i < 3; i++) gem(m, 0, 0.64 + 0.091 * i, 0.231, 0.018, p.gold);
  } else sash(m, trim, 0.707, 0.355, 0.272);
  return m;
}

function book(m: Model, color: string) {
  tile(m, color, 0.422, 0.789, 0.303, 0.149, 0.206, 0.056);
  tile(m, p.beige, 0.431, 0.791, 0.311, 0.144, 0.188, 0.038);
  tile(m, p.cream, 0.43, 0.857, 0.359, 0.081, 0.026, 0.008);
  for (let i = 0; i < 3; i++) tile(m, p.gold, 0.292, 0.682 + i * 0.095, 0.336, 0.016, 0.006, 0.031);
}
function painter() {
  const m = traveler(p.brown, p.tan, p.navy, 'painter');
  m.rod(p.bark, [-0.419, 0.399, 0.222], [-0.677, 1.56, 0.236], 0.041, 0.066);
  m.rod(p.gold, [-0.648, 1.431, 0.235], [-0.679, 1.572, 0.237], 0.072, 0.088);
  shape(
    m,
    p.paper,
    [
      [-0.679, 1.565, 0.237, 0.086],
      [-0.699, 1.699, 0.235, 0.102],
      [-0.69, 1.864, 0.237, 0.038],
    ],
    true,
  );
  m.rod(p.ink, [-0.69, 1.863, 0.237], [-0.655, 1.943, 0.236], 0.041, 0.001);
  tassel(m, -0.741, 1.447, 0.223);
  for (let j = 0; j < 3; j++) {
    const z = -0.339 - j * 0.102;
    shape(
      m,
      [p.ice, p.azure, p.blue][j]!,
      [
        [0.035, 0.204, z, 0.113],
        [0.521, 0.594, z, 0.182],
        [0.726, 1.015, z, 0.142],
        [0.676, 1.279, z, 0.09],
        [0.518, 1.406, z, 0.037],
      ],
      true,
    );
    for (let i = 0; i < 4; i++)
      m.ell(p.white, 0.674 - 0.064 * i, 1.29 + 0.095 * Math.sin(i), z, 0.081, 0.075, 0.077);
  }
  return m;
}
function surveyor() {
  const m = traveler(p.navy, p.denim, p.red, 'surveyor');
  lathe(m, p.night, [
    [1.716, 0.001],
    [1.718, 0.541],
    [1.762, 0.532],
    [1.986, 0.063],
    [1.99, 0.002],
  ]);
  lathe(m, p.ochre, [
    [1.723, 0.543],
    [1.74, 0.549],
    [1.753, 0.535],
  ]);
  gem(m, 0, 1.811, 0.394, 0.056, p.gold);
  m.rod(p.brown, [-0.501, 0.009, 0.2], [-0.501, 1.37, 0.2], 0.032);
  m.ell(p.cream, -0.501, 1.365, 0.216, 0.153, 0.153, 0.036);
  loop(m, p.ochre, -0.501, 1.365, 0.218, 0.147, 0.021);
  for (const s of sides)
    m.rod(
      s === 1 ? p.red : p.navy,
      [-0.501, 1.365, 0.251],
      [-0.501 + s * 0.052, 1.365 + s * 0.106, 0.252],
      0.037,
      0.002,
      5,
    );
  tile(m, p.beige, 0.455, 0.718, 0.297, 0.204, 0.161, 0.022);
  for (const s of sides)
    m.rod(p.tan, [0.455 + s * 0.189, 0.526, 0.293], [0.455 + s * 0.189, 0.91, 0.293], 0.029);
  for (let j = 0; j < 6; j++)
    m.ell(
      p.teal,
      0.371 + 0.031 * j,
      0.649 + 0.024 * j + 0.012 * Math.sin(j * 3),
      0.322,
      0.021,
      0.039,
      0.007,
      0,
      0,
      -0.523,
    );
  return m;
}
export function easternTravelers(id: string) {
  switch (id) {
    case 'yamagata-lastboss-matsuo-basho': {
      const m = traveler(p.tan, p.brown, p.green, 'poet');
      m.rod(p.bark, [-0.521, 0.013, 0.188], [-0.521, 1.402, 0.188], 0.029);
      loop(m, p.ochre, -0.521, 1.501, 0.188, 0.113, 0.016);
      for (const s of sides) loop(m, p.gold, -0.521 + s * 0.081, 1.406, 0.188, 0.051, 0.011, 'x');
      tile(m, p.brown, 0, 0.993, -0.314, 0.334, 0.276, 0.154);
      m.rod(p.beige, [-0.391, 1.195, -0.369], [0.391, 1.195, -0.369], 0.102);
      for (const s of sides) loop(m, p.bark, s * 0.217, 1.195, -0.369, 0.103, 0.012, 'x');
      return m;
    }
    case 'hokkaido-lastboss-clark': {
      const m = traveler(p.night, p.slate, p.brick, 'professor');
      book(m, p.green);
      return m;
    }
    case 'saitama-lastboss-shibusawa-eiichi': {
      const m = traveler(p.denim, p.slate, p.red, 'banker');
      book(m, p.navy);
      tile(m, p.bark, -0.456, 0.703, 0.302, 0.188, 0.128, 0.035);
      for (let j = -2; j <= 2; j++) {
        const x = -0.456 + 0.061 * j;
        m.rod(p.gold, [x, 0.596, 0.347], [x, 0.812, 0.347], 0.009);
        for (let k = 0; k < 4; k++)
          m.ell(p.sand, x, 0.609 + 0.048 * k + (k === 3 ? 0.039 : 0), 0.349, 0.028, 0.021, 0.022);
      }
      for (let j = 0; j < 10; j++)
        m.ell(p.gold, 0.03 + j * 0.029, 0.968 - 0.106 * Math.sin(j * 0.321), 0.251, 0.021, 0.018, 0.02);
      return m;
    }
    case 'chiba-lastboss-ino-tadataka':
      return surveyor();
    case 'tokyo-lastboss-katsushika-hokusai':
      return painter();
  }
}
