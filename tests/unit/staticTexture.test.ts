import { heroWalkArtUrl } from '../../src/rendering/heroHighDetail';
import { michiruPortraitUrl } from '../../src/rendering/michiruDetail';
import { expect, it, vi } from 'vitest';
import type Phaser from 'phaser';
import { buildFieldTextures } from '../../src/rendering/overworld/fieldArt';
import { iconUrl } from '../../src/rendering/icons';
import { addImage, addSheet } from '../../src/rendering/sheet';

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

it('町の初回演出はフィールドの肖像を再利用し、主人公の装備を変えると更新する', () => {
  class Canvas {
    toDataURL = vi.fn(() => 'hero');
  }
  const first = new Canvas();
  const next = new Canvas();
  const appearance = { hair: 0, skin: 0, cloth: 0 };
  vi.stubGlobal('HTMLCanvasElement', Canvas);
  try {
    heroWalkArtUrl(appearance, {}, first);
    expect(heroWalkArtUrl(appearance, {})).toBe('hero');
    expect(first.toDataURL).toHaveBeenCalledOnce();
    heroWalkArtUrl(appearance, { head: 'hokkaido-meisan-yubari-melon' }, next);
    expect(next.toDataURL).toHaveBeenCalledOnce();
    const sheet = vi.fn(() => first as unknown as HTMLCanvasElement);
    const frame = { getContext: () => ({ drawImage: vi.fn() }), toDataURL: vi.fn(() => 'fairy') };
    vi.stubGlobal('document', { createElement: () => frame });
    expect(michiruPortraitUrl(sheet)).toBe('fairy');
    expect(michiruPortraitUrl(sheet)).toBe('fairy');
    expect(sheet).toHaveBeenCalledOnce();
    expect(frame.toDataURL).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
  }
});
