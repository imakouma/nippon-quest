import { sceneDraw } from '../sceneDraw';
import * as T from 'three';
import { createHaru } from '../../../src/rendering/aomoriAvatar/haru';
import type { HeroAppearance } from '../../../src/rendering/characters';
import type { Walk } from '../walk';
import { buildRoom } from './models';
import { createKeepers } from './keeperMotion';
import { entry, roomLayout, type House } from './plan';

const angle = { north: Math.PI, south: 0, east: Math.PI / 2, west: -Math.PI / 2 };

export function roomView(house: House, appearance?: HeroAppearance) {
  const canvas = document.createElement('canvas');
  const room = roomLayout(house);
  const model = buildRoom(
    house,
    room.filter((f) => f.kind !== 'keeper'),
  );
  const spot = room.find((f) => f.kind === 'keeper');
  const keeper =
    spot && house.role !== 'home'
      ? createKeepers(house.town, [{ x: spot.x, z: spot.z, costume: house.role }])
      : undefined;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const draw = sceneDraw(renderer, 1870000);
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-9, 9, 5, -5, 0.1, 70);
  camera.position.set(6, 20.8, 27.2);
  camera.lookAt(6, 0.8, 3.2);
  const sun = new T.DirectionalLight(0xffeac8, 2.06);
  sun.position.set(0.5, 12, 6);
  sun.target.position.set(6, 0, 3);
  sun.castShadow = renderer.shadowMap.enabled;
  sun.shadow.mapSize.setScalar(1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 0.25, far: 32 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.012;
  sun.shadow.bias = -0.00025;
  scene.add(sun, sun.target, new T.HemisphereLight(0xfff5e7, 0xffd1be, 1.76));
  const paint = new T.MeshLambertMaterial();
  const walls = model.finish(paint);
  scene.add(walls);
  if (keeper) scene.add(keeper.root);
  for (const x of [1.03, 10.97]) {
    const lamp = new T.PointLight(0xffad53, 2.6, 4);
    lamp.position.set(x, 2.32, 0.87);
    scene.add(lamp);
  }
  const furnace = room.find((f) => f.kind === 'forge');
  if (furnace) {
    const forge = new T.PointLight(0xff6618, 3.8, 3.7);
    forge.position.set(furnace.x + 1, 0.86, furnace.z + 1.72);
    scene.add(forge);
  }
  const haru = createHaru(appearance);
  const shade = new T.Mesh(
    new T.CircleGeometry(0.37, 24),
    new T.MeshBasicMaterial({ color: 0x431d10, transparent: true, opacity: 0.28, depthWrite: false }),
  );
  shade.rotation.x = -Math.PI / 2;
  scene.add(shade, haru.root);
  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = w / h,
      span = Math.max(10.08, 15.5 / ratio);
    Object.assign(camera, {
      left: (-span * ratio) / 2,
      right: (span * ratio) / 2,
      top: span / 2,
      bottom: -span / 2,
    });
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(2, devicePixelRatio, Math.sqrt(draw.maxPixels / (w * h))));
    renderer.setSize(w, h, false);
    renderer.shadowMap.needsUpdate = true;
  };
  const size = new T.Vector2();
  let walking = false,
    lastShadow = 0;
  return {
    canvas,
    room,
    lost: () => renderer.getContext().isContextLost(),
    warm() {
      // The detached canvas is still small. Upload the actual room without attaching input or UI.
      haru.root.position.set(entry.x, 0.045, entry.z);
      renderer.shadowMap.needsUpdate = true;
      draw.render(scene, camera, performance.now(), false, true);
    },
    frame(now: number, walk: Walk, first = false) {
      if (first) {
        haru.resetMotion();
        walking = false;
        renderer.shadowMap.needsUpdate = true;
      }
      renderer.getSize(size);
      // Resizing clears the WebGL buffer. Redraw in the same frame, also during rotation.
      const resized = size.x !== canvas.clientWidth || size.y !== canvas.clientHeight;
      if (resized) resize();
      const { x, z } = walk.position();
      haru.root.position.set(x, 0.045, z);
      shade.position.set(x, 0.069, z);
      haru.animate(now / 1000, walk.phase, walk.moving, angle[walk.facing]);
      keeper?.animate(now / 1000, x, z, reduced.matches);
      if (walk.moving || walking || (keeper && !reduced.matches && now - lastShadow > 130)) {
        renderer.shadowMap.needsUpdate = true;
        lastShadow = now;
      }
      draw.render(scene, camera, now, walk.moving || walking, first || resized);
      walking = walk.moving;
    },
    atExit(event: MouseEvent) {
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      const top = new T.Vector3(5, 0, 6.65).project(camera);
      const bottom = new T.Vector3(7, -0.61, 8.58).project(camera);
      return (
        x >= (1 + top.x) / 2 && x <= (1 + bottom.x) / 2 && y >= (1 - top.y) / 2 && y <= (1 - bottom.y) / 2
      );
    },
    dispose() {
      scene.traverse((o) => {
        if (o instanceof T.InstancedMesh) o.dispose();
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
            if (m.map instanceof T.Texture) m.map.dispose();
            m.dispose();
          }
        }
      });
      sun.shadow.dispose();
      draw.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
