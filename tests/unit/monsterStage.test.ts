import { describe, expect, it, vi } from 'vitest';
import type Phaser from 'phaser';
import { battleLayout } from '../../src/scenes/battle/layout';
import {
  monsterBodyGroundY,
  companionBodyTargetHeight,
  monsterBodyTargetHeight,
  createStageCompanion,
  monsterStageSize,
} from '../../src/scenes/battle/monsterStage';
import { content } from './helpers';

it('同じ県データの中ボス判定を再利用し、別データではサイズを判定し直す', async () => {
  const c = await content();
  const areas = new Map(c.areas);
  const scan = vi.spyOn(areas, 'values');
  const index = { ...c, areas };
  const wild = c.monsters.get('aomori-ringoron')!;

  expect(monsterStageSize(wild, index, false)).toBe(32);
  expect(monsterStageSize(wild, index, true)).toBe(48);
  expect(monsterStageSize(c.monsters.get('aomori-midboss-nebuta-taisho')!, index, true)).toBe(40);
  expect(monsterStageSize(c.monsters.get('aomori-lastboss-tsugaru-tamenobu')!, index, true)).toBe(48);
  expect(monsterStageSize(c.monsters.get('tohoku-boss-rokufuyu')!, index, true)).toBe(56);
  expect(scan).toHaveBeenCalledTimes(1);

  const changed = new Map(areas);
  changed.set('aomori', { ...areas.get('aomori')!, midBoss: wild.id });
  expect(monsterStageSize(wild, { ...c, areas: changed }, false)).toBe(40);
});

it('3Dの仲間は画素を読み取らず、ポーズ用フレームの下中央を足元に合わせる', async () => {
  const def = (await content()).monsters.get('aomori-ringoron')!;
  const sprite = {
    width: 32,
    height: 32,
    setAlpha: vi.fn().mockReturnThis(),
    setDepth: vi.fn().mockReturnThis(),
    setOrigin: vi.fn().mockReturnThis(),
    setScale: vi.fn().mockReturnThis(),
  };
  const scene = {
    textures: { exists: () => true },
    add: { image: () => sprite },
  } as unknown as Phaser.Scene;
  const layout = battleLayout();
  createStageCompanion(scene, def, layout, 30);
  expect(sprite.setOrigin).toHaveBeenCalledWith(0.5, 1);
  const scale = sprite.setScale.mock.calls[0]![0] as number;
  expect(scale * 32).toBeGreaterThanOrEqual(14 * layout.partner.scale);
  expect(scale * 32).toBeLessThanOrEqual(28 * layout.partner.scale);
});

describe('キャラ固有身長の戦闘表示高', () => {
  it('正式な奥行きビューでは下限60pxと上限250pxへ収める', () => {
    const layout = battleLayout();

    expect(monsterBodyTargetHeight(10, layout)).toBe(60);
    expect(monsterBodyTargetHeight(38, layout)).toBe(60);
    expect(monsterBodyTargetHeight(100, layout)).toBe(96);
    expect(monsterBodyTargetHeight(120, layout)).toBeCloseTo(106.13, 1);
    expect(monsterBodyTargetHeight(350, layout)).toBeCloseTo(191.21, 1);
    expect(monsterBodyTargetHeight(580, layout)).toBe(250);
  });

  it('大型の敵だけ足元を下げて身体上端の安全ラインを守る', () => {
    const layout = battleLayout();

    expect(monsterBodyGroundY(60, layout)).toBe(layout.enemy.y);
    expect(monsterBodyGroundY(106.13, layout)).toBe(layout.enemy.y);
    expect(monsterBodyGroundY(191.21, layout)).toBeCloseTo(331.21, 2);
    expect(monsterBodyGroundY(250, layout)).toBe(390);
    expect(monsterBodyGroundY(250, layout) - 250).toBe(layout.enemy.minBodyTop);
  });

  it('設定身長が大きいほど画面上の身体高が小さくならない', () => {
    const layout = battleLayout();
    const heights = [10, 16, 32, 38, 100, 120, 350, 580].map((cm) => monsterBodyTargetHeight(cm, layout));

    expect(heights).toEqual([...heights].sort((a, b) => a - b));
  });
});

it('仲間の体高差を保ち、極端に幅広い仲間も横の枠へ収める', () => {
  const layout = battleLayout();
  const square = { x: 0, y: 0, width: 32, height: 32 };
  expect(companionBodyTargetHeight(10, layout, square)).toBe(70);
  expect(companionBodyTargetHeight(32, layout, square)).toBe(70);
  expect(companionBodyTargetHeight(100, layout, square)).toBe(90);
  expect(companionBodyTargetHeight(300, layout, square)).toBe(140);
  expect(companionBodyTargetHeight(300, layout, { ...square, width: 64 })).toBe(70);
});
