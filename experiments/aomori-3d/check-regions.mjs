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
  ['tokyo', 79, 31],
  ['kanagawa', 72, 31],
  ['chiba', 25, 40],
  ['saitama', 73, 44],
  ['ibaraki', 46, 48],
  ['tochigi', 35, 47],
  ['gunma', 41, 52],
  ['tokyo-enclave', 25, 15],
  ['aichi', 18, 24],
  ['gifu', 23, 64],
  ['mie', 33, 34],
  ['shizuoka', 51, 48],
  ['yamanashi', 30, 31],
  ['nagano', 35, 22],
  ['fukui', 58, 25],
  ['ishikawa', 21, 60],
  ['toyama', 34, 30],
  ['niigata', 55, 35],
  ['niigata-enclave', 25, 34],
  ['osaka', 41, 45],
  ['shiga', 10, 68],
  ['kyoto', 62, 65],
  ['nara', 25, 13],
  ['wakayama', 14, 18],
  ['hyogo', 47, 60],
  ['hyogo-enclave', 38, 7],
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
    let current = 'north';
    const groups = { tokyo: 'kanto', aichi: 'chubu', osaka: 'kinki', aomori: 'north' };
    const otherMaps = { north: 6, kanto: 7, chubu: 10, kinki: 6 };
    const checkGroupButtons = async () => {
      const tabs = page.locator('.travel-groups button');
      await expect(tabs).toHaveCount(4);
      expect(
        await tabs.evaluateAll((buttons) =>
          buttons.every((button) => button.scrollWidth <= button.clientWidth + 1),
        ),
      ).toBe(true);
    };
    for (const [i, [id, x, z]] of fields.entries()) {
      if (groups[id]) {
        current = groups[id];
        const group = page.locator('.travel-groups button[data-group="' + current + '"]');
        await press(group);
        await expect(group).toHaveAttribute('aria-pressed', 'true');
      }
      if (i > 0) await press(page.locator('.travel-routes a[href="?region=' + id + '"]'));
      if ((id === 'tokyo' || id === 'aichi' || id === 'osaka') && profile.hasTouch)
        await page.setViewportSize(profile.viewport);
      await at(id, x, z);
      await capture(id);
      const stick = page.locator('.nq-virtual-stick');
      const rect = await stick.boundingBox();
      if (id === 'tokyo') {
        await press(stick, { x: rect.width * 0.5, y: rect.height * 0.78 });
        await at(id, x, z + 1);
        await press(page.locator('.nq-context-action'));
        const sign = page.locator('.trial-panel');
        await expect(sign).toContainText('国立代々木競技場');
        const close = sign.locator('.nq-back');
        await expect(close).toBeInViewport({ ratio: 1 });
        const lines = await close.evaluate((button) => {
          const text = document.createRange();
          text.selectNodeContents(button);
          return new Set(Array.from(text.getClientRects(), (rect) => rect.top)).size;
        });
        expect(lines).toBe(1);
        await capture('yoyogi');
        await press(close);
        await press(stick, { x: rect.width * 0.5, y: rect.height * 0.22 });
        await at(id, x, z);
      }
      // Buildings occupy the next tile east in these original fields.
      const north = ['aichi', 'mie', 'shizuoka', 'toyama', 'kyoto', 'hyogo-enclave'].includes(id);
      const step = [id, x + (north ? 0 : 1), z - (north ? 1 : 0)];
      await press(stick, { x: rect.width * (north ? 0.5 : 0.78), y: rect.height * (north ? 0.22 : 0.5) });
      await at(...step);
      if (id === 'osaka' || id === 'nara') {
        await press(page.locator('.nq-context-action'));
        const panel = page.locator('.trial-panel');
        await expect(panel).toContainText(id === 'osaka' ? '道頓堀' : 'シカ');
        await capture(id + '-sign');
        await press(panel.locator('.nq-back'));
      }
      if ((i === 0 || id === 'tokyo' || id === 'aichi' || id === 'osaka') && profile.hasTouch) {
        await press(page.locator('.nq-mini'));
        await mapReady();
        await checkGroupButtons();
        await capture(id + '-portrait-map');
        if (id === 'osaka') {
          for (const [width, height] of [
            [320, 568],
            [568, 320],
          ]) {
            await page.setViewportSize({ width, height });
            await checkGroupButtons();
            await expect(page.locator('.travel-routes .nq-opt').last()).toBeInViewport({ ratio: 1 });
            await capture('osaka-map-' + width);
          }
          await page.setViewportSize(profile.viewport);
        }
        await press(page.locator('.trial-panel .nq-back'));
        const { width, height } = profile.viewport;
        await page.setViewportSize({ width: height, height: width });
        await at(...step);
        await capture(id + '-landscape');
      }
      await press(page.locator('.nq-mini'));
      await mapReady();
      const list = page.locator('.travel-routes');
      await expect(list.locator('a[href^="?region="]')).toHaveCount(otherMaps[current]);
      await expect(list.locator('[aria-current]')).toHaveCount(1);
      if (current === 'chubu' || current === 'kinki') {
        await checkGroupButtons();
        await expect(list.locator('.nq-opt').last()).toBeInViewport({ ratio: 1 });
        await expect(list.locator('button[aria-pressed="true"]')).toHaveAttribute('data-group', current);
      }
      if (
        i === 0 ||
        id === 'aomori' ||
        id === 'tokyo' ||
        id === 'tokyo-enclave' ||
        id === 'aichi' ||
        id === 'niigata-enclave' ||
        id === 'osaka' ||
        id === 'hyogo-enclave'
      )
        await capture(id + '-map');
      await expect(list.locator('.trial-boss-link')).toHaveCount(
        current !== 'north' || id === 'hokkaido' ? 0 : 1,
      );
      console.log(name, id, 'OK');
    }
    // Start at the original arrivals, then use the on-screen action in each direction.
    for (const [spawn, origin, destination] of [
      ['from_aomori-hokkaido-seikan', ['aomori', 56, 66], ['hokkaido', 22, 77]],
      ['from_land-fukushima-ibaraki', ['fukushima', 57, 55], ['ibaraki', 53, 10]],
      ['from_hokkaido-ibaraki-ferry', ['hokkaido', 35, 62], ['ibaraki', 52, 48]],
      ['from_tokyo-enclave', ['tokyo', 89, 48], ['tokyo-enclave', 25, 15]],
      ['from_land-yamagata-niigata', ['yamagata', 15, 62], ['niigata', 81, 18]],
      ['from_land-tokyo-yamanashi', ['tokyo', 11, 21], ['yamanashi', 61, 24]],
      ['from_land-nagano-aichi', ['nagano', 15, 87], ['aichi', 69, 18]],
      ['from_niigata-enclave', ['niigata', 44, 50], ['niigata-enclave', 25, 34]],
      ['from_land-fukui-shiga', ['fukui', 45, 69], ['shiga', 23, 20]],
      ['from_land-fukui-kyoto', ['fukui', 11, 82], ['kyoto', 49, 36]],
      ['from_land-gifu-shiga', ['gifu', 10, 60], ['shiga', 50, 26]],
      ['from_land-mie-shiga', ['mie', 22, 26], ['shiga', 41, 76]],
      ['from_land-mie-kyoto', ['mie', 12, 30], ['kyoto', 78, 84]],
      ['from_land-mie-nara', ['mie', 15, 53], ['nara', 44, 43]],
      ['from_land-mie-wakayama', ['mie', 6, 80], ['wakayama', 60, 44]],
      ['from_land-shiga-kyoto', ['shiga', 8, 63], ['kyoto', 65, 63]],
      ['from_land-kyoto-osaka', ['kyoto', 48, 70], ['osaka', 47, 15]],
      ['from_land-kyoto-hyogo', ['kyoto', 19, 42], ['hyogo', 43, 28]],
      ['from_land-kyoto-nara', ['kyoto', 69, 87], ['nara', 31, 8]],
      ['from_land-osaka-hyogo', ['osaka', 34, 18], ['hyogo', 57, 47]],
      ['from_land-osaka-nara', ['osaka', 54, 54], ['nara', 14, 22]],
      ['from_land-osaka-wakayama', ['osaka', 26, 80], ['wakayama', 27, 8]],
      ['from_land-nara-wakayama', ['nara', 10, 75], ['wakayama', 46, 36]],
      ['from_hyogo-enclave', ['hyogo', 40, 63], ['hyogo-enclave', 38, 7]],
      ['ferry_return_3', ['tokyo-enclave', 40, 20], ['tokyo-enclave', 138, 39]],
    ]) {
      await page.goto(new URL('?region=' + origin[0] + '&spawn=' + spawn, url).href, { timeout: 60000 });
      for (const point of [origin, destination]) {
        await at(...point);
        await press(page.locator('.nq-context-action'));
        await expect(page.locator('.trial-crossing')).toBeVisible();
        await capture(spawn + '-' + point[1]);
        await press(page.locator('.trial-crossing'));
      }
      await at(...origin);
      console.log(name, spawn, 'return OK');
    }
    expect(errors, name).toEqual([]);
  } finally {
    await browser.close();
  }
}
