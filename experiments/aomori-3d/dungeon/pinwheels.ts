import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// The raised fold catches the light separately from the underside of each paper blade.
function paper(colors: number[]) {
  const vertices: number[] = [];
  const shades: number[] = [];
  const pin = new T.Vector3(0, 0, 0.15);
  const axis = new T.Vector3(0, 0, 1);
  for (let i = 0; i < 4; i++) {
    const turn = (x: number, y: number, z: number) =>
      new T.Vector3(x, y, z).applyAxisAngle(axis, (i * Math.PI) / 2);
    const tip = turn(0.77, 0.63, -0.04);
    const edge = turn(-0.12, 0.78, 0);
    const ridge = turn(0.11, 0.5, 0.36);
    const face = new T.Color(colors[i]!);
    for (const [a, b, c, color] of [
      [pin, tip, ridge, face],
      [ridge, tip, edge, face.clone().lerp(new T.Color(0xfff6dc), 0.42)],
      [pin, ridge, edge, new T.Color(0xffedc3)],
    ] as const) {
      for (const v of [a, b, c]) {
        vertices.push(v.x, v.y, v.z);
        shades.push(color.r, color.g, color.b);
      }
    }
  }
  const shape = new T.BufferGeometry();
  shape.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  shape.setAttribute('color', new T.Float32BufferAttribute(shades, 3));
  shape.computeVertexNormals();
  return shape;
}

export function memorial() {
  const root = new T.Group();
  const parts: T.BufferGeometry[] = [];
  function add(shape: T.BufferGeometry, tint: number, x: number, y: number, z: number) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    const color = new T.Color(tint);
    const rgb = new Float32Array(g.getAttribute('position').count * 3);
    for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i);
    g.setAttribute('color', new T.BufferAttribute(rgb, 3));
    parts.push(g.translate(x, y, z));
  }

  // Keep the front of the event tile clear for the player.
  add(new RoundedBoxGeometry(0.48, 0.13, 0.31, 1, 0.035), 0x676177, 0, 0.065, -0.31);
  add(new RoundedBoxGeometry(0.38, 0.65, 0.24, 2, 0.115), 0x9d9799, 0, 0.435, -0.31);
  for (const side of [-1, 0, 1]) {
    const petal = new T.SphereGeometry(1, 8, 5).scale(0.019, 0.065, 0.007);
    add(petal.rotateZ(-side * 0.75), 0x5b576b, side * 0.048, side ? 0.53 : 0.562, -0.19);
  }
  add(new RoundedBoxGeometry(0.404, 0.092, 0.268, 2, 0.04).rotateZ(-0.07), 0xe63828, 0, 0.37, -0.31);
  for (const side of [-1, 1]) {
    const tail = new T.BoxGeometry(0.066, 0.17, 0.022).rotateZ(side * 0.34);
    add(tail, side < 0 ? 0xb51b27 : 0xf44b28, 0.078 + side * 0.036, 0.299, -0.163);
  }
  add(new T.DodecahedronGeometry(0.062), 0xff5935, 0.078, 0.371, -0.157);

  const sheet = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  function wheel(x: number, y: number, z: number, size: number, colors: number[]) {
    add(new T.CylinderGeometry(0.012, 0.017, y, 7), 0xe9bb70, x, y / 2, z);
    const rotor = new T.Mesh(paper(colors), sheet);
    rotor.position.set(x, y, z + 0.018);
    rotor.scale.setScalar(size);
    rotor.rotation.set(-0.55, -x * 0.55, 0, 'YXZ');
    root.add(rotor);
    add(new T.SphereGeometry(0.027, 8, 5), 0xffce50, x, y + 0.018, z + 0.047);
    return rotor;
  }
  const left = wheel(-0.322, 1.02, -0.24, 0.16, [0xed315b, 0x22d4d0, 0xff9b21, 0x3985ff]);
  const right = wheel(0.323, 0.82, -0.21, 0.138, [0x64d8ec, 0xfc5055, 0x7ed262, 0xffb32b]);
  const tablet = new T.Mesh(mergeGeometries(parts), new T.MeshLambertMaterial({ vertexColors: true }));
  tablet.castShadow = tablet.receiveShadow = true;
  root.add(tablet);
  return {
    root,
    animate(seconds: number) {
      const breeze = seconds * 0.78 + 0.29 * Math.sin(seconds * 2.2);
      left.rotation.z = breeze;
      right.rotation.z = 0.53 + breeze * 1.26;
    },
  };
}
