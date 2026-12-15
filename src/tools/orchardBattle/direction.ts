import type { Vec, View } from './geometry';

export const near: Vec = [-1.9, 0, 2.45],
  far: Vec = [3.85, 0, -4.71],
  trainer: Vec = [-5.23, 0, 3.3];
export const clamp = (n: number) => Math.max(0, Math.min(1, n));
export const ease = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const blend = (a: Vec, b: Vec, t: number): Vec => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
];

// Compose for the phone's horizontal field of view, then open up the view vertically.
export function battleView(ratio: number, angle: number, height: number, seconds: number): View {
  const narrow = clamp((1.54 - ratio) / 0.99);
  const yaw = (0.12 + angle + 0.078 * Math.sin(seconds * 0.32)) * (1 - 0.57 * narrow) - 0.19 * narrow;
  const radius = 12.94 + narrow * 0.79 + Math.max(angle, 0) * 1.53;
  return {
    eye: [
      Math.sin(yaw) * radius,
      3.51 + height + 3.59 * narrow + 0.15 * Math.sin(seconds * 0.44),
      Math.cos(yaw) * radius,
    ],
    focus: [-0.62 - 0.87 * narrow, 0.94 - 0.39 * narrow, -0.44],
    lens: Math.min(2.1, ratio * (1.39 + 0.86 * narrow)),
  };
}
export function moveView(a: View, b: View, t: number): View {
  return { eye: blend(a.eye, b.eye, t), focus: blend(a.focus, b.focus, t), lens: mix(a.lens, b.lens, t) };
}

// Shoulder-height tracking shot. Keep left/right geography through both actors' turns.
export function actionView(ratio: number, enemy: boolean, p: number, guard = false): View {
  const narrow = clamp((1.4 - ratio) / 0.82);
  const track = guard ? 0 : ease((p - 0.24) / (0.5 - 0.068 * narrow));
  const inset = 0.14 - 0.053 * narrow;
  const focus = blend(enemy ? far : near, enemy ? near : far, mix(inset, 1 - inset, track));
  focus[1] = 1.02;
  const eye = blend([3.38, 1.78, 8.3], [6.24, 2.43, 6.8], enemy ? 1 - track : track);
  eye[2] += narrow * 2.1;
  return { eye, focus, lens: Math.min(2.53 + track * 0.28, ratio * 4.29) };
}
// Preserve the distance between the bodies at impact when changing their starting positions.
const contactAdvance = 1 - 2.11 / Math.hypot(far[0] - near[0], far[2] - near[2]);

export function actionPose(p: number, hit: boolean, guard: boolean, contact = false) {
  const windup = ease(p / 0.2) * (1 - ease((p - 0.21) / 0.14));
  const jump = guard ? 0 : Math.max(0, Math.sin(Math.PI * clamp((p - 0.22) / 0.4)));
  const impact = hit && p > 0.625 && p < 0.86 ? Math.sin((Math.PI * (p - 0.625)) / 0.235) : 0;
  // The two bodies meet just before the damage cue, then spring apart.
  const dash = contactAdvance * ease((p - 0.26) / 0.365) * (1 - ease((p - 0.647) / 0.353));
  const advance = (contact ? dash : 0.119 * jump) - 0.018 * windup;
  return { windup, jump, advance, impact, travel: guard || contact ? -1 : (p - 0.3) / 0.33 };
}
