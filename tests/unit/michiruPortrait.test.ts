// @vitest-environment jsdom
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { expect, it, vi } from 'vitest';
import { mountMichiruPortrait } from '../../src/rendering/aomoriAvatar/michiruPortrait';
import { MichiruPortrait } from '../../src/ui/MichiruPortrait';
import { show3dError } from '../../src/ui/require3d';

vi.mock('../../src/ui/require3d', () => ({ show3dError: vi.fn() }));
vi.mock('../../src/rendering/aomoriAvatar/michiruPortrait', () => ({ mountMichiruPortrait: vi.fn() }));

it('ミチルの会話モデルが描画できなくなったら再読み込みを案内し、終了後の破棄では案内しない', async () => {
  const root = document.createElement('div');
  const dispose = vi.fn();
  vi.mocked(mountMichiruPortrait).mockReturnValue(dispose);
  act(() => render(h(MichiruPortrait, { className: 'portrait' }), root));
  const canvas = root.querySelector('canvas')!;
  try {
    await vi.waitFor(() => expect(canvas.hidden).toBe(false));
    expect(show3dError).not.toHaveBeenCalled();
    act(() => {
      canvas.dispatchEvent(new Event('webglcontextlost'));
    });
    expect(canvas.hidden).toBe(true);
    expect(root.querySelector('img')).toBeNull();
    expect(show3dError).toHaveBeenCalledOnce();
  } finally {
    act(() => render(null, root));
  }
  expect(dispose).toHaveBeenCalledOnce();
  canvas.dispatchEvent(new Event('webglcontextlost'));
  expect(show3dError).toHaveBeenCalledOnce();
});
