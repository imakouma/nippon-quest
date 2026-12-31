import { expect, test, type Page } from '@playwright/test';
import { completeNewGameSetup } from './newGame';

async function resizeGame(page: Page, width: number) {
  await page.setViewportSize({ width, height: 540 });
  // Phaser の canvas と UI の拡大率は、画面サイズの変更より後に更新される。
  await expect
    .poll(() => page.locator('#ui-layer').evaluate((el) => Math.round(el.getBoundingClientRect().width)))
    .toBe(width);
}

async function expectHeroStatsFit(page: Page) {
  const info = page.locator('.nq-party-info');
  const stats = info.locator('.nq-bag-hero-stat');
  await expect(stats).toHaveCount(6);
  await expect(info.getByRole('progressbar', { name: 'HP' })).toBeVisible();
  for (const label of [
    /理系.*こうげき/,
    /文系攻撃/,
    /理系.*ぼうぎょ/,
    /文系.*ぼうぎょ/,
    /すばやさ/,
    /かしこさ/,
  ])
    await expect(info).toContainText(label);
  await expect(stats.filter({ hasText: '文系攻撃' })).toHaveCount(1);
  await expect(info.locator('.nq-bag-hero-stat-grid')).not.toContainText(/[[\]]/);
  const { leftGap, rightGap } = await info.evaluate((el) => {
    const grid = el.querySelector('.nq-bag-hero-stat-grid');
    if (!grid) throw new Error('能力値の一覧がありません');
    const panel = el.getBoundingClientRect();
    const stats = grid.getBoundingClientRect();
    return { leftGap: stats.left - panel.left, rightGap: panel.right - stats.right };
  });
  expect(leftGap).toBeGreaterThanOrEqual(0);
  expect(rightGap).toBeGreaterThanOrEqual(-1);
}

test('新規ゲームから学習ロードマップを直接開き、セーブ後に同じスロットを続行できる', async ({
  page,
}, testInfo) => {
  test.setTimeout(420_000);
  await page.goto('/?preview=roadmap-tree&resetSaves=1');
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 3/ }).click();
  await completeNewGameSetup(page, 'テスト');

  await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible({ timeout: 40_000 });
  await page.getByRole('button', { name: 'メニュー' }).click();
  const menuHome = page.locator('.nq-menu-home');
  await expect(menuHome).toBeVisible();
  for (const label of ['がくしゅう', 'まちがい', 'ずかん', 'もちもの・へんせい']) {
    await expect(menuHome.getByRole('button', { name: new RegExp(label) })).toBeVisible();
  }
  for (const card of await menuHome.locator('.nq-menu-card').all()) {
    const cardBox = await card.boundingBox();
    const labelBox = await card.locator('.nq-menu-card-label').boundingBox();
    expect(cardBox).not.toBeNull();
    expect(labelBox).not.toBeNull();
    expect(labelBox!.x).toBeGreaterThanOrEqual(cardBox!.x);
    expect(labelBox!.x + labelBox!.width).toBeLessThanOrEqual(cardBox!.x + cardBox!.width);
  }
  const bagLabel = menuHome.locator('.nq-menu-card-party .nq-menu-card-label');
  const bagLabelBox = await bagLabel.boundingBox();
  expect(bagLabelBox).not.toBeNull();
  expect(bagLabelBox!.height).toBeLessThanOrEqual(40);
  await menuHome.getByRole('button', { name: /もちもの・へんせい/ }).focus();
  await page.keyboard.press('ArrowUp');
  await expect(menuHome.getByRole('button', { name: /ずかん/ })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(menuHome.getByRole('button', { name: /もちもの・へんせい/ })).toBeFocused();
  await expect(page.getByRole('button', { name: /セーブ/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'せってい', exact: true })).toBeVisible();
  await page.getByRole('button', { name: /セーブ/ }).click();
  await page.getByRole('menuitem', { name: /いいえ$/ }).click();
  await page.getByRole('button', { name: 'メニュー', exact: true }).click();
  await page.screenshot({ path: testInfo.outputPath('menu-home.png') });
  await menuHome.getByRole('button', { name: /がくしゅう/ }).click();
  await page.locator('.nq-learning-book-sansu').click();
  const atlas = page.frameLocator('.nq-roadmap-atlas');
  await expect(atlas.getByRole('heading', { name: '学習ロードマップ' })).toBeVisible();
  await expect(atlas.locator('main')).toHaveAttribute('data-subject', 'sansu');
  await expect(atlas.locator('.sa-focus')).toBeVisible();
  await atlas.getByRole('button', { name: '単元の全体図' }).click();
  await atlas.locator('[data-unit="sansu.g1.legacy-math-1-1"]').click();
  await expect(atlas.getByRole('button', { name: 'この単元へ' })).toBeVisible();
  await resizeGame(page, 640);
  await expect(atlas.getByRole('combobox', { name: '教科' })).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('learning-roadmap-normal-mode.png') });
  await atlas.getByRole('button', { name: 'もどる', exact: true }).click();
  await expect(page.locator('.nq-learning-entry')).toBeVisible();
  await page.getByRole('button', { name: /もどる/ }).click();
  await expect(menuHome).toBeVisible();
  await menuHome.getByRole('button', { name: /ずかん/ }).click();
  await expect(page.getByRole('button', { name: 'おたから', exact: true })).toHaveCount(0);
  const dexRegions = page.locator('.nq-dex-region summary');
  const dexRegionOptions = page.locator('.nq-dex-region-options');
  await dexRegions.click();
  await expect(dexRegionOptions.getByRole('button')).toHaveCount(9);
  await dexRegions.click();
  await expect(page.locator('.nq-dex-grid')).toBeVisible();
  const dexCard = page.locator('.nq-dex-grid .nq-opt').first();
  const dexCardBox = await dexCard.boundingBox();
  expect(dexCardBox).not.toBeNull();
  expect(dexCardBox!.width).toBeGreaterThanOrEqual(80);
  await expect(dexCard.locator('.nq-dex-card-number')).toHaveText(/^No\.\d{3}$/);
  await expect(page.locator('.nq-dex-info')).toHaveCount(0);
  await dexRegions.click();
  await dexRegionOptions.getByRole('button', { name: /全地方|ぜんちほう/ }).click();
  await expect(page.locator('.nq-dex-card-number').nth(9)).toHaveText('No.010');
  await dexRegions.click();
  await dexRegionOptions.getByRole('button', { name: /東北|とうほく/ }).click();
  await expect(dexRegions).toHaveText(/東北|とうほく/);
  await page.getByRole('button', { name: /もどる/ }).click();
  await menuHome.getByRole('button', { name: 'おたから', exact: true }).click();
  await expect(page.locator('.nq-treasure-page .nq-treasure-dex')).toBeVisible();
  await expect(page.getByRole('button', { name: /もどる/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /とじる/ })).toHaveCount(0);
  await page.getByRole('button', { name: /もどる/ }).click();
  await expect(menuHome).toBeVisible();
  await expect(page.getByRole('button', { name: /とじる/ })).toBeVisible();
  await menuHome.getByRole('button', { name: /もちもの・へんせい/ }).click();
  await expect(page.locator('.nq-bag-grid .nq-bag-cell')).toHaveCount(9);
  const heroCell = page.getByRole('button', { name: 'テスト' });
  const bagWindow = page.locator('.nq-wmap-box');
  const openWidth = await bagWindow.evaluate((el) => el.getBoundingClientRect().width);
  await expect(page.locator('.nq-party-info')).toBeVisible();
  await heroCell.click();
  await expect(page.locator('.nq-party-info')).toBeVisible();
  await expectHeroStatsFit(page);
  await resizeGame(page, 960);
  await expectHeroStatsFit(page);
  await page.screenshot({ path: testInfo.outputPath('bag-stat-labels.png') });
  await resizeGame(page, 640);
  await heroCell.click();
  await expect(page.locator('.nq-party-info')).toBeVisible();
  await expect(page.getByRole('button', { name: /とじる/ })).toBeVisible();
  await expect.poll(() => bagWindow.evaluate((el) => el.getBoundingClientRect().width)).toBe(openWidth);
  await page.screenshot({ path: testInfo.outputPath('bag-details-visible.png') });
  await heroCell.click();
  await expect(page.locator('.nq-party-info')).toBeVisible();
  const storedWeapon = page.locator('.nq-bag-reserve-tile[data-bag-key="inv:common-renshu-no-bou"]');
  await storedWeapon.click();
  await storedWeapon.dragTo(page.locator('.nq-bag-empty').first());
  const starterWeapon = page.getByRole('button', { name: 'りんごのぼう' });
  await expect(starterWeapon).toBeVisible();
  await page.locator('.nq-bag-empty[data-cell-x="0"][data-cell-y="2"]').click();
  await expect(starterWeapon).toHaveCSS('grid-column-start', '1');
  await expect(starterWeapon).toHaveCSS('grid-row-start', '3');
  await page.screenshot({ path: testInfo.outputPath('bag-moved.png') });
  await page.getByRole('button', { name: /とじる/ }).click();
  await expect(menuHome).toBeVisible();
  await page.getByRole('button', { name: /とじる/ }).click();

  await resizeGame(page, 960);
  await page.getByRole('button', { name: 'かいはつしゃ' }).click();
  await expect(page.locator('.nq-dlg')).toBeVisible();
  for (let step = 0; step < 3 && (await page.locator('.nq-dlg').isVisible()); step += 1) {
    await page.locator('.nq-dlg').click();
    await page.waitForTimeout(100);
  }
  await expect(page.locator('.nq-dlg')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'かいはつしゃ ON' })).toBeVisible();
  await expect(async () => {
    await page.getByRole('button', { name: 'メニュー' }).click();
    await expect(menuHome).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000, intervals: [500, 1_000] });
  await menuHome.getByRole('button', { name: /がくしゅう/ }).click();
  await expect(page.locator('.nq-learning-book')).toHaveCount(6);
  await page.locator('.nq-learning-book-rika').click();
  await expect(atlas.getByRole('heading', { name: '学習ロードマップ' })).toBeVisible();
  await expect(atlas.locator('main')).toHaveAttribute('data-subject', 'rika');
  await expect(atlas.getByRole('combobox', { name: '教科' })).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('learning-roadmap-developer-mode.png') });
  await atlas.getByRole('button', { name: 'もどる', exact: true }).click();
  await expect(page.locator('.nq-learning-book-rika')).toBeVisible();
  await page.locator('.nq-menu-back').click();
  await expect(menuHome).toBeVisible();
  await page.locator('.nq-menu-close').click();

  await page.reload();
  await expect(page.getByRole('menuitem', { name: 'つづきから' })).toBeVisible({ timeout: 20_000 });
  await page.getByRole('menuitem', { name: 'つづきから' }).click();
  await expect(page.getByRole('button', { name: /^スロット 3 .*Lv/ })).toBeVisible();
  await page.getByRole('button', { name: /^スロット 3 .*Lv/ }).click();
  await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible({ timeout: 20_000 });
});

test('手動セーブのあとにホームへ戻り、同じ冒険を再開できる', async ({ page }) => {
  // 初回起動と新規ゲームの導入、2回のセーブ、再開までを含む。
  test.setTimeout(120_000);
  await page.goto('/?resetSaves=1');
  await page.getByRole('menuitem', { name: 'はじめから' }).click();
  await page.getByRole('button', { name: /^スロット 1/ }).click();
  await completeNewGameSetup(page, 'テスト');
  const menu = page.getByRole('button', { name: 'メニュー', exact: true });
  for (const answer of ['いいえ', 'はい']) {
    await menu.click({ timeout: 30000 });
    await page.getByRole('button', { name: /セーブ/ }).click();
    await expect(page.locator('.nq-dlg')).toContainText(/ホームに.*りますか/);
    await page.getByRole('menuitem', { name: new RegExp(answer + '$') }).click();
  }
  await page.getByRole('menuitem', { name: 'つづきから' }).click({ timeout: 30000 });
  await page.getByRole('button', { name: /^スロット 1 .*Lv/ }).click();
  await expect(menu).toBeVisible({ timeout: 30000 });
});
