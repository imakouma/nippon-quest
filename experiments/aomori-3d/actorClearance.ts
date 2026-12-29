import * as T from 'three';

// A full turn sweeps a circle. Include the maximum horizontal shear of the idle pose.
export function turningRadius(model: T.Mesh) {
  const p = model.geometry.getAttribute('position');
  let radius = 0;
  for (let i = 0; i < p.count; i++)
    radius = Math.max(radius, Math.hypot(p.getX(i), p.getZ(i)) + 0.032 * Math.abs(p.getY(i)));
  return radius;
}

function nearby(scenery: readonly T.Object3D[], x: number, y: number, z: number, range: number) {
  const near = new T.Box3(
    new T.Vector3(x - range, y + 0.015, z - range),
    new T.Vector3(x + range, y + 1.96, z + range),
  );
  const obstacles: T.Box3[] = [];
  const matrix = new T.Matrix4(),
    box = new T.Box3();
  for (const group of scenery)
    group.traverse((part) => {
      if (!(part instanceof T.InstancedMesh)) return;
      if (!part.boundingBox) part.computeBoundingBox();
      if (!near.intersectsBox(part.boundingBox!)) return;
      if (!part.geometry.boundingBox) part.geometry.computeBoundingBox();
      for (let i = 0; i < part.count; i++) {
        part.getMatrixAt(i, matrix);
        box.copy(part.geometry.boundingBox!).applyMatrix4(matrix);
        if (near.intersectsBox(box)) obstacles.push(box.clone());
      }
    });
  return obstacles;
}

// Run once when the boss appears. Keep the interaction tile and the feet at their original height.
export function placeBoss(model: T.Mesh, scenery: readonly T.Object3D[], props: readonly T.Box3[] = []) {
  const { x, y, z } = model.position;
  const radius = turningRadius(model);
  const obstacles = nearby(scenery, x, y, z, radius + 0.5);
  for (const box of props) {
    if (box.max.y > y && box.min.y < y + 1.96) obstacles.push(box);
  }
  function room(a: number, b: number) {
    let space = radius + 0.015;
    for (const { min, max } of obstacles) {
      space = Math.min(
        space,
        Math.hypot(Math.max(min.x - a, a - max.x, 0), Math.max(min.z - b, b - max.z, 0)),
      );
    }
    return space - 0.015;
  }
  let best = room(x, z);
  if (best >= radius - 1e-6) return;
  let score = best;
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) {
      const a = x + i * 0.1,
        b = z + j * 0.1;
      const size = room(a, b);
      const value = size - 0.12 * Math.hypot(a - x, b - z);
      if (value > score) {
        score = value;
        best = size;
        model.position.set(a, y, b);
      }
    }
  if (best > 0) {
    const scale = Math.min(1, best / radius);
    model.scale.set(scale, Math.sqrt(scale), scale);
  }
}

// The widest hat and swinging hands reach just over half a tile. Push the
// visual pose away from nearby facades without changing the NPC's conversation tile.
export function residentPlacement(world: T.Object3D) {
  const cache = new Map<string, T.Box3[]>();
  return (position: T.Vector3) => {
    const x = Math.round(position.x),
      z = Math.round(position.z),
      key = x + ',' + z;
    let boxes = cache.get(key);
    if (!boxes) {
      boxes = nearby([world], x, 0, z, 1.4).filter((b) => b.max.y > 0.31);
      cache.set(key, boxes);
    }
    for (const b of boxes) {
      const dx = position.x - T.MathUtils.clamp(position.x, b.min.x, b.max.x);
      const dz = position.z - T.MathUtils.clamp(position.z, b.min.z, b.max.z);
      const d = Math.hypot(dx, dz);
      if (d > 0 && d < 0.52) {
        position.x += dx * (0.52 / d - 1);
        position.z += dz * (0.52 / d - 1);
      }
    }
  };
}
