import type Phaser from 'phaser';
import { FIELD_ELEVATION_DATA_KEY, projectedWorldY } from '../../core/world/terrainElevation';
import { findMichiruRoute } from './michiruRoute';
import { walkFrame, type Dir } from '../../rendering/characters';

export function targetInView(
  target: [number, number] | undefined,
  view: { contains(x: number, y: number): boolean },
  elevationAt: (x: number, y: number) => number,
): boolean {
  return (
    !!target && view.contains(target[0] * 16 + 8, projectedWorldY(target[1] * 16 + 8, elevationAt(...target)))
  );
}

/** ミチルを通れる道に沿って先行させ、目的地の隣で待たせる。 */
export class MichiruGuidanceController {
  private goal: string | null = null;
  private route: Array<[number, number]> | null = null;
  private tile: [number, number] | null = null;
  private returning = false;
  private viewedTarget: [number, number] | undefined;
  private targetVisible = false;
  private arrowRoute?: { target: string; path: Array<[number, number]> };

  /** The edge arrow follows the same walkable tiles as Michiru. */
  arrowTarget(player: [number, number], target: [number, number]): [number, number] | null {
    const key = target.join(',');
    const cached = this.arrowRoute?.target === key ? this.arrowRoute.path : [];
    const index = cached.findIndex(([x, y]) => x === player[0] && y === player[1]);
    if (index >= 0 && index === cached.length - 1) return target;
    const next = index >= 0 ? cached[index + 1] : undefined;
    if (next) {
      const [x, y] = player;
      const [nx, ny] = next;
      const open =
        x === nx || y === ny
          ? this.canMove(nx, ny, x, y)
          : this.canMove(nx, y, x, y) &&
            this.canMove(x, ny, x, y) &&
            this.canMove(nx, ny, nx, y) &&
            this.canMove(nx, ny, x, ny);
      if (open) return next;
    }
    const path = findMichiruRoute(player, target, this.width, this.height, this.canMove, true);
    this.arrowRoute = path ? { target: key, path: [player, ...path] } : undefined;
    return path ? (path[0] ?? target) : null;
  }

  constructor(
    private readonly width: number,
    private readonly height: number,
    private readonly canMove: (x: number, y: number, fromX: number, fromY: number) => boolean,
    private readonly elevationAt: (x: number, y: number) => number,
  ) {}

  setViewTarget(
    target: [number, number] | undefined,
    playerTile: [number, number],
    view: { contains(x: number, y: number): boolean },
  ): boolean {
    this.viewedTarget = target;
    this.targetVisible = targetInView(target, view, this.elevationAt);
    this.setTarget(this.targetVisible ? (target ?? null) : null, playerTile);
    return this.targetVisible;
  }

  viewChanged(view: { contains(x: number, y: number): boolean }): boolean {
    return targetInView(this.viewedTarget, view, this.elevationAt) !== this.targetVisible;
  }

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
      const dx = playerTile[0] - this.tile![0];
      const dy = playerTile[1] - this.tile![1];
      const facing: Dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      const wing = Math.floor(time / 100) % 4;
      sprite.setFrame(walkFrame(facing, wing === 3 ? 1 : (wing as 0 | 1 | 2)));
      return true;
    }
    const elevation = this.elevationAt(...next);
    const x = next[0] * 16 + 8;
    const y = projectedWorldY(next[1] * 16 + 8, elevation) - 14 + Math.sin(time / 180) * 2;
    const distance = Math.hypot(sprite.x - x, sprite.y - y);
    const amount = distance ? Math.min(1, (delta * 0.13) / distance) : 1;
    const dx = x - sprite.x;
    const dy = y - sprite.y;
    sprite.setPosition(sprite.x + dx * amount, sprite.y + dy * amount);
    const facing: Dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    const wing = Math.floor(time / 100) % 4;
    sprite.setFrame(walkFrame(facing, wing === 3 ? 1 : (wing as 0 | 1 | 2)));
    sprite.setData(FIELD_ELEVATION_DATA_KEY, elevation);
    sprite.setDepth(y + 15);
    if (amount >= 1) {
      this.tile = next;
      this.route.shift();
    }
    return true;
  }
}
