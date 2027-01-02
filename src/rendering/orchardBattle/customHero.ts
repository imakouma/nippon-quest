import { Color, Matrix3, Mesh, SRGBColorSpace, Vector3, type Object3D } from 'three';
import { createHaru } from '../aomoriAvatar/haru';
import type { HeroAppearance } from '../characters';
import { model } from './geometry';
import { bindHaru, haruPose } from './haruPose';

export function customHero(appearance: HeroAppearance, pose?: 'victory' | 'knockout') {
  const { root, joints, dispose } = createHaru(appearance);
  root.scale.multiplyScalar(1.24);
  root.rotation.y = 0.32;
  // Pose the avatar before baking the GPU mesh so the held weapon follows the hand.
  if (pose === 'victory') {
    const elbow = root.getObjectByName('rightElbow')!;
    elbow.parent!.rotation.x = -2.03;
    elbow.rotation.x = -0.46;
  }
  if (pose === 'knockout') {
    const waist = root.getObjectByName('head')!.parent!.parent!;
    waist.rotation.x = 0.48;
    for (const side of ['left', 'right']) {
      const ankle = root.getObjectByName(side + 'Ankle')!;
      const knee = ankle.parent!;
      const hip = knee.parent!;
      const shin = 0.94;
      const thigh = Math.asin((Math.sin(shin) * ankle.position.y) / knee.position.y);
      const drop = (Math.cos(thigh) - 1) * knee.position.y + (Math.cos(shin) - 1) * ankle.position.y;
      hip.position.y -= drop;
      hip.rotation.x = -thigh;
      knee.rotation.x = thigh + shin;
      ankle.rotation.x = -shin;
      if (side === 'left') waist.position.y -= drop * hip.parent!.scale.y;
    }
  }
  root.updateMatrixWorld(true);

  const result = bakeModel(root, bindHaru(root, joints));
  dispose();
  return result;
}

// Flatten the same Three.js assets used by the field and inventory into a battle draw.
export function bakeModel(root: Object3D, bind?: ReturnType<typeof bindHaru>) {
  const result = model();
  let count = 0;
  if (bind)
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
    if (bind) {
      let joint: Object3D | null = object;
      while (joint && !bind.ids.has(joint)) joint = joint.parent;
      if (joint) jointIds.fill(bind.ids.get(joint)!, start, start + positions.count);
    }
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
  if (bind) result.rig = { joints: jointIds, pose: haruPose(bind.skeleton) };
  return result;
}
