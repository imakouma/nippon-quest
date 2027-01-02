import { cross, model, sub, unit, type Vec } from './geometry';

export function kagurabi() {
  const m = model();
  const coat = '#d94328',
    red = '#c53421',
    cream = '#ffe5bf',
    gold = '#f1c99b';
  const coal = '#352b2b',
    paw = '#443737',
    ink = '#271918';

  // Sweep a soft, tapered lock along its centre line. The last two numbers
  // are the across-curve and depth radii. Keep the same frame as it bends.
  type Knot = [number, number, number, number, number];
  function sweep(color: string, guide: Vec, knots: Knot[], sides = 12, steps = 3) {
    const points: Knot[] = [];
    for (let i = 0; i + 1 < knots.length; i++) {
      const b = knots[i]!,
        c = knots[i + 1]!,
        a = knots[i - 1] ?? b,
        d = knots[i + 2] ?? c;
      for (let k = 0; k < steps; k++) {
        const t = k / steps;
        points.push(
          b.map((v, j) => {
            const u = c[j]!,
              s = a[j]!,
              w = d[j]!;
            return v + 0.5 * t * (u - s + t * (2 * s - 5 * v + 4 * u - w + t * (3 * (v - u) + w - s)));
          }) as Knot,
        );
      }
    }
    points.push(knots[knots.length - 1]!);
    const value = parseInt(color.slice(1), 16);
    const rgb = [value >> 16, (value >> 8) & 255, value & 255].map((n) => n / 255);
    for (let i = 0; i < points.length; i++) {
      const [x, y, z, r0, r1] = points[i]!,
        r = Math.max(0.0001, r0),
        depth = Math.max(0.0001, r1);
      const prev = points[i - 1] ?? points[i]!,
        next = points[i + 1] ?? points[i]!;
      const diff = sub([next[0], next[1], next[2]], [prev[0], prev[1], prev[2]]);
      const tangent = unit(diff),
        a = unit(cross(guide, tangent)),
        b = cross(tangent, a);
      const bend = (prev[3] - next[3]) / Math.hypot(...diff);
      const base = m.vertices.length / 9;
      for (let j = 0; j < sides; j++) {
        const angle = (j * 2 * Math.PI) / sides,
          u = Math.cos(angle),
          v = Math.sin(angle);
        const n = unit(a.map((e, k) => u * e + (v * b[k]! * r) / depth + bend * tangent[k]!) as Vec);
        m.vertices.push(
          x + r * u * a[0] + depth * v * b[0],
          y + r * u * a[1] + depth * v * b[1],
          z + r * u * a[2] + depth * v * b[2],
          ...n,
          ...rgb,
        );
        if (i) {
          const l = base + j,
            h = base + ((j + 1) % sides);
          m.indices.push(l - sides, h - sides, l, l, h - sides, h);
        }
      }
    }
  }

  // Each lock has a recessed warm core and one continuous ivory coil.
  function curl(x: number, y: number, z: number, r: number, azimuth: number, hand = 1, dark = false) {
    const nx = Math.sin(azimuth),
      nz = Math.cos(azimuth);
    m.ell(dark ? '#281e21' : gold, x, y, z, r * 0.99, r * 0.99, r * 0.81, 0, azimuth, 0, 14);
    const knots: Knot[] = [];
    for (let j = 0; j <= 22; j++) {
      const t = j / 22,
        angle = hand * (t * 6.52 - 0.55);
      const radial = 0.055 + 0.589 * t,
        u = r * radial * Math.cos(angle),
        v = r * radial * Math.sin(angle);
      const w = r * (0.696 - 0.455 * radial * radial);
      const width = r * (0.314 + 0.096 * t) * Math.min(1, Math.sqrt(j * 0.7), Math.sqrt((22 - j) * 0.65));
      knots.push([x + u * nz + w * nx, y + v, z - u * nx + w * nz, width, width * 1.05]);
    }
    sweep(dark ? coal : cream, [nx, 0, nz], knots, 10, 1);
  }

  // Low chest, raised haunches and short, thick legs in a braced stance.
  m.ell(coat, 0, 0.679, -0.05, 0.459, 0.384, 0.783, 0, 0, 0, 26);
  m.ell('#edbb87', 0, 0.471, 0.142, 0.352, 0.218, 0.554, -0.18, 0, 0, 20);
  m.ell(red, 0, 0.732, 0.354, 0.48, 0.476, 0.51, 0, 0, 0, 22);
  for (const s of [-1, 1]) {
    for (const front of [false, true]) {
      const x = s * (front ? 0.37 : 0.351),
        z = front ? 0.576 : -0.576;
      const knee = front ? 0.467 : -0.436;
      m.part(front ? 12 : 11);
      m.ell(
        coat,
        x,
        0.578,
        knee,
        front ? 0.225 : 0.287,
        front ? 0.344 : 0.37,
        0.3,
        front ? -0.24 : 0.29,
        0,
        0,
        18,
      );
      m.ell(coat, x, 0.336, z, 0.208, 0.319, 0.207, front ? -0.34 : 0.38, 0, 0, 18);
      m.ell(red, x, 0.158, z, 0.212, 0.154, 0.202);
      m.ell(coal, x, 0.104, z + 0.046, 0.225, 0.103, 0.249);
      for (const toe of [-1, 0, 1]) {
        m.ell(
          paw,
          x + 0.136 * toe,
          0.116,
          z + (toe === 0 ? 0.208 : 0.174),
          0.098,
          toe === 0 ? 0.116 : 0.107,
          0.136,
          -0.22,
          0,
          -toe * 0.14,
          16,
        );
      }
      const h = front ? 0.343 : 0.64,
        offset = x + s * (front ? 0.201 : 0.254),
        r = front ? 0.126 : 0.155;
      const patch = front ? z - 0.04 : knee - 0.015,
        lean = front ? -1 : 1;
      m.ell(cream, offset, h + 0.104, patch + lean * 0.041, 0.054, 0.112, 0.069, 0.55 * lean);
      m.rod(
        cream,
        [offset, h + 0.125, patch + lean * 0.06],
        [offset - s * 0.017, h + 0.236, patch + lean * 0.151],
        0.049,
        0.001,
      );
      if (!front)
        m.rod(cream, [offset, h + 0.078, patch + 0.004], [offset, h + 0.19, patch - 0.016], 0.043, 0.002);
      curl(offset, h, patch, r, s * 1.78, s);
    }
  }

  m.part(1);
  m.ell('#eed0a1', 0, 0.851, 0.559, 0.53, 0.32, 0.44);
  for (const s of [-1, 1]) {
    curl(s * 0.38, 0.848, 0.198, 0.185, s * 2.46, s, true);
    curl(s * 0.475, 0.827, 0.361, 0.182, s * 1.64, -s, true);
    curl(s * 0.298, 1.109, 0.128, 0.218, s * 2.68, s);
    curl(s * 0.522, 1.179, 0.345, 0.219, s * 1.91, -s);
    curl(s * 0.542, 1.116, 0.669, 0.201, s * 1.29, s);
    curl(s * 0.448, 0.953, 0.826, 0.181, s * 0.962, -s);
    curl(s * 0.245, 0.813, 0.938, 0.182, s * 0.54, s);
  }
  curl(0, 1.154, 0.092, 0.208, Math.PI);
  curl(0, 0.693, 0.957, 0.142, 0.04);
  curl(-0.036, 0.818, 1.003, 0.145, -0.08, -1);

  // Round cheeks, folded ears and the three distinct white forehead locks.
  m.ell(coat, 0, 1.351, 0.578, 0.566, 0.544, 0.495, 0, 0, 0, 30);
  for (const s of [-1, 1]) {
    m.ell(coat, s * 0.201, 1.182, 0.779, 0.299, 0.252, 0.261, 0, 0, 0, 18);
    m.part(2);
    sweep(
      '#84251c',
      [0, 0, 1],
      [
        [s * 0.34, 1.678, 0.474, 0, 0],
        [s * 0.449, 1.716, 0.502, 0.087, 0.121],
        [s * 0.515, 1.585, 0.474, 0.105, 0.173],
        [s * 0.617, 1.454, 0.349, 0.113, 0.156],
        [s * 0.719, 1.413, 0.251, 0.001, 0.001],
      ],
    );
    sweep(
      '#de4023',
      [0, 0, 1],
      [
        [s * 0.302, 1.701, 0.452, 0.001, 0.001],
        [s * 0.376, 1.794, 0.484, 0.104, 0.141],
        [s * 0.464, 1.819, 0.473, 0.123, 0.169],
        [s * 0.535, 1.758, 0.419, 0.128, 0.19],
        [s * 0.61, 1.634, 0.319, 0.148, 0.22],
        [s * 0.698, 1.526, 0.231, 0.153, 0.218],
        [s * 0.744, 1.467, 0.197, 0.124, 0.179],
        [s * 0.785, 1.426, 0.183, 0.001, 0.001],
      ],
      18,
      4,
    );
    m.part(1);

    curl(s * 0.266, 1.578, 0.988, 0.109, s * 0.448, s);
    m.ell(cream, s * 0.161, 1.63, 1.016, 0.085, 0.084, 0.068, 0, 0, -s * 0.25);
    m.ell(ink, s * 0.251, 1.367, 1.014, 0.142, 0.173, 0.046, 0.021, s * 0.497, 0, 22);
    m.ell('#fffaed', s * 0.251, 1.353, 1.022, 0.137, 0.159, 0.046, 0.022, s * 0.497, 0, 22);
    m.ell('#a45815', s * 0.232, 1.345, 1.055, 0.106, 0.14, 0.042, 0, s * 0.452, 0, 22);
    m.ell('#e7971e', s * 0.231, 1.292, 1.065, 0.085, 0.079, 0.03, 0, s * 0.45);
    m.ell(ink, s * 0.224, 1.373, 1.078, 0.088, 0.112, 0.038, 0, s * 0.445, 0, 22);
    m.ell('#fffbef', s * 0.222 - 0.022, 1.426, 1.115 + s * 0.011, 0.026, 0.029, 0.019);
  }
  curl(0.047, 1.811, 0.846, 0.155, 0.09, -1);
  m.ell(ink, 0, 1.045, 1.044, 0.233, 0.119, 0.112);
  m.ell('#f47463', 0, 0.974, 1.153, 0.105, 0.106, 0.067, -0.32, 0, 0, 18);
  for (const s of [-1, 1]) {
    m.ell('#ffebc7', s * 0.178, 1.036, 1.137, 0.031, 0.061, 0.034, 0, 0, -s * 0.39);
    m.ell('#da4326', s * 0.104, 1.143, 1.099, 0.155, 0.105, 0.135, 0, 0, 0, 18);
  }
  m.ell(ink, 0, 1.212, 1.222, 0.107, 0.068, 0.072, 0, 0, 0, 18);
  m.ell('#9b7571', -0.031, 1.244, 1.28, 0.036, 0.011, 0.012);

  m.part(3);
  // The red tail arcs back up into one large cloud, visible from behind.
  sweep(
    red,
    [1, 0, 0],
    [
      [0, 0.741, -0.506, 0, 0],
      [0, 0.78, -0.694, 0.15, 0.162],
      [0, 0.784, -0.853, 0.175, 0.178],
      [0, 0.852, -1.007, 0.19, 0.202],
      [0, 1.019, -1.107, 0.184, 0.193],
      [0, 1.21, -1.08, 0.133, 0.147],
      [0, 1.295, -1.033, 0, 0],
    ],
    18,
  );
  m.ell(cream, 0, 1.228, -1.06, 0.28, 0.25, 0.245, 0, 0, 0, 18);
  for (const s of [-1, 1]) {
    curl(s * 0.155, 1.228, -1.034, 0.224, s * 1.65, s);
  }
  curl(0, 1.224, -1.189, 0.275, Math.PI, -1);

  m.part(4);
  const flame: Knot[] = [
    [0, 1.325, -1.056, 0.006, 0.006],
    [0, 1.428, -1.065, 0.211, 0.185],
    [0, 1.566, -1.071, 0.253, 0.234],
    [-0.026, 1.733, -1.071, 0.184, 0.172],
    [-0.076, 1.865, -1.046, 0.112, 0.118],
    [-0.048, 1.983, -1.014, 0.052, 0.058],
    [0.041, 2.066, -1.001, 0.001, 0.001],
  ];
  sweep('#f85a12', [0, 0, 1], flame, 18);
  for (const s of [-1, 1]) {
    sweep(
      '#fd7419',
      [0, 0, 1],
      [
        [s * 0.139, 1.408, -1.061, 0, 0],
        [s * 0.173, 1.554, -1.056, 0.114, 0.123],
        [s * 0.22, 1.675, -1.053, 0.071, 0.081],
        [s * 0.209, 1.794, -1.062, 0, 0],
      ],
    );
  }
  for (const side of [-1, 1]) {
    sweep(
      '#ffad1d',
      [0, 0, 1],
      flame.map(([x, y, z, r, d]) => [
        x * 0.74,
        1.395 + (y - 1.395) * 0.8,
        z + side * 0.105,
        r * 0.784,
        d * 0.747,
      ]),
      16,
    );
    sweep(
      '#ffe76a',
      [0, 0, 1],
      flame.map(([x, y, z, r, d]) => [
        x * 0.49,
        1.395 + (y - 1.395) * 0.59,
        z + side * 0.196,
        r * 0.54,
        d * 0.46,
      ]),
      16,
    );
  }
  return m;
}
