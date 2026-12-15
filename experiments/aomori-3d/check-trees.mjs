// node experiments/aomori-3d/check-trees.mjs [preview-or-file-url]
import { chromium, expect } from '@playwright/test';

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
  await page.goto(process.argv[2] ?? 'http://127.0.0.1:4213/');
  const field = page.locator('#field');
  const at = (tile) => expect(field).toHaveAttribute('data-player-tile', tile, { timeout: 20000 });
  await at('0,0');
  for (let z = 1; z <= 5; z++) {
    await page.keyboard.press('ArrowDown');
    await at('0,' + z);
  }
  for (let x = -1; x >= -3; x--) {
    await page.keyboard.press('ArrowLeft');
    await at(x + ',5');
  }

  // Sample the rendered frame, not the WebGL back buffer, which may already be cleared.
  async function firCoverage() {
    const png = await page.screenshot({ clip: { x: 624, y: 344, width: 32, height: 32 } });
    return page.evaluate(async (base64) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + base64;
      await image.decode();
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.drawImage(image, 0, 0);
      const { data } = ctx.getImageData(0, 0, image.width, image.height);
      let green = 0;
      for (let i = 0; i < data.length; i += 4) {
        const [r, g, b] = data.subarray(i, i + 3);
        if (g > 1.6 * r && g > b) green++;
      }
      return green / (image.width * image.height);
    }, png.toString('base64'));
  }

  // The fir at (-3, 6) hides Haru from the south. From the east Haru is visible again.
  const behind = await firCoverage();
  await page.keyboard.press('e');
  await expect(field).toHaveAttribute('data-view', '1');
  await at('-3,5');
  const side = await firCoverage();
  console.log({ behind, side });
  expect(behind, '手前の針葉樹が透けている').toBeGreaterThan(0.95);
  expect(side, '視点を回しても木が主人公を隠している').toBeLessThan(0.25);
} finally {
  await browser.close();
}
