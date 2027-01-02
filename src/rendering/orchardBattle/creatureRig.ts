import type { Model, Rig } from './geometry';
import { ease } from './direction';
import { speciesMotion } from './speciesMotion';
import { bone, creaturePose, type Anatomy } from './creaturePose';

function measure({ vertices: v, parts }: Model): Anatomy {
  let x = 0,
    lo = Infinity,
    hi = -Infinity,
    front = -Infinity,
    back = Infinity;
  for (let i = 0; i < v.length; i += 9) {
    x = Math.max(x, Math.abs(v[i]!));
    lo = Math.min(lo, v[i + 1]!);
    hi = Math.max(hi, v[i + 1]!);
    front = Math.max(front, v[i + 2]!);
    back = Math.min(back, v[i + 2]!);
  }
  return {
    width: x,
    height: hi - lo,
    floor: lo,
    depth: (front - back) / 2,
    center: (front + back) / 2,
    hasArms: parts.some((p) => [5, 6, 13].includes(p.id)),
    hasFeet: parts.some((p) => p.id === 11),
  };
}

export function creatureRig(id: string, mesh: Model): Rig {
  const profile = speciesMotion(id);
  const { kind, hips, shoulders } = profile;
  const size = measure(mesh);
  const { width, height, depth, center, floor } = size;
  const quad = kind === 'quad',
    many = kind === 'crab' || kind === 'insect';
  const swim = kind === 'fish' || kind === 'swim';
  const spread = kind === 'bird' || kind === 'winged' || kind === 'insect' || swim;
  const { vertices: v, parts } = mesh;
  const joints = new Uint8Array((v.length / 9) * 4);
  const weights = new Uint8Array(joints.length);
  let vertex = 0;
  function bind(a: number, b = 0, t = 0, c = 0, u = 0, d = 0, w = 0) {
    const i = vertex * 4;
    joints[i] = a;
    joints[i + 1] = b;
    joints[i + 2] = c;
    joints[i + 3] = d;
    const wb = Math.round(t * 255),
      wc = Math.min(255 - wb, Math.round(u * 255)),
      wd = Math.min(255 - wb - wc, Math.round(w * 255));
    weights[i] = 255 - wb - wc - wd;
    weights[i + 1] = wb;
    weights[i + 2] = wc;
    weights[i + 3] = wd;
  }
  // Use the center of a whole boot, wing or arm when a sculpt is offset
  // by a long tail. A toe crossing X=0 must not bind to the opposite foot.
  const centers = parts.map(({ start }, i) => {
    let left = Infinity,
      right = -Infinity;
    const stop = parts[i + 1]?.start ?? v.length / 9;
    for (let k = start; k < stop; k++) {
      left = Math.min(left, v[k * 9]!);
      right = Math.max(right, v[k * 9]!);
    }
    return (left + right) / 2;
  });
  const sides = centers.map((cx, i) => {
    const tag = parts[i]!.id;
    if (!tag) return;
    // Matched pairs stay on their own side even if an asymmetric crest
    // or tail has pushed both feet past the origin after fitting the model.
    const pair = centers.filter((_, k) => parts[k]!.id === tag);
    if (pair.length === 2 && Math.abs(pair[0]! - pair[1]!) > width * 0.24)
      return Number(cx === Math.max(...pair));
    return Math.abs(cx) > 0.095 * width ? Number(cx > 0) : undefined;
  });
  let part = 0,
    cursor = 0;
  for (; vertex < v.length / 9; vertex++) {
    while (cursor < parts.length && parts[cursor]!.start <= vertex) part = parts[cursor++]!.id;
    const x = v[9 * vertex]! / width,
      y = (v[9 * vertex + 1]! - floor) / height,
      z = (v[9 * vertex + 2]! - center) / depth;
    const side = (part ? sides[cursor - 1] : undefined) ?? Number(x > 0),
      out = Math.abs(x);
    if (part === 1) {
      bind(bone.head);
      continue;
    }
    if (part === 2) {
      bind(bone.ears + side);
      continue;
    }
    if (part === 3 || part === 4 || part === 15) {
      const distal = id === 'iwate-izumiko' ? ease((0.9 - y) * 2) : ease((Math.max(-z, y) - 0.46) * 2.2);
      bind(bone.tail, bone.tip, part === 4 ? 1 : distal);
      continue;
    }
    if (part === 7 || part === 8) {
      bind(part === 7 ? bone.leaf : bone.eyes);
      continue;
    }
    // Wind trails and ripples stay level even when a foot or wing passes through.
    if (part === 19) {
      bind(bone.base);
      continue;
    }
    // Keep the transformation crest together, away from limb weights.
    if (part === 20) {
      bind(bone.spine);
      continue;
    }
    if (part === 18) {
      bind(bone.carry);
      continue;
    }
    if (part === 14 || part === 16 || part === 17) {
      bind(bone.hands + (part === 14 ? side : part - 16));
      continue;
    }
    if (part === 5 || part === 6 || part === 13) {
      const elbow = part === 13 ? ease((shoulders - y + 0.01) / 0.15) : 0;
      bind(bone.arms + side, bone.hands + side, elbow);
      continue;
    }
    // Each sculpted boot has a rigid sole and a short compliant shin. A
    // continuous blend across the center seam also works for uncut feet.
    const explicit = part === 11 || part === 12;
    const front = part === 12 || (!explicit && (quad || many) && z > 0);
    const hip = (front && quad ? shoulders : hips) || (explicit ? 0.18 : 0);
    const limb = side + (front ? 2 : 0);
    if (explicit || (!size.hasFeet && hip > 0 && y < hip * 1.14)) {
      const reach = explicit ? 1 : ease(out / 0.25) * (quad ? ease(Math.abs(z) / 0.24) : 1);
      const raised = id === 'okinawa-yanbaru-kakeru' && limb === 0 ? 0.15 : 0;
      const along = (y - raised) / Math.max(0.15, hip - raised);
      const bend = 1 - ease((along - 0.31) / 0.48);
      const weight = (1 - ease((along - 0.58) / 0.56)) * reach;
      const middle = many && Math.abs(z) < 0.26;
      const foot = middle ? bone.middle + side : bone.feet + limb;
      const torso = ease(y / Math.max(0.12, hip));
      bind(
        bone.base,
        foot,
        weight * bend,
        bone.thighs + limb,
        weight * (1 - bend),
        bone.spine,
        (1 - weight) * torso,
      );
      continue;
    }
    // The lower edge remains planted even when a body has no visible feet.
    const support = ease(y / Math.max(0.13, hips * 0.98));
    if (swim && z < -0.3 && id !== 'iwate-izumiko') {
      const tail = ease((-z - 0.3) / 0.38);
      const tip = ease((-z - 0.62) / 0.38);
      bind(
        bone.base,
        bone.spine,
        (1 - tail) * support,
        bone.tail,
        tail * (1 - tip) * support,
        bone.tip,
        tail * tip * support,
      );
      continue;
    }
    const head =
      kind === 'serpent'
        ? ease((y - 0.41) / 0.29)
        : quad
          ? ease((z - 0.21) / 0.34) * ease((y - 0.25) / 0.22)
          : ease((y - Math.max(0.27, hips)) / 0.22);
    if (kind === 'serpent') {
      const neck = ease((y - 0.18) / 0.35);
      bind(
        bone.base,
        bone.spine,
        support * (1 - neck),
        bone.neck,
        support * neck * (1 - head),
        bone.head,
        support * neck * head,
      );
      continue;
    }
    let arm = 0;
    if (!size.hasArms && !quad && shoulders > 0) {
      const lateral = ease((out - (spread ? 0.42 : 0.54)) / 0.4) * (1 - ease((z - 0.47) / 0.36));
      const high = spread ? 1 : 1 - ease((y - shoulders - 0.06) / 0.14);
      const low = ease((y - Math.max(0.13, hips)) / 0.12);
      arm = lateral * high * low;
    }
    if (arm > 0) {
      const hand = spread ? 0 : ease((shoulders - y) / 0.19);
      // A smooth shoulder, even at joins between different colored pieces.
      bind(
        bone.spine,
        bone.arms + side,
        arm * (1 - hand),
        bone.hands + side,
        arm * hand,
        bone.head,
        head * (1 - arm),
      );
    } else bind(bone.base, bone.spine, support * (1 - head), bone.head, support * head);
  }
  const pose = creaturePose(id, profile, size);
  const constrain = floorConstraint(v, joints, weights, size);
  return { joints, weights, pose: (frame) => (frame.still ? pose(frame) : constrain(pose(frame))) };
}

// Evaluate the underside at the toe, wing and prop extremities, not the
// entire mesh. Lift the moving chain together, leaving planted feet alone.
function floorConstraint(v: number[], j: Uint8Array, w: Uint8Array, size: Anatomy) {
  const { width, depth, center, floor, height } = size;
  const low = new Map<number, number>();
  const anchored = (id: number) =>
    id === 0 || (id >= bone.feet && id < bone.arms) || id === bone.middle || id === bone.middle + 1;
  for (let n = 0; n < v.length / 9; n++) {
    const y = v[9 * n + 1]!;
    if (y > floor + height * 0.56) continue;
    let main = 0,
      influence = 0;
    for (let k = 4 * n; k < 4 * n + 4; k++) {
      if (w[k]! > influence && !anchored(j[k]!)) {
        main = j[k]!;
        influence = w[k]!;
      }
    }
    if (!main) continue;
    const x = Math.round((11 * v[n * 9]!) / width),
      z = Math.round((11 * (v[n * 9 + 2]! - center)) / depth);
    // Preserve individual ground contacts even inside a single grid cell.
    const key = y < floor + height * 0.03 ? -n - 1 : (main * 8 + (influence >> 5)) * 1024 + x * 32 + z;
    const prev = low.get(key);
    if (prev === undefined || v[prev * 9 + 1]! > y) low.set(key, n);
  }
  const support = [...low.values()].map((n) => {
    const k = 4 * n;
    return {
      x: v[n * 9]!,
      y: v[n * 9 + 1]!,
      z: v[n * 9 + 2]!,
      bones: j.subarray(k, k + 4),
      weight: w.subarray(k, k + 4),
    };
  });
  return (palette: Float32Array) => {
    let raise = 0;
    for (const { x, y, z, bones, weight } of support) {
      let height = 0,
        total = 0;
      for (let k = 0; k < 4; k++) {
        const a = weight[k]!;
        if (!a) continue;
        const id = bones[k]!,
          i = id * 16;
        height +=
          a * (x * palette[i + 1]! + y * palette[i + 5]! + z * palette[i + 9]! + palette[i + 13]! - floor);
        if (!anchored(id)) total += a;
      }
      if (height < 0 && total) raise = Math.max(raise, -height / total);
    }
    if (raise > 0) {
      for (let i = 1; i < bone.count; i++) if (!anchored(i)) palette[i * 16 + 13]! += raise;
    }
    return palette;
  };
}
