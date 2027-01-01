import { createRng } from '../../core/rng';

type Point = [x: number, y: number, z: number];
type Knot = [x: number, y: number, z: number, radius: number];

/** The old cherry leans out over the water. Bake wood and petals into the headland's draw call. */
export function cherry(emit: (color: number, x: number, y: number, z: number) => void) {
  const rng = createRng('title:somei-yoshino');
  const { sin, cos, PI } = Math;
  const vertex = (color: number, [x, y, z]: Point) => {
    emit(color, x * 0.78 - 6.11, y, z - 0.28);
  };
  const bark = [0x805043, 0x674047, 0x5a343b, 0x633b42, 0x492c36, 0x50303a, 0x402937, 0x53343f];

  // Successive cross-sections share their edges even at the crooks of the trunk.
  function limb(...path: Knot[]) {
    const sides = path[0]![3] > 0.15 ? 13 : 6;
    let last: Point[] = [];
    path.forEach(([x, y, z, r], i) => {
      const [ax, ay] = path[Math.max(0, i - 1)]!;
      const [bx, by] = path[Math.min(path.length - 1, i + 1)]!;
      const lean = Math.atan2(bx - ax, by - ay);
      const ring: Point[] = [];
      for (let j = 0; j < sides; j++) {
        const angle = (2 * PI * j) / sides;
        const width = r * (1 + 0.1 * sin(j * 4.2 + i * 0.53));
        ring.push([
          x + width * cos(angle) * cos(lean),
          y - width * cos(angle) * sin(lean),
          z + width * sin(angle),
        ]);
      }
      if (i)
        for (let j = 0; j < sides; j++) {
          const k = (j + 1) % sides;
          const color = bark[j % bark.length]!;
          for (const v of [last[j]!, ring[j]!, ring[k]!, last[j]!, ring[k]!, last[k]!]) vertex(color, v);
        }
      last = ring;
    });
  }

  // Folding each spray up towards the light gives the blossom tips a warm rim.
  function flowers(x: number, y: number, z: number, r: number) {
    for (let i = 0; i < 25; i++) {
      const a = i * 2.4;
      const spread = r * Math.sqrt(i / 25);
      const u = x + cos(a) * spread,
        v = y + sin(a) * spread * 0.65;
      const depth = z + 0.4 * (r - spread) + rng.next() * r * 0.25;
      const w = r * (0.19 + 0.19 * rng.next());
      const shade = sin(a) + rng.next() * 0.94;
      const base = shade < 0 ? 0xe45a89 : shade < 0.8 ? 0xff82ab : 0xffbad3;
      const tip = shade < 0 ? 0xffabc6 : shade < 0.8 ? 0xffd2e3 : 0xfff5ef;
      const hub: Point = [u, v, depth + w * 0.52];
      const rim: Point[] = [];
      for (let k = 0; k < 11; k++) {
        const t = (2 * PI * k) / 11;
        const length = w * (0.7 + rng.next() * 0.56);
        rim.push([u + length * cos(t), v + length * sin(t) * 0.8, depth + w * rng.next() * 0.34]);
      }
      for (let k = 0; k < 11; k++) {
        const p = rim[k]!,
          q = rim[(k + 1) % 11]!;
        vertex(base, hub);
        vertex(p[1] > v ? tip : base, p);
        vertex(q[1] > v ? tip : base, q);
      }
      // Individual five-petalled flowers sit in front of, and beyond, the body of each spray.
      for (let n = 0; n < 8; n++) {
        const t = n * 2.4 + a;
        const radius = w * (0.12 + rng.next() * 0.32);
        const cx = u + cos(t) * w * 0.88,
          cy = v + sin(t) * w * 0.79,
          cz = depth + w * 0.52;
        const point = (b: number, l: number): Point => [
          cx + cos(b) * l,
          cy + sin(b) * l,
          cz + radius * (0.34 + 0.13 * sin(b)),
        ];
        for (let j = 0; j < 5; j++) {
          const b = t + j * PI * 0.4;
          vertex(0xff9caa, [cx, cy, cz]);
          vertex(tip, point(b - 0.54, radius));
          vertex(tip, point(b + 0.54, radius));
        }
      }
    }
  }

  const crotch: Knot = [0.19, 1.26, -0.02, 0.245];
  const elbow: Knot = [-0.08, 1.94, -0.01, 0.174];
  const reach: Knot = [1.04, 1.95, 0.12, 0.116];
  limb(
    [-0.14, -0.14, 0, 0.44],
    [0.01, 0.28, 0, 0.29],
    [0.17, 0.79, 0.04, 0.23],
    crotch,
    elbow,
    [0.04, 2.62, -0.13, 0.125],
    [0.61, 3.16, -0.15, 0.07],
    [0.77, 4.05, -0.2, 0.03],
  );
  for (const sign of [-1, 1]) {
    limb(
      [0.04, 0.6, 0.03, 0.16],
      [sign * 0.32, 0.12, 0.18, 0.13],
      [sign * 0.66, 0.04, 0.24, 0.064],
      [sign * 0.98, 0.01, 0.44, 0.008],
    );
  }
  limb(
    [0.14, 1.06, 0, 0.18],
    [0.57, 1.66, 0.04, 0.155],
    reach,
    [1.79, 2.33, 0, 0.086],
    [2.44, 2.43, 0.08, 0.056],
    [3.08, 2.88, 0, 0.02],
  );
  limb(elbow, [-0.6, 2.24, -0.16, 0.12], [-1.13, 2.98, 0, 0.066]);
  limb(reach, [1.29, 2.59, 0.12, 0.08], [1.15, 3.12, 0.04, 0.042], [1.88, 3.74, 0.11, 0.02]);

  // Staggered boughs. Keep the lower right sprig below the tagline and above Haru.
  const sprays: [Point, Point, number][] = [
    [[-0.53, 2.26, -0.1], [-1.02, 2.55, 0.48], 0.67],
    [[-0.93, 2.68, 0], [-1.23, 3.73, 0.19], 0.9],
    [[-0.08, 1.94, 0], [-0.35, 3.1, -0.33], 0.61],
    [[0.05, 2.53, -0.1], [-0.5, 4.44, -0.24], 0.86],
    [[0.61, 3.15, -0.15], [0.24, 4.81, 0.12], 0.76],
    [[0.7, 3.66, -0.18], [1.14, 4.69, -0.09], 0.75],
    [[0.49, 3.05, -0.08], [0.42, 3.85, 0.5], 0.84],
    [[1.17, 3.08, 0.05], [1.83, 4.1, 0.18], 0.78],
    [[1.31, 2.56, 0.11], [1.22, 3.27, 0.7], 0.68],
    [[1.3, 2.55, 0.1], [2.02, 3.36, 0.15], 0.62],
    [[1.81, 2.34, 0], [2.37, 2.92, -0.15], 0.53],
    [[2.38, 2.42, 0.08], [3.08, 2.71, 0.06], 0.43],
    [[1.79, 2.33, 0], [1.7, 2.56, 0.22], 0.38],
    [[0.5, 1.58, 0.08], [0.85, 2.67, 0.42], 0.38],
    [[-0.49, 2.21, -0.11], [-0.72, 2.13, 0.38], 0.34],
  ];
  for (const [from, [x, y, z], size] of sprays) {
    const mid: Knot = [
      from[0] * 0.52 + x * 0.48 + 0.15 * sin(y * 8),
      from[1] * 0.44 + y * 0.56,
      (from[2] + z) / 2,
      0.034,
    ];
    limb([...from, 0.053], mid, [x, y, z, 0.01]);
    for (const side of [-1, 1]) {
      const dx = x + size * side * 0.72;
      const twig: Knot = [dx - side * 0.13, y - 0.18, z, 0.023];
      limb(mid, twig, [dx, y + side * 0.13, z + 0.12, 0.006]);
      limb(twig, [dx + side * 0.12, y - 0.08, z, 0.013], [dx + side * 0.15, y + 0.05, z, 0.004]);
    }
    flowers(x, y, z, size);
  }
}
