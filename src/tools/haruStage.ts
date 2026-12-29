import * as T from 'three';
import { STEP_DURATION_MS } from '../core/world/playerLocomotion';
import { createHaru } from '../rendering/aomoriAvatar/haru';
import { createHaruStage, HARU_FULL_FRAME, type Shape } from '../rendering/aomoriAvatar/portrait';
import type { HeroAppearance } from '../rendering/characters';

export function walkPreview(canvas: HTMLCanvasElement, barber = false) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const { scene, camera, thumbnails } = createHaruStage(renderer, barber);
  const pivot = new T.Group();
  scene.add(pivot);
  let actor: ReturnType<typeof createHaru>;
  let yaw = 0,
    tilt = 0.094,
    zoom = 1,
    phase = 0,
    last = 0;
  let walking = false;
  let dressed = false;
  let drag: { x: number; y: number; angle: number; tilt: number } | undefined;

  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const pixelRatio = Math.min(2, window.devicePixelRatio);
    renderer.setSize(Math.round(w * pixelRatio), Math.round(h * pixelRatio), false);
    const span =
      Math.max(dressed ? 2.55 : 2 * HARU_FULL_FRAME.halfHeight, ((dressed ? 2.22 : 1.22) * h) / w) / zoom;
    camera.top = span / 2;
    camera.bottom = -camera.top;
    camera.right = (span * w) / (2 * h);
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
  }
  function scale(factor: number) {
    zoom = T.MathUtils.clamp(zoom * factor, 0.72, 2.85);
    resize();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  function draw(now: number) {
    const dt = Math.min(0.07, (now - last) / 1000);
    last = now;
    const delta = yaw - pivot.rotation.y;
    pivot.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 12));
    if (walking) phase += (dt * Math.PI * 1000) / STEP_DURATION_MS;
    actor.animate(now / 1000, phase, walking, 0);
    const y =
      (dressed ? 1.105 : HARU_FULL_FRAME.center) + Math.max(0, 1 - 1 / zoom) * (0.75 + actor.headOffset);
    camera.position.set(0, y + 9 * Math.sin(tilt), 9 * Math.cos(tilt));
    camera.lookAt(0, y, 0);
    renderer.render(scene, camera);
  }
  return {
    set(look: HeroAppearance, send: (part: Shape, images: string[]) => void) {
      if (actor) {
        pivot.remove(actor.root);
        actor.dispose();
      }
      dressed = !!look.equipment;
      actor = createHaru(look);
      pivot.add(actor.root);
      const angle = pivot.rotation.y;
      pivot.rotation.y = 0;
      if (!dressed)
        thumbnails(actor, look, {
          hairStyle: (images) => send('hairStyle', images),
          eyes: barber ? undefined : (images) => send('eyes', images),
          faceShape: barber ? undefined : (images) => send('faceShape', images),
          bodyType: barber ? undefined : (images) => send('bodyType', images),
        });
      pivot.rotation.y = angle;
      resize();
      draw(performance.now());
      renderer.setAnimationLoop(draw);
    },
    scale,
    turn(angle: number, reset = false) {
      yaw = angle;
      tilt = 0.094;
      if (reset) {
        zoom = 1;
        resize();
      }
    },
    walk(value: boolean) {
      walking = value;
    },
    start(x: number, y: number) {
      drag = { x, y, angle: pivot.rotation.y, tilt };
    },
    move(x: number, y: number) {
      if (!drag) return false;
      pivot.rotation.y = yaw = drag.angle + (x - drag.x) * 0.012;
      tilt = T.MathUtils.clamp(drag.tilt + (y - drag.y) * 0.006, -0.25, 0.9);
      return true;
    },
    end() {
      drag = undefined;
    },
    dispose() {
      observer.disconnect();
      renderer.setAnimationLoop(null);
      actor?.dispose();
      renderer.dispose();
    },
  };
}
