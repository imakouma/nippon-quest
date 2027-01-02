import { ease, far, mix, trainer } from './direction';
import { model, type Vec } from './geometry';

export const strikes = ['slash', 'jump', 'cross', 'thrust', 'spin'] as const;
export type Strike = (typeof strikes)[number];
export const walkMs = { hero: 650, partner: 800, step: 120, escape: 450 } as const;

// Command changes can interrupt the previous step. Continue from the current foot position.
export function battleBlocking(intro: boolean) {
  let start = intro ? Infinity : -Infinity;
  let from = 0,
    to = 0,
    since = 0,
    escape = 0;
  const stepAt = (now: number) => mix(from, to, ease((now - since) / walkMs.step));
  return {
    enter(now = performance.now()) {
      start = now;
    },
    step(on: boolean, now = performance.now()) {
      from = stepAt(now);
      to = Number(on);
      since = now;
    },
    leave(progress: number) {
      escape = progress;
    },
    reset() {
      start = -Infinity;
      from = to = escape = 0;
    },
    // Keep the faster cadence until a frame has actually drawn the final position.
    moving(lastFrame: number, still: boolean) {
      return (
        !still &&
        ((Number.isFinite(start) && lastFrame < start + walkMs.partner) ||
          (from !== to && lastFrame < since + walkMs.step))
      );
    },
    at(now: number, still: boolean) {
      const elapsed = now - start;
      const run = still ? 0 : ease((escape - 0.12) / 0.88);
      const walk = (duration: number) => (still ? 0 : 1 - ease(elapsed / duration));
      const arrival = walk(walkMs.hero),
        follow = walk(walkMs.partner);
      const step = still ? 0 : stepAt(now);
      return {
        hero: -6 * arrival - 12 * run,
        partner: -10 * follow - 12 * run,
        turn: still ? 0 : -3.52 * ease(escape / 0.26),
        step,
        running: run,
        hidden: escape >= 1,
      };
    },
  };
}

const distance = Math.hypot(trainer[0] - far[0], trainer[2] - far[2]);

// The first cross-cut is a windup for the second. The damage event remains a single hit.
export function bladeMotion(kind: Strike, p: number) {
  const jump = kind === 'jump',
    spin = kind === 'spin',
    thrust = kind === 'thrust';
  const close = ease((p - 0.12) / 0.335) * (1 - ease((p - 0.66) / 0.32));
  const beat = ease((p - 0.51) / 0.115) * (1 - ease((p - 0.625) / 0.145));
  const first = kind === 'cross' ? ease((p - 0.36) / 0.11) * (1 - ease((p - 0.48) / 0.075)) : 0;
  const airborne = ease((p - 0.24) / 0.21) * (1 - ease((p - 0.45) / 0.175));
  const follow = ease((p - 0.44) / 0.245) * (1 - ease((p - 0.69) / 0.235));
  const trail = Math.max(first, beat);
  return {
    advance: close * (1 - (thrust ? 2.58 : 2.13) / distance) + (thrust ? 0.064 * beat : 0),
    lift: jump ? 1.65 * airborne : 0,
    turn: spin
      ? 2 * Math.PI * ease((p - 0.34) / 0.285)
      : thrust
        ? -0.27 * beat
        : jump
          ? 0
          : 0.58 * (follow - first),
    overhead: jump ? airborne : 0,
    sweep: thrust || jump ? 0 : kind === 'cross' ? first - follow : follow,
    thrust: thrust ? beat : 0,
    trail,
    first,
  };
}

// Taper both edges of the weapon's wake in local +Z. The camera can orbit through the sweep.
export function bladeTrail(kind: Strike) {
  const mesh = model();
  if (kind === 'thrust') {
    mesh.rod('#ffbc59', [0, 0, 0], [0, 0, 3], 0.23, 0.01);
    mesh.rod('#fffbe2', [0, 0, 0.7], [0, 0, 3.15], 0.2, 0.01);
    return mesh;
  }
  const spin = kind === 'spin';
  const tilt = kind === 'cross' ? 0.83 : kind === 'jump' ? Math.PI / 2 : 0.14;
  const color = spin ? '#ffb238' : kind === 'jump' ? '#72d8ff' : kind === 'cross' ? '#95eaff' : '#ffca55';
  function point(t: number, inset: number): Vec {
    const a = (t - 0.5) * (spin ? 5.95 : 2.48);
    const r = 2.36 - inset * Math.sin(Math.PI * t);
    return [r * Math.sin(a) * Math.cos(tilt), r * Math.sin(a) * Math.sin(tilt) * 0.59, r * Math.cos(a)];
  }
  for (let i = 0; i < 32; i++) {
    const a = i / 32,
      b = (i + 1) / 32;
    for (const [edge, inside, tint] of [
      [0, 0.12, '#ffffe4'],
      [0.12, 0.36, color],
    ] as const) {
      mesh.face(tint, point(a, edge), point(b, edge), point(b, inside), point(a, inside));
    }
  }
  return mesh;
}
