// node experiments/aomori-3d/check-interiors.mjs [walk-url] [screenshot-directory] [pc|iphone|android]
import { join } from 'node:path';
import { chromium, devices, expect, webkit } from '@playwright/test';

const [, , url = 'http://127.0.0.1:4213/', output, only] = process.argv;
const profiles = [
  ['pc', chromium, { viewport: { width: 1280, height: 720 } }],
  ['iphone', webkit, devices['iPhone 13']],
  ['android', chromium, devices['Pixel 5']],
];
if (only && !profiles.some(([name]) => name === only)) throw new Error('Unknown profile: ' + only);

// Keep the expected town directory and return positions independent of the 3D layout generator.
const shops = {
  shop: '13,19',
  inn: '6,19',
  smith: '37,19',
  dex: '44,19',
  arena: '13,30',
  barber: '37,30',
  'review-exchange': '6,30',
};
const houses = [
  ...Object.keys(shops),
  ...[6, 13, 20, 30, 37, 44].map((x) => 'house-' + x + '-7'),
  'house-44-29',
  ...[6, 13, 37, 44].map((x) => 'house-' + x + '-35'),
];

for (const [name, engine, profile] of profiles) {
  if (only && only !== name) continue;
  const browser = await engine.launch(
    engine === chromium && process.platform === 'darwin'
      ? { channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] }
      : {},
  );
  try {
    const page = await browser.newPage({ ...profile, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('crash', () => errors.push('crash'));
    page.on('console', (message) => {
      if (message.type() === 'error' || message.text().startsWith('[apple-room]'))
        errors.push(message.text());
    });
    const room = page.locator('.apple-room');
    const canvas = room.locator('canvas[data-room]');
    const stick = room.locator('.nq-virtual-stick');
    const leave = room.locator('.apple-leave');
    const field = page.locator('#field');
    const fieldStick = page.locator('#ui-layer .nq-virtual-stick');
    const directory = page.locator('.apple-directory');
    const press = (target, position) =>
      profile.hasTouch ? target.tap({ position }) : target.click({ position });
    const capture = async (state) => {
      if (output) await page.screenshot({ scale: 'css', path: join(output, name + '-' + state + '.png') });
    };
    const at = (tile) => expect(canvas).toHaveAttribute('data-room-tile', tile, { timeout: 15000 });
    const step = async (dy) => {
      await expect(stick).toBeInViewport({ ratio: 0.98 });
      const pad = await stick.boundingBox();
      await press(stick, { x: pad.width / 2, y: pad.height * (0.5 + dy * 0.28) });
    };
    async function inside(id) {
      await expect(canvas).toHaveAttribute('data-room', id, { timeout: 30000 });
      await at('6,6');
      await expect(canvas).toBeVisible();
      await expect(leave).toBeInViewport({ ratio: 0.98 });
      await expect(stick).toBeInViewport({ ratio: 0.98 });
      await expect(room.locator('.apple-message')).toBeHidden();
      await capture(id);
    }
    async function outside(id) {
      await expect(room).toBeHidden();
      const [, x, z] = id.split('-');
      await expect(field).toHaveAttribute('data-player-tile', shops[id] ?? x + ',' + (Number(z) + 1));
      await expect(page.locator('.apple-enter')).toHaveCount(0);
      await expect(fieldStick).toBeInViewport({ ratio: 0.98 });
      expect(errors, name + ' ' + id).toEqual([]);
    }
    async function walkIn(id) {
      await outside(id);
      if (profile.hasTouch) {
        const pad = await fieldStick.boundingBox();
        await press(fieldStick, { x: pad.width / 2, y: pad.height * 0.2 });
      } else await page.keyboard.press('ArrowUp');
      await inside(id);
    }

    await page.goto(new URL('?town=apple&room=shop', url).href, { timeout: 60000 });
    await inside('shop');
    for (const z of [5, 4, 3]) {
      await step(-1);
      await at('6,' + z);
    }
    const talk = room.locator('.apple-action');
    await expect(talk).toHaveText('はなす');
    await press(talk);
    const note = room.locator('.apple-message');
    await expect(note).toContainText('りんごが ならんでいるよ');
    await expect(note).toBeInViewport({ ratio: 0.98 });
    await capture('shop-counter');
    if (profile.hasTouch) {
      const { width, height } = profile.viewport;
      await page.setViewportSize({ width: height, height: width });
      await at('6,3');
      await expect(note).toBeInViewport({ ratio: 0.98 });
      // Wait until the backing buffer has followed the CSS rotation.
      await expect
        .poll(() => canvas.evaluate((c) => Math.abs(c.width / c.height - c.clientWidth / c.clientHeight)))
        .toBeLessThan(0.02);
      await capture('shop-counter-landscape');
    }
    await press(note);
    await step(1);
    await at('6,4');
    if (!profile.hasTouch) {
      for (const x of [5, 4, 3, 2]) {
        await page.keyboard.press('ArrowLeft');
        await at(x + ',4');
      }
      await page.keyboard.press('ArrowUp');
      await expect(talk).toHaveText('しらべる');
      await page.keyboard.press('KeyZ');
      await expect(note).toContainText('ぎっしり');
      await page.keyboard.press('Escape');
      await at('2,4');
    }
    await press(leave);
    await outside('shop');
    await capture('shop-door');

    for (const id of profile.hasTouch ? ['shop', 'inn', 'smith', 'barber', 'house-6-7'] : houses) {
      if (id === 'house-6-7' && profile.hasTouch) await page.setViewportSize(profile.viewport);
      await press(page.locator('.apple-map'));
      if (id === 'inn' || id === 'house-6-7') {
        await expect(directory.locator('button[data-house]')).toHaveCount(18);
        await capture('directory-' + id);
      }
      await press(directory.locator('button[data-house="' + id + '"]'));
      await expect(directory).toBeHidden();
      await walkIn(id);
      if (id === 'inn') {
        // Crossing the threshold must use the same return point as the exit button.
        await step(1);
      } else if (!profile.hasTouch && id === 'smith') {
        await page.keyboard.press('ArrowRight');
        await at('7,6');
        await page.keyboard.press('Escape');
      } else {
        await press(leave);
      }
      await outside(id);
      console.log(name, id, 'OK');
    }
    if (!profile.hasTouch) {
      // Entering through the field sign must lead back to these same doors.
      await press(page.locator('.apple-controls a.apple-leave'));
      await expect(page.locator('#field')).toHaveAttribute('data-player-tile', '61,68', { timeout: 30000 });
      await page.keyboard.press('KeyZ');
      await press(page.locator('a[href="?town=apple"]'));
      await expect(page.locator('#field')).toHaveAttribute('data-player-tile', '25,35', { timeout: 30000 });
      await page.keyboard.press('KeyM');
      await press(directory.locator('button[data-house="shop"]'));
      await walkIn('shop');
      await page.keyboard.press('ArrowDown');
      await outside('shop');
      console.log('aomori ↔ apple town OK');
    }
  } finally {
    await browser.close();
  }
}
