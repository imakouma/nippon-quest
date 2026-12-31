import { expect, it } from 'vitest';
import { isModuleLoadError } from '../../src/shared/moduleLoadError';

it.each([
  'Failed to fetch dynamically imported module: /assets/aomori3d.js',
  'Importing a module script failed.',
  'error loading dynamically imported module: /assets/portrait.js',
  'Unable to preload CSS for /assets/orchardField.css',
  'ChunkLoadError: Loading chunk failed',
])('3D描画より前にモジュールを取得できなかった場合を判別する (%s)', (message) => {
  expect(isModuleLoadError(new TypeError(message))).toBe(true);
});

it('WebGLの初期化失敗やコンテキスト喪失を通信エラーにしない', () => {
  expect(isModuleLoadError(undefined)).toBe(false);
  expect(isModuleLoadError(new Event('webglcontextlost'))).toBe(false);
  expect(isModuleLoadError(new Error('Error creating WebGL context'))).toBe(false);
});
