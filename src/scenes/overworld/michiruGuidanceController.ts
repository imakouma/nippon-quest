import type Phaser from 'phaser';
import { FIELD_ELEVATION_DATA_KEY, projectedWorldY } from '../../core/world/terrainElevation';
import { findMichiruRoute } from './michiruRoute';

/** ミチルを通れる道に沿って先行させ、目的地の隣で待たせる。 */
export class MichiruGuidanceController {
  private goal: string | null = null;
  private route: Array<[number, number]> | null = null;
  private tile: [number, number] | null = null;
  private returning = false;

  constructor(
    private readonly width: number,
    private readonly height: number,
    private readonly canMove: (x: number, y: number, fromX: number, fromY: number) => boolean,
    private readonly elevationAt: (x: number, y: number) => number,
  ) {}

  setTarget(target: [number, number] | null, playerTile: [number, number]): void {
    const key = target ? `${target[0]},${target[1]}` : null;
    if (key === this.goal && (this.route || !target)) return;
    const moving = this.route !== null && this.route.length > 0;
    this.tile ??= playerTile;
    this.goal = key;
    this.returning =
      !target && Math.abs(this.tile[0] - playerTile[0]) + Math.abs(this.tile[1] - playerTile[1]) > 1;
    const destination = target ?? (this.returning ? playerTile : null);
    const route = destination
      ? findMichiruRoute(this.tile, destination, this.width, this.height, this.canMove)
      : null;
    this.route = route && moving ? [this.tile, ...route] : route;
  }

  update(
    sprite: Phaser.GameObjects.Sprite,
    playerTile: [number, number],
    delta: number,
    time: number,
  ): boolean {
    if (!this.route) {
      this.tile = playerTile;
      return false;
    }
    const next = this.route[0];
    if (!next) {
      if (this.returning) {
        this.route = null;
        this.returning = false;
        return false;
      }
      return true;
    }
    const elevation = this.elevationAt(...next);
    const x = next[0] * 16 + 8;
    const y = projectedWorldY(next[1] * 16 + 8, elevation) - 14 + Math.sin(time / 180) * 2;
    const distance = Math.hypot(sprite.x - x, sprite.y - y);
    const amount = distance ? Math.min(1, (delta * 0.13) / distance) : 1;
    sprite.setPosition(sprite.x + (x - sprite.x) * amount, sprite.y + (y - sprite.y) * amount);
    sprite.setData(FIELD_ELEVATION_DATA_KEY, elevation);
    sprite.setDepth(y + 15);
    if (amount >= 1) {
      this.tile = next;
      this.route.shift();
    }
    return true;
  }
}
