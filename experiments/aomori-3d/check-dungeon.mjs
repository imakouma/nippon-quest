// node experiments/aomori-3d/check-dungeon.mjs [local walk URL] [screenshot folder] [profile]
import { chromium, webkit, devices, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const [
  ,
  ,
  base = 'http://127.0.0.1:4174/experiments/aomori-3d/index.html',
  output = '.cache/osorezan',
  only,
] = process.argv;
mkdirSync(output, { recursive: true });
for (const [name, engine, profile] of [
  ['pc', chromium, { viewport: { width: 1280, height: 720 } }],
  ['iphone', webkit, devices['iPhone 13']],
  ['android', chromium, devices['Pixel 5']],
]) {
  if (only && only !== name) continue;
  const browser = await engine.launch(
    engine === chromium && process.platform === 'darwin'
      ? { channel: 'chrome', args: ['--enable-gpu', '--use-angle=metal'] }
      : {},
  );
  try {
    const p = await browser.newPage({ ...profile, serviceWorkers: 'block', reducedMotion: 'reduce' });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 180));
    });
    const press = (el, position) => (profile.hasTouch ? el.tap({ position }) : el.click({ position }));
    const capture = (state) =>
      p.screenshot({ path: output + '/' + name + '-' + state + '.png', scale: 'css' });
    const canvas = p.locator('#field');
    const at = (tile) => expect(canvas).toHaveAttribute('data-player-tile', tile, { timeout: 45000 });
    const stick = p.locator('.nq-virtual-stick');
    async function step(x, y) {
      const b = await stick.boundingBox();
      await press(stick, { x: b.width * (0.5 + x * 0.31), y: b.height * (0.5 + y * 0.31) });
    }
    const walk = new URL('?dungeon=aomori', base);
    await p.goto(walk + '&spot=treasure', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await at('33,20');
    await expect(canvas).toHaveAttribute('data-view', '0');
    const action = p.locator('.apple-action');
    await expect(action).toHaveAttribute('data-chest', 'chest_aomori_treasure');
    await capture('treasure');
    await press(action);
    const message = p.locator('.apple-message');
    await expect(message).toContainText(/高岡|たかおか/);
    await expect(canvas).toHaveAttribute('data-opened', '1');
    if (profile.hasTouch) {
      const { width, height } = profile.viewport;
      await p.setViewportSize({ width: height, height: width });
      await expect(message).toBeInViewport({ ratio: 0.98 });
    }
    await capture('open');
    await press(message);
    await press(action);
    await expect(message).toContainText('からっぽ');
    await press(message);
    await step(-1, 0);
    await at('32,20');
    await press(action);
    await expect(message).toContainText('風車');
    await press(message);
    await p.keyboard.press('KeyE');
    await expect(canvas).toHaveAttribute('data-view', '1');
    await capture('turned');
    await press(p.locator('.apple-leave'));
    await at('84,24');
    await press(p.locator('.nq-context-action:visible'));
    await press(p.locator('a[href="?dungeon=aomori"]'));
    await at('25,35');
    await expect(canvas).toHaveAttribute('data-opened', '0');
    await capture('entrance');
    for (const z of [36, 37]) {
      await step(0, 1);
      await at('25,' + z);
    }
    await step(0, 1);
    await at('84,24');
    expect(errors).toEqual([]);
    console.log(name, 'PASS: treasure, empty chest, stele, rotate, exit, re-entry, walk to exit');
  } finally {
    await browser.close();
  }
}
