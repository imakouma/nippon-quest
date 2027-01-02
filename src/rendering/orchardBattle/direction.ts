import type { Vec, View } from './geometry';

export const near: Vec = [-1.8, 0, 2.1],
  far: Vec = [3.95, 0, -5.38],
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
export function battleView(
  ratio: number,
  angle: number,
  height: number,
  seconds: number,
  viewportHeight = 540,
): View {
  const narrow = clamp((1.54 - ratio) / 0.99);
  // Short landscape screens need a little more space for the two HUD columns.
  const compact = clamp((540 - viewportHeight) / 210) * clamp((ratio - 1.04) * 4);
  // Leave room under the reserves for HP on short portrait displays.
  const lift = clamp((ratio - 0.48) / 0.08) * clamp((1 - ratio) / 0.19);
  const yaw = angle + (0.12 + 0.078 * Math.sin(seconds * 0.32)) * (1 - 0.57 * narrow) - 0.19 * narrow;
  // Give the enemy room in the foreground without accumulating zoom over multiple turns.
  const reverse = (1 - Math.cos(angle)) / 2;
  const radius = 12.94 + narrow * 0.79 + 2.8 * reverse;
  return {
    eye: [
      Math.sin(yaw) * radius,
      3.51 + height + 1.4 * reverse + 3.59 * narrow + 0.15 * Math.sin(seconds * 0.44),
      Math.cos(yaw) * radius,
    ],
    focus: [
      -0.62 - 0.87 * narrow - 0.24 * compact,
      0.94 - 0.9 * narrow - 0.64 * compact - 1.95 * lift,
      -0.44,
    ],
    lens: Math.min(2.1, ratio * (1.39 + 0.86 * narrow)) * (1 - 0.16 * compact),
  };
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
