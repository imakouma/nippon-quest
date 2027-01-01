import type Phaser from 'phaser';
import { facingAngle } from '../../shared/walkDirection';
import {
  advanceLocomotion,
  createLocomotionState,
  dispatchLocomotion,
  type Dir,
  type LocomotionCommand,
  type LocomotionEvent,
  type LocomotionState,
  type TilePoint,
} from '../../core/world/playerLocomotion';
import {
  FIELD_ELEVATION_DATA_KEY,
  interpolateElevation,
  projectedWorldY,
} from '../../core/world/terrainElevation';
import { presentPlayerMotion } from './playerMotionPresenter';

/** Scene の Phaser オブジェクトと純粋な移動ランタイムだけを接続する。 */
export class PlayerLocomotionController {
  /** Foot position before sprite-only animation offsets. */
  readonly cameraTarget = { x: 0, y: 0 };
  readonly fieldPosition = { x: 0, y: 0, elevation: 0 };
  /** Visual direction survives arrival, independent of the four-way interaction pose. */
  heading: number;
  private state: LocomotionState;
  private logicalTile: TilePoint;

  constructor(
    private readonly sprite: Phaser.GameObjects.Sprite,
    private readonly tileSize: number,
    facing: Dir,
    tile: TilePoint,
    private textureKey: string,
    private readonly elevationAtTile: (x: number, y: number) => number = () => 0,
  ) {
    this.state = createLocomotionState(facing);
    this.heading = facingAngle(facing);
    this.logicalTile = { ...tile };
    this.present();
  }

  get phase(): LocomotionState['phase'] {
    return this.state.phase;
  }

  get stepProgress(): number {
    return this.state.phase === 'stepping' ? this.state.progress : 0;
  }

  get walkPhase(): number {
    return Math.PI * ((this.state.leadFoot === 'b' ? 1 : 0) + this.stepProgress);
  }

  get facing(): Dir {
    return this.state.facing;
  }

  get moving(): boolean {
    return this.phase === 'turning' || this.phase === 'stepping' || this.phase === 'bumping';
  }

  tile(): [number, number] {
    return [this.logicalTile.x, this.logicalTile.y];
  }

  advance(deltaMs: number): LocomotionEvent[] {
    return this.apply(advanceLocomotion(this.state, deltaMs));
  }

  dispatch(command: LocomotionCommand): LocomotionEvent[] {
    const result = dispatchLocomotion(this.state, command);
    if (this.state !== result.state) {
      if (command.type === 'step') {
        this.heading = Math.atan2(command.to.x - command.from.x, command.to.y - command.from.y);
      } else if (command.type === 'script' || command.type === 'bump') {
        this.heading = facingAngle(result.state.facing);
      }
    }
    return this.apply(result);
  }

  setTexture(textureKey: string): void {
    this.textureKey = textureKey;
    this.present();
  }

  present(): void {
    let tileX = this.logicalTile.x;
    let tileY = this.logicalTile.y;
    if (this.state.phase === 'stepping') {
      tileX += (this.state.to.x - this.state.from.x) * this.state.progress;
      tileY += (this.state.to.y - this.state.from.y) * this.state.progress;
    }
    const anchorX = tileX * this.tileSize + this.tileSize / 2;
    const elevation =
      this.state.phase === 'stepping'
        ? interpolateElevation(
            this.elevationAtTile(this.state.from.x, this.state.from.y),
            this.elevationAtTile(this.state.to.x, this.state.to.y),
            this.state.progress,
          )
        : this.elevationAtTile(this.logicalTile.x, this.logicalTile.y);
    Object.assign(this.fieldPosition, { x: tileX, y: tileY, elevation });
    const anchorY = projectedWorldY(tileY * this.tileSize + this.tileSize / 2, elevation);
    this.cameraTarget.x = anchorX;
    this.cameraTarget.y = anchorY;
    presentPlayerMotion({
      sprite: this.sprite,
      textureKey: this.textureKey,
      state: this.state,
      anchorX,
      anchorY,
    });
    this.sprite.setData(FIELD_ELEVATION_DATA_KEY, elevation);
    this.sprite.setDepth(anchorY);
  }

  private apply(result: { state: LocomotionState; events: LocomotionEvent[] }): LocomotionEvent[] {
    this.state = result.state;
    const completed = result.events.find((event) => event.type === 'stepCompleted');
    if (completed?.type === 'stepCompleted') this.logicalTile = { ...completed.to };
    this.present();
    return result.events;
  }
}
