import type Phaser from 'phaser';
import type { ContentIndex } from '../../core/content/loader';
import { aomoriFollowerId } from './aomoriRescueRoute';
import type { GameState } from '../../core/state/schema';
import type { Monster } from '../../core/content/schemas';
import { FIELD_ELEVATION_DATA_KEY, interpolateElevation } from '../../core/world/terrainElevation';
import type { Dir } from '../../shared/world';
import { addPoseTexture } from '../../rendering/sheet';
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
}

// Both a cardinal step and one legal diagonal advance one tile in the trail.
const distance = (a: Tile, b: Tile) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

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
      return { hero, partner: trail.hero };
    }
  }
  if (guest) return { hero, partner: guestStart(hero, facing, passable) };
  const [dx, dy] = offsets[facing];
  const behind: Tile = [hero[0] - dx, hero[1] - dy];
  return { hero, partner: passable(...behind) ? behind : hero };
}

export class FieldPartner {
  private guest = false;
  private sprite?: Phaser.GameObjects.Image;
  private trail?: Trail;
  private renderedProgress?: number;
  private monsterId?: string;
  private partnerIndex = -1;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly locomotion: PlayerLocomotionController,
    private readonly tileSize: number,
    private readonly terrain: {
      elevation(x: number, y: number): number;
      passable(x: number, y: number, heroX: number, heroY: number): boolean;
    },
  ) {}

  clearStory(): void {
    if (!this.guest) return;
    this.guest = false;
    this.sprite?.setVisible(false);
    this.trail = undefined;
  }

  update(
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
      this.present(guest, this.locomotion.tile(), facing, stepProgress, true);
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

  private present(
    definition: Monster | undefined,
    hero: Tile,
    facing: Dir,
    progress: number,
    guest = false,
  ): void {
    if (!definition) {
      if (this.sprite?.visible) this.sprite.setVisible(false);
      this.trail = undefined;
      return;
    }

    // One marker carries the active 3D model and interpolated pose for both kinds of companion.
    if (!this.sprite) {
      addPoseTexture(this.scene.textures, 'fld.partner', 1, 1);
      this.sprite = this.scene.add.image(0, 0, 'fld.partner');
    }
    if (this.guest !== guest || (guest && this.monsterId !== definition.id)) this.trail = undefined;
    this.guest = guest;
    const trail = companionTrail(
      this.trail,
      hero,
      facing,
      (x, y) => this.terrain.passable(x, y, ...hero),
      guest,
    );
    if (trail === this.trail && progress === this.renderedProgress && this.monsterId === definition.id)
      return;
    this.monsterId = definition.id;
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
    const separated = distance(trail.partner, hero) > 0;
    const hop = separated && progress > 0 ? Math.sin(Math.PI * progress) * 2 : 0;
    const pose: FieldPartnerPose = { id: definition.id, x, z, lift: hop / this.tileSize };
    if (guest) {
      // Offset the story partner so the south-facing camera can see both travelers.
      const behind = Math.max(0, this.locomotion.fieldPosition.y - z);
      pose.x += separated ? 0.65 * behind : 0.7 * (1 - progress);
    }
    this.sprite
      .setVisible(guest || progress > 0 || separated)
      .setData('fieldPartner', pose)
      .setData(FIELD_ELEVATION_DATA_KEY, elevation);
  }
}
