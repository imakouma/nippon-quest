import { expect, test } from '@playwright/test';

test('開発用一覧でも図鑑の3Dモデルから作った縮小表示を使う', async ({ page, isMobile }, info) => {
  test.skip(process.env.E2E_PRODUCTION_BUILD === '1', '開発用の一覧');
  await page.goto('/characters.html');
  const cards = page.locator('.ch-card');
  await expect(cards.first()).toBeVisible({ timeout: 30000 });
  const missing = await cards.evaluateAll((entries) =>
    entries
      .filter((entry) => {
        const thumb = entry.querySelector<HTMLElement>('[data-model-thumb]');
        return (
          !thumb ||
          thumb.dataset.modelThumb !== entry.getAttribute('title') ||
          !thumb.offsetWidth ||
          !thumb.offsetHeight
        );
      })
      .map((entry) => entry.getAttribute('title')),
  );
  expect(missing.slice(0, 5)).toEqual([]);
  const search = page.getByRole('textbox');
  if (isMobile) await search.tap();
  else await search.click();
  await search.fill('aomori-ringoron');
  await expect(cards).toHaveCount(1);
  await expect(cards.locator('[data-model-thumb="aomori-ringoron"]')).toBeVisible();
  await page.screenshot({ path: info.outputPath('character-list.png'), scale: 'css' });
});
