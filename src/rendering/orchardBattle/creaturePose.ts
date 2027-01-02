import { Euler, Matrix4 } from 'three';
import type { MotionFrame } from './motion';
import type { SpeciesMotion } from './speciesMotion';

const { cos, sin, max, min, PI } = Math;
// Index 0 stays at the bind position. Existing explicit sculpt tags take
// precedence over continuous weights (important for swords, eyes and toes).

export interface Anatomy {
  width: number;
  height: number;
  depth: number;
  floor: number;
  center: number;
  hasArms: boolean;
  hasFeet: boolean;
}

export const bone = {
  base: 0,
  spine: 1,
  feet: 2,
  thighs: 6,
  arms: 10,
  hands: 12,
  head: 14,
  tail: 15,
  tip: 16,
  ears: 17,
  leaf: 19,
  eyes: 20,
  middle: 21,
  neck: 23,
  carry: 24,
  count: 25,
} as const;

// All joints use model-space pivots. Their matrices also drive the field
// skeleton, so a change of renderer never changes a character's handedness.
export function creaturePose(id: string, profile: SpeciesMotion, size: Anatomy) {
  const { kind, style, hips, shoulders, speed, stride } = profile;
  const { height: h, width: w, depth: d, center: z, floor, hasArms } = size;
  const quad = kind === 'quad',
    heavy = kind === 'heavy',
    rooted = kind === 'tree';
  const snake = kind === 'serpent',
    fish = kind === 'fish' || kind === 'swim';
  const wings = kind === 'bird' || kind === 'winged' || kind === 'insect';
  const float = !hips && (fish || wings || kind === 'hover');
  const ember = id === 'iwate-kagurabi',
    water = id === 'iwate-izumiko';
  const coil = id.startsWith('aomori-boss-tsugaru-no-nushi') || id === 'aomori-hachiro-ryu';
  const slash = style === 'slash',
    slam = style === 'slam',
    spin = style === 'spin';
  const peck = style === 'peck',
    bite = style === 'bite',
    lash = style === 'lash';
  const palette = new Float32Array(16 * bone.count);
  const matrices = Array.from({ length: bone.count }, () => new Matrix4());
  const angles = new Euler();
  const turn = new Matrix4();
  const rotated = new Matrix4();
  function joint(
    index: number,
    parent: number,
    x: number,
    y: number,
    z: number,
    pitch = 0,
    yaw = 0,
    roll = 0,
    dx = 0,
    dy = 0,
    dz = 0,
    sy = 1,
  ) {
    const m = matrices[index]!.makeRotationFromEuler(angles.set(pitch, yaw, roll, 'YXZ'));
    const a = m.elements;
    a[4]! *= sy;
    a[5]! *= sy;
    a[6]! *= sy;
    m.setPosition(
      x + dx - x * a[0]! - y * a[4]! - z * a[8]!,
      y + dy - x * a[1]! - y * a[5]! - z * a[9]!,
      z + dz - x * a[2]! - y * a[6]! - z * a[10]!,
    );
    if (parent) m.premultiply(matrices[parent]!);
  }

  return (f: MotionFrame) => {
    const { time, phase, moving, windup, guard, hurt, dodge, down, level, enter } = f;
    const t = time * speed,
      breath = sin(t * (heavy ? 2.1 : 3.12)),
      step = sin(phase) * moving;
    const cheer = f.victory + level;
    const strike = style === 'cast' ? 0 : f.strike;
    const cast = style === 'cast' ? f.cast + f.strike : f.cast;
    const load = windup + guard * 0.66 + enter * 0.32;
    const tension = strike + cast;
    const reach = stride * (heavy ? 0.83 : 1);
    const torso = bone.spine;
    const hop = max(0, cos(phase * 2)) * moving;
    const rise = float ? 0.045 * (1 + sin(t * 2.55)) : kind === 'bounce' ? 0.11 * hop : 0;
    const pitch =
      (0.052 * moving -
        0.125 * windup +
        0.118 * guard +
        0.148 * strike -
        0.144 * hurt -
        0.04 * cast +
        0.08 * enter +
        0.16 * down -
        0.06 * cheer) *
      reach;
    const twist = slash
      ? 0.29 * windup - 0.4 * strike
      : spin
        ? -0.45 * windup + 0.66 * strike
        : lash
          ? 0.31 * windup - 0.37 * strike
          : 0.047 * step;
    const sway = snake ? 0.063 * sin(t * 2.44) : rooted ? 0.023 * sin(1.87 * t) : 0.025 * step;
    const swim = fish ? sin(t * 3.8 + moving * phase) * 0.067 : 0;
    const lift = h * (rise + 0.026 * hop + 0.054 * cheer - 0.043 * load + 0.009 * breath - 0.028 * hurt);
    const sy = 1 - 0.2 * down - 0.055 * guard + 0.024 * cast - 0.045 * (slam ? strike : 0);
    joint(
      torso,
      0,
      0,
      floor + h * max(0.12, hips),
      z,
      pitch,
      (spin ? 0 : twist) + swim,
      sway - 0.115 * dodge + 0.076 * hurt + 0.09 * down,
      0.095 * dodge,
      lift,
      0.05 * strike,
      sy,
    );
    // A serpentine neck travels one beat behind the coil. The muzzle can snap
    // forward without detaching the teeth, crown or whiskers.
    joint(
      bone.neck,
      torso,
      0,
      floor + 0.34 * h,
      z,
      -0.082 * windup + 0.105 * strike,
      0.032 * sin(t * 2.3),
      0.065 * sin(t * 2.44 - 1.1) - 0.1 * (lash ? strike : 0),
    );
    const muzzle = quad ? z + d * 0.31 : z;
    const snap = peck ? 0.26 : bite ? 0.215 : style === 'ram' ? 0.12 : 0.036;
    joint(
      bone.head,
      snake ? bone.neck : torso,
      0,
      ember ? 0.86 : floor + h * (quad ? 0.42 : 0.55),
      muzzle,
      0.028 * sin(t * 2.85 - 0.32) + snap * strike - 0.082 * load - 0.079 * hurt - 0.078 * cheer,
      -twist * (spin ? 0 : quad || snake ? 0.36 : 0.12) + 0.026 * sin(t * 1.63),
      -0.022 * step - 0.035 * cast,
    );

    // Diagonal pairs alternate support. The height curve is flat at both
    // ends of contact and the planted sole stays parallel to the floor.
    for (let i = 0; i < 4; i++) {
      const front = i > 1;
      const offset = i === 0 || i === 3 ? 0 : PI;
      const swing = sin(phase + offset),
        flight = max(0, cos(phase + offset)) ** 2;
      const leg = (front && quad ? shoulders : hips) || 0.18;
      const stepLength = min(0.19, leg * h * 0.62) * reach;
      const paw = front && quad ? max(0, strike - guard) : 0;
      const lead = i === 1 && !quad ? 0.145 * strike : 0;
      const offsetZ = id === 'okinawa-yanbaru-kakeru' ? (i === 0 ? 0.32 : -0.32) * moving : 0;
      const dz = stepLength * moving * swing + lead * reach + paw * 0.14 + offsetZ;
      // Yanbaru Kakeru is sculpted at the top of its recovery step. Bring
      // that raised foot to the floor as the opposite one takes off.
      const raised = id === 'okinawa-yanbaru-kakeru' && i === 0 ? (0.268 * h) / 1.8 : 0;
      const dy = min(0.157, leg * h * 0.48) * flight * moving * reach + paw * 0.072 - raised * moving;
      joint(bone.feet + i, 0, 0, 0, 0, 0, 0, 0, 0, dy, dz);
      joint(
        bone.thighs + i,
        0,
        0,
        floor + leg * h,
        z + (quad ? (front ? 0.42 : -0.42) * d : 0),
        (-0.37 * dz) / (leg * h),
        0,
        0,
        0,
        0.46 * dy,
        0.34 * dz,
      );
      if (i < 2)
        joint(
          bone.middle + i,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0.106 * max(0, swing) ** 2 * moving,
          -0.116 * cos(phase + offset) * moving,
        );
    }
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? -1 : 1;
      const shoulder = h * (shoulders || (coil ? 0.62 : 0.45)) + floor;
      const rootX = s * w * (wings ? 0.38 : fish ? 0.49 : 0.47);
      let up = 0,
        turn = 0,
        spread = 0;
      if (wings || fish || coil) {
        const rate = kind === 'insect' ? 23 : water ? 4.8 : fish ? 4.03 : coil ? 3.14 : 5.9;
        const flap = sin(t * rate) + 0.18 * sin(2 * t * rate - 0.6);
        spread =
          s *
          ((water ? 0.18 : coil ? 0.08 : 0.19) * flap +
            0.14 * moving * flap -
            0.16 * windup +
            0.28 * tension +
            0.22 * cheer -
            0.32 * down);
        turn = -s * 0.115 * sin(t * rate - 0.85);
        up = 0.035 * cos(t * rate);
      } else {
        const main = i === 1;
        const liftHand = (slash && main ? 1.2 : slam ? 0.76 : 0.39) * strike;
        up =
          s * step * 0.42 -
          0.41 * guard -
          0.48 * cast -
          0.59 * cheer -
          liftHand +
          0.38 * windup +
          0.13 * hurt;
        turn = s * (0.13 * guard + 0.24 * strike - 0.056 * windup);
        spread =
          s * (0.034 * breath + 0.064 * moving + 0.23 * cast + 0.34 * cheer + 0.14 * hurt - 0.08 * guard);
      }
      const reachFactor = hasArms ? 1 : wings ? 0.66 : 0.45;
      joint(
        bone.arms + i,
        torso,
        rootX,
        shoulder,
        z,
        up * reachFactor,
        turn * reachFactor,
        spread * reachFactor,
      );
      const wrist = slash && i === 1 ? 0.35 * strike - 0.23 * load : -0.23 * guard - 0.11 * cast;
      joint(
        bone.hands + i,
        bone.arms + i,
        s * w * 0.62,
        shoulder - h * 0.098,
        z + 0.12,
        wrist * reachFactor,
        s * 0.11 * strike,
        -s * 0.08 * guard,
      );
      joint(
        bone.ears + i,
        bone.head,
        s * 0.34,
        1.76,
        0.41,
        0.11 * sin(t * 4.4 + i * 0.34) - 0.19 * load - 0.14 * hurt,
        0,
        s * 0.055 * cos(t * 4),
      );
    }
    // A scroll held in both hands has one axis, even across the center line.
    joint(
      bone.carry,
      torso,
      0,
      h * shoulders,
      z,
      -0.21 * guard - 0.17 * tension,
      0,
      0,
      0,
      0.046 * cast,
      0.051 * strike,
    );
    const swish = t * (fish ? 4.5 : 3.84);
    joint(
      bone.tail,
      torso,
      coil ? 0.56 : 0,
      water ? 0.92 : coil ? 0.26 : h * 0.38,
      coil ? -0.107 : water ? -0.24 : z - 0.35 * d,
      0.08 * step,
      0.17 * sin(swish) + 0.16 * strike,
      0.17 * sin(swish - 0.54),
    );
    joint(
      bone.tip,
      bone.tail,
      0,
      ember ? 1.43 : h * 0.3,
      z - 0.65 * d,
      0.063 * sin(swish - 1.1),
      0.26 * sin(swish - 1.2),
      0.098 * sin(swish - 0.93),
      0,
      ember ? 0.056 * sin(t * 11) : 0,
      0,
    );
    joint(
      bone.leaf,
      bone.head,
      0,
      floor + 0.8 * h,
      z,
      0.15 * step + 0.17 * strike,
      0,
      0.107 * sin(t * 3.1) + 0.16 * hurt,
    );
    joint(
      bone.eyes,
      bone.head,
      0,
      0.944,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      1 - 0.92 * max(0, 1 - Math.abs((time % 4.86) - 2.2) / 0.103),
    );
    // Round bodies spin around the planted center; their lower rim and
    // painted eyes must turn at the same rate as the upper surface.
    if (spin) turn.makeRotationY(twist);
    for (let i = 0; i < matrices.length; i++) {
      const m = matrices[i]!;
      if (f.still) m.identity();
      (spin && !f.still ? rotated.multiplyMatrices(turn, m) : m).toArray(palette, 16 * i);
    }
    return palette;
  };
}
