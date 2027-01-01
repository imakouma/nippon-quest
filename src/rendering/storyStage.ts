import * as T from 'three';
import { createAcceleratedContext, isSoftwareRenderer, softwareFrames } from './acceleratedCanvas';
import { createHaru } from './aomoriAvatar/haru';
import { createMichiru } from './aomoriAvatar/michiru';
import type { HeroAppearance } from './characters';

export type StoryCue = 'hero' | 'fairy' | 'both' | 'alone';

/** The map stays live behind this transparent two-shot. Both actors share one camera and light rig. */
export function createStoryStage(canvas: HTMLCanvasElement, appearance: HeroAppearance) {
  const context = createAcceleratedContext(canvas, { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true });
  const slow = isSoftwareRenderer(context) ? softwareFrames(context) : null;
  renderer.setSize(slow ? 720 : 960, slow ? 405 : 540, false);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(28, 16 / 9, 0.05, 12);
  const key = new T.DirectionalLight(0xffefd5, 2.12);
  key.position.set(-3, 6, 5);
  const edge = new T.DirectionalLight(0xffda96, 2.35);
  edge.position.set(4, 3, -4);
  const hero = createHaru(appearance);
  const fairy = createMichiru();
  scene.add(new T.HemisphereLight(0xfff9ef, 0xc6c2ea, 1.53), key, edge, hero.root, fairy.root);
  hero.root.position.x = -0.77;
  fairy.root.scale.setScalar(1.32);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let cue: StoryCue = 'both';
  let pan = 0;
  let last = -Infinity;
  function draw(now: number, force = false) {
    if (!force && (document.hidden || now - last < 1000 / 40)) return;
    if (slow && !slow.ready(now, true, force)) return;
    const time = reduced.matches ? 0 : now / 1000;
    const dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    const target = cue === 'fairy' ? 1 : cue === 'hero' ? -1 : 0;
    pan = reduced.matches ? 0 : T.MathUtils.damp(pan, target, 6, dt);
    camera.position.set(pan * 0.2, 1.35, 5.22 - Math.abs(pan) * 0.1);
    camera.lookAt(pan * 0.08, 1.1, 0);
    hero.animate(time, 0, false, 0.54 + pan * 0.13);
    fairy.root.visible = cue !== 'alone';
    const lift = Math.sin(time * 2.65);
    fairy.root.position.set(0.76 + 0.026 * Math.sin(time * 1.64), 0.88 + 0.049 * lift, 0.2 + pan * 0.05);
    fairy.root.rotation.set(0.33 + 0.024 * lift, -0.55 + pan * 0.13, 0.04 * Math.sin(time * 1.7));
    fairy.animate(time);
    renderer.render(scene, camera);
    slow?.submitted(now);
  }
  const loop = (now: number) => draw(now);
  function motionChanged() {
    renderer.setAnimationLoop(reduced.matches ? null : loop);
    if (reduced.matches && last !== -Infinity) draw(performance.now(), true);
  }
  reduced.addEventListener('change', motionChanged);
  motionChanged();

  return {
    cue(next: StoryCue) {
      const reveal = (cue === 'alone') !== (next === 'alone');
      cue = next;
      if (last === -Infinity || reveal) draw(performance.now(), true);
    },
    dispose() {
      reduced.removeEventListener('change', motionChanged);
      renderer.setAnimationLoop(null);
      slow?.dispose();
      hero.dispose();
      const resources = new Set<T.Material | T.BufferGeometry>();
      fairy.root.traverse((node) => {
        if (!(node instanceof T.Mesh)) return;
        resources.add(node.geometry);
        for (const material of Array.isArray(node.material) ? node.material : [node.material])
          resources.add(material);
      });
      for (const resource of resources) resource.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
