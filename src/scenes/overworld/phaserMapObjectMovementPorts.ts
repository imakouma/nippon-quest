import type Phaser from 'phaser';
import type { MovementCommand } from '../../core/events/contracts';
import { runMapObjectMovement, type MapObjectDirection } from '../../core/events/mapObjectMovementRuntime';
import type { WanderingNpc } from './npcWander';
import {
  createMapObjectMovementPorts,
  type MapObjectWalkAnimation,
  type ScriptedMapObject,
} from './mapObjectMovementPorts';

export interface PhaserMapObjectMovementOptions<T extends WanderingNpc & ScriptedMapObject> {
  scene: Phaser.Scene;
  objects: Map<number, T>;
  objectsById?: ReadonlyMap<string, T>;
  blocked: Set<number>;
  tileSize: number;
  stepMs: number;
  inside(x: number, y: number): boolean;
  indexOf(x: number, y: number): number;
  isBlocked(x: number, y: number): boolean;
  isTransition(tile: number): boolean;
  playerTile(): readonly [number, number];
  frame(direction: MapObjectDirection, step: 0 | 1 | 2): number;
  onComplete?(): void;
}

function aborted(signal: AbortSignal): unknown {
  return signal.reason ?? new DOMException('The operation was aborted', 'AbortError');
}

function delay(scene: Phaser.Scene, durationMs: number, signal: AbortSignal): Promise<void> {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (action: () => void) => {
      if (settled) return;
      settled = true;
      signal.removeEventListener('abort', onAbort);
      action();
    };
    const timer = scene.time.delayedCall(durationMs, () => finish(resolve));
    const onAbort = () => {
      timer.remove(false);
      finish(() => reject(aborted(signal)));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

function animateWalk<T extends WanderingNpc & ScriptedMapObject>(
  scene: Phaser.Scene,
  stepMs: number,
  input: MapObjectWalkAnimation<T>,
): Promise<void> {
  input.signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (action: () => void) => {
      if (settled) return;
      settled = true;
      input.signal.removeEventListener('abort', onAbort);
      action();
    };
    const tween = scene.tweens.add({
      targets: input.object.sprite,
      x: input.toX,
      y: input.toY,
      duration: stepMs * 2,
      onUpdate: (active) => input.onProgress(active.progress),
      onComplete: () => finish(resolve),
    });
    const onAbort = () => {
      tween.stop();
      finish(() => reject(aborted(input.signal)));
    };
    input.signal.addEventListener('abort', onAbort, { once: true });
  });
}

/** Creates the production field-event movement port for the active Overworld scene. */
export function createPhaserMapObjectMovementRunner<T extends WanderingNpc & ScriptedMapObject>(
  options: PhaserMapObjectMovementOptions<T>,
): (command: MovementCommand, signal: AbortSignal) => Promise<void> {
  return async (command, signal) => {
    const ports = createMapObjectMovementPorts({
      ...options,
      now: () => options.scene.time.now,
      delay: (durationMs, activeSignal) => delay(options.scene, durationMs, activeSignal),
      // Keep the event timing and cancellation while the Phaser staging canvas is hidden.
      emote: (_object, _emote, activeSignal) => delay(options.scene, 600, activeSignal),
      animateWalk: (input) => animateWalk(options.scene, options.stepMs, input),
    });
    await runMapObjectMovement(command.objectId, command.commands, ports, { signal });
    options.onComplete?.();
  };
}
