import { afterEach, expect, it, vi } from 'vitest';
import { createAcceleratedContext } from '../../src/rendering/acceleratedCanvas';
import { mountAomori3d } from '../../src/scenes/overworld/aomori3d';
import { renderer } from '../../src/rendering/orchardBattle/renderer';

afterEach(() => vi.unstubAllGlobals());

function canvasFor(adapter?: string) {
  const loseContext = vi.fn();
  const context = {
    getExtension(name: string) {
      if (name === 'WEBGL_lose_context') return { loseContext };
      if (name === 'WEBGL_debug_renderer_info' && adapter) return { UNMASKED_RENDERER_WEBGL: 1 };
      return null;
    },
    getParameter: () => adapter,
  };
  const canvas = {
    dataset: {},
    style: {},
    setAttribute: vi.fn(),
    getContext: () => context,
  } as unknown as HTMLCanvasElement;
  return { canvas, context, loseContext };
}

it('leaves the game canvas alone when Chromium supplies a software Aomori overlay', () => {
  const { canvas, loseContext } = canvasFor('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))');
  vi.stubGlobal('document', { createElement: () => canvas });
  const after = vi.fn();
  const game = { parentElement: { after } } as unknown as HTMLCanvasElement;
  expect(mountAomori3d(game, {} as Parameters<typeof mountAomori3d>[1], 32, 'aomori-field')).toBeUndefined();
  expect(after).not.toHaveBeenCalled();
  expect(loseContext).toHaveBeenCalledOnce();
});

it.each(['llvmpipe (LLVM)', 'Softpipe', 'Software Rasterizer'])('releases a %s battle canvas', (name) => {
  const { canvas, loseContext } = canvasFor(name);
  expect(renderer(canvas)).toBeUndefined();
  expect(loseContext).toHaveBeenCalledOnce();
});

it.each(['ANGLE (Apple, Apple M2, Metal)', 'Intel Iris Xe Graphics', undefined])(
  'keeps 3D available on hardware and when adapter details are private (%s)',
  (name) => {
    const { canvas, context, loseContext } = canvasFor(name);
    expect(createAcceleratedContext(canvas, {})).toBe(context);
    expect(loseContext).not.toHaveBeenCalled();
  },
);
