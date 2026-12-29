import * as T from 'three';
import type { DungeonPlan } from './plan';

// Trim only the protruding edge of each wall part. Keep the far edge joined
// to its neighbours, and reserve space for the hinge behind each chest.
export function clearChests(walls: T.Group, plan: DungeonPlan) {
  const spaces = plan.chests.map(
    ({ x, z }) => new T.Box3(new T.Vector3(x - 0.49, 0, z - 0.75), new T.Vector3(x + 0.49, 1.25, z + 0.42)),
  );
  const matrix = new T.Matrix4(),
    fit = new T.Matrix4(),
    box = new T.Box3();
  for (const mesh of walls.children) {
    if (!(mesh instanceof T.InstancedMesh)) continue;
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      for (const space of spaces) {
        box.copy(mesh.geometry.boundingBox).applyMatrix4(matrix);
        if (!space.intersectsBox(box)) continue;
        const cuts = (['x', 'z'] as const).flatMap((axis) => {
          const size = box.max[axis] - box.min[axis];
          return [
            { axis, anchor: box.min[axis], scale: (space.min[axis] - box.min[axis]) / size },
            { axis, anchor: box.max[axis], scale: (box.max[axis] - space.max[axis]) / size },
          ];
        });
        const { axis, anchor, scale } = cuts.reduce((a, b) => (a.scale > b.scale ? a : b));
        if (scale <= 0) continue;
        fit.makeScale(axis === 'x' ? scale : 1, 1, axis === 'z' ? scale : 1);
        fit.elements[axis === 'x' ? 12 : 14] = anchor * (1 - scale);
        matrix.premultiply(fit);
        mesh.setMatrixAt(i, matrix);
      }
    }
  }
  return walls;
}
