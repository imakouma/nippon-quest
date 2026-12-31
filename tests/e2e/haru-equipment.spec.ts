import { expect, test, type Locator, type Page } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';
import { seedFirstSaveSlot } from './newGame';

// Sample the drawn grapes on Haru, including WebGL canvases with preserveDrawingBuffer off.
// The field camera follows Haru at the centre. The trainer stands on the left in battle.
async function purplePixels(page: Page, surface: Locator, battle = false) {
  const rect = (await surface.boundingBox())!;
  const png = await page.screenshot({
    scale: 'css',
    clip: {
      x: rect.x + rect.width * (battle ? 0.13 : 0.478),
      y: rect.y + rect.height * (battle ? 0.28 : 0.395),
      width: rect.width * (battle ? 0.14 : 0.044),
      height: rect.height * (battle ? 0.21 : 0.107),
    },
  });
  return page.evaluate(async (data) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + data;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const pixels = ctx.getImageData(0, 0, img.width, img.height).data;
    let n = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i]!,
        g = pixels[i + 1]!,
        b = pixels[i + 2]!;
      if (b > 78 && b > r + 20 && r > g + 12) n++;
    }
    return n;
  }, png.toString('base64'));
}

test('ハルの試着、バッグの着脱、同じ装備の戦闘表示', async ({ page, isMobile }, info) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  const legacyArt: string[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (
      /\/(?:assets\/(?:sprites\/|art-monsters-)|src\/rendering\/monsters\/|monster-references\/)/.test(
        pathname,
      )
    )
      legacyArt.push(pathname);
  });
  page.on('pageerror', (e) => errors.push(e.message));
  const press = (locator: Locator) => (isMobile ? locator.tap() : locator.click());
  const prebuilt = process.env.E2E_PRODUCTION_BUILD === '1';
  await page.goto(prebuilt ? '/' : '/local-tools/haru/index.html?equipment=1');
  const saved = createNewGame({ name: 'もとのたび', grade: 1 });
  await seedFirstSaveSlot(page, saved);
  const gear = 'yamanashi-meisan-budou,common-naruto-ring';
  let field = '/?debug=field&look=equipment&gear=' + gear;
  let battle = '/?debug=battle&battleView=3d&look=equipment&gear=' + gear;
  if (!prebuilt) {
    const wardrobe = page.locator('.wardrobe');
    await expect(wardrobe.locator('option:not([value=""])')).toHaveCount(72);
    await expect(wardrobe.locator('optgroup')).toHaveCount(10);
    const weapon = wardrobe.getByLabel('ぶき');
    await expect(weapon).toBeVisible();
    expect((await weapon.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await press(page.getByRole('button', { name: 'もとの すがた' }));
    await wardrobe.getByLabel('あたま').selectOption('yamanashi-meisan-budou');
    await weapon.selectOption('common-naruto-ring');
    const detail = wardrobe.locator('.weapon-details');
    // The preview and bag must both use the equipment model, never the old 16px sprite.
    await expect
      .poll(() => detail.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(40);
    await expect(detail).toContainText('鳴門海峡');
    await expect(detail).toContainText('ミズ');
    await expect(detail.locator('dd')).toHaveText(['+7', '+5', '+2']);
    await page.screenshot({ path: info.outputPath('weapon-stats.png'), scale: 'css' });
    await press(page.getByRole('button', { name: '歩く' }));
    await expect(page.getByRole('button', { name: '止まる' })).toBeVisible();
    battle = (await page.getByRole('link', { name: 'バトル' }).getAttribute('href'))!;
    field = (await page.getByRole('link', { name: 'フィールド' }).getAttribute('href'))!;
    expect(field).toContain(gear);
    expect(battle).toContain(gear);
  }
  await page.goto(field);
  if (isMobile) {
    await expect(page.locator('#nq-orientation-notice')).toBeVisible();
    const { width, height } = page.viewportSize()!;
    await page.setViewportSize({ width: height, height: width });
    await expect(page.locator('#nq-orientation-notice')).toBeHidden();
  }
  const surface = page.locator('canvas[data-field-tile]');
  await expect(surface).toBeVisible({ timeout: 45000 });
  await expect.poll(() => purplePixels(page, surface)).toBeGreaterThan(50);
  await page.screenshot({ path: info.outputPath('worn.png'), scale: 'css' });
  const tile = await surface.getAttribute('data-field-tile');
  for (const remove of [true, false]) {
    await press(page.getByRole('button', { name: 'メニュー', exact: true }));
    await press(page.getByRole('button', { name: /もちもの・へんせい/ }));
    const bag = page.getByRole('dialog', { name: /もちもの・へんせい/ });
    await expect(bag.locator('[data-bag-key="eq:weapon"]')).toBeVisible();
    if (remove) {
      for (const slot of ['weapon', 'head']) {
        await expect
          .poll(() =>
            bag
              .locator(`[data-bag-key="eq:${slot}"] img`)
              .first()
              .evaluate((img: HTMLImageElement) => img.naturalWidth),
          )
          .toBeGreaterThan(40);
      }
      await press(bag.locator('[data-bag-key="eq:weapon"]'));
      await expect(bag.locator('.nq-bag-detail-kind')).toContainText('ミズ');
      await expect(bag.locator('.nq-bag-effect-value')).toHaveText(['+7', '+5', '+2']);
      await page.screenshot({ path: info.outputPath('bag-stats.png'), scale: 'css' });
      await press(bag.locator('[data-bag-key="eq:head"]'));
    } else {
      await press(bag.getByRole('button', { name: 'そうび', exact: true }));
      await press(bag.locator('[data-bag-key="inv:yamanashi-meisan-budou"]'));
    }
    await press(bag.locator('.nq-bag-toggle'));
    await expect(bag.locator('[data-bag-key="eq:head"]')).toHaveCount(remove ? 0 : 1);
    await press(bag.getByRole('button', { name: /とじる/ }));
    await press(page.locator('.nq-menu-close'));
    await expect(surface).toHaveAttribute('data-field-tile', tile!);
    if (remove) await expect.poll(() => purplePixels(page, surface)).toBeLessThan(25);
    else await expect.poll(() => purplePixels(page, surface)).toBeGreaterThan(50);
  }
  await page.goto(battle);
  const arena = page.locator('.nq-orchard-field canvas');
  await expect(arena).toBeVisible({ timeout: 45000 });
  await expect.poll(() => purplePixels(page, arena, true)).toBeGreaterThan(50);
  await page.screenshot({ path: info.outputPath('battle.png'), scale: 'css' });
  await page.goto('/');
  await press(page.getByRole('menuitem', { name: /つづきから/ }));
  await expect(page.getByRole('button', { name: /スロット 1/ })).toContainText(saved.player.name);
  expect(errors).toEqual([]);
  expect(legacyArt).toEqual([]);
});
