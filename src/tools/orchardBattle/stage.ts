import { model, type Vec } from './geometry';
import { renderer, type Object3D } from './renderer';
import { horizon, meadow, orchard } from './scenery';
import { ringoron } from './ringoron';
import { kagurabi } from './kagurabi';
import { izumiko, kodamaru } from './starters';

const { sin, cos, PI } = Math;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const blend = (a: Vec, b: Vec, t: number): Vec => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
];
const near: Vec = [-1.76, 0, 1.53],
  far: Vec = [1.8, 0, -1.7];

export function stage(canvas: HTMLCanvasElement, number: HTMLElement) {
  const gpu = renderer(canvas);
  if (!gpu) return;
  const fixed: Object3D[] = [
    { mesh: gpu.upload(meadow()), origin: [0, 0, 0], material: 1 },
    { mesh: gpu.upload(horizon()), origin: [0, 0, 0], material: 3 },
    { mesh: gpu.upload(orchard()), origin: [0, 0, 0] },
  ];
  const pals = [kagurabi, kodamaru, izumiko].map((build) => gpu.upload(build()));
  const apple = gpu.upload(ringoron());
  const sparks = ['#ff8325', '#b2e944', '#45cfff', '#fff8b8'].map((c) => {
    const m = model();
    m.ell(c, 0, 0, 0, 1, 1, 1, 0, 0, 0, 9);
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
  let last = 0,
    shot = 0,
    fromEnemy = false,
    impact = 0,
    launch = -1,
    swapScale = 1,
    tone = 0;
  let visible = true;
  let tracking: { x: number; y: number; angle: number; tilt: number } | undefined;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    tracking = { x: e.clientX, y: e.clientY, angle: drag, tilt };
  };
  canvas.onpointermove = (e) => {
    if (!tracking) return;
    drag = Math.min(
      0.69,
      Math.max(-0.36, tracking.angle + ((tracking.x - e.clientX) / canvas.clientWidth) * 2.4),
    );
    tilt = Math.min(2.9, Math.max(-0.92, tracking.tilt + (e.clientY - tracking.y) * 0.012));
  };
  canvas.onlostpointercapture = () => {
    tracking = undefined;
  };
  function frame(ms: number) {
    requestAnimationFrame(frame);
    if (ms - last < (tween ? 15 : 32)) return;
    const firstFrame = !last;
    const dt = Math.min(70, ms - last);
    last = ms;
    tween?.(ms);
    const t = reduced.matches ? 0 : ms * 0.001;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const ratio = w / h;
    const dpr = Math.min(devicePixelRatio, 1.65, Math.sqrt(1_440_000 / (w * h)));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const narrow = clamp((1.34 - ratio) / 0.85);
    const turn = firstFrame || reduced.matches ? 1 : 1 - Math.exp(-dt / 280);
    const orbit = [0.063, 0.65, -0.265][camera]!;
    angle = mix(angle, (orbit + drag) * (1 - narrow * 0.69) - 0.24 * narrow, turn);
    height = mix(height, [0, 1.6, -0.49][camera]! + tilt, turn);
    const yaw =
      Math.min(1.1, Math.max(-0.42, angle)) + 0.058 * sin(t * 0.43) + (fromEnemy ? -0.17 : 0.23) * shot;
    const radius = 8.55 + narrow * 1.75 + 1.25 * Math.max(0, angle) - 1.16 * shot;
    const focus = blend([-0.23 * narrow, 0.98 + 0.02 * narrow, 0], fromEnemy ? near : far, shot * 0.68);
    focus[1] += shot * 0.52;
    const eye: Vec = [
      sin(yaw) * radius,
      2.4 + height + 1.89 * narrow + 0.079 * sin(t * 0.67) - 0.42 * shot,
      cos(yaw) * radius,
    ];
    const lens = Math.min(2.77, 1.27 + ratio * 1.59, ratio * 3.32);
    const lift = launch < 0 ? 0 : sin(PI * clamp(launch * 1.3));
    const bump = impact * 0.21;
    const hop = fromEnemy ? bump : lift * 0.31;
    const paw = blend(near, far, fromEnemy ? -impact * 0.05 : lift * 0.139);
    paw[1] = hop + (index === 2 ? 0.13 + sin(t * 2.2) * 0.099 : 0);
    const fruit = blend(far, near, fromEnemy ? lift * 0.17 : -impact * 0.061);
    fruit[1] = fromEnemy ? lift * 0.33 : bump;
    const a = swapScale;
    const objects: Object3D[] = [
      ...fixed,
      {
        mesh: pals[index]!,
        origin: paw,
        yaw: 2.208 + 0.043 * sin(t * 1.83),
        scale: [a, (1 + sin(t * 3.4) * 0.021 - 0.09 * lift) * a, a],
        material: 2,
        glint: fromEnemy ? impact * 0.64 : 0,
      },
    ];
    if (visible)
      objects.push({
        mesh: apple,
        origin: fruit,
        yaw: -0.49 + sin(t * 1.7) * 0.063,
        scale: [1.06, 1.06 + 0.035 * sin(t * 3.8) - 0.1 * lift, 1.06],
        material: 2,
        glint: fromEnemy ? 0 : impact * 0.65,
      });
    function spark(pos: Vec, s: number, i: number, long = 1) {
      objects.push({ mesh: sparks[i]!, origin: pos, scale: [s, s * long, s], material: 4 });
    }
    if (launch >= 0) {
      const start = fromEnemy ? far : near,
        end = fromEnemy ? near : far;
      for (let j = 0; j < 12; j++) {
        const p = (launch - 0.18) * 2.27 - j * 0.019;
        if (p < 0 || p > 1) continue;
        const xyz = blend(start, end, p);
        xyz[1] += 1 + 0.65 * sin(p * PI) + j * 0.012 * sin(31 * p + j);
        xyz[0] += 0.08 * sin(21 * p + j);
        spark(xyz, (12 - j) * 0.021, j % 3 === 1 ? 3 : tone);
      }
      for (let j = 0; j < 17; j++) {
        const p = clamp((launch - 0.61) / 0.39),
          angle = j * 2.4,
          d = (0.72 + (j % 4) * 0.31) * ease(p * 1.6);
        if (!p || p >= 1) continue;
        spark(
          [end[0] + d * cos(angle), 1.01 + d * sin(angle) + 0.62 * p, end[2] + 0.68 * cos(j) * d],
          0.086 * (1 - p),
          j % 2 ? 3 : tone,
          1.7,
        );
      }
    }
    const project = gpu!.draw(objects, eye, focus, lens, paw, fruit);
    if (!number.hidden) {
      const target = fromEnemy ? near : far;
      const [x, y] = project([target[0], 2.17 + clamp((launch - 0.63) * 2.8) * 0.6, target[2]]);
      number.style.left = x + 'px';
      number.style.top = y + 'px';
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
    camera() {
      camera = (camera + 1) % 3;
      drag = tilt = 0;
      return camera;
    },
    async swap(to: number) {
      await animate(reduced.matches ? 100 : 610, (p) => {
        if (p >= 0.5) index = to;
        swapScale = reduced.matches ? 1 : 0.015 + 0.985 * ease(Math.abs(2 * p - 1));
      });
    },
    async attack(enemy: boolean, amount: number, move: string, hit: () => void) {
      fromEnemy = enemy;
      let struck = false;
      tone = move === 'mori' ? 1 : move === 'mizu' ? 2 : move === 'hino' ? 0 : 3;
      number.textContent = amount ? '−' + amount : '';
      await animate(reduced.matches ? 560 : 1460, (p) => {
        shot = reduced.matches ? 0 : ease(p * 2.2) * (1 - ease((p - 0.68) / 0.32));
        impact = sin(PI * clamp((p - 0.6) / 0.28));
        launch = reduced.matches ? -1 : p;
        if (p >= 0.61 && !struck) {
          hit();
          struck = true;
        }
        number.hidden = p < 0.61 || !amount;
      });
      number.hidden = true;
      launch = -1;
      impact = shot = 0;
    },
    finish(won: boolean) {
      visible = !won;
    },
    reset() {
      index = 0;
      camera = 0;
      tilt = drag = 0;
      visible = true;
    },
  };
}
