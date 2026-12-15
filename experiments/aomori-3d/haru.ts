import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const skin = 0xffc28d;
const jacket = 0x146576;
const fleece = 0xffecca;
const leather = 0x914523;
const hair = 0x542e29;
const ink = 0x301e24;
const sides = [-1, 1] as const;
type Point = [number, number, number];

// Bake the paint and transforms into one mesh per moving part.
function sculpt(material: THREE.Material) {
  const pieces: THREE.BufferGeometry[] = [];

  function add(shape: THREE.BufferGeometry, color: number, at: Point, roll = 0, yaw = 0) {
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

  function oval(color: number, at: Point, radii: Point, roll = 0, yaw = 0) {
    add(new THREE.SphereGeometry(1, 16, 10).scale(...radii), color, at, roll, yaw);
  }

  function box(color: number, at: Point, size: Point, radius: number, roll = 0) {
    add(new RoundedBoxGeometry(...size, 2, radius), color, at, roll);
  }

  // A swept, tapered tip gives each lock a distinct curved silhouette.
  function lock(color: number, at: Point, radii: Point, bend: number, roll = 0) {
    const shape = new THREE.SphereGeometry(1, 12, 10);
    const points = shape.getAttribute('position');
    for (let index = 0; index < points.count; index++) {
      const t = (1 - points.getY(index)) / 2;
      const taper = 1 - t * t;
      points.setX(index, points.getX(index) * taper + bend * t * t);
      points.setZ(index, points.getZ(index) * taper);
    }
    shape.computeVertexNormals();
    add(shape.scale(...radii), color, at, roll);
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
  coat.box(jacket, [0, 0.58, 0], [0.44, 0.39, 0.33], 0.1);
  coat.box(0x104858, [0, 0.415, 0], [0.45, 0.07, 0.34], 0.035);
  coat.oval(fleece, [0, 0.75, -0.05], [0.326, 0.141, 0.29]);
  coat.oval(0xeeb24b, [0, 0.687, 0.19], [0.055, 0.056, 0.037]);
  for (const side of sides) {
    coat.box(leather, [0, 0.56, side * 0.167], [0.062, 0.48, 0.026], 0.012, 0.85);
  }
  coat.box(0x6b3424, [0.208, 0.426, -0.106], [0.216, 0.212, 0.222], 0.05, 0.09);
  coat.box(0xbb642e, [0.216, 0.471, -0.106], [0.228, 0.133, 0.244], 0.04, 0.09);
  coat.oval(0xffbc4e, [0.328, 0.444, -0.106], [0.015, 0.03, 0.03]);
  const body = coat.finish(root, [0, 0, 0]);

  const head = sculpt(paint);
  head.oval(skin, [0, -0.035, 0.07], [0.38, 0.323, 0.335]);
  head.oval(0x3e2323, [0, 0.045, -0.084], [0.421, 0.387, 0.36]);
  const eyes = sculpt(paint);
  for (const side of sides) {
    head.oval(skin, [side * 0.369, -0.081, 0.066], [0.06, 0.082, 0.06]);
    head.oval(0xff8d78, [side * 0.227, -0.117, 0.327], [0.059, 0.028, 0.011], 0, side * 0.61);
    eyes.oval(ink, [side * 0.145, 0, 0.378], [0.046, 0.081, 0.021], 0, side * 0.32);
    eyes.oval(0xffffff, [side * 0.142 - 0.011, 0.033, 0.397], [0.015, 0.018, 0.007]);
    head.oval(0x943f39, [side * 0.021, -0.16, 0.38], [0.028, 0.009, 0.009], side * 0.29);
    head.lock(hair, [side * 0.336, 0.121, 0.165], [0.134, 0.26, 0.168], side * 0.07, side * 0.08);
    head.lock(hair, [side * 0.325, 0.078, -0.132], [0.134, 0.193, 0.181], side * 0.84, side * 0.42);
    head.lock(hair, [side * 0.171, 0.015, -0.284], [0.196, 0.292, 0.143], side * 0.46, side * 0.16);
  }
  head.oval(hair, [0, 0.149, -0.014], [0.424, 0.304, 0.402]);
  head.lock(0x653727, [-0.123, 0.247, 0.277], [0.227, 0.239, 0.149], -0.76, -0.32);
  head.lock(0x6b3b2d, [0.126, 0.255, 0.266], [0.228, 0.233, 0.151], 0.8, 0.35);
  head.lock(0x734131, [0.026, 0.239, 0.32], [0.16, 0.214, 0.146], -0.33, 0.23);
  head.lock(hair, [0.006, 0.453, -0.011], [0.087, 0.126, 0.084], -1.85, Math.PI - 0.24);
  const face = head.finish(body, [0, 1.119, 0]);
  const gaze = eyes.finish(face, [0, -0.051, 0]);

  const limbs = sides.map((side) => {
    const sleeve = sculpt(paint);
    sleeve.oval(jacket, [0, -0.1, 0], [0.098, 0.157, 0.104]);
    sleeve.box(fleece, [0, -0.191, 0], [0.179, 0.08, 0.186], 0.037);
    sleeve.oval(skin, [0, -0.258, 0.009], [0.075, 0.078, 0.078]);
    const arm = sleeve.finish(body, [side * 0.226, 0.684, 0.045]);
    arm.rotation.z = side * 0.28;

    const pants = sculpt(paint);
    pants.box(0x293c52, [0, -0.069, 0], [0.194, 0.194, 0.26], 0.042);
    pants.oval(skin, [0, -0.185, 0], [0.073, 0.095, 0.085]);
    pants.box(leather, [0, -0.303, 0.038], [0.181, 0.151, 0.269], 0.063);
    pants.box(0xbc7235, [0, -0.251, 0], [0.178, 0.062, 0.185], 0.026);
    pants.box(0x48292a, [0, -0.375, 0.038], [0.184, 0.05, 0.276], 0.024);
    const leg = pants.finish(root, [side * 0.112, 0.4, 0]);
    return { arm, leg, side };
  });

  function animate(elapsedSeconds: number, walkPhase: number, moving: boolean) {
    const stride = moving ? Math.sin(walkPhase) : 0;
    const lift = moving ? Math.cos(walkPhase) : 0;
    const breath = Math.sin(elapsedSeconds * 2.7);
    body.position.y = moving ? 0.032 * stride ** 2 : 0.009 * breath;
    body.rotation.y = 0.08 * stride;
    face.rotation.x = -0.275 + (moving ? 0.045 * stride ** 2 : 0.022 * breath);
    face.rotation.z = 0.048 * stride;
    gaze.scale.y = Math.min(1, 0.08 + Math.abs((elapsedSeconds % 3.9) - 3.65) * 13);
    for (const { arm, leg, side } of limbs) {
      arm.rotation.x = 0.67 * stride * side - 0.1;
      leg.rotation.x = -0.62 * stride * side;
      leg.position.y = 0.4 + 0.077 * Math.max(0, lift * side);
    }
  }

  animate(0, 0, false);
  return { root, animate };
}
