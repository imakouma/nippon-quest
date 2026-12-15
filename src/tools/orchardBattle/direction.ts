import type { Vec, View } from './geometry';

export const near: Vec = [-1.8, 0, 2.28],
  far: Vec = [2.82, 0, -4.2],
  trainer: Vec = [-4.52, 0, 3.45];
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
  const radius = 11.82 + narrow * 1.4 + Math.max(angle, 0) * 1.53;
  return {
    eye: [
      Math.sin(yaw) * radius,
      3.51 + height + 3.47 * narrow + 0.15 * Math.sin(seconds * 0.44),
      Math.cos(yaw) * radius,
    ],
    focus: [-0.36 - 0.56 * narrow, 1.12 - 0.23 * narrow, -0.44],
    lens: Math.min(2.1, ratio * (1.39 + 0.86 * narrow)),
  };
}
export function moveView(a: View, b: View, t: number): View {
  return { eye: blend(a.eye, b.eye, t), focus: blend(a.focus, b.focus, t), lens: mix(a.lens, b.lens, t) };
}

// Shoulder-height tracking shot. Keep left/right geography through both actors' turns.
export function actionView(ratio: number, enemy: boolean, p: number, guard = false): View {
  const narrow = clamp((1.4 - ratio) / 0.82);
  const track = guard ? 0 : ease((p - 0.24) / 0.5);
  const focus = blend(enemy ? far : near, enemy ? near : far, 0.14 + 0.72 * track);
  focus[1] = 1.02;
  const eye = blend([3.1, 1.74, 7.8], [5.38, 2.35, 6.38], enemy ? 1 - track : track);
  eye[2] += narrow * 2.1;
  return { eye, focus, lens: Math.min(2.53 + track * 0.28, ratio * 4.7) };
}
export function actionPose(p: number, hit: boolean, guard: boolean, contact = false) {
  const windup = ease(p / 0.2) * (1 - ease((p - 0.21) / 0.14));
  const jump = guard ? 0 : Math.max(0, Math.sin(Math.PI * clamp((p - 0.22) / 0.4)));
  const impact = hit && p > 0.625 && p < 0.86 ? Math.sin((Math.PI * (p - 0.625)) / 0.235) : 0;
  // The two bodies meet just before the damage cue, then spring apart.
  const dash = 0.734 * ease((p - 0.26) / 0.365) * (1 - ease((p - 0.647) / 0.353));
  const advance = (contact ? dash : 0.119 * jump) - 0.018 * windup;
  return { windup, jump, advance, impact, travel: guard || contact ? -1 : (p - 0.3) / 0.33 };
}
