import * as T from 'three';
import { createHaru } from './haru';
import { buildGround } from './land';
import { buildRiver } from './river';
import { buildVillage, Scenery } from './scenery';
import { Walk, type Direction } from './walk';
import labels from './content/ja.json';

const canvas = document.querySelector('canvas')!;
const grid = document.querySelector<HTMLButtonElement>('#grid')!;
const walk = new Walk();
const angles = { north: Math.PI, south: 0, west: -Math.PI / 2, east: Math.PI / 2 };
const keys = new Map<string, Direction>([
  ['ArrowUp', 'north'],
  ['ArrowDown', 'south'],
  ['ArrowLeft', 'west'],
  ['ArrowRight', 'east'],
  ['KeyW', 'north'],
  ['KeyS', 'south'],
  ['KeyA', 'west'],
  ['KeyD', 'east'],
]);

function controls() {
  const held = new Map<string, Direction>();
  let queued: Direction | undefined;
  let repeatAfter = 0;
  function press(id: string, direction: Direction) {
    held.set(id, direction);
    queued = direction;
    // Give a tap time to release before starting continuous movement.
    repeatAfter = performance.now() + 245;
  }
  document.addEventListener('keydown', (e) => {
    const direction = keys.get(e.code);
    if (!direction || e.metaKey || e.altKey || e.ctrlKey) return;
    e.preventDefault();
    if (!e.repeat) press(e.code, direction);
  });
  document.addEventListener('keyup', (e) => held.delete(e.code));
  const pad = document.querySelectorAll<HTMLButtonElement>('[data-dir]');
  pad.forEach((button) => {
    const direction = button.dataset.dir as Direction;
    button.ariaLabel = labels[direction];
    button.onpointerdown = (e) => {
      if (e.button !== 0) return;
      button.setPointerCapture(e.pointerId);
      press(String(e.pointerId), direction);
    };
    const release = (e: PointerEvent) => held.delete(String(e.pointerId));
    button.onpointerup = button.onpointercancel = button.onlostpointercapture = release;
    button.onclick = (e) => {
      if (e.detail === 0) queued = direction;
    };
  });
  function reset() {
    held.clear();
    queued = undefined;
  }
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', reset);
  return () => {
    const direction =
      queued ?? (performance.now() >= repeatAfter ? Array.from(held.values()).at(-1) : undefined);
    queued = undefined;
    return direction;
  };
}

function play(context: WebGL2RenderingContext) {
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: false });
  renderer.shadowMap.enabled = true;
  // The sun and scenery are fixed. Only the soft contact shadow follows Haru.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  scene.background = new T.Color(0x97d452);
  const camera = new T.OrthographicCamera(-8, 8, 5, -5, 0.1, 85);
  const sky = new T.HemisphereLight(0xfff8ed, 0xffd8ba, 1.86);
  const sun = new T.DirectionalLight(0xfff3d3, 2.02);
  sun.position.set(-9, 15, 7);
  sun.castShadow = true;
  const shadowSize = matchMedia('(pointer: coarse)').matches ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, bottom: -15, top: 15, near: 0.5, far: 50 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.023;
  sun.shadow.bias = -0.00022;
  scene.add(sun, sky);

  const world = new Scenery();
  const { grass, guide } = buildGround(world);
  const crowns = buildVillage(world);
  const river = buildRiver();
  const haru = createHaru();
  scene.add(grass, guide, river.group, world.finish(), haru.root, ...crowns.map((item) => item.crown));

  const contact = new T.Mesh(
    new T.CircleGeometry(0.36, 28),
    new T.MeshBasicMaterial({ color: 0x3c1709, transparent: true, opacity: 0.22, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  scene.add(contact);
  const direction = controls();
  grid.onclick = () => {
    guide.visible = !guide.visible;
    grid.setAttribute('aria-pressed', String(guide.visible));
  };
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const ratio = w / h;
    const span = T.MathUtils.clamp(16 / ratio, 8.5, 13);
    camera.top = span / 2;
    camera.bottom = -span / 2;
    camera.right = (span * ratio) / 2;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.5, devicePixelRatio, Math.sqrt(1600000 / (w * h))));
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener('resize', resize);
  const pad = document.querySelectorAll<HTMLButtonElement>('[data-dir]');
  let last = performance.now();
  let trackedHeight = 0;
  function frame(now: number) {
    if (document.hidden) return;
    const delta = T.MathUtils.clamp(now - last, 0, 64);
    last = now;
    walk.advance(delta);
    if (!walk.moving) {
      const key = direction();
      if (key) walk.begin(key);
    }
    const { x, y, z } = walk.position();
    const tile = walk.tile.x + ',' + walk.tile.z;
    if (canvas.dataset.playerTile !== tile) canvas.dataset.playerTile = tile;
    for (const button of pad)
      button.classList.toggle('pressed', walk.moving && button.dataset.dir === walk.facing);
    haru.root.position.set(x, y, z);
    haru.root.rotation.y = angles[walk.facing];
    contact.position.set(x, y + 0.025, z);
    haru.animate(now / 1000, walk.phase, walk.moving);
    river.animate(now / 1000);

    // Keep the player's face visible when walking behind a tree.
    for (const tree of crowns) {
      const obscured = Math.abs(tree.x - x) < 1.39 && tree.z > z && tree.z - z < 3.4;
      const opacity = T.MathUtils.damp(tree.material.opacity, obscured ? 0.12 : 1, 20, delta / 1000);
      tree.material.opacity = opacity > 0.99 ? 1 : opacity;
      tree.material.transparent = tree.material.opacity < 1;
      tree.material.depthWrite = !tree.material.transparent;
    }
    trackedHeight = T.MathUtils.damp(trackedHeight, y, 9, delta / 1000);
    camera.position.set(x, trackedHeight + 14.87, z + 17);
    camera.lookAt(x, trackedHeight + 0.87, z);
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(frame);
}

document.title = labels.title;
document.querySelector('small')!.textContent = labels.area;
document.querySelector('h1')!.textContent = labels.location;
document.querySelector('nav')!.ariaLabel = labels.move;
canvas.ariaLabel = labels.title;
grid.ariaLabel = grid.title = labels.grid;
const context = canvas.getContext('webgl2', { alpha: false, antialias: true });
if (context) play(context);
else {
  const alert = document.querySelector('p')!;
  alert.textContent = labels.noGraphics;
  alert.hidden = false;
}
