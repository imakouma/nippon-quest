import * as T from 'three';
import { createHaru } from './haru';
import { buildGround } from './land';
import { buildRiver } from './river';
import { buildVillage, Scenery } from './scenery';
import { Orbit, Walk, worldDirection, type Direction } from './walk';
import labels from './content/ja.json';

const canvas = document.querySelector('canvas')!;
const grid = document.querySelector<HTMLButtonElement>('#grid')!;
const walk = new Walk();
const orbit = new Orbit();
const compass = document.querySelector<HTMLElement>('#homeView span')!;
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
  function press(id: string, direction: Direction) {
    held.set(id, direction);
    queued = direction;
  }
  const views = {
    leftView: () => orbit.turn(-1),
    rightView: () => orbit.turn(1),
    homeView: () => orbit.home(),
  };
  for (const id of ['leftView', 'rightView', 'homeView'] as const) {
    const button = document.getElementById(id)!;
    button.ariaLabel = button.title = labels[id];
    button.onclick = views[id];
  }
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey || e.repeat) return;
    if (e.code === 'KeyQ') views.leftView();
    if (e.code === 'KeyE') views.rightView();
    if (e.code === 'KeyR') views.homeView();
    const direction = keys.get(e.code);
    if (!direction) return;
    e.preventDefault();
    press(e.code, direction);
  });
  document.addEventListener('keyup', (e) => held.delete(e.code));
  const pad = document.querySelectorAll<HTMLButtonElement>('[data-dir]');
  const cross = document.querySelector('nav')!;
  pad.forEach((button) => {
    const direction = button.dataset.dir as Direction;
    button.ariaLabel = labels[direction];
    button.onpointerdown = (e) => {
      if (e.button !== 0) return;
      button.setPointerCapture(e.pointerId);
      press(String(e.pointerId), direction);
    };
    button.onpointermove = (e) => {
      const id = String(e.pointerId);
      if (!button.hasPointerCapture(e.pointerId)) return;
      const bounds = cross.getBoundingClientRect();
      const dx = e.clientX - bounds.left - bounds.width / 2;
      const dy = e.clientY - bounds.top - bounds.height / 2;
      const distance = Math.hypot(dx, dy);
      if (distance < bounds.width * 0.12 || distance > bounds.width * 0.85) {
        held.delete(id);
        return;
      }
      const next = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : dy > 0 ? 'south' : 'north';
      if (held.get(id) !== next) press(id, next);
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
    if (orbit.turning) return;
    const direction = queued ?? Array.from(held.values()).at(-1);
    queued = undefined;
    return direction && worldDirection(direction, orbit.turns);
  };
}

// Orthographic view-space distances are in tile units, even while the camera turns.
// Reveal just the part of an obstruction that covers Haru. Keep the ground underfoot.
function cutAwayForeground(material: T.MeshLambertMaterial, focus: T.Vector3) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.haruView = { value: focus };
    shader.fragmentShader =
      'uniform vec3 haruView;\n' +
      shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
       vec3 delta = -vViewPosition - haruView;
       vec2 tilt = normalize(vec2(17., 14.));
       float front = dot(delta.zy, tilt * vec2(1., -1.));
       if (front > 0.40 && dot(delta.yz, tilt) > -0.72) {
         float radius = length(delta.xy * vec2(1.13, 0.90));
         float grain = fract(dot(floor(gl_FragCoord.xy), vec2(0.75488, 0.56984)));
         if (smoothstep(0.71, 1.13, radius) < grain) discard;
       }`,
      );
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

  const ground = new Scenery();
  const { grass, guide } = buildGround(ground);
  ground.house();
  const world = new Scenery();
  const crowns = buildVillage(world);
  const river = buildRiver();
  const haru = createHaru();
  // Railings and fences should stay intact even when they cross Haru's shoes.
  const village = world.finish();
  const landscape = ground.finish(new T.MeshLambertMaterial());
  scene.add(grass, guide, river.group, landscape, village, haru.root, ...crowns);
  const focus = new T.Vector3();
  const foreground = new Set([grass.material]);
  for (const group of [landscape, ...crowns]) {
    group.traverse((part) => {
      if (part instanceof T.Mesh) foreground.add(part.material);
    });
  }
  for (const material of foreground) cutAwayForeground(material, focus);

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
    const span = T.MathUtils.clamp(15.6 / ratio, 8.4, 12);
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
  const target = new T.Vector3(0, 0.88, 0);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let lastView = '';
  function frame(now: number) {
    if (document.hidden) return;
    const delta = T.MathUtils.clamp(now - last, 0, 64);
    last = now;
    orbit.advance(reduced.matches ? 500 : delta);
    const view = orbit.turning ? 'turning' : String(((orbit.turns % 4) + 4) % 4);
    if (orbit.turning || view !== lastView) {
      compass.style.setProperty('--north', orbit.angle + 'rad');
      canvas.dataset.view = view;
      lastView = view;
    }
    walk.advance(delta, direction);
    const { x, y, z } = walk.position();
    const tile = walk.tile.x + ',' + walk.tile.z;
    if (canvas.dataset.playerTile !== tile) canvas.dataset.playerTile = tile;
    const screenFacing = worldDirection(walk.facing, -orbit.turns);
    for (const button of pad)
      button.classList.toggle('pressed', walk.moving && button.dataset.dir === screenFacing);
    haru.root.position.set(x, y, z);
    const yaw = angles[walk.facing] - haru.root.rotation.y;
    haru.root.rotation.y += Math.atan2(Math.sin(yaw), Math.cos(yaw)) * (1 - Math.exp(-delta * 0.025));
    contact.position.set(x, y + 0.025, z);
    haru.animate(now / 1000, walk.phase, walk.moving);
    river.animate(now / 1000);

    const follow = reduced.matches ? 1 : 1 - Math.exp(-delta * 0.014);
    target.x += (x - target.x) * follow;
    target.z += (z - target.z) * follow;
    target.y = T.MathUtils.damp(target.y, y + 0.88, 9, delta / 1000);
    camera.position.set(17 * Math.sin(orbit.angle), 14, 17 * Math.cos(orbit.angle)).add(target);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    focus.set(x, y + 0.94, z).applyMatrix4(camera.matrixWorldInverse);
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
