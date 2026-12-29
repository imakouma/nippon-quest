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
  // Keep the banks and their sloping approach roads inside the miniature's parcel.
  bridgeEnds(half: number, top: number, width: number, z = 0, bend = 0, alongZ = false, offset = 0) {
    const ends: Point[] = this.userData.bridgeEnds ?? [];
    for (const sign of sides) {
      const start = half - 0.055;
      const run = Math.max(0.66, top * 1.25);
      const at = (x: number, y: number): Point =>
        alongZ ? [z, y, sign * x] : [offset + sign * x, y, z + sign * bend];
      const bank = new Model();
      bank.position.set(...at(start, 0));
      bank.rotation.y = alongZ ? (-sign * Math.PI) / 2 : sign < 0 ? Math.PI : 0;
      this.add(bank);
      // Stone abutment and grassy shoulders underneath the road surface.
      bank.box(0x887865, 0.04, top * 0.39, 0, 0.16, top * 0.78, width * 1.22);
      bank.oval(0x7b9d43, run * 0.34, top * 0.16, 0, run * 0.99, top * 0.45, width * 1.68);
      // A level gravel landing wraps the toe, even where the outer bank is offshore.
      const pad = Math.min(width, run);
      const quay = bank.post(0x847867, run - 0.12 * pad, 0.012, 0, 1, 0.074);
      quay.scale.set(1.08 * pad, 0.074, width * 1.65);
      quay.name = 'bridge-quay';
      bank.oval(0x7ba047, run - 0.12 * pad, 0.05, 0, pad * 1.07, 0.065, width * 1.63);
      bank.oval(0xe4ae68, run - 0.06 * pad, 0.081, 0, pad * 0.77, 0.042, width * 1.14);
      const grade = Math.atan2(top - 0.09, run);
      const length = Math.hypot(run, top - 0.09);
      const ramp = bank.box(0xe4ae68, run / 2, (top + 0.09) / 2 - 0.025, 0, length + 0.025, 0.06, width);
      ramp.rotation.z = -grade;
      ramp.name = 'bridge-approach';
      for (const side of sides) {
        bank.box(
          0xb89469,
          run / 2,
          (top + 0.09) / 2 - 0.044,
          side * width * 0.49,
          length,
          0.105,
          width * 0.1,
        ).rotation.z = -grade;
      }
      ends.push(at(start + run, 0));
    }
    this.userData.bridgeEnds = ends;
    return this;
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
