import { cross, model, sub, unit, type Vec } from './geometry';

// Local +Z faces the opponent. The strap runs from the right shoulder to the left hip.
export function hero() {
  const m = model();
  const skin = '#ffbe8c',
    hair = '#393137',
    chestnut = '#554549',
    lock = '#473a3f',
    ink = '#34212a';
  const coat = '#35636b',
    seam = '#244957',
    fleece = '#ffedd1',
    leather = '#674638',
    sole = '#ecd1a5',
    gold = '#e6a547';
  const { sin, cos, PI } = Math;

  // A softly squared leather pouch, with a separate raised lid and fastening tab.
  // As the leather wraps onto the hip, +Z points across the front of the pouch.
  function pouch(x: number, y: number, z: number, rx: number, ry: number, rz: number, color: string) {
    const first = m.vertices.length;
    m.ell(color, 0, 0, 0, 1, 1, 1, 0, 0, 0, 24);
    const curve = (v: number, p: number) => Math.sign(v) * Math.abs(v) ** p;
    const orient = (a: number, b: number, c: number): Vec => [
      -0.958 * a + 0.287 * c,
      b,
      0.287 * a + 0.958 * c,
    ];
    for (let i = first; i < m.vertices.length; i += 9) {
      const a = m.vertices[i]!,
        b = m.vertices[i + 1]!,
        c = m.vertices[i + 2]!;
      const p = orient(x + rx * curve(a, 0.49), y + ry * curve(b, 0.49), z + rz * curve(c, 0.49));
      const n = unit(orient(curve(a, 1.51) / rx, curve(b, 1.51) / ry, curve(c, 1.51) / rz));
      m.vertices[i] = p[0] + 0.389;
      m.vertices[i + 1] = p[1] + 0.868;
      m.vertices[i + 2] = p[2] - 0.237;
      m.vertices[i + 3] = n[0];
      m.vertices[i + 4] = n[1];
      m.vertices[i + 5] = n[2];
    }
  }

  for (const s of [-1, 1]) {
    const heel: Vec = [s * 0.276, 0.18, -s * 0.218];
    const knee: Vec = [s * 0.228, 0.565, 0.073 - s * 0.171];
    const hip: Vec = [s * 0.145, 0.894, -0.036 - s * 0.052];
    const toeZ = heel[2] + 0.084,
      x = heel[0] + s * 0.025;
    m.ell(sole, x, 0.071, toeZ, 0.186, 0.071, 0.299, 0, s * 0.23, 0, 22);
    m.ell('#573e36', x, 0.173, toeZ, 0.181, 0.138, 0.284, 0, s * 0.23, 0, 20);
    m.ell('#ffe6bf', x + s * 0.045, 0.147, toeZ + 0.191, 0.153, 0.105, 0.127, 0, s * 0.23, 0, 20);
    m.rod('#62443a', heel, [heel[0], 0.356, heel[2] + 0.046], 0.151, 0.147, 16);
    m.rod(skin, [heel[0], 0.357, heel[2] + 0.05], knee, 0.111, 0.133, 16);
    m.ell('#735143', heel[0], 0.337, heel[2] + 0.035, 0.183, 0.103, 0.186, -0.1, 0, 0, 20);
    m.ell('#664338', heel[0], 0.387, heel[2] + 0.042, 0.175, 0.056, 0.176, -0.1, 0, 0, 20);
    m.ell(skin, ...knee, 0.135, 0.134, 0.137);
    m.rod('#d4ad80', hip, knee, 0.178, 0.155, 16);
    m.rod('#ebc79c', [s * 0.205, 0.669, knee[2] - 0.047], [knee[0], 0.58, knee[2] - 0.017], 0.173, 0.175, 16);
  }
  m.ell('#d4ad80', 0, 0.84, -0.028, 0.332, 0.207, 0.247);
  // Hem and lining hang well below the satchel strap, visible from the rear.
  m.rod('#fbe5c6', [0, 0.798, -0.07], [0, 0.98, -0.022], 0.39, 0.365, 26);
  m.rod(seam, [0, 0.875, -0.055], [0, 0.941, -0.042], 0.409, 0.406, 28);
  m.rod(coat, [0, 0.893, -0.052], [0, 1.347, 0.062], 0.412, 0.292, 32);
  m.ell(coat, 0, 1.301, 0.064, 0.348, 0.207, 0.297, 0.19);
  m.rod('#e7cfa9', [0, 0.831, 0.327], [0, 1.302, 0.352], 0.068, 0.047);
  m.rod(fleece, [0, 0.838, 0.342], [0, 1.298, 0.36], 0.057, 0.04);
  for (const s of [-1, 1]) {
    const shoulder: Vec = [s * 0.268, 1.332, 0.068 - s * 0.054];
    const elbow: Vec = s < 0 ? [-0.469, 1.178, 0.411] : [0.477, 1.02, -0.178];
    const wrist: Vec = s < 0 ? [-0.445, 1.375, 0.69] : [0.507, 0.963, 0.169];
    const hand: Vec = s < 0 ? [-0.435, 1.409, 0.781] : [0.503, 0.967, 0.26];
    m.ell(coat, ...shoulder, 0.179, 0.167, 0.162);
    m.rod(coat, shoulder, elbow, 0.166, 0.145);
    m.ell(coat, ...elbow, 0.146, 0.15, 0.15);
    m.rod(coat, elbow, [wrist[0], wrist[1], wrist[2] - 0.035], 0.147, 0.153);
    m.rod(
      fleece,
      wrist,
      [(wrist[0] + elbow[0]) / 2, (wrist[1] + elbow[1]) / 2, (wrist[2] + elbow[2]) / 2],
      0.192,
      0.179,
      16,
    );
    m.ell(seam, ...wrist, 0.136, 0.136, 0.078);
    m.ell(skin, ...hand, 0.125, 0.118, 0.123);
    for (let k = -1; k < 2; k++)
      m.ell(skin, hand[0] + k * 0.059, hand[1] - 0.02, hand[2] + 0.079, 0.048, 0.072, 0.053);
    m.ell(
      '#f9ad71',
      hand[0] - s * 0.087,
      hand[1] + 0.046,
      hand[2] + 0.041,
      0.064,
      0.061,
      0.086,
      0,
      -s * 0.54,
    );
  }
  // Strap sits just above both surfaces of the coat, not buried in its folds.
  const strap: Vec[] = [
    [0.393, 0.93, 0.005],
    [0.307, 1.043, 0.222],
    [0.137, 1.192, 0.338],
    [-0.021, 1.323, 0.369],
    [-0.243, 1.439, 0.137],
    [-0.232, 1.384, -0.173],
    [-0.09, 1.249, -0.325],
    [0.101, 1.11, -0.396],
    [0.306, 0.961, -0.343],
  ];
  for (let i = 1; i < strap.length; i++) {
    m.rod(leather, strap[i - 1]!, strap[i]!, 0.051, 0.051, 12);
    m.ell(leather, ...strap[i]!, 0.05, 0.05, 0.05);
  }
  pouch(0.027, -0.006, 0, 0.112, 0.19, 0.238, '#55362c');
  pouch(-0.038, -0.006, 0, 0.098, 0.174, 0.224, '#78503c');
  pouch(-0.096, 0.081, 0, 0.068, 0.105, 0.221, '#503126');
  pouch(-0.103, 0.095, 0, 0.069, 0.098, 0.217, '#8f6145');
  pouch(-0.156, 0.031, 0, 0.029, 0.119, 0.047, '#6f412f');
  m.ell('#4c2b23', 0.568, 0.867, -0.291, 0.035, 0.058, 0.055, 0, 0, 0, 16);
  m.ell(gold, 0.58, 0.869, -0.295, 0.031, 0.047, 0.048, 0, 0, 0, 16);
  m.ell('#fff3ad', 0.607, 0.884, -0.285, 0.008, 0.014, 0.013);
  m.ell('#dec09c', 0, 1.35, -0.235, 0.384, 0.21, 0.26, -0.295, 0, 0, 24);
  m.ell(fleece, 0, 1.423, -0.135, 0.44, 0.162, 0.356, -0.148, 0, 0, 26);
  for (const s of [-1, 1])
    m.ell(fleece, s * 0.19, 1.406, 0.202, 0.166, 0.137, 0.273, 0.29, -s * 0.63, -s * 0.34, 20);
  m.ell('#744828', 0, 1.323, 0.38, 0.108, 0.111, 0.053);
  m.ell(gold, 0, 1.326, 0.411, 0.099, 0.1, 0.046);
  m.ell('#27466a', 0, 1.326, 0.437, 0.072, 0.073, 0.04);
  m.ell('#4e94ce', 0, 1.332, 0.449, 0.055, 0.061, 0.037);
  m.ell('#e7faff', -0.014, 1.356, 0.483, 0.016, 0.014, 0.006);

  // Turn the shoulders into the battle stance while keeping the gaze on the opponent.
  const turn = 0.42;
  for (let i = 0; i < m.vertices.length; i += 9) {
    for (const k of [i, i + 3]) {
      const x = m.vertices[k]!,
        z = m.vertices[k + 2]!;
      m.vertices[k] = x * cos(turn) + z * sin(turn);
      m.vertices[k + 2] = z * cos(turn) - x * sin(turn);
    }
  }

  // An oval jaw, warm cheek planes and the dark upper rims of his eyes.
  m.ell(skin, 0, 1.916, 0.181, 0.515, 0.492, 0.468, 0, 0, 0, 32);
  m.ell(skin, 0, 1.75, 0.261, 0.436, 0.309, 0.395, 0, 0, 0, 30);
  for (const s of [-1, 1]) {
    m.ell(skin, s * 0.478, 1.786, 0.209, 0.107, 0.127, 0.097);
    m.ell('#d98359', s * 0.529, 1.792, 0.26, 0.046, 0.074, 0.052);
    m.ell(ink, s * 0.205, 1.862, 0.609, 0.116, 0.143, 0.045, 0.105, s * 0.403, -s * 0.11, 22);
    m.ell('#fff8e8', s * 0.205, 1.85, 0.614, 0.112, 0.136, 0.047, 0.105, s * 0.403, -s * 0.11, 22);
    m.ell('#954622', s * 0.196, 1.842, 0.642, 0.078, 0.113, 0.026, 0.06, s * 0.4, 0, 22);
    m.ell('#341a23', s * 0.196, 1.855, 0.654, 0.059, 0.092, 0.019, 0.06, s * 0.4, 0, 20);
    m.ell('#fffef5', s * 0.196 - 0.022, 1.906, 0.672, 0.023, 0.027, 0.014);
    m.ell('#f8ba72', s * 0.196 + 0.013, 1.789, 0.668, 0.013, 0.015, 0.009);
    m.ell('#fbaa78', s * 0.315, 1.715, 0.524, 0.065, 0.034, 0.018, 0.2, s * 0.72);
    m.ell(lock, s * 0.19, 2.034, 0.591, 0.123, 0.019, 0.036, 0, s * 0.434, s * 0.152);
    m.rod('#9a3d39', [0, 1.615, 0.624], [s * 0.076, 1.635, 0.621], 0.013, 0.008);
  }
  m.ell('#f3a269', 0, 1.717, 0.648, 0.043, 0.032, 0.033);

  // The sheets show continuous broad locks tapering into upturned points.
  // Sweep elliptical rings down a cubic spine. The width guide lies across
  // each lock, keeping its fast taper from twisting at the curled ends.
  function tuft(c: string, a: Vec, b: Vec, d: Vec, e: Vec, guide: Vec, radius: number, depth = 0.62) {
    const segments = 13,
      sides = 12;
    const ring: Vec[][] = [];
    const point = (t: number): Vec => {
      const u = 1 - t;
      return a.map(
        (v, k) => v * u * u * u + 3 * u * u * t * b[k]! + 3 * u * t * t * d[k]! + t * t * t * e[k]!,
      ) as Vec;
    };
    for (let i = 0; i <= segments; i++) {
      const t = i / segments,
        center = point(t),
        tangent = unit(sub(point(t + 0.001), point(t - 0.001)));
      const minor = unit(cross(guide, tangent)),
        major = cross(tangent, minor);
      const width = radius * (0.038 + 0.962 * Math.sin((0.114 + 0.886 * t) * PI) ** 0.73);
      const row: Vec[] = [];
      for (let j = 0; j < sides; j++) {
        const s = (2 * PI * j) / sides;
        row.push(center.map((v, k) => v + width * (major[k]! * cos(s) + depth * minor[k]! * sin(s))) as Vec);
      }
      ring.push(row);
    }
    const start = m.vertices.length / 9,
      color = parseInt(c.slice(1), 16);
    for (let i = 0; i <= segments; i++) {
      const row = ring[i]!;
      for (let j = 0; j < sides; j++) {
        const next = (j + 1) % sides;
        const along = sub(ring[Math.min(segments, i + 1)]![j]!, ring[Math.max(0, i - 1)]![j]!);
        const across = sub(row[next]!, row[(j + sides - 1) % sides]!);
        const normal = unit(cross(along, across));
        m.vertices.push(
          ...row[j]!,
          ...normal,
          (color >> 16) / 255,
          ((color >> 8) & 255) / 255,
          (color & 255) / 255,
        );
        if (i) {
          const v = start + i * sides + j,
            w = start + i * sides + next;
          m.indices.push(v - sides, v, w, w, w - sides, v - sides);
        }
      }
    }
    m.ell(c, ...e, 0.009, 0.009, 0.009, 0, 0, 0, 6);
  }
  const across: Vec = [1, 0, 0],
    side: Vec = [0, 0, 1];
  m.ell(hair, 0, 2.035, 0.05, 0.49, 0.458, 0.476, 0, 0, 0, 32);
  m.ell(lock, 0, 2.26, 0.144, 0.499, 0.253, 0.43, 0, 0, 0, 26);
  const crown: Vec = [-0.036, 2.502, 0.133];
  // Short, dark underlayer below the ear and three staggered rows at the nape.
  for (const s of [-1, 1]) {
    tuft(
      hair,
      [s * 0.305, 2.157, -0.118],
      [s * 0.421, 1.94, -0.189],
      [s * 0.415, 1.637, -0.149],
      [s * 0.445, 1.595, -0.076],
      side,
      0.156,
    );
    tuft(
      '#3d3539',
      [s * 0.177, 2.22, -0.29],
      [s * 0.32, 1.981, -0.527],
      [s * 0.287, 1.692, -0.357],
      [s * 0.321, 1.523, -0.225],
      across,
      0.184,
    );
    tuft(
      lock,
      [s * 0.192, 2.354, -0.232],
      [s * 0.41, 2.136, -0.485],
      [s * 0.43, 1.823, -0.411],
      [s * 0.464, 1.677, -0.203],
      [1, 0, 1 * s],
      0.177,
    );
    tuft(
      chestnut,
      crown,
      [s * 0.312, 2.533, -0.091],
      [s * 0.558, 1.985, -0.516],
      [s * 0.324, 1.747, -0.499],
      [1, 0, s],
      0.186,
    );
    // A glancing side view should still show the distinct backward flicks.
    tuft(
      hair,
      [s * 0.211, 2.354, 0.165],
      [s * 0.495, 2.264, 0.127],
      [s * 0.586, 1.849, -0.187],
      [s * 0.452, 1.731, -0.346],
      side,
      0.188,
    );
    tuft(
      lock,
      [s * 0.157, 2.409, 0.093],
      [s * 0.541, 2.449, 0.028],
      [s * 0.567, 1.933, -0.359],
      [s * 0.636, 1.835, -0.545],
      [s * 0.15, 1, 1],
      0.165,
    );
    tuft(
      '#514247',
      crown,
      [s * 0.509, 2.548, 0.085],
      [s * 0.558, 1.984, -0.414],
      [s * 0.737, 2.18, -0.571],
      [0, 1, -1],
      0.152,
    );
    tuft(
      chestnut,
      [s * 0.067, 2.468, 0.246],
      [s * 0.411, 2.49, 0.321],
      [s * 0.577, 2.087, 0.035],
      [s * 0.629, 2.103, -0.247],
      [0, 1, -1],
      0.156,
    );
    // Temple lock frames the ear without covering the cheek.
    tuft(
      hair,
      [s * 0.193, 2.365, 0.323],
      [s * 0.492, 2.229, 0.349],
      [s * 0.423, 1.912, 0.411],
      [s * 0.431, 1.727, 0.41],
      [1, 0, -s],
      0.115,
    );
    tuft(
      lock,
      crown,
      [s * 0.339, 2.545, 0.327],
      [s * 0.481, 2.191, 0.497],
      [s * 0.547, 1.985, 0.384],
      [1, 0, -s],
      0.155,
    );
  }
  tuft(
    hair,
    [0, 2.156, -0.344],
    [0.008, 1.975, -0.553],
    [0, 1.652, -0.447],
    [0.014, 1.512, -0.257],
    across,
    0.213,
  );
  tuft(lock, crown, [0.036, 2.559, -0.276], [0.004, 2.162, -0.646], [0, 1.806, -0.497], across, 0.209);
  tuft(
    '#59484a',
    crown,
    [-0.287, 2.518, 0.472],
    [-0.426, 2.104, 0.588],
    [-0.49, 2.008, 0.464],
    [1, 0, 1],
    0.154,
  );
  tuft(
    chestnut,
    crown,
    [0.214, 2.515, 0.462],
    [0.25, 2.047, 0.649],
    [0.415, 1.988, 0.532],
    [1, 0, -1],
    0.184,
  );
  tuft(lock, crown, [-0.044, 2.503, 0.531], [0.011, 2.022, 0.72], [0.094, 1.933, 0.661], across, 0.145);
  tuft('#58474a', crown, [-0.042, 2.527, 0.379], [0.049, 2.302, 0.606], [0.153, 2.269, 0.589], across, 0.109);
  // Distinct hooked forelock, curving forwards in profile and sideways head-on.
  tuft(
    lock,
    [-0.033, 2.474, 0.123],
    [-0.041, 2.807, 0.041],
    [0.187, 2.867, 0.399],
    [0.327, 2.714, 0.551],
    [1, 0, -0.48],
    0.097,
    0.74,
  );
  return m;
}
