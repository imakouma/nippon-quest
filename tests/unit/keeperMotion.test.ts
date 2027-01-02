import { Box3, InstancedMesh, Matrix4, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { services } from '../../experiments/aomori-3d/interior/doorsteps';
import { createKeepers } from '../../experiments/aomori-3d/interior/keeperMotion';
import { residentSpots } from '../../experiments/aomori-3d/interior/residents';
import { townMaps, type TownId } from '../../experiments/aomori-3d/interior/towns';

test('all shopkeepers greet nearby visitors with a matching hand, grounded feet and room for the counter', () => {
  for (const costume of services) {
    const { root, animate } = createKeepers('aomori', [{ x: 6, z: 1, costume }]);
    const wrist = root.getObjectByName('rightWrist')!;
    const ankle = root.getObjectByName('leftAnkle')!;
    const rest = wrist.getWorldPosition(new Vector3());
    const heel = ankle.getWorldPosition(new Vector3());
    animate(0, 6, 7, false);
    for (let i = 1; i <= 30; i++) animate(i / 30, 6, 3, false);
    expect(wrist.getWorldPosition(new Vector3()).distanceTo(rest)).toBeGreaterThan(0.09);
    expect(ankle.getWorldPosition(new Vector3()).distanceTo(heel)).toBeLessThan(1e-5);
    const bounds = new Box3();
    const part = new Box3();
    const matrix = new Matrix4();
    for (const mesh of root.children) {
      if (!(mesh instanceof InstancedMesh)) continue;
      mesh.geometry.computeBoundingBox();
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        bounds.union(part.copy(mesh.geometry.boundingBox!).applyMatrix4(matrix));
      }
    }
    expect(bounds.min.y).toBeCloseTo(0, 5);
    expect(bounds.max.z).toBeLessThan(1.55);
    animate(3, 6, 3, true);
    expect(wrist.getWorldPosition(new Vector3()).distanceTo(rest)).toBeLessThan(1e-5);
  }
});

test('the same joint hierarchy serves all 47 towns, batching residents by shape', () => {
  for (const town of Object.keys(townMaps) as TownId[]) {
    const spots = residentSpots(town);
    const { root, animate } = createKeepers(town, spots);
    animate(1, 0, 0, false);
    expect(root.children.filter((node) => node instanceof InstancedMesh).length).toBeLessThan(22);
    expect(root.getObjectsByProperty('name', 'leftWrist')).toHaveLength(spots.length);
    expect(root.getObjectsByProperty('name', 'rightKnee')).toHaveLength(spots.length);
  }
});
