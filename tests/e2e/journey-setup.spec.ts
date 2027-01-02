import { expect, test } from '@playwright/test';

test('旅の準備は見た目が重ならず、名前は物語の中で決める', async ({ page }, testInfo) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();

  await expect(page.getByRole('textbox', { name: 'なまえ' })).toHaveCount(0);
  const lookRows = page.locator('.nq-step-options');
  await expect(lookRows).toHaveCount(1);
  await expect(lookRows.getByRole('button', { name: /^たいけい：/ })).toHaveCount(4);
  for (const row of await lookRows.all()) {
    const label = await row.locator(':scope > span').boundingBox();
    const picker = await row.locator(':scope > div').boundingBox();
    expect(label!.y + label!.height).toBeLessThanOrEqual(picker!.y);
  }
  await page.screenshot({ path: testInfo.outputPath('journey-setup.png') });

  await page.getByRole('button', { name: 'はじめる' }).click();
  const prelude = page.getByRole('dialog', { name: 'ものがたりの シーン' });
  await expect(prelude).toBeVisible({ timeout: 30_000 });
  await expect(prelude).toContainText('よめない', { timeout: 15_000 });
  await prelude.getByRole('button', { name: 'スキップ' }).click();
  const namePrompt = page.getByRole('dialog', { name: /ものがたり.*(?:名前|なまえ)/ });
  await expect(namePrompt).toHaveAttribute('aria-modal', 'true');
  await expect(namePrompt.getByRole('textbox', { name: 'なまえ' })).toBeFocused();
  await expect(namePrompt).toBeVisible({ timeout: 30_000 });
  const view = page.locator('#aomori-field-3d');
  await expect(view).toHaveAttribute('data-view', '0', { timeout: 45_000 });
  await expect(view).toBeVisible();
  await expect(page.locator('#game-root canvas')).toHaveAttribute('data-input-ready', 'false');
  await expect(page.locator('#game-root canvas')).toHaveCSS('visibility', 'hidden');
  await expect(namePrompt).toHaveCSS('background-image', 'none');
  expect(
    await page.evaluate(() =>
      performance.getEntriesByType('resource').some((entry) => entry.name.includes('/story/aomori/')),
    ),
  ).toBe(false);
  await page.screenshot({ path: testInfo.outputPath('story-name.png') });
  await namePrompt.getByRole('textbox', { name: 'なまえ' }).fill('ハル');
  await namePrompt.getByRole('button', { name: 'これで けってい' }).click();

  const scene = page.getByRole('dialog', { name: 'ものがたりの シーン' });
  await expect(scene).toBeVisible();
  await expect(scene).toContainText('ハル');
  await expect(page.locator('#game-root canvas')).toHaveCSS('visibility', 'visible');
});
