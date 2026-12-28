import * as Three from 'three';
import { createAcceleratedContext } from '../acceleratedCanvas';
import { animateFieldBoss, createFieldBoss } from './fieldBoss';

const portraitSize = 96;

/** One transparent drawing surface for every nearby boss in a Phaser map. */
export function createBossPortraitRenderer() {
  const canvas = document.createElement('canvas');
  const context = createAcceleratedContext(canvas, { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new Three.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setClearColor(0, 0);
  renderer.setSize(portraitSize, portraitSize, false);
  const scene = new Three.Scene();
  const sun = new Three.DirectionalLight(0xfff0d5, 2.43);
  sun.position.set(-4, 7, 5);
  scene.add(new Three.HemisphereLight(0xfff8ed, 0xc1b093, 1.48), sun);

  function create(id: string) {
    const boss = createFieldBoss(id);
    if (!boss) return;
    boss.geometry.computeBoundingSphere();
    const bounds = boss.geometry.boundingSphere!;
    // Include the entire turn, including wings, and leave room for the idle movement.
    const half = Math.max(1.3, bounds.radius + bounds.center.distanceTo(new Three.Vector3(0, 0.95, 0))) * 1.1;
    const camera = new Three.OrthographicCamera(-half, half, half, -half, 0.1, 40);
    camera.position.set(0, 4.5, 8);
    camera.lookAt(0, 0.95, 0);
    camera.updateMatrixWorld();
    const feet = (1 - new Three.Vector3().project(camera).y) / 2;

    return {
      feet,
      draw(
        target: CanvasRenderingContext2D,
        now: number,
        delta: number,
        heading: number | undefined,
        reduced: boolean,
      ) {
        animateFieldBoss(boss, now, delta, heading, reduced);
        scene.add(boss);
        renderer.render(scene, camera);
        scene.remove(boss);
        target.clearRect(0, 0, canvas.width, canvas.height);
        target.drawImage(canvas, 0, 0);
      },
      dispose() {
        boss.geometry.dispose();
        boss.material.dispose();
      },
    };
  }

  return {
    size: portraitSize,
    create,
    lost: () => context.isContextLost(),
    dispose() {
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
