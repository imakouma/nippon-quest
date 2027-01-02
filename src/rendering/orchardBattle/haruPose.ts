import { Matrix4, Object3D } from 'three';
import type { createHaru } from '../aomoriAvatar/haru';
import { hipHeight, placeBoot } from '../aomoriAvatar/outfit';
import type { MotionFrame } from './motion';

// Keep only transforms after the field meshes have been uploaded. Preserve the
// intermediate groups and their scales, including those of the four body types.
export function bindHaru(root: Object3D, joints: ReturnType<typeof createHaru>['joints']) {
  const copies = new Map<Object3D, Object3D>();
  const ids = new Map<Object3D, number>();
  const bones: { node: Object3D; inverse: Matrix4 }[] = [];
  function copy(source: Object3D): Object3D {
    const prior = copies.get(source);
    if (prior) return prior;
    const node = new Object3D().copy(source, false);
    if (source.parent) copy(source.parent).add(node);
    copies.set(source, node);
    return node;
  }
  function bind(source: Object3D) {
    const node = copy(source);
    ids.set(source, bones.push({ node, inverse: source.matrixWorld.clone().invert() }));
    return node;
  }
  const waist = bind(joints.waist);
  const head = bind(joints.head);
  const limbs = joints.limbs.map(({ side, arm, leg }) => ({
    side,
    spread: arm.shoulder.rotation.z,
    shoulder: bind(arm.shoulder),
    elbow: bind(arm.elbow),
    wrist: bind(arm.wrist),
    hip: bind(leg.hip),
    knee: bind(leg.knee),
    ankle: bind(leg.ankle),
  }));
  return { ids, skeleton: { root: copy(root), bones, waist, head, limbs } };
}

export function haruPose({ root, bones, waist, head, limbs }: ReturnType<typeof bindHaru>['skeleton']) {
  const legScale = waist.position.y / hipHeight;
  const transform = new Matrix4();
  const palette = new Float32Array((bones.length + 1) * 16);
  for (let i = 0; i <= bones.length; i++) transform.toArray(palette, i * 16);
  const still = palette.slice();
  return (frame: MotionFrame) => {
    if (frame.still) return still;
    const { time, windup, strike, cast, guard, hurt, dodge, down, level, command, enter } = frame;
    const { sweep = 0, overhead = 0, thrust = 0, sip = 0, offer = 0 } = frame;
    const victory = frame.victory * (1 - level);
    const stride = frame.moving * Math.sin(frame.phase);
    const passing = frame.moving * Math.cos(frame.phase);
    const breath = Math.sin(time * 2.84) * (1 - down);
    const reach = strike + 0.6 * cast + 0.35 * command;
    const cheer = victory + 0.75 * level;
    const recoil = hurt + 0.7 * dodge;
    const bend = 16 * windup + 13 * reach + 23 * guard + 17 * dodge + 42 * down + 8 * enter;
    const height = hipHeight - 6 - bend - 5 * stride ** 2 + 1.6 * breath;
    const advance = 14 * reach - 8 * windup - 9 * recoil;
    const twist =
      0.31 * sweep - 0.42 * thrust + 0.47 * strike - 0.43 * windup + 0.25 * command + 0.19 * dodge;

    waist.position.set(4 * passing + 8 * dodge, height * legScale, advance);
    waist.rotation.set(
      0.05 + 0.2 * reach + 0.13 * guard - 0.24 * recoil + 0.59 * down - 0.12 * cheer,
      twist + 0.08 * stride,
      -0.32 * dodge + 0.11 * hurt - 0.06 * strike,
    );
    // Counter-turn the head so the gaze stays on the opponent through the swing.
    head.rotation.set(
      -0.08 - 0.29 * sip - 0.1 * reach + 0.15 * guard + 0.19 * down - 0.12 * cheer + 0.015 * breath,
      -0.68 * twist - 0.06 * stride,
      0.12 * dodge - 0.08 * hurt,
    );

    for (const leg of limbs) {
      const { shoulder, elbow, wrist, side, spread, hip } = leg;
      const right = side < 0;
      // Transfer weight to the leading boot. Only the passing foot lifts.
      const lift = Math.max(0, side * passing) ** 2 * 18 + (right ? windup * 13 : 10 * enter);
      const step = 15 + 16 * strike + 7 * guard;
      hip.position.z = advance;
      placeBoot(leg, height, side * (step + 31 * stride) - advance, 0, lift);

      // Draw the weapon back on the right, then bring it forward with the torso.
      // The off hand opens for spells and folds across the chest to guard.
      const swing = right ? strike + command : 0;
      const liftArm = right
        ? 1.98 * overhead + 0.84 * windup + 1.38 * swing + 2.07 * victory
        : 0.17 * victory;
      const open = (right ? 0.48 : 1.12) * cast + 1.82 * level + (right ? 0 : 0.87 * sip + 1.34 * offer);
      shoulder.rotation.set(
        -0.09 + 0.37 * stride * side - liftArm - open - 0.88 * guard + 0.27 * hurt + 0.09 * down,
        (right ? 0 : -0.58 * sip - 0.22 * offer) +
          0.52 * swing +
          (right ? 0.62 * sweep - 0.48 * thrust : 0) -
          0.28 * side * guard +
          0.22 * side * windup,
        spread + side * (0.28 * windup + 0.16 * recoil + 0.2 * cheer - 0.31 * swing - 0.39 * guard),
        'YXZ',
      );
      // Turn the forearm to align the blade at contact and lift it clear of the face.
      const flex = 0.28 + 0.035 * breath + 0.8 * windup + 0.75 * guard + 0.34 * cast + 0.1 * level;
      elbow.rotation.x =
        (right ? 0.14 * thrust - 0.44 * overhead : -1.41 * sip - 0.23 * offer) -
        flex +
        0.19 * (swing + down) +
        0.1 * stride * side;
      elbow.rotation.y = right ? 0.3 * command + 0.85 * cast + 1.06 * guard + 1.24 * cheer : 0;
      wrist.rotation.set(
        0.08 * passing * side + 0.2 * (swing + cast) + 0.3 * guard + 0.6 * cheer,
        right ? 0.22 * swing + 0.3 * cast + 0.5 * guard + 0.86 * victory + 0.4 * level : -0.18 * cast,
        right
          ? -0.55 * thrust +
              0.42 * sweep +
              0.14 * windup +
              0.66 * swing +
              0.3 * guard +
              0.6 * cast +
              0.8 * cheer
          : -0.23 * cast,
      );
    }
    root.updateMatrixWorld(true);
    for (let i = 0; i < bones.length; i++) {
      const { node, inverse } = bones[i]!;
      transform.multiplyMatrices(node.matrixWorld, inverse).toArray(palette, (i + 1) * 16);
    }
    return palette;
  };
}
