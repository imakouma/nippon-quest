import type Phaser from 'phaser';
import { describe, expect, it, vi } from 'vitest';
import { createEffectScope } from '../../src/core/lifecycle/effectScope';
import { ownFieldCameraEffect } from '../../src/scenes/overworld/phaserFieldEffectScope';

describe('Phaser field effect scope adapters', () => {
  it('resets the field camera once on disposal', () => {
    const scope = createEffectScope();
    const camera = { resetFX: vi.fn() } as unknown as Phaser.Cameras.Scene2D.Camera;

    expect(ownFieldCameraEffect(scope, camera)).toBe(camera);

    scope.dispose('complete');
    scope.dispose('again');

    expect(camera.resetFX).toHaveBeenCalledOnce();
  });
});
