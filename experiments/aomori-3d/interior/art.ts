import * as T from 'three';
import type { Scenery } from '../scenery';

const cube = new T.BoxGeometry();
const round = new T.SphereGeometry(0.5, 12, 8);
const cylinders = new Map<string, T.CylinderGeometry>();

// The same primitives are batched across the entire room. Model coordinates are local to each footprint.
export class RoomArt {
  constructor(
    readonly stage: Pick<Scenery, 'put'>,
    private readonly x = 0,
    private readonly z = 0,
    private readonly y = 0,
  ) {}
  box = (
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ry = 0,
    rz = 0,
    rx = 0,
  ) => {
    this.stage.put(cube, color, x + this.x, y + this.y, z + this.z, w, h, d, rz, ry, rx);
  };
  oval = (
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ry = 0,
    rz = 0,
    rx = 0,
  ) => {
    this.stage.put(round, color, x + this.x, y + this.y, z + this.z, w, h, d, rz, ry, rx);
  };
  cylinder = (
    color: number,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    top = r,
    rx = 0,
    rz = 0,
    sides = 12,
  ) => {
    const scale = Math.max(r, top);
    const key = [r / scale, top / scale, sides].join('/');
    let shape = cylinders.get(key);
    if (!shape) {
      shape = new T.CylinderGeometry(top / scale, r / scale, 1, sides);
      cylinders.set(key, shape);
    }
    this.stage.put(shape, color, x + this.x, y + this.y, z + this.z, scale, h, scale, rz, 0, rx);
  };
}
