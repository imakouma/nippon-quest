// node experiments/aomori-3d/check-northern-interiors.mjs [walk-url] [screenshot-directory] [pc|iphone|android]
import { join } from 'node:path';
import { chromium, devices, expect, webkit } from '@playwright/test';

const [, , base = 'http://127.0.0.1:4213/', output, only] = process.argv;
const profiles = [
  ['pc', chromium, { viewport: { width: 1280, height: 720 } }],
  ['iphone', webkit, devices['iPhone 13']],
  ['android', chromium, devices['Pixel 5']],
];
if (only && !profiles.some(([name]) => name === only)) throw new Error('Unknown profile: ' + only);

// Doorsteps and from_town spawns are pinned to the original maps, independently of townPlan.
const fieldTiles = {
  hokkaido: '33,54',
  iwate: '20,38',
  akita: '19,45',
  miyagi: '34,53',
  yamagata: '40,60',
  fukushima: '53,15',
};
function doorsteps(town) {
  if (town === 'hokkaido' || town === 'miyagi') {
    // The east alley has an extra tile of signage between the door and street.
    return {
      shop: '21,30',
      smith: town === 'hokkaido' ? '30,30' : '11,18',
      inn: town === 'hokkaido' ? '11,18' : '30,30',
      barber: '39,19',
      'house-11-28': '11,29',
      'house-39-28': '39,30',
      'house-11-34': '11,35',
      'house-39-34': '39,36',
    };
  }
  const steps = { shop: '13,19', smith: '37,19', inn: '6,19', barber: '44,19' };
  for (const z of [7, 29, 35]) {
    for (const x of z === 7 ? [6, 13, 20, 30, 37, 44] : [6, 13, 37, 44])
      steps['house-' + x + '-' + z] = x + ',' + (z + 1);
  }
  return steps;
}

async function checkTown(page, name, town, profile) {
  const steps = doorsteps(town);
  const mobile = profile.hasTouch;
  const errors = [];
  page.on('crash', () => errors.push('crash'));
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' || message.text().startsWith('[apple-room]')) errors.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400 && response.url().startsWith(new URL(base).origin + '/'))
      errors.push(response.status() + ' ' + response.url());
  });
  const field = page.locator('#field');
  const room = page.locator('.apple-room');
  const canvas = room.locator('canvas[data-room]');
  const stick = room.locator('.nq-virtual-stick');
  const leave = room.locator('.apple-leave');
  const enter = page.locator('.apple-enter');
  const directory = page.locator('.apple-directory');
  const action = room.locator('.apple-action');
  const note = room.locator('.apple-message');
  const press = (target, position) => (mobile ? target.tap({ position }) : target.click({ position }));
  const at = (tile) => expect(canvas).toHaveAttribute('data-room-tile', tile, { timeout: 15000 });
  const visible = (target) => expect(target).toBeInViewport({ ratio: 0.98 });
  const capture = async (state) => {
    if (output)
      await page.screenshot({ scale: 'css', path: join(output, [name, town, state].join('-') + '.png') });
  };
  async function ready() {
    await expect
      .poll(() => canvas.evaluate((c) => Math.abs(c.width / c.height - c.clientWidth / c.clientHeight)))
      .toBeLessThan(0.02);
    await visible(leave);
  }
  async function inside(id) {
    await expect(canvas).toHaveAttribute('data-town', town, { timeout: 30000 });
    await expect(canvas).toHaveAttribute('data-room', id);
    await expect(canvas).toBeVisible();
    await at('6,6');
    await expect(note).toBeHidden();
    await visible(stick);
    await ready();
  }
  async function outside(id) {
    await expect(room).toBeHidden();
    await expect(enter).toHaveAttribute('data-door', id, { timeout: 30000 });
    await expect(field).toHaveAttribute('data-player-tile', steps[id]);
    await visible(enter);
    expect(errors, [name, town, id].join('/')).toEqual([]);
  }
  async function counter() {
    for (const z of [5, 4, 3]) {
      const pad = await stick.boundingBox();
      await press(stick, { x: pad.width * 0.5, y: pad.height * 0.22 });
      await at('6,' + z);
    }
    await expect(action).toHaveText('はなす');
    await press(action);
    await expect(note).toContainText(/[^\s▼]/);
    await visible(note);
    await capture('shop-counter');
    if (mobile) {
      const { width, height } = profile.viewport;
      await page.setViewportSize({ width: height, height: width });
      await ready();
      await at('6,3');
      await visible(note);
      await capture('shop-landscape');
    }
    await press(note);
    await expect(note).toBeHidden();
    if (!mobile) {
      for (const x of [5, 4, 3]) {
        await page.keyboard.press('ArrowLeft');
        await at(x + ',3');
      }
      await expect(action).toHaveText('しらべる');
      await press(action);
      await expect(note).toContainText(/[^\s▼]/);
      await capture('shop-specialty');
      await press(note);
    }
  }

  await page.goto(new URL('?town=' + town + '&room=shop', base).href, { timeout: 60000 });
  await inside('shop');
  await press(leave);
  await outside('shop');
  const visit = mobile ? ['shop', 'smith'] : Object.keys(steps);
  for (const id of visit) {
    await press(page.locator('.apple-map'));
    if (id === 'shop' || id === 'smith') {
      const destinations = directory.locator('button[data-house]');
      await expect(destinations).toHaveCount(Object.keys(steps).length);
      expect(await destinations.evaluateAll((nodes) => nodes.map((n) => n.dataset.house).sort())).toEqual(
        Object.keys(steps).sort(),
      );
      await capture('directory-' + id);
    }
    await press(directory.locator('button[data-house="' + id + '"]'));
    await expect(directory).toBeHidden();
    await outside(id);
    await press(enter);
    await inside(id);
    await capture(id);
    if (id === 'shop') await counter();
    if (mobile && id === 'smith') {
      await page.setViewportSize(profile.viewport);
      await ready();
      await at('6,6');
      await visible(stick);
      await capture('smith-portrait');
    }
    await press(leave);
    await outside(id);
  }
  if (!mobile) {
    await press(page.locator('.apple-controls a.apple-leave'));
    await expect(field).toHaveAttribute('data-region', town, { timeout: 30000 });
    await expect(field).toHaveAttribute('data-player-tile', fieldTiles[town], { timeout: 30000 });
    await page.keyboard.press('KeyZ');
    await press(page.locator('a[href="?town=' + town + '"]'));
    await expect(field).toHaveAttribute('data-player-tile', '25,35', { timeout: 30000 });
    await visible(page.locator('.apple-map'));
    await capture('town');
  }
  expect(errors, name + ' ' + town).toEqual([]);
  console.log(name, town, visit.length, 'rooms OK', mobile ? 'portrait + landscape' : 'round trip OK');
  return visit.length;
}

for (const [name, engine, profile] of profiles) {
  if (only && only !== name) continue;
  const browser = await engine.launch(
    engine === chromium && process.platform === 'darwin'
      ? { channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] }
      : {},
  );
  try {
    let checked = 0;
    for (const town of Object.keys(fieldTiles)) {
      const page = await browser.newPage({ ...profile, reducedMotion: 'reduce' });
      try {
        checked += await checkTown(page, name, town, profile);
      } catch (error) {
        console.error(name, town, error);
        throw error;
      } finally {
        await page.close();
      }
    }
    expect(checked).toBe(profile.hasTouch ? 12 : 88);
  } finally {
    await browser.close();
  }
}
