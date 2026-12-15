import { cross, sub, unit, type Vec, type Model } from './geometry';

// Build a smooth surface from closed cross-sections. Use the same normals on both sides of the seam.
export function surface(m: Model, color: string, rows: Vec[][]) {
  const base = m.vertices.length / 9,
    count = rows[0]!.length;
  const c = parseInt(color.slice(1), 16);
  const rgb = [(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
  rows.forEach((row, i) => {
    row.forEach((point, j) => {
      const next = (j + 1) % count;
      const tangent = sub(rows[Math.min(i + 1, rows.length - 1)]![j]!, rows[Math.max(0, i - 1)]![j]!);
      const normal = unit(cross(sub(row[next]!, row[(j + count - 1) % count]!), tangent));
      m.vertices.push(...point, ...normal, ...rgb);
      if (i) {
        const a = base + i * count + j,
          b = base + i * count + next;
        m.indices.push(a - count, b - count, a, a, b - count, b);
      }
    });
  });
}

export type Section = [x: number, y: number, z: number, width: number, depth?: number];
export function shape(m: Model, color: string, sections: Section[], tilt = false, sides = 22) {
  const rows = sections.map(([x, y, z, rx, rz = rx], i) => {
    const a = sections[Math.max(0, i - 1)]!,
      b = sections[Math.min(sections.length - 1, i + 1)]!;
    const tangent: Vec = tilt ? unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]) : [0, 1, 0];
    const u = unit(cross(tangent, [0, 0, 1])),
      v = cross(u, tangent);
    return Array.from({ length: sides }, (_, j) => {
      const theta = (j * 2 * Math.PI) / sides;
      return [x, y, z].map((n, k) => n + u[k]! * rx * Math.sin(theta) + v[k]! * rz * Math.cos(theta)) as Vec;
    });
  });
  surface(m, color, rows);
}

export function turnFrom(m: Model, first: number, yaw: number, center: Vec = [0, 0, 0]) {
  for (let i = first; i < m.vertices.length; i += 9) {
    for (const k of [i, i + 3]) {
      const x = m.vertices[k]!,
        z = m.vertices[k + 2]!;
      m.vertices[k] = x * Math.cos(yaw) + z * Math.sin(yaw) + (k === i ? center[0] : 0);
      m.vertices[k + 2] = z * Math.cos(yaw) - x * Math.sin(yaw) + (k === i ? center[2] : 0);
    }
    m.vertices[i + 1]! += center[1];
  }
}
