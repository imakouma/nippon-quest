import { afterEach, expect, it, vi } from 'vitest';
import { createAcceleratedContext } from '../../src/rendering/acceleratedCanvas';
import { mountAomori3d } from '../../src/scenes/overworld/aomori3d';
import { renderer } from '../../src/rendering/orchardBattle/renderer';

afterEach(() => vi.unstubAllGlobals());

function canvasFor(adapter?: string, available = true) {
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
    getContext: vi.fn((kind: string) => (available && kind === 'webgl2' ? context : null)),
  } as unknown as HTMLCanvasElement;
  return { canvas, context, loseContext };
}

it('keeps the game canvas untouched and reports unavailable field and battle renderers without WebGL 2', () => {
  const { canvas } = canvasFor(undefined, false);
  vi.stubGlobal('document', { createElement: () => canvas });
  const after = vi.fn();
  const game = { parentElement: { after } } as unknown as HTMLCanvasElement;
  expect(mountAomori3d(game, {} as Parameters<typeof mountAomori3d>[1], 32, 'aomori-field')).toBeUndefined();
  expect(after).not.toHaveBeenCalled();
  expect(renderer(canvas)).toBeUndefined();
  expect(vi.mocked(canvas.getContext).mock.calls.map(([kind]) => kind)).toEqual(['webgl2', 'webgl2']);
});

it.each([
  'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))',
  'llvmpipe (LLVM)',
  'Softpipe',
  'Software Rasterizer',
  'ANGLE (Apple, Apple M2, Metal)',
  'Intel Iris Xe Graphics',
  undefined,
])('keeps a working WebGL 2 context regardless of the adapter (%s)', (name) => {
  const { canvas, context, loseContext } = canvasFor(name);
  const options = { alpha: true, antialias: true };
  expect(createAcceleratedContext(canvas, options)).toBe(context);
  expect(canvas.getContext).toHaveBeenCalledWith('webgl2', options);
  expect(loseContext).not.toHaveBeenCalled();
});
