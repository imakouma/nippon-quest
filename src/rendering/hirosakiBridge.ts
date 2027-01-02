import * as T from 'three';
import { createAcceleratedContext } from './acceleratedCanvas';

// The same spans drive the puzzle, rendered deck and tap targets.
export const bridgeGaps = ['short', 'short', 'long'] as const;
const spans = bridgeGaps.map((size) => (size === 'short' ? 2 : 3.8));
const total = spans.reduce((a, b) => a + b, 0) + bridgeGaps.length * 1.4;

export function bridgeModel() {
  const scene = new T.Scene();
  scene.background = new T.Color(0x216880);
  const camera = new T.OrthographicCamera(-total / 2, total / 2, 2.1, -2.1, 0.1, 40);
  camera.position.set(0, 11, 7);
  camera.lookAt(0, 0, 0.32);
  const key = new T.DirectionalLight(0xffeaca, 2.15);
  key.position.set(-4, 9, 5);
  scene.add(key, new T.HemisphereLight(0xfff8ea, 0x918abc, 1.55));
  const cube = new T.BoxGeometry();
  const round = new T.CylinderGeometry(0.17, 0.2, 1, 10);
  const pebble = new T.DodecahedronGeometry(1, 0);
  const colors = new Map<number, T.MeshLambertMaterial>();
  function part(
    parent: T.Object3D,
    shape: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    if (!colors.has(color)) colors.set(color, new T.MeshLambertMaterial({ color }));
    const mesh = new T.Mesh(shape, colors.get(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
    return mesh;
  }
  part(scene, cube, 0x328c99, 0, -0.61, 0, 14, 0.16, 10);
  const current = new T.Group();
  scene.add(current);
  for (let i = 0; i < 25; i++) {
    const x = ((i * 4.7) % total) - total / 2;
    const z = ((i * 3.4) % 8) - 4;
    part(current, cube, i % 3 ? 0x66c4bc : 0xb8efce, x, -0.51, z, 0.046, 0.02, 0.26 + (i % 4) * 0.12);
    if (i % 3 === 0) part(scene, pebble, i % 2 ? 0x618181 : 0x627573, x, -0.54, z, 0.25, 0.19, 0.3);
  }
  for (const z of [-1, 1]) part(scene, cube, 0x6e4029, 0, 0, z * 0.88, total, 0.2, 0.18);
  let left = -total / 2;
  function pier(x: number) {
    part(scene, cube, 0x8e5331, x, 0.1, 0, 0.51, 0.25, 2.67);
    for (const sign of [-1, 1]) {
      const z = sign * 1.18;
      part(scene, round, 0x75482e, x, 0.07, z, 1.12, 1.42, 1.12);
      part(scene, round, 0xedba73, x, 0.79, z, 1.05, 0.055, 1.05);
      for (const y of [0.43, 0.54]) part(scene, round, 0xd79948, x, y, z, 1.29, 0.09, 1.29);
    }
  }
  const boards = spans.map((width, i) => {
    const center = left + (width + 1.4) / 2;
    const start = center - width / 2;
    const end = center + width / 2;
    pier(start - 0.14);
    pier(end + 0.14);
    left += width + 1.4;
    for (const sign of [-1, 1]) {
      part(scene, cube, 0xffd968, center, 0.126, sign * 0.88, width, 0.035, 0.068);
      part(scene, cube, 0xc17a3e, center + sign * (width / 2 + 0.35), 0.23, 0, 0.69, 0.19, 1.95);
    }
    const board = new T.Group();
    board.name = 'bridge-board-' + i;
    board.visible = false;
    board.position.x = center;
    scene.add(board);
    for (const stripe of [-1, 0, 1]) {
      const z = stripe * 0.65;
      part(board, cube, stripe === 0 ? 0xe39b4f : 0xeeb569, 0, 0.22, z, width - 0.04, 0.24, 0.62);
      part(board, cube, 0xca8345, stripe * 0.21, 0.346, z + 0.1, width * 0.49, 0.012, 0.025);
      for (const sign of [-1, 1])
        part(board, round, 0x694125, sign * (width / 2 - 0.18), 0.35, z, 0.32, 0.03, 0.32);
    }
    return board;
  });
  function dispose() {
    for (const shape of [cube, round, pebble]) shape.dispose();
    colors.forEach((material) => material.dispose());
  }
  return { scene, camera, boards, current, dispose };
}

export function renderBridge(canvas: HTMLCanvasElement) {
  const context = createAcceleratedContext(canvas, { antialias: true });
  if (!context) return;
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true });
  const model = bridgeModel();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const placedAt = new Map<number, number>();
  let frame = 0;
  let last = -Infinity;
  function draw(now: number) {
    frame = 0;
    const still = motion.matches;
    if (still || now - last >= 40) {
      last = now;
      for (const [i, start] of placedAt) {
        const board = model.boards[i]!;
        const t = still ? 1 : T.MathUtils.clamp((now - start) / 340, 0, 1);
        board.visible = true;
        board.position.y = (1 - t) ** 2 * 1.65;
        board.rotation.z = (1 - t) * 0.13;
      }
      model.current.position.z = still ? 0 : Math.sin(now / 1150) * 0.38;
      renderer.render(model.scene, model.camera);
      canvas.dataset.rendered = String(placedAt.size);
    }
    if (!still) frame = requestAnimationFrame(draw);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    last = -Infinity;
    draw(performance.now());
  }
  function resize() {
    const ratio = Math.min(devicePixelRatio, 2);
    renderer.setSize(
      Math.max(1, canvas.clientWidth * ratio),
      Math.max(1, canvas.clientHeight * ratio),
      false,
    );
    refresh();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  motion.addEventListener('change', refresh);
  resize();
  return {
    setPlaced(placed: readonly number[]) {
      for (const i of placed) if (!placedAt.has(i)) placedAt.set(i, performance.now());
      refresh();
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener('change', refresh);
      model.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
