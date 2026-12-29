import type Phaser from 'phaser';
import { DIRS, walkFrame, type Dir } from '../../rendering/characters';
import type { DialogueLine } from '../../ui/dialogue';
import type { WanderingNpc } from './npcWander';

interface CreatePhaserNpcInput {
  key: string;
  appearanceKey?: string;
  role: string;
  name: string;
  lines: DialogueLine[];
  tile: [number, number];
  mapWidth: number;
  facing: Dir;
  persistState: boolean;
  wanders: boolean;
  nextMoveAt: number;
  ferry?: WanderingNpc['ferry'];
}

export function createPhaserNpc(scene: Phaser.Scene, input: CreatePhaserNpcInput): WanderingNpc {
  // Phaser owns walking, facing and saved positions. The 3D resident reads the frame number.
  const texture = 'char.npc.pose';
  if (!scene.textures.exists(texture)) {
    const poses = scene.textures.createCanvas(texture, 1, 1);
    for (const dir of DIRS)
      for (const step of [0, 1, 2] as const) poses?.add(walkFrame(dir, step), 0, 0, 0, 1, 1);
  }
  const [tileX, tileY] = input.tile;
  const x = tileX * 16 + 8;
  const y = tileY * 16 + 8;
  const shadow = scene.add.image(x, y + 6, '__DEFAULT').setAlpha(0);
  const sprite = scene.add.sprite(x, y, texture, walkFrame(input.facing, 1)).setDepth(y);
  const residentId = input.role === 'ferry' ? 'ferry' : (input.appearanceKey?.split(':').at(-1) ?? input.key);
  sprite.setData('townResidentId', residentId);
  return {
    key: input.key,
    tile: tileY * input.mapWidth + tileX,
    facing: input.facing,
    persistState: input.persistState,
    wanders: input.wanders,
    role: input.role,
    name: input.name,
    lines: input.lines,
    sprite,
    shadow,
    home: [tileX, tileY],
    moving: false,
    nextMoveAt: input.nextMoveAt,
    ...(input.ferry ? { ferry: input.ferry } : {}),
  };
}
