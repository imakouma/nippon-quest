import type { Skill } from '../../core/content/schemas';
import { model, type Vec } from './geometry';
import { renderer, type Object3D } from './renderer';
import { horizon, meadow, orchard, grasses, sky } from './scenery';
import { ringoron } from './ringoron';
import { kagurabi } from './kagurabi';
import { izumiko, kodamaru } from './starters';
import { hero } from './hero';
import { near, far, trainer, actionPose, battleView, blend, clamp, ease, mix } from './direction';

const { sin, cos, PI } = Math;
const heading = Math.atan2(far[0] - near[0], far[2] - near[2]);
const seats: Vec[] = [
  [-2.96, 0, 4.32],
  [0.86, 0, 4.16],
];
const heroHeading = Math.atan2(far[0] - trainer[0], far[2] - trainer[2]);
const patterns: Record<string, 'spiral' | 'fan' | 'jet' | 'flash'> = {
  'sk-hono-no-mai': 'spiral',
  'sk-kazoe-giri': 'fan',
  'sk-happa-cutter': 'fan',
  'sk-bun-no-tsubasa': 'fan',
  'sk-mizu-teppo': 'jet',
  'sk-shiraberu': 'flash',
};

export function stage(canvas: HTMLCanvasElement, number: HTMLElement) {
  const gpu = renderer(canvas);
  if (!gpu) return;
  const hud = document.querySelector<HTMLElement>('#hud')!;
  const fixed: Object3D[] = [
    { mesh: gpu.upload(meadow()), origin: [0, 0, 0], material: 1 },
    { mesh: gpu.upload(horizon()), origin: [0, 0, 0], material: 3 },
    { mesh: gpu.upload(orchard()), origin: [0, 0, 0] },
    { mesh: gpu.upload(grasses()), origin: [0, 0, 0], material: 6 },
    { mesh: gpu.upload(sky()), origin: [0, 0, 0], material: 5 },
  ];
  const pals = [kagurabi, kodamaru, izumiko].map((build) => gpu.upload(build()));
  // Only the lead acts. The two waiting companions keep their own places during swaps.
  const waiting = [1, 2];
  const knockedOut = new Set<number>();
  let changingSlot = -1;
  const apple = gpu.upload(ringoron()),
    boy = gpu.upload(hero());
  const sparks = ['#ff7821', '#89d748', '#35caff', '#fff4ae', '#ffcc15'].map((c, i) => {
    const m = model();
    m.ell(c, 0, 0, 0, 1, i === 1 ? 0.31 : 1, i === 1 ? 1.72 : 1, 0, 0, 0, 9);
    return gpu.upload(m);
  });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0,
    camera = 0,
    angle = 0,
    height = 0,
    drag = 0,
    tilt = 0;
  let tween: ((time: number) => void) | undefined;
  let pattern: (typeof patterns)[string] | undefined;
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
    partnerVisible = true,
    exit = 0;
  let tracking: { x: number; y: number; angle: number; tilt: number } | undefined;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    tracking = { x: e.clientX, y: e.clientY, angle: drag, tilt };
  };
  canvas.onpointermove = (e) => {
    if (!tracking) return;
    drag = Math.min(
      0.62,
      Math.max(-0.39, tracking.angle + ((tracking.x - e.clientX) / canvas.clientWidth) * 2.4),
    );
    tilt = Math.min(2.5, Math.max(-1.3, tracking.tilt + (e.clientY - tracking.y) * 0.012));
  };
  canvas.onlostpointercapture = () => {
    tracking = undefined;
  };
  function frame(ms: number) {
    requestAnimationFrame(frame);
    if (ms - last < (tween ? 15 : 32)) return;
    const firstFrame = !last,
      dt = Math.min(70, ms - last);
    last = ms;
    tween?.(ms);
    const t = reduced.matches ? 0 : ms * 0.001;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = w / h;
    const dpr = Math.min(devicePixelRatio, 1.65, Math.sqrt(1_440_000 / (w * h)));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const turn = firstFrame || reduced.matches ? 1 : 1 - Math.exp(-dt / 345);
    angle = mix(angle, Math.max(-0.4, Math.min(0.94, [0, 0.64, -0.235][camera]! + drag)), turn);
    height = mix(height, [0, 1.75, -1.6][camera]! + tilt, turn);
    const view = battleView(ratio, angle, height, t, h);
    const { jump, windup, advance, impact, travel } = actionPose(launch, hit, guard, contact);
    const ally = usesHero ? trainer : near;
    const facing = usesHero ? heroHeading : heading;
    const heroHit = usesHero && fromEnemy ? impact : 0;
    const owner = blend(trainer, far, -0.023 * heroHit);
    const paw = blend(near, far, usesHero ? 0 : fromEnemy ? -impact * 0.047 : advance);
    const fruit = blend(far, ally, fromEnemy ? advance : -impact * 0.049);
    paw[1] =
      (usesHero ? 0 : fromEnemy ? impact * 0.22 : jump * 0.28) +
      (index === 2 ? 0.19 + sin(t * 2.2) * 0.126 : 0);
    fruit[1] = (fromEnemy ? jump * 0.38 : impact * 0.23) + exit * 0.68;
    const lunge = jump - 0.78 * windup;
    const lean = usesHero ? 0 : fromEnemy ? -impact : lunge;
    const brace = fromEnemy ? lunge : -impact;
    const a = swapScale,
      b = 1.09 * (1 - exit);
    const objects: Object3D[] = [
      ...fixed,
      {
        mesh: boy,
        origin: owner,
        yaw: heroHeading,
        scale: [1.15, 1.15 + 0.008 * sin(t * 2.84), 1.15],
        material: 2,
        stance: 0.033 * sin(t * 2.84) + (fromEnemy ? -0.17 : 0.93) * jump - 0.69 * heroHit,
        glint: heroHit * 0.63,
      },
    ];
    if (partnerVisible)
      objects.push({
        mesh: pals[index]!,
        origin: paw,
        yaw: heading - 0.087 + 0.025 * sin(t * 1.82),
        scale: [a, a * (1 + 0.015 * sin(t * 3.3) + 0.093 * lean), a],
        material: 2,
        stance: lean,
        glint: fromEnemy && !usesHero ? impact * 0.61 : 0,
      });
    if (partnerVisible) {
      waiting.forEach((id, slot) => {
        if (knockedOut.has(id)) return;
        const phase = t * 2.2 + id;
        const hover = id === 2 ? 0.27 + sin(phase) * 0.09 : 0;
        const [x, , z] = seats[slot]!;
        const size = (id === 2 ? 0.7 : 0.75) * (slot === changingSlot ? a : 1);
        objects.push({
          mesh: pals[id]!,
          origin: [x, hover, z],
          yaw: Math.atan2(far[0] - x, far[2] - z) + sin(phase * 0.61) * 0.052,
          scale: [size, size * (1 + 0.017 * sin(phase)), size],
          material: 2,
        });
      });
    }
    if (visible && b > 0)
      objects.push({
        mesh: apple,
        origin: fruit,
        yaw: mix(heading, facing, ease(launch * 5) * ease((1 - launch) * 5)) - PI + 0.02 * sin(t * 2.3),
        scale: [b, b * (1 + 0.024 * sin(t * 3.88) + 0.13 * brace), b],
        material: 2,
        stance: brace,
        glint: fromEnemy ? 0 : impact * 0.7,
      });
    function spark(pos: Vec, s: number, i: number, long = 1, yaw = 0) {
      objects.push({ mesh: sparks[i]!, origin: pos, scale: [s, s * long, s], material: 4, yaw });
    }
    const source = usesHero ? owner : paw;
    const start = fromEnemy ? fruit : source,
      end = fromEnemy ? source : fruit;
    if (travel >= 0) {
      const count = pattern === 'jet' || pattern === 'flash' ? 34 : 15;
      const trails = pattern === 'fan' || pattern === 'spiral' ? 3 : 1;
      for (let j = 0; j < count; j++) {
        const p = travel - j * 0.019;
        if (p < 0 || p > 1) continue;
        const arc = sin(p * PI);
        for (let k = 0; k < trails; k++) {
          const xyz = blend(start, end, usesHero ? 0.06 + p * 0.89 : 0.135 + p * 0.81);
          const twist = p * 3 * PI + (k * 2 * PI) / 3;
          const offset = pattern === 'spiral' ? 0.67 * sin(twist) : k - 1;
          const spread = trails > 1 ? arc * offset : 0;
          xyz[0] += spread * cos(facing);
          xyz[2] -= spread * sin(facing);
          xyz[1] += 1.11 + (usesHero ? 0.54 * (fromEnemy ? p : 1 - p) : 0);
          if (pattern === 'flash') xyz[1] += arc * 0.25 * sin(39 * p);
          else if (pattern === 'spiral') xyz[1] += arc * (0.44 + 0.67 * cos(twist));
          else if (pattern !== 'jet') xyz[1] += arc * 0.55 + j * 0.016 * sin(21 * p + j);
          const size = pattern === 'jet' || pattern === 'flash' ? 0.15 : trails > 1 ? 0.2 : 0.27;
          spark(xyz, size * (1 - j / count), j % 3 === 1 ? 3 : tone, 1, 9 * p);
        }
      }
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
      visible ? fruit : undefined,
      owner,
      t,
    );
    // Pin labels to the same camera projection as the models. A contact dash
    // leaves its label at takeoff so the target's HP stays readable at impact.
    function pin(slot: string, [x, y, z]: Vec, offset: number) {
      const [px, py] = project([x, y + offset, z]);
      hud.style.setProperty('--' + slot + '-x', px + 'px');
      hud.style.setProperty('--' + slot + '-y', py + 'px');
    }
    pin('enemy', contact && fromEnemy ? far : fruit, 2.28);
    pin('player', owner, 3.4);
    pin('ally', contact && !fromEnemy ? near : paw, [2.28, 1.95, 1.74][index]!);
    pin('left', seats[0]!, 0);
    pin('right', seats[1]!, 0);
    if (!number.hidden) {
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
  requestAnimationFrame(frame);
  function animate(duration: number, run: (p: number) => void) {
    return new Promise<void>((res) => {
      const start = performance.now();
      tween = (ms) => {
        const p = clamp((ms - start) / duration);
        run(p);
        if (p >= 1) {
          tween = undefined;
          res();
        }
      };
    });
  }
  return {
    get reserves(): readonly number[] {
      return waiting;
    },
    camera() {
      camera = (camera + 1) % 3;
      drag = tilt = 0;
      return camera;
    },
    async swap(to: number, afterKnockout = false, onChange?: () => void) {
      const previous = index;
      changingSlot = waiting.indexOf(to);
      await animate(reduced.matches ? 100 : 650, (p) => {
        if (p >= 0.5 && index !== to) {
          if (afterKnockout) knockedOut.add(previous);
          waiting[changingSlot] = previous;
          index = to;
          onChange?.();
        }
        swapScale = reduced.matches ? 1 : 0.015 + 0.985 * ease(Math.abs(2 * p - 1));
      });
      changingSlot = -1;
    },
    hidePartner() {
      partnerVisible = false;
    },
    async attack(
      enemy: boolean,
      amount: number,
      skill: Skill | undefined,
      defending: boolean,
      apply: () => void,
      heroAction = false,
    ) {
      fromEnemy = enemy;
      usesHero = heroAction;
      guard = defending;
      contact = !skill && !defending && (!heroAction || enemy);
      hit = amount > 0;
      let struck = false;
      pattern = skill ? patterns[skill.id] : heroAction && !enemy ? 'flash' : undefined;
      const move = skill?.element;
      tone = move === 'mori' ? 1 : move === 'mizu' ? 2 : move === 'hino' ? 0 : move === 'denki' ? 4 : 3;
      number.textContent = amount ? '−' + amount : '';
      await animate(reduced.matches ? 520 : guard ? 940 : 1540, (p) => {
        launch = reduced.matches ? -1 : p;
        if (p >= 0.625 && !struck) {
          apply();
          struck = true;
        }
        number.hidden = p < 0.625 || !amount;
      });
      number.hidden = true;
      launch = -1;
    },
    async finish(won: boolean) {
      if (won && !reduced.matches)
        await animate(490, (p) => {
          exit = ease(p);
        });
      visible = !won;
    },
    reset() {
      index = camera = tilt = drag = exit = 0;
      visible = partnerVisible = true;
      waiting[0] = 1;
      waiting[1] = 2;
      knockedOut.clear();
      usesHero = false;
    },
  };
}
