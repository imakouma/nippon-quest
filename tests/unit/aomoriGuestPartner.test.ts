import type Phaser from 'phaser';
import { expect, it, vi } from 'vitest';
import type { ContentIndex } from '../../src/core/content/loader';
import { chooseStoryCompanion } from '../../src/core/progression/storyCompanion';
import { createNewGame } from '../../src/core/state/newGame';
import type { Dir } from '../../src/shared/world';
import { FieldPartner, type FieldPartnerPose } from '../../src/scenes/overworld/fieldPartner';
import type { MapKind } from '../../src/scenes/overworld/geography';
import type { PlayerLocomotionController } from '../../src/scenes/overworld/playerLocomotionController';

function image(x: number, y: number, key: string) {
  return {
    active: true,
    visible: true,
    x,
    y,
    width: 32,
    height: 32,
    texture: { key },
    data: new Map<string, unknown>(),
    setData(id: string, value: unknown) {
      this.data.set(id, value);
      return this;
    },
    setVisible(visible: boolean) {
      this.visible = visible;
      return this;
    },
    setDisplaySize: vi.fn().mockReturnThis(),
    setPosition: vi.fn().mockReturnThis(),
    setOrigin: vi.fn().mockReturnThis(),
    setDepth: vi.fn().mockReturnThis(),
    setScale: vi.fn().mockReturnThis(),
    setFlipX: vi.fn().mockReturnThis(),
    destroy() {
      this.active = false;
    },
  };
}

function setup(facing: Dir = 'down', passable = (_x: number, _y: number) => true) {
  const images: ReturnType<typeof image>[] = [];
  const scene = {
    textures: { exists: () => true },
    add: {
      image(x: number, y: number, key: string) {
        const actor = image(x, y, key);
        images.push(actor);
        return actor;
      },
    },
  };
  const motion = { facing, stepProgress: 0, tile: () => [4, 4], fieldPosition: { x: 4, y: 4 } };
  const player = { x: 72, y: 72, getData: () => 1 };
  const terrain = { passable, elevation: (x: number) => (x === 5 ? 2 : 1) };
  const partner = new FieldPartner(
    scene as unknown as Phaser.Scene,
    player as unknown as Phaser.GameObjects.Sprite,
    motion as unknown as PlayerLocomotionController,
    16,
    terrain,
  );
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.progress.counters['story.aomori.first-wild'] = 2;
  const content = { monsters: { get: (id: string) => ({ id, spriteKey: id }) } } as unknown as ContentIndex;
  const update = (region: string, kind: MapKind = 'field', state = game) => {
    partner.update(16, state, content, 'aomori-' + kind, region, kind);
    return images
      .filter((a) => a.active && a.visible)
      .map((a) => a.data.get('fieldPartner') as FieldPartnerPose);
  };
  return { partner, images, motion, game, update };
}

it.each([
  ['kagurabi', 'nebuta', 'field'],
  ['kagurabi', '', 'town'],
  ['kodamaru', 'sannai', 'field'],
  ['izumiko', 'tsugaru', 'field'],
] as const)('%s in %s (%s) has one 3D actor, clear of the hero at rest', (id, region, kind) => {
  const { game, update } = setup();
  game.progress.counters['story.aomori.' + id] = 1;
  const poses = update(region, kind);
  expect(poses).toHaveLength(1);
  expect(poses[0]?.id).toBe('iwate-' + id);
  expect(Math.abs(poses[0]!.x - 4)).toBeGreaterThan(0.5);
});

it('uses the available side when the preferred spawn is blocked and follows over slopes', () => {
  const { game, update, motion, images } = setup('right', (x) => x === 5);
  game.progress.counters['story.aomori.kagurabi'] = 1;
  expect(update('nebuta')).toEqual([{ id: 'iwate-kagurabi', x: 5, z: 4, lift: 0 }]);
  motion.stepProgress = 0.5;
  motion.fieldPosition.x = 4.5;
  expect(update('nebuta')).toEqual([{ id: 'iwate-kagurabi', x: 4.5, z: 4, lift: 0.125 }]);
  expect(images[0]!.data.get('fieldElevation')).toBe(1.5);
});

it('replaces a guest on recruitment, keeps just the chosen actor in a dungeon, and releases it on departure', () => {
  const { game, update, partner, images } = setup('left');
  game.progress.counters['story.aomori.izumiko'] = 1;
  expect(update('tsugaru')[0]?.id).toBe('iwate-izumiko');
  const saved = chooseStoryCompanion(game, 'iwate-kodamaru');
  expect(update('', 'dungeon', saved)).toEqual([{ id: 'iwate-kodamaru', x: 5, z: 4, lift: 0 }]);
  partner.clearStory();
  expect(images.filter((a) => a.active && a.visible)).toHaveLength(0);
  delete saved.progress.counters['story.aomori.izumiko'];
  expect(update('', 'town', saved)).toEqual([]);
  expect(update('nebuta', 'field', saved)).toEqual([{ id: 'iwate-kodamaru', x: 5, z: 4, lift: 0 }]);
});

it('keeps the guest visible after Haru walks south and comes to a stop', () => {
  const { game, update, motion } = setup();
  game.progress.counters['story.aomori.kagurabi'] = 1;
  update('nebuta');
  motion.tile = () => [4, 5];
  motion.fieldPosition.y = 5;
  const [guest] = update('nebuta');
  expect(guest?.z).toBe(4);
  expect(Math.abs(guest!.x - 4)).toBeGreaterThan(0.5);
  expect(update('nebuta')).toEqual([guest]);
});

it('hides the regular companion while a guest follows and restores it without duplicates', () => {
  const { game, update } = setup('left');
  game.party.owned.push({ uid: 'member', monsterId: 'aomori-ringoron', level: 1, levelCap: 10, xp: 0 });
  game.party.activeUid = 'member';
  const regular = update('nebuta');
  expect(regular[0]?.id).toBe('aomori-ringoron');
  game.progress.counters['story.aomori.kagurabi'] = 1;
  expect(update('nebuta').map((p) => p.id)).toEqual(['iwate-kagurabi']);
  game.progress.counters['story.aomori.kagurabi'] = 2;
  expect(update('nebuta')).toEqual(regular);
});
