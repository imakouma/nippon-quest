import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NQ } from '../palette';

export type XYZ = [number, number, number];
export const gearPalette = Object.fromEntries(
  Object.entries(NQ).map(([key, hex]) => [key, Number.parseInt(hex.slice(1), 16)]),
) as Record<keyof typeof NQ, number>;
const fabric = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.87 });

// Work in the front view's pixel coordinates, measured up from the soles.
// Bake each rigid set of surfaces to one draw call, keeping the pivots free to move.
export function gearPart(detailed = false) {
  const pieces: T.BufferGeometry[] = [];
  function add(shape: T.BufferGeometry, color: number, at: XYZ, roll = 0, yaw = 0) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    g.rotateZ(roll)
      .rotateY(yaw)
      .translate(...at);
    const tint = new T.Color(color);
    const rgb = new Float32Array(g.getAttribute('position').count * 3);
    for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i);
    g.setAttribute('color', new T.BufferAttribute(rgb, 3));
    pieces.push(g);
  }
  function oval(color: number, at: XYZ, radii: XYZ, roll = 0, yaw = 0) {
    add(new T.SphereGeometry(1, detailed ? 16 : 12, detailed ? 10 : 8).scale(...radii), color, at, roll, yaw);
  }
  function box(color: number, at: XYZ, size: XYZ, r: number, roll = 0, yaw = 0) {
    add(new RoundedBoxGeometry(...size, detailed ? 2 : 1, r), color, at, roll, yaw);
  }
  function rod(color: number, from: XYZ, to: XYZ, radius: number, tipRadius = radius) {
    const start = new T.Vector3(...from);
    const axis = new T.Vector3(...to).sub(start);
    const shape = new T.CylinderGeometry(tipRadius, radius, axis.length(), 8);
    const midpoint = start.addScaledVector(axis, 0.5);
    shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize()));
    add(shape, color, midpoint.toArray());
  }
  function finish(parent?: T.Object3D, pivot: XYZ = [0, 0, 0]) {
    const mesh = new T.Mesh(mergeGeometries(pieces), fabric);
    mesh.receiveShadow = true;
    mesh.position.set(...pivot);
    parent?.add(mesh);
    return mesh;
  }
  return { add, oval, box, rod, finish };
}
