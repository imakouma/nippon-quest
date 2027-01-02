import * as T from 'three';
import { createRng } from '../../core/rng';
import { createAcceleratedContext } from '../acceleratedCanvas';
import { createHaru } from '../aomoriAvatar/haru';
import type { HeroAppearance } from '../characters';
import { headland } from './headland';
import { morningSea } from './morningSea';

/** Preserve the original horizontal framing of the hero, tree and sunrise as the viewport grows taller. */
export function createDawn(appearance?: HeroAppearance) {
  const canvas = document.createElement('canvas');
  const context = createAcceleratedContext(canvas, {
    alpha: false,
    antialias: true,
    preserveDrawingBuffer: false,
  });
  if (!context) return;
  try {
    const renderer = new T.WebGLRenderer({ canvas, context });
    renderer.setSize(960, 540, false);
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(38, 16 / 9, 0.1, 240);
    camera.position.set(0, 2.2, 11.6);
    camera.rotation.x = 0.045;
    const dawn = new T.DirectionalLight(0xffdea0, 2.55);
    dawn.position.set(8, 5, -6);
    const fill = new T.DirectionalLight(0xffe0d0, 1.1);
    fill.position.set(4, 4, 6);
    scene.add(new T.HemisphereLight(0xfff1eb, 0x9884ac, 1.69), dawn, fill);
    const land = headland();
    const sea = morningSea(scene);
    const hero = createHaru(appearance);
    hero.root.position.set(-3.48, 0.015, 0);
    hero.root.rotation.y = Math.PI - 0.48;
    const shadow = new T.Mesh(
      new T.CircleGeometry(0.39, 24),
      new T.MeshBasicMaterial({ color: 0x281642, transparent: true, opacity: 0.42 }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(1.4, 0.63, 1);
    shadow.position.set(-3.59, 0.011, 0.05);
    scene.add(hero.root, land, shadow);

    const petals = new T.InstancedMesh(
      new T.IcosahedronGeometry(1),
      new T.MeshBasicMaterial({ color: 0xffbfd1 }),
      36,
    );
    petals.frustumCulled = false;
    scene.add(petals);
    const leaf = new T.Object3D();
    const rng = createRng('dawn:petals');
    const starts = Array.from({ length: petals.count }, () => ({
      x: -7 + rng.next() * 3,
      y: 2 + rng.next() * 2.1,
      z: rng.next() * 3.5,
      speed: 0.05 + rng.next() * 0.055,
      shift: rng.next(),
    }));
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let last = -Infinity;
    function draw(now: number) {
      if (context!.isContextLost() || now - last < 1000 / 24 || (reduced.matches && last >= 0)) return false;
      last = now;
      const t = now / 1000;
      sea.time.value = t;
      hero.animate(t, 0, false);
      starts.forEach(({ x, y, z, speed, shift }, i) => {
        const p = (t * speed + shift) % 1;
        leaf.position.set(x + p * 9 + 0.42 * Math.sin(p * 15), y - p * 5.2, z + p * 1.5);
        leaf.rotation.set(p * 21, p * 15, p * 25);
        const r = Math.min(1, p * 12, (1 - p) * 8) * 0.058;
        leaf.scale.set(r, r * 0.56, r * 0.13);
        leaf.updateMatrix();
        petals.setMatrixAt(i, leaf.matrix);
      });
      petals.instanceMatrix.needsUpdate = true;
      renderer.render(scene, camera);
      return true;
    }
    const observer = new ResizeObserver(() => {
      const height = Math.max(540, canvas.clientHeight);
      // Keep a bounded drawing buffer even in a very narrow desktop window.
      const scale = Math.min(1, 1620 / height);
      const width = Math.round(960 * scale);
      const rows = Math.round(height * scale);
      renderer.setSize(width, rows, false);
      camera.aspect = 960 / height;
      camera.zoom = 540 / height;
      camera.updateProjectionMatrix();
      sea.resolution.value.set(width, rows);
      const now = Math.max(0, last);
      last = -Infinity;
      draw(now);
    });
    observer.observe(canvas);
    draw(0);
    return {
      canvas,
      draw,
      dispose() {
        observer.disconnect();
        hero.dispose();
        sea.dispose();
        petals.dispose();
        for (const mesh of [land, shadow, petals]) {
          mesh.geometry.dispose();
          mesh.material.dispose();
        }
        renderer.dispose();
        renderer.forceContextLoss();
      },
    };
  } catch (error) {
    context.getExtension('WEBGL_lose_context')?.loseContext();
    throw error;
  }
}
