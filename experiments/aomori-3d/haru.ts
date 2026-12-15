import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NQ } from '../../src/rendering/palette';

// The walking sheet is tinted at runtime. Use the same NQ-48 swatches as the first
// hair, complexion and jacket in characters.ts, including the cream hood and tan shorts.
const skin = NQ.cream;
const jacket = NQ.red;
const fleece = NQ.paper;
const hair = NQ.hairBrown;
const sides = [-1, 1] as const;
type Point = [number, number, number];
type Tint = THREE.ColorRepresentation;

// Bake the paint and transforms into one mesh per moving part.
function sculpt(material: THREE.Material) {
  const pieces: THREE.BufferGeometry[] = [];

  function add(shape: THREE.BufferGeometry, color: Tint, at: Point, roll = 0, yaw = 0) {
    const geometry = shape.index ? shape.toNonIndexed() : shape;
    geometry
      .rotateZ(roll)
      .rotateY(yaw)
      .translate(...at);
    const tint = new THREE.Color(color);
    const count = geometry.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) tint.toArray(colors, i * 3);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    pieces.push(geometry);
  }

  function oval(color: Tint, at: Point, radii: Point, roll = 0, yaw = 0) {
    add(new THREE.SphereGeometry(1, 12, 8).scale(...radii), color, at, roll, yaw);
  }

  function box(color: Tint, at: Point, size: Point, radius: number, roll = 0) {
    add(new RoundedBoxGeometry(...size, 1, radius), color, at, roll);
  }

  // Each lock follows the silhouette of the corresponding clump on the walk sheet.
  // The swept sections narrow to a point at the cheek, nape or tip of the cowlick.
  function lock(color: Tint, root: Point, bend: Point, tip: Point, radius: number) {
    const arc = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(...root),
      new THREE.Vector3(...bend),
      new THREE.Vector3(...tip),
    );
    const segments = 10;
    const ring = 10;
    const shape = new THREE.TubeGeometry(arc, segments, 1, ring, false);
    const positions = shape.getAttribute('position');
    const offset = new THREE.Vector3();
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const center = arc.getPointAt(t);
      const width = radius * Math.sqrt(4 * t * (1 - t)) * (1 - t * t);
      for (let j = 0; j <= ring; j++) {
        const index = i * (ring + 1) + j;
        offset.fromBufferAttribute(positions, index).sub(center).multiplyScalar(width).add(center);
        positions.setXYZ(index, offset.x, offset.y, offset.z);
      }
    }
    shape.computeVertexNormals();
    add(shape, color, [0, 0, 0]);
  }

  function finish(parent: THREE.Object3D, pivot: Point) {
    const mesh = new THREE.Mesh(mergeGeometries(pieces), material);
    mesh.receiveShadow = true;
    mesh.position.set(...pivot);
    parent.add(mesh);
    return mesh;
  }

  return { oval, box, lock, finish };
}

export function createHaru() {
  const root = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84 });
  const coat = sculpt(paint);
  coat.box(jacket, [0, 0.65, 0], [0.47, 0.414, 0.34], 0.095);
  coat.box(NQ.brick, [0, 0.472, 0], [0.475, 0.066, 0.35], 0.03);
  coat.box(NQ.beige, [0, 0.639, 0.172], [0.168, 0.348, 0.029], 0.014);
  for (const side of sides) {
    coat.box(jacket, [side * 0.142, 0.625, 0.155], [0.144, 0.367, 0.095], 0.037, side * 0.23);
    coat.box(NQ.bark, [0, 0.637, side * 0.206], [0.071, 0.535, 0.033], 0.013, 0.78);
  }
  coat.oval(NQ.beige, [0, 0.766, -0.182], [0.332, 0.195, 0.181]);
  coat.oval(fleece, [0, 0.834, -0.09], [0.368, 0.147, 0.294]);
  for (const side of sides)
    coat.oval(fleece, [side * 0.151, 0.818, 0.142], [0.192, 0.093, 0.147], side * 0.33);
  coat.oval(NQ.bark, [0, 0.768, 0.251], [0.098, 0.096, 0.038]);
  coat.oval(NQ.gold, [0, 0.768, 0.269], [0.079, 0.079, 0.038]);
  coat.oval(NQ.amber, [0, 0.768, 0.302], [0.037, 0.037, 0.014]);
  const body = coat.finish(root, [0, 0, 0]);

  const bag = sculpt(paint);
  bag.box(NQ.bark, [0, -0.112, 0], [0.254, 0.25, 0.195], 0.067);
  bag.box(0x96502c, [0, -0.086, -0.039], [0.25, 0.156, 0.169], 0.053);
  bag.box(NQ.brown, [0, -0.13, -0.108], [0.067, 0.126, 0.035], 0.015);
  bag.oval(NQ.gold, [0, -0.133, -0.132], [0.029, 0.031, 0.012]);
  const satchel = bag.finish(body, [0.213, 0.602, -0.181]);
  satchel.rotation.y = -0.78;

  const head = sculpt(paint);
  const eyes = sculpt(paint);
  head.oval(skin, [0, -0.032, 0.063], [0.396, 0.335, 0.34]);
  head.oval(0x372420, [0, 0.079, -0.081], [0.461, 0.403, 0.392]);
  head.oval(hair, [0, 0.188, -0.027], [0.465, 0.338, 0.431]);
  for (const side of sides) {
    head.oval(skin, [side * 0.378, -0.107, 0.074], [0.06, 0.089, 0.064]);
    head.oval(NQ.skinMid, [side * 0.408, -0.104, 0.107], [0.029, 0.046, 0.027]);
    head.oval(0xffae83, [side * 0.227, -0.142, 0.316], [0.055, 0.023, 0.013], 0, side * 0.56);
    head.oval(0x804533, [side * 0.023, -0.179, 0.367], [0.027, 0.008, 0.01], side * 0.28);
    const x = side * 0.147;
    eyes.oval(0x2f1a18, [x, 0, 0.377], [0.055, 0.097, 0.021], 0, side * 0.33);
    eyes.oval(0x824126, [x, -0.019, 0.39], [0.041, 0.063, 0.015], 0, side * 0.33);
    eyes.oval(NQ.orange, [x, -0.058, 0.397], [0.028, 0.017, 0.01], 0, side * 0.33);
    eyes.oval(NQ.white, [x - 0.012, 0.042, 0.398], [0.018, 0.022, 0.01]);
    eyes.oval(0x341d19, [x, 0.075, 0.388], [0.068, 0.017, 0.014], side * 0.12, side * 0.33);

    // Sideburns, two kicked-out tufts over each ear and a layered back silhouette.
    head.lock(
      hair,
      [side * 0.19, 0.34, 0.134],
      [side * 0.424, 0.185, 0.234],
      [side * 0.339, -0.165, 0.23],
      0.138,
    );
    head.lock(
      0x694027,
      [side * 0.15, 0.426, 0.008],
      [side * 0.316, 0.243, 0.139],
      [side * 0.61, 0.192, 0.124],
      0.165,
    );
    head.lock(
      hair,
      [side * 0.29, 0.26, -0.087],
      [side * 0.399, 0.024, -0.083],
      [side * 0.597, -0.037, -0.055],
      0.164,
    );
    head.lock(
      0x492f21,
      [side * 0.32, 0.157, -0.119],
      [side * 0.394, -0.1, -0.227],
      [side * 0.471, -0.201, -0.13],
      0.134,
    );
    head.lock(
      hair,
      [side * 0.24, 0.219, -0.255],
      [side * 0.26, 0.035, -0.412],
      [side * 0.34, -0.247, -0.33],
      0.17,
    );
    head.lock(
      0x654029,
      [side * 0.065, 0.393, -0.21],
      [side * 0.164, 0.117, -0.512],
      [side * 0.095, -0.288, -0.334],
      0.194,
    );
    head.lock(
      hair,
      [side * 0.064, 0.368, 0.134],
      [side * 0.258, 0.276, 0.32],
      [side * 0.344, 0.003, 0.331],
      0.148,
    );
  }
  head.lock(0x71492d, [-0.022, 0.437, 0.087], [-0.162, 0.324, 0.378], [-0.302, 0.103, 0.37], 0.177);
  head.lock(0x653e24, [0.104, 0.445, 0.115], [0.083, 0.309, 0.439], [0.262, 0.14, 0.388], 0.154);
  head.lock(hair, [-0.142, 0.358, 0.181], [-0.084, 0.275, 0.473], [0.079, -0.023, 0.431], 0.156);
  head.lock(0x694228, [0.012, 0.41, 0.01], [-0.078, 0.774, -0.01], [0.246, 0.668, -0.065], 0.071);
  head.lock(hair, [0.023, 0.448, -0.01], [0.115, 0.66, -0.05], [0.279, 0.566, -0.112], 0.06);
  const face = head.finish(body, [0, 1.193, 0]);
  const gaze = eyes.finish(face, [0, -0.062, 0]);

  const limbs = sides.map((side) => {
    const sleeve = sculpt(paint);
    sleeve.oval(jacket, [0, -0.116, 0], [0.105, 0.178, 0.112]);
    sleeve.box(NQ.brick, [0, -0.199, 0], [0.187, 0.069, 0.198], 0.031);
    sleeve.box(fleece, [0, -0.245, 0], [0.207, 0.09, 0.203], 0.039);
    sleeve.oval(NQ.brown, [0, -0.321, 0.011], [0.089, 0.086, 0.092]);
    sleeve.oval(skin, [-side * 0.05, -0.333, 0.06], [0.052, 0.05, 0.051]);
    const arm = sleeve.finish(body, [side * 0.235, 0.762, 0.032]);
    arm.rotation.z = side * 0.29;
    const pants = sculpt(paint);
    pants.box(NQ.sand, [0, -0.082, 0], [0.23, 0.203, 0.285], 0.049);
    pants.box(NQ.beige, [0, -0.157, 0], [0.234, 0.055, 0.287], 0.025);
    pants.oval(skin, [0, -0.216, 0], [0.079, 0.099, 0.085]);
    pants.box(NQ.bark, [0, -0.336, 0.007], [0.192, 0.195, 0.201], 0.049);
    pants.box(NQ.brown, [0, -0.367, 0.061], [0.207, 0.141, 0.302], 0.062);
    pants.box(NQ.tan, [0, -0.263, 0], [0.21, 0.054, 0.219], 0.024);
    pants.box(0x30201e, [0, -0.428, 0.057], [0.218, 0.055, 0.314], 0.026);
    const leg = pants.finish(root, [side * 0.128, 0.455, 0]);
    return { arm, leg, side };
  });

  function animate(elapsedSeconds: number, walkPhase: number, moving: boolean) {
    const stride = moving ? Math.sin(walkPhase) : 0;
    const bounce = stride * stride;
    const breath = Math.sin(elapsedSeconds * 2.7);
    body.position.y = moving ? 0.036 * bounce : 0.009 * breath;
    body.rotation.y = 0.083 * stride;
    face.rotation.x = -0.35 + (moving ? 0.047 * bounce : 0.018 * breath);
    face.rotation.z = 0.044 * stride;
    satchel.rotation.x = 0.27 * stride;
    gaze.scale.y = Math.min(1, 0.08 + Math.abs((elapsedSeconds % 3.9) - 3.65) * 13);
    for (const { arm, leg, side } of limbs) {
      arm.rotation.x = 0.69 * stride * side - 0.1;
      leg.rotation.x = -0.61 * stride * side;
      leg.position.y = 0.455 + 0.058 * Math.max(0, stride * side);
    }
  }
  animate(0, 0, false);
  return { root, animate };
}
