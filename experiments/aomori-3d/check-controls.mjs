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
      await at('1,0');
    }

    await page.goto(url, { timeout: 60000 });
    await at('0,0');
    await view('0');
    await expect(page.locator('#homeView, #grid, [data-dir], .nq-direction-pad')).toHaveCount(0);
    await expect(stick).toBeVisible();
    await capture('field');
    const pad = await stick.boundingBox();
    const right = { x: pad.width * 0.78, y: pad.height / 2 };
    await press(stick, right);
    await at('1,0');
    await press(stick);
    await stayedPut();

    await press(page.locator('.nq-fhud-btn:not(.nq-fhud-dev)'));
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
    await at('1,0');
    await capture('turned');
    await press(page.locator('.nq-fhud-btn:not(.nq-fhud-dev)'));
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
    expect(errors, name).toEqual([]);
    console.log(`${name}: stick, menu, map and rotation OK`);
  } finally {
    await browser.close();
  }
}
