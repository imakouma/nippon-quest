export interface MotionFrame {
  time: number;
  phase: number;
  moving: number;
  windup: number;
  strike: number;
  sweep?: number;
  overhead?: number;
  thrust?: number;
  sip?: number;
  offer?: number;
  cast: number;
  guard: number;
  hurt: number;
  dodge: number;
  down: number;
  victory: number;
  level: number;
  enter: number;
  command: number;
  still: boolean;
}

/** A rigid joint per vertex, or four packed, normalized weights for soft joints. */
export interface Rig {
  joints: Uint8Array;
  weights?: Uint8Array;
  pose(frame: MotionFrame): Float32Array;
}

/** All geometry uses a right-handed, Y-up space. The local front is +Z. */
export type Vec = [number, number, number];
const { cos, sin, PI } = Math;
export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const unit = ([x, y, z]: Vec): Vec => {
  const n = Math.hypot(x, y, z) || 1;
  return [x / n, y / n, z / n];
};
export const cross = ([x, y, z]: Vec, [u, v, w]: Vec): Vec => [y * w - z * v, z * u - x * w, x * v - y * u];

function rgb(c: string): Vec {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

// Interleaved vertex buffers allow one draw per actor, including all its details.
export function model() {
  const vertices: number[] = [],
    indices: number[] = [];
  function vertex(p: Vec, n: Vec, c: Vec) {
    vertices.push(...p, ...n, ...c);
  }
  function face(color: string, a: Vec, b: Vec, c: Vec, d?: Vec) {
    const i = vertices.length / 9;
    const n = unit(cross(sub(b, a), sub(c, a)));
    const col = rgb(color);
    vertex(a, n, col);
    vertex(b, n, col);
    vertex(c, n, col);
    indices.push(i, i + 1, i + 2);
    if (d) {
      vertex(d, n, col);
      indices.push(i, i + 2, i + 3);
    }
  }
  function ell(
    color: string,
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    ax = 0,
    ay = 0,
    az = 0,
    sides = 14,
  ) {
    const c = rgb(color);
    const u = cos(ax),
      v = sin(ax),
      h = cos(ay),
      k = sin(ay),
      p = cos(az),
      q = sin(az);
    function rotate(a: number, b: number, d: number): Vec {
      const e = b * u - d * v,
        f = b * v + d * u,
        g = a * h + f * k;
      return [g * p - e * q, g * q + e * p, f * h - a * k];
    }
    const rows = Math.max(3, Math.ceil(sides / 2));
    for (let j = 0; j <= rows; j++) {
      const angle = PI * (j / rows - 0.5),
        r = cos(angle),
        b = sin(angle);
      const base = vertices.length / 9;
      for (let i = 0; i < sides; i++) {
        const a = r * cos((i * 2 * PI) / sides),
          d = r * sin((i * 2 * PI) / sides);
        const [X, Y, Z] = rotate(a * rx, b * ry, d * rz);
        vertex([X + x, Y + y, Z + z], unit(rotate(a / rx, b / ry, d / rz)), c);
        if (j) {
          const l = base + i,
            t = base + ((i + 1) % sides);
          indices.push(l - sides, l, t, t, t - sides, l - sides);
        }
      }
    }
  }
  function rod(color: string, a: Vec, b: Vec, ra: number, rb = ra, sides = 10) {
    const axis = sub(b, a),
      dir = unit(axis),
      col = rgb(color);
    const t = unit(cross(dir, Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])),
      w = cross(dir, t);
    const base = vertices.length / 9;
    const slope = (ra - rb) / Math.hypot(...axis);
    for (let j = 0; j < sides; j++) {
      const angle = (j * PI * 2) / sides;
      const n = t.map((e, k) => e * cos(angle) + w[k]! * sin(angle));
      const normal = unit(dir.map((e, k) => e * slope + n[k]!) as Vec);
      vertex(a.map((e, k) => e + ra * n[k]!) as Vec, normal, col);
      vertex(b.map((e, k) => e + rb * n[k]!) as Vec, normal, col);
      const i = base + j * 2,
        next = base + 2 * ((j + 1) % sides);
      indices.push(i, next, i + 1, next, next + 1, i + 1);
      if (j > 0 && j < sides - 1) indices.push(base, next, i, base + 1, i + 1, next + 1);
    }
  }
  const parts: { start: number; id: number }[] = [];
  function part(id: number) {
    parts.push({ start: vertices.length / 9, id });
  }
  // Tag the complete leg from front to back. A long shell or curled tail
  // shifts the model centre and makes vertex depth unreliable for this.
  function walkingLeg(row: number, rows = 3) {
    part(row === 0 ? 12 : row === rows - 1 ? 11 : 21);
  }
  return { vertices, indices, ell, rod, face, parts, part, walkingLeg, rig: undefined as Rig | undefined };
}
export type Model = ReturnType<typeof model>;

/** Fit the battle ground plane and HP anchor while preserving the sculpt's proportions. */
export function fitBattleModel(mesh: Model) {
  const v = mesh.vertices;
  let low = Infinity,
    high = -Infinity,
    left = Infinity,
    right = -Infinity;
  for (let i = 0; i < v.length; i += 9) {
    left = Math.min(left, v[i]!);
    right = Math.max(right, v[i]!);
    low = Math.min(low, v[i + 1]!);
    high = Math.max(high, v[i + 1]!);
  }
  const scale = 1.9 / (high - low);
  for (let i = 0; i < v.length; i += 9) {
    v[i] = (v[i]! - (left + right) / 2) * scale;
    v[i + 1] = (v[i + 1]! - low) * scale;
    v[i + 2] = v[i + 2]! * scale;
  }
  return mesh;
}

export interface View {
  eye: Vec;
  focus: Vec;
  lens: number;
}
export function viewAxes({ eye, focus }: View) {
  const forward = unit(sub(focus, eye)),
    right = unit(cross(forward, [0, 1, 0]));
  return { forward, right, up: cross(right, forward) };
}
export function projectPoint(view: View, point: Vec, ratio: number) {
  const { forward, right, up } = viewAxes(view),
    v = sub(point, view.eye);
  const dot = ([x, y, z]: Vec) => x * v[0] + y * v[1] + z * v[2];
  const factor = (0.5 * view.lens) / dot(forward);
  return [0.5 + (factor * dot(right)) / ratio, 0.5 - factor * dot(up)] as const;
}
