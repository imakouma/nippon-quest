import { skillTarget } from '../../core/battle/commandEvaluation';
import type { Skill } from '../../core/content/schemas';
import { ease } from './direction';
import type { MotionFrame } from './geometry';
export type { MotionFrame } from './geometry';

export const restFrame: Readonly<MotionFrame> = {
  time: 0,
  phase: 0,
  moving: 0,
  windup: 0,
  strike: 0,
  cast: 0,
  guard: 0,
  hurt: 0,
  dodge: 0,
  down: 0,
  victory: 0,
  level: 0,
  enter: 0,
  command: 0,
  still: false,
};

export type Action = 'idle' | 'strike' | 'cast' | 'guard' | 'hurt' | 'miss' | 'command' | 'release';

export function attackCue(
  skill: Pick<Skill, 'targetType' | 'effect'> | undefined,
  heroAttacks: boolean,
  defending: boolean,
  didMiss: boolean,
) {
  const target = skill && skillTarget(skill);
  const hostile = !defending && target !== 'self' && target !== 'party';
  const action: Action = defending
    ? 'guard'
    : !skill
      ? 'strike'
      : !heroAttacks && hostile && skill.effect === 'damage'
        ? 'release'
        : 'cast';
  return { action, projectile: hostile && (!!skill || heroAttacks), missed: hostile && didMiss };
}

// In normalized battle time, contact is at 5/8. Follow-through and recovery
// finish inside the existing event so they never delay input or damage.
export function battleMotion(p: number, action: Action): MotionFrame {
  const a = { ...restFrame };
  if (p <= 0 || p >= 1) return a;
  const pulse = (start: number, peak: number, release: number, end: number) =>
    ease((p - start) / (peak - start)) * (1 - ease((p - release) / (end - release)));
  switch (action) {
    case 'strike':
      a.windup = pulse(0, 0.21, 0.31, 0.55);
      a.strike = pulse(0.39, 0.615, 0.65, 0.98);
      break;
    case 'release':
      // An elemental skill launches at 30%, well before projectile contact.
      a.windup = pulse(0, 0.12, 0.16, 0.29);
      a.strike = pulse(0.16, 0.3, 0.36, 0.74);
      break;
    case 'cast':
      a.windup = pulse(0, 0.14, 0.21, 0.32);
      a.cast = pulse(0.16, 0.32, 0.63, 0.95);
      break;
    case 'guard':
      a.guard = pulse(0, 0.2, 0.72, 1);
      break;
    case 'hurt':
      a.hurt = pulse(0.621, 0.716, 0.74, 1);
      break;
    case 'miss':
      a.dodge = pulse(0.38, 0.596, 0.66, 0.95);
      break;
    case 'command':
      a.command = pulse(0.035, 0.28, 0.44, 0.85);
      break;
  }
  return a;
}

export type ActorSlot = 'hero' | 'enemy' | number;

export function performanceCues() {
  const entries = new Map<ActorSlot, number>();
  const falls = new Map<ActorSlot, number>();
  let win = -Infinity;
  let levelUp = -Infinity;
  let levelTarget: ActorSlot = 'hero';
  let start: number | undefined;

  function sample(slot: ActorSlot, now: number, still: boolean, p = -1, action: Action = 'idle') {
    if (still) return { ...restFrame, still: true };
    start ??= now;
    const fallen = falls.has(slot);
    const frame = battleMotion(p, fallen ? 'idle' : action);
    const age = now - (entries.get(slot) ?? start);
    frame.time = now * 0.001 + (typeof slot === 'number' ? 0.63 * slot : 0);
    frame.enter = fallen ? 0 : Math.sin(Math.PI * Math.min(1, Math.max(0, age / 550)));
    frame.down = ease((now - (falls.get(slot) ?? Infinity)) / 345);
    if (slot !== 'enemy' && !fallen) {
      const progress = (now - win) / 1080;
      frame.victory = ease(progress * 5) * (1 - ease((progress - 0.61) / 0.39));
      if (slot === levelTarget) {
        const up = (now - levelUp) / 930;
        frame.level = ease(up * 4) * (1 - ease((up - 0.54) / 0.46));
        frame.victory *= 1 - frame.level;
      }
    }
    return frame;
  }
  return {
    sample,
    arrive(slot: ActorSlot) {
      entries.set(slot, performance.now());
      falls.delete(slot);
    },
    fall(slot: ActorSlot) {
      falls.set(slot, performance.now());
    },
    victory() {
      win = performance.now();
    },
    level(slot: ActorSlot) {
      levelTarget = slot;
      levelUp = performance.now();
    },
    reset() {
      win = levelUp = -Infinity;
      start = undefined;
      entries.clear();
      falls.clear();
    },
  };
}
