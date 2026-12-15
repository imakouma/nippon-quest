// node experiments/aomori-3d/check-regions.mjs [walk-url] [screenshot-directory] [profile]
import { join } from 'node:path';
import { chromium, devices, expect, webkit } from '@playwright/test';

const [, , url = 'http://127.0.0.1:4213/', output, only] = process.argv;
const fields = [
  ['hokkaido', 33, 55],
  ['iwate', 20, 39],
  ['akita', 19, 46],
  ['miyagi', 34, 54],
  ['yamagata', 40, 61],
  ['fukushima', 53, 16],
  ['aomori', 61, 69],
];
for (const [name, engine, profile] of [
  ['pc', chromium, { viewport: { width: 1280, height: 720 } }],
  ['iphone', webkit, devices['iPhone 13']],
  ['android', chromium, devices['Pixel 5']],
]) {
  if (only && name !== only) continue;
  const browser = await engine.launch(
    engine === chromium ? { channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] } : {},
  );
  try {
    const page = await browser.newPage({ ...profile, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('crash', () => errors.push('crash'));
    const press = (element, position) =>
      profile.hasTouch ? element.tap({ position }) : element.click({ position });
    const field = page.locator('#field');
    const at = async (id, x, z) => {
      await expect(field).toHaveAttribute('data-region', id, { timeout: 45000 });
      await expect(field).toHaveAttribute('data-player-tile', x + ',' + z, { timeout: 35000 });
      await expect(page.locator('.nq-mini')).toBeInViewport({ ratio: 1 });
      await expect(page.locator('[role="alert"]')).toBeHidden();
    };
    // Terrain is painted by a Preact effect, one frame after the dialog mounts.
    const mapReady = async () => {
      await expect
        .poll(
          () =>
            page.locator('.field-plan canvas').evaluate((canvas) => {
              const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
              return pixels.some((value, index) => index % 4 === 3 && value !== 0);
            }),
          { timeout: 15000 },
        )
        .toBe(true);
    };
    const capture = async (state) => {
      if (output) await page.screenshot({ scale: 'css', path: join(output, name + '-' + state + '.png') });
    };
    await page.goto(new URL('?region=hokkaido', url).href, { timeout: 60000 });
    for (const [i, [id, x, z]] of fields.entries()) {
      if (i > 0) await press(page.locator('.travel-routes a[href="?region=' + id + '"]'));
      await at(id, x, z);
      await capture(id);
      const stick = page.locator('.nq-virtual-stick');
      const rect = await stick.boundingBox();
      await press(stick, { x: rect.width * 0.78, y: rect.height * 0.5 });
      await at(id, x + 1, z);
      if (i === 0 && profile.hasTouch) {
        await press(page.locator('.nq-mini'));
        await mapReady();
        await capture(id + '-portrait-map');
        await press(page.locator('.trial-panel .nq-back'));
        const { width, height } = profile.viewport;
        await page.setViewportSize({ width: height, height: width });
        await at(id, x + 1, z);
        await capture(id + '-landscape');
      }
      await press(page.locator('.nq-mini'));
      await mapReady();
      const list = page.locator('.travel-routes');
      await expect(list.locator('a[href^="?region="]')).toHaveCount(6);
      await expect(list.locator('[aria-current]')).toHaveCount(1);
      if (i === 0 || id === 'aomori') await capture(id + '-map');
      await expect(list.locator('.trial-boss-link')).toHaveCount(id === 'hokkaido' ? 0 : 1);
      console.log(name, id, 'OK');
    }
    // Follow both directions of the actual rail connection without playing the story.
    await page.goto(new URL('?region=aomori&spawn=from_aomori-hokkaido-seikan', url).href, {
      timeout: 60000,
    });
    for (const [id, x, z] of [
      ['aomori', 56, 66],
      ['hokkaido', 22, 77],
    ]) {
      await at(id, x, z);
      await press(page.locator('.nq-context-action'));
      await expect(page.locator('.trial-crossing')).toBeVisible();
      await capture(id + '-station');
      await press(page.locator('.trial-crossing'));
    }
    await at('aomori', 56, 66);
    expect(errors, name).toEqual([]);
    console.log(name, 'rail return OK');
  } finally {
    await browser.close();
  }
}
