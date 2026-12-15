import { model, type Model, type Vec, unit } from './geometry';
import { heroHead, skin } from './heroHead';
import { shape, turnFrom, surface } from './heroShape';

const coat = '#557681',
  seam = '#3d5a68',
  fleece = '#fff1dc',
  leather = '#67483e',
  gold = '#e6a547';
const { sin, cos, PI } = Math;

function boot(m: Model, s: number, heel: Vec) {
  const start = m.vertices.length;
  shape(m, '#f7ddba', [
    [0, 0.002, 0.082, 0.148, 0.235],
    [0, 0.012, 0.084, 0.161, 0.258],
    [0, 0.063, 0.084, 0.168, 0.266],
    [0, 0.079, 0.082, 0.166, 0.258],
    [0, 0.082, 0.082, 0.01, 0.01],
  ]);
  shape(m, '#64473d', [
    [0, 0.067, 0.081, 0.163, 0.257],
    [0, 0.093, 0.081, 0.165, 0.256],
    [0, 0.159, 0.065, 0.157, 0.226],
    [0, 0.2, 0.031, 0.142, 0.18],
    [0, 0.266, 0.003, 0.128, 0.137],
    [0, 0.411, 0, 0.129, 0.13],
  ]);
  shape(m, '#ffe7c9', [
    [0, 0.065, 0.218, 0.146, 0.133],
    [0, 0.098, 0.22, 0.144, 0.132],
    [0, 0.15, 0.221, 0.12, 0.113],
    [0, 0.183, 0.215, 0.075, 0.072],
    [0, 0.195, 0.215, 0.002],
  ]);
  shape(m, '#79584c', [
    [0, 0.272, 0, 0.127, 0.127],
    [0, 0.285, 0, 0.154, 0.16],
    [0, 0.313, 0, 0.16, 0.165],
    [0, 0.383, 0, 0.157, 0.166],
    [0, 0.429, 0, 0.173, 0.176],
    [0, 0.451, 0, 0.163, 0.17],
    [0, 0.452, 0, 0.142, 0.148],
    [0, 0.425, 0, 0.105, 0.114],
  ]);
  turnFrom(m, start, s * 0.205 - 0.16, heel);
}

function legs(m: Model) {
  m.ell('#d8b590', 0, 0.951, 0, 0.321, 0.169, 0.23);
  for (const s of [-1, 1]) {
    const x = s * 0.268,
      z = -s * 0.147;
    boot(m, s, [x, 0, z]);
    const knee = s * 0.217;
    shape(m, skin, [
      [x, 0.324, z, 0.081],
      [x, 0.45, z, 0.086],
      [s * 0.246, 0.527, z + 0.017, 0.095],
      [knee, 0.637, z + 0.051, 0.1],
      [knee, 0.718, z + 0.049, 0.102],
      [s * 0.187, 0.841, z + 0.012, 0.11],
    ]);
    shape(m, '#dfbd98', [
      [knee, 0.712, z + 0.034, 0.148, 0.149],
      [s * 0.192, 0.788, z + 0.014, 0.162, 0.17],
      [s * 0.163, 0.913, z * 0.44, 0.176, 0.194],
      [s * 0.146, 1.02, 0, 0.167, 0.181],
    ]);
    shape(m, '#f1d1af', [
      [knee, 0.68, z + 0.038, 0.095, 0.102],
      [knee, 0.681, z + 0.038, 0.162, 0.165],
      [knee, 0.696, z + 0.038, 0.169, 0.171],
      [s * 0.201, 0.765, z + 0.023, 0.164, 0.177],
      [s * 0.2, 0.777, z + 0.023, 0.154, 0.169],
    ]);
  }
}

function sleeve(m: Model, s: number) {
  // A relaxed bend, with the leading hand free to signal the companion.
  const near = s < 0;
  const wrist: Vec = near ? [-0.523, 1.094, 0.23] : [0.552, 1.052, -0.01];
  const [x, y, z] = wrist;
  const dir: Vec = near ? [-0.21, -0.81, 0.55] : [0.32, -0.947, 0.04];
  const at = (d: number): Vec => [x + d * dir[0], y + d * dir[1], z + d * dir[2]];
  if (near) m.part(9);
  shape(
    m,
    coat,
    [
      [...at(0.036), 0.103],
      [...at(-0.085), 0.14],
      [...at(-0.19), 0.136],
      [s * 0.406, 1.373, near ? 0.075 : -0.026, 0.136],
      [s * 0.341, 1.488, 0.019, 0.14],
      [s * 0.27, 1.567, 0.021, 0.124],
      [s * 0.225, 1.605, 0.018, 0.072],
    ],
    true,
  );
  shape(
    m,
    seam,
    [
      [...at(0.048), 0.087],
      [...at(0.042), 0.112],
      [...at(-0.044), 0.117],
    ],
    true,
  );
  shape(
    m,
    fleece,
    [
      [...at(0.009), 0.113],
      [...at(0.005), 0.147],
      [...at(-0.012), 0.166],
      [...at(-0.123), 0.163],
      [...at(-0.149), 0.153],
      [...at(-0.158), 0.13],
    ],
    true,
  );
  const hand = at(0.111);
  m.ell(skin, ...hand, 0.077, 0.101, 0.082, near ? -0.67 : -0.115, 0, s * 0.31, 18);
  for (let j = 0; j < 4; j++) {
    const d = (j - 1.5) * 0.037;
    const p = at(0.189 - 0.013 * Math.abs(j - 1));
    m.ell(
      skin,
      p[0] - s * 0.014,
      p[1] + d * dir[2],
      p[2] - d * dir[1],
      0.029,
      0.066 - 0.006 * Math.abs(j - 1),
      0.025,
      near ? -0.84 : -0.23,
      0,
      -s * 0.19,
      10,
    );
  }
  m.ell(
    '#ffb582',
    hand[0] - s * 0.059,
    hand[1] + 0.015,
    hand[2] + 0.051,
    0.035,
    0.066,
    0.038,
    -0.56,
    0,
    s * 0.23,
  );
  if (near) m.part(0);
}

function coatAndHood(m: Model) {
  shape(m, fleece, [
    [0, 0.852, 0.003, 0.016],
    [0, 0.857, 0.003, 0.376, 0.267],
    [0, 0.872, 0.003, 0.392, 0.278],
    [0, 0.96, 0.008, 0.373, 0.267],
    [0, 1.385, 0.032, 0.279, 0.229],
    [0, 1.582, 0.043, 0.199, 0.177],
  ]);
  // A front opening widening towards the hem. The shirt remains visible between the lapels.
  const jacket = [
    [0.931, 0.417, 0.301],
    [0.95, 0.421, 0.304],
    [0.996, 0.404, 0.291],
    [1.168, 0.347, 0.258],
    [1.394, 0.304, 0.24],
    [1.514, 0.316, 0.239],
    [1.59, 0.264, 0.21],
    [1.626, 0.162, 0.157],
  ] as const;
  const panels = jacket.map(([y, rx, rz]) => {
    const start = 0.155 + Math.max(0, 1.515 - y) * 0.55;
    return Array.from({ length: 49 }, (_, j) => {
      const a = start + ((2 * PI - 2 * start) * j) / 48;
      return [rx * sin(a), y, rz * cos(a) + (y - 0.94) * 0.064] as Vec;
    });
  });
  // Continue each edge under the shirt to close the fabric without covering its opening.
  const rows = panels.map((row) => [...row, [0, row[0]![1], 0.123] as Vec]);
  surface(m, coat, rows);
  surface(
    m,
    seam,
    rows.slice(0, 2).map((row) => row.map(([x, y, z]) => [x * 1.006, y, z * 1.006] as Vec)),
  );
  for (const edge of [0, 48]) {
    for (let i = 1; i < panels.length; i++)
      m.rod(seam, panels[i - 1]![edge]!, panels[i]![edge]!, 0.008, 0.008, 8);
  }
  shape(m, skin, [
    [0, 1.54, 0.043, 0.15],
    [0, 1.638, 0.053, 0.115],
    [0, 1.797, 0.071, 0.119],
    [0, 1.864, 0.076, 0.157],
  ]);
  // Rolled hood with a shallow V at the throat and a soft fold at the back.
  const hood = [
    [0.166, 1.572],
    [0.266, 1.538],
    [0.349, 1.554],
    [0.372, 1.606],
    [0.347, 1.672],
    [0.243, 1.726],
    [0.171, 1.702],
    [0.149, 1.63],
  ] as const;
  surface(
    m,
    fleece,
    hood.map(([r, y]) =>
      Array.from({ length: 48 }, (_, j) => {
        const a = (2 * PI * j) / 48,
          front = Math.max(0, cos(a));
        return [r * sin(a), y - 0.117 * front ** 6 + 0.027 * sin(a) ** 2, 0.017 + r * 0.938 * cos(a)] as Vec;
      }),
    ),
  );
}

function satchel(m: Model) {
  const strap: Vec[] = [
    [0.378, 1.027, 0.094],
    [0.267, 1.163, 0.217],
    [0.135, 1.317, 0.271],
    [-0.058, 1.444, 0.295],
    [-0.232, 1.551, 0.174],
    [-0.231, 1.583, -0.109],
    [-0.178, 1.481, -0.182],
    [-0.059, 1.359, -0.234],
    [0.064, 1.236, -0.251],
    [0.183, 1.138, -0.238],
    [0.326, 1.031, -0.185],
  ];
  // Flat shoulder strap with bevelled edges and a brass keeper.
  const bevel = [
    [-0.048, 0],
    [-0.044, 0.014],
    [0.044, 0.014],
    [0.048, 0],
    [0.044, -0.014],
    [-0.044, -0.014],
  ] as const;
  const strip = strap.map(([x, y, z], i) => {
    const front = i < 5 ? 1 : -1;
    // Both runs cross the chest diagonally. Keep the strap width across the
    // diagonal and reverse only its depth as it passes over the shoulder.
    return bevel.map(([s, t]) => [x + s * 0.713, y + s * 0.695, z + front * (t - s * x * 1.7)] as Vec);
  });
  surface(m, leather, strip);
  m.ell('#ac7644', 0.273, 1.072, -0.222, 0.022, 0.062, 0.024, 0, 0, -0.77);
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
      m.vertices[i] = p[0] + 0.345;
      m.vertices[i + 1] = p[1] + 0.989;
      m.vertices[i + 2] = p[2] - 0.218;
      m.vertices[i + 3] = n[0];
      m.vertices[i + 4] = n[1];
      m.vertices[i + 5] = n[2];
    }
  }
  pouch(0.021, -0.004, 0, 0.095, 0.183, 0.203, '#543933');
  pouch(-0.026, -0.007, 0, 0.102, 0.166, 0.19, '#785044');
  pouch(-0.084, 0.075, 0, 0.068, 0.103, 0.195, '#553428');
  pouch(-0.094, 0.088, 0, 0.065, 0.097, 0.193, '#875c49');
  pouch(-0.146, 0.021, 0, 0.022, 0.069, 0.038, leather);
  m.ell(gold, 0.523, 1.001, -0.27, 0.028, 0.043, 0.045);
  m.ell('#fff5ab', 0.549, 1.018, -0.26, 0.009, 0.01, 0.012);
  m.ell('#754627', 0, 1.501, 0.361, 0.103, 0.103, 0.043);
  m.ell(gold, 0, 1.503, 0.379, 0.095, 0.095, 0.045);
  m.ell('#2e5371', 0, 1.503, 0.403, 0.066, 0.066, 0.042);
  m.ell('#498aca', 0, 1.512, 0.418, 0.055, 0.052, 0.032);
  m.ell('#f3fbff', -0.014, 1.53, 0.448, 0.013, 0.012, 0.004);
}

// Face the opponent, with the feet planted at a three-quarter angle.
export function hero() {
  const m = model();
  legs(m);
  coatAndHood(m);
  satchel(m);
  sleeve(m, 1);
  sleeve(m, -1);
  turnFrom(m, 0, 0.68);
  const headStart = m.vertices.length;
  heroHead(m);
  turnFrom(m, headStart, 0, [0.03, 0, 0]);
  return m;
}
