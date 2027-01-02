import { model, unit, type Model } from './geometry';

export function kodamaru() {
  const m = model();
  m.ell('#a86930', 0, 0.57, -0.035, 0.51, 0.52, 0.46, 0, 0, 0, 22);
  m.ell('#f4b85b', 0, 0.53, 0.12, 0.47, 0.45, 0.42, 0, 0, 0, 22);
  for (const s of [-1, 1]) {
    m.part(11);
    for (let i = -1; i <= 1; i++) {
      m.ell(
        '#804329',
        s * (0.22 + i * 0.079),
        0.073,
        0.075 - 0.04 * i * i,
        0.059,
        0.067,
        0.124,
        0,
        s * i * 0.26,
      );
    }
    m.part(15);
    m.ell('#79722d', s * 0.13, 0.34, -0.41, 0.128, 0.093, 0.27, -0.32, -s * 0.26);
    m.part(5);
    // Two ranks of leaf-shaped flight feathers fan out from the shoulders.
    m.ell('#a59335', s * 0.67, 0.716, -0.06, 0.39, 0.28, 0.135, 0, 0.22 * s, 0.42 * s);
    for (let i = 0; i < 6; i++) {
      const angle = 0.82 - i * 0.292;
      const length = 0.52 - i * 0.048;
      const x = 0.55 + length * Math.cos(angle);
      const y = 0.68 + length * Math.sin(angle) - i * 0.015;
      m.ell(
        ['#ffe878', '#ffdc59', '#f4c346', '#ecc042', '#d6a339', '#c69935'][i]!,
        s * x,
        y,
        -0.118,
        length,
        0.102,
        0.076,
        0,
        s * 0.19,
        s * angle,
      );
      const leafX = 0.465 + length * 0.55 * Math.cos(angle);
      const leafY = 0.684 + length * 0.55 * Math.sin(angle) - i * 0.021;
      for (const side of [-1, 1]) {
        m.ell(
          i < 3 ? '#b7ca43' : '#91ad39',
          s * leafX,
          leafY,
          -0.05 + side * 0.109,
          length * 0.58,
          0.085,
          0.064,
          0,
          0.2 * s,
          angle * s,
        );
      }
    }
    m.ell('#996038', s * 0.636, 0.852, 0.058, 0.31, 0.079, 0.097, 0, 0.2 * s, 0.82 * s);
    m.part(0);
  }
  m.ell('#9c542b', 0, 1.02, 0, 0.586, 0.449, 0.492, 0, 0, 0, 24);
  m.ell('#753b23', 0, 1.183, -0.018, 0.585, 0.329, 0.507, 0, 0, 0, 24);
  // Offset the two rings of scales around the acorn cap.
  for (let ring = 0; ring < 2; ring++) {
    const count = ring === 0 ? 13 : 9;
    for (let i = 0; i < count; i++) {
      const a = ((i + ring * 0.5) * Math.PI * 2) / count;
      m.ell(
        ['#b47239', '#a76031', '#c68444'][(i + ring) % 3]!,
        (0.486 - 0.175 * ring) * Math.sin(a),
        1.304 + 0.113 * ring,
        (0.426 - 0.165 * ring) * Math.cos(a) - 0.02,
        0.146,
        0.058,
        0.167,
        0.77 - ring * 0.37,
        a,
      );
    }
  }
  m.ell('#ac6831', 0, 1.485, 0, 0.208, 0.063, 0.19);
  m.rod('#86502c', [0, 1.457, 0], [0.065, 1.681, -0.01], 0.079, 0.057);
  m.ell('#90bb27', 0.305, 1.644, -0.016, 0.314, 0.126, 0.051, 0, 0.22, 0.45);
  m.rod('#d3e660', [0.042, 1.526, 0.014], [0.542, 1.763, -0.047], 0.016, 0.007);
  for (const s of [-1, 1]) {
    m.ell('#faca7a', 0.211 * s, 0.992, 0.342, 0.318, 0.312, 0.172, 0, s * 0.34, 0);
    m.ell('#fff0bd', 0.212 * s, 0.991, 0.376, 0.291, 0.277, 0.178, 0, s * 0.34, 0);
    m.ell('#fbad74', 0.342 * s, 0.912, 0.528, 0.071, 0.033, 0.022, 0, s * 0.48);
    for (let i = -2; i <= 2; i++) {
      m.ell(
        '#412319',
        s * (0.229 + i * 0.046),
        1.057 - i * i * 0.012,
        0.561 - 0.011 * i - 0.0032 * i * i,
        0.039,
        0.019,
        0.019,
        0,
        0.28 * s,
        -s * i * 0.45,
      );
    }
  }
  m.ell('#ffda8d', 0, 0.883, 0.467, 0.145, 0.121, 0.074);
  m.ell('#622b22', 0, 0.913, 0.539, 0.088, 0.088, 0.041);
  m.ell('#fa7b46', 0, 0.876, 0.559, 0.056, 0.034, 0.029);
  m.rod('#8d4820', [0, 0.979, 0.518], [0, 0.946, 0.657], 0.091, 0.013);
  return m;
}

// Four rings follow the forehead marking. Their shared surface normals
// keep the highlight continuous through the blue and turquoise bands.
function izumikoHead(m: Model) {
  const { cos, sin, PI } = Math;
  const sides = 64;
  for (let i = 0; i < sides; i++) {
    const angle = (2 * PI * i) / sides;
    const x = sin(angle),
      z = cos(angle);
    const arch = 0.52 + 0.275 * sin(PI * Math.abs(x));
    const width = 0.08 * Math.max(0, z);
    const low = arch - width - 0.026,
      high = arch + width + 0.026;
    const rows = [
      ...Array.from({ length: 17 }, (_, j) => -PI / 2 + ((low + PI / 2) * j) / 16),
      arch - width,
      arch + width,
      high,
      ...Array.from({ length: 7 }, (_, j) => high + ((PI / 2 - high) * (j + 1)) / 7),
    ];
    const start = m.vertices.length / 9;
    const next = start + (i === sides - 1 ? 1 - sides : 1) * rows.length;
    for (const [j, a] of rows.entries()) {
      const u = cos(a) * x,
        v = sin(a),
        w = cos(a) * z;
      const cyan = (j === 17 || j === 18) && z > 0;
      m.vertices.push(
        0.63 * u,
        1.076 + 0.427 * v,
        -0.035 + 0.503 * w,
        ...unit([u / 0.63, v / 0.427, w / 0.503]),
        ...(cyan ? [94 / 255, 227 / 255, 1] : [25 / 255, 115 / 255, 215 / 255]),
      );
      if (j) {
        const l = start + j,
          r = next + j;
        m.indices.push(l - 1, r - 1, l, l, r - 1, r);
      }
    }
  }
}

export function izumiko() {
  const m = model();
  // The curled tail sits behind the body, exposed from the battle camera.
  m.part(15);
  const tail = [
    [0, 0.92, -0.24],
    [0, 0.72, -0.43],
    [0.045, 0.55, -0.54],
    [0.137, 0.414, -0.629],
    [0.253, 0.339, -0.674],
    [0.382, 0.343, -0.686],
    [0.476, 0.412, -0.683],
    [0.51, 0.517, -0.669],
    [0.481, 0.603, -0.65],
    [0.408, 0.65, -0.644],
    [0.334, 0.636, -0.638],
    [0.297, 0.574, -0.636],
    [0.313, 0.52, -0.637],
  ] as const;
  for (let i = 0; i < tail.length; i++) {
    const p = tail[i]!;
    const r = 0.101 - 0.0047 * i;
    const color = ['#2175ce', '#1d9aeb', '#3dcdf5', '#76e8ff', '#aeffff'][Math.floor(i / 3)]!;
    m.ell(color, p[0], p[1], p[2], r, r, r, 0, 0, 0, 10);
    const next = tail[i + 1];
    if (next) m.rod(color, [...p], [...next], r, r - 0.0047);
  }
  m.part(1);
  izumikoHead(m);
  m.ell('#2bb6ec', 0, 0.943, 0.025, 0.555, 0.353, 0.444, 0, 0, 0, 22);
  m.rod('#2796f8', [0, 1.352, -0.106], [0, 1.7, -0.232], 0.279, 0.046, 18);
  m.ell('#5ed6fc', 0, 1.687, -0.23, 0.052, 0.06, 0.058);
  m.ell('#b5f8ff', 0, 0.831, 0.07, 0.416, 0.215, 0.402, 0, 0, 0, 32);
  m.ell('#fff8da', 0, 0.923, 0.255, 0.43, 0.231, 0.268, 0, 0, 0, 40);
  for (const s of [-1, 1]) {
    m.part(6);
    // A swept-up silhouette and a turquoise edge running down both faces of each fin.
    m.ell('#237cde', s * 0.71, 1.081, -0.053, 0.536, 0.22, 0.338, 0, s * 0.22, s * 0.262, 20);
    m.ell('#35bbf0', s * 0.746, 1.028, -0.07, 0.56, 0.185, 0.32, 0, s * 0.22, s * 0.337, 20);
    m.ell('#479cf5', s * 1.122, 1.233, -0.139, 0.311, 0.124, 0.197, 0, s * 0.1, s * 0.73);
    m.ell('#63d6fa', s * 1.272, 1.377, -0.159, 0.212, 0.079, 0.121, 0, 0, s * 1.133);
    m.ell('#b5fcff', s * 1.33, 1.493, -0.15, 0.129, 0.032, 0.056, 0, 0, s * 1.435);
    m.ell('#88edff', s * 0.722, 0.963, -0.065, 0.511, 0.109, 0.285, 0, s * 0.22, s * 0.4);
    for (let i = 0; i < 5; i++) {
      const radius = 0.06 - i * 0.007;
      m.ell(
        '#aaedff',
        s * (0.415 + i * 0.143),
        1.159 + i * 0.032,
        -0.345 - 0.017 * i + 0.012 * Math.cos(i * 1.66),
        radius,
        radius * 0.84,
        radius,
        0,
        0,
        0,
        10,
      );
    }
    m.part(1);
    m.ell('#194c9a', s * 0.244, 1.144, 0.401, 0.14, 0.158, 0.066, 0, s * 0.36, 0, 24);
    m.ell('#fffced', s * 0.243, 1.13, 0.417, 0.133, 0.143, 0.068, 0, s * 0.36, 0, 24);
    m.ell('#0879a3', s * 0.217, 1.129, 0.477, 0.091, 0.119, 0.043, 0, s * 0.37, 0, 24);
    m.ell('#0c2446', s * 0.208, 1.144, 0.503, 0.073, 0.093, 0.03, 0, s * 0.37, 0, 24);
    m.ell('#ffffff', s * 0.207 - 0.02, 1.185, 0.53, 0.027, 0.03, 0.013);
    m.ell('#b2f8ff', s * 0.21 + 0.027, 1.089, 0.526, 0.013, 0.013, 0.01);
    m.ell('#ffe3cb', s * 0.301, 0.996, 0.419, 0.084, 0.036, 0.026, 0, s * 0.48);
  }
  const smile = m.vertices.length;
  m.ell('#421c37', 0, 0.939, 0.514, 0.116, 0.051, 0.028, 0, 0, 0, 24);
  m.ell('#f56d6a', 0, 0.919, 0.536, 0.066, 0.022, 0.009, 0, 0, 0, 20);
  for (let i = smile; i < m.vertices.length; i += 9) {
    const x = m.vertices[i]!;
    m.vertices[i + 1]! += 2.9 * x * x;
    m.vertices[i + 2]! -= 0.82 * x * x;
  }
  m.part(0);
  return m;
}
