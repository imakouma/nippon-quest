import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createHair } from './hair';

const blush = new T.Color(0xf78a65);
const shadow = new T.Color(0xcd7d58);
type Point = [number, number, number];

// Coordinates are taken from the front elevation of the approved model sheet,
// relative to the midpoint between the eyes. Round the cheeks towards the chin.
function cheek(y: number) {
  return Math.max(0, (18 - y) / 75) ** 2;
}
function depth(x: number, y: number) {
  const cheekRoundness = cheek(y);
  const u = x / (78 + cheekRoundness * 10),
    v = (y - 18) / 75;
  return 5 + cheekRoundness * 18 + 75 * Math.sqrt(Math.max(0, 1 - u * u - v * v));
}

function paint(shape: T.BufferGeometry, tint: number) {
  const color = new T.Color(tint);
  const colors = new Float32Array(shape.getAttribute('position').count * 3);
  for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
  shape.setAttribute('color', new T.BufferAttribute(colors, 3));
  shape.deleteAttribute('uv');
  return shape;
}

function oval(color: number, at: Point, radii: Point) {
  return paint(new T.SphereGeometry(1, 24, 18).scale(...radii).translate(...at), color);
}

function cheeks(skin: number, custom: boolean) {
  const skinTint = new T.Color(skin);
  const head = paint(new T.SphereGeometry(1, 68, 48).scale(78, 75, 75).translate(0, 18, 5), skin);
  const vertices = head.getAttribute('position'),
    colors = head.getAttribute('color');
  const tint = new T.Color();
  const shade = custom ? skinTint.clone().multiplyScalar(0.54) : shadow;
  for (let i = 0; i < vertices.count; i++) {
    const y = vertices.getY(i),
      z = vertices.getZ(i);
    const x = vertices.getX(i) * (1 + (cheek(y) * 10) / 78);
    vertices.setXYZ(i, x, y, z + 18 * cheek(y));
    const flush = Math.exp(-(((Math.abs(x) - 46) / 18) ** 2 + ((y + 22) / 10) ** 2));
    tint
      .copy(skinTint)
      .lerp(blush, flush * (custom ? 0.18 : 0.55))
      .lerp(shade, 0.4 * T.MathUtils.smoothstep(y, 18, 54));
    colors.setXYZ(i, tint.r, tint.g, tint.b);
  }
  head.computeVertexNormals();
  return head;
}

// Project the eyes onto the curved face so the whites don't stick out in profile.
function disc(x: number, y: number, w: number, h: number, lift: number, top: number, bottom = top) {
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const dark = new T.Color(top),
    light = new T.Color(bottom),
    tint = new T.Color();
  const count = 32;
  for (let row = 0; row <= 5; row++) {
    for (let i = 0; i < count; i++) {
      const a = (2 * i * Math.PI) / count;
      const u = (row / 5) * Math.cos(a),
        v = (row / 5) * Math.sin(a);
      const px = x + w * u,
        py = y + h * v;
      const dome = 2.2 * Math.max(0, 1 - ((Math.abs(px) - 33) / 18) ** 2 - ((py + 3) / 19) ** 2);
      vertices.push(px, py, depth(px, py) + lift + dome);
      tint.copy(dark).lerp(light, (1 - v) * 0.5);
      colors.push(tint.r, tint.g, tint.b);
      if (row === 5) continue;
      const p = row * count + i,
        q = row * count + ((i + 1) % count);
      indices.push(p, p + count, q, q, p + count, q + count);
    }
  }
  const patch = new T.BufferGeometry();
  patch.setIndex(indices);
  patch.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  patch.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  patch.computeVertexNormals();
  return patch;
}

function curve(color: number, points: [number, number][], radius: number, lift: number) {
  const path = new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x, y, depth(x, y) + lift)));
  return paint(new T.TubeGeometry(path, 18, radius, 8, false), color);
}

interface FaceLook {
  skin?: string;
  hair?: string;
  isMichiru?: boolean;
  hairStyle: number;
  eyes: number;
  iris?: string;
  jaw: number;
}

export function createFace(look?: FaceLook, fitHair?: (hair: T.Mesh) => void) {
  const skin = look?.skin ? new T.Color(look.skin).getHex() : 0xffbc8d;
  const iris = look?.iris ? new T.Color(look.iris) : undefined;

  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.87 });
  const face = new T.Group();
  const features = [
    cheeks(skin, !!look?.skin),
    oval(skin, [0, -19, 74], [4.2, 4.2, 5.8]),
    curve(
      0x9b482a,
      [
        [-12, -34],
        [-7, -36],
        [0, -36.5],
        [8, -35.5],
        [14, -32],
      ],
      0.96,
      0.72,
    ),
  ];
  const eyes: T.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    features.push(
      oval(skin, [side * 74, -14, 1], [17.5, 20, 12]),
      oval(
        look?.skin ? new T.Color(skin).multiplyScalar(0.65).getHex() : 0xdd895f,
        [side * 79, -13, 9],
        [9.6, 11.8, 5],
      ),
      curve(
        0x463438,
        [
          [side * 17, 29],
          [side * 26, 34],
          [side * 37, 35],
          [side * 48, 31],
        ],
        2.3,
        0.9,
      ),
    );
    eyes.push(
      disc(side * 33, -3, 16.2, 16.7, 0.75, 0xe3c9b7, 0xfff9ee),
      disc(side * 31.8, -3, 11.9, 15.6, 1.35, 0x2d1d1e, 0x4c2c20),
      disc(
        side * 31.8,
        -3,
        10.7,
        14.3,
        1.86,
        iris?.clone().multiplyScalar(0.34).getHex() ?? 0x261619,
        iris?.getHex() ?? 0x9f6240,
      ),
      disc(side * 31.6, -2, 5.4, 8.6, 2.39, 0x26191b),
      disc(side * 31.8 + 3.7, 4.7, 2.35, 2.75, 2.92, 0xffffff),
      curve(
        0x362227,
        [
          [side * 17, 2],
          [side * 23, 11],
          [side * 33, 14],
          [side * 44, 11],
          [side * 49, 4],
          [side * 49, -3],
        ],
        2,
        2,
      ),
    );
  }
  const head = new T.Mesh(mergeGeometries(features), material);
  const gaze = new T.Mesh(mergeGeometries(eyes), material);
  head.receiveShadow = gaze.receiveShadow = true;
  let cut = look?.hairStyle ?? 0;
  let hair = createHair(material, look?.hair, cut, look?.isMichiru);
  fitHair?.(hair);
  face.add(head, gaze, hair);
  // Work from the undeformed mesh every time so comparing options never accumulates rounding errors.
  const cheeksPosition = head.geometry.getAttribute('position');
  const positions = gaze.geometry.getAttribute('position');
  let originalHead: Float32Array | undefined;
  let originalEyes: Float32Array | undefined;
  let jaw = 0;
  let eyesStyle = 0;
  function setFaceShape(next: number) {
    if (next === jaw) return;
    jaw = next;
    originalHead ??= new Float32Array(cheeksPosition.array);
    for (let i = 0; i < cheeksPosition.count; i++) {
      const weight = 1 - T.MathUtils.smoothstep(cheeksPosition.getY(i), -46, -14);
      const width = next === 1 ? 0.19 : next === 2 ? -0.18 : 0;
      cheeksPosition.setX(i, originalHead[3 * i]! * (1 + weight * width));
    }
    cheeksPosition.needsUpdate = true;
    head.geometry.computeVertexNormals();
  }
  function setEyes(next: number) {
    if (next === eyesStyle) return;
    eyesStyle = next;
    originalEyes ??= new Float32Array(positions.array);
    positions.array.set(originalEyes);
    for (let i = 0; next && i < positions.count; i++) {
      const x = positions.getX(i);
      const y = positions.getY(i);
      const outer = (Math.abs(x) - 33) / 16;
      const py = -3 + (y + 3) * 0.77 + (next === 1 ? 3 - 3 * outer : -3 + 4 * outer);
      positions.setXYZ(i, x, py, positions.getZ(i) + depth(x, py) - depth(x, y));
    }
    positions.needsUpdate = true;
    gaze.geometry.computeVertexNormals();
  }
  // A blink ends at the same closed eyelid for all three eye shapes.
  const closed = positions.clone();
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i),
      y = positions.getY(i);
    const py = -5 + 0.05 * y + 0.012 * (Math.abs(x) - 33) ** 2;
    closed.setXYZ(i, x, py, depth(x, py) + 1 + 0.14 * (positions.getZ(i) - depth(x, y)));
  }
  gaze.geometry.morphAttributes.position = [closed];
  gaze.updateMorphTargets();
  setFaceShape(look?.jaw ?? 0);
  setEyes(look?.eyes ?? 0);
  return {
    face,
    material,
    setEyes,
    setFaceShape,
    setHairStyle(next: number) {
      if (next === cut) return;
      const replacement = createHair(material, look?.hair, next, look?.isMichiru);
      face.remove(hair);
      hair.geometry.dispose();
      hair = replacement;
      cut = next;
      fitHair?.(hair);
      face.add(hair);
    },
    blink(closure: number) {
      gaze.morphTargetInfluences![0] = closure;
    },
  };
}
