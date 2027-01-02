// @vitest-environment jsdom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { playHirosakiBridgePuzzle } from '../../src/ui/cutscene/HirosakiBridgePuzzle';

const { start, fail } = vi.hoisted(() => ({ start: vi.fn(), fail: vi.fn() }));
vi.mock('../../src/rendering/hirosakiBridge', () => ({
  bridgeGaps: ['short', 'short', 'long'],
  renderBridge: start,
}));
vi.mock('../../src/ui/require3d', () => ({ show3dError: fail }));
vi.mock('../../src/ui/i18n', () => ({ t: (key: string) => key }));

const root = document.createElement('div');
afterEach(() => {
  act(() => render(null, root));
  vi.clearAllMocks();
});

it('橋の3D描画を開始できなければ共通の再読み込み案内を出す', () => {
  start.mockReturnValueOnce(undefined);
  act(() => {
    void playHirosakiBridgePuzzle(root);
  });
  expect(fail).toHaveBeenCalledTimes(1);
});

it('橋の描画が失われた時に案内し、正常終了時の解放では案内しない', () => {
  const lost = () => canvas.dispatchEvent(new Event('webglcontextlost'));
  start.mockReturnValueOnce({ setPlaced: vi.fn(), dispose: lost });
  act(() => {
    void playHirosakiBridgePuzzle(root);
  });
  const canvas = root.querySelector('canvas')!;
  lost();
  expect(fail).toHaveBeenCalledTimes(1);
  act(() => render(null, root));
  expect(fail).toHaveBeenCalledTimes(1);
});
