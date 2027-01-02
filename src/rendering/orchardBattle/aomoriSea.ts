import { model, type Model } from './geometry';
import { shape, surface } from './heroShape';
import { body, boots, face, gold, ink, ivory, navy, sides, sprout } from './aomoriParts';

const ocean = '#256bc8',
  azure = '#47b8f4';

export function salmon(lord: boolean) {
  const m = model();
  boots(m, ocean, 0.418, 0.756);
  const skin = body(m, lord ? '#4cb445' : '#aab5d0', [0, 0.876, 0], [0.823, 0.734, 0.649], 0.935);
  const stripe = lord ? '#f2404b' : '#ff91ab';
  // Wrap the salmon's curved lateral stripe all the way around to the back.
  const band = (lo: number, hi: number, c: string) => {
    surface(
      m,
      c,
      Array.from({ length: 8 }, (_, j) =>
        Array.from({ length: 36 }, (_, i) => {
          const a = (i * Math.PI) / 18,
            y = lo + ((hi - lo) * j) / 7 + 0.191 * Math.sin(a) ** 2;
          const r = skin(0, y) / 0.649 + 0.018;
          const x = Math.sin(a),
            z = Math.cos(a),
            k = (Math.abs(x) ** 2.139 + Math.abs(z) ** 2.139) ** (-1 / 2.139);
          return [0.823 * r * x * k, y, 0.649 * r * z * k];
        }),
      ),
    );
  };
  band(0.156, lord ? 0.487 : 0.575, '#e8e9f3');
  band(lord ? 0.487 : 0.575, lord ? 0.933 : 0.756, stripe);
  for (const s of sides) {
    m.part(5);
    m.ell(ocean, s * 0.822, 0.83, 0, 0.186, 0.133, 0.131, 0, 0, s * 0.471);
    m.ell('#468ce1', s * 0.856, 0.857, 0.076, 0.13, 0.077, 0.068, 0, 0, s * 0.471);
    m.part(0);
    m.ell(ocean, s * 0.166, 0.939, -0.658, 0.134, 0.322, 0.178, -0.248, 0, -s * 0.89);
    if (lord) m.ell('#ff8990', s * 0.408, 0.746, 0.575, 0.098, 0.035, 0.033, 0, s * 0.42, s * 0.64);
  }
  shape(
    m,
    lord ? gold : ocean,
    [
      [0, 1.474, -0.04, 0.263, 0.147],
      [0, 1.667, -0.08, 0.184, 0.118],
      [0.076, 1.814, -0.176, 0.021, 0.015],
    ],
    false,
  );
  face(m, skin, 1.082, 0.329, 0.933, 'calm');
  return m;
}

export function tuna(armored: boolean) {
  const m = model();
  boots(m, navy, 0.366);
  const skin = body(m, navy, [0, 0.912, 0], [0.688, 0.777, 0.564], 0.93);
  const mask = body(m, '#3289e9', [0, 0.821, 0.146], [0.624, 0.623, 0.521], 0.879);
  for (const s of sides) {
    shape(
      m,
      navy,
      [
        [s * 0.298, 0.307, -0.24, 0.078],
        [s * 0.673, 0.339, -0.308, 0.184],
        [s * 0.941, 0.541, -0.285, 0.164],
        [s * 1.042, 0.898, -0.206, 0.009],
      ],
      true,
    );
    shape(
      m,
      azure,
      [
        [s * 0.467, 0.287, -0.159, 0.028],
        [s * 0.733, 0.345, -0.168, 0.072],
        [s * 0.967, 0.652, -0.181, 0.017],
      ],
      true,
    );
    m.part(13);
    m.ell(azure, s * 0.685, 0.831, 0.02, 0.149, 0.171, 0.113, 0, 0, s * 0.51);
    m.part(0);
    for (const j of [0, 1])
      m.ell(gold, s * 0.477, 0.501 + j * 0.113, mask(s * 0.477, 0.501 + j * 0.113), 0.038, 0.039, 0.038);
  }
  shape(m, azure, [
    [0, 1.483, 0.024, 0.144, 0.181],
    [0, 1.698, 0.021, 0.122, 0.123],
    [0.044, 1.873, -0.083, 0.009, 0.018],
  ]);
  if (armored) {
    body(m, gold, [0, 0.542, 0.549], [0.407, 0.315, 0.099], 0.382);
    for (const j of [0, 1, 2])
      body(m, j === 2 ? '#c2d5e9' : '#8c9fba', [0, 0.369 + j * 0.178, 0.632], [0.352, 0.076, 0.067], 0.383);
    body(m, ivory, [0, 1.353, 0.009], [0.62, 0.044, 0.543], 0.841);
    m.ell(ivory, -0.581, 1.398, 0, 0.174, 0.065, 0.084, 0, 0, -0.637);
    m.rod(ivory, [-0.439, 0.501, 0.442], [-0.521, 0.23, 0.46], 0.018);
    m.ell(ivory, -0.519, 0.24, 0.469, 0.109, 0.112, 0.118);
    m.ell('#eb3d36', -0.519, 0.303, 0.469, 0.1, 0.076, 0.108);
  } else m.ell('#ace7fc', 0, 0.54, 0.544, 0.344, 0.305, 0.187);
  face(m, mask, 1.088, 0.302, 0.791, armored ? 'stern' : 'smile');
  m.ell(azure, -0.286, 1.526, skin(-0.286, 1.526), 0.066, 0.036, 0.029, 0, -0.336, 0.348);
  m.part(17);
  m.rod(navy, [0.849, 0.636, 0.143], [0.849, 0.993, 0.143], 0.055);
  m.rod(gold, [0.679, 0.988, 0.143], [1.017, 0.988, 0.143], 0.044);
  shape(m, '#e2eafb', [
    [0.849, 0.994, 0.143, 0.078, 0.047],
    [0.849, armored ? 1.691 : 1.487, 0.143, 0.073, 0.031],
    [0.86, armored ? 1.809 : 1.609, 0.143, 0.004, 0.006],
  ]);
  m.part(0);
  return m;
}

function coil(m: Model, c: string, y: number, r: number, thickness: number, wave: boolean) {
  const ring = (width: number, lo: number, hi: number, color: string) => {
    surface(
      m,
      color,
      Array.from({ length: 19 }, (_, j) =>
        Array.from({ length: 56 }, (_, i) => {
          const a = (i * Math.PI) / 28,
            b = lo + ((hi - lo) * j) / 18,
            rad = r + Math.cos(b) * width;
          return [
            rad * Math.sin(a),
            y + Math.sin(b) * width + (wave && width > thickness ? 0.027 * Math.sin(14 * a) : 0),
            rad * Math.cos(a) * 0.702,
          ];
        }),
      ),
    );
  };
  ring(thickness, -Math.PI, Math.PI, c);
  if (wave) ring(thickness + 0.016, 0.088, 0.431, '#48e1c7');
}

export function dragon(kind: 'lake' | 'sea' | 'wind') {
  const m = model(),
    lake = kind === 'lake',
    wind = kind === 'wind';
  const scales = lake ? '#0c9c94' : wind ? '#159d98' : '#1651bb',
    fin = lake ? navy : wind ? '#8aeecf' : '#44b9ff';
  coil(m, scales, 0.26, 0.657, 0.221, !lake);
  if (!lake) coil(m, scales, 0.505, 0.523, 0.171, true);
  m.part(15);
  shape(
    m,
    scales,
    [
      [0.593, 0.219, -0.107, 0.176],
      [0.892, 0.238, -0.229, 0.159],
      [1.023, 0.462, -0.321, 0.139],
      [0.983, 0.721, -0.383, 0.11],
      [1.068, 0.934, -0.326, 0.018],
    ],
    true,
  );
  m.ell(fin, 1.051, 0.876, -0.307, 0.095, 0.195, 0.07, 0, 0, -0.44);
  m.part(0);
  shape(m, scales, [
    [0, 0.238, 0, 0.393],
    [0, 0.629, 0, 0.295],
    [0, 1.057, 0, 0.241],
    [0, 1.298, 0, 0.295],
  ]);
  for (let j = 0; j < 4; j++)
    m.ell(lake ? '#f6d082' : '#73c9ee', 0, 0.593 + j * 0.124, 0.191, 0.235 - j * 0.011, 0.105, 0.096);
  for (const s of sides) {
    m.part(6);
    for (let j = 0; j < 4; j++) {
      const a = (j - 1.5) * 0.44;
      const x = s * (0.453 + 0.375 * Math.cos(a)),
        y = 1.31 + 0.519 * Math.sin(a);
      if (lake) m.ell(navy, x * 0.776, y, -0.174, 0.187, 0.217, 0.177);
      else
        shape(
          m,
          fin,
          [
            [s * 0.297, 1.29, -0.157, 0.119],
            [s * 0.557, 1.304 + 0.195 * Math.sin(a), -0.19, 0.128],
            [x, y, -0.259, 0.005],
          ],
          true,
        );
    }
    m.part(0);
    m.rod(lake ? gold : fin, [s * 0.308, 1.508, -0.041], [s * 0.561, 1.899, -0.144], 0.114, 0.017);
    if (lake) {
      m.ell(scales, s * 0.379, 0.552, 0.424, 0.156, 0.126, 0.104);
      for (let i = 0; i < 3; i++) m.ell(gold, s * (0.303 + i * 0.081), 0.49, 0.502, 0.045, 0.064, 0.059);
    }
  }
  const skin = body(m, scales, [0, 1.315, 0.081], [0.507, 0.404, 0.396], 0.604);
  face(m, skin, 1.398, 0.211, 0.721, 'stern');
  const muzzle = body(m, lake ? '#f6ce91' : scales, [0, 1.186, 0.418], [0.456, 0.147, 0.212], 0.498);
  for (const s of sides) {
    m.ell(ink, s * 0.105, 1.213, muzzle(s * 0.105, 1.213), 0.024, 0.034, 0.017);
    m.rod(ivory, [s * 0.24, 1.078, 0.528], [s * 0.232, 0.938, 0.557], 0.044, 0.002);
    if (lake) {
      shape(
        m,
        ivory,
        [
          [s * 0.35, 1.217, 0.513, 0.034],
          [s * 0.538, 1.177, 0.472, 0.028],
          [s * 0.695, 1.055, 0.344, 0.023],
          [s * 0.836, 1.097, 0.311, 0.006],
        ],
        true,
        12,
      );
    } else {
      m.ell('#ef352f', s * 0.201, 1.768, 0.143, 0.104, 0.111, 0.084);
      sprout(m, s * 0.197, 1.84, 0.145, s * 0.364);
    }
    if (wind)
      shape(
        m,
        ivory,
        [
          [s * 0.689, 0.249, 0.621, 0.006],
          [s * 0.904, 0.354, 0.56, 0.042],
          [s * 1.023, 0.565, 0.343, 0.033],
          [s * 0.887, 0.641, 0.359, 0.007],
        ],
        true,
      );
  }
  if (!lake) {
    m.rod(gold, [0, 1.631, 0], [0, 1.755, 0], 0.302, 0.362, 18);
    for (const i of [-1, 0, 1])
      m.rod(gold, [i * 0.128, 1.716, 0.269], [i * 0.147, 1.903 - Math.abs(i) * 0.044, 0.272], 0.085, 0.009);
  }
  return m;
}
