import { afterEach, expect, it, vi } from 'vitest';
import {
  createAcceleratedContext,
  isSoftwareRenderer,
  softwareFrames,
} from '../../src/rendering/acceleratedCanvas';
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
  ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))', true],
  ['llvmpipe (LLVM)', true],
  ['Softpipe', true],
  ['Software Rasterizer', true],
  ['ANGLE (Apple, Apple M2, Metal)', false],
  ['Intel Iris Xe Graphics', false],
  [undefined, false],
] as const)('only reduces the 3D workload on a known software renderer (%s)', (adapter, software) => {
  const { canvas, context, loseContext } = canvasFor(adapter);
  const options = { alpha: true, antialias: true };
  const gl = createAcceleratedContext(canvas, options)!;
  expect(gl).toBe(context);
  expect(canvas.getContext).toHaveBeenCalledWith('webgl2', options);
  expect(isSoftwareRenderer(gl)).toBe(software);
  expect(loseContext).not.toHaveBeenCalled();
});

it('yields after a slow 3D frame and releases each fence exactly once', () => {
  const sync = {};
  const gl = {
    isContextLost: () => false,
    fenceSync: () => sync,
    clientWaitSync: vi.fn().mockReturnValueOnce(1).mockReturnValue(2),
    TIMEOUT_EXPIRED: 1,
    deleteSync: vi.fn(),
  };
  const frames = softwareFrames(gl as unknown as WebGL2RenderingContext);
  expect(frames.ready(0, true)).toBe(true);
  frames.submitted(0);
  expect(frames.ready(65, true)).toBe(false);
  expect(gl.clientWaitSync).toHaveBeenCalledWith(sync, 0, 0);
  expect(frames.ready(100, true)).toBe(false);
  expect(frames.ready(150, true)).toBe(true);
  frames.submitted(150);
  frames.dispose();
  frames.dispose();
  expect(gl.deleteSync).toHaveBeenCalledTimes(2);
});
