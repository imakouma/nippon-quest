import { Color, Matrix3, Mesh, SRGBColorSpace, Vector3, type Object3D } from 'three';
import { createHaru } from '../aomoriAvatar/haru';
import type { HeroAppearance } from '../characters';
import { model } from './geometry';
import { bindHaru, haruPose } from './haruPose';

export function customHero(appearance: HeroAppearance) {
  const { root, joints, dispose } = createHaru(appearance);
  root.scale.multiplyScalar(1.24);
  root.rotation.y = 0.32;
  root.updateMatrixWorld(true);

  const result = model();
  const { ids, skeleton } = bindHaru(root, joints);
  let count = 0;
  root.traverse((node) => {
    if (node instanceof Mesh) count += node.geometry.getAttribute('position').count;
  });
  const jointIds = new Uint8Array(count);
  const point = new Vector3();
  const normal = new Vector3();
  const tint = new Color();
  const rgb = { r: 0, g: 0, b: 0 };
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const { geometry, matrixWorld } = object;
    const positions = geometry.getAttribute('position');
    const normals = geometry.getAttribute('normal');
    const colors = geometry.getAttribute('color');
    const normalMatrix = new Matrix3().getNormalMatrix(matrixWorld);
    const start = result.vertices.length / 9;
    // Hats, held weapons and boots move with their nearest articulated parent.
    let joint: Object3D | null = object;
    while (joint && !ids.has(joint)) joint = joint.parent;
    if (joint) jointIds.fill(ids.get(joint)!, start, start + positions.count);
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i).applyMatrix4(matrixWorld);
      normal.fromBufferAttribute(normals, i).applyNormalMatrix(normalMatrix);
      if (colors) tint.fromBufferAttribute(colors, i);
      else tint.copy(object.material.color);
      tint.getRGB(rgb, SRGBColorSpace);
      result.vertices.push(point.x, point.y, point.z, normal.x, normal.y, normal.z, rgb.r, rgb.g, rgb.b);
    }
    const indices = geometry.getIndex();
    for (let i = 0; i < (indices?.count ?? positions.count); i++)
      result.indices.push(start + (indices?.getX(i) ?? i));
  });
  dispose();
  result.rig = { joints: jointIds, pose: haruPose(skeleton) };
  return result;
}
