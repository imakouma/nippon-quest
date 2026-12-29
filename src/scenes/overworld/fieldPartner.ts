import type Phaser from 'phaser';
import type { ContentIndex } from '../../core/content/loader';
import { aomoriFollowerId } from './aomoriRescueRoute';
import type { GameState } from '../../core/state/schema';
import type { Monster } from '../../core/content/schemas';
import {
  FIELD_ELEVATION_DATA_KEY,
  interpolateElevation,
  projectedWorldY,
} from '../../core/world/terrainElevation';
import type { Dir } from '../../shared/world';
import { ensureMonsterTexture } from '../battle/monsterStage';
import { positionKagurabiFollower } from './aomoriOpeningBattle';
import type { MapKind } from './geography';
import type { PlayerLocomotionController } from './playerLocomotionController';

type Tile = readonly [number, number];

export interface FieldPartnerPose {
  id: string;
  x: number;
  z: number;
  lift: number;
}

const offsets: Record<Dir, Tile> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

interface Trail {
  hero: Tile;
  partner: Tile;
  facing: Dir;
}

const distance = (a: Tile, b: Tile) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

function direction(from: Tile, to: Tile, fallback: Dir): Dir {
  if (from[0] !== to[0]) return from[0] < to[0] ? 'right' : 'left';
  if (from[1] !== to[1]) return from[1] < to[1] ? 'down' : 'up';
  return fallback;
}

// A guest can join at a wall or facing the camera. Prefer an open side over hiding behind Haru.
function guestStart(hero: Tile, facing: Dir, passable: (x: number, y: number) => boolean): Tile {
  const side = facing === 'right' ? -1 : 1;
  const [x, y] = hero;
  const choices: Tile[] = [
    [x + side, y],
    [x - side, y],
    [x, y + 1],
    [x, y - 1],
  ];
  return choices.find(([tx, ty]) => passable(tx, ty)) ?? hero;
}

/** Follow the hero's last visited tile so corners use the same path. */
export function companionTrail(
  trail: Trail | undefined,
  hero: Tile,
  facing: Dir,
  passable: (x: number, y: number) => boolean,
  guest = false,
): Trail {
  if (trail) {
    const steps = distance(trail.hero, hero);
    if (steps === 0) return trail;
    if (steps === 1) {
      return { hero, partner: trail.hero, facing: direction(trail.partner, trail.hero, trail.facing) };
    }
  }
  if (guest) return { hero, partner: guestStart(hero, facing, passable), facing };
  const [dx, dy] = offsets[facing];
  const behind: Tile = [hero[0] - dx, hero[1] - dy];
  return { hero, partner: passable(...behind) ? behind : hero, facing };
}

export class FieldPartner {
  private story?: Phaser.GameObjects.Image;
  private sprite?: Phaser.GameObjects.Image;
  private trail?: Trail;
  private renderedProgress?: number;
  private monsterId?: string;
  private partnerIndex = -1;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.GameObjects.Sprite,
    private readonly locomotion: PlayerLocomotionController,
    private readonly tileSize: number,
    private readonly terrain: {
      elevation(x: number, y: number): number;
      passable(x: number, y: number, heroX: number, heroY: number): boolean;
    },
  ) {}

  clearStory(): void {
    if (!this.story) return;
    this.story.destroy();
    this.story = undefined;
    this.trail = undefined;
  }

  update(
    delta: number,
    game: GameState | null | undefined,
    content: ContentIndex | null | undefined,
    mapKey: string,
    region: string | null,
    kind: MapKind,
  ): void {
    const { facing, stepProgress } = this.locomotion;
    const storyId = game && aomoriFollowerId(game, mapKey, region);
    const guest = storyId ? content?.monsters.get(storyId) : undefined;
    if (guest) {
      const previous = this.story;
      this.story = positionKagurabiFollower({
        scene: this.scene,
        player: this.player,
        facing,
        delta,
        sprite: this.story,
        definition: guest,
      });
      if (previous !== this.story) {
        this.sprite?.setVisible(false);
        this.trail = undefined;
      }
      this.follow(this.story, guest.id, this.locomotion.tile(), facing, stepProgress);
      return;
    }
    this.clearStory();

    const party = game?.party;
    let definition: Monster | undefined;
    if ((kind === 'field' || kind === 'enclave') && party) {
      const { activeUid, owned } = party;
      if (owned[this.partnerIndex]?.uid !== activeUid) {
        this.partnerIndex = owned.findIndex(({ uid }) => uid === activeUid);
      }
      const activePartner = owned[this.partnerIndex];
      if (activePartner) definition = content?.monsters.get(activePartner.monsterId);
    }
    this.present(definition, this.locomotion.tile(), facing, stepProgress);
  }

  private present(definition: Monster | undefined, hero: Tile, facing: Dir, progress: number): void {
    if (!definition) {
      this.sprite?.setVisible(false);
      this.trail = undefined;
      return;
    }

    if (!this.sprite || this.monsterId !== definition.id) {
      const key = ensureMonsterTexture(this.scene.textures, definition, definition.element, 32, false);
      if (this.sprite) this.sprite.setTexture(key);
      else this.sprite = this.scene.add.image(0, 0, key).setOrigin(0.5, 1);
      this.sprite.setScale(24 / Math.max(this.sprite.width, this.sprite.height));
      this.monsterId = definition.id;
      this.renderedProgress = undefined;
    }

    this.follow(this.sprite, definition.id, hero, facing, progress);
  }

  private follow(
    actor: Phaser.GameObjects.Image,
    id: string,
    hero: Tile,
    facing: Dir,
    progress: number,
  ): void {
    const trail = companionTrail(
      this.trail,
      hero,
      facing,
      (x, y) => this.terrain.passable(x, y, ...hero),
      actor === this.story,
    );
    if (trail === this.trail && progress === this.renderedProgress) return;
    this.trail = trail;
    this.renderedProgress = progress;
    const [tx, ty] = trail.partner;
    const [hx, hy] = hero;
    const elevation = interpolateElevation(
      this.terrain.elevation(tx, ty),
      this.terrain.elevation(hx, hy),
      progress,
    );
    const x = tx + (hx - tx) * progress;
    const z = ty + (hy - ty) * progress;
    const ground = projectedWorldY((z + 1) * this.tileSize - 1, elevation);
    const moving = progress > 0 && distance(trail.partner, hero) > 0;
    const hop = moving ? Math.sin(Math.PI * progress) * 2 : 0;
    const pose: FieldPartnerPose = { id, x, z, lift: hop / this.tileSize };
    if (actor === this.story) {
      // Keep the 2D side-by-side sprite intact. In 3D the camera looks along the trail from the south.
      const behind = Math.max(0, this.locomotion.fieldPosition.y - z);
      pose.x += distance(trail.partner, hero) === 0 ? 0.7 * (1 - progress) : 0.65 * behind;
    } else
      actor
        .setVisible(progress > 0 || distance(trail.partner, hero) > 0)
        .setPosition((x + 0.5) * this.tileSize, ground - hop)
        .setDepth(ground - this.tileSize / 2)
        .setFlipX((moving ? direction(trail.partner, hero, trail.facing) : trail.facing) === 'left');
    actor.setData('fieldPartner', pose).setData(FIELD_ELEVATION_DATA_KEY, elevation);
  }
}
