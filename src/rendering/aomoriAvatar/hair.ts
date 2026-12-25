import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Point = [number, number, number];
const baseInk = 0x3f3b4b;
const baseSlate = 0x514e60;
const baseEdge = 0x575468;

const capFit = { band: 58, depth: -10, width: 106, height: 67, length: 102 };

function tuckHairUnderCap(x: number, y: number, z: number): Point {
  const { band, depth, width, height, length } = capFit;
  const fittedY = y > band ? band + (y - band) * 0.42 : y;
  if (fittedY < band) return [x * 0.83, fittedY, z * 0.9];
  const fittedZ = z * 0.9 - depth;
  const radius = Math.hypot((x * 0.83) / width, fittedZ / length);
  const clearance = Math.sqrt(0.92 ** 2 - ((fittedY - band) / height) ** 2);
  const scale = Math.min(1, clearance / Math.max(radius, 0.01));
  return [x * 0.83 * scale, fittedY, depth + fittedZ * scale];
}

// The sheet has broad, ridged clumps and a single curved tuft. Follow the flow
// of each lock with a flattened cross-section, tapering only near the end.
function lock(path: Point[], normal: Point, width: number, thickness: number, tint: number) {
  const curve = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)));
  const directions = new T.Vector3(...normal);
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const pen = new T.Vector3();
  const color = new T.Color(tint);
  const rows = 18,
    columns = 14;
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const center = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const across = new T.Vector3().crossVectors(tangent, directions).normalize();
    const raised = new T.Vector3().crossVectors(across, tangent);
    const profile = 0.025 + Math.pow(Math.sin(t * Math.PI), 0.62) * (1.22 - 0.5 * t);
    for (let j = 0; j < columns; j++) {
      const a = (j * Math.PI * 2) / columns;
      const c = Math.cos(a),
        s = Math.sin(a);
      pen
        .copy(center)
        .addScaledVector(across, width * c * profile)
        .addScaledVector(raised, thickness * s * profile * (1 - 0.12 * Math.abs(c)));
      positions.push(pen.x, pen.y, pen.z);
      const value = (0.66 + 0.34 * Math.sin(Math.PI * t)) * (0.61 + 0.39 * Math.abs(s));
      colors.push(color.r * value, color.g * value, color.b * value);
      if (i === rows) continue;
      const p = i * columns + j;
      const q = i * columns + ((j + 1) % columns);
      indices.push(p, p + columns, q, q, p + columns, q + columns);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function createHair(material: T.Material, color?: string, style?: number, hat?: string) {
  const selected = color && new T.Color(color);
  const shade = (fallback: number, amount: number) =>
    selected ? selected.clone().multiplyScalar(amount).getHex() : fallback;
  const ink = shade(baseInk, 0.7);
  const slate = shade(baseSlate, 0.88);
  const edge = shade(baseEdge, 1);

  const cap = new T.SphereGeometry(1, 36, 22).scale(94, 85, 83).translate(0, 32, -17);
  cap.deleteAttribute('uv');
  const colors = new Float32Array(cap.getAttribute('position').count * 3);
  const base = new T.Color(ink);
  for (let i = 0; i < colors.length; i += 3) base.toArray(colors, i);
  cap.setAttribute('color', new T.BufferAttribute(colors, 3));
  const pieces: T.BufferGeometry[] = [cap];
  const front: Point = [0, 0, 1];
  for (const side of [-1, 1]) {
    const flank: Point = [side * 0.79, 0, 0.62];
    // The underlayer closes the hairline between the bangs and the temple in profile.
    pieces.push(
      lock(
        [
          [side * 12, 104, 26],
          [side * 39, 77, 57],
          [side * 57, 48, 55],
          [side * 66, 22, 44],
        ],
        flank,
        21,
        16,
        ink,
      ),
      lock(
        [
          [side * 39, 93, 30],
          [side * 72, 51, 36],
          [side * 73, 13, 39],
          [side * 60, -20, 42],
        ],
        flank,
        22,
        15,
        ink,
      ),
      lock(
        [
          [side * 9, 114, 18],
          [side * 62, 97, 27],
          [side * 104, 51, 27],
          [side * 123, 49, 8],
        ],
        flank,
        26,
        18,
        slate,
      ),
      lock(
        [
          [side * 29, 99, 4],
          [side * 78, 70, 15],
          [side * 97, 29, 12],
          [side * 114, -5, 4],
        ],
        flank,
        27,
        16,
        slate,
      ),
      lock(
        [
          [side * 55, 79, -15],
          [side * 92, 42, -17],
          [side * 90, 1, -27],
          [side * 98, -32, -12],
        ],
        flank,
        26,
        16,
        ink,
      ),
      lock(
        [
          [side * 63, 33, -30],
          [side * 79, -13, -26],
          [side * 66, -35, -30],
          [side * 73, -45, -12],
        ],
        flank,
        24,
        18,
        ink,
      ),
    );
  }

  // Broad bangs sweep from an off-centre part, with one narrow lock layered on top.
  pieces.push(
    lock(
      [
        [-12, 109, 26],
        [-56, 86, 54],
        [-78, 42, 49],
        [-81, 13, 42],
        [-90, -3, 28],
      ],
      front,
      24,
      15,
      slate,
    ),
    lock(
      [
        [-14, 108, 28],
        [-42, 80, 70],
        [-62, 33, 63],
        [-61, 1, 49],
        [-54, -22, 43],
      ],
      front,
      18,
      13,
      edge,
    ),
    lock(
      [
        [-13, 109, 27],
        [34, 100, 43],
        [74, 65, 40],
        [91, 19, 19],
      ],
      front,
      28,
      19,
      slate,
    ),
    lock(
      [
        [-11, 110, 27],
        [26, 91, 75],
        [54, 51, 73],
        [86, 15, 49],
      ],
      front,
      25,
      15,
      edge,
    ),
    lock(
      [
        [-15, 111, 25],
        [-14, 78, 78],
        [-14, 42, 88],
        [9, 5, 90],
      ],
      front,
      20,
      14,
      slate,
    ),
    lock(
      [
        [-15, 110, 38],
        [-10, 85, 90],
        [12, 58, 103],
      ],
      front,
      14,
      9,
      edge,
    ),
  );

  // Two overlapping rows of pointed locks follow the nape around to the temples.
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.32;
    const x = Math.sin(a),
      z = -Math.cos(a);
    pieces.push(
      lock(
        [
          [x * 57, 67, z * 58 - 13],
          [x * 86, 15, z * 94 - 12],
          [x * 79, -27, z * 80 - 12],
          [x * 67, -61 + Math.abs(i) * 3, z * 59 - 9],
        ],
        [x, 0, z],
        24,
        16,
        ink,
      ),
    );
  }
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.43;
    const x = Math.sin(a),
      z = -Math.cos(a);
    pieces.push(
      lock(
        [
          [-11, 112, 9],
          [x * 57, 101, z * 62 - 15],
          [x * 94, 54, z * 92 - 14],
          [x * 95, 15, z * 102 - 13],
          [x * 82, -5 - 12 * (i % 2) ** 2, z * 101 - 10],
        ],
        [x, 0, z],
        27,
        17,
        i % 2 ? slate : edge,
      ),
    );
  }
  pieces.push(
    lock(
      [
        [-11, 102, 26],
        [-24, 132, 13],
        [-11, 151, -6],
        [12, 160, -26],
        [28, 152, -41],
      ],
      front,
      13.8,
      12,
      edge,
    ),
  );
  const geometry = mergeGeometries(pieces);
  if (style === 0 || style === 2 || style === 3) {
    const vertices = geometry.getAttribute('position');
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i);
      const y = vertices.getY(i);
      const z = vertices.getZ(i);
      if (style === 0) vertices.setXYZ(i, ...tuckHairUnderCap(x, y, z));
      else if (style === 2) vertices.setY(i, y + Math.max(0, y - 35) * (0.12 + 0.24 * Math.cos(x / 15)));
      else vertices.setY(i, y - Math.max(0, 48 - y) * 0.38);
    }
    geometry.computeVertexNormals();
  }
  const hair = new T.Mesh(geometry, material);
  if (hat) {
    const hatMaterial = new T.MeshStandardMaterial({ color: hat, roughness: 0.85 });
    const crown = new T.Mesh(new T.SphereGeometry(1, 28, 16, 0, 2 * Math.PI, 0, Math.PI / 2), hatMaterial);
    crown.scale.set(capFit.width, capFit.height, capFit.length);
    crown.position.set(0, capFit.band, capFit.depth);
    const brim = new T.Mesh(new T.SphereGeometry(1, 24, 12), hatMaterial);
    brim.scale.set(76, 7, 56);
    brim.position.set(0, capFit.band - 3, 65);
    hair.add(crown, brim);
  }
  hair.receiveShadow = true;
  return hair;
}
