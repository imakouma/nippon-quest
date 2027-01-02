import type Phaser from 'phaser';
import type { EffectScope } from '../../core/lifecycle/effectScope';

export function ownFieldCameraEffect<T extends Phaser.Cameras.Scene2D.Camera>(
  scope: EffectScope,
  camera: T,
): T {
  scope.register(() => camera.resetFX());
  return camera;
}
