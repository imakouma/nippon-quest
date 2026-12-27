import { readdirSync, readFileSync } from 'node:fs';
import type Phaser from 'phaser';
import { expect, it, vi } from 'vitest';
import inspections from '../../content/field-landmark-inspections.json';
import { landmarkPixels, landmarkShape } from '../../src/rendering/overworld/landmarkArt';
import { NQ } from '../../src/rendering/palette';
import { preloadRealWorldLandmarks } from '../../src/scenes/overworld/realWorldLandmarks';

it('requests just one shared layout for a prefecture and its islands, without a bitmap', () => {
  const json = vi.fn();
  const cached = new Set<string>();
  const scene = {
    cache: { json: { exists: (key: string) => cached.has(key) } },
    load: { json },
  } as unknown as Phaser.Scene;
  preloadRealWorldLandmarks(scene, 'okinawa-enclave');
  cached.add('field.landmarks.okinawa');
  preloadRealWorldLandmarks(scene, 'okinawa-field');
  preloadRealWorldLandmarks(scene, 'okinawa-town');
  expect(json).toHaveBeenCalledExactlyOnceWith(
    'field.landmarks.okinawa',
    expect.stringContaining('okinawa/landmarks.json'),
  );
});

it('uses distinct silhouettes for coastal landmarks, historic buildings and stations', () => {
  for (const [name, shape] of [
    ['青函連絡船 八甲田丸（青森市）', 'ship'],
    ['天橋立 廻旋橋', 'bridge'],
    ['大魚神社 海中鳥居', 'torii'],
    ['古宇利島 ハートロック', 'rocks'],
    ['弘前城 天守（弘前市）', 'castle'],
    ['新青森駅 駅舎', 'station'],
    ['青森県観光物産館アスパム（青森市）', 'pyramid'],
    ['ねぶたの家 ワ・ラッセ（青森市）', 'nebutaHall'],
  ] as const)
    expect(landmarkShape(name)).toBe(shape);
});

it('paints every marker at the established size with a solid foot and transparent sky', () => {
  const dir = new URL('../../assets/field-objects/', import.meta.url);
  const painted = new Set<string>();
  for (const area of readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory())) {
    const atlas = JSON.parse(readFileSync(new URL(`${area.name}/landmarks.json`, dir), 'utf8'));
    for (const id of Object.keys(atlas.frames)) {
      const { w, h } = atlas.frames[id].frame;
      const name = inspections[id as keyof typeof inspections].name;
      const pixels = landmarkPixels(id, name, w, h);
      expect(pixels.length, id).toBe(w * h);
      expect(pixels[0], id).toBeUndefined();
      expect(pixels.slice(-w).some(Boolean), id).toBe(true);
      expect(new Set(pixels).size, id).toBeGreaterThanOrEqual(4);
      painted.add(id);
    }
  }
  expect(painted).toEqual(new Set(Object.keys(inspections)));
});

it('renders the red louvers of Wa Rasse deterministically', () => {
  const render = () => landmarkPixels('aomori-wa-rasse', 'ねぶたの家 ワ・ラッセ（青森市）', 64, 37);
  expect(render()).toEqual(render());
  expect(render()).toContain(NQ.red);
  expect(render()).toContain(NQ.brick);
});
