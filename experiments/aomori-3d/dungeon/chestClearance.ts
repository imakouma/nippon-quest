import * as T from 'three';
import type { DungeonPlan } from './plan';

// Trim only the protruding edge of each wall part. Keep centred rocks on their tile and other parts joined
// to its neighbours, and reserve space for the hinge behind each chest.
export function clearChests(walls: T.Group, plan: DungeonPlan, bossRadius = 0) {
  const spaces = plan.chests.map(
    ({ x, z }) => new T.Box3(new T.Vector3(x - 0.49, 0, z - 0.75), new T.Vector3(x + 0.49, 1.25, z + 0.42)),
  );
  if (bossRadius) {
    const { x, z } = plan.boss;
    spaces.push(
      new T.Box3(
        new T.Vector3(x - bossRadius, 0, z - bossRadius),
        new T.Vector3(x + bossRadius, 2, z + bossRadius),
      ),
    );
  }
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
        const cut = cuts.reduce((a, b) => (a.scale > b.scale ? a : b));
        const { axis } = cut;
        let { anchor, scale } = cut;
        if (scale <= 0) continue;
        const center = matrix.elements[axis === 'x' ? 12 : 14];
        if (Number.isInteger(center)) {
          if (center < space.min[axis]) {
            scale = (space.min[axis] - center) / (box.max[axis] - center);
            anchor = center;
          } else if (center > space.max[axis]) {
            scale = (center - space.max[axis]) / (center - box.min[axis]);
            anchor = center;
          }
        }
        fit.makeScale(axis === 'x' ? scale : 1, 1, axis === 'z' ? scale : 1);
        fit.elements[axis === 'x' ? 12 : 14] = anchor * (1 - scale);
        matrix.premultiply(fit);
        mesh.setMatrixAt(i, matrix);
      }
    }
  }
  return walls;
}
