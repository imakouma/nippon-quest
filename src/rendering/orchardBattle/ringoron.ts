import { cross, model, sub, unit, type Vec } from './geometry';

const { sin, cos, PI, abs, exp, sqrt } = Math;

// Ringoron's brush marks lie on the same curved surface as the fruit.
// Width and height are measured from the front view of the four-view sheet.
const radius = (y: number) => (1 - Math.min(1, abs((y - 0.86) / 0.767)) ** 2.28) ** (1 / 2.28);
const front = (x: number, y: number) => 0.827 * sqrt(radius(y) ** 2 - (x / 0.93) ** 2);

export function ringoron() {
  const m = model();

  // Sample a closed ring at each height. Neighbouring tangents give continuous
  // normals even at the recessed crown and where the feet meet the body.
  function surface(
    rows: number,
    sides: number,
    point: (a: number, t: number) => Vec,
    paint: (a: number, t: number, p: Vec) => Vec,
  ) {
    const start = m.vertices.length / 9;
    for (let i = 0; i <= rows; i++) {
      const t = i / rows;
      for (let j = 0; j < sides; j++) {
        const a = (2 * PI * j) / sides,
          p = point(a, t);
        const u = Math.min(0.9999, Math.max(0.0001, t));
        const around = sub(point(a + 0.001, u), point(a - 0.001, u));
        const along = sub(point(a, u + 0.0001), point(a, u - 0.0001));
        const n = unit(cross(around, along));
        m.vertices.push(...p, ...n, ...paint(a, t, p));
        if (i) {
          const k = start + i * sides + j,
            l = start + i * sides + ((j + 1) % sides);
          m.indices.push(k - sides, l - sides, k, k, l - sides, l);
        }
      }
    }
  }
  surface(
    66,
    96,
    (a, t) => {
      const y = 0.86 - 0.767 * cos(t * PI),
        r = radius(y);
      const x = 0.93 * r * sin(a),
        z = 0.827 * r * cos(a);
      if (t > 0.5) {
        const hollow =
          0.221 * exp(-((r / 0.344) ** 2)) + 0.098 * exp(-((x / 0.219) ** 2)) * cos((t - 1) * PI) ** 4;
        return [x, y - hollow + 0.014 * sin(3 * a) * r * (1 - r) * 4, z];
      }
      // Two feet, sculpted into the underside rather than separate red spheres.
      const d = ((abs(x) - 0.437) / 0.235) ** 2 + (z / 0.255) ** 2;
      return [x, y + (0.001 + 0.068 * d - y) * exp(-0.58 * d ** 3), z];
    },
    (_a, _t, [x, y, z]) => {
      const well = y > 1.28 ? exp(-12 * (x * x + z * z)) : 0;
      const shade = 1 - 0.445 * well - 0.046 * exp(-5 * y);
      const gloss =
        0.285 *
        exp(-(((x + 0.49) / 0.118) ** 2 + ((y - 1.29 - 1.02 * (x + 0.49)) / 0.145) ** 2)) *
        Math.max(0, z) *
        2;
      return [0.904 * shade + 0.35 * gloss, 0.202 * shade + 0.75 * gloss, 0.161 * shade + 0.38 * gloss];
    },
  );

  // Short bent stalk, with a warm cut end and a single folded, two-tone leaf.
  const stem = (t: number): Vec => [-0.087 * t * t, 1.29 + 0.524 * t, 0];
  for (let i = 0; i < 9; i++)
    m.rod('#794527', stem(i / 9), stem((i + 1) / 9), 0.084 + i * 0.0027, 0.084 + (i + 1) * 0.0027, 20);
  m.ell('#aa734a', ...stem(1), 0.106, 0.015, 0.106, 0, 0, 0.31, 22);
  m.part(7);
  surface(
    26,
    32,
    (a, t) => {
      const w = sin(PI * t) ** 0.741;
      const edge = -sin(a) * w;
      return [
        0.002 + 0.645 * t - 0.081 * edge,
        1.535 + 0.36 * t + 0.173 * edge + 0.026 * w,
        0.107 * w * cos(a) - 0.033 * edge + 0.023 * w * abs(cos(a)),
      ];
    },
    (a) => (sin(a) > 0 ? [0.66, 0.793, 0.182] : [0.369, 0.607, 0.102]),
  );

  // Stamp rounded rectangles and cheek ovals onto the peel, following its
  // curvature so the eye farthest from the camera cannot float off the face.
  function mark(color: string, x: number, y: number, w: number, h: number, power: number, lift: number) {
    const offset = m.vertices.length;
    m.ell(color, 0, 0, 0, 1, 1, 1, 0, 0, 0, 24);
    const shape = (v: number) => Math.sign(v) * abs(v) ** power;
    for (let i = offset; i < m.vertices.length; i += 9) {
      const u = x + w * shape(m.vertices[i]!),
        v = y + h * shape(m.vertices[i + 1]!);
      const depth = m.vertices[i + 2]!;
      const n = unit([u, v - 0.86, front(u, v)]);
      m.vertices[i] = u;
      m.vertices[i + 1] = v;
      m.vertices[i + 2] = front(u, v) + lift + 0.004 * depth;
      m.vertices[i + 3] = n[0];
      m.vertices[i + 4] = n[1];
      m.vertices[i + 5] = n[2];
    }
  }
  for (const s of [-1, 1]) {
    m.part(8);
    mark('#fffae9', s * 0.337, 0.944, 0.055, 0.095, 0.36, 0.008);
    mark('#241b20', s * 0.312, 0.913, 0.029, 0.064, 0.35, 0.016);
    m.part(0);
    mark('#ff8d88', s * 0.485, 0.768, 0.077, 0.051, 1, 0.009);
  }
  // Small, closed U with rounded corners and a short flat base.
  const ink = '#401b17';
  for (const s of [-1, 1]) {
    let prev: Vec = [0, 0.729, front(0, 0.729)];
    for (let j = 0; j <= 6; j++) {
      const a = (j * PI) / 12,
        x = s * (0.043 + 0.029 * sin(a)),
        y = 0.758 - 0.029 * cos(a);
      const p: Vec = [x, y, front(x, y)];
      m.rod(ink, prev, p, 0.022, 0.022, 12);
      m.ell(ink, ...p, 0.022, 0.022, 0.022, 0, 0, 0, 12);
      prev = p;
    }
    const tip: Vec = [s * 0.072, 0.79, front(s * 0.072, 0.79)];
    m.rod(ink, prev, tip, 0.022, 0.022, 12);
    m.ell(ink, ...tip, 0.022, 0.022, 0.022);
  }
  return m;
}
