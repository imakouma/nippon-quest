// node experiments/aomori-3d/check-controls.mjs [preview-url] [screenshot-directory]
import { join } from 'node:path';
import { chromium, devices, expect, webkit } from '@playwright/test';

const [, , url = 'http://127.0.0.1:4213/', output] = process.argv;
for (const [name, engine, profile] of [
  ['pc', chromium, { viewport: { width: 1280, height: 720 } }],
  ['iphone', webkit, devices['iPhone 13']],
  ['android', chromium, devices['Pixel 5']],
]) {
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
    const capture = async (state) => {
      if (output) await page.screenshot({ scale: 'css', path: join(output, `${name}-${state}.png`) });
    };
    const press = (target, position) =>
      profile.hasTouch ? target.tap({ position }) : target.click({ position });
    const field = page.locator('#field');
    const stick = page.locator('.nq-virtual-stick');
    const menu = page.locator('.nq-fhud-btn:not(.nq-fhud-dev)');
    async function checkHud() {
      // Both layers share the 16:9 stage and stay within the viewport.
      await expect(menu).toBeInViewport({ ratio: 1, timeout: 30000 });
      await expect(stick).toBeInViewport({ ratio: 1, timeout: 30000 });
      const { width, height } = page.viewportSize();
      const layer = await page.locator('#ui-layer').boundingBox();
      const canvas = await field.boundingBox();
      expect(layer.width).toBeCloseTo(canvas.width);
      expect(layer.height).toBeCloseTo(canvas.height);
      expect(canvas.width / canvas.height).toBeCloseTo(16 / 9);
      expect(canvas.width).toBeLessThanOrEqual(width);
      expect(canvas.height).toBeLessThanOrEqual(height);
    }
    const at = (tile) => expect(field).toHaveAttribute('data-player-tile', tile, { timeout: 20000 });
    const view = (turn) => expect(field).toHaveAttribute('data-view', turn, { timeout: 10000 });
    // A movement command is queued until the next frame. Observe at least one whole 160 ms step.
    async function stayedPut() {
      await page.evaluate(async () => {
        let elapsed = 0;
        let last = performance.now();
        while (elapsed < 240) {
          const now = await new Promise(requestAnimationFrame);
          elapsed += Math.min(64, now - last);
          last = now;
        }
      });
      await at('62,69');
    }

    await page.goto(url, { timeout: 60000 });
    await at('61,69');
    await view('0');
    await expect(page.locator('#homeView, #grid, [data-dir], .nq-direction-pad')).toHaveCount(0);
    await checkHud();
    await capture('field');
    const pad = await stick.boundingBox();
    const right = { x: pad.width * 0.78, y: pad.height / 2 };
    await press(stick, right);
    await at('62,69');
    await press(stick);
    await stayedPut();

    await press(menu);
    const drawer = page.locator('.nq-menu-drawer');
    await expect(drawer).toBeVisible();
    await expect(drawer.locator('.nq-menu-card')).toHaveCount(6);
    await capture('menu');
    await page.keyboard.press('ArrowRight');
    if (await stick.isVisible()) {
      const exposed = await stick.evaluate((el, { x, y }) => el.contains(document.elementFromPoint(x, y)), {
        x: pad.x + right.x,
        y: pad.y + right.y,
      });
      if (exposed) await press(stick, right);
    }
    await stayedPut();
    await press(drawer.locator('.nq-menu-close'));
    await expect(drawer).toBeHidden();
    await stayedPut();
    await press(page.locator('.nq-mini'));
    const map = page.getByRole('dialog');
    await expect(map).toBeVisible();
    await expect(map.getByRole('link', { name: /ロクフユノオウ/ })).toHaveAttribute(
      'href',
      '/?debug=battle&enemy=tohoku-boss-rokufuyu',
    );
    await capture('map');
    await page.keyboard.press('Escape');
    await expect(map).toBeHidden();

    const { width, height } = profile.viewport;
    if (profile.hasTouch) await page.setViewportSize({ width: height, height: width });
    const rect = await field.boundingBox();
    const y = rect.y + rect.height / 2;
    await page.mouse.move(rect.x + rect.width * 0.7, y);
    await page.mouse.down();
    await page.mouse.move(rect.x + rect.width * 0.3, y, { steps: 6 });
    await page.mouse.up();
    await view('1');
    await at('62,69');
    await checkHud();
    await capture('turned');
    await press(menu);
    await expect(drawer).toBeVisible();
    await capture('wide-menu');
    await press(drawer.locator('.nq-menu-card-skills'));
    await expect(page.locator('.nq-hero-skill-window')).toBeVisible();
    await capture('skills');
    await press(page.locator('.nq-hero-skill-window .nq-menu-close'));
    await press(drawer.locator('.nq-menu-close'));
    await expect(drawer).toBeHidden();
    await page.keyboard.press('r');
    await view('0');
    await page.keyboard.press('ArrowLeft');
    await at('61,69');
    await page.keyboard.press('ArrowUp');
    await at('61,68');
    await press(page.locator('.nq-context-action'));
    await expect(page.getByRole('dialog')).toContainText('りんご');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    // An immediate dismissal must work even before the next WebGL frame.
    await page.locator('.nq-context-action').evaluate((button) => {
      button.click();
      if (!document.querySelector('[role="dialog"]')) throw new Error('Town did not open');
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', cancelable: true }));
    });
    await expect(page.getByRole('dialog')).toBeHidden();
    if (profile.hasTouch) {
      const currentPad = await stick.boundingBox();
      await press(stick, { x: currentPad.width * 0.22, y: currentPad.height / 2 });
      await at('60,68');
    } else {
      // Keep both edges of a single tap in one frame on the long route. A slow
      // browser driver can otherwise hold a key down across several tiles.
      const step = async (direction, tile) => {
        await page.evaluate((code) => {
          for (const type of ['keydown', 'keyup']) {
            window.dispatchEvent(new KeyboardEvent(type, { code, key: code, cancelable: true }));
          }
        }, 'Arrow' + direction);
        await at(tile);
      };
      for (let x = 60; x >= 56; x--) await step('Left', x + ',68');
      await step('Up', '56,67');
      await step('Up', '56,66');
      for (let x = 55; x >= 50; x--) await step('Left', x + ',66');
      await capture('sannai');
      for (let x = 51; x <= 56; x++) await step('Right', x + ',66');
      await step('Down', '56,67');
      await step('Down', '56,68');
      for (let x = 57; x <= 65; x++) await step('Right', x + ',68');
      for (let z = 69; z <= 77; z++) await step('Down', '65,' + z);
      await capture('stairs');
      for (let z = 76; z >= 68; z--) await step('Up', '65,' + z);
      for (let x = 66; x <= 71; x++) await step('Right', x + ',68');
      for (let z = 67; z >= 63; z--) await step('Up', '71,' + z);
      await capture('harbour');
    }
    expect(errors, name).toEqual([]);
    console.log(`${name}: stick, menu, map and rotation OK`);
  } finally {
    await browser.close();
  }
}
