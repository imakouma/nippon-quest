import * as T from 'three';

const box = new T.BoxGeometry();
const cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 16);
const ball = new T.SphereGeometry(0.5, 12, 8);
const paints = new Map<number, T.MeshLambertMaterial>();
type Point = [number, number, number];

// Local coordinates in each miniature use +Z for its entrance. Scenery batches
// these shapes across neighbouring map cells once the model is placed.
export class Model extends T.Group {
  part(shape: T.BufferGeometry, color: number, x: number, y: number, z: number, w = 1, h = 1, d = 1) {
    let paint = paints.get(color);
    if (!paint) {
      paint = new T.MeshLambertMaterial({ color });
      paints.set(color, paint);
    }
    const mesh = new T.Mesh(shape, paint);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    this.add(mesh);
    return mesh;
  }
  box(c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    return this.part(box, c, x, y, z, w, h, d);
  }
  oval(c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    return this.part(ball, c, x, y, z, w, h, d);
  }
  post(c: number, x: number, y: number, z: number, diameter: number, h: number) {
    return this.part(cylinder, c, x, y, z, diameter, h, diameter);
  }
  beam(c: number, from: Point, to: Point, w: number, d = w) {
    const a = new T.Vector3(...from),
      b = new T.Vector3(...to);
    const mid = a.clone().lerp(b, 0.5);
    const mesh = this.box(c, mid.x, mid.y, mid.z, w, b.distanceTo(a), d);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize());
    return mesh;
  }
  // Horizontal cross-section, for a shaped hull or a low plinth.
  deck(c: number, outline: [number, number][], base: number, h: number) {
    const profile = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)));
    const extruded = new T.ExtrudeGeometry(profile, { depth: h, bevelEnabled: false });
    extruded.rotateX(-Math.PI / 2);
    return this.part(extruded, c, 0, base, 0);
  }
}

export const glass = 0x244660,
  silver = 0xbacbd0,
  ivory = 0xfff6e3,
  slate = 0x364858;
export const sides = [-1, 1] as const;
