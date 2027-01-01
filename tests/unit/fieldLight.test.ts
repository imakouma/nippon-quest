import { describe, expect, it } from 'vitest';
import { festivalActive, fieldLight, withFestivalNight } from '../../src/scenes/overworld/fieldLight';

describe('立体フィールドの明るさ', () => {
  const camera = () => ({
    fadeEffect: { isRunning: false, isComplete: false, direction: true, progress: 0 },
    flashEffect: { isRunning: false, progress: 0 },
  });

  it('祭りの途中で会話が中断しても昼の色に戻る', async () => {
    const cam = camera();
    await expect(
      withFestivalNight(cam, async () => {
        expect(festivalActive(cam)).toBe(true);
        expect(fieldLight(cam)).toBe('');
        throw new Error('cancel');
      }),
    ).rejects.toThrow('cancel');
    expect(festivalActive(cam)).toBe(false);
    expect(fieldLight(cam)).toBe('');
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
