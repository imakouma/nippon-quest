import type Phaser from 'phaser';
import { Box3, Color, Mesh, Raycaster, Vector3 } from 'three';
import { expect, test, vi } from 'vitest';
import { createTownResident } from '../../experiments/aomori-3d/townResident';
import { createPhaserNpc } from '../../src/scenes/overworld/phaserNpc';

test('ferry and town actors share one blank pose texture and retain their 3D identities', () => {
  const frames = new Set<number>();
  const createCanvas = vi.fn(() => ({ add: (frame: number) => frames.add(frame) }));
  const actor = () => ({
    setDepth: vi.fn().mockReturnThis(),
    setAlpha: vi.fn().mockReturnThis(),
    setData: vi.fn(),
  });
  const sprite = vi.fn(actor);
  const scene = {
    textures: { exists: () => frames.size > 0, createCanvas },
    add: { sprite, image: actor },
  } as unknown as Phaser.Scene;
  const settings = {
    tile: [3, 5] as [number, number],
    mapWidth: 10,
    name: '',
    lines: [],
    facing: 'up' as const,
    persistState: false,
    wanders: false,
    nextMoveAt: 0,
  };
  const ferry = createPhaserNpc(scene, { ...settings, key: 'pier', role: 'ferry' });
  const town = createPhaserNpc(scene, {
    ...settings,
    key: 'npc_talk_2',
    role: 'talk',
    appearanceKey: 'aomori-town:npc_talk_2',
  });
  expect(createCanvas).toHaveBeenCalledTimes(1);
  expect(createCanvas).toHaveBeenCalledWith('char.npc.pose', 1, 1);
  expect([...frames]).toEqual(Array.from({ length: 12 }, (_, i) => i));
  expect(sprite).toHaveBeenCalledWith(56, 88, 'char.npc.pose', 10);
  expect(ferry.sprite.setData).toHaveBeenCalledWith('townResidentId', 'ferry');
  expect(town.sprite.setData).toHaveBeenCalledWith('townResidentId', 'npc_talk_2');
});

test('the ferryman wears his white peaked cap from every harbor approach', () => {
  const { root } = createTownResident('ferry');
  const head = root.getObjectByName('head');
  if (!(head instanceof Mesh)) throw new Error('missing ferry head');
  const face = new Mesh(head.geometry, head.material);
  const ray = new Raycaster();
  function surface(x: number, y: number, z: number) {
    ray.set(new Vector3(x, y, z), new Vector3(-x, 0, -z).normalize());
    const hit = ray.intersectObject(face, false)[0]!;
    return new Color().fromBufferAttribute(face.geometry.getAttribute('color'), hit.face!.a).getHex();
  }
  for (const [x, z] of [
    [60, 0],
    [-60, 0],
    [0, 60],
    [0, -60],
  ] as const) {
    expect(surface(x, 41, z)).toBe(0xfff3e9);
  }
  expect(surface(0, 18, 60)).toBe(0x282338);
  expect(surface(0, 29, 60)).toBe(0xf6b74c);
});

test('the ferryman turns to talk and breathes without sliding either foot', () => {
  const { root, animate } = createTownResident('ferry');
  const head = root.getObjectByName('head')!;
  const soles = ['leftAnkle', 'rightAnkle'].map((name) => root.getObjectByName(name)!);
  animate(0, 0, false, -Math.PI / 2);
  expect(root.rotation.y).toBeCloseTo(-Math.PI / 2);
  const heights = [];
  for (let frame = 1; frame <= 60; frame++) {
    animate(frame / 60, 0, false, Math.PI);
    root.updateMatrixWorld();
    heights.push(head.getWorldPosition(new Vector3()).y);
    for (const foot of soles) {
      expect(new Box3().setFromObject(foot, true).min.y).toBeCloseTo(0, 4);
    }
  }
  expect(Math.cos(root.rotation.y)).toBeCloseTo(-1);
  expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(0.001);
});
