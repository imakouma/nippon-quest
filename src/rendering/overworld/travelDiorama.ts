import * as T from 'three';
import { Model, glass, ivory, sides, slate } from '../../../experiments/aomori-3d/model';
import { ferry } from '../../../experiments/aomori-3d/kyushuSouthIslands';
import { createHaru } from '../aomoriAvatar/haru';
import type { HeroAppearance } from '../characters';
import { createAcceleratedContext } from '../acceleratedCanvas';

const red = 0xe44432;
const gold = 0xffce4a;
const sea = 0x29a7c2;

function coast(back: Model, crossing: boolean) {
  const y = crossing ? -1.13 : 0;
  back.box(sea, 0, y - 0.25, 0, 32, 0.5, 22);
  for (let i = 0; i < 26; i++) {
    back.oval(
      0xa9eeef,
      ((i * 19) % 31) * 0.4 - 6,
      y,
      ((i * 13) % 17) * 0.57 - 5,
      0.24 + (i % 4) * 0.14,
      0.038,
      0.073,
    );
  }
  for (const s of sides) {
    back.oval(0x4c9a88, s * 4.6, y - 0.33, -6, 7.7, 4.7, 4.1);
    back.oval(0x80ba66, s * 4.3, y - 0.33, -4.5, 5.1, 2.8, 3.8);
    back.oval(ivory, s * 3, 2.15, -5.5, 3, 0.42, 0.63);
  }
}

function bridge(back: Model) {
  coast(back, true);
  back.box(0x917664, 0, -0.2, 0, 13, 0.25, 2.12);
  for (const s of sides) {
    back.box(ivory, s * 2.7, -0.78, 0, 0.47, 1.38, 1.5);
    back.box(red, s * 2.7, 0.73, -0.98, 0.19, 3.43, 0.21);
    back.box(gold, s * 2.7, 2.45, -0.98, 0.24, 0.135, 0.24);
    back.beam(ivory, [s * 2.7, 2.36, -0.98], [s * 5.7, 0.065, -0.98], 0.078);
    back.box(red, 0, -0.145, s * 1.036, 13, 0.22, 0.091);
  }
  const sag = (x: number) => 0.61 + 1.75 * (x / 2.7) ** 2;
  for (let i = -6; i < 6; i++) {
    const x = i * 0.45;
    back.beam(ivory, [x, sag(x), -0.98], [x + 0.45, sag(x + 0.45), -0.98], 0.068);
    back.box(ivory, x, sag(x) / 2, -0.98, 0.035, sag(x), 0.035);
  }
}

function tunnel(back: Model) {
  back.box(0x78ad5b, 0, -0.36, 0, 18, 0.45, 20);
  back.oval(0x538957, -5.89, 0, 0, 6.4, 9, 12);
  back.box(0x282338, -2.73, 0.9, 0, 0.09, 1.96, 2.64);
  back.post(0x282338, -2.73, 1.86, 0, 2.64, 0.1).rotation.z = Math.PI / 2;
  for (const side of sides) {
    back.box(0x968d89, -2.56, 0.88, 1.44 * side, 0.55, 2, 0.35);
    back.box(gold, -2.25, 1.4, 1.44 * side, 0.13, 0.38, 0.16);
    back.oval(0x89b548, -3.35, 0.19, 2.46 * side, 1.82, 2.3, 2.05);
  }
  for (let i = 0; i < 13; i++) {
    const a = ((i + 0.5) * Math.PI) / 13;
    const voussoir = back.box(
      i % 2 ? 0xb4afa1 : 0xdfd5bc,
      -2.56,
      1.86 + Math.sin(a) * 1.44,
      Math.cos(a) * 1.44,
      0.55,
      0.387,
      0.37,
    );
    voussoir.rotation.x = -a;
  }
}

function train(car: Model, express: boolean) {
  const paint = express ? 0x12ae9e : 0x417cc4;
  car.box(ivory, -0.18, 0.72, 0, 3.29, 1.04, 1.05);
  car.box(paint, -0.18, 1.26, 0, 3.31, 0.12, 1.067);
  car.oval(ivory, 1.39, 0.625, 0, 1.47, 0.85, 1.04);
  car.oval(glass, 1.41, 1, 0, 0.79, 0.43, 0.967);
  for (const s of sides) {
    car.box(express ? 0xd63d6e : gold, -0.11, 0.55, s * 0.536, 3.45, 0.128, 0.042);
    for (let i = 0; i < 7; i++) car.box(glass, i * 0.405 - 1.55, 0.934, s * 0.531, 0.295, 0.37, 0.041);
    for (const x of [-1.3, -0.88, 0.85, 1.29])
      car.post(slate, x, 0.21, s * 0.366, 0.322, 0.16).rotation.x = Math.PI / 2;
  }
}

function car(body: Model) {
  body.box(red, 0, 0.53, 0, 2.58, 0.62, 1.2);
  body.box(glass, -0.104, 1, 0, 1.58, 0.5, 1.074);
  body.box(ivory, -0.104, 1.265, 0, 1.68, 0.112, 1.117);
  body.box(red, -0.08, 1, 0, 0.11, 0.49, 1.1);
  body.box(slate, 1.3, 0.42, 0, 0.09, 0.19, 0.65);
  for (const s of sides) {
    body.box(gold, 1.307, 0.63, s * 0.428, 0.079, 0.17, 0.25);
    for (const x of [-0.8, 0.8]) {
      body.post(0x252939, x, 0.29, s * 0.579, 0.58, 0.233).rotation.x = Math.PI / 2;
      body.post(ivory, x, 0.29, s * 0.706, 0.306, 0.039).rotation.x = Math.PI / 2;
    }
  }
}

function bicycle(bike: Model) {
  const wheels = sides.map((s) => {
    const wheel = bike.part(new T.TorusGeometry(0.389, 0.052, 7, 22), 0x253248, s * 0.735, 0.445, 0);
    for (let i = 0; i < 4; i++) {
      const spoke = bike.box(0xd6e2ec, 0, 0, 0, 0.768, 0.016, 0.018);
      spoke.rotation.z = (i * Math.PI) / 4;
      wheel.add(spoke);
    }
    bike.beam(red, [s * 0.735, 0.445, 0], [-0.128, 0.846, 0], 0.066);
    bike.beam(red, [s * 0.735, 0.445, 0], [0.097, 0.44, 0], 0.062);
    return wheel;
  });
  bike.beam(red, [0.735, 0.445, 0], [0.42, 1.15, 0], 0.069);
  bike.beam(red, [-0.134, 0.85, 0], [0.51, 0.925, 0], 0.066);
  bike.box(slate, 0.42, 1.15, 0, 0.068, 0.065, 0.53);
  bike.box(slate, -0.14, 0.87, 0, 0.28, 0.076, 0.226);
  return wheels;
}

export function buildTravelDiorama(icon: string, appearance?: HeroAppearance) {
  const scene = new T.Scene();
  const back = new Model();
  const vehicle = new Model();
  const ship = icon === 'travel-ferry';
  const rail = icon.endsWith('-rail');
  const bike = icon.endsWith('-bicycle');
  const walk = icon.endsWith('-walk');
  const rider = walk || bike ? createHaru(appearance) : undefined;
  const wheels = bike ? bicycle(vehicle) : [];
  if (ship) {
    coast(back, false);
    const liner = ferry();
    liner.scale.setScalar(0.775);
    vehicle.add(liner);
  } else {
    if (icon.startsWith('travel-bridge')) bridge(back);
    else tunnel(back);
    back.box(0x617685, 0, -0.061, 0, 12, 0.135, 1.98);
    if (rail) {
      train(vehicle, icon === 'travel-tunnel-rail');
      for (const s of sides) back.box(slate, 0, 0.035, s * 0.368, 12, 0.071, 0.092);
    } else if (rider) {
      rider.root.position.set(bike ? -0.14 : 0, bike ? 0.316 : 0, 0);
      rider.root.rotation.y = Math.PI / 2;
    } else car(vehicle);
    if (!rail) for (let i = -5; i <= 5; i++) back.box(ivory, i, 0.011, 0.794, 0.55, 0.014, 0.077);
    vehicle.oval(0x3d4a5d, 0, 0.018, 0, rail ? 3.88 : walk ? 0.71 : 2.37, 0.028, 0.705);
  }
  scene.background = new T.Color(0x8adedf);
  const light = new T.DirectionalLight(0xfff2da, 2.17);
  light.position.set(4, 6, 3);
  scene.add(back, vehicle, light, new T.HemisphereLight(0xfff8ec, 0xb3bed1, 1.63));
  // Model shapes, paints and the rider's fabric are normally shared with the field.
  // Give this short-lived WebGL context its own resources and disposal listeners.
  const shapes = new Map<T.BufferGeometry, T.BufferGeometry>();
  const paints = new Map<T.Material, T.Material>();
  scene.traverse((part) => {
    if (!(part instanceof T.Mesh)) return;
    const shape: T.BufferGeometry = part.geometry;
    if (!shapes.has(shape)) shapes.set(shape, shape.clone());
    part.geometry = shapes.get(shape)!;
  });
  if (rider) vehicle.add(rider.root);
  scene.traverse((part) => {
    if (!(part instanceof T.Mesh)) return;
    const paint: T.Material = part.material;
    if (!paints.has(paint)) paints.set(paint, paint.clone());
    part.material = paints.get(paint)!;
  });
  return {
    scene,
    vehicle,
    frame(p: number) {
      vehicle.position.x = (p - 0.5) * (ship ? 2.58 : walk ? 2.24 : 2.69);
      if (ship) {
        vehicle.position.y = 0.047 * Math.sin(p * Math.PI * 4);
        vehicle.rotation.z = 0.038 * Math.sin(p * Math.PI * 3);
      }
      for (const wheel of wheels) wheel.rotation.z = -vehicle.position.x / 0.44;
      if (rider) {
        rider.animate(p * 1.4, p * 3.3 * Math.PI, walk && p > 0 && p < 1, Math.PI / 2);
        if (bike) {
          // Each ankle follows its pedal while the arms reach the handlebar.
          for (const side of sides) {
            const name = side > 0 ? 'left' : 'right';
            const elbow = rider.root.getObjectByName(name + 'Elbow')!;
            elbow.parent!.rotation.x = -0.93;
            elbow.rotation.x = -0.61;
            const knee = rider.root.getObjectByName(name + 'Knee')!;
            const turn = side * Math.cos(p * 3.3 * Math.PI);
            const hip = -0.97 + 0.31 * turn;
            const bend = 0.86 - 0.38 * turn;
            knee.parent!.rotation.x = hip;
            knee.rotation.x = bend;
            rider.root.getObjectByName(name + 'Ankle')!.rotation.x = -hip - bend;
          }
        }
      }
    },
    dispose() {
      rider?.dispose();
      for (const shape of shapes.values()) shape.dispose();
      for (const paint of paints.values()) paint.dispose();
      scene.clear();
    },
  };
}

export function mountTravelDiorama(canvas: HTMLCanvasElement, icon: string, appearance?: HeroAppearance) {
  const context = createAcceleratedContext(canvas, { antialias: true, alpha: false });
  if (!context) return;
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true });
  renderer.setSize(400, 250, false);
  const model = buildTravelDiorama(icon, appearance);
  const camera = new T.OrthographicCamera(-3.5, 3.5, 2.1875, -2.1875, 0.01, 60);
  camera.position.set(3.34, 3.42, 7.2);
  camera.lookAt(0, 0.9, 0);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const draw = (p: number) => {
    model.frame(p);
    renderer.render(model.scene, camera);
    canvas.dataset.rendered = 'true';
  };
  let request = 0;
  return {
    play(phase: 'confirm' | 'moving' | 'arrived', duration: number) {
      cancelAnimationFrame(request);
      if (reduced.matches) return draw(0.35);
      if (phase !== 'moving') return draw(phase === 'arrived' ? 1 : 0);
      const start = performance.now();
      const tick = (now: number) => {
        const p = T.MathUtils.clamp((now - start) / Math.max(1, duration), 0, 1);
        draw(p);
        if (p < 1) request = requestAnimationFrame(tick);
      };
      tick(start);
    },
    dispose() {
      cancelAnimationFrame(request);
      model.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
