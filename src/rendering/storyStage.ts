import * as T from 'three';
import { createAcceleratedContext, isSoftwareRenderer, softwareFrames } from './acceleratedCanvas';
import { createHaru } from './aomoriAvatar/haru';
import { createMichiru } from './aomoriAvatar/michiru';
import type { HeroAppearance } from './characters';
import { storyShot } from './storyShots';
import { buildStorySet } from './storySet';
import { disposeStoryObjects } from './storyShapes';
import { storyActors } from './storyActors';

export type StoryCue = 'hero' | 'fairy' | 'shiori' | 'both' | 'alone';

/** One renderer for the entire conversation. Offstage arrivals still use the live field behind the actors. */
export function createStoryStage(canvas: HTMLCanvasElement, appearance: HeroAppearance) {
  const context = createAcceleratedContext(canvas, { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true });
  const slow = isSoftwareRenderer(context) ? softwareFrames(context) : null;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(28, 16 / 9, 0.05, 42);
  const key = new T.DirectionalLight(0xffefd5, 2.12);
  key.position.set(-3, 6, 5);
  const edge = new T.DirectionalLight(0xffda96, 2.35);
  edge.position.set(4, 3, -4);
  const hero = createHaru(appearance);
  const fairy = createMichiru();
  const sky = new T.HemisphereLight(0xfff9ef, 0xc6c2ea, 1.53);
  scene.add(sky, key, edge, hero.root, fairy.root);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let set: ReturnType<typeof buildStorySet> | undefined;
  let actors: ReturnType<typeof storyActors> | undefined;
  let shot: ReturnType<typeof storyShot> | undefined;
  let cue: StoryCue = 'both';
  let pan = 0;
  let focus = 0;
  let last = -Infinity;
  const wide = canvas.classList.contains('nq-cutscene-stage');
  function resize() {
    const ratio =
      canvas.clientWidth && canvas.clientHeight ? canvas.clientWidth / canvas.clientHeight : 16 / 9;
    // 全画面の物語ではカメラの前後位置を保ち、縦に広い分だけ上下を映す。
    const width = Math.round((slow ? 720 : 960) * Math.min(1, ratio * (wide ? 1.5 : 9 / 16)));
    if (wide) camera.zoom = Math.min(1, (ratio * 9) / 16);
    renderer.setSize(width, Math.round(width / ratio), false);
    camera.aspect = ratio;
    camera.updateProjectionMatrix();
    if (last !== -Infinity) draw(performance.now(), true);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  function clearSet() {
    if (set) {
      scene.remove(set.root);
      set.dispose();
      set = undefined;
    }
    if (actors) {
      scene.remove(actors.root);
      actors.dispose();
      actors = undefined;
    }
  }
  function switchShot(next?: ReturnType<typeof storyShot>) {
    clearSet();
    shot = next;
    const night = shot?.night;
    const backdrop = night ? 0x263663 : 0x95d9fa;
    scene.background = shot ? new T.Color(backdrop) : null;
    scene.fog = shot ? new T.Fog(backdrop, 8.9, night ? 19 : 27) : null;
    key.color.setHex(night ? 0xffdbb6 : 0xffefd5);
    key.intensity = night ? 1.52 : 2.12;
    edge.color.setHex(night ? 0x849aff : 0xffda96);
    sky.color.setHex(night ? 0x94a1ec : 0xfff9ef);
    sky.intensity = night ? 1.15 : 1.53;
    hero.root.visible = shot?.hero ?? true;
    hero.root.position.set(shot ? -1.23 : -0.77, shot ? 0.052 : 0, 0);
    fairy.root.scale.setScalar(!shot || shot.id === 19 ? 1.32 : 0.83);
    if (!shot) return;
    set = buildStorySet(shot);
    actors = storyActors(shot);
    scene.add(set.root, actors.root);
  }
  function draw(now: number, force = false) {
    if (!force && (document.hidden || now - last < 1000 / 40)) return;
    if (slow && !slow.ready(now, true, force)) return;
    const time = reduced.matches ? 0 : now / 1000;
    const dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    const reading = cue === 'shiori';
    const target = reading || cue === 'fairy' ? 1 : cue === 'hero' ? -1 : 0;
    pan = reduced.matches ? 0 : T.MathUtils.damp(pan, target, 6, dt);
    if (shot) {
      // Keep feet just above the dialogue on wide cutscenes, or centre the full
      // company in the separate area beside a choice or nickname prompt.
      const frame = wide ? 3.99 : Math.max(2.92, 5.39 / camera.aspect);
      const aim = wide ? 0.54 : 1.13;
      const drift = 0.072 * Math.sin(time * 0.46);
      focus = reduced.matches ? 0 : T.MathUtils.damp(focus, reading && shot.journey ? 1 : 0, 5, dt);
      camera.position.set(pan * 0.28 + drift, aim + 1.12, frame * (2 - 0.09 * focus));
      camera.lookAt(pan * 0.09 + 0.28 * focus, aim + focus * 0.05, 0);
    } else {
      camera.position.set(pan * 0.2, 1.35, 5.22 - Math.abs(pan) * 0.1);
      camera.lookAt(pan * 0.08, 1.1, 0);
    }
    if (hero.root.visible) hero.animate(time, 0, false, 0.54 + pan * 0.13);
    fairy.root.visible =
      (shot?.hero ?? true) && cue !== 'alone' && (!shot || shot.id === 19 || cue === 'fairy');
    if (fairy.root.visible) {
      const lift = Math.sin(time * 2.65);
      const side = shot && shot.id !== 19 ? -0.39 : 0.76;
      fairy.root.position.set(
        side + 0.026 * Math.sin(time * 1.64),
        (side < 0 ? 1.29 : 0.88) + 0.049 * lift,
        0.2 + pan * 0.05,
      );
      fairy.root.rotation.set(0.33 + 0.024 * lift, -0.55 + pan * 0.13, 0.04 * Math.sin(time * 1.7));
      fairy.animate(time);
    }
    set?.animate(time, reading);
    actors?.animate(time, reduced.matches, reading);
    renderer.render(scene, camera);
    slow?.submitted(now);
  }
  function motionChanged() {
    renderer.setAnimationLoop(reduced.matches ? null : (now) => draw(now));
    if (reduced.matches && last !== -Infinity) draw(performance.now(), true);
  }
  reduced.addEventListener('change', motionChanged);
  motionChanged();

  return {
    cue(next: StoryCue, token?: string, beat = 0) {
      const nextShot = token ? storyShot(token, beat) : undefined;
      const changed =
        shot?.id !== nextShot?.id ||
        shot?.journey?.kind !== nextShot?.journey?.kind ||
        shot?.journey?.area !== nextShot?.journey?.area ||
        shot?.prop !== nextShot?.prop ||
        shot?.resident !== nextShot?.resident ||
        shot?.partner !== nextShot?.partner ||
        shot?.recruit !== nextShot?.recruit;
      if (changed) switchShot(nextShot);
      const reveal = cue !== next;
      cue = next;
      if (last === -Infinity || reveal || changed) draw(performance.now(), true);
    },
    dispose() {
      observer.disconnect();
      reduced.removeEventListener('change', motionChanged);
      renderer.setAnimationLoop(null);
      slow?.dispose();
      clearSet();
      hero.dispose();
      disposeStoryObjects(fairy.root);
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
