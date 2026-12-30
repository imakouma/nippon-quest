import { expect, it, vi } from 'vitest';
import type Phaser from 'phaser';
import { buildFieldTextures } from '../../src/rendering/overworld/fieldArt';
import { iconUrl } from '../../src/rendering/icons';
import { addImage, addSheet, addPoseTexture } from '../../src/rendering/sheet';

it('完成済みの Canvas を読み戻さず登録し、通常の追加イベントを送る', () => {
  const texture = { add: vi.fn() };
  const manager = {
    exists: vi.fn(() => false),
    create: vi.fn(() => texture),
    emit: vi.fn(),
    addCanvas: vi.fn(),
  } as unknown as Phaser.Textures.TextureManager;
  const canvas = { width: 32, height: 16 } as HTMLCanvasElement;

  addSheet(manager, 'sheet', canvas, 16, 16);
  expect(manager.create).toHaveBeenCalledWith('sheet', canvas);
  expect(manager.addCanvas).not.toHaveBeenCalled();
  expect(texture.add.mock.calls).toEqual([
    ['__BASE', 0, 0, 0, 32, 16],
    [0, 0, 0, 0, 16, 16],
    [1, 0, 16, 0, 16, 16],
  ]);
  expect(manager.emit).toHaveBeenCalledWith('addtexture', 'sheet', texture);
  expect(manager.emit).toHaveBeenCalledWith('addtexture-sheet', texture);

  vi.mocked(manager.exists).mockReturnValue(true);
  addImage(manager, 'sheet', canvas);
  expect(manager.create).toHaveBeenCalledTimes(1);
});

it('未登録の画像とシートだけを生成する', () => {
  const keys = new Set(['existing-image', 'existing-sheet']);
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
  addSheet(manager, 'existing-sheet', source, 32, 32);
  expect(source).not.toHaveBeenCalled();
  addImage(manager, 'new-image', source);
  addSheet(manager, 'new-sheet', source, 32, 32);
  addImage(manager, 'new-image', source);
  addSheet(manager, 'new-sheet', source, 32, 32);
  expect(source).toHaveBeenCalledTimes(2);
  expect(create.mock.calls).toEqual([
    ['new-image', canvas],
    ['new-sheet', canvas],
  ]);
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

it('フィールドで描いたコマンドの絵を戦闘HUDでも使い、初回表示でPNGを再生成しない', () => {
  const canvas = {
    getContext: vi.fn(() => ({ fillRect: vi.fn() })),
    toDataURL: vi.fn(() => 'data:image/png;base64,command'),
  };
  const createElement = vi.fn(() => canvas);
  const textures = {
    exists: (key: string) => key !== 'ico.cmd-skill',
    create: vi.fn(() => ({ add: vi.fn() })),
    emit: vi.fn(),
  };
  vi.stubGlobal('document', { createElement });
  try {
    buildFieldTextures({ textures } as unknown as Phaser.Scene);
    expect(textures.create).toHaveBeenCalledWith('ico.cmd-skill', canvas);
    expect(canvas.toDataURL).toHaveBeenCalledOnce();
    expect(iconUrl('cmd-skill')).toBe('data:image/png;base64,command');
    expect(canvas.toDataURL).toHaveBeenCalledOnce();
    expect(createElement).toHaveBeenCalledOnce();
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
