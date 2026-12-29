import { test } from '@playwright/test';

/** The legacy mesh tests need Phaser WebGL, but no additional Three.js field. */
export const phaserFieldTest = test.extend({
  launchOptions: async ({ browserName, launchOptions }, use) => {
    await use(
      process.platform === 'darwin' && browserName === 'chromium'
        ? { ...launchOptions, channel: 'chromium', args: ['--enable-gpu', '--use-angle=metal'] }
        : launchOptions,
    );
  },
  page: async ({ page }, use) => {
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
        apply(target, canvas: HTMLCanvasElement, args: unknown[]) {
          if (canvas.id === 'aomori-field-3d' && args[0] === 'webgl2') return null;
          return Reflect.apply(target, canvas, args);
        },
      });
    });
    await use(page);
  },
});
