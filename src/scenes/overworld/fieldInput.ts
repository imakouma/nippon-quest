import Phaser from 'phaser';
import type { Dir } from '../../rendering/characters';
import { walkDirection, type WalkDirection } from '../../shared/walkDirection';

interface FieldInputCallbacks {
  canInteract(): boolean;
  player(): Phaser.GameObjects.Sprite;
  movementKeys(): 'both' | 'arrows' | 'wasd';
  onInteract(): void;
  onAreaMap(): void;
  onMenu(): void;
}

/** Keyboard, virtual-stick, and pointer-hold input share one direction reader. */
export class FieldInputController {
  private readonly cursors?: Pick<Phaser.Types.Input.Keyboard.CursorKeys, 'up' | 'down' | 'left' | 'right'>;
  private readonly wasd?: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
  private touchDirection: WalkDirection | null = null;
  private pendingStep: WalkDirection | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly callbacks: FieldInputCallbacks,
  ) {
    const keyboard = scene.input.keyboard;
    if (keyboard) {
      // Space はフォーカスした HTML ボタンの既定動作にも使うので、捕捉しない。
      // 矢印キーは音量などの HTML スライダーでも使う。
      this.cursors = keyboard.addKeys(
        {
          up: 'UP',
          down: 'DOWN',
          left: 'LEFT',
          right: 'RIGHT',
        },
        false,
      ) as typeof this.cursors;
      // WASD もセーブデータなどの HTML 入力欄に文字を入力できるよう捕捉しない。
      this.wasd = keyboard.addKeys('W,A,S,D', false) as Record<
        'W' | 'A' | 'S' | 'D',
        Phaser.Input.Keyboard.Key
      >;
      // Phaser は同じフレームで次のキーを受けると、キューの過去のイベントも再通知する。
      const handledPresses = new WeakSet<KeyboardEvent>();
      const isNewPress = (event: KeyboardEvent) => {
        if (event.repeat || event.defaultPrevented || handledPresses.has(event)) return false;
        handledPresses.add(event);
        return true;
      };
      for (const event of ['keydown-SPACE', 'keydown-ENTER', 'keydown-Z'])
        keyboard.on(event, (key: KeyboardEvent) => {
          if (!isNewPress(key)) return;
          if (
            key.target &&
            key.target instanceof Element &&
            key.target.closest('button, a[href], input, select, textarea, [contenteditable="true"]')
          )
            return;
          callbacks.onInteract();
        });
      keyboard.on('keydown-M', (event: KeyboardEvent) => {
        if (isNewPress(event)) callbacks.onAreaMap();
      });
      keyboard.on('keydown-I', (event: KeyboardEvent) => {
        if (isNewPress(event)) callbacks.onMenu();
      });
    }
    scene.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.leftButtonDown() || !callbacks.canInteract()) return;
      const world = pointer.positionToCamera(scene.cameras.main) as Phaser.Math.Vector2;
      const player = callbacks.player();
      if (Phaser.Math.Distance.Between(player.x, player.y - 4, world.x, world.y) < 20) callbacks.onInteract();
    });
  }

  setTouchDirection(direction: WalkDirection | null, singleStep = false): void {
    if (singleStep) this.pendingStep = direction;
    else this.touchDirection = direction;
  }

  clearPendingStep(): void {
    this.pendingStep = null;
  }

  readDirection(facing: Dir, waitRelease: boolean): WalkDirection | null {
    if (waitRelease) this.clearPendingStep();
    const mode = this.callbacks.movementKeys();
    const c = mode === 'wasd' ? undefined : this.cursors;
    const k = mode === 'arrows' ? undefined : this.wasd;
    const x = c?.left.isDown || k?.A.isDown ? -1 : c?.right.isDown || k?.D.isDown ? 1 : 0;
    const y = c?.up.isDown || k?.W.isDown ? -1 : c?.down.isDown || k?.S.isDown ? 1 : 0;
    if (x || y) return walkDirection(x, y);
    // 長押しの最初の歩行で予約も消費し、指を離した後の余分な移動を防ぐ。
    const step = this.touchDirection ?? this.pendingStep;
    if (step) {
      // 向きを変える入力は、旋回が終わった次の更新で1マス歩く。
      if (step === facing) this.clearPendingStep();
      return step;
    }
    const pointer = this.scene.input.activePointer;
    const canvas = this.scene.game.canvas;
    const inExtendedField =
      pointer.downElement === canvas.parentElement && pointer.x >= 0 && pointer.x < this.scene.scale.width;
    if (
      (pointer.downElement !== canvas && !inExtendedField) ||
      !pointer.leftButtonDown() ||
      pointer.getDuration() <= 150
    )
      return null;
    const world = pointer.positionToCamera(this.scene.cameras.main) as Phaser.Math.Vector2;
    const player = this.callbacks.player();
    const dx = world.x - player.x;
    const dy = world.y - (player.y - 4);
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 12) return null;
    return walkDirection(dx, dy);
  }
}
