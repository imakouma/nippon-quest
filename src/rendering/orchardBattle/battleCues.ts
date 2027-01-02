import { offeringModel, handPosition, showOffering, type Offering } from './battleOffering';
import { NQ as p } from '../palette';
import { blend, clamp, ease, far, near, trainer } from './direction';
import { model, type Model, type Vec } from './geometry';
import type { Mesh, Object3D } from './renderer';
import { timing } from './effectTiming';
import { sealDuration, sealPose, talisman } from './talisman';
import { loop } from './westBosses/parts';

export type BattleCue =
  | Offering
  | { kind: 'aim' }
  | { kind: 'throw'; id: string }
  | { kind: 'resolve'; success: boolean; shakes: number }
  | { kind: 'join' }
  | { kind: 'phase'; change: () => void }
  | {
      kind: 'heal' | 'attackUp' | 'guardUp' | 'weaken' | 'scan' | 'stop';
      target: 'player' | 'enemy' | number;
    };

const { PI, cos, sin } = Math;
const resting: Vec = [far[0] - 0.1, 0.73, far[2] + 0.25];

function cueLength(cue: BattleCue) {
  switch (cue.kind) {
    case 'aim':
      return timing.warning;
    case 'gift':
      return 850;
    case 'drink':
      return 680;
    case 'throw':
      return timing.throw;
    case 'resolve':
      return sealDuration(cue.shakes, cue.success);
    case 'join':
      return timing.join;
    case 'phase':
      return timing.phase;
    case 'heal':
      return timing.heal;
    case 'scan':
      return 350;
    case 'stop':
      return 240;
    default:
      return 390;
  }
}

type Animate = (ms: number, run: (p: number) => void) => Promise<void>;

export function battleCues(upload: (m: Model) => Mesh, animate: Animate, reduced: MediaQueryList) {
  const cache = new Map<string, Mesh>();
  function get(key: string, make: (m: Model) => void) {
    const old = cache.get(key);
    if (old) return old;
    const m = model();
    make(m);
    const mesh = upload(m);
    cache.set(key, mesh);
    return mesh;
  }
  let seal: Mesh | undefined;
  let active: BattleCue | undefined;
  let warned = false;
  let t = 0;
  let size = 1,
    joined = 0,
    light = 0,
    gesture = 0;

  function reset() {
    warned = false;
    active = seal = undefined;
    t = light = gesture = joined = 0;
    size = 1;
  }

  async function play(cue: BattleCue) {
    const duration = cueLength(cue);
    if (cue.kind === 'aim') warned = true;
    if ((cue.kind === 'drink' || cue.kind === 'gift') && !cache.has(cue.id))
      cache.set(cue.id, upload(offeringModel(cue)));
    if (cue.kind === 'throw') {
      if (!cache.has(cue.id)) cache.set(cue.id, upload(talisman(cue.id)));
      seal = cache.get(cue.id);
    }
    if (cue.kind === 'resolve' && !seal && !cue.success) return;
    active = cue;
    t = 0;
    let changed = false;
    await animate(duration, (progress) => {
      t = progress;
      switch (cue.kind) {
        case 'throw':
          gesture = reduced.matches ? 0 : sin(t * PI);
          size = 1 - ease((t - 0.69) / 0.31);
          light = 1 - size;
          break;
        case 'resolve':
          if (seal) size = sealPose(t * duration, cue.shakes, cue.success).size;
          light = 1 - size;
          break;
        case 'join':
          joined = reduced.matches ? 1 : ease(t);
          size = seal ? ease(t * 1.92) : 1;
          light = 1 - ease(t);
          break;
        case 'phase':
          if (!changed && t * duration >= timing.shake) {
            cue.change();
            changed = true;
          }
          light = reduced.matches ? 0 : 0.82 * sin(PI * t);
          break;
      }
    });
    if ((cue.kind === 'resolve' && !cue.success) || cue.kind === 'join') seal = undefined;
    active = undefined;
    gesture = light = 0;
  }

  function draw(objects: Object3D[], seat: (index: number) => Vec | undefined) {
    const cue = active;
    if (!cue && !seal && !warned) return;
    const u = reduced.matches ? 0.5 : t;
    const arc = sin(PI * u);
    function add(mesh: Mesh, origin: Vec, r: number, yaw = 0, material = 4) {
      if (r > 0.001) objects.push({ mesh, origin, scale: [r, r, r], yaw, material });
    }
    function ring(pos: Vec, r: number, color: string) {
      add(
        get('rim' + color, (m) => loop(m, color, 0, 0, 0, 1, 0.028, 'y')),
        pos,
        r,
      );
    }
    function glints(pos: Vec, progress: number, color: string, radius: number) {
      const mesh = get('star' + color, (m) => {
        for (const s of [-1, 1]) {
          m.rod(color, [0, 0, 0], [0.79 * s, 0, 0], 0.25, 0.01, 5);
          m.rod(color, [0, 0, 0], [0, 1.28 * s, 0], 0.26, 0.01, 5);
        }
      });
      for (let i = 0; i < 10; i++) {
        const a = i * PI * 0.2;
        const r = radius * (0.45 + 0.55 * ease(progress));
        add(
          mesh,
          [pos[0] + cos(a) * r, pos[1] + 0.18 + (1 + (i % 3) * 0.41) * progress, pos[2] + sin(a) * r],
          0.173 * sin(progress * PI),
        );
      }
    }
    if (warned) {
      const lock = cue?.kind === 'aim' ? ease(u * 1.8) : 1;
      const r = 1.59 - 0.63 * lock;
      ring([trainer[0], 0.06, trainer[2]], r, p.vermilion);
      ring([trainer[0], 0.06, trainer[2]], r + 0.14, p.cream);
      const pointer = get('aim', (m) => m.rod(p.vermilion, [0, 0.35, 0], [0, 0, 0], 0.19, 0.01, 4));
      for (let j = 0; j < 4; j++) {
        const angle = (j * PI) / 2;
        add(pointer, [trainer[0] + cos(angle) * r, 0.09, trainer[2] + sin(angle) * r], 1, angle);
      }
      if (cue?.kind === 'aim') return;
    }
    if (seal) {
      const flight = cue?.kind === 'throw';
      const motion =
        cue?.kind === 'resolve' ? sealPose(t * cueLength(cue), cue.shakes, cue.success) : undefined;
      const rock = reduced.matches ? 0 : (motion?.wobble ?? 0);
      const opening =
        cue?.kind === 'join' ? joined : cue?.kind === 'resolve' && !cue.success ? motion!.reveal : 0;
      const origin =
        flight && !reduced.matches
          ? blend([trainer[0] + 0.56, 1.76, trainer[2]], resting, u)
          : ([...resting] as Vec);
      if (flight && !reduced.matches) origin[1] += 2.23 * arc;
      origin[0] += 0.32 * rock;
      origin[1] += 0.24 * Math.abs(rock);
      // A sphere of light closes around the target; the actual item remains a paper seal.
      const sphere = (flight ? ease((t - 0.69) / 0.31) : 1) * (1 - opening);
      const orb = get('orb', (m) => {
        m.ell(p.gold, 0, 0, 0, 0.649, 0.649, 0.649, 0, 0, 0, 16);
        for (const axis of ['x', 'y'] as const) loop(m, p.cream, 0, 0, 0, 0.65, 0.032, axis);
      });
      add(orb, origin, sphere, rock, 2);
      const card: Vec = [origin[0], origin[1], origin[2] + 0.635 * sphere];
      add(
        seal,
        card,
        (flight ? 0.61 + 0.39 * u : 1) * (1 - opening),
        flight && !reduced.matches ? u * PI * 4 : rock * 1.7,
        2,
      );
      if (!flight) {
        ring([origin[0], 0.1, origin[2]], 0.71 + Math.abs(rock) * 0.47, p.cream);
        if (cue?.kind === 'resolve' && motion!.reveal > 0)
          glints(resting, reduced.matches ? 0.5 : motion!.reveal, cue.success ? p.gold : p.ice, 1.38);
      }
    }
    if (!cue) return;
    if (cue.kind === 'phase' || cue.kind === 'join' || cue.kind === 'throw') {
      const pos = cue.kind === 'join' ? blend(far, near, joined * 0.62) : far;
      const time = cue.kind === 'throw' ? clamp((u - 0.58) / 0.42) : u;
      const color = cue.kind === 'phase' ? p.vermilion : p.gold;
      glints(pos, time, color, 1.56);
      ring([pos[0], 0.1 + 1.39 * time, pos[2]], 1.34 * sin(PI * time), p.cream);
      return;
    }
    if (cue.kind === 'resolve' || cue.kind === 'aim') return;
    if (cue.kind === 'gift' || cue.kind === 'drink') {
      const actor = cue.kind === 'gift' ? far : cue.target === 'player' ? trainer : seat(cue.target);
      if (!actor) return;
      const prop = showOffering(cue, cache.get(cue.id)!, u, actor);
      if (prop.scale![0] > 0.001) objects.push(prop);
      glints(actor, clamp((u - 0.42) / 0.58), cue.kind === 'gift' ? p.gold : p.aqua, 1.22);
      return;
    }
    const pos = cue.target === 'player' ? trainer : cue.target === 'enemy' ? far : seat(cue.target);
    if (!pos) return;
    const [x, y, z] = pos;
    const { kind } = cue;
    const color = {
      heal: p.lime,
      attackUp: p.orange,
      guardUp: p.sky,
      weaken: p.violet,
      scan: p.aqua,
      stop: p.gold,
    }[kind];
    const height = cue.target === 'player' ? 2.4 : 1.73;
    if (kind === 'scan' || kind === 'stop') {
      for (const step of [0, 0.36]) {
        ring([x, y + 0.14 + (kind === 'scan' ? 1 - u : 0.35 + step) * height + step, z], 1.24 * arc, color);
      }
      return;
    }
    const up = kind !== 'weaken';
    const symbol = get(kind, (m) => {
      if (kind === 'heal') {
        m.rod(color, [0, -1, 0], [0, 1, 0], 0.29, 0.29, 6);
        m.rod(color, [-0.94, 0, 0], [0.94, 0, 0], 0.29, 0.29, 6);
      } else if (kind === 'guardUp') {
        m.rod(color, [0, 0.26, 0], [0, -1, 0], 0.75, 0.01, 5);
        m.rod(p.ice, [0, 0.26, 0], [0, 0.86, 0], 0.75, 0.45, 5);
      } else
        for (const d of [-1, 1])
          m.rod(color, [0, up ? 0.5 : -0.5, 0], [0.81 * d, up ? -0.36 : 0.36, 0], 0.3, 0.25, 6);
    });
    for (let j = 0; j < 5; j++) {
      const a = j * PI * 0.4 + u * 1.34;
      add(symbol, [x + 1.07 * cos(a), y + 0.21 + height * (up ? u : 1 - u), z + 1.07 * sin(a)], 0.224 * arc);
    }
    ring([x, y + 0.093, z], 1.17 * arc, color);
    glints(pos, u, p.cream, 1.08);
  }

  function pose() {
    const move = reduced.matches ? 0 : handPosition(t);
    return {
      size,
      joined,
      light,
      gesture,
      aim: active?.kind === 'aim' ? move : 0,
      aimed: warned && !reduced.matches,
      sip: active?.kind === 'drink' && active.target === 'player' ? move : 0,
      partnerSip: active?.kind === 'drink' && active.target !== 'player' ? move : 0,
      offer: active?.kind === 'gift' ? move : 0,
      giving:
        active?.kind === 'gift' && !reduced.matches
          ? 0.79 * ease((t - 0.04) / 0.65) * (1 - ease((t - 0.68) / 0.32))
          : 0,
    };
  }
  return {
    play,
    draw,
    reset,
    pose,
    clearWarning() {
      warned = false;
    },
  };
}
