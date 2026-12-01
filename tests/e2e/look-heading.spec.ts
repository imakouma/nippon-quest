import { expect, test } from '@playwright/test';

test('見た目の手順を進めると見出しにフォーカスが移る', async ({ page }, testInfo) => {
  await page.goto('/');
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();

  const heading = page.locator('.nq-new-game-look h3');
  await expect(heading).toHaveText(/1 \/ 4.*かみ/);
  await page.getByRole('button', { name: 'つぎへ' }).click();
  await expect(heading).toHaveText(/2 \/ 4.*め/);
  await expect(heading).toBeFocused();
  await page.screenshot({ path: testInfo.outputPath('look-heading.png') });
});
