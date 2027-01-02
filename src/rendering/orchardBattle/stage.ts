import type { HeroAppearance, HeroBattlePose } from '../characters';
import { battleBlocking, bladeMotion, bladeTrail, walkMs, type Strike } from './battleBlocking';
import { skillEffect, skillDesign } from './skillEffects';
import { battleCues } from './battleCues';
import { battleModel } from './battleModel';
import { starters } from './eastRoster';
import type { Skill } from '../../core/content/schemas';
import { model, type Vec } from './geometry';
import { renderer, type Object3D } from './renderer';
import type { BackdropKind } from '../battle/pixelArt';
import { grounds } from './grounds';
import { attackCue, performanceCues, type Action } from './motion';
import { hero } from './hero';
import { customHero } from './customHero';
import { near, far, trainer, actionPose, battleView, blend, clamp, ease, mix } from './direction';

const { sin, cos, PI } = Math;
const heading = Math.atan2(far[0] - near[0], far[2] - near[2]);
const seats: Vec[] = [
  [-2.96, 0, 4.32],
  [0.86, 0, 4.16],
];
const heroHeading = Math.atan2(far[0] - trainer[0], far[2] - trainer[2]);
interface Cast {
  hud: HTMLElement;
  kind: BackdropKind;
  enemy: string;
  party: string[];
  active: number;
  fainted: number[];
  appearance?: HeroAppearance;
  heroPose?: () => HeroBattlePose;
  intro?: boolean;
  slash?: () => void;
}
export function heroMotion(pose: HeroBattlePose | undefined, now: number, reduced: boolean) {
  const ms = pose ? Math.max(0, now - pose.since) : 0;
  const win = pose?.state === 'victory';
  const down = pose?.state === 'knockout' ? (reduced ? 1 : ease(ms / 320)) : 0;
  const cheer = win ? (reduced ? 1 : ease(ms / 240)) : 0;
  const lift = win && !reduced ? 0.33 * sin(PI * clamp(ms / 560)) : 0;
  const hurt = pose?.state === 'hurt' && !reduced ? sin(PI * clamp(ms / 440)) : 0;
  return { cheer, arm: 1.36 * cheer - 0.36 * hurt, turn: cheer * 0.82, down, lift };
}

export function stage(canvas: HTMLCanvasElement, number: HTMLElement | undefined, cast?: Cast) {
  const hud = cast?.hud ?? document.querySelector<HTMLElement>('#hud')!;
  const party = cast?.party ?? starters;
  const enemyId = cast?.enemy ?? 'aomori-ringoron';
  const enemy = battleModel(enemyId);
  const models = party.map(battleModel);
  if (!enemy || models.some((m) => !m)) return;
  const gpu = renderer(canvas);
  if (!gpu) return;
  const maxPixels = gpu.software ? 480 * 270 : 1_440_000;
  const fixed = grounds(cast?.kind ?? 'farm', gpu);
  const pals = models.map((m) => gpu.upload(m!));
  // Up to two reserves stand on the field. The full party is available for swaps.
  const active = cast?.active ?? 0;
  const knockedOut = new Set(cast?.fainted);
  const substitutes = (lead: number) =>
    party
      .map((_, i) => i)
      .filter((i) => i !== lead && !knockedOut.has(i))
      .slice(0, seats.length);
  const waiting = substitutes(active);
  let changingSlot = -1;
  let opponent = gpu.upload(enemy);
  let guardGuest: typeof opponent | undefined;
  const boy = gpu.upload(cast?.appearance ? customHero(cast.appearance) : hero());
  let winMesh: typeof boy | undefined;
  let downMesh: typeof boy | undefined;
  const sparks = ['#ff7821', '#89d748', '#35caff', '#fff4ae', '#ffcc15'].map((c, i) => {
    const m = model();
    m.ell(c, 0, 0, 0, 1, i === 1 ? 0.31 : 1, i === 1 ? 1.72 : 1, 0, 0, 0, 9);
    return gpu.upload(m);
  });
  const cues = performanceCues();
  const blocking = battleBlocking(!!cast?.intro);
  const trails = new Map<Strike, typeof boy>();
  let strike: Strike | undefined;
  let moveCue = attackCue(undefined, false, false, false);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let index = active,
    angle = 0,
    height = 0,
    drag = 0,
    tilt = 0;
  let tween: ((time: number) => void) | undefined;
  const effects = battleCues(gpu.upload, animate, reduced);
  const makeSkill = skillEffect(gpu.upload);
  let drawSkill: ReturnType<typeof makeSkill> | undefined;
  let last = 0,
    fromEnemy = false,
    usesHero = false,
    launch = -1,
    swapScale = 1,
    tone = 0,
    contact = false,
    guard = false,
    hit = false;
  let visible = true,
    partnerVisible = !!pals[index] && !knockedOut.has(index),
    exit = 0;
  let cameraReturn: { start: number; yaw: number; tilt: number } | undefined;
  let tracking: { pointerId: number; x: number; y: number; angle: number; tilt: number } | undefined;
  canvas.onpointerdown = (e) => {
    if (tracking) return;
    canvas.setPointerCapture(e.pointerId);
    cameraReturn = undefined;
    tracking = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, angle: drag, tilt };
  };
  canvas.onpointermove = (e) => {
    if (!tracking || e.pointerId !== tracking.pointerId) return;
    // Interpolate an unwrapped angle so crossing north never reverses the camera.
    const width = canvas.getBoundingClientRect().width;
    if (width) drag = tracking.angle + ((tracking.x - e.clientX) / width) * Math.PI;
    tilt = Math.min(2.5, Math.max(-1.3, tracking.tilt + (e.clientY - tracking.y) * 0.012));
  };
  canvas.onlostpointercapture = (e) => {
    if (tracking?.pointerId !== e.pointerId) return;
    tracking = undefined;
    // Pick the closest equivalent heading, even after multiple full turns.
    const yaw = Math.atan2(Math.sin(drag), Math.cos(drag));
    cameraReturn = { start: performance.now() + 3000, yaw, tilt };
  };
  let frameId: number;
  let disposed = false;
  let cancelAnimation: (() => void) | undefined;
  const anchors = new Map<string, { x: number; y: number }>();
  function frame(ms: number) {
    if (disposed) return;
    frameId = requestAnimationFrame(frame);
    const returning = cameraReturn && ms >= cameraReturn.start;
    const moving =
      returning ||
      tween ||
      tracking ||
      blocking.moving(last, reduced.matches) ||
      Math.abs(angle - drag) + Math.abs(height - tilt) > 0.001;
    if (gpu!.frames ? !gpu!.frames.ready(ms, !!moving) : ms - last < (tween ? 15 : 32)) return;
    const firstFrame = !last,
      dt = Math.min(70, ms - last);
    last = ms;
    tween?.(ms);
    const t = reduced.matches ? 0 : ms * 0.001;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = w / h;
    const dpr = Math.min(devicePixelRatio, 1.65, Math.sqrt(maxPixels / (w * h)));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const turn = firstFrame || reduced.matches ? 1 : 1 - Math.exp(-dt / 345);
    angle = mix(angle, drag, firstFrame || reduced.matches ? 1 : 1 - Math.exp(-dt / 85));
    height = mix(height, tilt, turn);
    if (cameraReturn && returning) {
      const progress = reduced.matches ? 1 : ease((ms - cameraReturn.start) / 1000);
      // Keep the drag origin in sync so a new gesture can interrupt the return.
      angle = drag = cameraReturn.yaw * (1 - progress);
      height = tilt = cameraReturn.tilt * (1 - progress);
      if (progress === 1) cameraReturn = undefined;
    }
    const view = battleView(ratio, angle, height, t, h);
    const { jump, windup, advance, impact, travel } = actionPose(launch, hit, guard, contact);
    const { action: attack, missed } = moveCue;
    const cue = effects.pose();
    const path = blocking.at(ms, reduced.matches);
    const blade = strike && launch >= 0 ? bladeMotion(strike, launch) : undefined;
    const reaction: Action = missed ? 'miss' : hit ? 'hurt' : 'idle';
    const heroPose = cues.sample(
      'hero',
      ms,
      reduced.matches,
      launch,
      usesHero ? (fromEnemy ? reaction : attack) : fromEnemy ? 'idle' : 'command',
    );
    const leadPose = cues.sample(
      index,
      ms,
      reduced.matches,
      launch,
      usesHero ? 'idle' : fromEnemy ? reaction : attack,
    );
    const foePose = cues.sample('enemy', ms, reduced.matches, launch, fromEnemy ? attack : reaction);
    if (contact && launch >= 0) {
      const runner = fromEnemy ? foePose : leadPose;
      runner.moving = ease(advance * 4) * (1 - ease((advance - 0.55) * 4));
      runner.phase = advance * 4 * Math.PI;
    }
    const ally = usesHero ? trainer : near;
    const facing = usesHero ? heroHeading : heading;
    const heroHit = usesHero && fromEnemy ? impact : 0;
    const owner = blend(
      trainer,
      far,
      cue.giving + (blade?.advance ?? 0) + 0.043 * path.step - 0.023 * heroHit,
    );
    heroPose.sip = cue.sip;
    heroPose.offer = cue.offer;
    leadPose.windup = Math.max(leadPose.windup, cue.partnerSip);
    foePose.windup = Math.max(foePose.windup, cue.aim, cue.giving * 0.67);
    owner[0] += path.hero;
    if (blade) {
      // Pass behind the lead companion on the run in and clear their feet on the return.
      owner[2] -= 0.94 * Math.sin((PI * blade.advance) / 0.84);
      owner[1] += blade.lift;
      heroPose.sweep = blade.sweep;
      heroPose.thrust = blade.thrust;
      heroPose.overhead = blade.overhead;
      heroPose.strike = Math.max(heroPose.strike, blade.first);
      heroPose.moving =
        ease(blade.advance * 5) * (1 - ease((blade.advance - 0.57) * 5)) * (1 - blade.overhead);
      heroPose.phase = blade.advance * 8 * PI;
    } else if (cue.giving) {
      heroPose.moving = Math.min(1, cue.giving * 8, (0.79 - cue.giving) * 8);
      heroPose.phase = cue.giving * 8 * PI;
    } else if (path.hero || path.step) {
      heroPose.moving = Math.max(sin(path.step * PI), Math.min(1, Math.abs(path.hero)));
      heroPose.phase = (path.step + path.hero) * PI;
    }
    const motion = heroMotion(cast?.heroPose?.(), ms, reduced.matches);
    owner[1] += motion.lift;
    let avatar = boy;
    // Keep the articulated pose through landing. The motion-reduced path
    // uses the static key pose without applying a second joint transform.
    heroPose.victory = Math.max(heroPose.victory, motion.cheer);
    heroPose.down = Math.max(heroPose.down, motion.down);
    if (!heroPose.down) heroPose.command = Math.max(heroPose.command, cue.gesture);
    if (reduced.matches && cast?.appearance) {
      if (motion.turn > 0.15) avatar = winMesh ??= gpu!.upload(customHero(cast.appearance, 'victory'));
      if (motion.down > 0.25) avatar = downMesh ??= gpu!.upload(customHero(cast.appearance, 'knockout'));
    }
    const paw = blend(near, far, usesHero ? 0 : fromEnemy ? -impact * 0.047 : advance);

    paw[0] += path.partner;
    if (path.partner) {
      leadPose.moving = Math.min(1, Math.abs(path.partner));
      leadPose.phase = path.partner * PI;
    }
    const fruit = cue.joined
      ? blend(far, near, 0.62 * cue.joined)
      : blend(far, ally, fromEnemy ? advance : -impact * 0.049);
    paw[1] =
      (usesHero ? 0 : fromEnemy ? impact * 0.22 : jump * 0.28) +
      (party[index] === 'iwate-izumiko' ? 0.19 + sin(t * 2.2) * 0.126 : 0);
    fruit[1] =
      (fromEnemy ? jump * 0.38 : impact * 0.23) +
      exit * 0.68 +
      (reduced.matches ? 0 : 0.76 * sin(cue.joined * PI));
    const lunge = jump - 0.78 * windup;
    const lean = usesHero ? 0 : fromEnemy ? -impact : lunge;
    const brace = fromEnemy ? lunge : -impact;
    const a = swapScale,
      b = 1.09 * (1 - exit) * cue.size;
    const objects: Object3D[] = [...fixed];
    if (!path.hidden)
      objects.push({
        mesh: avatar,
        motion: heroPose,
        origin: owner,
        yaw: heroHeading - 1.28 * cue.sip - motion.turn + path.turn + (blade?.turn ?? 0),
        scale: [1.15, 1.15, 1.15],
        material: 2,
        stance:
          0.033 * sin(t * 2.84) +
          (fromEnemy ? -0.17 : 0.93) * jump -
          0.69 * heroHit +
          cue.gesture +
          motion.arm -
          0.46 * motion.down,
        glint: heroHit * 0.63,
      });
    if (blade && strike && blade.trail > 0.001) {
      const r = 0.72 + 0.28 * blade.trail;
      objects.push({
        mesh: trails.get(strike)!,
        origin: [owner[0], owner[1] + 1.38, owner[2]],
        yaw: heroHeading + (strike === 'spin' ? blade.turn : 0),
        scale: [r, blade.first ? -r : r, r],
        material: 4,
      });
    }
    if (partnerVisible && !path.hidden)
      objects.push({
        mesh: pals[index]!,
        motion: leadPose,
        origin: paw,
        yaw: heading + path.turn - 0.087 + 0.025 * sin(t * 1.82),
        scale: [a, a, a],
        material: 2,
        stance: lean,
        glint: fromEnemy && !usesHero ? impact * 0.61 : 0,
      });
    if (partnerVisible && !path.hidden) {
      waiting.forEach((id, slot) => {
        if (knockedOut.has(id)) return;
        const phase = t * 2.2 + id;
        const hover = party[id] === 'iwate-izumiko' ? 0.27 + sin(phase) * 0.09 : 0;
        const [x, , z] = seats[slot]!;
        const size = (party[id] === 'iwate-izumiko' ? 0.7 : 0.75) * (slot === changingSlot ? a : 1);
        objects.push({
          mesh: pals[id]!,
          motion: cues.sample(id, ms, reduced.matches),
          origin: [x - 12 * path.running, hover, z],
          yaw: path.turn + Math.atan2(far[0] - x, far[2] - z) + sin(phase * 0.61) * 0.052,
          scale: [size, size, size],
          material: 2,
        });
      });
    }
    if (guardGuest && !path.hidden)
      objects.push({
        mesh: guardGuest,
        motion: { ...cues.sample(-1, ms, reduced.matches), guard: 0.8 },
        origin: blend(near, far, 0.28),
        yaw: heading,
        scale: [0.9, 0.9 + 0.018 * sin(t * 3), 0.9],
        material: 2,
      });
    if (visible && b > 0)
      objects.push({
        mesh: opponent,
        motion: foePose,
        origin: fruit,
        yaw:
          (cue.aimed ? heroHeading : mix(heading, facing, ease(launch * 5) * ease((1 - launch) * 5))) -
          PI +
          0.02 * sin(t * 2.3),
        scale: [b, b, b],
        material: 2,
        stance: brace,
        glint: Math.max(cue.light, fromEnemy ? 0 : impact * 0.7),
      });
    function spark(pos: Vec, s: number, i: number, long = 1, yaw = 0) {
      objects.push({ mesh: sparks[i]!, origin: pos, scale: [s, s * long, s], material: 4, yaw });
    }
    effects.draw(objects, (id) => (id === index ? paw : seats[waiting.indexOf(id)]), owner);
    const source = usesHero ? owner : paw;
    const start = fromEnemy ? fruit : source,
      end = fromEnemy ? source : fruit;
    if (travel >= 0 && drawSkill) {
      const casterAngle = fromEnemy ? facing - PI : facing;
      drawSkill(
        objects,
        start,
        end,
        travel,
        casterAngle,
        start === owner ? 1.65 : 1.11,
        end === owner ? 1.65 : 1.11,
      );
    }
    if ((launch >= 0 && (hit || guard)) || exit > 0) {
      for (let j = 0; j < 19; j++) {
        const p = exit || clamp((launch - (guard ? 0.2 : 0.623)) / (guard ? 0.8 : 0.377)),
          angle = j * 2.4,
          d = (0.79 + (j % 4) * 0.27) * ease(p * 1.7);
        if (!p || p >= 1) continue;
        const center = exit > 0 ? fruit : guard ? start : end;
        const centerY = center === owner ? 1.65 : 1.12;
        spark(
          [center[0] + d * cos(angle), centerY + d * sin(angle) + 0.68 * p, center[2] + 0.7 * cos(j) * d],
          0.113 * (1 - p),
          j % 2 || exit || guard ? 3 : tone,
          1.7,
          angle,
        );
      }
    }
    const project = gpu!.draw(
      objects,
      view,
      partnerVisible ? paw : owner,
      visible && cue.size > 0 ? fruit : undefined,
      owner,
      t,
    );
    gpu!.frames?.submitted(ms);
    // Pin labels to the same camera projection as the models. A contact dash
    // leaves its label at takeoff so the target's HP stays readable at impact.
    function pin(slot: string, [x, y, z]: Vec, offset: number) {
      const [px, py] = project([x, y + offset, z]);
      anchors.set(slot, { x: px, y: py });
      hud.style.setProperty('--' + slot + '-x', px + 'px');
      hud.style.setProperty('--' + slot + '-y', py + 'px');
    }
    pin('enemy', contact && fromEnemy ? far : fruit, 2.28);
    pin('player', blade || cue.giving ? trainer : owner, 3.4);
    pin(
      'ally',
      contact && !fromEnemy ? near : paw,
      party[index] === 'iwate-izumiko' ? 1.74 : party[index] === 'iwate-kodamaru' ? 1.95 : 2.28,
    );
    // The camera can pass behind either side. Keep each HP bar on its own actor.
    const slots = partnerVisible ? ['player', 'ally', 'enemy'] : ['player', 'enemy'];
    const xOf = (slot: string) => anchors.get(slot)!.x;
    slots.sort((a, b) => xOf(a) - xOf(b));
    const middle = partnerVisible ? xOf(slots[1]!) : (xOf(slots[0]!) + xOf(slots[1]!)) / 2;
    hud.style.setProperty('--center-x', middle + 'px');
    hud.style.setProperty('--separation', partnerVisible ? 'var(--space)' : 'calc(var(--space) / 2)');
    slots.forEach((slot, i) => {
      const side = i === 0 ? 'west' : i === slots.length - 1 ? 'east' : 'center';
      hud.style.setProperty('--' + slot + '-min', 'var(--' + side + '-min)');
      hud.style.setProperty('--' + slot + '-max', 'var(--' + side + '-max)');
    });
    pin('left', seats[0]!, 0);
    pin('right', seats[1]!, 0);
    if (number && !number.hidden) {
      const [x, y] = project([
        end[0],
        (end === owner ? 3.36 : 2.25) + clamp((launch - 0.62) * 3) * 0.62,
        end[2],
      ]);
      number.style.left = x + 'px';
      // Leave room for the target's name and HP on both sides.
      number.style.top = 'max(1.4rem, calc(' + y + 'px - 4.25rem))';
    }
  }
  frameId = requestAnimationFrame(frame);
  function animate(duration: number, run: (p: number) => void) {
    if (disposed) return Promise.resolve();
    return new Promise<void>((res) => {
      cancelAnimation = res;
      const start = performance.now();
      tween = (ms) => {
        const p = clamp((ms - start) / duration);
        run(p);
        if (p >= 1) {
          tween = cancelAnimation = undefined;
          res();
        }
      };
    });
  }
  return {
    get activeIndex() {
      return index;
    },
    setGuard(id?: string) {
      const mesh = id && battleModel(id);
      guardGuest = mesh ? gpu.upload(mesh) : undefined;
    },
    get reserves(): readonly number[] {
      return waiting;
    },
    anchor(slot: 'player' | 'ally' | 'enemy') {
      return anchors.get(slot);
    },
    cue: effects.play,
    clearWarning: effects.clearWarning,
    enter() {
      blocking.enter();
      cues.arrive('hero');
      if (partnerVisible) cues.arrive(index);
    },
    step: blocking.step,
    async escape() {
      if (reduced.matches) blocking.leave(1);
      else await animate(walkMs.escape, blocking.leave);
    },
    phase(id: string) {
      const mesh = battleModel(id);
      if (mesh) {
        opponent = gpu.upload(mesh);
        cues.arrive('enemy');
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frameId);
      gpu.frames?.dispose();
      cancelAnimation?.();
      tween = cancelAnimation = undefined;
      canvas.onpointerdown = canvas.onpointermove = canvas.onlostpointercapture = null;
      canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
    },
    async swap(to: number, afterKnockout = false, onChange?: () => void) {
      if (!pals[to] || to === index) return;
      const previous = index;
      changingSlot = waiting.indexOf(to);
      await animate(reduced.matches ? 100 : 650, (p) => {
        if (p >= 0.5 && index !== to) {
          if (afterKnockout) knockedOut.add(previous);
          if (changingSlot < 0 || afterKnockout) waiting.splice(0, waiting.length, ...substitutes(to));
          else waiting[changingSlot] = previous;
          partnerVisible = true;
          index = to;
          cues.arrive(index);
          onChange?.();
        }
        swapScale = reduced.matches ? 1 : 0.015 + 0.985 * ease(Math.abs(2 * p - 1));
      });
      changingSlot = -1;
    },
    victory: cues.victory,
    level: cues.level,
    fall: cues.fall,
    async retire() {
      if (!reduced.matches)
        await animate(370, (p) => {
          swapScale = 1 - ease((p - 0.52) / 0.48);
        });
      swapScale = 1;
      partnerVisible = false;
    },
    hidePartner() {
      partnerVisible = false;
    },
    async attack(
      enemy: boolean,
      amount: number,
      skill: Skill | undefined,
      defending: boolean,
      apply: (() => void) | undefined,
      heroAction = false,
      didMiss = false,
      swing?: Strike,
    ) {
      fromEnemy = enemy;
      moveCue = attackCue(skill, heroAction && !enemy, defending, didMiss);
      usesHero = heroAction;
      guard = defending;
      contact = !skill && !defending && (!heroAction || enemy);
      hit = amount > 0;
      let struck = false;
      strike = swing;
      if (strike && !trails.has(strike)) trails.set(strike, gpu.upload(bladeTrail(strike)));
      const ward = skill && skillDesign(skill).flight === 'orbit';
      drawSkill = !strike && (moveCue.projectile || ward) ? makeSkill(skill) : undefined;
      let firstCut = false;
      const move = skill?.element;
      tone = move === 'mori' ? 1 : move === 'mizu' ? 2 : move === 'hino' ? 0 : move === 'denki' ? 4 : 3;
      if (number) number.textContent = amount ? '−' + amount : '';
      const duration = guard ? 940 : skill && hit ? 1050 : 1540;
      await animate(reduced.matches ? 520 : duration, (p) => {
        launch = reduced.matches ? -1 : p;
        if (p >= 0.48 && strike === 'cross' && !firstCut && !reduced.matches) {
          firstCut = true;
          cast?.slash?.();
        }
        if (p >= 0.625 && !struck) {
          if (strike) cast?.slash?.();
          apply?.();
          struck = true;
        }
        if (number) number.hidden = p < 0.625 || !amount;
      });
      if (number) number.hidden = true;
      launch = -1;
      drawSkill = undefined;
      strike = undefined;
    },
    async finish(won: boolean) {
      if (won) cues.fall('enemy');
      if (won && !reduced.matches)
        await animate(490, (p) => {
          exit = ease(p);
        });
      visible = !won;
    },
    reset() {
      cues.reset();
      blocking.reset();
      effects.reset();
      index = active;
      tracking = undefined;
      cameraReturn = undefined;
      height = angle = tilt = drag = exit = 0;
      visible = true;
      knockedOut.clear();
      cast?.fainted.forEach((i) => knockedOut.add(i));
      partnerVisible = !!pals[index] && !knockedOut.has(index);
      waiting.splice(0, waiting.length, ...substitutes(index));
      usesHero = false;
    },
  };
}
