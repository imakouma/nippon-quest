import { expect, it, vi } from 'vitest';
import type Phaser from 'phaser';
import { buildFieldTextures } from '../../src/rendering/overworld/fieldArt';
import { ICONS, iconUrl } from '../../src/rendering/icons';
import { addImage, addPoseTexture } from '../../src/rendering/sheet';

it('完成済みの Canvas を読み戻さず登録し、通常の追加イベントを送る', () => {
  const texture = { add: vi.fn() };
  const manager = {
    exists: vi.fn(() => false),
    create: vi.fn(() => texture),
    emit: vi.fn(),
    addCanvas: vi.fn(),
  } as unknown as Phaser.Textures.TextureManager;
  const canvas = { width: 32, height: 16 } as HTMLCanvasElement;

  addImage(manager, 'image', canvas);
  expect(manager.create).toHaveBeenCalledWith('image', canvas);
  expect(manager.addCanvas).not.toHaveBeenCalled();
  expect(texture.add.mock.calls).toEqual([['__BASE', 0, 0, 0, 32, 16]]);
  expect(manager.emit).toHaveBeenCalledWith('addtexture', 'image', texture);
  expect(manager.emit).toHaveBeenCalledWith('addtexture-image', texture);

  vi.mocked(manager.exists).mockReturnValue(true);
  addImage(manager, 'image', canvas);
  expect(manager.create).toHaveBeenCalledTimes(1);
});

it('未登録の画像だけを一度生成する', () => {
  const keys = new Set(['existing-image']);
  const canvas = { width: 64, height: 32 } as HTMLCanvasElement;
  const source = vi.fn(() => canvas);
  const create = vi.fn((key: string) => {
    keys.add(key);
    return { add: vi.fn() };
  });
  const manager = {
    exists: (key: string) => keys.has(key),
    create,
    emit: vi.fn(),
  } as unknown as Phaser.Textures.TextureManager;

  addImage(manager, 'existing-image', source);
  expect(source).not.toHaveBeenCalled();
  addImage(manager, 'new-image', source);
  addImage(manager, 'new-image', source);
  expect(source).toHaveBeenCalledOnce();
  expect(create.mock.calls).toEqual([['new-image', canvas]]);
});

it('共通のフィールド素材が揃っていれば再入場時の Canvas を生成しない', () => {
  const createElement = vi.fn(() => {
    throw new Error('unexpected canvas creation');
  });
  vi.stubGlobal('document', { createElement });
  try {
    buildFieldTextures({ textures: { exists: () => true } } as unknown as Phaser.Scene);
    expect(createElement).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});

it('フィールドは判定・位置用の透明な領域だけを用意し、地図とHUDの絵は要求時だけ生成する', () => {
  const getContext = vi.fn(() => ({ fillRect: vi.fn() }));
  const toDataURL = vi.fn(() => 'data:image/png;base64,command');
  const textures = {
    exists: () => false,
    create: vi.fn((_key: string, _canvas: HTMLCanvasElement) => ({ add: vi.fn() })),
    emit: vi.fn(),
  };
  vi.stubGlobal('document', { createElement: () => ({ getContext, toDataURL }) });
  try {
    buildFieldTextures({ textures } as unknown as Phaser.Scene);
    expect(getContext).not.toHaveBeenCalled();
    const shapes = Object.fromEntries(
      textures.create.mock.calls.map(([key, c]) => [key, [c.width, c.height]]),
    );
    expect(shapes['fld.shadow']).toBeUndefined();
    expect(shapes).toMatchObject({
      'overworld-tiles': [128, 640],
      'fld.boss.q': [16, 16],
      'fld.sign.todo': [16, 16],
      'fld.chest.open': [16, 16],
    });
    expect(Object.keys(shapes).some((key) => key.startsWith('ico.'))).toBe(false);
    expect(toDataURL).not.toHaveBeenCalled();
    const icon = iconUrl('cmd-item');
    expect(icon).toMatch(/^data:image\/svg\+xml/);
    expect(iconUrl('cmd-item')).toBe(icon);
    expect(iconUrl('unknown-name')).toBeNull();
    expect(getContext).not.toHaveBeenCalled();
    expect(toDataURL).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});

it('歩行と攻撃は透明な領域を共有し、コマの時間と寸法だけ保持する', () => {
  const canvas = {};
  const texture = { add: vi.fn() };
  const manager = { exists: vi.fn(() => false), create: vi.fn(() => texture), emit: vi.fn() };
  vi.stubGlobal('document', { createElement: () => canvas });
  try {
    addPoseTexture(manager as unknown as Phaser.Textures.TextureManager, 'walk', 96, 128, 12);
    expect(manager.create).toHaveBeenCalledWith('walk', { width: 96, height: 128 });
    expect(texture.add).toHaveBeenCalledTimes(13);
    for (let frame = 0; frame < 12; frame++)
      expect(texture.add).toHaveBeenCalledWith(frame, 0, 0, 0, 96, 128);
    manager.exists.mockReturnValue(true);
    addPoseTexture(manager as unknown as Phaser.Textures.TextureManager, 'walk', 96, 128, 12);
    expect(manager.create).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
  }
});

it('戦闘と音声の旧記号を持たず、名所と道具の共通記号は残す', () => {
  for (const key of ['cmd-scan', 'cmd-attack', 'cmd-skill', 'cmd-flee', 'cmd-recruit', 'speaker'])
    expect(ICONS[key], key).toBeUndefined();
  expect(ICONS.star).toBeDefined();
  expect(ICONS['cmd-item']).toBeDefined();
});

it('メニューのSVGで置き換えた操作・施設の旧記号を保持しない', () => {
  for (const key of ['cmd-swap', 'coin', 'map', 'warp']) expect(ICONS[key], key).toBeUndefined();
  expect(Object.keys(ICONS).filter((key) => key.startsWith('role-'))).toEqual([]);
});
