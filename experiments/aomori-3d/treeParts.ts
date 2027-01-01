import * as T from 'three';

const { sin, cos, PI } = Math;

// Keep each tree part instanced. Twigs and leaf fringes share the same buffers as the core.
function shape(points: number[], paint: number[], indices: number[]) {
  const mesh = new T.BufferGeometry();
  mesh.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  mesh.setAttribute('color', new T.Float32BufferAttribute(paint, 3));
  mesh.setIndex(indices);
  mesh.computeVertexNormals();
  return mesh;
}

function forkedTrunk() {
  const points: number[] = [],
    paint: number[] = [],
    indices: number[] = [];
  type Ring = [number, number, number, number];
  function limb(sides: number, ...path: Ring[]) {
    for (const [i, [x, y, z, r]] of path.entries()) {
      const offset = points.length / 3;
      for (let k = 0; k < sides; k++) {
        const a = (k * 2 * PI) / sides;
        const w = r * (1 + 0.12 * sin(k * 2.4));
        points.push(x + w * cos(a), y, z + w * sin(a));
        const value = 0.74 + 0.23 * cos(k * 2.7);
        paint.push(value, value, value);
        if (!i) continue;
        const p = offset + k,
          q = offset + ((k + 1) % sides);
        indices.push(p - sides, p, q, q, q - sides, p - sides);
      }
    }
  }
  limb(
    8,
    [0, -0.5, 0, 0.18],
    [-0.013, -0.36, 0, 0.112],
    [0.031, -0.08, 0.01, 0.086],
    [-0.02, 0.18, 0, 0.063],
    [0.09, 0.49, -0.04, 0.03],
  );
  for (let i = 0; i < 4; i++) {
    const dx = cos(i * 2.4),
      dz = sin(i * 2.4),
      y = -0.18 + i * 0.063;
    limb(
      4,
      [0.02, y, 0, 0.056],
      [dx * 0.18, y + 0.16, dz * 0.18, 0.038],
      [dx * 0.3, y + 0.42, dz * 0.3, 0.012],
    );
    limb(4, [dx * 0.25, -0.5, dz * 0.25, 0.036], [0, -0.32, 0, 0.074]);
  }
  return shape(points, paint, indices);
}

function foliage(fir: boolean) {
  const points: number[] = [],
    paint: number[] = [],
    indices: number[] = [];
  const sides = 13;
  // Fold needles down at the skirt. Broad leaves grow in uneven, overlapping fans.
  for (let row = 0; row <= 5; row++) {
    const t = row / 5;
    for (let j = 0; j < sides; j++) {
      const a = (j * 2 * PI) / sides + t * 0.6;
      const scallop = sin(a * 5 + row * 0.47) + 0.46 * cos(a * 3 - row);
      const radius =
        (fir ? [0, 0.438, 0.32, 0.215, 0.125, 0][row]! : 0.439 * sin(t * PI) ** 0.8) * (1 + 0.145 * scallop);
      const y = t - 0.5 - (fir ? 0.17 : 0.09) * scallop * radius;
      points.push(radius * cos(a) + 0.036 * t, y, radius * sin(a));
      const sun = t + 0.1 * scallop * sin(t * PI);
      paint.push(0.24 + 0.75 * sun, 0.36 + 0.62 * sun, 0.54 + 0.46 * sun);
      const p = row * sides + j,
        q = row * sides + ((j + 1) % sides);
      if (row > 0 && row < 5) indices.push(p - sides, p, q);
      if (row > 1) indices.push(q, q - sides, p - sides);
    }
  }
  // Little tapered sprays on the silhouette, without alpha textures or extra draws.
  const count = points.length / 3;
  for (let i = sides; i < count - sides; i++) {
    const x = points[i * 3]!,
      y = points[i * 3 + 1]!,
      z = points[i * 3 + 2]!;
    const next = i + 1 - (i % sides === sides - 1 ? sides : 0);
    const tip = points.length / 3;
    const k = 1.13 + 0.075 * cos(i * 7);
    points.push(k * x - 0.21 * z, y + (fir ? -0.086 : 0.04 + 0.055 * cos(i)), k * z + 0.21 * x);
    const light = 0.67 + 0.49 * y + 0.083 * sin(i * 6);
    paint.push(light, light + 0.06, light * 0.95);
    indices.push(i, next, tip);
  }
  return shape(points, paint, indices);
}

export const trunk = forkedTrunk();
export const crown = foliage(false);
export const needles = foliage(true);
