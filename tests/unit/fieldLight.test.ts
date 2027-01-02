import { describe, expect, it } from 'vitest';
import { fieldLight } from '../../src/scenes/overworld/fieldLight';

describe('立体フィールドの明るさ', () => {
  const camera = () => ({
    fadeEffect: { isRunning: false, isComplete: false, direction: true, progress: 0 },
    flashEffect: { isRunning: false, progress: 0 },
  });

  it('暗転、中断、復帰はカメラの進行に追従し、効果終了後のフィルタを残さない', () => {
    const cam = camera();
    cam.fadeEffect.isRunning = true;
    cam.fadeEffect.progress = 0.75;
    expect(fieldLight(cam)).toBe('brightness(0.25)');
    cam.fadeEffect.isRunning = false;
    cam.fadeEffect.isComplete = true;
    expect(fieldLight(cam)).toBe('brightness(0)');
    cam.fadeEffect.isRunning = true;
    cam.fadeEffect.direction = false;
    expect(fieldLight(cam)).toBe('brightness(0.75)');
    cam.fadeEffect.isRunning = false;
    cam.fadeEffect.isComplete = false;
    expect(fieldLight(cam)).toBe('');
    cam.flashEffect.isRunning = true;
    expect(fieldLight(cam)).toBe('brightness(1.15)');
    expect(fieldLight(cam, true)).toBe('');
  });
});
